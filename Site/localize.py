"""Static, offline EnderStyle language packs. The markup and code samples remain shared."""
from html.parser import HTMLParser
from html import escape, unescape
from pathlib import Path
import hashlib, json, re, sys

SITE=Path(__file__).resolve().parent
LOCALES=SITE/'Locales'
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
EXCLUDED={'script','style','pre','code','svg','textarea'}
SAMPLE_CLASSES={'doc-preview','gallery-preview','es-example-preview','es-site-language','es-site-version'}
ATTRS={'aria-label','title','placeholder','alt','data-doc-category','data-icon-label'}
# Native language names are intentional; the selector must identify the target language.
LANGUAGES={
    'fr':('Français','Langue',''),
    'en':('English','Language','English translation in progress. Some content is still in French.'),
    'es':('Español','Idioma','Traducción al español en curso. Parte del contenido aún está en francés.'),
    'pt':('Português','Idioma','Tradução para português em curso. Parte do conteúdo ainda está em francês.'),
}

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
        translation=self.pack.get(k)
        if not isinstance(translation,str) or not translation.strip():
            if self.language!='fr':self.missing.add(k)
            translation=value
        return text[:len(text)-len(text.lstrip())]+translation+text[len(text.rstrip()):]
    def handle_starttag(self,tag,attrs):
        attr=dict(attrs);classes=set((attr.get('class') or '').split());parent_skip=any(x[1] for x in self.stack);skip=parent_skip or tag in EXCLUDED or bool(classes&SAMPLE_CLASSES) or attr.get('aria-hidden')=='true'
        raw=self.get_starttag_text()
        attrs_to_translate=ATTRS
        if self.language!='fr':
            def replace(m):
                name,q,val=m.group(1,2,3);v=unescape(val)
                if tag=='html' and name=='lang':v=self.language
                elif name in ('href','src','poster') and re.match(r'^(?:\./)?(?:Assets|Dist)/',v):
                    v='../'+v.removeprefix('./')
                    if v.endswith('/EnderDocSearch.index.js'):v=v.replace('.index.js',f'.index.{self.language}.js')
                    elif self.language not in ('fr','en') and re.search(r'/Ender(?:Doc|Icon)Search\.fr\.js$',v):
                        # Keep English as fallback in the first script, and replace the second
                        # language dictionary with the selected locale.
                        v=v.replace('.fr.js',f'.{self.language}.js')
                elif name=='href' and v=='LICENSE.txt':v='../LICENSE.txt'
                elif name=='srcdoc':
                    v=v.replace('\"./Dist/','\"../Dist/').replace('\"Assets/','\"../Assets/')
                elif name in attrs_to_translate and not parent_skip and (not skip or tag=='textarea'):v=self.translate(v)
                else:return m.group(0)
                return name+'='+q+escape(v,quote=True)+q
            raw=re.sub(r'([\w:-]+)=([\"\'])(.*?)\2',replace,raw,flags=re.S)
            if classes&SAMPLE_CLASSES and not any(x[1] for x in self.stack) and 'lang' not in attr:raw=raw[:-1]+' lang="fr">'
        elif not parent_skip and (not skip or tag=='textarea'):
            for k,v in attrs:
                if k in attrs_to_translate and v:self.translate(v)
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

def localized_href(language,target,page):
    if target=='fr':return page if language=='fr' else '../'+page
    if language=='fr':return target+'/'+page
    if language==target:return page
    return '../'+target+'/'+page


def language_selector(language,page,available):
    label=LANGUAGES[language][1]+': '+LANGUAGES[language][0]
    flag_codes={'fr':'fr','en':'gb','es':'es','pt':'pt'}
    prefix='' if language=='fr' else '../'
    def flag(target):
        return f'<img class="es-site-language-flag" src="{prefix}Dist/Images/Flags/4x3/{flag_codes[target]}.svg" width="24" height="18" alt="">'
    links=[]
    for target in available:
        href=localized_href(language,target,page)
        selected=' aria-current="page"' if target==language else ''
        links.append(f'<a class="es-dropdown__item" lang="{target}" hreflang="{target}" href="{escape(href,quote=True)}"{selected}>{flag(target)}<span>{LANGUAGES[target][0]}</span></a>')
    return f'<li class="es-site-language"><details class="es-dropdown es-site-language-menu" data-es-dropdown><summary aria-label="{escape(label,quote=True)}" title="{escape(label,quote=True)}">{flag(language)}</summary><div class="es-dropdown__panel">{"".join(links)}</div></details></li>'


def apply_languages(files,write):
    strings=collect(files)
    packs={lang:read_pack(lang) for lang in LANGUAGES if lang!='fr'}
    # An absent dictionary is not a language. During translation development,
    # do not publish a fake locale; the strict check rejects missing packs.
    incomplete={lang:set(strings)-{k for k,v in pack.items() if isinstance(v,str) and v.strip()} for lang,pack in packs.items()}
    available=['fr',*(lang for lang,pack in packs.items() if pack and not incomplete[lang])]
    for lang,missing in incomplete.items():
        if missing:print(f'EnderStyle: {lang} has {len(missing)} pending translations',file=sys.stderr)
    pages=[n for n in files if n.endswith('.html') and '/' not in n]
    records=json.loads(files['Assets/EnderDocSearch.index.js'].decode().split(' = ',1)[1].strip().removesuffix(';'))
    for name in pages:
        source=files[name].decode('utf-8')
        for lang in available:
            html=source
            if lang!='fr':
                parser=Localizer(packs[lang],lang);parser.feed(source);translated=''.join(parser.out)
                html=re.sub(r'(<script type="importmap">)(.*?)(</script>)',lambda m:m.group(1)+m.group(2).replace('./Dist/','../Dist/')+m.group(3),translated,flags=re.S)
                if parser.missing:raise ValueError(f'Incomplete {lang} translation: {name}')
            # Do not add a real navigation control to the autonomous demo pages.
            if 'id="doc-shell-navbar"' in html:
                html=re.sub(r'(<ul class="es-navbar__actions">)',lambda m:m.group(1)+language_selector(lang,name,available),html,count=1)
                alternates=''.join(f'<link rel="alternate" hreflang="{target}" href="{escape(localized_href(lang,target,name),quote=True)}">' for target in available)
                html=html.replace('</head>',alternates+'</head>',1)
            if lang=='fr':files[name]=html.encode('utf-8')
            else:write(files,lang+'/'+name,html)
    # Search uses the rendered localized titles, including compound headings with badges.
    def plain(markup):return " ".join(unescape(re.sub(r'<[^>]+>','',markup)).split())
    for lang in available[1:]:
        def tr(value):return packs[lang].get(key(value),value)
        localized=[]
        for r in records:
            html=files[lang+'/'+r['href']].decode('utf-8')
            main=re.search(r'<main\b[^>]*>.*?</main>',html,re.S).group(0)
            h1=re.search(r'<h1\b[^>]*>(.*?)</h1>',main,re.S)
            page_title=plain(h1.group(1)) if h1 else tr(r['page'])
            title=tr(r['title'])
            if r.get('flagCode'):
                page_title=tr('Drapeaux')
                flag_terms={'en':'flag country','es':'bandera país','pt':'bandeira país'}
                r={**r,'aliases':r.get('aliases','')+' '+flag_terms[lang]}
            elif r.get('anchor'):
                h=re.search(r'<h([123])\b[^>]*\bid="'+re.escape(r['anchor'])+r'"[^>]*>(.*?)</h\1>',main,re.S)
                if h:title=plain(h.group(2))
            elif not r.get('heading'):title=page_title
            localized.append({**r,'title':title,'page':page_title})
        write(files,f'Assets/EnderDocSearch.index.{lang}.js','globalThis.EnderDocSearchIndex = '+json.dumps(localized,ensure_ascii=False,separators=(',',':'))+';\n')
    return strings,incomplete


if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--extract',action='store_true');p.add_argument('--strict',action='store_true');args=p.parse_args()
    from build import build_files
    strings=collect(build_files(standalone=True))
    if args.extract:save_pack('fr',strings)
    problems=[]
    if read_pack('fr')!=strings:problems.append('fr: stale source dictionary')
    for lang in LANGUAGES:
        if lang=='fr':continue
        pack=read_pack(lang)
        missing=set(strings)-{k for k,v in pack.items() if isinstance(v,str) and v.strip()}
        stale=set(pack)-set(strings)
        print(f'{lang}: {len(strings)} translation keys, {len(missing)} pending, {len(stale)} stale')
        if missing or stale:problems.append(f'{lang}: {len(missing)} pending, {len(stale)} stale')
    if args.strict and problems:raise SystemExit('Incomplete or stale language packs: '+'; '.join(problems))
