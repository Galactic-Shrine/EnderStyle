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
            self.assertFalse((extracted / "Documentation").exists())
            for kind in ("night", "dawn", "sea"):
                self.assertTrue((extracted / "Demo" / "Assets" / "Carousel" / f"{kind}-banner.svg").is_file())
            version=json.loads((emballer.ROOT / "package.json").read_text())["version"]
            nested=extracted / "Livraisons" / f"EnderStyle-{version}-local.zip"
            self.assertTrue(nested.is_file()); emballer.verify(nested)
            with zipfile.ZipFile(nested) as runtime:
                self.assertFalse(any(n.startswith(("Demo/","Livraisons/")) for n in runtime.namelist()))
                self.assertTrue("Dist/Css/EnderStyle.min.css" in runtime.namelist())

    def test_distribution_profile(self):
        with tempfile.TemporaryDirectory() as work:
            path=Path(work)/"local.zip";emballer.package(path,True);emballer.verify(path)
            with zipfile.ZipFile(path) as a:
                self.assertEqual(json.loads(a.read("MANIFEST.json"))["profile"],"distribution")
                self.assertFalse(any(n.startswith(("Demo/","Livraisons/")) for n in a.namelist()))
                self.assertEqual(a.read("Dist/Js/EnderStyle.min.js"), (emballer.ROOT/"Dist/Js/EnderStyle.min.js").read_bytes())
                expected_modules = {"Dist/Js/Modules/" + source.stem + ".mjs"
                                    for source in (emballer.ROOT / "Src/Js").glob("*.js")}
                expected_modules.add("Dist/Js/Modules/EnderStyle.mjs")
                actual_modules = {n for n in a.namelist() if n.startswith("Dist/Js/Modules/") and n.endswith(".mjs")}
                self.assertEqual(actual_modules, expected_modules)
                for document in ("README", "CHANGELOG"):
                    for language in ("", ".en", ".es", ".pt", ".it", ".ja", ".de"):
                        name=f"{document}{language}.md"
                        self.assertIn(name, a.namelist())
                        self.assertEqual(a.read(name), (emballer.ROOT/name).read_bytes())
                self.assertFalse(any(n.startswith(("Site/", "Documentation/", "Historique/", "Tests/")) for n in a.namelist()))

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
