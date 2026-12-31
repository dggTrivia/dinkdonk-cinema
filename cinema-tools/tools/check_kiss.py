"""Compare the local Kiss Cam effects with their captured MP4 mix."""

import argparse
import json
import math
import subprocess
from pathlib import Path

import numpy as np
from isolation import DEFAULT_TARGET, TARGETS


RATE = 48000
SEARCH_SEC = .38
TOLERANCE_MS = 100


def decode(path):
    pcm = subprocess.run([
        "ffmpeg", "-v", "error", "-xerror", "-i", str(path), "-map", "0:a:0",
        "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-",
    ], check=True, capture_output=True).stdout
    return np.frombuffer(pcm, dtype="<f4").astype(np.float64)


def biquad(samples, b, a):
    b0, b1, b2 = np.asarray(b) / a[0]
    a1, a2 = np.asarray(a[1:]) / a[0]
    result = np.empty_like(samples)
    z1 = z2 = 0
    for index, sample in enumerate(samples):
        value = b0 * sample + z1
        z1 = b1 * sample - a1 * value + z2
        z2 = b2 * sample - a2 * value
        result[index] = value
    return result


def peck_reference(samples):
    # Kiss Cam plays this buffer at .84×, with a 980 Hz peak, a 4.7 kHz
    # high-shelf, and a quiet 58 ms return in parallel with the dry signal.
    rate = .84
    samples = np.interp(np.arange(0, len(samples), rate), np.arange(len(samples)), samples)
    frequency = 2 * math.pi * 980 / RATE
    cos = math.cos(frequency)
    alpha = math.sin(frequency) / (2 * .85)
    amplitude = 10 ** (3 / 40)
    samples = biquad(samples, [1 + alpha * amplitude, -2 * cos, 1 - alpha * amplitude],
                     [1 + alpha / amplitude, -2 * cos, 1 - alpha / amplitude])
    frequency = 2 * math.pi * 4700 / RATE
    cos = math.cos(frequency)
    amplitude = 10 ** (-5 / 40)
    side = math.sqrt(2 * amplitude) * math.sin(frequency)
    total = amplitude + 1
    difference = amplitude - 1
    samples = biquad(samples, [
        amplitude * (total + difference * cos + side),
        -2 * amplitude * (difference + total * cos),
        amplitude * (total + difference * cos - side),
    ], [
        total - difference * cos + side,
        2 * (difference - total * cos),
        total - difference * cos - side,
    ])
    delay = round(.058 * RATE)
    heard = np.pad(samples * .92, (0, delay))
    heard[delay:] += samples * .16
    return heard


def match(audio, effect, expected):
    # Select most of the clip's energy. Quiet head and tail samples contribute
    # little information and would otherwise favor competing sounds.
    energy = np.cumsum(effect ** 2)
    first, end = np.searchsorted(energy, energy[-1] * np.array([.01, .94]))
    template = effect[first:max(end, first + 32)].copy()
    template -= np.mean(template)
    template_energy = np.sum(template ** 2)
    if template_energy < 1e-8:
        raise ValueError("The reference effect has insufficient variation to identify.")
    start = max(0, round((expected - SEARCH_SEC) * RATE) + first)
    stop = min(len(audio), round((expected + SEARCH_SEC) * RATE) + first + len(template))
    window = audio[start:stop]
    if len(window) < len(template):
        raise ValueError("The recording ends before the matching window.")
    length = 1 << (len(window) + len(template) - 2).bit_length()
    cross = np.fft.irfft(np.fft.rfft(window, length) * np.fft.rfft(template[::-1], length), length)
    cross = cross[len(template) - 1:len(window)]
    sums = np.cumsum(np.r_[0, window])
    powers = np.cumsum(np.r_[0, window ** 2])
    count = len(template)
    segments = sums[count:] - sums[:-count]
    lobes = powers[count:] - powers[:-count] - segments ** 2 / count
    correlation = cross / np.sqrt(template_energy * np.maximum(lobes, 1e-10))
    choice = int(np.argmax(correlation))
    score = float(correlation[choice])
    mask = np.abs(np.arange(len(correlation)) - choice) > .03 * RATE
    alternate = float(np.max(correlation[mask])) if np.any(mask) else 0
    return (start + choice - first) / RATE, score, score - alternate


def cue_schedule(result):
    markers = {cue["id"]: cue["seconds"] for cue in result["markers"]}
    contact = markers["contact"]
    lead = markers.get("final-pair", 0)
    passes = [("pass", 2.14 + search * 5.15) for search in range(round(lead / 5.15))]
    return passes + [("peck", contact - .061), ("stands", contact + .31)]


def check(run, asset_dir=None):
    run = Path(run)
    result = json.loads((run / "result.json").read_text(encoding="utf-8"))
    if result["event"] != "kiss" or result["options"].get("music") is not False:
        raise ValueError("Use a real Kiss Cam rehearsal with Music Off.")
    if asset_dir is None:
        target = result.get("target", DEFAULT_TARGET)
        if target not in TARGETS:
            raise ValueError(f"Unknown rehearsal target {target!r}. Supply --assets for this run.")
        asset_dir = TARGETS[target] / "shared"
    audio = decode(run / result["artifacts"]["video"])
    origin = (result["startMs"] - result["capture"]["startMs"]) / 1000
    references = {cue: decode(asset_dir / f"kiss-{cue}.webm") for cue in ("pass", "peck", "stands")}
    references["peck"] = peck_reference(references["peck"])
    sources = result["capture"].get("audioSources", [])
    if len(sources) == 1:
        # The mux resamples the captured PCM to the measured viewer clock. Apply
        # the same small rate correction to the comparison references.
        factor = 1 + sources[0].get("clockDriftPpm", 0) / 1_000_000
        references = {cue: np.interp(np.arange(0, len(samples), 1 / factor),
                                     np.arange(len(samples)), samples)
                      for cue, samples in references.items()}
    matches = []
    for cue, seconds in cue_schedule(result):
        expected = origin + seconds
        actual, score, margin = match(audio, references[cue], expected)
        offset = (actual - expected) * 1000
        confident = score >= .35 and margin >= .025
        status = "passed" if confident and abs(offset) <= TOLERANCE_MS else "failed"
        matches.append({
            "cue": cue, "eventSec": round(seconds, 3), "expectedMediaSec": round(expected, 4),
            "matchedMediaSec": round(actual, 4), "offsetMs": round(offset, 1),
            "normalizedCorrelation": round(score, 3), "correlationMargin": round(margin, 3),
            "confident": confident, "status": status,
        })
    report = {
        "schema": 1, "run": result["run"], "music": False,
        "sampleRate": RATE, "capturedSamples": int(audio.size), "toleranceMs": TOLERANCE_MS,
        "method": "Normalized waveform correlation to original local FX within ±380 ms of their event-clock schedule.",
        "scope": "Offsets compare captured sound to scheduled event times. A separate composited-frame calibration measures the recorder's A/V offset.",
        "state": "passed" if all(cue["status"] == "passed" for cue in matches) else "failed",
        "matches": matches,
    }
    (run / "kiss-sync.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path, help="Local run directory containing result.json and playback.mp4.")
    parser.add_argument("--assets", type=Path,
                        help="Local Kiss Cam effect directory (default: shared/ in the run's staged target).")
    args = parser.parse_args()
    report = check(args.run, args.assets)
    print(json.dumps(report, indent=2))
    return 0 if report["state"] == "passed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
