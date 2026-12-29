"""Generate the EnderStyle landing page with explicitly configured release channels."""
from pathlib import Path
from gabarit_demo import apply_shell
import argparse,html,json
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]

def esc(s): return html.escape(str(s),quote=True)
def icon(name,paths):
 return '<svg class="es-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+''.join(f'<path d="{esc(d)}"/>' for d in paths[name])+'</svg>'
def render():
 package=json.loads((ROOT/'package.json').read_text(encoding='utf-8-sig'))
 config=json.loads((ROOT/'Scripts/telechargements.json').read_text(encoding='utf-8-sig'))
 icons=json.loads((ROOT/'Src/Icons/catalogue.json').read_text(encoding='utf-8-sig'));version=package['version'];repo=config['repository']
 if urlparse(repo).scheme!='https' or urlparse(repo).hostname!='github.com':raise ValueError('Expected GitHub repository')
 def channel(c):
  status=c['status'];url=c['url']
  if status not in ('planned','available'):raise ValueError('Invalid channel status')
  if status=='available':
   if not url or urlparse(url).scheme!='https':raise ValueError('Available channels need verified HTTPS URLs')
   if c['id']=='github-zip' and not url.startswith(repo+'/releases/download/'):raise ValueError('Official ZIP must be a versioned GitHub release asset')
   action=f'<a class="es-button es-button--secondary" href="{esc(url)}">Accéder au téléchargement</a>'
  else:
   action='<span class="home-channel-status">À venir · non publié</span>'
   if c['id']=='github-zip':action+=f'<a href="{esc(repo)}/releases">Voir les versions GitHub ↗</a>'
  symbol={'github-zip':'download','npm':'archive','composer':'folder','cdn':'link'}[c['id']]
  return f'<article class="home-channel" data-channel="{esc(c["id"])}" data-status="{status}"><span class="home-channel-icon">{icon(symbol,icons)}</span><h3>{esc(c["label"])}</h3><p>{esc(c["description"])}</p><div class="home-channel-action">{action}</div></article>'
 channels=''.join(channel(c) for c in config['channels'])
 quick='<link rel="stylesheet" href="Dist/Css/EnderStyle.min.css">\n<script src="Dist/Js/EnderStyle.min.js" defer></script>'
 zipname=f'EnderStyle-{version}-local.zip'
 return f'''<!doctype html>
<html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="EnderStyle, framework front-end indépendant de Galactic-Shrine. Documentation, composants et modes d’installation."><title>EnderStyle — Framework front-end Galactic-Shrine</title>
<link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><link rel="stylesheet" href="Assets/catalogue.css"><link rel="stylesheet" href="Assets/accueil.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><script defer src="Assets/catalogue.js"></script></head>
<body class="es-surface es-home"><main class="home-shell" id="accueil">
<section class="home-hero" aria-labelledby="home-title"><img class="home-emblem" src="Assets/Ender-emblem.png" alt="" width="1254" height="1254"><p class="home-kicker">GALACTIC-SHRINE · OUTILS POUR LE WEB</p>
<p class="home-version"><span class="home-dot"></span> Version {esc(version)} · En développement</p>
<h1 id="home-title">EnderStyle<span>Créez le web à votre façon.</span></h1>
<p class="home-lead">Le framework front-end indépendant de Galactic-Shrine. Construisez des interfaces modernes, accessibles et responsives avec HTML5, SCSS, CSS et JavaScript natif.</p>
<div class="home-actions"><a class="es-button home-cta" href="#telechargements">{icon('download',icons)} Télécharger EnderStyle</a><a class="es-button es-button--secondary home-cta" href="catalogue.html">{icon('file',icons)} Documentation</a></div>
<p class="home-note">Sans dépendance d’exécution · <a href="{esc(repo)}">Dépôt GitHub ↗</a></p></section>
<section class="home-section" id="telechargements" aria-labelledby="download-title"><header class="home-section-head"><p class="home-kicker">INSTALLATION</p><h2 id="download-title">Choisissez votre méthode.</h2><p>Plusieurs canaux de distribution sont prévus. La version officielle sera disponible après validation et publication.</p></header>
<div class="home-channels">{channels}</div>
<aside class="home-local"><div><strong>Recette locale · {esc(version)}</strong><p>Archive actuelle pour les essais sur ce poste, distincte du futur ZIP officiel GitHub.</p></div><div class="home-local-actions"><a class="es-button es-button--secondary" id="local-download" href="../Livraisons/{esc(zipname)}" download>{icon('download',icons)} ZIP de recette</a><a href="../Livraisons/{esc(zipname)}.sha256" download>SHA-256</a></div></aside></section>
<section class="home-section" id="explorer" aria-labelledby="explorer-title"><header class="home-section-head"><p class="home-kicker"> BIBLIOTHÈQUE MODULAIRE</p><h2 id="explorer-title">Tout pour composer votre interface.</h2><p>Des composants HTML réutilisables, documentés et personnalisables.</p></header><div class="home-channels home-features">
<a class="home-channel" href="navbar-variantes.html"><span class="home-channel-icon">{icon('menu',icons)}</span><h3>Navigation</h3><p>Navbars, menus, barres latérales et panneaux.</p><span class="doc-tile__link">Explorer les variantes →</span></a>
<a class="home-channel" href="components.html"><span class="home-channel-icon">{icon('grid',icons)}</span><h3>Composants</h3><p>Formulaires, boutons, cartes, états et interactions.</p><span class="doc-tile__link">Voir les composants →</span></a>
<a class="home-channel" href="grid.html"><span class="home-channel-icon">{icon('layout' if 'layout' in icons else 'list',icons)}</span><h3>Grille et thèmes</h3><p>Douze colonnes configurables, clair, sombre, Ender et système.</p><span class="doc-tile__link">Essayer la grille →</span></a>
<a class="home-channel" href="icons.html"><span class="home-channel-icon">{icon('star',icons)}</span><h3>Icônes SVG</h3><p>{len(icons)*2} variantes SVG actuellement disponibles, regroupées par famille.</p><span class="doc-tile__link">Explorer les icônes →</span></a></div></section>
<section class="home-section" id="demarrage"><header class="home-section-head"><p class="home-kicker">PREMIERS PAS</p><h2>Intégrez EnderStyle à votre projet.</h2><p>Après extraction du ZIP, conservez l’arborescence Dist et ajoutez les fichiers à votre page. Le JavaScript est facultatif pour les styles statiques.</p></header><div class="home-code"><pre class="es-code-block"><code id="home-quickstart" data-es-language="html">{html.escape(quick)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="home-quickstart" hidden>Copier le code</button><span role="status" aria-live="polite"></span></div><p><a href="catalogue.html">Parcourir la documentation complète →</a></p></section>
</main></body></html>'''
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args();target=ROOT/'Demo/index.html';data=apply_shell(render(),target.name).encode()
 if args.check:
  if target.read_bytes()!=data:raise SystemExit('Homepage not synchronized')
 else:target.write_bytes(data)
 print('Accueil EnderStyle '+('vérifié' if args.check else 'généré'))
