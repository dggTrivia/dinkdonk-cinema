"""Nuddel Cinema local music preflight, recovery and isolated cue verification."""

import argparse
import datetime
import html
import json
import hashlib
import subprocess
import sys
import time
from pathlib import Path

from portable_music import (
    MUSIC_SYNC,
    digest,
    MANIFEST,
    inspect,
    get_library,
    set_library,
    _write_json,
    _plain,
)
from stage_candidate import snapshot
from isolation import DEV, EVIDENCE, LAB, SOURCE, check_movie, validate_workspace
from check_cues import (
    event_inputs,
    event_fingerprint,
    checker_version,
    cases,
    TRACKS,
    MUSIC_TOGGLE,
)

REPORTS = EVIDENCE / "music-sync"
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
EFFECTS = {"heist", "ufo"}


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.exists() else {}


def merge_results(cache, result):
    if result.get("schema") != 2 or result.get("checkerVersion") != checker_version():
        raise ValueError("Cue report is from a different checker. Run timing again.")
    for key, row in result["events"].items():
        if key not in NAMES or not row.get("fingerprint"):
            raise ValueError("Unknown or incomplete timing result")
        cache[key] = dict(
            row,
            build=result["build"],
            checked=result.get("checked")
            or datetime.datetime.now().astimezone().isoformat(),
        )


def verdict(key, row, fingerprint, available):
    if not available:
        return "stale"
    if not row:
        return "untested"
    if row.get("fingerprint") != fingerprint:
        return "stale"
    runs = row.get("runs") or []
    if row.get("status") == "failed" or any(r.get("status") == "failed" for r in runs):
        return "failed"
    if (
        not row.get("completed")
        or not runs
        or any(r.get("status") not in ("partial", "verified") for r in runs)
    ):
        return "untested"
    expected = [dict(case, deep=row.get("deep", False)) for case in cases(key)]
    if row.get("switches") and key in MUSIC_TOGGLE:
        expected.append(dict(expected[0], musicOff=True))
    if len(runs) != len(expected) or any(
        v not in [r.get("variant") for r in runs] for v in expected
    ):
        return "untested"
    if not row.get("openingVerified"):
        return "partial"
    for run in runs:
        if run["variant"].get("musicOff"):
            continue
        if not run.get("openingVerified") or not run.get("token"):
            return "untested"
        if key == "ufo":
            if not run.get("oscillatorStarts"):
                return "untested"
            continue
        if key == "tunnel":
            if abs(run.get("platePositionDelta", 999)) > 0.45:
                return "failed"
            continue
        sample = next(
            (x for x in run.get("observed", []) if x["path"] == "/" + TRACKS[key][0]),
            None,
        )
        if (
            not sample
            or not sample.get("playing")
            or not run.get("checkpoints")
            or "expectedPosition" not in run
        ):
            return "untested"
        # Wall-clock offsets alone miss a media clock that is stuck or drifting.
        expected_time = run["checkpoints"][0]["showTime"] - (
            11 if key == "heist" else 0
        )
        delta = sample["current"]["position"] - run["expectedPosition"] - expected_time
        run["observedClockDelta"] = delta
        if (
            abs(delta) > 0.45
            or abs(sample["playing"]["position"] - run["expectedPosition"]) > 0.25
        ):
            return "failed"
    if key in EFFECTS:
        return "effects-only"
    return "opening"


def attach_capture(cache, result):
    key = result.get("event")
    row = cache.get(key)
    if not row or not result.get("build") or row.get("build") != result["build"]:
        raise ValueError("The recording must match the event and tested build.")
    checks = result.get("checks", {})
    names = {
        "captureAudio": "audio integrity",
        "captureDecode": "decode",
        "capturePacing": "video pacing",
    }
    row["captureWarnings"] = [
        label + " " + str(checks.get(check, "untested"))
        for check, label in names.items()
        if checks.get(check) != "passed"
    ]
    row["recording"] = {
        "run": result.get("run"),
        "checks": {k: checks.get(k) for k in names},
    }


def logic_report(root, folder):
    """Evaluate authored late-cue functions offline and compare their source hashes."""
    path = folder / "late-cues.json"
    script = MUSIC_SYNC / "music_late.cjs"
    candidate = LAB if LAB.is_dir() else root
    probe = subprocess.run(
        ["node", str(script), str(candidate)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=25,
    )
    if not probe.stdout:
        raise ValueError("Cannot run isolated cue rules: " + probe.stderr[:200])
    data = json.loads(probe.stdout)
    for item in data["results"].values():
        for rel, sha in item["inputs"].items():
            source = _plain(root / rel)
            if (
                not source.is_file()
                or hashlib.sha256(
                    source.read_bytes().replace(b"\r\n", b"\n")
                ).hexdigest()
                != sha
            ):
                item["status"] = "stale"
                break
    _write_json(path, data)
    return data["results"]


def scan(root, cache, restore=False, logic=None):
    start = time.monotonic()
    catalog = read(MANIFEST)["events"]
    if set(catalog) != set(NAMES):
        raise ValueError("Update event names and cue checks for the new catalog.")
    result = inspect(root, restore=restore)
    media = {r["path"]: r for r in result["files"] + result["dependencies"]}
    hashes = {p: r.get("sha256") for p, r in media.items()}
    events = []
    for key, spec in catalog.items():
        files = spec["tracks"] + spec.get("dependencies", [])
        inputs = event_inputs(root, key)
        for rel in inputs:
            if rel not in hashes:
                path = _plain(root / rel)
                hashes[rel] = digest(path) if path.is_file() else None
        available = all(media[p]["status"] == "matched" for p in files)
        evidence = cache.get(key, {})
        timing = verdict(key, evidence, event_fingerprint(root, key), available)
        rule = (logic or {}).get(key, {})
        if rule.get("status") in ("failed", "stale"):
            timing = rule["status"]
        for rel in rule.get("inputs", {}):
            if rel not in inputs:
                inputs.append(rel)
                hashes[rel] = digest(root / rel) if (root / rel).is_file() else None
        events.append(
            dict(
                id=key,
                name=NAMES[key],
                effects=key in EFFECTS,
                files=files,
                inputs=inputs,
                timing=timing,
                logic=rule.get("status"),
                warning=bool(evidence.get("captureWarnings")),
            )
        )
    receipt = dict(
        schema=1,
        checked=datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
        hashes=hashes,
        media={p: r["status"] for p, r in media.items()},
        events=events,
    )
    return receipt, result, time.monotonic() - start


def display(receipt, result, elapsed, folder, cache):
    esc = html.escape
    states = receipt["media"]
    print(f"\nMusic folder   {get_library()}")
    if not get_library().is_dir():
        print(
            "Library unavailable. Installed files can still match the private index. Use F to select a folder."
        )
    print(f"Scores         {result['verified']}/{len(result['files'])} matched")
    print(
        f"Clips & stems  {sum(r['status']=='matched' for r in result['dependencies'])}/{len(result['dependencies'])} matched"
    )
    print(f"Checked in     {elapsed:.2f}s")
    if result["restored"]:
        print("Restored      ", result["restored"])
    lines = []
    for event in receipt["events"]:
        files = event["files"]
        issues = [p for p in files if states[p] != "matched"]
        label = (
            "built in"
            if event["effects"]
            else ", ".join(states[p] for p in issues) or "matched"
        )
        warning = (
            (" - recording " + ", ".join(cache[event["id"]]["captureWarnings"]))
            if event["warning"]
            else ""
        )
        state = "Start checked" if event["timing"] == "opening" else event["timing"]
        rule = event.get("logic") or "untested"
        print(f"{event['name']:21} {label:15} {state:15} Rules {rule}{warning}")
        measured = []
        if event["timing"] in ("opening", "failed", "partial"):
            for run in cache.get(event["id"], {}).get("runs", []):
                delta = run.get("observedClockDelta", run.get("platePositionDelta"))
                if delta is not None:
                    measured.append(f"{delta*1000:+.0f} ms")
        lines.append(
            "<tr>"
            + "".join(
                "<td>" + esc(x) + "</td>"
                for x in [
                    event["name"],
                    label,
                    state + warning,
                    ", ".join(measured) or "-",
                    rule,
                    ", ".join(Path(p).name for p in files),
                ]
            )
            + "</tr>"
        )
    errors = []
    for row in result["files"] + result["dependencies"]:
        if row["status"] != "matched":
            issue = (
                row["path"]
                + " - "
                + row["status"]
                + " - "
                + (
                    "can restore"
                    if row.get("restorable")
                    else row.get("reason", "check manually")
                )
            )
            errors.append("<li>" + esc(issue) + "</li>")
            print(issue)
    _write_json(
        folder / "report.json",
        dict(receipt=receipt, inspection=result, evidence=cache, elapsed=elapsed),
    )
    page = (
        """<!doctype html><meta charset=utf-8><title>Nuddel Cinema - Music Sync</title>
<style>body{background:#141622;color:#d8dded;font:16px system-ui;margin:4% auto;max-width:1040px;padding:0 20px}
h1,a{color:#bfaeff}td,th{text-align:left;padding:10px;border-bottom:1px solid #374058}li{color:#ffcf88}table{width:100%}</style>
<h1>Nuddel Cinema - Music Sync</h1><p>"""
        + esc(receipt["checked"])
        + f" - {list(states.values()).count('matched')}/{len(states)} files matched</p><ul>"
        + "".join(errors)
        + """</ul>
<p>Opening checks use observed playback. Cue rules test selected timing functions offline. Neither certifies the full audio mix. Stale results need another Lab check. Capture warnings concern the recorder.</p>
<p>Clock differences compare the song with the first sampled show cue. Tunnel uses film entry. Multiple values are separate variants.</p>
<table><tr><th>Event<th>Files<th>Playback<th>Clock difference<th>Cue rules<th>Sources</tr>"""
        + "".join(lines)
        + '</table><p><a href="report.json">Playback evidence</a> &middot; <a href="late-cues.json">Cue rule measurements</a></p>'
    )
    (folder / "report.html").write_text(page, encoding="utf8")


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--checkout", type=Path, default=SOURCE)
    cli.add_argument("--set-library", type=Path)
    cli.add_argument(
        "--publish-status",
        action="store_true",
        help="Refresh the private dashboard receipt",
    )
    cli.add_argument("--import-results", type=Path)
    cli.add_argument(
        "--capture-result",
        type=Path,
        help="Attach capture checks from a matching Lab result.json",
    )
    group = cli.add_mutually_exclusive_group()
    group.add_argument("--restore", action="store_true")
    group.add_argument("--interactive", action="store_true")
    group.add_argument(
        "--sync", action="store_true", help="Test changed or untested shows only"
    )
    group.add_argument(
        "--deep", nargs="+", choices=sorted(NAMES), help="Repeat selected cue probes"
    )
    args = cli.parse_args(argv)
    validate_workspace()
    root = _plain(args.checkout.absolute()).resolve(strict=True)
    if (
        args.publish_status
        or args.interactive
        or args.restore
        or args.sync
        or args.deep
    ):
        private = _plain(root / ".private")
        if not _plain(private / "media.json").is_file():
            raise ValueError(
                "Select a private checkout with .private/media.json before using Music Sync."
            )
    if args.set_library:
        set_library(args.set_library)
    folder = REPORTS if root == SOURCE.resolve() else REPORTS / "candidate-reports"
    cachepath = folder / "cue-cache.json"
    cache = read(cachepath)
    if args.import_results:
        merge_results(cache, read(args.import_results))
    if args.capture_result:
        attach_capture(cache, read(args.capture_result))
    if args.import_results or args.capture_result:
        _write_json(cachepath, cache)
    action = (
        "restore" if args.restore else "test" if args.sync or args.deep else "preview"
    )
    code = 0
    while True:
        if action == "restore":
            check_movie()
        logic = logic_report(root, folder)
        receipt, result, elapsed = scan(root, cache, action == "restore", logic)
        display(receipt, result, elapsed, folder, cache)
        if (
            args.publish_status
            or args.interactive
            or args.restore
            or args.sync
            or args.deep
        ):
            _write_json(private / "music-status.json", receipt)
        needs = [
            e["id"]
            for e in receipt["events"]
            if e["timing"] in ("failed", "stale", "untested", "partial")
        ]
        problems = any(
            r["status"] != "matched" for r in result["files"] + result["dependencies"]
        )
        print("Report        ", folder / "report.html")
        if action == "test":
            chosen = args.deep or needs
            if not chosen:
                print(
                    "No new or changed cues. Partial results still have unmeasured cues."
                )
            elif problems:
                print("Resolve file issues before testing playback.")
                code = 1
            else:
                check_movie()
                if not LAB.exists() or any(
                    event_fingerprint(LAB, k) != event_fingerprint(root, k)
                    for k in chosen
                ):
                    if root != SOURCE.resolve():
                        raise ValueError(
                            "Isolated next does not match the requested candidate."
                        )
                    print(
                        "Refreshing isolated next. The previous snapshot will be preserved."
                    )
                    snapshot("next")
                if any(
                    event_fingerprint(LAB, k) != event_fingerprint(root, k)
                    for k in chosen
                ):
                    raise ValueError("Staged version mismatch. No tests run.")
                run = folder / (
                    "run-"
                    + datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
                    + ".json"
                )
                for k in chosen:
                    cache.pop(k, None)
                _write_json(cachepath, cache)
                pending, _, _ = scan(root, cache)
                _write_json(private / "music-status.json", pending)
                code = subprocess.call(
                    [
                        sys.executable,
                        str(DEV / "tools/check_cues.py"),
                        *chosen,
                        *(["--deep", "--switches"] if args.deep else ["--switches"]),
                        "--output",
                        str(run),
                    ],
                    cwd=DEV,
                )
                if run.exists():
                    merge_results(cache, read(run))
                    _write_json(cachepath, cache)
                action = "preview"
                continue
        if not args.interactive:
            return int(
                bool(
                    code
                    or problems
                    or any(e["timing"] == "failed" for e in receipt["events"])
                    or (args.sync or args.deep)
                    and set(args.deep or needs).intersection(needs)
                )
            )
        choice = (
            input(
                "\n[R] Restore missing   [T] Test changed cues   [O] Open report\n[F] Choose folder     [Enter] Exit  > "
            )
            .strip()
            .lower()
        )
        if not choice:
            return 0
        if choice == "o":
            import webbrowser

            webbrowser.open((folder / "report.html").resolve().as_uri())
        if choice == "f":
            path = input("Local folder (blank to cancel) > ").strip().strip('"')
            if path:
                set_library(path)
        action = {"r": "restore", "t": "test"}.get(choice, "preview")


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        sys.exit("Music Sync: " + str(error))
