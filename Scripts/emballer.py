"""Build and verify a local EnderStyle distribution; never publish it."""
from pathlib import Path, PurePosixPath
import argparse, hashlib, io, json, zipfile

ROOT = Path(__file__).resolve().parents[1]
FOLDERS = {"Dist": {".css", ".map", ".js", ".svg", ".woff2", ".txt"},
           "Src": {".scss", ".js", ".md", ".json", ".svg", ".txt"},
           "Demo": {".html", ".odyssey", ".png", ".css", ".js"}}
DOCS = ("COMPOSANTS.fr.md", "COMPOSANTS.en.md", "DEVELOPPEMENT.fr.md",
        "DEVELOPPEMENT.en.md", "LIVRAISON.fr.md", "LIVRAISON.en.md")
def sha(data):
    return hashlib.sha256(data).hexdigest()

def members(distribution=False):
    result = {}
    paths = [ROOT / "LICENSE", *(ROOT / "Documentation" / n for n in DOCS)]
    for directory, suffixes in FOLDERS.items():
        if distribution and directory == "Demo": continue
        paths.extend(p for p in (ROOT / directory).rglob("*")
                     if p.is_file() and p.suffix.lower() in suffixes)
    for path in sorted(paths, key=lambda p: p.relative_to(ROOT).as_posix()):
        if path.is_symlink() or not path.resolve().is_relative_to(ROOT.resolve()):
            raise ValueError(f"Linked file refused: {path}")
        result[path.relative_to(ROOT).as_posix()] = path.read_bytes()
    return result

def archive_bytes(files, version, profile):
    files = dict(files)
    manifest = {"version": version, "scope": "local-recipe-only", "profile": profile,
                "files": {p: sha(b) for p,b in files.items()}}
    files["MANIFEST.json"] = (json.dumps(manifest, indent=2, sort_keys=True) + "\n").encode()
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_STORED) as archive:
        for path, data in sorted(files.items()):
            info = zipfile.ZipInfo(path, date_time=(2026, 12, 28, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    return buffer.getvalue(), len(files)

def package(output, distribution=False):
    version = json.loads((ROOT / "package.json").read_text())["version"]
    if distribution:
        data,count=archive_bytes(members(True),version,"distribution")
    else:
        files=members()
        # The full local recipe contains the independent distribution ZIP so
        # the download button still works after extraction. No recursive ZIP.
        name=f"EnderStyle-{version}-local.zip"
        runtime,_=archive_bytes(members(True),version,"distribution")
        files["Livraisons/"+name]=runtime
        files["Livraisons/"+name+".sha256"]=(sha(runtime)+"  "+name+"\n").encode("ascii")
        data,count=archive_bytes(files,version,"full-recipe")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(data)
    verify(output)
    digest = sha(data)
    output.with_suffix(output.suffix + ".sha256").write_text(digest + "  " + output.name + "\n", encoding="ascii")
    print(f"{output.name}: {count} entries, SHA-256 {digest}")

def verify(path, extract=None):
    with zipfile.ZipFile(path, "r") as archive:
        names = archive.namelist()
        if len(set(names)) != len(names): raise ValueError("Duplicate archive member")
        for name in names:
            posix = PurePosixPath(name)
            if posix.is_absolute() or ".." in posix.parts or "\\" in name or ":" in name:
                raise ValueError(f"Unsafe archive path: {name}")
        manifest = json.loads(archive.read("MANIFEST.json"))
        if manifest.get("scope") != "local-recipe-only": raise ValueError("Unexpected scope")
        if set(names) != set(manifest["files"]) | {"MANIFEST.json"}: raise ValueError("Unexpected members")
        for name, digest in manifest["files"].items():
            if sha(archive.read(name)) != digest: raise ValueError("Digest mismatch: " + name)
        if archive.testzip() is not None: raise ValueError("Invalid ZIP")
        if extract is not None:
            extract.mkdir(parents=True, exist_ok=False)
            for name in names:
                target = extract / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(archive.read(name))
                if sha(target.read_bytes()) != sha(archive.read(name)): raise ValueError("Extraction mismatch")
            print(f"Extracted {len(names)} verified files: {extract}")
        else:
            print(f"Verified {len(names)} files")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--verify", action="store_true")
    parser.add_argument("--distribution", action="store_true", help="Dist and sources only; no demos or nested archives")
    parser.add_argument("--extract", type=Path)
    args = parser.parse_args()
    if args.verify or args.extract:
        verify(args.archive, args.extract)
    else:
        package(args.archive, args.distribution)
