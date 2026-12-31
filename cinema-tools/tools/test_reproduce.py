"""Check reproducible scaffolding from the four staged SDK source files."""
from pathlib import Path
import tempfile
import unittest

from generate import DEFAULT_ROOT, REGISTRY, CONTROL, RENDERER, TEMPLATE, plan_event, apply

class Reproduce(unittest.TestCase):
    def test_staged_sdk_inputs_generate_identical_scaffolds(self):
        if not DEFAULT_ROOT.is_dir():
            self.skipTest('No staged next-sdk checkout')
        inputs = {name: (DEFAULT_ROOT / name).read_bytes() for name in (REGISTRY, CONTROL, RENDERER, TEMPLATE)}
        outputs = []
        for _ in range(2):
            with tempfile.TemporaryDirectory() as folder:
                root = Path(folder).resolve()
                for name, content in inputs.items():
                    path = root / name
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_bytes(content)
                plan = plan_event(root, 'qa-reproduce')
                apply(plan)
                for name in (RENDERER, TEMPLATE):
                    self.assertEqual((root / name).read_bytes(), inputs[name])
                paths = [root / CONTROL, root / REGISTRY, *plan.event.iterdir()]
                outputs.append({path.relative_to(root): path.read_bytes() for path in paths})
        self.assertEqual(outputs[0], outputs[1])

if __name__=='__main__':unittest.main()
