"""Portable offline Music Sync for nuddel Cinema. Requires Python 3.11+, Node and Git."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

from music_library import (
    MANIFEST,
    _json,
    _plain,
    _write_json,
    digest,
    get_library,
    inspect,
    set_library,
)
from datetime import datetime

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
NAMES = dict(
    agent="Men in Black",
    dig="Minecraft",
    kernel="First Kernel",
    kiss="Kiss Cam",
    tunnel="Rotating Corridor",
    nope="NOPE",
    oz="Oz",
    cctv="CCTV",
    horizon="Sky Exit",
    western="Western",
    sorting="Sorting Hat",
    whiplash="Whiplash",
    lotr="LOTR Balrog",
    heist="Golden Heist",
    ufo="UFO",
    dementors="Dementors",
    **{"dune-training": "Dune", "marauders-map": "Marauder’s Map"},
)


def choose():
    try:
        import tkinter
        from tkinter import filedialog

        window = tkinter.Tk()
        window.withdraw()
        try:
            return filedialog.askdirectory(
                title="Select Cinema Event Music (with index.json)", mustexist=True
            )
        finally:
            window.destroy()
    except (ImportError, RuntimeError):
        return input("Music folder > ").strip().strip('"')


def validate(folder):
    folder = _plain(folder.expanduser().absolute())
    if (
        not folder.is_dir()
        or folder.is_relative_to(ROOT)
        or ROOT.is_relative_to(folder)
    ):
        raise ValueError("Choose a music folder outside the Cinema checkout.")
    if (
        not _plain(folder / "index.json").is_file()
        and not _plain(ROOT / ".private/media.json").is_file()
    ):
        raise ValueError(
            "Copy index.json with the music folder. It identifies the approved cuts."
        )
    return folder


def report(result):
    # Rules use only the event code. No browser, OBS connection or playback.
    check = subprocess.run(
        ["node", str(HERE / "music_late.cjs"), str(ROOT)],
        capture_output=True,
        text=True,
        encoding="utf8",
        timeout=35,
    )
    if not check.stdout:
        raise ValueError("Cue checks could not run. Check the Node installation.")
    rules = json.loads(check.stdout)["results"]
    catalog = _json(MANIFEST)["events"]
    if set(rules) != set(catalog) or set(NAMES) != set(catalog):
        raise ValueError("Unexpected event list. Update Music Sync with Cinema.")
    media = {r["path"]: r for r in result["files"] + result["dependencies"]}
    hashes = {name: row.get("sha256") for name, row in media.items()}
    events = []
    for key, spec in catalog.items():
        files = spec["tracks"] + spec.get("dependencies", [])
        inputs = (
            set(files)
            | set(spec.get("cueInputs", []))
            | set(rules[key]["inputs"])
            | {
                "shared/local-scores.json",
                "shared/local-clips.json",
                "control.html",
                "music-sync/music-manifest.json",
                "music-sync/music_late.cjs",
            }
        )
        for rel in sorted(inputs):
            if rel not in hashes:
                file = _plain(ROOT / rel)
                hashes[rel] = digest(file) if file.is_file() else None
        effects = key in ("heist", "ufo")
        timing = "effects-only" if effects else "untested"
        if rules[key]["status"] != "passed":
            timing = "failed"
            print(NAMES[key], rules[key].get("error", "cue rule failed"))
        events.append(
            dict(
                id=key,
                name=NAMES[key],
                effects=effects,
                files=files,
                inputs=sorted(inputs),
                logic=rules[key]["status"],
                timing=timing,
                warning=False,
            )
        )
    data = dict(
        schema=1,
        source="portable",
        checked=datetime.now().astimezone().isoformat(),
        hashes=hashes,
        media={k: v["status"] for k, v in media.items()},
        events=events,
    )
    receipt = _plain(ROOT / ".private/music-status.json")
    # Never overwrite the Lab's independent playback and capture evidence.
    if receipt.exists() and _json(receipt).get("source") != "portable":
        print("Existing Lab receipt preserved. Refresh playback evidence in the Lab.")
    else:
        _write_json(receipt, data)
    passed = sum(x["status"] == "passed" for x in rules.values())
    print(
        f"{passed}/{len(rules)} event rule checks passed. Live playback was not tested."
    )
    return passed == len(rules)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "folder", type=Path, nargs="?", help="Trusted private music folder"
    )
    parser.add_argument("--interactive", action="store_true")
    parser.add_argument(
        "--restore",
        action="store_true",
        help="Copy missing exact matches after preview",
    )
    args = parser.parse_args()
    folder = args.folder or get_library()
    if args.interactive and not args.folder and not (folder / "index.json").is_file():
        picked = choose()
        if not picked:
            return 0
        folder = Path(picked)
    while True:
        try:
            folder = validate(folder)
        except ValueError as error:
            if not args.interactive:
                raise
            print(error)
            picked = choose()
            if not picked:
                return 1
            folder = Path(picked)
            continue
        print("\nMusic folder:", folder)
        result = inspect(ROOT, folder)
        if args.interactive or args.restore:
            set_library(folder)
        for item in result["files"]:
            print(
                "ready to copy" if item.get("restorable") else item["status"],
                item["path"],
            )
        missing = sum(bool(x.get("restorable")) for x in result["files"])
        print(
            f"{result['verified']}/{len(result['files'])} scores matched. {missing} can be restored."
        )
        if args.interactive:
            choice = (
                input("[R] Restore missing   [F] Choose folder   [Enter] Check only > ")
                .strip()
                .lower()
            )
            if choice == "f":
                picked = choose()
                if not picked:
                    return 0
                folder = Path(picked)
                continue
        if args.restore or args.interactive and choice == "r":
            result = inspect(ROOT, folder, restore=True)
            print(
                f"Restored {result['restored']}. {result['verified']}/{len(result['files'])} scores matched."
            )
        break
    others = [r for r in result["dependencies"] if r["status"] != "matched"]
    if others:
        private = sum(row["kind"] != "bundled" for row in others)
        if private:
            print(f"{private} separate film or stem dependencies need private setup. See music-sync/README.md.")
        if private != len(others):
            print("Check bundled event files against your Git checkout.")
        for item in others:
            print(item["status"], item["path"])
    good = report(result)
    return int(not good or result["verified"] != len(result["files"]) or bool(others))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        sys.exit("Music Sync: " + str(exc))
