"""Brand catalogue, independent of the original 2,100-pictogram target."""
from pathlib import Path
from html import escape
from gabarit_demo import apply_shell
import json
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=json.loads((ROOT/'Src/Icons/Brands/catalogue.json').read_text(encoding='utf-8'))
ENDER=json.loads((ROOT/'Src/Icons/Brands/Ender.json').read_text(encoding='utf-8-sig'))

def generate():
    groups={'A–H':[],'I–P':[],'Q–Z':[]}
    def group(title):return 'A–H' if title[0].upper()<='H' else 'I–P' if title[0].upper()<='P' else 'Q–Z'
    ender='<article class="es-card es-p-3" data-brand-name="Ender"><h3>Ender</h3><div class="brand-pairs">'+''.join('<div><span class="brand-flat"><svg viewBox="0 0 24 24" '+attrs+' aria-hidden="true">'+''.join('<path d="'+d+'"/>' for d in ENDER[key])+'</svg></span><a download href="../Dist/Images/Brands/ender'+suffix+'.svg">'+label+'</a></div>' for key,suffix,label,attrs in [('outline','','Contour','fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"'),('solid','-solid','Plein','fill="currentColor" fill-rule="evenodd"')])+'</div><p>Pictogramme original Galactic-Shrine · deux variantes.</p></article>'
    groups['A–H'].append(('Ender',ender))
    for record in MANIFEST['assets']:
        name=record['title'];slug=record['slug'];card=f'<article class="es-card es-p-3" data-brand-name="{escape(name)}"><h3>{escape(name)}</h3><div class="brand-preview"><img src="../Dist/Images/Brands/{slug}.svg" alt="Logo {escape(name)}" loading="lazy"></div><p>{escape(record["creator"])} · <a href="{escape(record["licenseUrl"])}">{escape(record["license"])}</a></p><div class="es-flex es-flex-wrap es-gap-2"><a class="es-button es-button--secondary" download href="../Dist/Images/Brands/{slug}.svg">SVG</a><a href="{escape(record["source"])}">Source</a></div></article>'
        groups[group(name)].append((name,card))
    sections=''.join('<section data-brand-category="'+name+'" class="doc-section"><h2>'+name+'</h2><div class="brand-grid">'+''.join(card for _,card in sorted(cards,key=lambda x:x[0].casefold()))+'</div></section>' for name,cards in groups.items())
    pending=''.join(f'<li><a href="{escape(p["source"])}">{escape(p["title"])}</a> — {escape(p["reason"])}</li>' for p in MANIFEST['pending'])
    source='''<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Marques et technologies</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><link rel="stylesheet" href="Assets/catalogue.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><style>.brand-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:1rem}.brand-preview{display:grid;place-items:center;background:#fafafa;border-radius:.5rem;min-height:8rem;padding:1rem}.brand-preview img{max-width:100%;width:5.5rem;height:5.5rem;object-fit:contain}.brand-pairs{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}.brand-pairs>div{display:grid;place-items:center;gap:.5rem;border:1px solid var(--Es-Theme-Border);border-radius:.5rem;padding:.75rem}.brand-flat svg{width:3.75rem;height:3.75rem}.brand-grid p{overflow-wrap:anywhere}</style></head><body class="es-surface es-doc"><main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / MARQUES</p><h1>Marques et technologies</h1><p>Logos de marques et technologies, distincts des pictogrammes originaux. Les logos tiers sont fournis sans modification selon leurs licences propres ; aucune affiliation n’est sous-entendue.</p><p><a href="../Dist/Images/Brands/NOTICE.txt" download>Attributions et licences</a> · <a href="icons.html">Icônes originales</a></p></div></header>'''+sections+'<section><h2>Marques à examiner</h2><p>Ces noms sont prévus mais leurs fichiers ne sont pas inclus tant que la redistribution n’est pas établie.</p><ul>'+pending+'</ul></section></main></body></html>\n'
    return apply_shell(source,'brands.html')
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();dst=ROOT/'Demo/brands.html';data=generate().encode('utf-8')
 if args.check:
  if dst.read_bytes()!=data:raise RuntimeError('Brands stale')
 else:dst.write_bytes(data)
 print(len(MANIFEST['assets']),'external brand assets + 2 Ender SVG')
