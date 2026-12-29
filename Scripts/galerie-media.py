"""Media gallery and native manual carousel — all visuals local or original SVG."""
from pathlib import Path
from importlib import import_module
from gabarit_demo import apply_shell
from html import escape
import argparse
base=import_module('galerie-composants');ROOT=Path(__file__).resolve().parents[1]

def scene(kind):
 if kind=='night':
  shapes='<rect width="640" height="360" fill="#211333"/><circle cx="470" cy="90" r="37" fill="#e2cdfb"/><path d="M0 300 145 146 275 274 385 124 640 306V360H0Z" fill="#6948a3"/><path d="M0 315 230 215 420 300 640 225V360H0Z" fill="#3b2865"/><g fill="#f2e7ff"><circle cx="98" cy="69" r="3"/><circle cx="280" cy="50" r="4"/><circle cx="550" cy="130" r="3"/></g>'
 elif kind=='dawn':
  shapes='<rect width="640" height="360" fill="#d5b5e7"/><circle cx="315" cy="125" r="62" fill="#fff0c8"/><path d="M0 275 155 140 320 284 490 170 640 289V360H0Z" fill="#75559b"/><path d="M0 315 150 250 360 295 530 240 640 285V360H0Z" fill="#a27bd6"/>'
 else:
  shapes='<rect width="640" height="360" fill="#abcde0"/><circle cx="500" cy="85" r="42" fill="#faf2d1"/><path d="M0 242Q180 160 320 245T640 242V360H0Z" fill="#355f92"/><path d="M0 292Q180 220 320 292T640 292V360H0Z" fill="#557cb1"/><path d="M290 218h75l-17 28h-42Z" fill="#f4eef9"/><path d="M325 210v-75l45 75Z" fill="#7951b3"/>'
 return '<svg viewBox="0 0 640 360" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+shapes+'</svg>'

def figure(kind,title,ratio=''):
 return f'<figure class="es-figure"><div class="es-media {ratio}">{scene(kind)}</div><figcaption>{escape(title)}</figcaption></figure>'

def carousel(key,loop,autoplay=False):
  titles=['Crépuscule','Aube','Horizon marin'];slides=''.join(f'<div class="es-carousel__slide" data-es-carousel-slide role="group" aria-roledescription="diapositive" aria-label="{i+1} sur 3 — {title}">{figure(kind,title)}</div>' for i,(kind,title) in enumerate(zip(['night','dawn','sea'],titles)))
  dots=''.join(f'<button type="button" class="es-carousel__indicator" data-es-carousel-go="{i}" aria-label="Afficher {title}">{i+1}</button>' for i,title in enumerate(titles))
  auto=' data-es-carousel-autoplay="true" data-es-carousel-interval="4000"' if autoplay else ''
  toggle='<button type="button" class="es-button es-button--secondary" data-es-carousel-toggle data-es-carousel-play-label="Reprendre" data-es-carousel-pause-label="Pause" hidden>Pause</button>' if autoplay else ''
  return f'''<section class="es-carousel" id="{key}" data-es-carousel data-es-carousel-loop="{str(loop).lower()}"{auto} role="region" aria-label="Paysages de démonstration" aria-roledescription="carrousel"><div class="es-carousel__slides">{slides}</div><div class="es-carousel__controls" data-es-carousel-controls hidden>{toggle}<button type="button" class="es-button es-button--secondary" data-es-carousel-prev>Précédent</button><div class="es-carousel__indicators" role="group" aria-label="Choisir une diapositive">{dots}</div><button type="button" class="es-button" data-es-carousel-next>Suivant</button></div><p class="es-carousel__status" data-es-carousel-status role="status" hidden></p></section>'''
EXAMPLES=[
 ('media-figure','01','Figure et légende','L’image locale garde son ratio et un texte alternatif adapté ; la légende est un figcaption natif.','''<figure class="es-figure"><div class="es-media es-media--4x3"><img width="1254" height="1254" src="Assets/Ender-emblem.png" alt="Emblème Ender"></div><figcaption>Emblème Ender, conservé dans son intégralité.</figcaption></figure>''','Médias'),
 ('media-ratios','02','Ratios et ajustement','16:9, 4:3 et carré ; cover recadre et contain conserve l’image entière.','''<div class="es-gallery"><figure class="es-figure"><div class="es-media es-media--cover"><img src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""/></div><figcaption>16:9 / cover</figcaption></figure><figure class="es-figure"><div class="es-media es-media--4x3 es-media--contain"><img src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""/></div><figcaption>4:3 / contain</figcaption></figure><figure class="es-figure"><div class="es-media es-media--square"><img src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""/></div><figcaption>Carré</figcaption></figure></div>''','Médias'),
 ('media-gallery','03','Galerie adaptative','Colonnes automatiques, illustrations SVG originales et légendes.','<div class="es-gallery">'+figure('night','Crépuscule')+figure('dawn','Aube')+figure('sea','Horizon marin')+'</div>','Médias'),
 ('carousel-finite','04','Carrousel manuel','Parcours fini, précédent/suivant, indicateurs, flèches et Home/End. Aucun déplacement automatique. Sans JavaScript, toutes les diapositives sont accessibles.',carousel('carousel-one',False),'Carrousels'),
 ('carousel-loop','05','Carrousel en boucle','Revenir de la dernière à la première diapositive avec le même contrôle. Le focus reste sur les boutons.',carousel('carousel-two',True),'Carrousels'),
 ('carousel-auto','06','Carrousel automatique','Défilement facultatif toutes les quatre secondes, bouton Pause/Reprendre. Arrêt au survol, au focus de navigation, hors écran et en mouvement réduit. Le mode manuel reste possible.',carousel('carousel-three',True,True),'Carrousels')]
def generate():
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {escape(title)}</a>' for slug,num,title,*_ in EXAMPLES)+'</nav>'
 return apply_shell(base.page('Médias et carrousels','Médias responsives, galerie et navigation manuelle accessible, sans dépendance.',index+'\n'+'\n'.join(base.card(*x) for x in EXAMPLES)),'media.html')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();target=ROOT/'Demo/media.html';data=generate().encode('utf-8')
 if args.check:
  if target.read_bytes()!=data:raise RuntimeError('Media stale')
 else:target.write_bytes(data)
 print('Media:',len(EXAMPLES))
