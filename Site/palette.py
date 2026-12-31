"""Render the actual Sass-compiled palette; no separate list of color values."""
import re
from html import escape

STYLE = """<style>.doc-palette-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:1rem}.doc-palette-family{min-width:0;border:1px solid var(--Es-Theme-Border);border-radius:.5rem;overflow:hidden}.doc-palette-family h3{margin:0;padding:.6rem .7rem}.doc-palette-swatch{display:grid;grid-template-columns:1fr auto;gap:.2rem .4rem;padding:.45rem .55rem;font-size:.86rem;line-height:1.35}.doc-palette-swatch code{grid-column:1/-1;color:inherit;background:transparent;padding:0;overflow-wrap:anywhere;font-size:.75rem}.doc-palette-swatch .doc-palette-contrast{grid-column:1/-1;display:flex;justify-content:space-between;gap:.25rem;font-size:.75rem}.doc-palette-swatch strong{font-variant-numeric:tabular-nums}.doc-palette-family h3 code{color:inherit;background:none}</style>"""

def luminance(rgb):
    def linear(channel):
        x=channel/255
        return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return sum(weight*linear(value) for weight,value in zip((.2126,.7152,.0722),rgb))

def section(css):
    families={}
    for name,stop,r,g,b in re.findall(r'--Es-Color-([A-Za-z][A-Za-z0-9-]*)-([0-9]{3}):\s*rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\);',css):
        if name.startswith(('Grays','Html','Alfa-')):continue
        families.setdefault(name,{})[stop]=(int(r),int(g),int(b))
    if not families or any('500' not in values for values in families.values()):raise ValueError('Compiled palette missing base colors')
    cards=[]
    for name,values in families.items():
        samples=[]
        for stop,rgb in sorted(values.items()):
            el=f'--Es-Color-{name}-{stop}'; hexa='#'+''.join(f'{v:02X}' for v in rgb)
            lum=luminance(rgb); black=(lum+.05)/.05; white=1.05/(lum+.05); text='#000' if black>=white else '#fff'
            samples.append(f'<div class="doc-palette-swatch" data-palette-token="{el}" style="background:var({el});color:{text}"><strong>{stop}</strong><strong><code>{hexa}</code></strong><code>{el}</code><span class="doc-palette-contrast"><code>#000 {black:.2f}:1</code><code>#FFF {white:.2f}:1</code></span></div>')
        cards.append(f'<article class="doc-palette-family"><h3><code>{escape(name)}</code></h3>'+''.join(samples)+'</article>')
    css_example='.my-panel {\n  background: var(--Es-Color-Blue-100);\n  color: var(--Es-Color-Blue-900);\n}'
    sass_example='@use "EnderStyle" with (\n  $config-palette-colors: ("Blue": #2463eb, "Slate": #60758d)\n);'
    def sample(key,language,example):
        return f'<pre class="es-code-block"><code id="{key}" data-es-language="{language}">{escape(example)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="{key}" hidden>Copier le code</button><span role="status" aria-live="polite"></span>'
    return '<section class="doc-card es-p-4" id="sass-palette"><h2>Nuancier Sass</h2><p>Les nuances sont générées depuis les couleurs de base du framework. Les niveaux 500 correspondent aux couleurs de référence ; les autres sont des mélanges avec le blanc ou le noir.</p><p>Chaque échantillon indique sa variable CSS, sa valeur hexadécimale et les rapports de contraste avec le noir et le blanc.</p><div class="doc-palette-grid">'+''.join(cards)+'</div><h3>Utilisation dans le CSS</h3>'+sample('palette-css','css',css_example)+'<h3>Personnalisation du nuancier</h3><p>Modifiez ou ajoutez les couleurs via la configuration Sass et recompilez. Les nuances et les valeurs CSS sont calculées automatiquement. Utilisez ensuite les couleurs selon les besoins du projet ou dans le configurateur.</p>'+sample('palette-scss','scss',sass_example)+'</section>'
