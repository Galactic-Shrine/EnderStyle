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

def banner_scene(kind):
 return scene(kind).replace('viewBox="0 0 640 360"','viewBox="0 43 640 274" width="840" height="360"').replace(' aria-hidden="true"','',1)
def figure(kind,title,ratio='',banner=False):
 media=f'<img width="840" height="360" src="Assets/Carousel/{kind}-banner.svg" alt="{escape(title,quote=True)}">' if banner else scene(kind)
 ratio='es-media--banner es-media--contain' if banner else ratio
 return f'<figure class="es-figure"><div class="es-media {ratio}">{media}</div><figcaption>{escape(title)}</figcaption></figure>'

def carousel_indicator(i,title):
 kind=['night','dawn','sea'][i]
 return f'<button type="button" class="es-carousel__indicator" data-es-carousel-go="{i}" aria-label="Afficher {title}"><span class="es-carousel__indicator-number" aria-hidden="true">{i+1}</span><span class="es-carousel__indicator-thumbnail" aria-hidden="true">{scene(kind)}</span></button>'

def carousel(key,loop,autoplay=False,banner=False):
  titles=['Crépuscule','Aube','Horizon marin'];slides=''.join(f'<div class="es-carousel__slide" data-es-carousel-slide role="group" aria-roledescription="diapositive" aria-label="{i+1} sur 3 — {title}">{figure(kind,title,banner=banner)}</div>' for i,(kind,title) in enumerate(zip(['night','dawn','sea'],titles)))
  slides=slides.replace('<figcaption>','<figcaption class="es-carousel__overlay-caption">')
  dots=''.join(carousel_indicator(i,title) for i,title in enumerate(titles))
  auto=' data-es-carousel-autoplay="true" data-es-carousel-interval="4000"' if autoplay else ''
  toggle='<button type="button" class="es-button es-button--secondary" data-es-carousel-toggle data-es-carousel-play-label="Reprendre" data-es-carousel-pause-label="Pause" hidden>Pause</button>' if autoplay else ''
  return f'''<section class="es-carousel" id="{key}" data-es-carousel data-es-carousel-loop="{str(loop).lower()}"{auto} role="region" aria-label="Paysages de démonstration" aria-roledescription="carrousel"><div class="es-carousel__viewport"><div class="es-carousel__slides">{slides}</div><div class="es-carousel__controls" data-es-carousel-controls hidden>{toggle}<button type="button" class="es-button es-button--secondary es-carousel__classic-arrow" data-es-carousel-prev aria-label="Précédent"><span class="es-carousel__action-label">Précédent</span><span class="es-carousel__action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></span></button><div class="es-carousel__indicators" role="group" aria-label="Choisir une diapositive">{dots}</div><button type="button" class="es-button es-carousel__classic-arrow" data-es-carousel-next aria-label="Suivant"><span class="es-carousel__action-label">Suivant</span><span class="es-carousel__action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span></button></div><p class="es-carousel__status" data-es-carousel-status role="status" hidden></p></div></section>'''

def overlay_carousel(key, placement, indicator_type=None, anchor=None, rich=False, configurable=False, banner=False):
 titles=['Crépuscule','Aube','Horizon marin']
 descriptions=['La lune sur les montagnes.','Le soleil se lève sur les sommets.','Un voilier sur l’horizon marin.']
 def overlay_figure(kind,title,i):
  if rich:
   return f'<figure class="es-figure"><div class="es-media">{scene(kind)}</div><figcaption class="es-carousel__overlay-caption"><strong>{escape(title)}</strong><span> {escape(descriptions[i])}</span></figcaption></figure>'
  return figure(kind,title,banner=banner).replace("<figcaption>",'<figcaption class="es-carousel__overlay-caption">')
 def slide(i,kind,title):
  attrs=f' data-es-carousel-title="{escape(title,quote=True)}" data-es-carousel-description="{escape(descriptions[i],quote=True)}"' if rich else ''
  return f'<div class="es-carousel__slide" data-es-carousel-slide{attrs} role="group" aria-roledescription="diapositive" aria-label="{i+1} sur 3 — {title}">{overlay_figure(kind,title,i)}</div>'
 slides=''.join(slide(i,kind,title) for i,(kind,title) in enumerate(zip(['night','dawn','sea'],titles)))
 def arrow(direction,label,path):
  return f'<button type="button" class="es-carousel__overlay-arrow" data-es-carousel-{direction} aria-label="{label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg></button>'
 prev=arrow('prev','Précédent','M15 5l-7 7 7 7')
 next=arrow('next','Suivant','M9 5l7 7-7 7')
 indicators=''
 if placement=='bottom' or indicator_type:
  dots=''.join(carousel_indicator(i,title) for i,title in enumerate(titles))
  indicators=f'<div class="es-carousel__indicators" role="group" aria-label="Choisir une diapositive">{dots}</div>'
 settings=''
 attrs=''
 translucent=''
 if anchor:
  attrs=f' data-es-carousel-placement="{anchor}" data-es-carousel-indicator-type="{indicator_type or "number"}"'
  translucent=' es-carousel--translucent'
 if configurable:
  attrs+=' data-es-carousel-arrow-placement="group" data-es-carousel-arrows="show" data-es-carousel-indicators="show" data-es-carousel-caption-style="panel"'
  names=[('inside-top','Intérieur — haut'),('inside-bottom','Intérieur — bas'),('inside-start','Intérieur — début (gauche en LTR)'),('inside-end','Intérieur — fin (droite en LTR)'),('outside-top','Extérieur — haut'),('outside-bottom','Extérieur — bas'),('outside-start','Extérieur — début (gauche en LTR)'),('outside-end','Extérieur — fin (droite en LTR)')]
  options=''.join(f'<option value="{value}"{" selected" if value==anchor else ""}>{label}</option>' for value,label in names)
  types=''.join(f'<option value="{kind}"{" selected" if kind==(indicator_type or "number") else ""}>{label}</option>' for kind,label in [('number','Numéros'),('thumbnail','Miniatures'),('dot','Points')])
  def choice(label,attr,values):
   opts=''.join(f'<option value="{value}">{name}</option>' for value,name in values)
   return f'<label>{label} <select class="es-input" data-es-carousel-config="{attr}">{opts}</select></label>'
  def opacity(label,style):
   return f'<label>{label} <input type="range" min="0" max="100" step="5" value="80" data-es-carousel-style="{style}"></label>'
  def color(label,style,value):
   return f'<label>{label} <input type="color" value="{value}" data-es-carousel-style="{style}"></label>'
  arrow_positions=choice('Position des flèches','arrow-placement',[('group','Avec les indicateurs'),('top','Haut — extrémités'),('bottom','Bas — extrémités'),('sides','Côtés — centre'),('top-center','Haut — centre'),('bottom-center','Bas — centre'),('start-center','Début — paire centrée'),('end-center','Fin — paire centrée')])
  arrows=choice('Flèches','arrows',[('show','Afficher'),('hide','Masquer'),('hover','Survol ou focus')])
  indicator_visibility=choice('Indicateurs visibles','indicators',[('show','Afficher'),('hide','Masquer')])
  caption=choice('Légende','caption-style',[('panel','Fond coloré'),('plain','Sans fond'),('shadow','Ombre du texte'),('stroke','Contour du texte')])
  settings=f'<fieldset class="es-carousel__settings" data-es-carousel-settings hidden><legend>Configuration du carrousel</legend><label>Type d’indicateur <select class="es-input" data-es-carousel-indicator-select>{types}</select></label><label>Ancrage des indicateurs <select class="es-input" data-es-carousel-placement-select>{options}</select></label>{indicator_visibility}{opacity("Opacité des indicateurs","indicator-opacity")}{arrow_positions}{arrows}{opacity("Opacité des flèches","arrow-opacity")}{caption}{color("Fond de légende","caption-background","#201b2b")}{color("Texte","caption-text","#ffffff")}{color("Contour d’encadré","caption-border","#201b2b")}{color("Contour du texte","caption-outline","#111111")}</fieldset>'
 status='<div class="es-carousel__status es-carousel__status--rich" data-es-carousel-status role="status" hidden><strong data-es-carousel-status-title></strong><span data-es-carousel-status-description></span></div>' if rich else '<p class="es-carousel__status" data-es-carousel-status role="status" hidden></p>'
 rich_class=' es-carousel--rich-caption' if rich else ''
 return f'''<section class="es-carousel es-carousel--overlay-{placement}{translucent}{rich_class}" id="{key}" data-es-carousel data-es-carousel-loop="true"{attrs} role="region" aria-label="Paysages de démonstration" aria-roledescription="carrousel"><div class="es-carousel__viewport"><div class="es-carousel__slides">{slides}</div><div class="es-carousel__controls" data-es-carousel-controls hidden>{prev}{indicators}{next}</div>{status}</div>{settings}</section>'''

EXAMPLES=[
 ('media-figure','01','Figure et légende','L’image locale garde son ratio et un texte alternatif adapté ; la légende est un figcaption natif.','''<figure class="es-figure"><div class="es-media es-media--4x3"><img width="1254" height="1254" src="Assets/Ender-emblem.png" alt="Emblème Ender"></div><figcaption>Emblème Ender, conservé dans son intégralité.</figcaption></figure>''','Médias'),
 ('media-ratios','02','Ratios et ajustement','16:9, 4:3 et carré ; cover recadre et contain conserve l’image entière.','''<div class="es-gallery"><figure class="es-figure"><div class="es-media es-media--cover"><img src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""/></div><figcaption>16:9 / cover</figcaption></figure><figure class="es-figure"><div class="es-media es-media--4x3 es-media--contain"><img src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""/></div><figcaption>4:3 / contain</figcaption></figure><figure class="es-figure"><div class="es-media es-media--square"><img src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""/></div><figcaption>Carré</figcaption></figure></div>''','Médias'),
 ('media-gallery','03','Galerie adaptative','Colonnes automatiques, illustrations SVG originales et légendes.','<div class="es-gallery">'+figure('night','Crépuscule')+figure('dawn','Aube')+figure('sea','Horizon marin')+'</div>','Médias'),
 ('carousel-finite','04','Carrousel manuel','Parcours fini, précédent/suivant, indicateurs, flèches et Home/End. Aucun déplacement automatique. Sans JavaScript, toutes les diapositives sont accessibles.',carousel('carousel-one',False),'Carrousels'),
 ('carousel-loop','05','Carrousel en boucle','Revenir de la dernière à la première diapositive avec le même contrôle. Le format bannière 21:9 utilise une vraie image SVG locale ; le focus reste sur les boutons.',carousel('carousel-two',True,banner=True),'Carrousels'),
 ('carousel-auto','06','Carrousel automatique','Défilement facultatif toutes les quatre secondes, bouton Pause/Reprendre. Arrêt au survol, au focus de navigation, hors écran et en mouvement réduit. Le mode manuel reste possible.',carousel('carousel-three',True,True),'Carrousels'),
 ('carousel-overlay-sides','07','Flèches intégrées aux côtés','Les flèches sont superposées aux côtés d’une image bannière 21:9, sans défilement automatique. Le sens suit la direction du document.',overlay_carousel('carousel-sides','sides',banner=True),'Carrousels'),
 ('carousel-overlay-bottom','08','Commandes intégrées en bas','Les flèches et les indicateurs sont regroupés au bas de l’image, à l’intérieur du cadre. La légende active est intégrée juste au-dessus des commandes.',overlay_carousel('carousel-bottom','bottom'),'Carrousels'),
 ('carousel-thumbnails','09','Miniatures cliquables','Sélectionnez une image par miniature. Cette démonstration fixe utilise l’ancrage extérieur en bas ; les huit ancrages sont disponibles dans le configurateur. L’attribut data-es-carousel-placement est modifiable en JavaScript sans recréer le carrousel ; le fond des commandes superposées peut être rendu translucide.',overlay_carousel('carousel-thumbs','sides','thumbnail','outside-bottom'),'Carrousels'),
 ('carousel-graphic-dots','10','Points de pagination graphiques','Les points sans numéros utilisent le même groupe de commandes et les mêmes huit ancrages. Les positions début et fin suivent la direction RTL. Ajoutez data-es-carousel-placement à un carrousel numéroté avec la même structure de viewport pour bénéficier du placement commun ; es-carousel--translucent et --es-carousel-control-opacity règlent le fond sans atténuer les icônes. L’attribut data-es-carousel-indicator-type accepte number, thumbnail ou dot et se modifie en JavaScript sans recréer les boutons.',overlay_carousel('carousel-dots','sides','dot','inside-bottom'),'Carrousels'),
 ('carousel-editorial','11','Titre et description par diapositive','La légende structurée annonce le titre et la description de l’image active. Elle s’intègre à l’image avec les commandes internes et revient hors de l’image lorsque l’ancrage est extérieur. Le même module conserve la sélection lors des changements de placement.',overlay_carousel('carousel-story','sides','dot','inside-bottom',True),'Carrousels'),
 ('carousel-configurator','12','Carrousel personnalisable','Un seul carrousel réglable : type, visibilité, ancrage et opacité des indicateurs ; placement et visibilité des flèches indépendants ; légende avec fond, sans fond, ombre ou contour de texte et couleurs réglables. Modifier les attributs data-es-carousel-placement, data-es-carousel-indicator-type, data-es-carousel-arrow-placement, data-es-carousel-arrows, data-es-carousel-indicators et data-es-carousel-caption-style en JavaScript conserve les mêmes boutons et la diapositive active. Si deux groupes demandent le même bord intérieur, ils sont regroupés pour éviter le chevauchement.',overlay_carousel('carousel-config','sides','dot','inside-bottom',True,True),'Carrousels')]
def generate():
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {escape(title)}</a>' for slug,num,title,*_ in EXAMPLES)+'</nav>'
 return apply_shell(base.page('Médias et carrousels','Médias responsives, galerie et navigation manuelle accessible, sans dépendance.',index+'\n'+'\n'.join(base.card(*x) for x in EXAMPLES)),'media.html')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();target=ROOT/'Demo/media.html';data=generate().encode('utf-8')
 assets=ROOT/'Demo/Assets/Carousel'
 if not args.check:assets.mkdir(parents=True,exist_ok=True)
 for kind in ['night','dawn','sea']:
  banner=assets/f'{kind}-banner.svg';content=(banner_scene(kind)+'\n').encode('utf-8')
  if args.check:
   if banner.read_bytes()!=content:raise RuntimeError('Banner stale')
  else:banner.write_bytes(content)
 if args.check:
  if target.read_bytes()!=data:raise RuntimeError('Media stale')
 else:target.write_bytes(data)
 print('Media:',len(EXAMPLES))
