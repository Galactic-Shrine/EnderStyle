"""Accessible tooltips and native popover previews."""
from pathlib import Path
from importlib import import_module
from gabarit_demo import apply_shell
from html import escape
import argparse
base=import_module('galerie-composants');ROOT=Path(__file__).resolve().parents[1]
EXAMPLES=[
 ('tooltip-focus','01','Infobulle au survol et au focus','Texte complémentaire non interactif associé au bouton avec aria-describedby. Échap masque l’infobulle sans perdre le focus.','''<span class="es-tooltip" data-es-tooltip><button type="button" class="es-button" data-es-tooltip-target aria-describedby="tip-help">Aide</button><span class="es-tooltip__bubble" role="tooltip" id="tip-help">Informations complémentaires sur cette action.</span></span>''','Infobulles'),
 ('tooltip-placement','02','Orientez l’infobulle','Préférence haut, bas, gauche ou droite ; le placement s’adapte à la place disponible.','''<div class="es-flex es-flex-wrap es-gap-3"><span class="es-tooltip" data-es-tooltip data-es-tooltip-direction="below"><button type="button" class="es-button es-button--secondary" data-es-tooltip-target aria-describedby="tip-down">En bas</button><span class="es-tooltip__bubble" id="tip-down" role="tooltip">Préférence : bas.</span></span><span class="es-tooltip" data-es-tooltip data-es-tooltip-direction="right"><button type="button" class="es-button es-button--secondary" data-es-tooltip-target aria-describedby="tip-right">À droite</button><span class="es-tooltip__bubble" id="tip-right" role="tooltip">Préférence : droite.</span></span></div>''','Infobulles'),
 ('popover-simple','03','Popover HTML natif','Un panneau non modal activé par un bouton, fermé par Échap, clic extérieur ou bouton interne. Fonctionne sans JavaScript lorsque le navigateur prend en charge popover.','''<button type="button" class="es-button" data-es-popover popovertarget="pop-help">Ouvrir les détails</button><div id="pop-help" class="es-popover" popover="auto" role="dialog" aria-labelledby="pop-help-title"><h3 id="pop-help-title" class="es-popover__title">Informations</h3><p class="es-popover__body">Un panneau non modal indépendant du contenu principal.</p><div class="es-popover__actions"><button type="button" class="es-button es-button--secondary" popovertarget="pop-help" popovertargetaction="hide">Fermer</button></div></div>''','Popovers'),
 ('popover-form','04','Popover interactif','Le contenu accepte les contrôles natifs. Le focus est géré par le navigateur ; ce panneau ne bloque pas la page.','''<button type="button" class="es-button es-button--secondary" data-es-popover data-es-popover-direction="above" popovertarget="pop-form">Préférences</button><div id="pop-form" class="es-popover" popover="auto" role="dialog" aria-labelledby="pop-form-title"><h3 id="pop-form-title" class="es-popover__title">Préférences locales</h3><div class="es-field"><label class="es-label" for="pop-name">Nom fictif</label><input id="pop-name" class="es-input" type="text" autofocus></div><label class="es-check"><input type="checkbox"> Notifications</label><div class="es-popover__actions"><button type="button" class="es-button" popovertarget="pop-form" popovertargetaction="hide">Terminer</button></div></div>''','Popovers')]
def generate():
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {escape(title)}</a>' for slug,num,title,*_ in EXAMPLES)+'</nav>'
 return apply_shell(base.page('Infobulles et popovers','Aide textuelle accessible ou panneau non modal interactif. Les infobulles ne remplacent pas un libellé et le popover natif conserve ses interactions sans script sur les navigateurs compatibles.',index+'\n'+'\n'.join(base.card(*x) for x in EXAMPLES)),'overlays.html')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();target=ROOT/'Demo/overlays.html';data=generate().encode('utf-8')
 if args.check:
  if target.read_bytes()!=data:raise RuntimeError('Overlays stale')
 else:target.write_bytes(data)
 print('Overlays:',len(EXAMPLES))
