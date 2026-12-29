"""Original, deterministic documentation pages; preview markup is also the code example."""
from pathlib import Path
from gabarit_demo import apply_shell
import argparse,html
ROOT=Path(__file__).resolve().parents[1]
def theme():
 return '<div data-es-theme-switcher role="group" aria-label="Apparence" class="doc-theme">'+''.join(f'<button class="es-button es-button--secondary" type="button" data-es-theme-control="{key}">{label}</button>' for key,label in (("dark","Sombre"),("light","Clair"),("ender","Ender"),("auto","Système")))+'</div>'
def page(title,desc,body,crumb=True):
 return f'''<!doctype html>
<html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — {html.escape(title)}</title>
<link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><link rel="stylesheet" href="Assets/catalogue.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><script defer src="Assets/catalogue.js"></script></head>
<body class="es-surface es-doc"><main class="doc-shell">
{('<nav class="es-breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="catalogue.html">Catalogue</a></li><li aria-current="page">'+html.escape(title)+'</li></ol></nav>') if crumb else ''}
<header class="doc-header"><div><p class="doc-eyebrow">GALACTIC-SHRINE / BIBLIOTHÈQUE DE COMPOSANTS</p><h1>{html.escape(title)}</h1><p>{html.escape(desc)}</p></div>{theme()}</header>
{body}
<footer class="doc-footer"><span>EnderStyle · bibliothèque indépendante HTML5/SCSS/JavaScript natif · recette locale</span><a href="catalogue.html">Tous les composants →</a></footer>
</main></body></html>
'''
FORM='''<article class="es-card">
  <header class="es-card__header"><h3 class="es-card__title">Profil de démonstration</h3></header>
  <div class="es-card__body"><form>
    <div class="es-field"><label class="es-label" for="display-name">Nom d’affichage</label><input id="display-name" class="es-input" type="text" autocomplete="nickname" aria-describedby="name-help" placeholder="Nom public"><span id="name-help" class="es-help">Visible publiquement.</span></div>
    <div class="es-field"><label class="es-label" for="email">Courriel</label><input id="email" type="email" class="es-input" value="exemple" aria-invalid="true" aria-describedby="email-error"><span id="email-error" class="es-error">Saisissez une adresse électronique valide.</span></div>
    <div class="es-field"><label for="language" class="es-label">Langue</label><select class="es-select" id="language"><option>Français</option><option>English</option></select></div>
    <div class="es-field"><label for="bio" class="es-label">Présentation</label><textarea class="es-textarea" id="bio" placeholder="Votre présentation"></textarea></div>
    <fieldset class="es-fieldset"><legend>Préférences</legend><label class="es-check"><input type="checkbox" checked> Recevoir les nouvelles</label><label class="es-check"><input type="checkbox" disabled> Option indisponible</label></fieldset>
  </form></div>
  <footer class="es-card__footer"><button type="button" class="es-button">Enregistrer (démo)</button></footer>
</article>'''
BUTTONS='''<div class="es-flex es-flex-wrap es-gap-3 es-p-3">
  <button type="button" class="es-button">Action principale</button>
  <button type="button" class="es-button es-button--secondary">Secondaire</button>
  <button type="button" class="es-button" disabled>Désactivé</button>
</div>'''
CARDS='''<div class="es-grid">
  <article class="es-card es-span-lg-6"><header class="es-card__header"><h3 class="es-card__title">Carte avec en-tête</h3></header><div class="es-card__body"><p>Contenu et hiérarchie modulaires.</p></div><footer class="es-card__footer"><button type="button" class="es-button">Continuer</button></footer></article>
  <article class="es-card es-span-lg-6"><div class="es-card__body"><h3 class="es-card__title">Carte simple</h3><p>Un panneau autonome, sans en-tête ni pied de carte.</p></div></article>
</div>'''
BADGES='''<div class="es-flex es-flex-wrap es-gap-2 es-p-3">
  <span class="es-badge">Brouillon</span>
  <span class="es-badge es-badge--success">Validé</span>
  <span class="es-badge es-badge--warning">À vérifier</span>
  <span class="es-badge es-badge--danger">Refusé</span>
  <span class="es-badge es-badge--info">Information</span>
</div>'''
ALERTS='''<div class="es-grid">
  <div class="es-alert es-alert--success es-span-lg-6"><h3 class="es-alert__title">Enregistré</h3><p>La modification fictive est validée.</p></div>
  <div class="es-alert es-alert--warning es-span-lg-6"><h3 class="es-alert__title">À vérifier</h3><p>Un champ requiert votre attention.</p></div>
  <div class="es-alert es-alert--danger es-span-lg-6"><h3 class="es-alert__title">Erreur</h3><p>Corrigez les informations indiquées.</p></div>
  <div class="es-alert es-alert--info es-span-lg-6"><h3 class="es-alert__title">Information</h3><p>Les données affichées sont fictives.</p></div>
</div>'''
def card(slug,num,title,desc,fragment,tag):
 return f'''<section class="doc-card" id="{slug}">
<header class="doc-meta"><div><h2>{num} · {html.escape(title)}</h2><p>{html.escape(desc)}</p></div><span class="es-badge es-badge--info">{tag}</span></header>
<div class="doc-preview" data-doc-preview="{slug}">{fragment}</div>
<details class="doc-code"><summary>Afficher le code HTML</summary><pre class="es-code-block"><code id="source-{slug}" data-es-language="html">{html.escape(fragment)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="source-{slug}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></details>
</section>'''
def components():
 examples=[("forms","01","Formulaire natif","Champs, validation, sélection, case à cocher et carte composée ; aucun envoi réel.",FORM,"Formulaires"),
 ("buttons","02","États de bouton","Action principale, variante secondaire et état désactivé.",BUTTONS,"Actions"),
 ("cards","03","Cartes modulaires","Avec en-tête et pied ou contenu seul ; mises en page responsives.",CARDS,"Présentation"),
 ("badges","04","Badges d’état","Cinq états, lisibles en clair, sombre ou Ender.",BADGES,"Retour utilisateur"),
 ("alerts","05","Messages contextuels","Quatre états sémantiques ; le sens est aussi exprimé en texte.",ALERTS,"Retour utilisateur")]
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {title}</a>' for slug,num,title,*_ in examples)+'</nav>'
 return page("Formulaires et présentation","Un catalogue de vrais composants HTML5, avec exemples séparés et code source. Les styles restent indépendants du moteur qui génère la page.",index+"\n"+"\n".join(card(*x) for x in examples))
# Decorative previews inside links are inert and do not contain nested interactive controls.
def tile(url,title,desc,preview):
 return f'''<a href="{url}" class="doc-tile" data-doc-tile>
<div class="doc-tile__preview" aria-hidden="true">{preview}</div>
<div class="doc-tile__info"><h3>{html.escape(title)}</h3><p>{html.escape(desc)}</p><span class="doc-tile__link">Ouvrir les exemples →</span></div></a>'''
bar='<div style="width:95%;background:var(--Es-Theme-Panel);border:1px solid var(--Es-Theme-Border);padding:.5rem;border-radius:.4rem;display:flex;justify-content:space-between;gap:.3rem"><strong>◆ Ender</strong><span style="color:var(--Es-Theme-Accent)">Accueil · Menu</span></div>'
form='<div style="width:90%;display:grid;gap:.35rem"><span style="font-size:.7rem">Champ</span><span style="border:1px solid var(--Es-Theme-Field-Border);border-radius:.3rem;padding:.3rem .6rem;color:var(--Es-Theme-Muted)">Valeur…</span></div>'
code='<pre class="es-code-block" style="margin:0;width:95%;font-size:.75rem"><code data-es-language="html">&lt;nav class="es-navbar"&gt;\\n  &lt;a href="/"&gt;Accueil&lt;/a&gt;\\n&lt;/nav&gt;</code></pre>'.replace('\\n','\n')
def catalog():
 categories=[
 ("Navigation",[
  ("navbar-variantes.html","Navbars","19 variantes en code et aperçu.",bar),("navbar-edges.html","Positionnement","Fixe, sticky, flottante, haut et bas.",bar),
  ("dropdown.html","Menus déroulants","Quatre directions et deux modes de placement.",'<span class="es-badge es-badge--info">Menu ▾</span>'),("sidebar.html","Sidebar et panneaux","Navigation latérale et offcanvas.",'<div style="display:grid;grid-template-columns:1fr 2fr;gap:.4rem;width:90%"><span class="es-card es-p-2">Menu</span><span class="es-card es-p-2">Contenu</span></div>')]),
 ("Composants et mise en page",[
 ("components.html","Formulaires et présentation","Cartes, boutons, badges, alertes et champs.",form),("controls.html","Contrôles avancés","Groupes, radio, switch, curseur et fichiers.",'<span class="es-badge es-badge--success">Actif</span>'),("interactions.html","Interactions","Onglets, progression, pagination et messages.",'<span class="es-badge es-badge--info">Onglets · 1 2 3</span>'),("navigation.html","Navigation et tableaux","Tableaux responsives et dialogue natif.",'<div class="es-card es-p-2" style="width:90%;text-align:center">Nom · État<br>Module · Validé</div>'),
 ("index.html","Grille responsive","12 colonnes configurables et premiers éléments.",'<div class="es-grid" style="width:90%"><span class="es-card es-span-8 es-p-2">8</span><span class="es-card es-span-4 es-p-2">4</span></div>'),("utilities.html","Utilitaires","Typographie, espacements et mise en page.",'<strong style="font-size:2rem">Aa</strong>')]),
 ("Ressources",[
 ("syntax.html","Coloration syntaxique","HTML, CSS, SCSS, JavaScript, PHP et JSON.",code),("icons.html","Icônes SVG","Contour/plein, sans dépendance de police.",'<span style="font-size:2rem;color:var(--Es-Theme-Accent)">◇ ◆ ◉</span>'),("flags.html","Drapeaux","Formats 4:3 et 1:1.",'<span class="flag flag-fr"></span>'),("odyssey.html","Exemple Odyssey","La bibliothèque fonctionne avec tout moteur HTML.",'<span class="es-badge es-badge--success">HTML5</span>'),("construction.html","Thème Construction","Feuille historique autonome.",'<span class="es-badge es-badge--warning">En construction</span>')])]
 sections=[]
 for category,items in categories:
  sections.append('<section class="doc-section" data-doc-section><h2>'+category+'</h2><div class="doc-catalogue">'+''.join(tile(*x) for x in items)+'</div></section>')
 search='<div class="doc-filter" hidden><label class="es-label" for="doc-search">Rechercher un composant</label><input id="doc-search" data-doc-search class="es-input" type="search" placeholder="Navbar, formulaire, icônes…"><p role="status" data-doc-count>15 pages</p></div>'
 return page("Catalogue EnderStyle","Explore les composants et leurs variantes. Les pages de galerie incluent le rendu et le HTML ; les autres recettes seront progressivement harmonisées.",search+"\n<div id=\"catalogue-sections\">"+"\n".join(sections)+"</div>",crumb=False)
if __name__=="__main__":
 parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");args=parser.parse_args()
 for name,render in [("components.html",components),("catalogue.html",catalog)]:
  target=ROOT/"Demo"/name;data=apply_shell(render(),target.name).encode()
  if args.check:
   if target.read_bytes()!=data:raise SystemExit(name+" mismatch")
  else:target.write_bytes(data)
  print(name+" verified" if args.check else name+" generated")
