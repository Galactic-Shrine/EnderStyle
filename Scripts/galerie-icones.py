"""Build the paired icon gallery from the original authoring catalogues."""
from pathlib import Path
from gabarit_demo import apply_shell
import html,json,argparse
ROOT=Path(__file__).resolve().parents[1]
outline=json.loads((ROOT/"Src/Icons/catalogue.json").read_text(encoding="utf-8-sig"))
solid=json.loads((ROOT/"Src/Icons/solid.json").read_text(encoding="utf-8-sig"))
def svg(paths,filled=False):
    style='fill="currentColor" fill-rule="evenodd"' if filled else 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
    return f'<svg class="es-icon" viewBox="0 0 24 24" {style} aria-hidden="true">'+''.join(f'<path d="{d}"/>' for d in paths)+'</svg>'
def render():
    cards=[]
    for name in sorted(outline):
        cards.append(f'''<article class="es-card es-p-3" data-icon-name="{name}"><h3>{name}</h3><div class="icon-pair"><div><span class="demo-icon">{svg(outline[name])}</span><code>{name}</code><small>Contour</small></div><div><span class="demo-icon">{svg(solid[name],True)}</span><code>{name}-solid</code><small>Plein</small></div></div></article>''')
    return '''<!doctype html>
<html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Icônes</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><style>
body.es-surface{margin:0}.demo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.75rem}.demo-grid article{min-width:0}.demo-grid h3{margin:0 0 .65rem;font-size:.95rem;text-transform:capitalize}.icon-pair{display:grid;grid-template-columns:1fr 1fr;gap:.45rem}.icon-pair>div{display:grid;place-items:center;gap:.5rem;min-height:6rem;text-align:center;border:1px solid var(--Es-Theme-Border);border-radius:.5rem;padding:.5rem;min-width:0}.demo-icon{font-size:2rem;color:var(--Es-Theme-Accent)}.demo-grid code{font-size:.72rem;overflow-wrap:anywhere;word-break:break-word}.icon-pair small{color:var(--Es-Theme-Muted)}.demo-grid article[hidden]{display:none!important}.catalog-search{max-width:28rem;margin:1rem 0}.catalog-toolbar{display:flex;flex-wrap:wrap;gap:1rem;align-items:center;margin-bottom:1.5rem}
</style></head>
<body class="es-surface"><main class="es-container es-p-4"><nav class="es-breadcrumb es-breadcrumb--slash" aria-label="Fil d’Ariane"><ol><li><a href="index.html">Accueil</a></li><li><a href="components.html">Composants</a></li><li aria-current="page">Icônes SVG</li></ol></nav><h1>Icônes EnderStyle</h1>
<p>Objectif : 2 100 fichiers SVG de motifs utiles, en paires contour et plein. Les évidements restent transparents sur tous les fonds. Aucun pictogramme du catalogue n'est compté deux fois comme alias.</p>
<div class="catalog-toolbar"><div data-es-theme-switcher role="group" aria-label="Apparence"><button class="es-button" data-es-theme-control="dark" type="button">Sombre</button> <button class="es-button es-button--secondary" type="button" data-es-theme-control="light">Clair</button> <button class="es-button es-button--secondary" type="button" data-es-theme-control="ender">Ender</button></div><span id="icon-count" role="status">'''+str(len(outline)*2)+''' SVG / 2 100 · '''+str(len(outline))+''' motifs</span></div>
<div class="catalog-search" hidden id="catalog-search"><label for="icon-query">Rechercher un motif</label><input class="es-input" type="search" id="icon-query" placeholder="info, search, folder…" autocomplete="off"></div><h2>Catalogue</h2><section class="demo-grid" aria-label="Catalogue des icônes">'''+"\n".join(cards)+'''</section><h2>Utilisation</h2><p>Le nom historique désigne la variante contour. Ajouter -solid pour la version pleine. SVG inline ou sprite EnderStyle.svg via use href sur serveur HTTP ; fichiers individuels. Icône décorative : aria-hidden=true ; bouton sans texte : aria-label.</p></main>
<script>const search=document.querySelector('#icon-query');document.querySelector('#catalog-search').hidden=false;search.addEventListener('input',()=>{let n=0;document.querySelectorAll('[data-icon-name]').forEach(card=>{card.hidden=!card.dataset.iconName.includes(search.value.trim().toLowerCase());if(!card.hidden)n++;});document.querySelector('#icon-count').textContent=(n*2)+' SVG affichés · '+n+' motifs';});</script></body></html>
'''
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");args=parser.parse_args()
    target=ROOT/"Demo/icons.html";data=apply_shell(render(),target.name).encode()
    if args.check:
        if data!=target.read_bytes():raise SystemExit("Gallery out of sync")
    else:target.write_bytes(data)
    print(f"{len(outline)} concept pairs, {2*len(outline)} SVG icons.")
