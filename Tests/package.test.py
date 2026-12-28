import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location("emballer", Path(__file__).resolve().parents[1] / "Scripts" / "emballer.py")
emballer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(emballer)

class DistributionTests(unittest.TestCase):
    def test_determinism_and_extract(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            first, second = root / "one.zip", root / "two.zip"
            emballer.package(first)
            emballer.package(second)
            self.assertEqual(first.read_bytes(), second.read_bytes())
            extracted = root / "extracted"
            emballer.verify(first, extracted)
            for path, digest in json.loads((extracted / "MANIFEST.json").read_text())["files"].items():
                self.assertEqual(emballer.sha((extracted / path).read_bytes()), digest)
            self.assertTrue((extracted / "Dist/Js/EnderStyle.min.js").is_file())
            self.assertTrue((extracted / "LICENSE").is_file())
            self.assertEqual(len(list((extracted / "Dist/Fonts").rglob("*.woff2"))), 8)
            self.assertEqual(len(list((extracted / "Dist/Images/Flags").rglob("*.svg"))), 556)
            self.assertFalse((extracted / "node_modules").exists())
            self.assertFalse((extracted / "Historique").exists())

    def test_modified_bytes_rejected(self):
        with tempfile.TemporaryDirectory() as work:
            path = Path(work) / "modified.zip"
            manifest = {"scope": "local-recipe-only", "files":{"Demo/a.html":emballer.sha(b"original")}}
            with zipfile.ZipFile(path, "w") as archive:
                archive.writestr("MANIFEST.json", json.dumps(manifest))
                archive.writestr("Demo/a.html", b"modified")
            with self.assertRaisesRegex(ValueError, "Digest mismatch"):
                emballer.verify(path)

    def test_traversal_rejected_without_writing(self):
        with tempfile.TemporaryDirectory() as work:
            path = Path(work) / "traversal.zip"
            manifest = {"scope":"local-recipe-only","files":{"../escape.txt":emballer.sha(b"escape")}}
            with zipfile.ZipFile(path, "w") as archive:
                archive.writestr("MANIFEST.json",json.dumps(manifest))
                archive.writestr("../escape.txt",b"escape")
            out = Path(work) / "out"
            with self.assertRaisesRegex(ValueError, "Unsafe archive path"):
                emballer.verify(path, out)
            self.assertFalse(out.exists())

if __name__ == "__main__":
    unittest.main()
