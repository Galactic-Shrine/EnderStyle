"""Read-only verification against the immutable GitHub release archive."""
from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import tarfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import zipfile

PACKAGE = "@galactic-shrine/ender-style"
REGISTRY = "https://registry.npmjs.org/"
VERSION = re.compile(r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-(?:alpha|beta|rc)\.(?:0|[1-9][0-9]*))?")
REQUIRED = ("Dist/Css/EnderStyle.min.css", "Dist/Js/EnderStyle.min.js", "Src/Scss/EnderStyle.scss")
LIMIT = 64 * 1024 * 1024


def fetch(url: str, host: str, wait: int) -> bytes:
    if urlparse(url).scheme != "https" or urlparse(url).hostname != host:
        raise ValueError("Unexpected download host")
    deadline = time.monotonic() + wait
    while True:
        try:
            with urlopen(Request(url, headers={"User-Agent": "EnderStyle release verification"}), timeout=20) as response:
                if urlparse(response.url).scheme != "https" or urlparse(response.url).hostname != host:
                    raise ValueError("Unexpected redirected host")
                content = response.read(LIMIT + 1)
                if len(content) > LIMIT:
                    raise ValueError("Download exceeds verification limit")
                return content
        except HTTPError as exc:
            if exc.code not in (404, 429, 500, 502, 503, 504) or time.monotonic() >= deadline:
                raise
        except (URLError, TimeoutError):
            if time.monotonic() >= deadline:
                raise
        print("Waiting for public registry or CDN propagation…", flush=True)
        time.sleep(min(10, max(0, deadline - time.monotonic())))


def check_archives(version: str, release_archive: Path, npm_bytes: bytes) -> dict[str, bytes]:
    prefix = f"EnderStyle-{version}/"
    with zipfile.ZipFile(release_archive) as source, tarfile.open(fileobj=io.BytesIO(npm_bytes), mode="r:gz") as npm:
        files = {}
        for member in npm:
            path = PurePosixPath(member.name)
            if not member.isfile() or path.is_absolute() or path.parts[0] != "package" or ".." in path.parts:
                raise ValueError("Unexpected npm archive member")
            name = "/".join(path.parts[1:])
            if not name or name in files:
                raise ValueError("Duplicate or empty npm archive member")
            if name.split("/")[0] not in {"Dist", "Src", "LICENSE", "CHANGELOG.md", "package.json"} and not re.fullmatch(r"(?:README|CHANGELOG)(?:\.[a-z]+)?\.md", name):
                raise ValueError("Unexpected file in npm archive: " + name)
            files[name] = npm.extractfile(member).read()
        manifest = json.loads(files["package.json"])
        if manifest["name"] != PACKAGE or manifest["version"] != version or manifest["license"] != "MIT":
            raise ValueError("Unexpected npm manifest")
        expected = {name[len(prefix):] for name in source.namelist() if name.startswith((prefix + "Src/", prefix + "Dist/")) and not name.endswith("/")}
        actual = {name for name in files if name.startswith(("Src/", "Dist/"))}
        if expected != actual or not set(REQUIRED) <= actual:
            raise ValueError("Distribution inventory mismatch")
        for name in actual:
            if files[name] != source.read(prefix + name):
                raise ValueError("Distribution byte mismatch: " + name)
        # Older published manifests listed only the French changelog. For
        # multilingual releases verify the complete root documentation as well.
        if "CHANGELOG*.md" in manifest.get("files", []):
            documents = {n[len(prefix):] for n in source.namelist()
                         if n.startswith(prefix) and re.fullmatch(r"(?:README|CHANGELOG)(?:\.[a-z]+)?\.md", n[len(prefix):])}
            packed_docs = {n for n in files if re.fullmatch(r"(?:README|CHANGELOG)(?:\.[a-z]+)?\.md", n)}
            if packed_docs != documents:
                raise ValueError("Multilingual documentation inventory mismatch")
            for name in documents:
                if files[name] != source.read(prefix + name):
                    raise ValueError("Documentation byte mismatch: " + name)
    return files


def verify(version: str, release_archive: Path, commit: str, wait: int) -> None:
    if not VERSION.fullmatch(version) or not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Invalid version or commit")
    metadata = json.loads(fetch(REGISTRY + "@galactic-shrine%2fender-style/" + version, "registry.npmjs.org", wait))
    if metadata["name"] != PACKAGE or metadata["version"] != version:
        raise ValueError("Wrong registry metadata")
    npm_bytes = fetch(metadata["dist"]["tarball"], "registry.npmjs.org", wait)
    integrity = "sha512-" + base64.b64encode(hashlib.sha512(npm_bytes).digest()).decode("ascii")
    if integrity != metadata["dist"]["integrity"]:
        raise ValueError("Registry integrity mismatch")
    files = check_archives(version, release_archive, npm_bytes)
    print(f"npm {version}: {len(files)} files, integrity and release content verified")
    for name in REQUIRED[:2]:
        cdn = fetch(f"https://cdn.jsdelivr.net/npm/{PACKAGE}@{version}/{name}", "cdn.jsdelivr.net", wait)
        if cdn != files[name]:
            raise ValueError("CDN byte mismatch: " + name)
        print(f"CDN {name}: SHA256 {hashlib.sha256(cdn).hexdigest()}")
    attestations = metadata["dist"].get("attestations", {}).get("url")
    if attestations:
        response = json.loads(fetch(attestations, "registry.npmjs.org", wait))
        payloads = [json.loads(base64.b64decode(a["bundle"]["dsseEnvelope"]["payload"])) for a in response["attestations"] if "dsseEnvelope" in a.get("bundle", {})]
        descriptions = [json.dumps(p) for p in payloads if p.get("predicateType", "").startswith("https://slsa.dev/provenance/")]
        if not any(commit in text and "Galactic-Shrine/EnderStyle" in text for text in descriptions):
            raise ValueError("Provenance does not identify the signed release commit")
        print("Registry provenance identifies the signed release commit")
    else:
        print("No provenance metadata (possible for older manually published releases)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version")
    parser.add_argument("release_archive", type=Path)
    parser.add_argument("commit")
    parser.add_argument("--wait", type=int, default=600)
    args = parser.parse_args()
    if not 0 <= args.wait <= 600:
        parser.error("--wait must be 0–600 seconds")
    verify(args.version, args.release_archive, args.commit, args.wait)
