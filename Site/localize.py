"""Static, offline EnderStyle language packs. The markup and code samples remain shared."""
from html.parser import HTMLParser
from html import escape, unescape
from pathlib import Path
import hashlib, json, re

SITE=Path(__file__).resolve().parent
LOCALES=SITE/'Locales'
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
EXCLUDED={'script','style','pre','code','svg','textarea'}
SAMPLE_CLASSES={'doc-preview','gallery-preview','es-example-preview','es-site-language','es-site-version'}
ATTRS={'aria-label','title','placeholder','alt','data-doc-category'}

def key(text):return 'text.'+hashlib.sha256(text.encode()).hexdigest()[:20]

def read_pack(lang):
    p=LOCALES/f'EnderSite.{lang}.json'
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}

def save_pack(lang,data):
    LOCALES.mkdir(exist_ok=True)
    (LOCALES/f'EnderSite.{lang}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf-8',newline='\n')

class Localizer(HTMLParser):
    def __init__(self,pack=None,language='fr'):
        super().__init__(convert_charrefs=True);self.pack=pack or {};self.language=language;self.strings={};self.missing=set();self.stack=[];self.out=[]
    def translate(self,text):
        value=text.strip()
        if not value or not any(c.isalpha() for c in value):return text
        k=key(value);self.strings[k]=value
        if self.language!='fr' and k not in self.pack:self.missing.add(k)
        translation=self.pack.get(k,value)
        return text[:len(text)-len(text.lstrip())]+translation+text[len(text.rstrip()):]
    def handle_starttag(self,tag,attrs):
        attr=dict(attrs);classes=set((attr.get('class') or '').split());parent_skip=any(x[1] for x in self.stack);skip=parent_skip or tag in EXCLUDED or bool(classes&SAMPLE_CLASSES) or attr.get('aria-hidden')=='true'
        raw=self.get_starttag_text()
        if self.language!='fr':
            def replace(m):
                name,q,val=m.group(1,2,3);v=unescape(val)
                if tag=='html' and name=='lang':v=self.language
                elif name in ('href','src','poster') and re.match(r'^(?:\./)?(?:Assets|Dist)/',v):
                    v='../'+v.removeprefix('./')
                    if v.endswith('/EnderDocSearch.index.js'):v=v.replace('.index.js','.index.en.js')
                elif name=='href' and v=='LICENSE.txt':v='../LICENSE.txt'
                elif name=='srcdoc':
                    v=v.replace('\"./Dist/','\"../Dist/').replace('\"Assets/','\"../Assets/')
                elif name in ATTRS and not parent_skip and (not skip or tag=='textarea'):v=self.translate(v)
                else:return m.group(0)
                return name+'='+q+escape(v,quote=True)+q
            raw=re.sub(r'([\w:-]+)=([\"\'])(.*?)\2',replace,raw,flags=re.S)
            if classes&SAMPLE_CLASSES and not any(x[1] for x in self.stack):raw=raw[:-1]+' lang="fr">'
        elif not parent_skip and (not skip or tag=='textarea'):
            for k,v in attrs:
                if k in ATTRS and v:self.translate(v)
        self.out.append(raw)
        if tag not in VOID:self.stack.append((tag,skip))
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if self.stack and self.stack[-1][0]==tag:self.stack.pop()
    def handle_endtag(self,tag):
        self.out.append(f'</{tag}>')
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:self.stack=self.stack[:i];break
    def handle_data(self,data):
        if self.stack and self.stack[-1][0] in ('script','style'):self.out.append(data);return
        if not any(x[1] for x in self.stack):data=self.translate(data)
        self.out.append(escape(data,quote=False))
    def handle_comment(self,data):self.out.append('<!--'+data+'-->')
    def handle_decl(self,decl):self.out.append('<!'+decl+'>')
    def handle_pi(self,data):self.out.append('<?'+data+'>')

def collect(files):
    strings={}
    for name,data in files.items():
        if not name.endswith('.html') or '/' in name:continue
        parser=Localizer();parser.feed(data.decode('utf-8'));strings.update(parser.strings)
    return strings

def apply_languages(files,write):
    fr=read_pack('fr');en=read_pack('en');strings=collect(files)
    if not fr or not en:return
    pages=[n for n in files if n.endswith('.html') and '/' not in n]
    records=json.loads(files['Assets/EnderDocSearch.index.js'].decode().split(' = ',1)[1].strip().removesuffix(';'))
    def tr(value):return en.get(key(value),value)
    for name in pages:
        source=files[name].decode('utf-8');parser=Localizer(en,'en');parser.feed(source);translated=''.join(parser.out)
        translated=re.sub(r'(<script type="importmap">)(.*?)(</script>)',lambda m:m.group(1)+m.group(2).replace('./Dist/','../Dist/')+m.group(3),translated,flags=re.S)
        if parser.missing:
            notice='<p class="es-alert es-alert--warning es-site-translation-notice" role="status">English translation in progress. Some content is still in French.</p>'
            translated=re.sub(r'(<main\b[^>]*>)',lambda m:m.group(1)+notice,translated,count=1)
        def selector(language,other):
            label='Langue' if language=='fr' else 'Language'
            fr_href=name if language=='fr' else '../'+name
            en_href='en/'+name if language=='fr' else name
            return (f'<li class="es-site-language"><details class="es-dropdown es-site-language-menu" data-es-dropdown><summary aria-label="{label}" title="{label}">{language.upper()}</summary><div class="es-dropdown__panel"><a class="es-dropdown__item" lang="fr" hreflang="fr" href="{fr_href}"'+(' aria-current="page"' if language=='fr' else '')+'>Français</a><a class="es-dropdown__item" lang="en" hreflang="en" href="'+en_href+'"'+(' aria-current="page"' if language=='en' else '')+'>English</a></div></details></li>')
        # Do not add a real navigation control to the autonomous demo pages.
        for lang,html in [('fr',source),('en',translated)]:
            if 'id="doc-shell-navbar"' in html:
                html=re.sub(r'(<ul class="es-navbar__actions">)',lambda m:m.group(1)+selector(lang,'en' if lang=='fr' else 'fr'),html,count=1)
                alternate=('en/'+name) if lang=='fr' else '../'+name
                html=html.replace('</head>',f'<link rel="alternate" hreflang="'+('en' if lang=='fr' else 'fr')+f'" href="{alternate}"></head>',1)
            if lang=='fr':files[name]=html.encode('utf-8')
            else:write(files,'en/'+name,html)
    # Search uses the rendered English titles, including compound headings with badges.
    def plain(markup):return " ".join(unescape(re.sub(r'<[^>]+>','',markup)).split())
    localized=[]
    for r in records:
        html=files['en/'+r['href']].decode('utf-8')
        main=re.search(r'<main\b[^>]*>.*?</main>',html,re.S).group(0)
        h1=re.search(r'<h1\b[^>]*>(.*?)</h1>',main,re.S)
        page_title=plain(h1.group(1)) if h1 else tr(r['page'])
        title=tr(r['title'])
        if r.get('flagCode'):page_title=tr('Drapeaux')
        elif r.get('anchor'):
            h=re.search(r'<h([123])\b[^>]*\bid="'+re.escape(r['anchor'])+r'"[^>]*>(.*?)</h\1>',main,re.S)
            if h:title=plain(h.group(2))
        elif not r.get('heading'):title=page_title
        localized.append({**r,'title':title,'page':page_title})
    write(files,'Assets/EnderDocSearch.index.en.js','globalThis.EnderDocSearchIndex = '+json.dumps(localized,ensure_ascii=False,separators=(',',':'))+';\n')
    return strings, set(strings)-set(en)

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--extract',action='store_true');p.add_argument('--strict',action='store_true');args=p.parse_args()
    files={f.name:f.read_bytes() for f in (SITE/'Public').glob('*.html')};strings=collect(files)
    if args.extract:save_pack('fr',strings)
    missing=set(strings)-set(read_pack('en'))
    print(f'{len(strings)} translation keys, {len(missing)} pending')
    if args.strict and (missing or read_pack('fr')!=strings or set(read_pack('en'))!=set(strings)):raise SystemExit('Incomplete or stale language packs')
