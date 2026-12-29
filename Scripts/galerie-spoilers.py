"""Documentation of both native spoiler styles with exact reusable snippets."""
from pathlib import Path
from html import escape
from gabarit_demo import apply_shell
ROOT=Path(__file__).resolve().parents[1]
VARIANTS=[('hover','Survol ou focus clavier','Le texte est flouté tant que la zone n’est ni survolée ni focalisée. Le flou se règle par la variable CSS --es-spoiler-blur.','''<span class="es-spoiler es-spoiler--hover" tabindex="0">
  <span class="es-spoiler__content">Le trésor se trouve derrière la porte bleue.</span>
</span>'''),('click','Révélation par clic','Le contenu reste masqué au survol. Activez le bouton natif avec la souris, le clavier ou le tactile ; une seconde activation masque le contenu. Lorsque JavaScript est désactivé, le contrôle details conserve son comportement natif.','''<details class="es-spoiler es-spoiler--click" data-es-spoiler>
  <summary class="es-button es-button--secondary">
    <span class="es-spoiler__show">Afficher le spoiler</span>
    <span class="es-spoiler__hide">Masquer le spoiler</span>
  </summary>
  <div class="es-spoiler__content" data-es-spoiler-content>
    Le personnage connaît déjà le secret.
    <p><a href="#spoiler-click">Information complémentaire</a></p>
  </div>
</details>''')]
def generate():
 cards=[]
 for key,title,desc,markup in VARIANTS:
  cards.append(f'<article class="doc-card" id="spoiler-{key}"><header class="doc-meta"><div><h2>{escape(title)}</h2><p>{escape(desc)}</p></div></header><div class="doc-preview" data-doc-preview>{markup}</div><details class="doc-code"><summary>Afficher le code HTML</summary><pre class="es-code-block"><code id="source-spoiler-{key}" data-es-language="html">{escape(markup)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="source-spoiler-{key}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></details></article>')
 source='''<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Spoilers</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><link rel="stylesheet" href="Assets/catalogue.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><script defer src="Assets/catalogue.js"></script></head><body class="es-surface es-doc"><main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / COMPOSANTS</p><h1>Spoilers</h1><p>Masquer visuellement une information avec deux comportements indépendants. Ce n’est pas un mécanisme de sécurité : le texte peut être présent dans le HTML.</p></div></header>'''+''.join(cards)+'''<h2>Compatibilité</h2><p>Les classes historiques <code>.spolier</code> et <code>.active</code> sont conservées. Pour un nouveau développement, privilégier <code>.es-spoiler</code> et une variante explicite.</p></main></body></html>\n'''
 return apply_shell(source,'spoilers.html')
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();dst=ROOT/'Demo/spoilers.html';data=generate().encode('utf-8')
 if args.check:
  if dst.read_bytes()!=data:raise RuntimeError('Spoilers stale')
 else:dst.write_bytes(data)
 print(len(VARIANTS),'spoiler variants')
