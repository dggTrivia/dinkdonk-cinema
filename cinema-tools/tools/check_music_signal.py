"""Check decoded signal in the isolated Lab. No audio is saved or played."""

import json
import math
import subprocess
import struct
from isolation import LAB, EVIDENCE, validate_workspace
from portable_music import MANIFEST, _plain, _write_json, digest, inspect


def run():
    validate_workspace()
    manifest = json.loads(MANIFEST.read_text(encoding="utf8"))
    paths = [v["path"] for v in manifest["recordings"].values()]
    paths += manifest["clips"] + [
        ".private/originals/" + x for x in manifest["originals"]
    ]
    if not LAB.is_dir():
        raise ValueError("Stage an isolated next snapshot before checking media.")
    result = inspect(LAB)
    approved = {row["path"]: row for row in result["files"] + result["dependencies"]}
    report = {}
    for rel in paths:
        row = approved[rel]
        if row["status"] != "matched":
            report[rel] = {"status": "untested", "media": row["status"]}
            continue
        src = _plain(LAB / rel)
        if digest(src) != row["sha256"]:
            report[rel] = {"status": "untested", "media": "changed"}
            continue
        p = subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-loglevel",
                "error",
                "-threads",
                "1",
                "-i",
                str(src),
                "-map",
                "0:a:0",
                "-vn",
                "-ac",
                "1",
                "-ar",
                "8000",
                "-f",
                "s16le",
                "pipe:1",
            ],
            capture_output=True,
        )
        if digest(src) != row["sha256"]:
            report[rel] = {"status": "untested", "media": "changed"}
            continue
        if p.returncode or not p.stdout:
            report[rel] = {"status": "no decoded audio"}
            continue
        levels = []
        for i in range(0, len(p.stdout), 4000):
            block = p.stdout[i : i + 4000]
            rms = math.sqrt(
                sum(x * x for x, in struct.iter_unpack("<h", block)) / (len(block) // 2)
            )
            levels.append(round(20 * math.log10(max(0.0001, rms) / 32768), 2))
        report[rel] = dict(
            status="signal" if max(levels) > -60 else "quiet",
            sha256=row["sha256"],
            duration=len(p.stdout) / 16000,
            peakQuarterSecondRmsDb=max(levels),
            firstSignal=next((i / 4 for i, x in enumerate(levels) if x > -60), None),
        )
        if "kiss-the-ring" in rel:
            report[rel]["shieldWindowRmsDb"] = {
                str(i / 4): levels[i] for i in range(240, min(len(levels), 264))
            }
    _write_json(EVIDENCE / "music-sync/signal.json", report)
    for name, item in report.items():
        print(name, item["status"], item.get("duration"), item.get("firstSignal"))


if __name__ == "__main__":
    try:
        run()
    except (OSError, ValueError) as error:
        raise SystemExit("Music signal: " + str(error)) from None
