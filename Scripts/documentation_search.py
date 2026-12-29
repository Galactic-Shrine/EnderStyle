"""Generate separate language assets and a local documentation index (no network)."""
from pathlib import Path
from html import unescape
import json, re
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'Src/Js/Documentation'
OUT=ROOT/'Demo/Assets'

def text(markup):
    return ' '.join(unescape(re.sub(r'<[^>]+>','',markup)).split())

def generate_search(check=False):
    def write(path,data):
        data=data.encode('utf-8') if isinstance(data,str) else data
        if check:
            if not path.exists() or path.read_bytes()!=data:raise RuntimeError('Stale '+str(path))
        elif not path.exists() or path.read_bytes()!=data:path.write_bytes(data)
    pack_count=0
    for module in ('EnderDocSearch','EnderIconSearch'):
        packs=sorted(SRC.glob(module+'.*.json'))
        fallback=json.loads((SRC/(module+'.en.json')).read_text(encoding='utf-8-sig'))
        for path in packs:
            locale=path.stem.split('.')[-1]
            if not re.fullmatch(r'[a-z]{2,3}(?:-[A-Za-z0-9]+)*',locale):raise ValueError(locale)
            data=json.loads(path.read_text(encoding='utf-8-sig'))
            if set(data)!=set(fallback) or any(not isinstance(v,str) or not v for v in data.values()):raise ValueError('Translation keys differ: '+locale)
            for k,v in data.items():
                if sorted(re.findall(r'\{(\w+)\}',v))!=sorted(re.findall(r'\{(\w+)\}',fallback[k])):raise ValueError('Translation parameters differ: '+locale+'/'+k)
            write(OUT/(path.stem+'.js'),'globalThis.'+module+'Locales ??= {};\nglobalThis.'+module+'Locales['+json.dumps(locale)+'] = '+json.dumps(data,ensure_ascii=False,sort_keys=True)+';\n')
            pack_count+=1
        write(OUT/(module+'.js'),(SRC/(module+'.js')).read_bytes())
    write(OUT/'standalone-demo.js',(SRC/'EnderDemo.js').read_bytes())
    write(OUT/'documentation.js',(SRC/'EnderDocToc.js').read_bytes())
    entries=[]
    for page in sorted((ROOT/'Demo').glob('*.html')):
        from standalone_demo import PAGES
        standalone_page=page.name in PAGES
        source=page.read_text(encoding='utf-8-sig')
        main=re.search(r'<main\b[^>]*>.*?</main>',source,re.S)
        if main is None:continue
        headings=re.findall(r'<h([123])\b[^>]*>(.*?)</h\1>',main.group(),re.S|re.I)
        title=re.search(r'<title>(.*?)</title>',source,re.S|re.I)
        label=text(title.group(1)).removeprefix('EnderStyle — ') if title else page.stem
        page_title=next((text(h) for level,h in headings if level=='1'),label)
        entries.append(dict(href=page.name,page=label,title=page_title,heading=False,aliases=page.stem))
        seen=set()
        for level,h in headings:
            value=text(h)
            if standalone_page or level=='1' or not value or value in seen or len(value)>130:continue
            seen.add(value)
            aliases={'key':'clé cle','search':'loupe recherche','lock':'cadenas','info':'information','home':'maison accueil','mail':'courrier email','user':'utilisateur'}.get(value,'') if page.name=='icons.html' else ''
            # Index cannot promise a deep link into the approved unchanged home page.
            entries.append(dict(href=page.name,page=label,title=value,heading=page.name!='index.html',aliases=aliases))
    write(OUT/'EnderDocSearch.index.js','globalThis.EnderDocSearchIndex = '+json.dumps(entries,ensure_ascii=False,separators=(',',':'))+';\n')
    print(f'Documentation search: {len(entries)} entries, {pack_count} language packs')

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');generate_search(parser.parse_args().check)
