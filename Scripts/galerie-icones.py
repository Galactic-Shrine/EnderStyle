"""Build the categorized icon gallery from original authoring catalogues."""
from pathlib import Path
from gabarit_demo import apply_shell
import html,json,argparse
ROOT=Path(__file__).resolve().parents[1]
outline=json.loads((ROOT/"Src/Icons/catalogue.json").read_text(encoding="utf-8-sig"))
solid=json.loads((ROOT/"Src/Icons/solid.json").read_text(encoding="utf-8-sig"))
categories=json.loads((ROOT/"Src/Icons/categories.json").read_text(encoding="utf-8-sig"))
names=[n for category in categories for n in category["icons"]]
KEYWORDS={"sliders-horizontal":"curseurs horizontaux réglages paramètres ajustements"}
if len(names)!=len(set(names)) or set(names)!=set(outline) or set(outline)!=set(solid):raise ValueError("Each motif must be categorized exactly once and paired")
def svg(paths,filled=False):
    style='fill="currentColor" fill-rule="evenodd"' if filled else 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
    return f'<svg class="es-icon" viewBox="0 0 24 24" {style} aria-hidden="true">'+''.join(f'<path d="{d}"/>' for d in paths)+'</svg>'
def variants(name):
    return [("Contour",name,outline[name],False),("Plein",name+"-solid",solid[name],True)]
def brand_group():
    root=ROOT/'Dist/Images/Brands'
    data=json.loads((ROOT/'Src/Icons/Brands/Flat/manifest.json').read_text(encoding='utf-8'))
    cards=[]
    def cell(path,label):
        svg=path.read_text(encoding='utf-8-sig').strip().replace('<svg ','<svg class="es-icon" aria-hidden="true" ',1)
        link='../Dist/Images/Brands/'+path.relative_to(root).as_posix()
        return f'<div><span class="demo-icon">{svg}</span><code>{html.escape(path.stem)}</code><small>{html.escape(label)}</small><a href="{link}" download>SVG</a></div>'
    entries=[('Ender','ender',[(root/'ender.svg','Contour'),(root/'ender-solid.svg','Plein')])]+[(b['title'],b['slug'],[(root/'Flat'/b['file'],'Flat')]) for b in data]
    for title,slug,paths in sorted(entries,key=lambda x:x[0].casefold()):
        cards.append(f'<article class="es-card es-p-3" data-brand-flat-name="{html.escape(slug+" "+title)}" data-brand-flat-variants="{len(paths)}"><h3>{html.escape(title)}</h3><div class="icon-pair">'+''.join(cell(path,label) for path,label in paths)+'</div></article>')
    count=sum(len(paths) for _,_,paths in entries)
    return count, f'<section class="doc-section" id="icons-brands" data-brand-flat-category="brands" data-icon-label="Marques"><h2>Marques <span class="es-badge es-badge--info">{count} SVG</span></h2><p>Versions flat distinctes, monochromes avec currentColor. <a href="brands.html">Logos originaux</a> · <a href="../Dist/Images/Brands/Flat/NOTICE.txt" download>Attributions des adaptations</a>. Elles ne comptent pas parmi les pictogrammes originaux.</p><div class="demo-grid">'+''.join(cards)+'</div></section>'
def render():
    groups=[]
    for category in categories:
        cid=category["id"];label=category["label"];cards=[]
        for name in sorted(category["icons"]):
            versions=variants(name)
            cells=''.join(f'<div><span class="demo-icon">{svg(paths,filled)}</span><code>{filename}</code><small>{style}</small></div>' for style,filename,paths,filled in versions)
            keywords=' data-icon-keywords="'+html.escape(KEYWORDS[name])+'"' if name in KEYWORDS else ''
            cards.append(f'<article class="es-card es-p-3" data-icon-name="{name}"{keywords} data-icon-variants="{len(versions)}"><h3>{name}</h3><div class="icon-pair">{cells}</div></article>')
        count=sum(len(variants(n)) for n in category["icons"])
        groups.append(f'<section class="doc-section" id="icons-{cid}" data-icon-category="{cid}" data-icon-label="{html.escape(label)}"><h2>{html.escape(label)} <span class="es-badge es-badge--info">{count} SVG</span></h2><div class="demo-grid">{"".join(cards)}</div></section>')
    total=sum(len(variants(n)) for n in outline)
    brand_total,brand_section=brand_group()
    groups.append(brand_section)
    scripts="".join(f'<script defer src="Assets/{p.stem}.js"></script>' for p in sorted((ROOT/"Src/Js/Documentation").glob("EnderIconSearch.*.json")))+'<script defer src="Assets/EnderIconSearch.js"></script>'
    return '''<!doctype html>
<html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Icônes</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><link rel="stylesheet" href="Assets/catalogue.css"><style>
.demo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.75rem}.demo-grid article{min-width:0}.demo-grid h3{margin:0 0 .65rem;font-size:.95rem;text-transform:capitalize}.icon-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,6.5rem),1fr));gap:.45rem}.icon-pair>div{display:grid;place-items:center;gap:.5rem;min-height:6rem;text-align:center;border:1px solid var(--Es-Theme-Border);border-radius:.5rem;padding:.5rem;min-width:0}#icon-size-field[hidden]{display:none}.demo-icon{font-size:var(--es-icon-preview-size,24px);color:var(--Es-Theme-Accent)}.demo-grid code{font-size:.72rem;overflow-wrap:anywhere;word-break:break-word}.icon-pair small{color:var(--Es-Theme-Muted)}.demo-grid article[hidden],[data-icon-category][hidden],[data-brand-flat-category][hidden]{display:none!important}.catalog-search{max-width:28rem;margin:1rem 0}.catalog-toolbar{display:flex;flex-wrap:wrap;gap:1rem;align-items:center;margin-bottom:1.5rem}
</style>'''+scripts+'''</head>
<body class="es-surface"><main class="doc-shell"><nav class="es-breadcrumb es-breadcrumb--slash" aria-label="Fil d’Ariane"><ol><li><a href="installation.html">Docs</a></li><li aria-current="page">Icônes SVG</li></ol></nav><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / BIBLIOTHÈQUE D’ICÔNES</p><h1>Icônes EnderStyle</h1>
<p>Les fichiers SVG originaux sont classés par catégorie, avec deux variantes par motif. Les évidements restent réellement transparents sur tous les fonds. Les alias et le sprite ne comptent pas.</p></div>
<div data-es-theme-switcher role="group" aria-label="Apparence" class="doc-theme"><button class="es-button es-button--secondary" data-es-theme-control="dark" type="button">Sombre</button> <button class="es-button es-button--secondary" type="button" data-es-theme-control="light">Clair</button> <button class="es-button es-button--secondary" type="button" data-es-theme-control="ender">Ender</button> <button class="es-button es-button--secondary" type="button" data-es-theme-control="auto">Système</button></div></header>
<div class="catalog-toolbar"><span id="icon-count" role="status">'''+str(total)+''' SVG · '''+str(len(outline))+''' motifs</span><span id="brand-icon-count" role="status">'''+str(brand_total)+''' SVG de marques flat · collection distincte</span><div class="es-field" id="icon-size-field" hidden><label class="es-label" for="icon-size">Dimension des icônes</label><select class="es-select" id="icon-size"><option value="16">16 px</option><option value="20">20 px</option><option value="24" selected>24 px</option><option value="32">32 px</option><option value="40">40 px</option></select></div></div>
<div class="catalog-search" hidden id="catalog-search"><label for="icon-query">Rechercher un motif ou une catégorie</label><input class="es-input" type="search" id="icon-query" placeholder="info, search, fichiers…" autocomplete="off"></div>
'''+''.join(groups)+'''
<h2>Utilisation</h2><p>Le nom historique désigne la variante contour. Ajouter -solid pour la version pleine. SVG inline ou sprite EnderStyle.svg via use href sur serveur HTTP ; fichiers individuels. Icône décorative : aria-hidden=true ; bouton sans texte : aria-label.</p></main>
</body></html>
'''
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");args=parser.parse_args()
    target=ROOT/"Demo/icons.html";data=apply_shell(render(),target.name).encode()
    if args.check:
        if data!=target.read_bytes():raise SystemExit("Gallery out of sync")
    else:target.write_bytes(data)
    print(f"{len(categories)} categories, {len(outline)} concepts, {sum(len(variants(n)) for n in outline)} SVG icons.")
