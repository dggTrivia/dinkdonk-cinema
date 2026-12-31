"""No media, renderer or network required. Run python music-sync/test_sync.py."""

import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import music_library as lib


class PortableRestore(unittest.TestCase):
    def test_new_pc(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(
            lib, "STATE", Path(temp) / "profile"
        ):
            base = Path(temp).resolve()
            root, folder = base / "Cinema", base / "Music folder"
            folder.mkdir()
            subprocess.run(["git", "init", "-q", root], check=True)
            (root / "shared").mkdir()
            manifest = json.loads(lib.MANIFEST.read_text())
            names = [r["path"] for r in manifest["recordings"].values()]
            (root / "shared/local-scores.json").write_text(json.dumps(names))
            (root / "shared/local-clips.json").write_text(json.dumps(manifest["clips"]))
            (root / ".gitignore").write_text(
                "".join("/" + name + "\n" for name in names)
            )
            with self.assertRaises(ValueError):
                lib.inspect(root, folder, restore=True)
            index = {}
            for number, name in enumerate(names):
                file = folder / f"renamed {number}.bin"
                file.write_bytes(name.encode())
                index[name] = {"sha256": lib.digest(file)}
            (folder / "index.json").write_text(json.dumps(index))
            lib.set_library(folder)
            self.assertEqual(lib.get_library(), folder)
            self.assertEqual(lib.inspect(root)["restored"], 0)
            self.assertEqual(lib.inspect(root, restore=True)["restored"], len(names))
            custom = root / names[0]
            custom.write_bytes(b"local edit")
            repeat = lib.inspect(root, restore=True)
            self.assertEqual(repeat["restored"], 0)
            self.assertEqual(repeat["summary"]["different"], 1)
            self.assertEqual(custom.read_bytes(), b"local edit")


if __name__ == "__main__":
    unittest.main()
