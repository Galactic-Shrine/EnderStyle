"""Assemble development and immutable, tagged documentation snapshots."""
from pathlib import Path
import json, os, posixpath, re, shutil, subprocess, sys, tempfile
from html import escape

VERSION = re.compile(r"v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$")
MENU = re.compile(r'<li class="es-site-version">.*?</li>', re.S)
CSS = b'\n#doc-shell-navbar .es-site-version-menu>summary{min-block-size:2rem;padding:.3rem .5rem;gap:.45rem;white-space:nowrap} #doc-shell-navbar .es-site-version-menu>.es-dropdown__panel{min-inline-size:12rem} #doc-shell-navbar .es-site-version-label{padding:.35rem .65rem;font-size:.75rem;font-weight:600;opacity:.85} #doc-shell-navbar .es-site-version-group{border-block-start:1px solid currentColor;border-block-start-color:color-mix(in srgb,currentColor 20%,transparent);padding-block-start:.2rem;margin-block-start:.2rem}\n'


def git(root, *args):
    return subprocess.check_output(['git', '-C', str(root), *args])


def releases(root):
    tags = git(root, 'tag', '--list', 'v*', '--sort=-version:refname').decode().splitlines()
    return sorted(((VERSION.fullmatch(tag)[1], tag) for tag in tags if VERSION.fullmatch(tag)), key=lambda entry: semver_key(entry[0]), reverse=True)


def semver_key(version):
    core, sep, suffix = version.partition('-')
    # Stable outranks a prerelease with the same core; numeric identifiers sort numerically.
    identifiers = tuple((0, int(piece)) if piece.isdigit() else (1, piece) for piece in suffix.split('.')) if sep else ()
    return tuple(map(int, core.split('.'))), not sep, identifiers


def snapshot(root, tag):
    # Tags identify exact source snapshots; never use the mutable development tree.
    with tempfile.TemporaryDirectory(prefix='enderstyle-version-') as tmp:
        folder = Path(tmp)
        # A Git checkout retains tracked website sources even when export-ignore
        # excludes them from Composer/GitHub distribution ZIPs.
        commit=git(root,'rev-parse','--verify',tag+'^{commit}').decode().strip()
        subprocess.run(['git','clone','--shared','--no-checkout','--quiet',str(root),str(folder)],check=True)
        subprocess.run(['git','-C',str(folder),'checkout','--detach','--quiet',commit],check=True)
        # The tagged configurator vendors the browser Sass compiler from the
        # exact dependencies recorded by that tag. A fresh checkout has none.
        if (folder/'Site/configurator.py').is_file():
            npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm')
            if not npm:raise RuntimeError('npm is required to build the tagged configurator: '+tag)
            subprocess.run([npm, 'ci', '--ignore-scripts', '--include=dev', '--no-audit', '--no-fund'], cwd=folder, check=True)
        subprocess.run([sys.executable, str(folder/'Site/build.py'), '--standalone'], cwd=folder, check=True)
        public = folder/'Site/Public'
        return {p.relative_to(public).as_posix():p.read_bytes() for p in public.rglob('*') if p.is_file() and p.name not in ('.enderstyle-generated','.nojekyll')}


# UI generated at compose time is not in the page dictionaries. Keep the four
# variants explicit so published availability never reintroduces French text.
COPY = {
    'fr': dict(zip='Télécharger le ZIP',package='Voir le paquet',version='Version',dev='Développement',short='Dév.'),
    'en': dict(zip='Download ZIP',package='View package',version='Version',dev='Development',short='Dev'),
    'es': dict(zip='Descargar el ZIP',package='Ver el paquete',version='Versión',dev='Desarrollo',short='Des.'),
    'pt': dict(zip='Transferir o ZIP',package='Ver o pacote',version='Versão',dev='Desenvolvimento',short='Desenv.'),
    'it': dict(zip='Scarica lo ZIP',package='Vedi il pacchetto',version='Versione',dev='Sviluppo',short='Svil.'),
    'ja': dict(zip='ZIPをダウンロード',package='パッケージを見る',version='バージョン',dev='開発版',short='開発'),
    'de': dict(zip='ZIP herunterladen',package='Paket ansehen',version='Version',dev='Entwicklung',short='Entw.'),
}
GROUP_COPY = {
    'fr': ('Versions stables', 'Préversions'),
    'en': ('Stable releases', 'Prereleases'),
    'es': ('Versiones estables', 'Versiones preliminares'),
    'pt': ('Versões estáveis', 'Pré-lançamentos'),
    'it': ('Versioni stabili', 'Versioni preliminari'),
    'ja': ('安定版', 'プレリリース'),
    'de': ('Stabile Versionen', 'Vorabversionen'),
}
NPM_COPY = {
    'fr': (
        ('Paquet officiel prévu','Paquet officiel'),
        ('à partir de la version prévue','avec la version'),
        ('La commande suivante correspond au nom et à la version prévus. Elle sera utilisable après publication officielle sur npm ; la disponibilité est annoncée sur l’accueil.','Installez cette préversion officielle depuis le registre npm.'),
    ),
    'en': (
        ('Planned official package','Official package'),
        ('starting from the planned version','using version'),
        ('The following command uses the planned package name and version. It will work after official publication on npm; availability will be announced on the home page.','Install this official prerelease from the npm registry.'),
    ),
    'es': (
        ('Paquete oficial previsto','Paquete oficial'),
        ('a partir de la versión prevista','con la versión'),
        ('El comando siguiente corresponde al nombre y a la versión previstos. Será utilizable tras la publicación oficial en npm; la disponibilidad se anuncia en la página de inicio.','Instala esta versión preliminar oficial desde el registro npm.'),
    ),
    'pt': (
        ('Pacote oficial previsto','Pacote oficial'),
        ('a partir da versão prevista','com a versão'),
        ('O comando a seguir corresponde ao nome e à versão previstos. Poderá ser utilizado após a publicação oficial no npm; a disponibilidade é anunciada na página inicial.','Instale esta pré-versão oficial a partir do registro npm.'),
    ),
    'it': (
        ('Pacchetto ufficiale previsto', 'Pacchetto ufficiale'),
        ('a partire dalla versione prevista', 'con la versione'),
        ('Il comando seguente corrisponde al nome e alla versione previsti del pacchetto. Sarà utilizzabile dopo la pubblicazione ufficiale su npm; la disponibilità sarà annunciata nella pagina iniziale.', 'Installa questa versione preliminare ufficiale dal registro npm.'),
    ),
    'ja': (
        ('提供予定の公式パッケージ', '公式パッケージ'),
        ('予定バージョンから', 'バージョン'),
        ('次のコマンドは予定されているパッケージ名とバージョンに対応しています。npmでの正式公開後に使用できるようになり、利用可能になったことはトップページでお知らせします。', 'この公式プレリリースをnpmレジストリからインストールします。'),
    ),
    'de': (
        ('Geplantes offizielles Paket', 'Offizielles Paket'),
        ('ab der geplanten Version', 'mit Version'),
        ('Der folgende Befehl entspricht dem geplanten Paketnamen und der geplanten Version. Er kann nach der offiziellen Veröffentlichung auf npm verwendet werden; die Verfügbarkeit wird auf der Startseite bekannt gegeben.', 'Installieren Sie diese offizielle Vorabversion aus der npm-Registry.'),
    ),
}


STABLE_NPM_COPY = {'fr': 'Installez cette version stable officielle depuis le registre npm.', 'en': 'Install this official stable release from the npm registry.', 'es': 'Instala esta versión estable oficial desde el registro npm.', 'pt': 'Instale esta versão estável oficial a partir do registo npm.', 'it': 'Installa questa versione stabile ufficiale dal registro npm.', 'ja': 'この公式安定版を npm レジストリからインストールします。', 'de': 'Installieren Sie diese offizielle stabile Version aus der npm-Registry.'}


def split_locale(name):
    prefix,separator,remainder=name.partition('/')
    return (prefix,remainder) if separator and prefix in COPY else ('fr',name)


def switch_target(name,target_files):
    if name in target_files:return name
    lang,page=split_locale(name)
    home=f'{lang}/index.html' if lang!='fr' else 'index.html'
    # Prefer the same page in the default language if a historical tag predates
    # a locale entirely. When the locale does exist, preserve it on the home.
    if home in target_files:return home
    if page in target_files:return page
    return 'index.html'


def compose(current, archives, distribution=None, current_version=None):
    """Keep every version's pages, search, locales, CSS, JS and images together."""
    distribution = distribution or {}
    ordered=sorted(archives, key=semver_key, reverse=True)
    stable=[ver for ver in ordered if '-' not in ver]
    prerelease=[ver for ver in ordered if '-' in ver]
    latest=next(iter(stable or prerelease), '')
    available = {'':current, **{f'versions/{ver}/':archives[ver] for ver in stable+prerelease}}
    merged = {}
    for prefix, files in available.items():
        historical_version=prefix.removeprefix('versions/').strip('/')
        version=historical_version or latest
        channels=distribution.get(version,{})
        # The development homepage links the latest published release, but candidate guides
        # must not claim availability merely because the previous version is published.
        guide_channels=distribution.get(historical_version or current_version or version,{})
        for name,data in files.items():
            if name == 'Assets/search.css':data += CSS
            index=re.fullmatch(r'Assets/EnderDocSearch\.index(?:\.([a-z]+))?\.js',name)
            if guide_channels.get('npm') and index:
                lang=index[1] or 'fr'
                for before,after in NPM_COPY.get(lang,())[:1]:
                    data=data.replace(before.encode(),after.encode())
            if name.endswith('.html'):
                lang,page=split_locale(name)
                copy=COPY[lang]
                html = MENU.sub('', data.decode('utf-8'))
                if page=='index.html' and archives:
                    url=f'https://github.com/Galactic-Shrine/EnderStyle/releases/download/v{version}/EnderStyle-{version}.zip'
                    text=copy['zip']
                    html=re.sub(r'(<article[^>]*data-channel="github-zip"[^>]*data-status=")planned("[^>]*>.*?<div class="home-channel-action">).*?(</div></article>)',lambda m:m[1]+'available'+m[2]+f'<a class="es-button es-button--secondary" href="{url}">{text}</a>'+m[3],html,count=1,flags=re.S)
                    def enable(channel,actions):
                        nonlocal html
                        pattern=r'(<article[^>]*data-channel="'+re.escape(channel)+r'"[^>]*data-status=")planned("[^>]*>.*?<div class="home-channel-action">).*?(</div></article>)'
                        html=re.sub(pattern,lambda m:m[1]+'available'+m[2]+actions+m[3],html,count=1,flags=re.S)
                    if channels.get('npm'):
                        npm_url=f'https://www.npmjs.com/package/@galactic-shrine/ender-style/v/{version}'
                        enable('npm',f'<a class="es-button es-button--secondary" href="{npm_url}">'+copy['package']+'</a>')
                    if channels.get('composer'):
                        enable('composer','<a class="es-button es-button--secondary" href="https://packagist.org/packages/galactic-shrine/ender-style">'+copy['package']+'</a>')
                    if channels.get('cdn'):
                        base=f'https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@{version}/Dist/'
                        enable('cdn',f'<a class="es-button es-button--secondary" href="{base}Css/EnderStyle.min.css">CSS</a> <a class="es-button es-button--secondary" href="{base}Js/EnderStyle.min.js">JavaScript</a>')
                if guide_channels.get('npm') and page=='npm.html':
                    for index,(before,after) in enumerate(NPM_COPY[lang]):
                        if index==2 and '-' not in (historical_version or current_version or version):
                            after=STABLE_NPM_COPY[lang]
                        html=html.replace(before,after)
                if 'id="doc-shell-navbar"' in html:
                    label=copy['version']
                    title=historical_version or copy['short']
                    links = {}
                    for target, target_files in available.items():
                        target_name=switch_target(name,target_files)
                        href=posixpath.relpath(target+target_name, posixpath.dirname(prefix+name) or '.')
                        text=target.removeprefix('versions/').strip('/') or copy['dev']
                        selected=' aria-current="page"' if target==prefix else ''
                        target_lang,_=split_locale(target_name)
                        if target_lang!=lang:text+=f' ({target_lang.upper()})'
                        links[target]=f'<a class="es-dropdown__item" href="{escape(href,quote=True)}"{selected}>{escape(text)}</a>'
                    groups=[links['']]
                    for kind, versions, group_label in [('stable',stable,GROUP_COPY[lang][0]),('prerelease',prerelease,GROUP_COPY[lang][1])]:
                        if not versions:continue
                        items=''.join(links[f'versions/{ver}/'] for ver in versions)
                        groups.append(f'<div class="es-site-version-group" data-es-version-group="{kind}" role="group" aria-label="{escape(group_label,quote=True)}"><div class="es-site-version-label" aria-hidden="true">{escape(group_label)}</div>{items}</div>')
                    menu=(f'<li class="es-site-version"><details class="es-dropdown es-site-version-menu" data-es-dropdown><summary aria-label="{label}" title="{label}">{escape(title)}</summary><div class="es-dropdown__panel">'+''.join(groups)+'</div></details></li>')
                    html,n=re.subn(r'(<li class="es-site-language">)',lambda m:menu+m[0],html,count=1)
                    if n!=1:raise ValueError('Missing language selector: '+name)
                data=html.encode('utf-8')
            merged[prefix+name]=data
    return merged


def assemble(root,current):
    archives={version:snapshot(root,tag) for version,tag in releases(root)}
    distribution=json.loads((root/"Site/distribution.json").read_text(encoding="utf-8")) if (root/"Site/distribution.json").exists() else {}
    current_version=json.loads((root/'package.json').read_text(encoding='utf-8'))['version']
    return compose(current,archives,distribution,current_version=current_version)
