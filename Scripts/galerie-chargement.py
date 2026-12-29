"""Loading indicators and skeleton placeholders: no runtime JS required."""
from pathlib import Path
from importlib import import_module
from gabarit_demo import apply_shell
from html import escape
import argparse
base=import_module('galerie-composants')
ROOT=Path(__file__).resolve().parents[1]
EXAMPLES=[
 ('spinner','01','Indicateur circulaire','Trois tailles, couleur courante ou accent. Le texte visible annonce le chargement, le cercle reste décoratif.','''<div class="es-flex es-flex-wrap es-gap-3">
 <span class="es-loading" role="status"><span class="es-spinner es-spinner--sm" aria-hidden="true"></span>Chargement</span>
 <span class="es-loading" role="status"><span class="es-spinner es-spinner--accent" aria-hidden="true"></span>Synchronisation</span>
 <span class="es-loading" role="status"><span class="es-spinner es-spinner--lg" aria-hidden="true"></span>Préparation</span>
</div>''','Indicateurs'),
 ('dots','02','Indicateur à trois points','Une animation discrète avec un texte d’état ; elle s’arrête lorsque le système préfère moins de mouvement.','''<span class="es-loading" role="status"><span class="es-loading-dots" aria-hidden="true"><span></span><span></span><span></span></span>Traitement en cours</span>''','Indicateurs'),
 ('button-loading','03','Bouton en cours de chargement','Le bouton natif désactivé empêche une deuxième soumission ; l’état reste explicite par le texte.','''<button type="button" class="es-button" disabled aria-busy="true"><span class="es-spinner es-spinner--sm" aria-hidden="true"></span> Enregistrement…</button>''','Indicateurs'),
 ('static-skeleton','04','Squelette statique','Réservez la place du contenu en attente. Les formes sont décoratives et le statut est distinct.','''<p role="status">Chargement du résumé…</p><div class="es-skeleton-group" aria-hidden="true"><span class="es-skeleton es-skeleton--line-short"></span><span class="es-skeleton"></span><span class="es-skeleton es-skeleton--line-medium"></span></div>''','Squelettes'),
 ('profile-skeleton','05','Squelette de profil','Combinaison d’un cercle et de lignes. La variante animée est facultative.','''<div class="es-card es-p-3"><p role="status">Chargement du profil…</p><div class="es-list__row" aria-hidden="true"><span class="es-skeleton es-skeleton--circle es-skeleton--animate"></span><div class="es-list__body es-skeleton-group"><span class="es-skeleton es-skeleton--line-short es-skeleton--animate"></span><span class="es-skeleton es-skeleton--animate"></span></div></div></div>''','Squelettes'),
 ('card-skeleton','06','Squelette de carte','Bloc média et lignes pour préserver la disposition. L’animation est neutralisée en mode mouvement réduit.','''<div class="es-card es-p-3"><p role="status">Chargement de la fiche…</p><div class="es-skeleton-group" aria-hidden="true"><span class="es-skeleton es-skeleton--block es-skeleton--animate"></span><span class="es-skeleton es-skeleton--line-medium es-skeleton--animate"></span><span class="es-skeleton es-skeleton--animate"></span><span class="es-skeleton es-skeleton--line-short es-skeleton--animate"></span></div></div>''','Squelettes')]
def generate():
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {escape(title)}</a>' for slug,num,title,*_ in EXAMPLES)+'</nav>'
 return apply_shell(base.page('Chargement et squelettes','Indicateurs d’attente accessibles sans JavaScript, animations optionnelles et placeholders de contenu.',index+'\n'+'\n'.join(base.card(*x) for x in EXAMPLES)),'loading.html')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();target=ROOT/'Demo/loading.html';data=generate().encode('utf-8')
 if args.check:
  if target.read_bytes()!=data:raise RuntimeError('Loading stale')
 else:target.write_bytes(data)
 print('Loading:',len(EXAMPLES))
