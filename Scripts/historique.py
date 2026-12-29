"""Record and verify EnderStyle file-level history without making Git commits.

Each lot includes an applicable binary-capable Git patch, changed post-lot files,
and a content manifest. The baseline intentionally contains code/build artifacts
only, not third-party resource sets, Photoshop, .git, dependencies or credentials.
"""
from pathlib import Path
import argparse, hashlib, json, os, re, shutil, subprocess, tempfile

ROOT = Path(__file__).resolve().parents[1]
HISTORY = ROOT / "Historique"
BASE = HISTORY / "Base-Transfert"
TRACKED_DIRS = ("Src", "Demo", "Scripts", "Tests", "Dist/Css", "Dist/Js", "Dist/Images/Icons", "Dist/Images/Brands", "Dist/Fonts/ShrineSans")
TRACKED_FILES = (".gitignore", ".github/workflows/pages.yml", "Site/build.py", "Site/localize.py", "Site/layout.json", "Site/serve.py", "Site/Locales/EnderSite.fr.json", "Site/Locales/EnderSite.en.json", "Site/site.json", "Site/README.md", "Site/pages.json", "Site/Assets/flags.css", "Site/Assets/flags.js", "Site/Assets/search.css", "Site/Assets/search.js", "Site/Assets/flag-names.js", "CHANGELOG.md", "Dist/Images/Flags/ORIGIN.txt", "README.md", "README.en.md", "README.es.md", "README.it.md", "README.ja.md", "package.json", "package-lock.json", "Dist/Images/Flags/LICENSE.flag-icons.txt", "Documentation/LIVRAISON.fr.md", "Documentation/LIVRAISON.en.md", "Documentation/COMPOSANTS.fr.md", "Documentation/COMPOSANTS.en.md")

def manifest(path):
    return {f.relative_to(path).as_posix(): hashlib.sha256(f.read_bytes()).hexdigest()
            for f in sorted(path.rglob("*")) if f.is_file()}

def copy_scope(src, dest):
    for name in TRACKED_DIRS:
        p = src / name
        if p.is_dir():
            for f in p.rglob("*"):
                if not f.is_file() or f.is_symlink() or "__pycache__" in f.parts: continue
                q = dest / f.relative_to(src)
                q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(f, q)
    # Existing transferred assets are excluded from baseline; explicitly added
    # audited SVG assets are tracked as new files starting with their own lot.
    extra = src / "Scripts/historique-assets.json"
    assets = json.loads(extra.read_text(encoding="utf-8")) if extra.is_file() else []
    if not isinstance(assets,list) or len(assets) != len(set(assets)):
        raise ValueError("Invalid history asset manifest")
    for name in assets:
        if not re.fullmatch(r"Dist/Images/Flags/(?:1x1|4x3)/[a-z0-9-]+\.svg",name):
            raise ValueError("Unapproved history asset path: "+name)
        p = src / name
        if not p.is_file() or p.is_symlink(): raise RuntimeError("Missing or linked history asset: "+name)
    for name in (*TRACKED_FILES, *assets):
        p = src / name
        if p.is_file():
            q = dest / name
            q.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(p, q)

def lots():
    return sorted(p for p in HISTORY.glob("Lot-*") if p.is_dir())

def git_apply(directory, patch, check=False):
    args = ["git", "-c", "core.autocrlf=false", "apply", "--whitespace=nowarn"]
    if check: args += ["--check"]
    subprocess.run(args + [str(patch.resolve())], cwd=directory, check=True, capture_output=True)

def reconstruct(destination, through=None):
    if not BASE.is_dir(): raise RuntimeError("Missing baseline.")
    shutil.copytree(BASE, destination, dirs_exist_ok=True)
    for lot in lots():
        if through is not None and lot.name > through: break
        data = json.loads((lot / "manifest.json").read_text(encoding="utf-8"))
        if manifest(destination) != data["before"]: raise RuntimeError("Baseline mismatch: " + lot.name)
        git_apply(destination, lot / "modifications.patch", True)
        git_apply(destination, lot / "modifications.patch")
        if manifest(destination) != data["after"]: raise RuntimeError("Reconstructed content differs: " + lot.name)
    return manifest(destination)

def record(before, after, name, retrospective=False):
    if not re.fullmatch(r"Lot-[0-9]{4}-[A-Za-z0-9-]+",name): raise ValueError("Invalid lot name")
    lot = HISTORY / name
    if lot.exists(): raise FileExistsError(lot)
    a, b = manifest(before), manifest(after)
    if a == b: raise RuntimeError("Empty history lot.")
    with tempfile.TemporaryDirectory(prefix="ender-history-diff-") as temp:
        t = Path(temp)
        shutil.copytree(before, t / "avant")
        shutil.copytree(after, t / "apres")
        proc = subprocess.run(["git", "-c", "core.autocrlf=false", "diff", "--no-index", "--binary",
            "--no-renames", "--no-ext-diff", "avant", "apres"], cwd=t, capture_output=True)
        if proc.returncode != 1: raise RuntimeError(proc.stderr.decode(errors="replace"))
        lines = proc.stdout.splitlines(keepends=True)
        # Only patch path headers are rewritten, never source code or binary payload.
        for i,line in enumerate(lines):
            if line.startswith((b"diff --git ", b"--- ", b"+++ ")):
                lines[i] = re.sub(rb"([ab])/(?:avant|apres)/",rb"\1/",line)
        patch_bytes = b"".join(lines)
        patch = t / "lot.patch"; patch.write_bytes(patch_bytes)
        verification = t / "verification"; shutil.copytree(before, verification)
        git_apply(verification, patch, True); git_apply(verification, patch)
        if manifest(verification) != b: raise RuntimeError("Diff reconstruction not byte-identical.")
        lot.mkdir()
        (lot / "modifications.patch").write_bytes(patch_bytes)
        changes = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
        for k in changes:
            if k in b:
                q = lot / "Fichiers" / k; q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(after / k,q)
        data = {"lot": name, "retrospective": retrospective, "before": a, "after": b,
                "changed": changes, "deleted": sorted(k for k in changes if k not in b)}
        (lot / "manifest.json").write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n",encoding="utf-8")
        print(name + ": " + str(len(changes)) + " fichiers, patch reconstruit et vérifié par SHA-256.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lot", nargs="?", help="e.g. Lot-0004-Formulaires")
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="ender-history-") as temp:
        t = Path(temp); previous = t/"previous"; previous.mkdir()
        reconstructed = reconstruct(previous)
        if args.verify:
            actual=t/"current"; actual.mkdir(); copy_scope(ROOT,actual)
            if reconstructed != manifest(actual): raise RuntimeError("Current code differs from last recorded lot")
            print("Tous les lots reconstruits ; état courant identique par SHA-256.")
            return
        if not args.lot: parser.error("lot or --verify required")
        current=t/"current"; current.mkdir(); copy_scope(ROOT,current)
        record(previous,current,args.lot)

if __name__ == "__main__": main()