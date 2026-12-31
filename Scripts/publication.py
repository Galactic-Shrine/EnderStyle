"""Build a reproducible public distribution, excluding the website and internal files."""
from pathlib import Path
import hashlib, json, zipfile, re, subprocess
ROOT=Path(__file__).resolve().parents[1]
VERSION=json.loads((ROOT/'package.json').read_text(encoding='utf-8'))['version']
if not re.fullmatch(r'\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?',VERSION):raise ValueError('Invalid version')
OUT=ROOT/'Livraisons'/'Publication'
LANGUAGES=('en','es','pt','it','ja','de')
PUBLIC_DOCS={kind+'.md' for kind in ('README','CHANGELOG')} | {f'{kind}.{language}.md' for kind in ('README','CHANGELOG') for language in LANGUAGES}
ALLOW={'LICENSE','package.json','composer.json'} | PUBLIC_DOCS

def paths():
    return sorted(p for p in subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode().split('\0') if p and (p in ALLOW or p.startswith(('Dist/','Src/'))))

def create():
    OUT.mkdir(parents=True,exist_ok=True)
    archive=OUT/f'EnderStyle-{VERSION}.zip'
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for name in paths():
            source=ROOT/name
            if source.is_symlink() or not source.resolve().is_relative_to(ROOT.resolve()):raise ValueError(name)
            item=zipfile.ZipInfo(f'EnderStyle-{VERSION}/{name}',date_time=(1980,1,1,0,0,0));item.compress_type=zipfile.ZIP_DEFLATED;item.external_attr=0o100644<<16
            z.writestr(item,source.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(archive) as z:
        if z.testzip():raise ValueError('Corrupt archive')
        expected={f'EnderStyle-{VERSION}/{name}' for name in paths()}
        if set(z.namelist())!=expected:raise ValueError('Unexpected archive contents')
        for name in ('LICENSE','Dist/Css/EnderStyle.min.css','Dist/Js/EnderStyle.min.js','Src/Scss/EnderStyle.scss'):
            if f'EnderStyle-{VERSION}/{name}' not in expected:raise ValueError(name)
    digest=hashlib.sha256(archive.read_bytes()).hexdigest()
    archive.with_suffix('.zip.sha256').write_text(f'{digest}  {archive.name}\n',encoding='ascii')
    print(f'{archive}: {len(expected)} files; SHA256 {digest}')
if __name__=='__main__':create()
