"""Assemble development and immutable, tagged documentation snapshots."""
from pathlib import Path
import io, json, posixpath, re, subprocess, sys, tempfile, zipfile
from html import escape

VERSION = re.compile(r"v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$")
MENU = re.compile(r'<li class="es-site-version">.*?</li>', re.S)
CSS = b'\n#doc-shell-navbar .es-site-version-menu>summary{min-block-size:2rem;padding:.3rem .5rem;gap:.45rem;white-space:nowrap} #doc-shell-navbar .es-site-version-menu>.es-dropdown__panel{min-inline-size:12rem}\n'


def git(root, *args):
    return subprocess.check_output(['git', '-C', str(root), *args])


def releases(root):
    tags = git(root, 'tag', '--list', 'v*', '--sort=-version:refname').decode().splitlines()
    return [(VERSION.fullmatch(tag)[1], tag) for tag in tags if VERSION.fullmatch(tag)]


def snapshot(root, tag):
    # Tags identify exact source snapshots; never use the mutable development tree.
    with tempfile.TemporaryDirectory(prefix='enderstyle-version-') as tmp:
        folder = Path(tmp)
        with zipfile.ZipFile(io.BytesIO(git(root, 'archive', '--format=zip', tag))) as archive:
            archive.extractall(folder)
        subprocess.run([sys.executable, str(folder/'Site/build.py'), '--standalone'], cwd=folder, check=True)
        public = folder/'Site/Public'
        return {p.relative_to(public).as_posix():p.read_bytes() for p in public.rglob('*') if p.is_file() and p.name not in ('.enderstyle-generated','.nojekyll')}


def compose(current, archives):
    """Keep every version's pages, search, locales, CSS, JS and images together."""
    available = {'':current, **{f'versions/{ver}/':files for ver,files in archives.items()}}
    merged = {}
    for prefix, files in available.items():
        for name,data in files.items():
            if name == 'Assets/search.css':data += CSS
            if name.endswith('.html'):
                html = MENU.sub('', data.decode('utf-8'))
                if name in ('index.html','en/index.html') and archives:
                    version=prefix.removeprefix('versions/').strip('/') or next(iter(archives))
                    url=f'https://github.com/Galactic-Shrine/EnderStyle/releases/download/v{version}/EnderStyle-{version}.zip'
                    text='Download ZIP' if name.startswith('en/') else 'Télécharger le ZIP'
                    html=re.sub(r'(<article[^>]*data-channel="github-zip"[^>]*data-status=")planned("[^>]*>.*?<div class="home-channel-action">).*?(</div></article>)',lambda m:m[1]+'available'+m[2]+f'<a class="es-button es-button--secondary" href="{url}">{text}</a>'+m[3],html,count=1,flags=re.S)
                if 'id="doc-shell-navbar"' in html:
                    lang = 'en' if name.startswith('en/') else 'fr'
                    label = 'Version'
                    dev = 'Development' if lang == 'en' else 'Développement'
                    version = prefix.removeprefix('versions/').strip('/')
                    title = version or ('Dev' if lang == 'en' else 'Dév.')
                    links = []
                    for target, target_files in available.items():
                        target_name = name if name in target_files else ('en/index.html' if lang=='en' and 'en/index.html' in target_files else 'index.html')
                        href=posixpath.relpath(target+target_name, posixpath.dirname(prefix+name) or '.')
                        text=target.removeprefix('versions/').strip('/') or dev
                        selected=' aria-current="page"' if target==prefix else ''
                        links.append(f'<a class="es-dropdown__item" href="{escape(href,quote=True)}"{selected}>{escape(text)}</a>')
                    menu=(f'<li class="es-site-version"><details class="es-dropdown es-site-version-menu" data-es-dropdown><summary aria-label="{label}" title="{label}">{escape(title)}</summary><div class="es-dropdown__panel">'+''.join(links)+'</div></details></li>')
                    html,n=re.subn(r'(<li class="es-site-language">)',lambda m:menu+m[0],html,count=1)
                    if n!=1:raise ValueError('Missing language selector: '+name)
                data=html.encode('utf-8')
            merged[prefix+name]=data
    return merged


def assemble(root,current):
    archives={version:snapshot(root,tag) for version,tag in releases(root)}
    return compose(current,archives)
