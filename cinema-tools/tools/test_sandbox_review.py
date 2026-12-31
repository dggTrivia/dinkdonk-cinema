import json
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from sandbox_review import compare, render


class SandboxReviewTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        self.a = root / "a"
        self.b = root / "b"
        self.out = root / "comparison"
        self.a.mkdir()
        self.b.mkdir()

    def make_run(self, folder, *, scenario="room-tour", color="blue"):
        label = "model-normal" if scenario == "inspect" else "lobby-ready"
        result = {
            "schema": 2, "run": folder.name, "target": "v2", "build": "fixture-build",
            "event": None, "room": "lobby", "scenario": scenario, "quality": "quick",
            "fixture": {"guests": 12, "seed": 42, "layout": "spread"}, "options": {},
            "checks": {"sceneReady": "passed", "audio": "untested"},
            "frames": [{"label": label, "file": "frame.jpg", "time": 1.2, "panel": False, "camera": {"position": [0,0,1]}}],
            "observations": [{"label": label, "room": "lobby", "phase": "seating", "occupied": 0}],
            "state": "complete", "artifacts": {}, "errors": [],
        }
        Image.new("RGB", (320, 180), color).save(folder / "frame.jpg")
        return result

    def save(self, a, b):
        for folder, result in ((self.a, a), (self.b, b)):
            (folder / "result.json").write_text(json.dumps(result), encoding="utf8")

    def test_run_review_files_and_seek_contract(self):
        r = self.make_run(self.a)
        r["artifacts"]["video"] = "playback.mp4"
        (self.a / "playback.mp4").touch()
        r["capture"] = {"container": {"durationSec": 8}}
        r["errors"] = ["<script>example</script>"]
        render(self.a, r)
        self.assertEqual(r["artifacts"]["storyboard"], "storyboard.jpg")
        self.assertEqual(r["artifacts"]["review"], "index.html")
        with Image.open(self.a / "storyboard.jpg") as board:
            self.assertEqual(board.format, "JPEG")
        page = (self.a / "index.html").read_text(encoding="utf8")
        self.assertIn('id="movie"', page)
        self.assertGreaterEqual(page.count('type="button" data-t='), 3)
        self.assertIn('data-t="1.200000"', page)
        self.assertIn('href="frame.jpg"', page)
        self.assertIn("&lt;script&gt;example", page)

    def test_clip_skips_panel_and_validates_section(self):
        from sandbox_review import checkpoint_clip
        from unittest.mock import patch
        run = self.make_run(self.a)
        run["capture"] = {"container": {"durationSec": 15}}
        run["artifacts"]["video"] = "playback.mp4"
        (self.a / "playback.mp4").touch()
        run["frames"] += [dict(run["frames"][0], label="panel", panel=True, time=3),
                          dict(run["frames"][0], label="returned", time=8)]
        with patch("review.ff") as ff:
            for section in ("panel", "../file"):
                with self.assertRaises(ValueError):
                    checkpoint_clip(self.a, run, section, 2)
            checkpoint_clip(self.a, run, "lobby-ready", 2)
            ff.assert_called_once()
            self.assertEqual(run["clip"]["startSec"], 0)
            self.assertEqual(run["clip"]["endSec"], 10)

    def test_same_build_noise_and_standalone_files(self):
        a, b = self.make_run(self.a), self.make_run(self.b)
        self.save(a, b)
        result = compare(self.a, self.b, self.out)
        self.assertIs(result["sameBuild"], True)
        self.assertEqual(result["state"], "complete")
        self.assertEqual(result["pairs"][0]["changedPercentAt16"], 0)
        self.assertEqual(result["checks"]["performance"], "untested")
        self.assertEqual(json.loads((self.out / "result.json").read_text(encoding="utf8")), result)
        self.assertTrue((self.out / "pair-01.jpg").is_file())
        self.assertTrue((self.out / "comparison.jpg").is_file())
        self.assertIn("estimate variation", (self.out / "index.html").read_text(encoding="utf8"))

    def test_displacement_failed_control_and_timing_diagnostics(self):
        a = self.make_run(self.a, scenario="inspect")
        b = self.make_run(self.b, scenario="inspect", color="red")
        reference = {"path": "lobby/prop", "visible": True, "transform": {"position": [0, 0, 0]}}
        a["model"] = reference
        b["model"] = reference | {"displaced": {"transform": {"position": [1, 0, 0]}}}
        b["checks"]["sceneReady"] = "failed"
        b["observations"][0]["occupied"] = 2
        for result, observed in ((a, 35), (b, 55)):
            result["capture"] = {"container": {"durationSec": 10}, "fps": 30, "method": "test", "state": "complete",
                                 "viewport": {"width": 320, "height": 180}, "sourceIntervalP95Ms": observed}
        self.save(a, b)
        result = compare(self.a, self.b, self.out)
        self.assertEqual(result["state"], "incomplete")
        self.assertEqual(result["checks"]["candidateChecks"], "failed")
        self.assertEqual(result["checks"]["observedState"], "failed")
        self.assertEqual(result["checks"]["modelPlacement"], "failed")
        self.assertEqual(result["model"]["position"]["B"], [1, 0, 0])
        self.assertEqual(result["checkChanges"]["sceneReady"], {"A": "passed", "B": "failed"})
        self.assertGreater(result["pairs"][0]["changedPercentAt16"], 95)
        self.assertEqual(result["performance"]["status"], "inconclusive")
        self.assertEqual(result["performance"]["deltaBMinusA"]["sourceIntervalP95Ms"], 20)

    def test_hidden_model_and_unrecorded_camera(self):
        a, b = (self.make_run(folder, scenario="inspect") for folder in (self.a, self.b))
        a["model"] = {"path": "lobby/prop", "visible": True}
        b["model"] = {**a["model"], "hidden": {"visible": False}}
        a["frames"][0].pop("camera")
        b["frames"][0].pop("camera")
        self.save(a, b)
        result = compare(self.a, self.b, self.out)
        self.assertEqual(result["checks"]["modelPlacement"], "failed")
        self.assertEqual(result["checks"]["matchedFrames"], "blocked")
        self.assertNotIn("changedPercentAt16", result["pairs"][0])

    def test_missing_model_and_unsafe_frame_preserve_failure(self):
        a = self.make_run(self.a, scenario="inspect")
        b = self.make_run(self.b, scenario="inspect")
        a["model"] = {"path": "lobby/prop", "visible": True, "transform": {"position": [0, 0, 0]}}
        b["modelError"] = "Model missing"
        b["frames"][0]["file"] = "../a/frame.jpg"
        b["checks"].pop("sceneReady")
        self.save(a, b)
        result = compare(self.a, self.b, self.out)
        self.assertEqual(result["checks"]["matchedFrames"], "blocked")
        self.assertEqual(result["checks"]["modelPlacement"], "failed")
        self.assertEqual(result["lostChecks"], ["sceneReady"])
        self.assertEqual(result["model"]["error"], "Model missing")
        self.assertFalse(result["pairs"])
        self.assertTrue((self.out / "comparison.jpg").is_file())

    def test_fixture_or_quality_mismatch_invalidates_pixel_diff(self):
        a, b = self.make_run(self.a), self.make_run(self.b, color="red")
        b["fixture"]["seed"] = 21
        b["quality"] = "review"
        self.save(a, b)
        result = compare(self.a, self.b, self.out)
        self.assertEqual(result["checks"]["compatibility"], "blocked")
        self.assertEqual(result["checks"]["visualDifference"], "untested")
        self.assertIn("Fixture seed differs or is missing.", result["mismatches"])
        self.assertIn("quality differs.", result["mismatches"])
        self.assertNotIn("changedPercentAt16", result["pairs"][0])
        with self.assertRaises(ValueError):
            compare(self.a, self.b, self.a)

    def test_different_camera_retains_stills_without_pixel_metrics(self):
        a, b = self.make_run(self.a), self.make_run(self.b, color="red")
        a["modelViews"] = {"lobby-ready": {"fov": 41, "position": [1, 0, 0]}}
        b["modelViews"] = {"lobby-ready": {"fov": 41, "position": [1, 2, 0]}}
        self.save(a, b)
        result = compare(self.a, self.b, self.out)
        self.assertEqual(result["checks"]["matchedFrames"], "blocked")
        self.assertEqual(result["checks"]["visualDifference"], "untested")
        self.assertEqual(result["frameIssues"], ["Recorded camera transforms differ at lobby-ready."])
        self.assertTrue((self.out / result["pairs"][0]["file"]).is_file())
