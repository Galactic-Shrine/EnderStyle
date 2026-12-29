"""Keep real demo pages independent; only the explicit return link leaves the example."""
import re
from documentation_layout import strip_layout
RETURN='<p class="es-demo-return"><a href="examples.html" class="es-button es-button--secondary" data-es-demo-return>← Retour à EnderStyle</a></p>'
SCRIPT='<script defer src="Assets/standalone-demo.js" data-es-standalone-script></script>'
STYLE='<link rel="stylesheet" href="Assets/standalone-demo.css" data-es-standalone-style>'
PAGES=frozenset(('navbar.html','navbar-edges.html','navbar-top.html','navbar-bottom.html','construction-exemple.html','importmap-exemple.html'))

def standalone(source,page):
    if page not in PAGES:raise ValueError(page)
    source=strip_layout(source)
    source=re.sub(r'\n?'+re.escape(RETURN)+r'\n?', '',source)
    source=source.replace(SCRIPT+'\n','').replace(STYLE+'\n','')
    source=re.sub(r'<!-- es-demo-footer:start -->.*?<!-- es-demo-footer:end -->\n?','',source,flags=re.S)
    source=re.sub(r'<a\b[^>]*\bhref="[^"]+"[^>]*>',lambda m:re.sub(r'href="([^"]+)"',lambda a:a.group(0) if a.group(1).startswith('#') else 'href="#demo"',m.group(0),count=1),source)
    # All local examples share a single designated return with a fallback.
    source=re.sub(r'(<main\b[^>]*>)',lambda m:m.group(0)+'\n'+RETURN+'\n',source,count=1)
    source=source.replace('</head>',STYLE+'\n'+SCRIPT+'\n</head>',1)
    return source
