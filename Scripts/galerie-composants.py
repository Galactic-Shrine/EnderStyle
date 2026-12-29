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
def controls():
 examples=[
  ('joined','01','Groupe horizontal','Actions liées, bordures jointes et états secondaires.',
   '''<div class="es-button-group es-button-group--joined" role="group" aria-label="Actions"><button type="button" class="es-button es-button--secondary">Précédent</button><button type="button" class="es-button">Suivant</button></div>''','Actions'),
  ('vertical','02','Groupe vertical','Disposition verticale avec état désactivé natif.',
   '''<div class="es-button-group es-button-group--vertical es-button-group--joined" role="group" aria-label="Outils"><button type="button" class="es-button es-button--secondary">Modifier</button><button type="button" class="es-button es-button--secondary">Dupliquer</button><button type="button" class="es-button es-button--secondary" disabled>Supprimer</button></div>''','Actions'),
  ('segmented','03','Sélection segmentée','Vrais boutons radio : choix unique, clavier et valeur de formulaire.',
   '''<fieldset class="es-fieldset es-mt-4"><legend>Choix segmenté natif</legend><div class="es-segmented"><label class="es-segmented__option"><input type="radio" name="density" value="compact"><span class="es-segmented__label">Compact</span></label><label class="es-segmented__option"><input type="radio" name="density" value="standard" checked><span class="es-segmented__label">Standard</span></label><label class="es-segmented__option"><input type="radio" name="density" value="large"><span class="es-segmented__label">Large</span></label></div></fieldset>''','Formulaires'),
  ('input-groups','04','Champs composés','Préfixe, suffixe, bouton associé et nombre. Les libellés restent visibles.',
   '''<div class="es-field"><label class="es-label" for="domain">Domaine</label><div class="es-input-group"><span class="es-input-group__addon">https://</span><input id="domain" class="es-input" type="text" placeholder="exemple"><span class="es-input-group__addon">.com</span></div></div>
<div class="es-field"><label class="es-label" for="search">Recherche</label><div class="es-input-group"><input id="search" class="es-input" type="search" placeholder="Mot-clé"><button class="es-button es-button--secondary" type="button">Lancer</button></div></div>
<div class="es-field"><label class="es-label" for="price">Montant fictif</label><div class="es-input-group"><span class="es-input-group__addon">€</span><input id="price" class="es-input" type="number" min="0" step=".01" value="0"></div></div>''','Formulaires'),
  ('preferences','05','Interrupteurs et curseur','Case native présentée en switch, indicateur de valeur et remise à zéro.',
   '''<form id="preferences"><label class="es-switch"><input type="checkbox" role="switch" name="notifications" checked> Notifications</label><br><label class="es-switch"><input type="checkbox" role="switch" name="preview"> Aperçu automatique</label><br><label class="es-switch"><input type="checkbox" role="switch" disabled> Réservé</label>
<div class="es-field es-mt-3"><label class="es-label" for="volume">Volume <output class="es-range-value" for="volume" id="volume-value">50%</output></label><input class="es-range" id="volume" name="volume" type="range" min="0" max="100" step="5" value="50" data-es-range-output="volume-value" data-es-range-suffix="%"><div class="es-range-labels"><span>0%</span><span>100%</span></div></div><button class="es-button es-button--secondary" type="reset">Réinitialiser</button></form>''','Formulaires'),
  ('native-validation','06','Fichier et validation','Sélection de fichier locale, e-mail validé par le navigateur ; aucun transfert.',
   '''<form class="es-form-validation" action="#validation" id="validation"><div class="es-field"><label class="es-label" for="email">Adresse fictive</label><input type="email" class="es-input" name="email" id="email" placeholder="nom@exemple.test" required><span class="es-help">La validation HTML native contrôle ce champ.</span></div><div class="es-field"><label for="attachment" class="es-label">Document local</label><input type="file" id="attachment" class="es-file" accept=".txt,.pdf"><span class="es-help">Aucun envoi de fichier par EnderStyle.</span></div><button type="submit" class="es-button">Vérifier</button></form>''','Formulaires'),
  ('toolbar','07','Barre d’outils avec SVG','Pictogrammes autonomes avec noms accessibles ; groupes d’actions composables.',
   '''<div class="es-toolbar" role="group" aria-label="Outils de document">
  <div class="es-button-group es-button-group--joined" role="group" aria-label="Édition">
    <button class="es-button es-button--secondary" type="button" aria-label="Modifier" title="Modifier"><svg class="es-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M4 16l12-12 4 4L8 20H4v-4ZM13 7l4 4"/></svg></button>
    <button class="es-button es-button--secondary" type="button" aria-label="Copier" title="Copier"><svg class="es-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M8 7h12v14H8zM16 7V3H4v14h4"/></svg></button>
    <button class="es-button es-button--secondary" type="button" aria-label="Supprimer" title="Supprimer"><svg class="es-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg></button>
  </div>
  <button class="es-button" type="button"><svg class="es-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8"/></svg> Enregistrer</button>
</div>''','Actions'),
]
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {title}</a>' for slug,num,title,*_ in examples)+'</nav>'
 return page('Contrôles avancés','Groupes de boutons, champs composés, choix natifs et exemples HTML réutilisables.',index+"\n"+"\n".join(card(*x) for x in examples))

def interactions():
 examples=[
  ('tabs','01','Onglets progressifs','Navigation au clavier, liens natifs de repli et panneaux associés.',
   '''<div class="es-tabs" data-es-tabs>
        <div class="es-tabs__list" data-es-tablist aria-label="Présentation du framework">
          <a class="es-tabs__tab" data-es-tab href="#tab-apercu">Aperçu</a>
          <a class="es-tabs__tab" data-es-tab href="#tab-composants">Composants</a>
          <a class="es-tabs__tab" data-es-tab href="#tab-details">Détails</a>
        </div>
        <section class="es-tabs__panel" id="tab-apercu" data-es-tabpanel><h3>Aperçu du projet</h3><p>Une bibliothèque HTML, SCSS et JavaScript natif.</p></section>
        <section class="es-tabs__panel" id="tab-composants" data-es-tabpanel><h3>Catalogue des composants</h3><p>Les onglets sont compatibles avec la navigation clavier.</p></section>
        <section class="es-tabs__panel" id="tab-details" data-es-tabpanel><h3>Détails techniques</h3><p>Sans JavaScript, les trois sections et leurs liens restent présents.</p></section>
      </div>''','Navigation'),
  ('progress','02','Progression et chargement','Progression déterminée, indéterminée et indicateur respectant le mouvement réduit.',
   '''<div class="es-card__body">
        <label for="download-progress" class="es-label">Téléchargement : 65 %</label>
        <progress id="download-progress" class="es-progress es-mt-2 es-mb-4" max="100" value="65">65 %</progress>
        <label for="success-progress" class="es-label">Validation : 100 %</label>
        <progress id="success-progress" class="es-progress es-progress--success es-mt-2 es-mb-4" max="100" value="100">100 %</progress>
        <label for="pending-progress" class="es-label">Analyse en cours</label>
        <progress id="pending-progress" class="es-progress es-mt-2 es-mb-4" max="100">En cours</progress>
        <p class="es-flex es-items-center es-gap-2"><span class="es-spinner" aria-hidden="true"></span><span role="status">Chargement fictif</span></p>
      </div>''','Retour utilisateur'),
  ('pagination','03','Pagination','Page courante, liens explicites et état désactivé non interactif.',
   '''<div class="es-card__body" id="list-page">
        <p class="es-text-muted">Le composant présente les liens d’une pagination fournie par l’application.</p>
        <nav aria-label="Pages des résultats"><ul class="es-pagination">
          <li><span aria-disabled="true">Précédent</span></li>
          <li><a href="#list-page" aria-current="page" aria-label="Page 1">1</a></li>
          <li><a href="#list-page" aria-label="Page 2">2</a></li>
          <li><a href="#list-page" aria-label="Page 3">3</a></li>
          <li><a href="#list-page" aria-label="Page suivante">Suivant</a></li>
        </ul></nav>
      </div>''','Navigation'),
  ('notifications','04','Alertes et notifications','Message refermable, retour du focus et région live ; données de démonstration.',
   '''<div class="es-card__body">
      <div class="es-alert es-alert--info es-mb-4" id="dismissible-alert" data-es-dismissible>
        <h3 class="es-alert__title">Message de démonstration</h3>
        <p>Cette alerte peut être fermée. Le focus est restitué au bouton qui la rend de nouveau disponible.</p>
        <div class="es-alert__actions"><button type="button" class="es-button es-button--secondary" data-es-dismiss="dismissible-alert" data-es-focus-return="show-alert" hidden>Fermer le message</button></div>
      </div>
      <div class="es-flex es-flex-wrap es-gap-3 es-mb-3">
        <button id="show-alert" type="button" class="es-button es-button--secondary" data-es-show="dismissible-alert" hidden>Afficher le message</button>
        <button type="button" class="es-button" data-es-announce="demo-status" data-es-message="La notification fictive a été reçue." hidden>Simuler une notification</button>
      </div>
      <p class="es-live-status" id="demo-status" role="status" aria-atomic="true"></p>
    </div>''','Retour utilisateur'),
]
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {title}</a>' for slug,num,title,*_ in examples)+'</nav>'
 return page('Composants interactifs','Onglets, progression, pagination et notifications : exemples fonctionnels et code exact.',index+"\n"+"\n".join(card(*x) for x in examples))

def navigation():
 examples=[
  ('simple-navigation','01','Navigation simple','Liens natifs, menu mobile accessible et sans JavaScript en repli.',
   '''<nav class="es-nav" data-es-nav aria-label="Navigation principale">
    <a class="es-nav__brand" href="./index.html">EnderStyle</a>
    <button class="es-button es-button--secondary es-nav__toggle" data-es-nav-toggle aria-controls="primary-nav" aria-expanded="true" type="button" hidden>Menu</button>
    <ul class="es-nav__links" id="primary-nav">
      <li><a href="./grid.html">Grille et thèmes</a></li>
      <li><a href="./components.html">Formulaires</a></li>
      <li><a href="./navigation.html" aria-current="page">Navigation</a></li>
    </ul>
  </nav>''','Navigation'),
  ('responsive-table','02','Tableau responsive','Lignes alternées, défilement horizontal accessible et légende.',
   '''<div class="es-table-scroll" tabindex="0" role="region" aria-label="Tableau des composants, défilement horizontal">
      <table class="es-table es-table--striped es-table--nowrap">
        <caption>Modules fictifs et état local</caption>
        <thead><tr><th scope="col">Composant</th><th scope="col">Catégorie</th><th scope="col">Version</th><th scope="col">Statut</th></tr></thead>
        <tbody>
          <tr><th scope="row">Thèmes</th><td>Apparence</td><td>1.0.0-alpha</td><td><span class="es-badge es-badge--success">Validé</span></td></tr>
          <tr><th scope="row">Formulaires natifs</th><td>Interaction</td><td>1.0.0-alpha</td><td><span class="es-badge es-badge--success">Validé</span></td></tr>
          <tr><th scope="row">Navigation responsive</th><td>Disposition</td><td>1.0.0-alpha</td><td><span class="es-badge es-badge--info">Recette</span></td></tr>
        </tbody>
      </table>
    </div>''','Tableaux'),
  ('sortable-table','03','Tableau triable','Cliquer ou presser Entrée sur un en-tête : texte, nombre et date. Les valeurs vides restent à la fin.',
   '''<div class="es-table-scroll" tabindex="0" role="region" aria-label="Tableau triable de projets">
  <table class="es-table es-table--striped es-table--hover" id="projects-sort" data-es-table-sort>
    <caption>Projets fictifs · cliquer sur un titre pour trier</caption>
    <thead><tr><th scope="col" data-es-sort-type="text">Projet</th><th scope="col" data-es-sort-type="number">Tâches</th><th scope="col" data-es-sort-type="date">Date</th></tr></thead>
    <tbody>
      <tr data-project="apollo"><th scope="row">Apollo</th><td data-es-sort-value="12">12</td><td data-es-sort-value="2026-03-10">10/03/2026</td></tr>
      <tr data-project="nova"><th scope="row">Nova</th><td data-es-sort-value="3">3</td><td data-es-sort-value="2026-04-04">04/04/2026</td></tr>
      <tr data-project="vega"><th scope="row">Vega</th><td data-es-sort-value="12">12</td><td data-es-sort-value="2026-02-01">01/02/2026</td></tr>
      <tr data-project="orion"><th scope="row">Orion</th><td data-es-sort-value="">—</td><td data-es-sort-value="">—</td></tr>
      <tr data-project="atlas"><th scope="row">Atlas</th><td data-es-sort-value="1">1</td><td data-es-sort-value="2026-01-03">03/01/2026</td></tr>
    </tbody>
  </table>
</div>''','Tableaux'),
  ('table-density','04','Densité et bordures','Compact, spacieux, bordures et survol : modificateurs indépendants.',
   '''<div class="es-grid">
  <div class="es-span-lg-6 es-table-scroll" role="region" aria-label="Tableau compact" tabindex="0"><table class="es-table es-table--compact es-table--bordered"><caption>Compact · avec bordures</caption><thead><tr><th scope="col">Module</th><th scope="col">Version</th></tr></thead><tbody><tr><th scope="row">Socle</th><td>1.0</td></tr><tr><th scope="row">Thèmes</th><td>1.0</td></tr></tbody></table></div>
  <div class="es-span-lg-6 es-table-scroll" role="region" aria-label="Tableau spacieux" tabindex="0"><table class="es-table es-table--spacious es-table--hover"><caption>Spacieux · survol</caption><thead><tr><th scope="col">Module</th><th scope="col">Version</th></tr></thead><tbody><tr><th scope="row">Socle</th><td>1.0</td></tr><tr><th scope="row">Thèmes</th><td>1.0</td></tr></tbody></table></div>
</div>''','Tableaux'),
  ('empty-table','05','État vide','Légende et ligne explicite ; aucun résultat n’est simulé par une ligne fictive.',
   '''<div class="es-table-scroll" role="region" aria-label="Tableau vide" tabindex="0"><table class="es-table"><caption>Résultats de recherche</caption><thead><tr><th scope="col">Élément</th><th scope="col">État</th></tr></thead><tbody><tr><td colspan="2" class="es-text-center es-text-muted">Aucun résultat pour cette recherche.</td></tr></tbody></table></div>''','Tableaux'),
  ('accordion','06','Accordéon natif','Deux sections details partageant le même name ; contenu indépendant du JavaScript.',
   '''<details class="es-disclosure" name="faq" open><summary>Fonctionnalités</summary><div class="es-disclosure__body">Le contenu reste disponible sans JavaScript.</div></details>
<details class="es-disclosure" name="faq"><summary>Accessibilité</summary><div class="es-disclosure__body">Les éléments HTML natifs préservent les commandes clavier.</div></details>''','Interactions'),
  ('native-modal','07','Dialogue natif','Dialogue modal, fermeture par Échap, confirmation et restitution du focus.',
   '''<button class="es-button" type="button" data-es-dialog-open="demo-dialog" hidden>Ouvrir le dialogue</button>
<noscript><p>Le dialogue modal nécessite JavaScript.</p></noscript>
<dialog class="es-dialog" id="demo-dialog" aria-labelledby="dialog-title">
  <header class="es-dialog__header"><h2 class="es-dialog__title" id="dialog-title">Dialogue de démonstration</h2></header>
  <div class="es-dialog__body"><p>Cette boîte modale utilise le dialogue HTML natif. Aucun envoi de données.</p></div>
  <form method="dialog" class="es-dialog__footer"><button class="es-button es-button--secondary" value="cancel" autofocus>Annuler</button><button class="es-button" value="ok">Confirmer</button></form>
</dialog>''','Interactions'),
]
 index='<nav class="doc-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{num}. {title}</a>' for slug,num,title,*_ in examples)+'</nav>'
 return page("Navigation et tableaux","Navigations, tableaux et composants HTML natifs. Tous les exemples sont réutilisables.",index+"\n"+"\n".join(card(*x) for x in examples))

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
  ("navbar-variantes.html","Navbars","19 variantes en code et aperçu.",bar),("positionnement.html","Positionnement","Fixe, sticky, flottante, haut et bas.",bar),
  ("dropdown.html","Menus déroulants","Quatre directions et deux modes de placement.",'<span class="es-badge es-badge--info">Menu ▾</span>'),("overlays.html","Infobulles et popovers","Aide au survol ou au focus, panneau natif.",'<span class="es-badge es-badge--info">Aide ?</span>'),("sidebar.html","Sidebar et panneaux","Navigation latérale et offcanvas.",'<div style="display:grid;grid-template-columns:1fr 2fr;gap:.4rem;width:90%"><span class="es-card es-p-2">Menu</span><span class="es-card es-p-2">Contenu</span></div>')]),
 ("Composants et mise en page",[
 ("components.html","Formulaires et présentation","Cartes, boutons, badges, alertes et champs.",form),("buttons.html","Boutons","Tons, contours, tailles, formes et icônes.",'<span class="es-button es-button--outline">Action</span>'),("media.html","Médias et carrousels","Figures, ratios, galerie et navigation manuelle.",'<span class="es-badge es-badge--info">◀ Média ▶</span>'),("lists.html","Listes et avatars","Listes simples, actions, profils et groupes.",'<span class="es-avatar es-avatar--sm">ES</span> <span>Profil</span>'),("loading.html","Chargement","Spinners, points et squelettes de chargement.",'<span class="es-spinner es-spinner--accent" aria-hidden="true"></span>'),("controls.html","Contrôles avancés","Groupes, radio, switch, curseur et fichiers.",'<span class="es-badge es-badge--success">Actif</span>'),("interactions.html","Interactions","Onglets, progression, pagination et messages.",'<span class="es-badge es-badge--info">Onglets · 1 2 3</span>'),("spoilers.html","Spoilers","Révélation au survol ou par activation.",'<span class="es-spoiler es-spoiler--hover" tabindex="0"><span class="es-spoiler__content">Aperçu masqué</span></span>'),("navigation.html","Navigation et tableaux","Tableaux responsives et dialogue natif.",'<div class="es-card es-p-2" style="width:90%;text-align:center">Nom · État<br>Module · Validé</div>'),
 ("grid.html","Grille responsive","12 colonnes configurables et premiers éléments.",'<div class="es-grid" style="width:90%"><span class="es-card es-span-8 es-p-2">8</span><span class="es-card es-span-4 es-p-2">4</span></div>'),("utilities.html","Utilitaires","Typographie, espacements et mise en page.",'<strong style="font-size:2rem">Aa</strong>')]),
 ("Ressources",[
 ("syntax.html","Coloration syntaxique","HTML, CSS, SCSS, JavaScript, PHP et JSON.",code),("icons.html","Icônes SVG","Contour/plein, sans dépendance de police.",'<span style="font-size:2rem;color:var(--Es-Theme-Accent)">◇ ◆ ◉</span>'),("brands.html","Marques et technologies","Logos d’origine et licences.",'<span class="es-badge es-badge--info">Marques</span>'),("flags.html","Drapeaux","Formats 4:3 et 1:1.",'<span class="flag flag-fr"></span>'),("odyssey.html","Exemple Odyssey","La bibliothèque fonctionne avec tout moteur HTML.",'<span class="es-badge es-badge--success">HTML5</span>'),("construction.html","Thème Construction","Feuille historique autonome.",'<span class="es-badge es-badge--warning">En construction</span>')])]
 sections=[]
 for category,items in categories:
  sections.append('<section class="doc-section" data-doc-section><h2>'+category+'</h2><div class="doc-catalogue">'+''.join(tile(*x) for x in items)+'</div></section>')
 search='<div class="doc-filter" hidden><label class="es-label" for="doc-search">Rechercher un composant</label><input id="doc-search" data-doc-search class="es-input" type="search" placeholder="Navbar, formulaire, icônes…"><p role="status" data-doc-count>22 pages</p></div>'
 return page("Catalogue EnderStyle","Explore les composants et leurs variantes. Les pages de galerie incluent le rendu et le HTML ; les autres recettes seront progressivement harmonisées.",search+"\n<div id=\"catalogue-sections\">"+"\n".join(sections)+"</div>",crumb=False)
if __name__=="__main__":
 parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");args=parser.parse_args()
 for name,render in [("components.html",components),("controls.html",controls),("interactions.html",interactions),("navigation.html",navigation),("catalogue.html",catalog)]:
  target=ROOT/"Demo"/name;data=apply_shell(render(),target.name).encode()
  if args.check:
   if target.read_bytes()!=data:raise SystemExit(name+" mismatch")
  else:target.write_bytes(data)
  print(name+" verified" if args.check else name+" generated")
