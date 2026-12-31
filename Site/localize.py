"""Static, offline EnderStyle language packs. The markup and code samples remain shared."""
from html.parser import HTMLParser
from html import escape, unescape
from pathlib import Path
import hashlib, json, re, sys

SITE=Path(__file__).resolve().parent
LOCALES=SITE/'Locales'
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
EXCLUDED={'script','style','pre','code','svg','textarea'}
DEMO_CLASSES={'doc-preview','gallery-preview','es-example-preview'}
SAMPLE_CLASSES=DEMO_CLASSES|{'es-site-language','es-site-version'}
ATTRS={'aria-label','title','placeholder','alt','data-doc-category','data-icon-label','data-icon-keywords'}
DEMO_ATTRS={'aria-description','aria-valuetext','aria-roledescription','aria-placeholder','aria-braillelabel','data-es-carousel-title','data-es-carousel-description','data-es-carousel-label','data-es-carousel-pause-label','data-es-carousel-play-label','data-es-copy-error','data-es-copy-fallback','data-es-copy-success','data-es-edit-empty-label','data-es-file-count','data-es-file-empty','data-es-file-remove-name','data-es-file-remove-label','data-es-message','data-es-password-empty','data-es-password-hide-label','data-es-password-show-label','data-es-password-strong','data-es-password-weak','data-es-password-fair','data-es-password-good','data-es-validation-label','data-es-reorder-message','data-es-reorder-invalid-message','data-es-repeat-added','data-es-repeat-removed','data-es-text-full','data-es-text-near','data-es-text-over','data-es-tag-duplicate','data-es-tag-limit','data-es-tag-minimum','data-es-tag-length','data-es-tag-total','data-es-tag-pending','data-es-tag-remove-label','data-es-tag-added','data-es-tag-removed','data-es-kanban-moved','data-es-kanban-full','data-es-kanban-unavailable','data-es-kanban-cancelled','data-es-kanban-reset','data-es-page-message','data-es-combobox-add','data-es-combobox-remove','data-es-combobox-empty','data-es-combobox-placeholder','data-es-combobox-selected','data-es-combobox-description','data-es-datepicker-invalid'}
# Native language names are intentional; the selector must identify the target language.
LANGUAGES={
    'fr':('Français','Langue',''),
    'en':('English','Language','English translation in progress. Some content is still in French.'),
    'es':('Español','Idioma','Traducción al español en curso. Parte del contenido aún está en francés.'),
    'pt':('Português','Idioma','Tradução para português em curso. Parte do conteúdo ainda está em francês.'),
    'it':('Italiano','Lingua',''),
    'ja':('日本語','言語',''),
    'de':('Deutsch','Sprache',''),
}

def key(text):return 'text.'+hashlib.sha256(text.encode()).hexdigest()[:20]

def read_pack(lang):
    p=LOCALES/f'EnderSite.{lang}.json'
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}

def save_pack(lang,data):
    LOCALES.mkdir(exist_ok=True)
    (LOCALES/f'EnderSite.{lang}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf-8',newline='\n')

class Localizer(HTMLParser):
    def __init__(self,pack=None,language='fr',examples=False,fragment=False):
        super().__init__(convert_charrefs=True);self.pack=pack or {};self.language=language;self.examples=examples;self.fragment=fragment;self.strings={};self.missing=set();self.stack=[];self.out=[]
    def localized_fragment(self,source,fragment=True):
        parser=Localizer(self.pack,self.language,examples=True,fragment=fragment)
        parser.feed(source);parser.close();self.strings.update(parser.strings);self.missing.update(parser.missing)
        return ''.join(parser.out)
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
        attr=dict(attrs);classes=set((attr.get('class') or '').split());parent_skip=any(x[1] for x in self.stack)
        skip_classes=SAMPLE_CLASSES-DEMO_CLASSES if self.examples else SAMPLE_CLASSES
        excluded=EXCLUDED-{'textarea'} if self.examples else EXCLUDED
        skip=parent_skip or tag in excluded or bool(classes&skip_classes) or attr.get('aria-hidden')=='true'
        html_code=self.examples and ((tag=='code' and attr.get('data-es-language')=='html') or (tag=='textarea' and 'readonly' in attr and (attr.get('id') or '').startswith('code-')))
        raw=self.get_starttag_text()
        attrs_to_translate=ATTRS|DEMO_ATTRS if self.examples else ATTRS
        if self.examples and ((tag=='input' and attr.get('type') in ('button','submit','reset')) or (tag=='option' and any(x[0]=='datalist' for x in self.stack))):attrs_to_translate=attrs_to_translate|{'value'}
        if self.language!='fr':
            def replace(m):
                name,q,val=m.group(1,2,3);v=unescape(val)
                if tag=='html' and name=='lang':v=self.language
                elif not self.fragment and name in ('href','src','poster') and re.match(r'^(?:\./)?(?:Assets|Dist)/',v):
                    v='../'+v.removeprefix('./')
                    if v.endswith('/EnderDocSearch.index.js'):v=v.replace('.index.js',f'.index.{self.language}.js')
                    elif self.language not in ('fr','en') and re.search(r'/Ender(?:Doc|Icon)Search\.fr\.js$',v):
                        # Keep English as fallback in the first script, and replace the second
                        # language dictionary with the selected locale.
                        v=v.replace('.fr.js',f'.{self.language}.js')
                elif not self.fragment and name=='href' and v=='LICENSE.txt':v='../LICENSE.txt'
                elif name=='srcdoc' and self.examples and not parent_skip:
                    v=self.localized_fragment(v,fragment=self.fragment)
                elif name=='srcdoc' and not self.fragment:
                    v=v.replace('\"./Dist/','\"../Dist/').replace('\"Assets/','\"../Assets/')
                elif name in attrs_to_translate and not parent_skip and (not skip or tag=='textarea'):v=self.translate(v)
                else:return m.group(0)
                return name+'='+q+escape(v,quote=True)+q
            raw=re.sub(r'([\w:-]+)=([\"\'])(.*?)\2',replace,raw,flags=re.S)
            if classes&skip_classes and not any(x[1] for x in self.stack) and 'lang' not in attr:raw=raw[:-1]+' lang="fr">'
        elif not parent_skip and (not skip or tag=='textarea'):
            for k,v in attrs:
                if k in attrs_to_translate and v:self.translate(v)
                elif self.examples and k=='srcdoc' and v:self.localized_fragment(v)
        self.out.append(raw)
        if tag not in VOID:self.stack.append((tag,skip,html_code))
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if self.stack and self.stack[-1][0]==tag:self.stack.pop()
    def handle_endtag(self,tag):
        self.out.append(f'</{tag}>')
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:self.stack=self.stack[:i];break
    def handle_data(self,data):
        if self.stack and self.stack[-1][0] in ('script','style'):self.out.append(data);return
        if self.examples and self.stack and self.stack[-1][2]:data=self.localized_fragment(data)
        elif not any(x[1] for x in self.stack):data=self.translate(data)
        self.out.append(escape(data,quote=False))
    def handle_comment(self,data):self.out.append('<!--'+data+'-->')
    def handle_decl(self,decl):self.out.append('<!'+decl+'>')
    def handle_pi(self,data):self.out.append('<?'+data+'>')

def collect(files,examples=False):
    strings={}
    for name,data in files.items():
        if not name.endswith('.html') or '/' in name:continue
        parser=Localizer(examples=examples);parser.feed(data.decode('utf-8'));strings.update(parser.strings)
    return strings

def localized_href(language,target,page):
    if target=='fr':return page if language=='fr' else '../'+page
    if language=='fr':return target+'/'+page
    if language==target:return page
    return '../'+target+'/'+page


def language_selector(language,page,available):
    label=LANGUAGES[language][1]+': '+LANGUAGES[language][0]
    flag_codes={'fr':'fr','en':'gb','es':'es','pt':'pt','it':'it','ja':'jp','de':'de'}
    prefix='' if language=='fr' else '../'
    def flag(target):
        return f'<img class="es-site-language-flag" src="{prefix}Dist/Images/Flags/4x3/{flag_codes[target]}.svg" width="24" height="18" alt="">'
    links=[]
    for target in available:
        href=localized_href(language,target,page)
        selected=' aria-current="page"' if target==language else ''
        links.append(f'<a class="es-dropdown__item" lang="{target}" hreflang="{target}" href="{escape(href,quote=True)}"{selected}>{flag(target)}<span>{LANGUAGES[target][0]}</span></a>')
    return f'<li class="es-site-language"><details class="es-dropdown es-site-language-menu" data-es-dropdown><summary aria-label="{escape(label,quote=True)}" title="{escape(label,quote=True)}">{flag(language)}</summary><div class="es-dropdown__panel">{"".join(links)}</div></details></li>'


def read_examples_pack(lang):
    p=LOCALES/f'EnderDemo.{lang}.json'
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}


def example_strings(files,strings=None):
    base=strings if strings is not None else collect(files)
    return {k:v for k,v in collect(files,examples=True).items() if k not in base}


def save_examples_pack(lang,data):
    (LOCALES/f'EnderDemo.{lang}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf-8',newline='\n')


def apply_languages(files,write):
    strings=collect(files)
    demo_strings=example_strings(files,strings)
    demo_packs={lang:read_examples_pack(lang) for lang in LANGUAGES if lang!='fr'}
    demos_complete={lang:set(demo_strings)==set(pack) and all(isinstance(v,str) and v.strip() for v in pack.values()) for lang,pack in demo_packs.items()}
    packs={lang:read_pack(lang) for lang in LANGUAGES if lang!='fr'}
    # An absent dictionary is not a language. During translation development,
    # do not publish a fake locale; the strict check rejects missing packs.
    incomplete={lang:set(strings)-{k for k,v in pack.items() if isinstance(v,str) and v.strip()} for lang,pack in packs.items()}
    available=['fr',*(lang for lang,pack in packs.items() if pack and not incomplete[lang] and (lang in ('en','es','pt') or demos_complete[lang]))]
    for lang,missing in incomplete.items():
        if missing:print(f'EnderStyle: {lang} has {len(missing)} pending translations',file=sys.stderr)
    pages=[n for n in files if n.endswith('.html') and '/' not in n]
    records=json.loads(files['Assets/EnderDocSearch.index.js'].decode().split(' = ',1)[1].strip().removesuffix(';'))
    for name in pages:
        source=files[name].decode('utf-8')
        for lang in available:
            html=source
            if lang!='fr':
                parser=Localizer({**packs[lang],**demo_packs[lang]},lang,examples=demos_complete[lang]);parser.feed(source);translated=''.join(parser.out)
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
                flag_terms={'en':'flag country','es':'bandera país','pt':'bandeira país','it':'bandiera paese','ja':'国旗 国 地域','de':'Flagge Land'}
                r={**r,'aliases':r.get('aliases','')+' '+flag_terms[lang]}
            elif r.get('anchor'):
                h=re.search(r'<h([123])\b[^>]*\bid="'+re.escape(r['anchor'])+r'"[^>]*>(.*?)</h\1>',main,re.S)
                if h:title=plain(h.group(2))
            elif not r.get('heading'):title=page_title
            if r.get("iconKeywords"):
                words=tr(r["iconKeywords"])
                r={**r,"aliases":r.get("aliases","").replace(r["iconKeywords"],words),"iconKeywords":words}
            localized.append({**r,'title':title,'page':page_title})
        write(files,f'Assets/EnderDocSearch.index.{lang}.js','globalThis.EnderDocSearchIndex = '+json.dumps(localized,ensure_ascii=False,separators=(',',':'))+';\n')
    return strings,incomplete


if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--extract',action='store_true');p.add_argument('--extract-demos',action='store_true');p.add_argument('--strict',action='store_true');args=p.parse_args()
    from build import build_files
    files=build_files(standalone=True)
    strings=collect(files)
    demos=example_strings(files,strings)
    if args.extract:save_pack('fr',strings)
    if args.extract or args.extract_demos:save_examples_pack('fr',demos)
    problems=[]
    if read_pack('fr')!=strings:problems.append('fr: stale source dictionary')
    if read_examples_pack('fr')!=demos:problems.append('fr: stale example dictionary')
    for lang in LANGUAGES:
        if lang=='fr':continue
        pack=read_pack(lang)
        missing=set(strings)-{k for k,v in pack.items() if isinstance(v,str) and v.strip()}
        stale=set(pack)-set(strings)
        print(f'{lang}: {len(strings)} translation keys, {len(missing)} pending, {len(stale)} stale')
        if missing or stale:problems.append(f'{lang}: {len(missing)} pending, {len(stale)} stale')
        demo_pack=read_examples_pack(lang)
        demo_missing=set(demos)-{k for k,v in demo_pack.items() if isinstance(v,str) and v.strip()}
        demo_stale=set(demo_pack)-set(demos)
        print(f'{lang}: {len(demos)} additional example keys, {len(demo_missing)} pending, {len(demo_stale)} stale')
        if demo_missing or demo_stale:problems.append(f'{lang} examples: {len(demo_missing)} pending, {len(demo_stale)} stale')
    if args.strict and problems:raise SystemExit('Incomplete or stale language packs: '+'; '.join(problems))
