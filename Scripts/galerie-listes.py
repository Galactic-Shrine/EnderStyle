"""List and avatar documentation; exact HTML preview and copy."""
from pathlib import Path
from importlib import import_module
from gabarit_demo import apply_shell
from html import escape
import argparse
base=import_module('galerie-composants')
ROOT=Path(__file__).resolve().parents[1]
EXAMPLES=[
 ('simple-list','01','Liste simple','Une liste HTML native, séparateurs et arrondis personnalisables.','''<ul class="es-list" role="list" aria-label="Modules">
  <li class="es-list__item">Présentation</li><li class="es-list__item">Configuration</li><li class="es-list__item">Documentation</li>
</ul>''','Listes'),
 ('action-list','02','Liste d’actions','Les vrais liens et boutons conservent leurs comportements natifs, avec état courant et désactivé.','''<ul class="es-list" role="list" aria-label="Actions disponibles">
  <li class="es-list__item"><a href="#action-list" class="es-list__action" aria-current="page">Tableau de bord <span class="es-badge">3</span></a></li>
  <li class="es-list__item"><a href="#simple-list" class="es-list__action">Configuration</a></li>
  <li class="es-list__item"><button type="button" class="es-list__action" disabled>Option indisponible</button></li>
</ul>''','Listes'),
 ('compact-list','03','Liste compacte et sans cadre','Modificateurs indépendants : compact pour réduire les espacements, flush pour retirer le cadre.','''<div class="es-card es-p-3"><ul class="es-list es-list--compact es-list--flush" role="list" aria-label="Options"><li class="es-list__item">Général</li><li class="es-list__item">Réseau</li><li class="es-list__item">Avancé</li></ul></div>''','Listes'),
 ('avatar-sizes','04','Avatars : tailles et formes','Initiales avec nom accessible, image réelle avec alt, rond, carré et arrondi. Les dimensions sont configurables.','''<div class="es-flex es-flex-wrap es-gap-3 es-items-center">
 <span class="es-avatar es-avatar--sm" role="img" aria-label="Mila R.">MR</span>
 <span class="es-avatar" role="img" aria-label="Nora K.">NK</span>
 <span class="es-avatar es-avatar--lg es-avatar--rounded"><img src="Assets/Ender-emblem.png" alt="Ender" width="1254" height="1254"></span>
 <span class="es-avatar es-avatar--xl es-avatar--square" role="img" aria-label="Alex S.">AS</span>
</div>''','Avatars'),
 ('avatar-octagon','05','Avatars octogonaux','Huit côtés réguliers, compatibles avec images locales et initiales.', '''<div class="es-flex es-flex-wrap es-gap-3 es-items-center"><span class="es-avatar es-avatar--octagon" role="img" aria-label="Mila R.">MR</span><span class="es-avatar es-avatar--lg es-avatar--octagon"><img src="Assets/Ender-emblem.png" alt="Ender" width="1254" height="1254"></span><span class="es-avatar es-avatar--xl es-avatar--octagon" role="img" aria-label="Nora K.">NK</span></div>''','Avatars'),
 ('avatar-hexagon','06','Avatars hexagonaux','Six côtés réguliers et pointe en haut, comme la silhouette Ender ; image ou initiales.', '''<div class="es-flex es-flex-wrap es-gap-3 es-items-center"><span class="es-avatar es-avatar--hexagon" role="img" aria-label="Mila R.">MR</span><span class="es-avatar es-avatar--lg es-avatar--hexagon"><img src="Assets/Ender-emblem.png" alt="Ender" width="1254" height="1254"></span><span class="es-avatar es-avatar--xl es-avatar--hexagon" role="img" aria-label="Nora K.">NK</span></div>''','Avatars'),
 ('avatar-group','07','Groupes d’avatars','Groupe normal ou superposé ; chaque identité conserve un nom accessible.','''<div class="es-avatar-group es-avatar-group--overlap" role="group" aria-label="Équipe de démonstration">
 <span class="es-avatar" role="img" aria-label="Mila R.">MR</span><span class="es-avatar" role="img" aria-label="Nora K.">NK</span><span class="es-avatar" role="img" aria-label="Alex S.">AS</span><span class="es-avatar" role="img" aria-label="Deux autres membres">+2</span>
</div>''','Avatars'),
 ('profile-list','08','Liste de profils','Une composition de liste, avatar, description et badge. Les éléments peuvent passer à la ligne sur mobile.','''<ul class="es-list" role="list" aria-label="Équipe fictive">
 <li class="es-list__item"><div class="es-list__row"><span class="es-avatar" aria-hidden="true">MR</span><span class="es-list__body"><strong class="es-list__title">Mila R.</strong><span class="es-list__description">Conception et documentation</span></span><span class="es-badge es-badge--success">Disponible</span></div></li>
 <li class="es-list__item"><div class="es-list__row"><span class="es-avatar es-avatar--rounded" aria-hidden="true">NK</span><span class="es-list__body"><strong class="es-list__title">Nora K.</strong><span class="es-list__description">Développement front-end</span></span><span class="es-badge es-badge--warning">Occupée</span></div></li>
</ul>''','Avatars')]
EXAMPLES.append(('avatar-shapes','09','Avatars : formes supplémentaires','Losange, pentagone et bouclier, avec initiales et images.','<div class="es-flex es-flex-wrap es-gap-3 es-items-center"><span class="es-avatar es-avatar--lg es-avatar--diamond" role="img" aria-label="Mila R.">MR</span><span class="es-avatar es-avatar--xl es-avatar--diamond"><img src="Assets/Ender-emblem.png" alt="Ender" width="1254" height="1254"></span><span class="es-avatar es-avatar--lg es-avatar--pentagon" role="img" aria-label="Mila R.">MR</span><span class="es-avatar es-avatar--xl es-avatar--pentagon"><img src="Assets/Ender-emblem.png" alt="Ender" width="1254" height="1254"></span><span class="es-avatar es-avatar--lg es-avatar--shield" role="img" aria-label="Mila R.">MR</span><span class="es-avatar es-avatar--xl es-avatar--shield"><img src="Assets/Ender-emblem.png" alt="Ender" width="1254" height="1254"></span></div>','Avatars'))

EXAMPLES.append(('avatar-status','10','Avatars avec état','L’indicateur de présence reste en dehors de la forme découpée de l’avatar.','<div class="es-cluster"><span class="es-avatar-frame es-avatar-frame--sm"><span class="es-avatar es-avatar--sm">MR</span><span class="es-avatar-status es-avatar-status--success" role="img" aria-label="Disponible"></span></span><span class="es-avatar-frame"><span class="es-avatar es-avatar--hexagon">NK</span><span class="es-avatar-status es-avatar-status--warning" role="img" aria-label="Occupée"></span></span><span class="es-avatar-frame es-avatar-frame--lg"><span class="es-avatar es-avatar--xl es-avatar--shield">AS</span><span class="es-avatar-status es-avatar-status--muted" role="img" aria-label="Hors ligne"></span></span></div>','Avatars'))
def generate():
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {escape(title)}</a>' for slug,num,title,*_ in EXAMPLES)+'</nav>'
 return apply_shell(base.page('Listes et avatars','Des composants HTML5 natifs et composables, adaptés aux actions, profils et groupes.',index+'\n'+'\n'.join(base.card(*x) for x in EXAMPLES)),'lists.html')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();target=ROOT/'Demo/lists.html';data=generate().encode('utf-8')
 if args.check:
  if target.read_bytes()!=data:raise RuntimeError('Lists stale')
 else:target.write_bytes(data)
 print('Lists and avatars:',len(EXAMPLES))
