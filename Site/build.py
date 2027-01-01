"""Generate the public EnderStyle static site with the standard library only."""
from pathlib import Path, PurePosixPath
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import argparse, hashlib, json, re
from html import escape, unescape
from localize import apply_languages

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "Site"
OUTPUT = SITE / "Public"
CONFIG = SITE / "site.json"
MARKER = ".enderstyle-generated"
DEMO = ROOT / "Demo"

class References(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs = []
    def handle_starttag(self, tag, attrs):
        for k, v in attrs:
            if k in ("href", "src", "action", "poster", "xlink:href") and v:
                self.refs.append(v)

def read_asset(path):
    if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(ROOT.resolve()):
        raise ValueError(f"Unapproved asset: {path}")
    return path.read_bytes()

def write(files, name, data):
    posix = PurePosixPath(name)
    if posix.is_absolute() or ".." in posix.parts or "\\" in name or name in files:
        raise ValueError(f"Unsafe or duplicate path: {name}")
    files[name] = data.encode("utf-8") if isinstance(data, str) else data


START_LINKS=(("installation.html","Installation"),("about.html","À propos"),("css-variables.html","Variables CSS"),("javascript.html","JavaScript"),("browsers.html","Navigateurs et appareils"),("accessibility.html","Accessibilité"))
GUIDE_LINKS=(("quickstart.html","Démarrage rapide"),("npm.html","npm"),("composer.html","Composer"),("webpack.html","Webpack"),("vite.html","Vite"),("parcel.html","Parcel"),("import-maps.html","Import maps"),("migration.html","Migration"))
DOC_GROUPS=(
    ("Démarrage",START_LINKS,"Installer EnderStyle et découvrir ses principes."),
    ("Guides",GUIDE_LINKS,"Intégrer EnderStyle à vos projets."),
    ("Personnalisation",(("scss-guide.html","Personnalisation SCSS"),("themes.html","Thèmes et polices"),("styles.html","Familles visuelles"),("colors.html","Couleurs")),"Adapter les thèmes, les polices et la compilation."),
    ("Mise en page",(("grid.html","Grille"),("split-panes.html","Panneaux redimensionnables"),("app-layouts.html","Dispositions applicatives"),("scroll-regions.html","Zones défilantes"),("scrollbars.html","Barres de défilement")),"Organiser les conteneurs et colonnes responsives."),
    ("Contenu",(("typography.html","Typographie"),("prose.html","Prose"),("images.html","Images et figures"),("media-players.html","Lecteurs vidéo et audio"),("image-compare.html","Comparaison d’images"),("lightbox.html","Galeries agrandissables"),("tables.html","Tableaux"),("detail-lists.html","Listes descriptives"),("syntax.html","Coloration syntaxique")),"Mettre en forme les contenus HTML, les images et les tableaux."),
    ("Formulaires",(("forms-advanced.html","Formulaires"),("combobox.html","Combobox"),("datepicker.html","Sélecteur de dates"),("validation-summary.html","Synthèse des erreurs"),("inline-edit.html","Édition en ligne"),("floating-labels.html","Libellés flottants"),("password.html","Mots de passe"),("otp.html","Codes temporaires"),("rating.html","Évaluations"),("quantity.html","Quantités"),("interval.html","Intervalles numériques"),("duration.html","Durées"),("temporal.html","Dates et heures"),("colors-picker.html","Sélecteurs de couleur"),("transfer-lists.html","Listes de transfert"),("text-fields.html","Champs de texte adaptatifs"),("tag-input.html","Saisie d’étiquettes"),("repeat-fields.html","Champs répétables"),("search-fields.html","Champs de recherche"),("conditional-fields.html","Champs conditionnels"),("file-fields.html","Sélection de fichiers")),"Construire des champs et formulaires accessibles."),
    ("Composants",(("accordions.html","Accordéons"),("trees.html","Arborescences"),("alerts.html","Alertes"),("badges.html","Badges"),("buttons.html","Boutons"),("cards.html","Cartes"),("stats.html","Cartes statistiques"),("filter.html","Filtrage local"),("bulk-selection.html","Sélection groupée"),("empty-states.html","États vides"),("clipboard.html","Copie de texte"),("toggler.html","Bascule d’attributs"),("collapse.html","Panneaux repliables"),("media.html","Carrousels"),("loading.html","Chargement"),("timeline.html","Chronologies"),("calendar.html","Calendriers"),("kanban.html","Tableau Kanban"),("chips.html","Chips"),("construction.html","Construction"),("dialogs.html","Dialogues"),("overlays.html","Infobulles et popovers"),("meters.html","Indicateurs de mesure"),("lists.html","Listes et avatars"),("dropdown.html","Menus déroulants"),("context-menu.html","Menus contextuels"),("command-palette.html","Palettes de commandes"),("reorder.html","Listes réorganisables"),("navbar-variantes.html","Navbars"),("navigation.html","Navigation"),("nav-overflow.html","Navigation à débordement"),("scrollspy.html","Navigation au défilement"),("sidebar.html","Navigation latérale"),("notifications.html","Notifications"),("tabs.html","Onglets"),("pagination.html","Pagination"),("drawers.html","Panneaux coulissants"),("positionnement.html","Positionnement des navbars"),("progress.html","Progression"),("spoilers.html","Spoilers")),"Explorer les composants interactifs et leurs variantes."),
    ("Assistants",(("helpers.html","Accessibilité visuelle"),("composition.html","Composition"),("keyboard.html","Raccourcis clavier"),("anchor-navigation.html","Navigation par ancres")),"Utiliser les aides de composition et d’accessibilité."),
    ("Utilitaires",(("utilities.html","Utilitaires"),),"Ajuster les espacements, la visibilité et la disposition."),
)

def group(label, links, page):
    children="".join(f'<li><a class="es-sidebar__link" href="{href}"'+(' aria-current="page"' if href==page else '')+f'>{escape(text)}</a></li>' for href,text in links)
    return '<section><h2 class="es-sidebar__title">'+escape(label)+'</h2><ul class="es-sidebar__list">'+children+'</ul></section>'

def navigation(name,source):
    section=("icons" if name in ("icons.html","brands.html") else "flags" if name=="flags.html" else "configurator" if name=="configurator.html" else "examples" if name=="examples.html" else "home" if name=="index.html" else "docs")
    global_links=(("docs","docs.html","Docs"),("examples","examples.html","Exemples"),("icons","icons.html","Icônes"),("flags","flags.html","Drapeaux"),("configurator","configurator.html","Configurateur"))
    def navbar(match):
        nav=match.group(0)
        links="".join(f'<li><a class="es-navbar__link" href="{href}"'+(' aria-current="page"' if name==href else ' aria-current="location"' if section==key else '')+f'>{text}</a></li>' for key,href,text in global_links)
        nav,n=re.subn(r'<ul class="es-navbar__links">.*?</ul>',lambda _: '<ul class="es-navbar__links">'+links+'</ul>',nav,count=1,flags=re.S)
        if n!=1: raise ValueError("Common navbar links missing: "+name)
        return re.sub(r'<li><a class="es-navbar__link" href="catalogue\.html#catalogue-sections">Tous les composants</a></li>','',nav)
    source=re.sub(r'<nav\b[^>]*id="doc-shell-navbar"[^>]*>.*?</nav>',navbar,source,count=1,flags=re.S)
    def local_navigation(match):
        nav=match.group(0)
        if section=="docs":
            return '<nav aria-label="Rubriques de documentation">'+''.join(group(label,links,name) for label,links,_ in DOC_GROUPS)+'</nav>'
        if section=="icons": items=(("icons.html","Icônes EnderStyle"),("brands.html","Marques et technologies"))
        elif section=="flags":items=(("flags.html","Catalogue des drapeaux"),)
        else:return nav
        label="Drapeaux" if section=="flags" else "Icônes"
        return '<nav aria-label="Rubriques de '+label.lower()+'">'+group(label,items,name)+'</nav>'
    source=re.sub(r'<nav aria-label="Rubriques de documentation">.*?</nav>',local_navigation,source,count=1,flags=re.S)
    # Each sidebar category is an independent native disclosure (like the page outline).
    def sidebar_disclosures(match):
        def category(m):
            title,items=m.group(1,2)
            return f'<section><details class="es-sidebar es-sidebar__section es-doc-toc-group es-doc-nav-group" open><summary><h2 class="es-sidebar__title">{title}</h2></summary><ul class="es-sidebar__list">{items}</ul></details></section>'
        return re.sub(r'<section><h2 class="es-sidebar__title">(.*?)</h2><ul class="es-sidebar__list">(.*?)</ul></section>',category,match.group(0),flags=re.S)
    source=re.sub(r'<nav aria-label="Rubriques de [^"]+">.*?</nav>',sidebar_disclosures,source,count=1,flags=re.S)
    if name=="catalogue.html":
        for page in ("icons.html","brands.html","flags.html"):
            source=re.sub(r'<a href="'+re.escape(page)+r'" class="doc-tile" data-doc-tile>.*?</a>','',source,flags=re.S)
    if section in ("icons","flags","examples"):
        foot={'icons':'<a href="icons.html">Icônes</a> · <a href="brands.html">Marques</a>','flags':'<a href="flags.html">Drapeaux</a>','examples':'<a href="examples.html">Exemples</a>'}[section]
        source=re.sub(r'<footer class="es-demo-footer">.*?</footer>',lambda _: '<footer class="es-demo-footer"><span>⋞Galactic-Shrine⋟ · EnderStyle</span><span>'+foot+'</span></footer>',source,count=1,flags=re.S)
        if name=="icons.html":
            source=re.sub(r'<a href="catalogue\.html">Catalogue</a>','<a href="icons.html">Icônes</a>',source)
        if name=="examples.html":
            source=re.sub(r'<a class="es-button es-button--secondary" href="(?:catalogue|navbar-variantes|positionnement|construction|installation)\.html">(?:Documentation des composants|Documentation)</a>','',source)
    if name=="index.html":
        source=source.replace('href="catalogue.html" class="es-button es-button--secondary home-cta"','href="installation.html" class="es-button es-button--secondary home-cta"')
        source=re.sub(r'<a class="es-button es-button--secondary home-cta" href="catalogue\.html">','<a class="es-button es-button--secondary home-cta" href="installation.html">',source)
    return source

def generated_source(page,entry):
    # Reuse the reviewed documentation shell and render real, original guide content.
    template=read_asset(DEMO/"installation.html").decode("utf-8-sig")
    template=re.sub(r'<title>.*?</title>',lambda _: '<title>EnderStyle — '+escape(entry["title"])+'</title>',template,count=1,flags=re.S)
    cards=[]
    for i,chapter in enumerate(entry["sections"]):
        if isinstance(chapter,dict):
            parts=[]
            for j,child in enumerate(chapter["children"]):
                subheading,description=child[:2]
                blocks=[]
                for k,(label,lang,example) in enumerate(child[2] if len(child)>2 else []):
                    key=f"guide-code-{i}-{j}-{k}"
                    blocks.append(f'<h4>{escape(label)}</h4><pre class="es-code-block"><code id="{key}" data-es-language="{escape(lang)}">{escape(example)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="{key}" hidden>Copier le code</button><span role="status" aria-live="polite"></span>')
                parts.append(f'<h3>{escape(subheading)}</h3><p>{escape(description)}</p>'+"".join(blocks))
            cards.append(f'<section class="doc-card es-p-4" id="guide-{i}"><h2>{escape(chapter["heading"])}</h2><p>{escape(chapter["paragraph"])}</p>'+"".join(parts)+'</section>')
            continue
        heading,paragraph=chapter[:2]
        code=""
        if len(chapter)>2:
            lang,example=chapter[2:4]
            key=f"guide-code-{i}"
            code=f'<pre class="es-code-block"><code id="{key}" data-es-language="{escape(lang)}">{escape(example)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="{key}" hidden>Copier le code</button><span role="status" aria-live="polite"></span>'
        cards.append(f'<section class="doc-card es-p-4" id="guide-{i}"><h2>{escape(heading)}</h2><p>{escape(paragraph)}</p>{code}</section>')
    if page=="about.html":
        def legal_card(ident,heading,description,notices):
            links=[]
            texts=[]
            for label,path,language in notices:
                href="LICENSE.txt" if path==ROOT/"LICENSE" else path.relative_to(ROOT).as_posix()
                if href.startswith("node_modules/"):
                    href="Assets/configurator/vendor/"+("LICENSE.sass.txt" if "sass/" in href else "LICENSE.immutable.txt")
                links.append(f'<a href="{escape(href,quote=True)}" download>{escape(label)}</a>')
                texts.append(f'<pre class="es-code-block" lang="{language}" style="white-space:pre-wrap">{escape(read_asset(path).decode("utf-8-sig"))}</pre>')
            return f'<section class="doc-card es-p-4" id="{ident}"><h2>{escape(heading)}</h2><p>{escape(description)}</p><p>'+" · ".join(links)+"</p>"+"".join(texts)+"</section>"
        cards.append(legal_card("enderstyle-license","Licence EnderStyle","Le cœur, les styles, les scripts et les pictogrammes originaux sont distribués sous licence MIT. Les ressources tierces et Shrine Sans suivent leurs propres conditions.",[("Licence MIT",ROOT/"LICENSE","en")]))
        flags=ROOT/"Dist/Images/Flags"
        license_text=read_asset(flags/"LICENSE.flag-icons.txt").decode("utf-8-sig")
        cards.extend([
          '<section class="doc-card es-p-4" id="flags-provenance"><h2>Provenance des drapeaux</h2><p>EnderStyle intègre exclusivement les SVG de flag-icons 7.10.0, soit 278 drapeaux en deux formats (556 fichiers). Les SVG ont été comparés au tag officiel ; seules les fins de ligne diffèrent. Les styles et le générateur EnderStyle sont indépendants.</p><p>Dépôt d’origine : <a href="https://github.com/lipis/flag-icons">lipis/flag-icons</a> · v7.10.0</p><p>Copyright © 2013 Panayiotis Lipiridis.</p></section>',
          '<section class="doc-card es-p-4" id="flags-license"><h2>Licence des drapeaux</h2><p>Les fichiers SVG sont distribués sous licence MIT. Le texte original de la licence figure ci-dessous, sans modification, et reste inclus dans la distribution.</p><pre class="es-code-block" lang="en" style="white-space:pre-wrap">'+escape(license_text)+'</pre></section>'
        ])
        cards.extend([
            legal_card("brands-licenses","Marques et technologies","Les marques appartiennent à leurs titulaires. Les notices indiquent les sources, les licences et les adaptations monochromes ; aucune affiliation ou approbation n’est sous-entendue.",[("Notice des logos originaux",ROOT/"Dist/Images/Brands/NOTICE.txt","fr"),("Attributions des adaptations",ROOT/"Dist/Images/Brands/Flat/NOTICE.txt","fr")]),
            legal_card("font-license","Licence Shrine Sans","La police facultative est soumise à une licence d’utilisation distincte. La modification et la redistribution des fichiers de police sont interdites.",[("Licence Shrine Sans",ROOT/"Dist/Fonts/ShrineSans/LICENSE.txt","fr")]),
            legal_card("configurator-licenses","Licences du configurateur","Le configurateur utilise les éditions navigateur du compilateur Sass et d’Immutable.js ; leurs licences originales sont conservées.",[("Licence Sass",ROOT/"node_modules/sass/LICENSE","en"),("Licence Immutable.js",ROOT/"node_modules/immutable/LICENSE","en")]),
        ])
    if page in {"webpack.html","vite.html","parcel.html","composer.html"}:
        cards.append('<p><a href="about.html#enderstyle-license">Attributions et licences</a></p>')
    if page=="docs.html":
        for i,(label,links,description) in enumerate(DOC_GROUPS):
            items="".join(f'<li><a class="es-sidebar__link" href="{href}">{escape(text)}</a></li>' for href,text in links)
            cards.append(f'<section class="doc-card es-p-4" data-doc-index-category="{i}"><h2 id="docs-category-{i}">{escape(label)}</h2><p>{escape(description)}</p><ul class="es-sidebar__list es-doc-index-links">{items}</ul></section>')
    if page=="configurator.html":
        cards.append(read_asset(SITE/"Assets/configurator/interface.html").decode("utf-8-sig"))
        template=template.replace("</head>",'<link rel="stylesheet" href="Assets/configurator/interface.css"><script type="module" src="Assets/configurator/interface.mjs"></script></head>',1)
    main='<main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / '+escape(entry["group"].upper())+'</p><h1>'+escape(entry["title"])+'</h1><p>'+escape(entry["intro"])+'</p></div></header>'+('<div class="es-doc-index-grid">'+''.join(cards)+'</div>' if page=="docs.html" else ''.join(cards))+'</main>'
    if page=="configurator.html":
        template=re.sub(r'<!-- es-doc-layout:open -->.*?<!-- es-doc-layout:left -->.*?<!-- es-doc-layout:left -->\n?','',template,flags=re.S)
        template=re.sub(r'\n?<!-- es-doc-layout:right -->.*?<!-- es-doc-layout:close -->','',template,flags=re.S)
        main=main.replace('class="doc-shell"','class="doc-shell cfg-page"',1)
    return re.sub(r'<main\b[^>]*>.*?</main>',lambda _:main,template,count=1,flags=re.S)


def flag_catalogue(source):
    directory=ROOT/"Dist/Images/Flags"
    rect={p.stem for p in (directory/"4x3").glob("*.svg")}
    square={p.stem for p in (directory/"1x1").glob("*.svg")}
    if rect!=square or not rect: raise ValueError("Flag variants are not paired")
    regions=json.loads((SITE/"flag-regions.json").read_text(encoding="utf-8"))["regions"]
    if set(regions)!=rect:raise ValueError("Flag region mapping must cover every flag exactly once")
    groups=[]
    continent_names=(("africa","Afrique"),("north-america","Amérique du Nord"),("south-america","Amérique du Sud"),("asia","Asie"),("europe","Europe"),("oceania","Océanie"),("antarctica","Antarctique"),("international","Organisations et drapeaux internationaux"))
    for region,title in continent_names:
        cards=[]
        for code in sorted(x for x in rect if regions[x]==region):
            if not re.fullmatch(r"[a-z0-9-]+",code):raise ValueError(code)
            html=escape(f'<img src="./Dist/Images/Flags/4x3/{code}.svg" alt="{code.upper()}" width="32" height="24">\n<img src="./Dist/Images/Flags/1x1/{code}.svg" alt="{code.upper()}" width="24" height="24">')
            classes=escape(f'<span class="es-flag es-flag-{code}" role="img" aria-label="{code.upper()}" style="font-size:24px"></span>\n<span class="es-flag es-flag-{code} es-flag--square" role="img" aria-label="{code.upper()}" style="font-size:24px"></span>')
            details=(f'<details class="doc-code"><summary>Afficher le code HTML</summary><p>Image SVG</p><pre class="es-code-block"><code id="flag-image-{code}" data-flag-code="image">{html}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="flag-image-{code}" hidden>Copier le code</button><span role="status" aria-live="polite"></span><p>Classes CSS</p><pre class="es-code-block"><code id="flag-classes-{code}" data-flag-code="classes">{classes}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="flag-classes-{code}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></details>')
            cards.append(f'<article class="es-card es-p-3 flag-card" id="flag-{code}" data-flag-card="{code}"><h3><span data-flag-name>{code.upper()}</span> <code>{code}</code></h3><div class="flag-samples"><a href="./Dist/Images/Flags/4x3/{code}.svg" title="SVG 4:3"><img src="./Dist/Images/Flags/4x3/{code}.svg" alt="" width="128" height="96" loading="lazy"><small>4:3 SVG</small></a><a href="./Dist/Images/Flags/1x1/{code}.svg" title="SVG 1:1"><img src="./Dist/Images/Flags/1x1/{code}.svg" alt="" width="96" height="96" loading="lazy"><small>1:1 SVG</small></a></div>{details}</article>')
        if cards:
            count_label=f"{len(cards)} drapeau"+("x" if len(cards)!=1 else "")
            groups.append(f'<section class="doc-section" data-flag-group id="flags-{region}"><h2>{escape(title)} <span class="es-badge es-badge--info">{count_label}</span></h2><div class="flag-grid">{"".join(cards)}</div></section>')
    code=escape('<span class="es-flag es-flag-fr" role="img" aria-label="France"></span>\n<span class="es-flag es-flag-fr es-flag--square" role="img" aria-label="France"></span>')
    main=('<main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / DRAPEAUX</p><h1>Catalogue des drapeaux</h1>'
          +f'<p>{len(rect)} drapeaux disponibles en deux formats, soit {len(rect)*2} SVG. Les dessins proviennent de flag-icons 7.10.0, sous licence MIT.</p>'
          +'<p><a href="about.html#flags-provenance">Provenance et licence des drapeaux</a></p></div></header>'
          +'<div class="es-field"><label class="es-label" for="flag-search">Rechercher un drapeau</label><input id="flag-search" class="es-input" type="search" placeholder="Nom ou code du pays"><p id="flag-result" role="status" aria-live="polite"></p></div>'
          +'<div class="flag-toolbar"><div class="es-field"><label class="es-label" for="flag-size">Dimension des drapeaux</label><select class="es-select" id="flag-size"><option value="16">16 px</option><option value="20">20 px</option><option value="24" selected>24 px</option><option value="32">32 px</option><option value="40">40 px</option></select></div><div class="es-field"><label class="es-label" for="flag-radius">Arrondi du format 4:3</label><select class="es-select" id="flag-radius"><option value="">Aucun arrondi</option><option value="es-rounded-sm">Petit arrondi</option><option value="es-rounded-md">Arrondi moyen</option><option value="es-rounded-lg">Grand arrondi</option><option value="es-rounded-pill">Pilule</option></select></div><div class="es-field"><label class="es-label" for="flag-shape">Forme du format 1:1</label><select class="es-select" id="flag-shape"><option value="">Carré</option><option value="es-rounded-sm">Carré légèrement arrondi</option><option value="es-rounded-md">Carré moyennement arrondi</option><option value="es-rounded-lg">Carré très arrondi</option><option value="es-rounded-circle">Cercle</option><option value="es-shape-hexagon">Hexagone</option><option value="es-shape-octagon">Octogone</option><option value="es-shape-diamond">Losange</option><option value="es-shape-pentagon">Pentagone</option><option value="es-shape-shield">Bouclier</option></select></div></div>'
          +''.join(groups)
          +'<section class="doc-card es-p-4" id="flag-usage"><h2>Utilisation</h2><p>Utilisez les classes EnderStyle pour les deux formats, ou les SVG indépendants.</p><pre class="es-code-block"><code id="flag-example" data-es-language="html">'+code+'</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="flag-example" hidden>Copier le code</button><span role="status"></span></section></main>')
    source=re.sub(r'<main\b[^>]*>.*?</main>',lambda _:main,source,count=1,flags=re.S)
    return source.replace('</head>','<link rel="stylesheet" href="Assets/flags.css"><script defer src="Assets/flags.js"></script><script defer src="Assets/catalogue.js"></script></head>',1)


def layout_cards(entries):
    cards=[]
    for item in entries:
        ident=item["id"];code=item["html"];codeid="source-"+ident
        cards.append(f'<section class="doc-card" id="{ident}"><header class="doc-meta"><div><h2>{escape(item["title"])}</h2><p>{escape(item["description"])}</p></div><span class="es-badge es-badge--info">{escape(item["category"])}</span></header><div class="doc-preview" data-doc-preview="{ident}">{code}</div><details class="doc-code"><summary>Afficher le code HTML</summary><pre class="es-code-block"><code id="{codeid}" data-es-language="html">{escape(code)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="{codeid}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></details></section>')
    return cards

def layout_documentation(name,source):
    entry=json.loads((SITE/"layout.json").read_text(encoding="utf-8"))[name]
    category=next((label for label,links,_ in DOC_GROUPS if any(href==name for href,_ in links)),"Composants")
    cards=layout_cards(entry["cards"])
    main='<main class="doc-shell" id="main-content" tabindex="-1"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / '+escape(category.upper())+'</p><h1>'+escape(entry["title"])+'</h1><p>'+escape(entry["intro"])+'</p></div></header>'+''.join(cards)+'</main>'
    source=re.sub(r'<main\b[^>]*>.*?</main>',lambda _:main,source,count=1,flags=re.S)
    source=source.replace('</head>','<link rel="stylesheet" href="Assets/catalogue.css"><script defer src="Assets/catalogue.js"></script></head>',1)
    return source


def dropdown_documentation(source):
    """Present the existing dropdown recipe as documented, reusable examples."""
    main=re.search(r'<main\b[^>]*>.*?</main>',source,re.S)
    if not main:raise ValueError("Missing dropdown recipe")
    samples=[]
    for key in ("start","end","bottom"):
        m=re.search(r'<details class="es-dropdown[^"]*" data-es-dropdown id="'+key+r'">.*?</details>',main.group(),re.S)
        if not m:raise ValueError("Missing dropdown sample: "+key)
        samples.append(m.group())
    def card(key,title,description,example,category,extra=""):
        code="source-dropdown-"+key
        return (f'<section class="doc-card" id="dropdown-{key}"><header class="doc-meta"><div><h2>{escape(title)}</h2><p>{escape(description)}</p></div><span class="es-badge es-badge--info">{escape(category)}</span></header>'
                f'<div class="doc-preview" data-doc-preview="dropdown-{key}">{example}{extra}</div><details class="doc-code"><summary>Afficher le code HTML</summary><pre class="es-code-block"><code id="{code}" data-es-language="html">{escape(example)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="{code}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></details></section>')
    cards=[card("start","01 · Menu de liens","Un menu natif de liens, accessible au clavier. Échap ferme le panneau et rend le focus au déclencheur.",samples[0],"Contenu"),
           card("end","02 · Menu avec formulaire","Un panneau large aligné en fin de déclencheur, contenant un formulaire et des actions.",samples[1],"Contenu"),
           card("bottom","03 · Menu adaptatif","Le panneau choisit une position adaptée à l’espace disponible dans la fenêtre.",samples[2],"Positionnement")]
    for i,(direction,label) in enumerate((("below","Bas"),("above","Haut"),("left","Gauche"),("right","Droite")),4):
        example=f'<details class="es-dropdown" data-es-dropdown data-es-dropdown-direction="{direction}" style="display:table;margin-inline:auto"><summary>Vers {label.lower()}</summary><div class="es-dropdown__panel"><a class="es-dropdown__item" href="#">Action</a><a class="es-dropdown__item" href="#">Autre action</a></div></details>'
        # Explicit preference, with adaptive fallback when the viewport is too narrow.
        cards.append(card(direction,f"{i:02} · Ouverture vers {label.lower()}",f"Définissez la direction préférée avec data-es-dropdown-direction=\"{direction}\". Le composant adapte la position si l’espace manque.",example,"Positionnement"))
    for i,(direction,horizontal,label) in enumerate((("above","left","Haut gauche"),("above","right","Haut droite"),("below","left","Bas gauche"),("below","right","Bas droite")),8):
        example=f'<details class="es-dropdown" data-es-dropdown data-es-dropdown-direction="{direction}" data-es-dropdown-corner="{horizontal}" data-es-dropdown-mode="fixed" style="display:table;margin-inline:auto"><summary>{label}</summary><div class="es-dropdown__panel"><a class="es-dropdown__item" href="#">Première action</a><a class="es-dropdown__item" href="#">Deuxième action</a></div></details>'
        description="Le panneau entier part du coin supérieur gauche du déclencheur." if direction=="above" and horizontal=="left" else "Le panneau entier part du coin supérieur droit du déclencheur." if direction=="above" else "Le panneau entier part du coin inférieur gauche du déclencheur." if horizontal=="left" else "Le panneau entier part du coin inférieur droit du déclencheur."
        cards.append(card(direction+"-"+horizontal,f"{i:02} · {label}",description,example,"Positionnement"))
    def submenu(ident,label,content,options=""):
        return f'<details class="es-dropdown" id="{ident}" data-es-dropdown{options}><summary>{label}</summary><div class="es-dropdown__panel">{content}</div></details>'
    def links(*labels):
        return ''.join(f'<a href="#" class="es-dropdown__item">{escape(label)}</a>' for label in labels)
    for i,(ident,title,description,multiple,deep,rtl) in enumerate((
        ("nested-single","Sous-menus frères","Ouvrez une branche à la fois, sans fermer le menu principal.",False,False,False),
        ("nested-multiple","Ouvertures multiples","Autorisez plusieurs branches ouvertes simultanément avec data-es-dropdown-multiple.",True,False,False),
        ("nested-deep","Trois niveaux de navigation","Développez des branches sur plusieurs niveaux avec un défilement natif dans le panneau principal.",False,True,False),
        ("nested-rtl","Sous-menus et sens RTL","L’indentation et les flèches du clavier suivent le sens de lecture.",True,True,True),
    ),12):
        branch=links("Catalogue","Offres")
        if deep:branch+=submenu(ident+"-deep","Catégories",links("Accueil","Documentation"))
        body=submenu(ident+"-services","Services",branch)+submenu(ident+"-account","Compte",links("Profil","Préférences"))+links("Contact")
        example=submenu(ident+"-root","Menu",body,(' data-es-dropdown-multiple' if multiple else '')+(' dir="rtl"' if rtl else ''))
        cards.append(card(ident,f"{i:02} · {title}",description,example,"Contenu"))
    for item in json.loads((SITE/"layout.json").read_text(encoding="utf-8"))["dropdown-examples"]["cards"]:
        cards.append(card(item["id"],item["title"],item["description"],item["html"],item["category"]))
    replacement='<main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / BIBLIOTHÈQUE DE COMPOSANTS</p><h1>Menus déroulants</h1><p>Menus à liens, formulaires et actions, avec navigation au clavier et positionnement adaptatif. Chaque exemple fournit son code HTML réutilisable.</p></div></header>'+''.join(cards)+'</main>'
    source=source[:main.start()]+replacement+source[main.end():]
    source=re.sub(r'<style>body\{margin:0;min-height:100vh\}\.demo-row.*?</style>','',source,count=1,flags=re.S)
    source=source.replace('</head>','<link rel="stylesheet" href="Assets/catalogue.css"><script defer src="Assets/catalogue.js"></script></head>',1)
    return source.replace('class="es-surface es-demo-page"','class="es-surface es-doc es-demo-page"',1)


def render(name, source, excluded):
    # The validated demo templates remain intact. Only the public variant is rendered.
    for obsolete in excluded:
        source = re.sub(r'<li><a class="es-sidebar__link" href="'+re.escape(obsolete)+r'"[^>]*>.*?</a></li>', '', source, flags=re.S)
        source = re.sub(r'<a href="'+re.escape(obsolete)+r'" class="doc-tile" data-doc-tile>.*?</a>', '', source, flags=re.S)
    # The public pages live at the root rather than inside Demo/.
    # ./ is required for URL-like native import-map specifiers.
    source = source.replace("../Dist/", "./Dist/")
    if 'components.html' in excluded:
        source=source.replace('./components.html','./forms-advanced.html')
    source = navigation(name,source)
    if 'id="doc-shell-navbar"' in source:
        source=source.replace("</head>",'<link rel="stylesheet" href="Assets/search.css"><script defer src="Assets/search.js"></script></head>',1)
        source=re.sub(r'(<script[^>]*src="Assets/EnderDocSearch\.js"[^>]*>)',r'<script defer src="Assets/flag-names.js"></script>\1',source,count=1)
    # The documentation already has a section sidebar and a page outline.
    # Strip only the old top-level navigation, never examples of breadcrumb components.
    if name not in {"index.html","examples.html","icons.html","brands.html","flags.html"} and 'class="es-sidebar es-sidebar--sticky es-doc-sidebar"' in source:
        def simplify_main(match):
            main=match.group(0)
            main=re.sub(r'(<main\b[^>]*>\s*)<nav class="es-breadcrumb[^"]*" aria-label="Fil d’Ariane">.*?</nav>',r'\1',main,count=1,flags=re.S)
            main=re.sub(r'<nav class="(?:doc-index|gallery-index)" aria-label="Exemples">.*?</nav>','',main,count=1,flags=re.S)
            if name=="navbar-variantes.html":
                # Both destinations are already reachable from the main navigation.
                main=re.sub(r'<p><a href="navbar\.html\?from=navbar-variantes\.html"[^>]*>.*?</a> · <a href="positionnement\.html"[^>]*>.*?</a></p>','',main,count=1,flags=re.S)
            return main
        source=re.sub(r'<main\b[^>]*>.*?</main>',simplify_main,source,count=1,flags=re.S)
    if name=="buttons.html":
        entry=json.loads((SITE/"layout.json").read_text(encoding="utf-8"))["button-examples"]
        cards="".join(layout_cards(entry["cards"]))
        source=re.sub(r'</main>',lambda _:cards+'</main>',source,count=1)
    if name=="flags.html": source=flag_catalogue(source)
    if name=="dropdown.html": source=dropdown_documentation(source)
    if name=="sidebar.html":
        source=re.sub(r'<dialog\b[^>]*class="es-drawer[^"]*"[^>]*>.*?</dialog>','',source,flags=re.S)
        source=source.replace('<style>body{margin:0;min-height:180vh}.demo-demo{min-height:60vh}</style>','',1)
        source=source.replace('class="es-surface es-demo-page"','class="es-surface es-doc es-demo-page"',1)
    if name in ("colors.html","grid.html","utilities.html","notifications.html","accordions.html","forms-advanced.html","combobox.html","datepicker.html","tabs.html","progress.html","pagination.html","cards.html","badges.html","typography.html","prose.html","images.html","media-players.html","tables.html","dialogs.html","helpers.html","themes.html","styles.html","floating-labels.html","chips.html","password.html","alerts.html","sidebar.html","drawers.html","scrollspy.html","otp.html","composition.html","meters.html","timeline.html","rating.html","trees.html","quantity.html","interval.html","duration.html","temporal.html","calendar.html","kanban.html","split-panes.html","app-layouts.html","filter.html","stats.html","bulk-selection.html","empty-states.html","clipboard.html","toggler.html","collapse.html","nav-overflow.html","validation-summary.html","inline-edit.html","context-menu.html","keyboard.html","command-palette.html","reorder.html","colors-picker.html","transfer-lists.html","text-fields.html","detail-lists.html","scroll-regions.html","scrollbars.html","image-compare.html","lightbox.html","anchor-navigation.html","repeat-fields.html","tag-input.html","search-fields.html","conditional-fields.html","file-fields.html"): source=layout_documentation(name,source)
    if name=="colors.html":
        from palette import section,STYLE
        palette_section=section((ROOT/"Dist/Css/EnderStyle.css").read_text(encoding="utf-8-sig"))
        source=re.sub(r'(<header class="doc-header">.*?</header>)',lambda m:m[0]+palette_section,source,count=1,flags=re.S)
        source=source.replace("</head>",STYLE+"</head>",1)
    # The raw recipes stay available for local regression tests; public content is classified once.
    if name in ("navigation.html","media.html"):
        moved=("responsive-table","sortable-table","table-density","empty-table","native-modal","accordion") if name=="navigation.html" else ("media-figure","media-ratios","media-gallery")
        for ident in moved:
            source=re.sub(r'<section\b[^>]*id="'+ident+r'"[^>]*>.*?</section>','',source,count=1,flags=re.S)
        if name=="media.html":
            source=source.replace("Médias et carrousels","Carrousels").replace("Médias responsives, galerie et navigation manuelle accessible, sans dépendance.","Carrousels accessibles, manuels ou automatiques, sans dépendance.")
            # The public carousel page is independent of the media recipe.
            numbers=iter(range(1,1000))
            source=re.sub(r'(<header class="doc-meta"><div><h2>)\d+ · ',lambda m:m.group(1)+f"{next(numbers):02d} · ",source)
        if name=="navigation.html":
            source=re.sub(r'(<header class="doc-header">.*?<h1>).*?(</h1>)',r'\1Navigation\2',source,count=1,flags=re.S)

    if name=="navigation.html":
        entry=json.loads((SITE/"layout.json").read_text(encoding="utf-8"))["navigation-examples"]
        source=re.sub(r'</main>',lambda _:''.join(layout_cards(entry["cards"]))+'</main>',source,count=1)
        source=source.replace("Navigations, tableaux et composants HTML natifs. Tous les exemples sont réutilisables.","Liens de navigation natifs, avec variantes adaptatives et états de lien courant.")
    source = source.replace("documentation locale", "documentation")
    source = source.replace(" · recette locale", "")
    source = source.replace("http://127.0.0.1:8000/Demo/importmap-exemple.html", "http://127.0.0.1:8000/importmap-exemple.html")
    source = source.replace("Installez la distribution locale", "Installez la distribution")
    source = source.replace("La distribution officielle GitHub, npm, Composer et CDN reste à publier. Aucun lien officiel fictif.", "Les canaux de distribution officiels sont indiqués sur l’accueil dès qu’ils sont disponibles.")
    if name == "index.html":
        source, count = re.subn(r'<aside class="home-local">.*?</aside>', "", source, count=1, flags=re.S)
        if count != 1: raise ValueError("Missing or duplicate local archive block in home source")
        source,count=re.subn(r'<section class="home-section" id="demarrage">.*?</section>',"",source,count=1,flags=re.S)
        if count!=1:raise ValueError("Missing quick start block in home source")
        source,count=re.subn(r'<section class="home-section" id="explorer"[^>]*>.*?</section>',"",source,count=1,flags=re.S)
        if count!=1:raise ValueError("Missing modular library block in home source")
    if name == "installation.html":
        source = source.replace("EnderStyle repose sur HTML5, SCSS et JavaScript natif.", "EnderStyle repose sur HTML5, SCSS et JavaScript natif. Il fonctionne indépendamment du moteur de rendu HTML, notamment Odyssey, Twig et PHP.")
    # All real site pages share the same breadcrumb. Standalone examples and the
    # approved home page are deliberately excluded from the documentation shell.
    if name!="index.html" and 'id="doc-shell-navbar"' in source:
        main=re.search(r'<main\b[^>]*>.*?</main>',source,re.S)
        if main:
            h1=re.search(r'<h1\b[^>]*>(.*?)</h1>',main.group(),re.S)
            if not h1:raise ValueError("Missing breadcrumb heading: "+name)
            title=" ".join(unescape(re.sub(r'<[^>]+>','',h1.group(1))).split())
            ancestors=[("Accueil","index.html")]
            if name=="examples.html":title="Exemples"
            elif name=="icons.html":title="Icônes"
            elif name=="brands.html":ancestors.append(("Icônes","icons.html"));title="Marques et technologies"
            elif name=="flags.html":title="Drapeaux"
            elif name=="docs.html":title="Docs"
            elif name=="configurator.html":title="Configurateur"
            else:
                ancestors.append(("Docs","docs.html"))
                sidebar=re.search(r'<nav aria-label="Rubriques de documentation">(.*?)</nav>',source,re.S)
                if sidebar:
                    for group_match in re.finditer(r'<summary><h2 class="es-sidebar__title">(.*?)</h2></summary>(.*?)</details>',sidebar.group(1),re.S):
                        current=re.search(r'<a[^>]*aria-current="page"[^>]*>(.*?)</a>',group_match.group(2),re.S)
                        if current:
                            ancestors.append((unescape(group_match.group(1)),None));title=unescape(current.group(1));break
            links="".join(f'<li><a href="{href}">{escape(label)}</a></li>' if href else f'<li>{escape(label)}</li>' for label,href in ancestors)
            crumb=f'<nav class="es-breadcrumb es-public-breadcrumb" aria-label="Fil d’Ariane"><ol>{links}<li aria-current="page">{escape(title)}</li></ol></nav>'
            updated=re.sub(r'(<main\b[^>]*>\s*)<nav class="es-breadcrumb[^"]*" aria-label="Fil d’Ariane">.*?</nav>',r'\1',main.group(),count=1,flags=re.S)
            updated=re.sub(r'(<main\b[^>]*>)',lambda m:m.group(1)+crumb,updated,count=1)
            source=source[:main.start()]+updated+source[main.end():]
    if "catalogue.html" in excluded:
        source=re.sub(r'<a href="catalogue\.html">Tous les composants →</a>','',source)
        source=re.sub(r'<p><a class="es-button" href="catalogue\.html">Ouvrir le catalogue complet des composants</a></p>','',source)
        source=source.replace('<a href="catalogue.html">Catalogue</a>','<a href="installation.html">Docs</a>')
        source=source.replace('href="catalogue.html">Parcourir la documentation complète','href="installation.html">Parcourir la documentation complète')
    # The entry point is the documentation index, not the installation guide.
    source=source.replace('<a href="installation.html">Docs</a>','<a href="docs.html">Docs</a>')
    if name=="index.html":
        source=source.replace('class="es-button es-button--secondary home-cta" href="installation.html"','class="es-button es-button--secondary home-cta" href="docs.html"')
        source=source.replace('href="installation.html">Parcourir la documentation complète','href="docs.html">Parcourir la documentation complète')
    # Category labels belong in the outline, not repeated as decoration on each card.
    source=re.sub(r'<header class="(doc-meta|gallery-meta)">((?:(?!</header>).)*?)<span class="es-badge es-badge--info">([^<]+)</span></header>',lambda m:f'<header class="{m.group(1)}" data-doc-category="{escape(unescape(m.group(3)),quote=True)}">{m.group(2)}</header>',source,flags=re.S)
    if "Livraisons/" in source or "documentation locale" in source:
        raise ValueError("Internal references remain: "+name)
    return source

def resolve_ref(page, reference):
    u = urlsplit(reference)
    if u.scheme or u.netloc or not u.path:
        return None
    if u.path.startswith("/"):
        raise ValueError(f"Root-absolute reference incompatible with a GitHub project path: {page}: {reference}")
    parts = []
    for part in (PurePosixPath(page).parent / unquote(u.path)).parts:
        if part == "..":
            if not parts: raise ValueError(f"Reference escapes site: {page}: {reference}")
            parts.pop()
        elif part != ".": parts.append(part)
    return "/".join(parts)

def validate(files):
    problems = []
    for name, data in files.items():
        refs = []
        if name.endswith(".html"):
            p = References(); p.feed(data.decode("utf-8")); refs = p.refs
        elif name.endswith(".css"):
            refs = [m.group(1).strip(" '\"") for m in re.finditer(r"url\(([^)]+)\)",data.decode("utf-8"))]
        for ref in refs:
            dest = resolve_ref(name,ref)
            if dest is not None and dest not in files:
                problems.append((name,ref,dest))
    if problems:
        raise ValueError("Broken public references: "+repr(problems[:30]))
    if any(n.startswith(("Documentation/","Historique/","Livraisons/","Demo/","Src/","node_modules/")) for n in files):
        raise ValueError("Private files in public output")


def public_index(files,pages,generated,old_entries):
    """Derive search records from the rendered public mains, not the local recipe."""
    entries=[]
    aliases={(r["href"],r["title"]):r.get("aliases","") for r in old_entries}
    # Search by public Sass variable name without inventing separate results or
    # changing translated guide titles. The guide code is the source of truth.
    for chapter in generated.get("scss-guide.html", {}).get("sections", []):
        if len(chapter)<4 or chapter[2]!="scss":continue
        names=sorted(set(re.findall(r"\$(?:config|grid)-[a-zA-Z0-9_-]+(?=\s*:)",chapter[3])))
        if names:
            key=("scss-guide.html",chapter[0])
            aliases[key]=" ".join([aliases.get(key,""),*names]).strip()
    def plain(s):return " ".join(unescape(re.sub(r"<[^>]+>","",s)).split())
    for page in sorted(pages):
        source=files[page].decode("utf-8")
        main=re.search(r'<main\b[^>]*>.*?</main>',source,re.S|re.I)
        if main is None:raise ValueError("No searchable main: "+page)
        raw=main.group()
        h1=re.search(r'<h1\b[^>]*>(.*?)</h1>',raw,re.S|re.I)
        title=plain(h1.group(1)) if h1 else page.removesuffix(".html")
        category="Drapeaux" if page=="flags.html" else "Icônes" if page in ("icons.html","brands.html") else generated.get(page,{}).get("group","")
        entries.append(dict(href=page,page=title,title=title,heading=False,aliases=" ".join((page.removesuffix(".html"),category,aliases.get((page,title),""),*re.findall(r'<a class="es-sidebar__link" href="'+re.escape(page)+r'" aria-current="page">([^<]+)</a>',source)))))
        # Catalogue tiles already lead to canonical pages; never return a second search result for them.
        duplicate_tiles=[m.span() for m in re.finditer(r'<a href="([a-z0-9-]+\.html)" class="doc-tile"[^>]*>.*?</a>',raw,re.S) if m.group(1) in pages and m.group(1)!=page]
        duplicate_tiles.extend(m.span() for m in re.finditer(r'<template\b[^>]*>.*?</template>',raw,re.S|re.I))
        icon_keywords={name:unescape(words) for name,words in re.findall(r'data-icon-name="([^"]+)"[^>]*data-icon-keywords="([^"]+)"',raw)} if page=="icons.html" else {}
        seen=set()
        existing=set(re.findall(r'\bid="([^"]+)"',source))
        counter=0
        def heading(match):
            nonlocal counter
            level,attrs,inner=match.group(1,2,3)
            value=plain(inner)
            if level=="1" or not value or len(value)>130 or value in seen:return match.group(0)
            if page=="docs.html" or (page=="flags.html" and level=="3"):return match.group(0)
            # Modal titles and inert visual previews are not navigable headings.
            if page=="dialogs.html" and re.search(r'\bclass="[^"]*\bes-dialog__title\b',attrs):return match.group(0)
            seen.add(value)
            m=re.search(r'\bid="([a-zA-Z0-9_-]+)"',attrs)
            if m:
                ident=m.group(1)
            else:
                while True:
                    counter+=1;ident=f"es-search-{counter}"
                    if ident not in existing:break
                existing.add(ident);attrs+=f' id="{ident}"'
            if not any(start<=match.start()<end for start,end in duplicate_tiles):
                record=dict(href=page,page=title,title=value,heading=True,anchor=ident,aliases=aliases.get((page,value),""))
                if value in icon_keywords:
                    record["iconKeywords"]=icon_keywords[value]
                    record["aliases"]=" ".join([record["aliases"],icon_keywords[value]]).strip()
                entries.append(record)
            return f'<h{level}{attrs}>{inner}</h{level}>'
        raw=re.sub(r'<h([123])\b([^>]*)>(.*?)</h\1>',heading,raw,flags=re.S|re.I)
        if page=="flags.html":
            for code in re.findall(r'data-flag-card="([a-z0-9-]+)"',raw):
                entries.append(dict(href=page,page="Drapeaux",title=code.upper(),heading=False,anchor="flag-"+code,flagCode=code,aliases="drapeau flag pays "+code))
        files[page]=(source[:main.start()]+raw+source[main.end():]).encode()
    return entries


def build_files(standalone=False):
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    generated=json.loads((SITE/"pages.json").read_text(encoding="utf-8"))
    pages = cfg["pages"]+list(generated)
    excluded = set(cfg["excluded"])
    if len(set(pages)) != len(pages) or "index.html" not in pages or set(pages)&excluded:
        raise ValueError("Invalid public page manifest")
    if set(cfg["pages"])|excluded != {p.name for p in DEMO.glob("*.html")}:
        raise ValueError("Classify every new demo in Site/site.json before publication.")
    files = {}
    for page in pages:
        if not re.fullmatch(r"[a-z0-9-]+\.html",page):raise ValueError(page)
        source=generated_source(page,generated[page]) if page in generated else read_asset(DEMO/page).decode("utf-8-sig")
        write(files,page,render(page,source,excluded).replace("</head>",'<link rel="icon" type="image/png" sizes="64x64" href="Assets/favicon.png"></head>',1))
    for p in sorted((DEMO/"Assets").rglob("*")):
        if not p.is_file(): continue
        rel = p.relative_to(DEMO/"Assets").as_posix()
        if rel in cfg["private_assets"]:continue
        if p.suffix.lower() not in (".png",".css",".js",".svg",".webm",".wav"):raise ValueError(f"Unknown asset {p}")
        data = read_asset(p)
        if rel.endswith(".css"):
            data = data.replace(b"../../Dist/",b"../Dist/")
            if rel=="shell.css": data += b'\n.es-demo-navbar .es-navbar__link[aria-current="location"]{color:var(--es-navbar-active-text);background:var(--es-navbar-active-bg)}\n'
        if rel == "EnderDocSearch.index.js":
            raw = data.decode("utf-8")
            prefix = "globalThis.EnderDocSearchIndex = "
            if not raw.startswith(prefix):raise ValueError("Invalid search index")
            items = json.loads(raw[len(prefix):].strip().removesuffix(";"))
            entries = public_index(files,pages,generated,items)
            assert {item["href"] for item in entries} == set(pages)
            data = (prefix+json.dumps(entries,ensure_ascii=False,separators=(",",":"))+";\n").encode()
        write(files,"Assets/"+rel,data)
    for name in ("flags.js","flags.css","search.js","search.css","flag-names.js","favicon.png"):
        write(files,"Assets/"+name,read_asset(SITE/"Assets"/name))
    for p in sorted((ROOT/"Dist").rglob("*")):
        if not p.is_file():continue
        if p.suffix.lower() not in (".css",".map",".js",".mjs",".svg",".woff2",".txt"):raise ValueError(f"Unknown distribution asset: {p}")
        write(files,p.relative_to(ROOT).as_posix(),read_asset(p))
    from configurator import assets as configurator_assets
    for name,data in configurator_assets(ROOT).items():
        write(files,name,data)
    write(files,"favicon.ico",read_asset(SITE/"Assets"/"favicon.ico"))
    write(files,"LICENSE.txt",read_asset(ROOT/"LICENSE"))
    write(files,".nojekyll",b"")
    apply_languages(files,write)
    if not standalone:
        from versions import assemble
        files=assemble(ROOT,files)
        from seo import apply as apply_seo
        version=json.loads((ROOT/"package.json").read_text(encoding="utf-8"))["version"]
        files=apply_seo(files,cfg["custom_domain"],version)
    # Keep domain association in GitHub settings, not a local deployment side effect.
    validate(files)
    hashes={n:hashlib.sha256(b).hexdigest() for n,b in sorted(files.items())}
    write(files,MARKER,json.dumps(hashes,sort_keys=True,indent=2)+"\n")
    return files

def generate(check=False,standalone=False):
    files=build_files(standalone)
    target=OUTPUT.resolve()
    if target.parent!=SITE.resolve() or target.name!="Public":
        raise ValueError("Unexpected output directory")
    if check:
        actual={p.relative_to(target).as_posix():p.read_bytes() for p in target.rglob("*") if p.is_file()}
        if actual!=files:raise ValueError("Generated site differs; rebuild it.")
    else:
        if target.exists():
            if target.is_symlink():raise ValueError("Linked output refused")
            existing={p.relative_to(target).as_posix() for p in target.rglob("*") if p.is_file()}
            if existing and MARKER not in existing:raise ValueError("Refusing to overwrite an unrecognized folder")
            for name in sorted(existing-set(files)):
                obsolete=target/name
                if not obsolete.resolve().is_relative_to(target):raise ValueError("Unsafe obsolete output")
                obsolete.unlink()
        target.mkdir(parents=True,exist_ok=True)
        for name,data in files.items():
            dest=target/name
            if not dest.resolve().is_relative_to(target):raise ValueError("Unsafe output path")
            dest.parent.mkdir(parents=True,exist_ok=True)
            if not dest.is_file() or dest.read_bytes()!=data:
                pending=dest.with_name(dest.name+".building")
                pending.write_bytes(data);pending.replace(dest)
    print(f"{len(files)} public files, {sum(name.endswith('.html') for name in files)} pages; {'verified' if check else target}")

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("--check",action="store_true");parser.add_argument("--standalone",action="store_true");args=parser.parse_args();generate(args.check,args.standalone)
