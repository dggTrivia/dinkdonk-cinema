import contextlib
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import generate


FIXTURE = {
    generate.REGISTRY: "// local note\nexport const registry=Object.freeze({\n kiss:['kiss','createKiss']\n});\n",
    generate.CONTROL: """<!doctype html>
<select id="feature-show"><option value="tunnel">Inception · The Long Way Back</option></select>
<script>
  const featureCopy={
    tunnel:['CORRIDOR   /   60 SEC','The hallway']
  };
  const groups={'Cinema originals':['kiss','ufo']};
  $('sp-cast').textContent=({tunnel:'1 guest'})[id];
</script>
""",
    generate.RENDERER: """      case 'labFeature': {
        const pool = nope && !c.first && c.cinematicFit !== false
          ? window.NopeFit.randomPool(available).players
          : available.filter(w => (!c.first || w.nick === c.first) && (!nope || valid(w)));
        if (pool.length) cast.push(pool[Math.floor(Math.random()*pool.length)]);
        const eventOptions={id:c.show,memory:c.memory,cast,sound:c.sound!==false,voice:c.voice!==false,scare:!!c.scare};
      }
""",
    generate.TEMPLATE: """import {disposeOwned} from '../../shared/event-dispose.js';

export function createEvent({T, root, world, signal, travel}) {
  const stage = new T.Group();
  let disposed = false;
  return {
    duration: 12,
    async prepare() {
      signal.throwIfAborted();
      // Build owned assets offstage. Fetch with {signal}.
      // If aborted after decoding a model, dispose it before returning.
      await world.compileEvent(stage);
      signal.throwIfAborted();
    },
    begin(options) {
      signal.throwIfAborted();
      root.add(stage);
      // Start cues only after any option-dependent work is ready.
    },
    frame(seconds, snapshot) {
      // Derive transforms from seconds. Use travel for the event camera.
    },
    status() { return 'Playing'; },
    close(completed) {
      stage.removeFromParent();
      // Restore room overrides and pause media, even after partial begin.
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeOwned(stage);
    }
  };
}
""",
}


class GeneratorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve() / "lab"
        for name, data in FIXTURE.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            # Intentional CRLF to verify unrelated edits are byte-exact.
            path.write_bytes(data.replace("\n", "\r\n").encode("utf-8"))

    def state(self):
        return {p.relative_to(self.root): p.read_bytes() if p.is_file() else None
                for p in self.root.rglob("*")}

    def test_dry_run_and_apply(self):
        before = self.state()
        plan = generate.plan_event(self.root, "sample-show")
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            generate.describe(plan)
        self.assertIn("Create special-events/sample-show/event.js", printed.getvalue())
        self.assertEqual(self.state(), before)
        generate.apply(plan)
        self.assertEqual((self.root / generate.RENDERER).read_bytes(), before[Path(generate.RENDERER)])
        registry = (self.root / generate.REGISTRY).read_bytes()
        self.assertIn(b"// local note\r\n", registry)
        panel = (self.root / generate.CONTROL).read_bytes()
        self.assertIn(b'"CINEMA ORIGINAL   /   12 SEC"', panel)
        self.assertTrue(b"\r\n" in panel and b"\n" not in panel.replace(b"\r\n", b""))
        self.assertEqual(json.loads((plan.event / "metadata.json").read_bytes())["duration"], 12)
        self.assertIn(b"await world.compileEvent(stage)", (plan.event / "event.js").read_bytes())
        self.assertIn(b"disposeOwned(stage)", (plan.event / "event.js").read_bytes())
        with self.assertRaises(generate.PlanError):
            generate.plan_event(self.root, "sample-show")
        generate.apply(generate.plan_event(self.root, "parcel"))
        self.assertIn(b'"parcel","sample-show",\'kiss\',\'ufo\'', (self.root / generate.CONTROL).read_bytes())

    def test_generic_scaffold_uses_original_template(self):
        template_path = self.root / generate.TEMPLATE
        template_path.write_bytes(template_path.read_bytes() + b"// An author's local template change.\r\n")
        plan = generate.plan_event(self.root, "parcel")
        self.assertEqual(set(plan.files), {"cover.webp", "event.js", "event.test.mjs", "metadata.json", "README.md"})
        self.assertIn(b"// An author's local template change.\n", plan.files["event.js"])

    def test_traversal_reserved_and_unknown_insertion_points(self):
        for event_id in ("../outside", "foo/bar", "foo\\bar", "Foo", "con", "dashes--twice", "studio", "kiss"):
            with self.subTest(event_id=event_id), self.assertRaises(generate.PlanError):
                generate.plan_event(self.root, event_id)
        control = self.root / generate.CONTROL
        control.write_bytes(control.read_bytes().replace(b"'Cinema originals'", b"'Original Shows'"))
        before = self.state()
        with self.assertRaisesRegex(generate.PlanError, "insertion point"):
            generate.plan_event(self.root, "parcel")
        self.assertEqual(self.state(), before)

    def test_symbolic_link_or_junction_is_rejected_without_escaping(self):
        outside = self.root.with_name("outside")
        outside.mkdir()
        link = self.root / "special-events" / "escape"
        try:
            if os.name == "nt":
                import _winapi
                _winapi.CreateJunction(str(outside), str(link))
            else:
                link.symlink_to(outside, target_is_directory=True)
        except OSError as error:
            self.skipTest(f"Test process may not create links: {error}")
        with self.assertRaisesRegex(generate.PlanError, "reparse point"):
            generate.plan_event(self.root, "escape")
        self.assertEqual(list(outside.iterdir()), [])

    def test_conflicting_change_is_preserved(self):
        plan = generate.plan_event(self.root, "parcel")
        panel = self.root / generate.CONTROL
        panel.write_bytes(panel.read_bytes() + b"<!-- Another author's change -->")
        before = self.state()
        with self.assertRaisesRegex(generate.PlanError, "changed after planning"):
            generate.apply(plan)
        self.assertEqual(self.state(), before)

    def test_failed_edit_rolls_back_event_and_registry(self):
        plan = generate.plan_event(self.root, "parcel")
        before = self.state()
        original = os.replace

        def fail_panel(source, target):
            if target == self.root / generate.CONTROL:
                raise PermissionError("simulated panel file lock")
            original(source, target)

        with patch.object(generate.os, "replace", side_effect=fail_panel):
            with self.assertRaisesRegex(PermissionError, "simulated panel"):
                generate.apply(plan)
        self.assertEqual(self.state(), before)

    def test_invalid_markers(self):
        marker = {"id": "deep", "label": "Beat", "seconds": 5}
        for other in (dict(marker), {**marker, "id": "before", "seconds": 3},
                      {**marker, "id": "late", "seconds": 12}):
            with self.subTest(other=other), self.assertRaises(generate.PlanError):
                generate.validated_markers([marker, other], 12)


if __name__ == "__main__":
    unittest.main()
