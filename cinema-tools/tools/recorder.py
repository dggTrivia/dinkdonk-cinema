"""Save an owned Chromium viewer's compositor output and pre-mute Web Audio."""

import asyncio
import base64
import itertools
import json
import math
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
from array import array
from dataclasses import dataclass
from pathlib import Path

FPS = 30
AUDIO_RATE = 48000
MAX_SEC = 240
MAX_SPOOL_BYTES = 2 * 1024 ** 3
AUDIO_SCRIPT = Path(__file__).with_name("recorder-audio.js")


async def install(context):
    await context.add_init_script(path=AUDIO_SCRIPT)


@dataclass(frozen=True)
class Frame:
    at_ms: float
    offset: int
    size: int


def timeline(frames, end_ms, fps=FPS):
    """Quantize presentation times to the nearest CFR tick and hold across gaps."""
    if not frames or end_ms <= frames[0].at_ms:
        raise ValueError("No compositor frames in the capture window.")
    start_ms = frames[0].at_ms
    count = max(1, round((end_ms - start_ms) * fps / 1000))
    current = 0
    for tick in range(count):
        deadline = start_ms + (tick + .5) * 1000 / fps
        while current + 1 < len(frames) and frames[current + 1].at_ms <= deadline:
            current += 1
        yield frames[current]


def frame_metrics(frames, output_frames, end_ms):
    start_ms = frames[0].at_ms
    gaps = [b.at_ms - a.at_ms for a, b in itertools.pairwise(frames)]
    gaps.append(max(0, end_ms - frames[-1].at_ms))
    quintiles = sorted(gaps)
    shown = len(set(output_frames))
    return {
        "sourceFrames": len(frames), "outputFrames": len(output_frames),
        "repeatedOutputFrames": len(output_frames) - shown,
        "unusedSourceFrames": len(frames) - shown,
        "sourceIntervalP95Ms": round(quintiles[math.ceil(.95 * len(quintiles)) - 1], 3),
        "sourceIntervalMaxMs": round(max(gaps), 3),
        "sourceGaps": [
            {"offsetSec": round((frame.at_ms - start_ms) / 1000, 3), "durationMs": round(gap, 3)}
            for frame, gap in zip(frames, gaps) if gap > 100
        ],
    }


def clock_fit(points):
    """Fit viewer epoch = offset + scale * AudioContext seconds."""
    if not points:
        return None
    offsets = [epoch - 1000 * seconds for seconds, epoch in points]
    base = statistics.median(offsets)
    x_values = [point[0] for point in points]
    spread = max(x_values) - min(x_values)
    if spread >= 1:
        midpoint = statistics.mean(x_values)
        centered = [x - midpoint for x in x_values]
        drift = sum(x * (y - base) for x, y in zip(centered, offsets)) / sum(x * x for x in centered)
        # A resumed/suspended clock or a discontinuity must stay visible in
        # clockResidualMs. Do not stretch audio against an unreliable mapping.
        if abs(drift) > 10:
            drift = 0
        base = statistics.median(y - drift * x for x, y in zip(x_values, offsets))
    else:
        drift = 0
    residual = max(abs(y - base - drift * x) for x, y in zip(x_values, offsets))
    return base, 1000 + drift, residual


def pcm_stats(samples):
    if not samples:
        return None
    peak = max(abs(min(samples)), abs(max(samples)))
    if not peak:
        return None
    return round(20 * math.log10(peak), 2)


def _run(command, timeout=180):
    return subprocess.run(command, check=True, capture_output=True, timeout=timeout)


def _failure(error):
    if isinstance(error, subprocess.CalledProcessError) and error.stderr:
        return error.stderr.decode(errors="replace").strip().splitlines()[-1]
    return str(error)


def expects_audio(options):
    return options.get("sound", True) or options.get("music", False)


class Recorder:
    def __init__(self, viewer, folder, result):
        self.viewer = viewer
        self.folder = Path(folder)
        self.result = result
        self.frames = []
        self.metrics = result["capture"] = {
            "method": "chromium-cdp-compositor+webaudio-worklet",
            "state": "pending", "fps": FPS, "audioSources": [],
        }
        self.session = None
        self.workdir = None
        self.spool = None
        self.acks = set()
        self.stream_errors = set()
        self.first_frame = asyncio.Event()
        self.arm_ms = None
        self.end_ms = None
        self.audio_files = []

    async def start(self):
        if self.workdir:
            raise RuntimeError("A recorder can only start once.")
        if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
            raise RuntimeError("ffmpeg and ffprobe must be on PATH to record.")
        self.folder.mkdir(parents=True, exist_ok=True)
        if shutil.disk_usage(self.folder).free < 512 * 1024 ** 2:
            raise RuntimeError("Recording requires at least 512 MiB of free disk space.")
        self.workdir = tempfile.TemporaryDirectory(prefix=".capture-", dir=self.folder)
        self.spool = (Path(self.workdir.name) / "compositor.jpgs").open("w+b")
        try:
            self.session = await self.viewer.context.new_cdp_session(self.viewer)
            self.session.on("Page.screencastFrame", self._on_frame)
            self.arm_ms = await self.viewer.evaluate("() => window.__cinemaRecordAudio.begin()")
            viewport = self.viewer.viewport_size
            if viewport is None:
                viewport = await self.viewer.evaluate("() => ({width:innerWidth,height:innerHeight})")
            self.metrics["viewport"] = viewport
            await self.session.send("Page.startScreencast", {
                "format": "jpeg", "quality": 88,
                "maxWidth": viewport["width"], "maxHeight": viewport["height"],
                "everyNthFrame": 1,
            })
            await asyncio.wait_for(self.first_frame.wait(), timeout=8)
        except BaseException:
            await self.abort()
            raise
        self.metrics["startMs"] = self.frames[0].at_ms
        self.metrics["state"] = "recording"

    async def _acknowledge(self, identifier):
        try:
            await self.session.send("Page.screencastFrameAck", {"sessionId": identifier})
        except Exception:
            self.stream_errors.add("Chromium did not acknowledge a compositor frame.")

    def _on_frame(self, event):
        task = asyncio.create_task(self._acknowledge(event["sessionId"]))
        self.acks.add(task)
        task.add_done_callback(self.acks.discard)
        if self.spool is None:
            return
        stamp = event["metadata"].get("timestamp")
        if stamp is None:
            self.stream_errors.add("A compositor frame had no presentation timestamp.")
            return
        at_ms = stamp * 1000
        if not math.isfinite(at_ms) or abs(at_ms - self.arm_ms) > MAX_SEC * 1000:
            self.stream_errors.add("A compositor frame was outside the recording window.")
            return
        if at_ms < self.arm_ms - 100 or self.frames and at_ms <= self.frames[-1].at_ms:
            return
        if self.spool.tell() >= MAX_SPOOL_BYTES:
            self.stream_errors.add("Exceeded the 2 GiB compositor capture limit.")
            return
        try:
            raw = base64.b64decode(event["data"], validate=True)
            offset = self.spool.tell()
            self.spool.write(raw)
        except (OSError, ValueError):
            self.stream_errors.add("A compositor frame could not be stored.")
            return
        self.frames.append(Frame(at_ms, offset, len(raw)))
        self.first_frame.set()

    async def _detach(self):
        if self.session is None:
            return
        self.session.remove_listener("Page.screencastFrame", self._on_frame)
        try:
            await self.session.send("Page.stopScreencast")
            await asyncio.gather(*self.acks, return_exceptions=True)
            await self.session.detach()
        except Exception:
            self.stream_errors.add("The compositor session disconnected during cleanup.")
        self.session = None

    async def stop(self):
        if self.session is None:
            return
        try:
            audio = await self.viewer.evaluate("() => window.__cinemaRecordAudio.end()")
            self.end_ms = audio["endMs"]
            self.metrics["audioPreroll"] = audio.get("preroll")
            self.metrics["directMedia"] = audio.get("mediaPaths", [])
            self.stream_errors.update(audio.get("mediaErrors", []))
            self.metrics["viewerGaps"] = [
                {"offsetSec": round((gap["atMs"] - self.metrics["startMs"]) / 1000, 3),
                 "durationMs": round(gap["durationMs"], 3)}
                for gap in audio["viewerGaps"]
            ]
        except Exception as error:
            audio = {"tracks": []}
            self.end_ms = self.frames[-1].at_ms if self.frames else self.arm_ms
            self.stream_errors.add(f"Viewer audio stop failed: {_failure(error)}")
        await self._detach()
        self.metrics["endMs"] = self.end_ms
        self.metrics["state"] = "acquired"
        self.frames = [frame for frame in self.frames if frame.at_ms <= self.end_ms]
        try:
            for index, track in enumerate(audio["tracks"]):
                try:
                    await self._collect_track(index, track)
                except Exception as error:
                    self.metrics["audioSources"][-1]["errors"].append(_failure(error))
        finally:
            await self._clear_tap()

    async def _collect_track(self, index, track):
        sample_rate = track["sampleRate"]
        mapping = clock_fit(track["clock"])
        timing = {
            "sampleRate": sample_rate, "clockSamples": len(track["clock"]),
            "requestedOffsetMs": round(track["requestedAt"] - self.metrics["startMs"], 3),
            "capturedSamples": track["frames"], "capturedPackets": track["chunks"],
            "flushState": track.get("flushState"), "errors": track["errors"],
        }
        if track.get("firstReceivedAt") is not None:
            timing["firstPacketOffsetMs"] = round(track["firstReceivedAt"] - self.metrics["startMs"], 3)
        self.metrics["audioSources"].append(timing)
        if not track["chunks"]:
            timing["errors"].append("No PCM was received from this AudioContext.")
            return
        if mapping is None:
            timing["errors"].append("No AudioContext output clock correlation was available.")
            return
        epoch, scale, residual = mapping
        file = Path(self.workdir.name) / f"track-{index}.f32"
        previous_end = None
        first_frame = None
        peak_db = None
        clipped = 0
        missing = 0
        received = 0
        timing["gaps"] = []
        with file.open("wb") as output:
            for start in range(0, track["chunks"], 32):
                chunks = await self.viewer.evaluate(
                    "([index,start]) => window.__cinemaRecordAudio.read(index,start,32)", [index, start]
                )
                if len(chunks) != min(32, track["chunks"] - start):
                    raise ValueError("PCM packet batch length differs from the viewer manifest.")
                for packet, chunk in enumerate(chunks, start):
                    if chunk["packet"] != packet:
                        raise ValueError("PCM packets arrived out of sequence.")
                    frame = chunk["frame"]
                    raw = base64.b64decode(chunk["pcm"], validate=True)
                    if not raw or len(raw) % 8:
                        raise ValueError("PCM packet did not contain complete stereo float frames.")
                    samples = array("f")
                    samples.frombytes(raw)
                    if sys.byteorder != "little":
                        samples.byteswap()
                    frames = len(samples) // 2
                    received += frames
                    end_frame = frame + frames
                    if first_frame is None:
                        first_frame = frame
                        timing["firstFrame"] = frame
                        timing["firstPacketFrames"] = frames
                    if previous_end is not None:
                        gap = frame - previous_end
                        if gap < 0:
                            # Keep a playable preview of the rest of this source.
                            # The original discontinuity still fails captureAudio.
                            timing["errors"].append(f"PCM at {frame} overlaps expected {previous_end} by {-gap} frames.")
                            if end_frame <= previous_end:
                                continue
                            raw = raw[-gap * 8:]
                            gap = 0
                        if gap:
                            timing["gaps"].append({"atSec": round((epoch-self.metrics["startMs"])/1000 + previous_end*scale/(1000*sample_rate), 4), "samples": gap})
                            missing += gap
                            output.write(bytes(gap * 8))
                    previous_end = end_frame
                    chunk_peak = pcm_stats(samples)
                    if chunk_peak is not None:
                        peak_db = max(peak_db, chunk_peak) if peak_db is not None else chunk_peak
                    if chunk_peak is not None and chunk_peak >= 0:
                        clipped += sum(abs(value) >= 1 for value in samples)
                    output.write(raw)
        if received != track["frames"]:
            raise ValueError("PCM sample count differs from the viewer manifest.")
        start_ms = epoch + first_frame * scale / sample_rate
        timing.update({
            "startOffsetMs": round(start_ms - self.metrics["startMs"], 3),
            "clockDriftPpm": round((scale - 1000) * 1000, 2),
            "clockResidualMs": round(residual, 3),
            "missingSamples": missing, "peakDbfs": peak_db, "clippedChannelSamples": clipped,
        })
        if track.get("activatedAt") is not None:
            timing["tapSetupMs"] = round(track["activatedAt"] - track["requestedAt"], 3)
        # Tune the resampling against the same viewer clock. Pre-roll and
        # quiet periods outside this context are padded in the mux.
        self.audio_files.append((file, round(sample_rate * 1000 / scale), start_ms))

    async def _clear_tap(self):
        if self.arm_ms is not None and not self.viewer.is_closed():
            try:
                await self.viewer.evaluate("() => window.__cinemaRecordAudio?.clear()")
            except Exception:
                self.stream_errors.add("The viewer audio tap disconnected during cleanup.")

    async def abort(self):
        await self._detach()
        await self._clear_tap()
        self.metrics["state"] = "aborted"
        self._close_files()

    def _close_files(self):
        if self.spool is not None:
            self.spool.close()
            self.spool = None
        if self.workdir is not None:
            self.workdir.cleanup()
            self.workdir = None

    async def finish(self):
        if self.session is not None:
            await self.stop()
        if self.metrics["state"] != "acquired":
            return
        try:
            await asyncio.to_thread(self._encode)
        except Exception as error:
            self.metrics["state"] = "failed"
            self.result["checks"]["captureDecode"] = "failed"
            self.result["errors"].append(f"Recording encode/validation failed: {_failure(error)}")
            raise
        finally:
            self._close_files()

    def _encode(self):
        selected = list(timeline(self.frames, self.end_ms))
        start_ms = self.metrics["startMs"]
        duration = len(selected) / FPS
        self.metrics.update(frame_metrics(self.frames, selected, self.end_ms))
        self.metrics["streamErrors"] = sorted(self.stream_errors)
        self.metrics["elapsedSec"] = round((self.end_ms - start_ms) / 1000, 3)
        output = Path(self.workdir.name) / "playback.mp4"
        command = [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "pipe:0",
        ]
        audio_filters = []
        for index, (file, rate, at_ms) in enumerate(self.audio_files, 1):
            command += ["-f", "f32le", "-ar", str(rate), "-ac", "2", "-i", str(file)]
            shift = round((at_ms - start_ms) * AUDIO_RATE / 1000)
            if shift >= 0:
                align = f"adelay={shift}S:all=1"
            else:
                align = f"atrim=start_sample={-shift},asetpts=PTS-STARTPTS"
            audio_filters.append(f"[{index}:a]aresample={AUDIO_RATE},{align}[a{index}]")
        command += ["-map", "0:v"]
        if audio_filters:
            inputs = "".join(f"[a{index}]" for index in range(1, len(audio_filters) + 1))
            mix = f"amix=inputs={len(audio_filters)}:normalize=0," if len(audio_filters) > 1 else ""
            command += [
                "-filter_complex", ";".join(audio_filters + [f"{inputs}{mix}apad[fx]"]),
                "-map", "[fx]", "-c:a", "aac", "-b:a", "160k",
            ]
        quick = self.result.get("quality") == "quick"
        command += [
            "-t", f"{duration:.9f}", "-c:v", "libx264", "-preset", "fast",
            "-crf", "22" if quick else "19", "-maxrate", "1800k", "-bufsize", "3600k",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(output),
        ]
        log = Path(self.workdir.name) / "ffmpeg.stderr"
        with log.open("wb") as stderr:
            with subprocess.Popen(command, stdin=subprocess.PIPE, stderr=stderr) as encoder:
                last = None
                raw = b""
                try:
                    for frame in selected:
                        if frame != last:
                            self.spool.seek(frame.offset)
                            raw = self.spool.read(frame.size)
                            last = frame
                        encoder.stdin.write(raw)
                    encoder.stdin.close()
                except (BrokenPipeError, OSError):
                    pass
                try:
                    encoder.wait(timeout=180)
                except subprocess.TimeoutExpired:
                    encoder.kill()
                    encoder.wait()
                    raise
                if encoder.returncode:
                    raise RuntimeError(log.read_text(errors="replace").strip())
        self._validate(output, duration)
        target = self.folder / output.name
        output.replace(target)
        self.result["artifacts"]["video"] = target.name

    def _validate(self, output, elapsed):
        info = json.loads(_run([
            "ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(output),
        ]).stdout)
        video = next(stream for stream in info["streams"] if stream["codec_type"] == "video")
        audio = next((stream for stream in info["streams"] if stream["codec_type"] == "audio"), None)
        command = [
            "ffmpeg", "-hide_banner", "-nostats", "-v", "info", "-xerror", "-i", str(output),
            "-vf", "blackdetect=d=0.2:pix_th=0.10,freezedetect=n=-60dB:d=0.5",
        ]
        if audio:
            command += ["-af", "silencedetect=n=-65dB:d=0.25,volumedetect"]
        decode = _run(command + ["-f", "null", "-"]).stderr.decode(errors="replace")
        _run([
            "ffmpeg", "-v", "error", "-xerror", "-ss", f"{elapsed / 2:.3f}", "-i", str(output),
            "-frames:v", "1", "-an", "-f", "null", "-",
        ])
        probing = self.metrics["container"] = {
            "width": video["width"], "height": video["height"], "videoCodec": video["codec_name"],
            "videoDurationSec": float(video["duration"]), "audioDurationSec": None,
            "durationSec": float(info["format"]["duration"]), "bytes": output.stat().st_size,
            "blackStartsSec": [float(value) for value in re.findall(r"black_start:([\d.]+)", decode)],
            "frozenStartsSec": [float(value) for value in re.findall(r"freeze_start: ([\d.]+)", decode)],
        }
        if audio:
            peak = re.search(r"max_volume: (-?[\d.]+) dB", decode)
            probing.update({
                "audioDurationSec": float(audio["duration"]), "audioCodec": audio["codec_name"],
                "audioSampleRate": int(audio["sample_rate"]),
                "audioPeakDbfs": float(peak[1]) if peak else None,
                "silenceStartsSec": [float(value) for value in re.findall(r"silence_start: (-?[\d.]+)", decode)],
                "silenceEndsSec": [float(value) for value in re.findall(r"silence_end: (-?[\d.]+)", decode)],
            })
        checks = self.result["checks"]
        integrity = (
            abs(probing["videoDurationSec"] - elapsed) <= 1 / FPS
            and abs(probing["durationSec"] - self.metrics["elapsedSec"]) <= .05
            and int(video.get("nb_frames", self.metrics["outputFrames"])) == self.metrics["outputFrames"]
            and video["width"] == self.metrics["viewport"]["width"]
            and video["height"] == self.metrics["viewport"]["height"]
            and not self.stream_errors
        )
        sound_ok = (
            audio and abs(probing["audioDurationSec"] - elapsed) <= .05
            and any(track.get("peakDbfs") is not None for track in self.metrics["audioSources"])
            and all(not track["errors"] and track["missingSamples"] == 0
                    and track["clockResidualMs"] <= 50 and track["clippedChannelSamples"] == 0
                    for track in self.metrics["audioSources"])
        )
        audio_required = expects_audio(self.result.get("options", {}))
        checks["captureDecode"] = "passed" if integrity else "failed"
        checks["captureAudio"] = ("passed" if sound_ok else "failed") if audio_required else "untested"
        checks["capturePacing"] = "passed" if not self.metrics["sourceGaps"] else "failed"
        self.metrics["state"] = "complete" if integrity and (sound_ok or not audio_required) else "incomplete"


def _onsets(active, resolution):
    return [index * resolution for index, value in enumerate(active) if value and (index == 0 or not active[index - 1])]


def _calibration_onsets(video):
    picture = _run([
        "ffmpeg", "-v", "error", "-i", str(video), "-an",
        "-vf", "crop=16:16:24:24,scale=1:1", "-pix_fmt", "rgb24", "-f", "rawvideo", "-",
    ]).stdout
    visual = _onsets([
        red > 180 and green < 90 and blue > 180
        for red, green, blue in zip(picture[::3], picture[1::3], picture[2::3])
    ], 1 / FPS)
    wave = _run([
        "ffmpeg", "-v", "error", "-i", str(video), "-vn", "-ac", "1", "-ar", str(AUDIO_RATE),
        "-f", "f32le", "-",
    ]).stdout
    pcm = array("f")
    pcm.frombytes(wave)
    if sys.byteorder != "little":
        pcm.byteswap()
    window = AUDIO_RATE // 200
    audible = _onsets([
        max(map(abs, pcm[start:start + window])) >= .04
        for start in range(0, len(pcm), window)
    ], window / AUDIO_RATE)
    return visual, audible


async def calibrate(viewer, folder, quality="review"):
    """Measure three paired DOM and audio cue onsets in a disposable local page.

    Before calling, navigate the page to a clean, secure QA origin and install
    the recorder into its context. This function replaces its DOM contents.
    """
    if not await viewer.evaluate("() => isSecureContext && !!window.__cinemaRecordAudio"):
        raise RuntimeError("Calibration needs a blank page on a secure QA origin and recorder.install().")
    folder = Path(folder)
    result = {
        "quality": quality, "options": {"sound": True},
        "checks": {}, "errors": [], "artifacts": {},
    }
    rec = Recorder(viewer, folder, result)
    script = Path(__file__).with_name("recorder-calibration.js").read_text(encoding="utf-8")
    await viewer.evaluate(script)
    try:
        await rec.start()
        cues = await viewer.evaluate("() => window.__cinemaCalibration.run()")
        await rec.stop()
        await rec.finish()
    finally:
        if rec.workdir is not None:
            await rec.abort()
        if not viewer.is_closed():
            await viewer.evaluate("() => window.__cinemaCalibration?.close()")
    try:
        visual, audible = await asyncio.to_thread(_calibration_onsets, folder / "playback.mp4")
        offsets = [round((a - v) * 1000, 2) for a, v in zip(audible, visual)]
        passed = len(visual) == len(audible) == 3 and max(map(abs, offsets)) <= 100
        if passed:
            passed = max(offsets) - min(offsets) <= 67
        result["alignment"] = {
            "method": "decoded color overlay and PCM threshold, same viewer callback",
            "visualSec": visual, "audioSec": audible, "audioMinusVisualMs": offsets,
            "driftMs": offsets[-1] - offsets[0] if len(offsets) >= 2 else None,
            "stampedCueSec": [round((at - result["capture"]["startMs"]) / 1000, 3) for at in cues],
        }
        result["checks"]["captureAlignment"] = "passed" if passed else "failed"
    except Exception as error:
        result["checks"]["captureAlignment"] = "failed"
        result["errors"].append(f"Calibration could not decode cue onsets: {_failure(error)}")
    (folder / "calibration.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return result
