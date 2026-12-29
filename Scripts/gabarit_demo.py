"""Normalize EnderStyle demo shell using the approved navbar design.

The script is idempotent and only changes project-local demo pages. Generated
galleries call apply_shell before writing; Odyssey includes a generated partial.
"""
from pathlib import Path
import argparse, re
from documentation_search import generate_search
from documentation_layout import apply_layout, strip_layout, before_main, after_main, STYLE, SCRIPT
ROOT=Path(__file__).resolve().parents[1]
DEMO=ROOT/"Demo"
NORMAL=("grid.html","components.html","controls.html","dropdown.html","flags.html","icons.html","interactions.html","navbar-variantes.html","navigation.html","sidebar.html","syntax.html","utilities.html","catalogue.html","construction.html","positionnement.html","examples.html")
LINKS=[("catalogue.html","Catalogue"),("navbar-variantes.html","Navbars"),("components.html","Composants"),("syntax.html","Syntaxe"),("icons.html","Icônes")]
START="<!-- es-demo-shell:start -->"
END="<!-- es-demo-shell:end -->"
FSTART="<!-- es-demo-footer:start -->"
FEND="<!-- es-demo-footer:end -->"
CSS='<link rel="stylesheet" href="Assets/shell.css" data-es-demo-shell-style>'
PREF='<script src="Assets/theme-preference.js" data-es-demo-theme-preference></script>'
def theme_menu():
    icons={"light":"M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2", "dark":"M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z", "auto":"M3 4h18v13H3zM12 17v4M7 21h10"}
    controls=[]
    for key,label in (("light","Clair"),("dark","Sombre"),("auto","Système"),("ender","Ender")):
        icon='<img src="Assets/Ender-emblem.png" alt="" width="1254" height="1254">' if key=="ender" else '<svg class="es-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
        controls.append(f'<button type="button" class="es-button es-button--secondary es-demo-theme-button" data-es-theme-control="{key}" aria-label="{label}" title="{label}">{icon}</button>')
    return '<li data-es-demo-theme><div data-es-theme-switcher role="group" aria-label="Thème de la page" id="doc-theme-menu">'+"".join(controls)+'</div></li>'
def remove_global_theme(source):
    # The existing page-level switches are simple divs containing only buttons.
    # Retain any example explicitly targeting a local component.
    return re.sub(r'<div\b(?=[^>]*\bdata-es-theme-switcher\b)(?![^>]*\bdata-es-theme-target\b)[^>]*>\s*(?:<button\b[^>]*>[^<]*</button>\s*)+</div>', '', source)
def common_nav(page):
    links="\n".join(f'    <li><a class="es-navbar__link" href="{href}"'+(' aria-current="page"' if page==href else '')+f'>{label}</a></li>' for href,label in (LINKS if page=="index.html" else LINKS+[("examples.html","Exemples")]))
    return f'''{START}
<nav class="es-navbar es-navbar--fixed es-demo-navbar" data-es-navbar data-es-navbar-spacer="doc-shell-offset" id="doc-shell-navbar" aria-label="Navigation du catalogue">
  <div class="es-navbar__inner">
    <a class="es-navbar__brand" href="index.html"><img class="es-navbar__logo" src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""> <span class="es-navbar__brand-text">EnderStyle</span></a>
    <button class="es-button es-button--secondary es-navbar__toggle" data-es-navbar-toggle aria-controls="doc-shell-panel" aria-expanded="true" type="button" hidden>☰ Documentation</button>
    <div class="es-navbar__panel" id="doc-shell-panel">
      <ul class="es-navbar__links">
{links}
      </ul>
      <ul class="es-navbar__actions">{theme_menu()}<li><a class="es-navbar__link" href="catalogue.html#catalogue-sections">Tous les composants</a></li></ul>
    </div>
  </div>
</nav>
<div class="es-navbar__spacer" id="doc-shell-offset" aria-hidden="true"></div>
{END}'''
def footer():
    return f'''{FSTART}
<footer class="es-demo-footer"><span>⋞Galactic-Shrine⋟ · EnderStyle · documentation locale</span><span><a href="catalogue.html">Catalogue</a> · <a href="syntax.html">Coloration syntaxique</a></span></footer>
{FEND}'''
def base_styles(source):
    source=source.replace(CSS+"\n","").replace(CSS,"").replace(PREF+"\n","").replace(PREF,"")
    source=source.replace("<head>","<head>"+PREF+"\n",1)
    source=source.replace("</head>",CSS+"\n</head>",1)
    def body(match):
        tag=match.group(0)
        if re.search(r'\bclass="[^"]*"',tag):
            tag=re.sub(r'\bclass="([^"]*)"',lambda x:'class="'+ " ".join(dict.fromkeys((x.group(1)+" es-surface es-demo-page").split()))+'"',tag,count=1)
        else:tag=tag[:-1]+' class="es-surface es-demo-page">'
        return tag
    return re.sub(r"<body(?:\s[^>]*)?>",body,source,count=1)
def strip_markers(source):
    for a,b in [(START,END),(FSTART,FEND)]:
        source=re.sub(re.escape(a)+r".*?"+re.escape(b)+r"\n?","",source,flags=re.S)
    return source
def apply_shell(source,page):
    source=base_styles(remove_global_theme(strip_markers(strip_layout(source))))
    body=re.search(r"<body(?:\s[^>]*)?>",source)
    if body is None:raise ValueError("No body: "+page)
    at=body.end()
    # Existing utility demo skip link stays first in DOM.
    skip=re.match(r'\s*<a id="skip-link"[^>]*>.*?</a>',source[at:],re.S)
    if skip:at+=skip.end()
    source=source[:at]+"\n"+common_nav(page)+"\n"+source[at:].lstrip("\r\n")
    return apply_layout(source.replace("</body>",footer()+"\n</body>",1),page)
def special_nav(source,edge=False):
    source=base_styles(remove_global_theme(strip_markers(strip_layout(source))))
    source=re.sub(r'<li data-es-demo-theme>.*?</li>','',source,flags=re.S)
    if edge:
        source=source.replace('<!-- es-demo-theme-actions -->','')
        source=re.sub(r'<ul class="es-navbar__actions" data-es-demo-theme-actions>.*?</ul>','',source,flags=re.S)
        at=source.index('</ul>',source.index('id="edge-top-panel"'))+len('</ul>')
        source=source[:at]+'<ul class="es-navbar__actions" data-es-demo-theme-actions>'+theme_menu()+'</ul>'+source[at:]
    else:
        source=source.replace('<ul class="es-navbar__actions">','<ul class="es-navbar__actions">'+theme_menu(),1)
    # Preserve the actual interactive navbar(s) that these dedicated pages demonstrate.
    source=source.replace('class="es-navbar es-navbar--fixed" data-es-navbar data-es-navbar-spacer="navbar-offset"','class="es-navbar es-navbar--fixed es-navbar--expand-xl es-demo-navbar" data-es-navbar data-es-navbar-spacer="navbar-offset"')
    source=source.replace('class="es-navbar es-navbar--fixed es-demo-navbar" data-es-navbar data-es-navbar-spacer="navbar-offset"','class="es-navbar es-navbar--fixed es-navbar--expand-xl es-demo-navbar" data-es-navbar data-es-navbar-spacer="navbar-offset"')
    source=source.replace('id="edge-top-nav"', 'id="edge-top-nav"')  # no second fixed header
    if 'data-es-demo-link="catalogue"' not in source:
        anchor='<li data-es-demo-link="catalogue"><a class="es-navbar__link" href="catalogue.html">Catalogue</a></li><li data-es-demo-link="syntax"><a class="es-navbar__link" href="syntax.html">Syntaxe</a></li>'
        source=source.replace('<ul class="es-navbar__links">','<ul class="es-navbar__links">'+anchor,1)
    if not edge:return apply_layout(source.replace("</body>",footer()+"\n</body>",1),"navbar.html")
    return apply_layout(source.replace('<div class="es-navbar__spacer" id="edge-bottom-spacer"',footer()+'\n<div class="es-navbar__spacer" id="edge-bottom-spacer"',1),"navbar-edges.html")
def write_struct(path,source,check=False):
    data=source.encode("utf-8")
    if check:
        if path.read_bytes()!=data:raise RuntimeError(str(path)+" differs")
    elif not path.exists() or path.read_bytes()!=data:path.write_bytes(data)
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");args=parser.parse_args()
    for name in NORMAL:
        target=DEMO/name
        write_struct(target,apply_shell(target.read_text(encoding="utf-8-sig"),name),args.check)
    for name in ("navbar.html","navbar-edges.html"):
        target=DEMO/name;write_struct(target,special_nav(target.read_text(encoding="utf-8-sig"),name=="navbar-edges.html"),args.check)
    write_struct(DEMO/"Odyssey"/"shell-nav.odyssey",common_nav("odyssey.html")+"\n",args.check)
    write_struct(DEMO/"Odyssey"/"shell-footer.odyssey",footer()+"\n",args.check)
    base=DEMO/"Odyssey"/"base.odyssey"
    write_struct(base,apply_layout(base.read_text(encoding="utf-8-sig"),"odyssey.html"),args.check)
    target=DEMO/"odyssey.html"
    write_struct(target,apply_layout(target.read_text(encoding="utf-8-sig"),"odyssey.html"),args.check)
    generate_search(args.check)
    print("Gabarit documentaire : pages hors index et template Odyssey.")
