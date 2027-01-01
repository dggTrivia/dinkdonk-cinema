"""Regression tests for status reporting and private merge recovery."""

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import music_sync as sync


def observed(key="agent"):
    return dict(
        fingerprint="same",
        completed=True,
        openingVerified=True,
        status="partial",
        runs=[
            dict(
                variant={"deep": False},
                status="partial",
                openingVerified=True,
                token="run-id",
                expectedPosition=0,
                checkpoints=[{"showTime": 2}],
                observed=[
                    dict(
                        path="/" + sync.TRACKS[key][0],
                        playing={"position": 0},
                        current={"position": 2},
                    )
                ],
            )
        ],
    )


class MusicStatus(unittest.TestCase):
    def test_incomplete_or_changed(self):
        row = observed()
        self.assertEqual(sync.verdict("agent", row, "same", True), "opening")
        self.assertEqual(sync.verdict("agent", row, "other", True), "stale")
        self.assertEqual(sync.verdict("agent", row, "same", False), "stale")
        self.assertEqual(
            sync.verdict("agent", dict(row, completed=False), "same", True), "untested"
        )
        self.assertEqual(
            sync.verdict("agent", dict(row, switches=True), "same", True), "untested"
        )
        self.assertEqual(sync.verdict("kiss", row, "same", True), "untested")
        self.assertEqual(sync.verdict("sorting", row, "same", True), "untested")
        self.assertEqual(sync.verdict("tunnel", row, "same", True), "untested")

    def test_observed_drift_and_foley_failure(self):
        row = observed()
        row["runs"][0]["observed"][0]["current"]["position"] = 1
        self.assertEqual(sync.verdict("agent", row, "same", True), "failed")
        self.assertEqual(
            sync.verdict("heist", dict(row, status="failed"), "same", True), "failed"
        )

    def test_no_public_restore(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(sync, "scan") as scan:
            with self.assertRaisesRegex(ValueError, "private checkout"):
                sync.main(["--checkout", temp, "--restore"])
            scan.assert_not_called()

    def test_wrong_checker(self):
        with self.assertRaises(ValueError):
            sync.merge_results(
                {}, dict(schema=2, checkerVersion="unrelated", events={})
            )


def rehearse_restore():
    """Opt-in integration test. Read the existing Lab, write only into a temporary repo."""
    lab = sync.LAB.resolve()
    if not (lab / ".private/media.json").is_file():
        raise SystemExit("Restore regression requires a staged private next snapshot.")
    manifest = sync.read(sync.MANIFEST)
    with tempfile.TemporaryDirectory(prefix="cinema-merge-") as tmp:
        root = Path(tmp).resolve()
        subprocess.run(["git", "init", "-q", str(root)], check=True)
        scores = {entry["path"] for entry in manifest["recordings"].values()}
        total_media = len(scores) + len(manifest["clips"]) + len(manifest["originals"])
        paths = {
            ".gitignore",
            ".private/media.json",
            "shared/local-clips.json",
            "shared/local-scores.json",
        }
        for key in manifest["events"]:
            paths.update(sync.event_inputs(lab, key))
        for name in paths - scores:
            dest = root / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(lab / name, dest)
        with patch.object(sync, "REPORTS", root / "checks"):
            assert sync.main(["--checkout", str(root)]) == 1
            out = root / "checks/candidate-reports/report.json"
            preview = sync.read(out)["inspection"]
            assert sum(bool(r.get("restorable")) for r in preview["files"]) == len(scores)
            assert sync.main(["--checkout", str(root), "--restore"]) == 0
            report = sync.read(out)
            assert report["inspection"]["restored"] == len(scores)
            assert list(report["receipt"]["media"].values()).count("matched") == total_media
            assert sync.main(["--checkout", str(root), "--restore"]) == 0
            assert sync.read(out)["inspection"]["restored"] == 0
            for event in manifest["events"]:
                assert sync.event_fingerprint(lab, event) == sync.event_fingerprint(
                    root, event
                ), event
            before = sync.event_fingerprint(root, "agent")
            other = sync.event_fingerprint(root, "nope")
            with (root / "special-events/agent/event.js").open("ab") as f:
                f.write(b"\n// disposable change\n")
            assert before != sync.event_fingerprint(root, "agent")
            assert other == sync.event_fingerprint(root, "nope")
            print(
                f"PASS: {len(scores)} previewed and restored, all {total_media} matched, "
                "repeat wrote zero, isolated invalidation passed."
            )


if __name__ == "__main__":
    import sys

    if sys.argv[1:] == ["--rehearse-restore"]:
        rehearse_restore()
    else:
        unittest.main()
