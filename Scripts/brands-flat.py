"""Deterministic monochrome adaptations of licensed brand vectors; no Bootstrap artwork."""
from pathlib import Path
from html import escape
import xml.etree.ElementTree as ET
import hashlib,json,re,argparse
ROOT=Path(__file__).resolve().parents[1]
BRANDS=ROOT/'Src/Icons/Brands'; FLAT=BRANDS/'Flat'
MANIFEST=json.loads((BRANDS/'catalogue.json').read_text(encoding='utf-8'))
GEOMETRY={'path':('d','transform','fill-rule','clip-rule'),'rect':('x','y','width','height','rx','ry','transform'),'circle':('cx','cy','r','transform'),'ellipse':('cx','cy','rx','ry','transform'),'polygon':('points','transform'),'polyline':('points','transform')}
DIRECT={'git','godot'}
COLORS={'android':{'#34a853':'white','#202124':'black'},'css':{'#639':'white','#fff':'black'},'html5':{'#e34f26':'white','#ef652a':'white','#ebebeb':'black','#fff':'black'},'javascript':{'#f7df1e':'white','#000000':'black'},'php':{'#777bb3':'white','#000000':'black','#ffffff':'white'},'yarn':{'.st0':'white','.st1':'black'}}
GODOT_SOURCE='https://godotengine.org/assets/press/icon_monochrome_light.svg'
def attr(name,value):return f' {name}="{escape(value,quote=True)}"'
def tag(e):return e.tag.rsplit('}',1)[-1]
def geometry(e,slug,direct):
    name=tag(e)
    if name in ('svg','g'):
        children=''.join(geometry(child,slug,direct) for child in e)
        return ('<g'+(attr('transform',e.get('transform')) if e.get('transform') else '')+'>'+children+'</g>') if name=='g' and children else children
    if name not in GEOMETRY:return ''
    if direct:paint='currentColor'
    else:
        style=e.get('style','');found=re.search(r'(?:^|;)fill:([^;]+)',style)
        color=(e.get('fill') or (found.group(1) if found else '') or ('.'+e.get('class') if e.get('class') else '#000000')).strip().lower()
        if slug=='php' and color.startswith('url(#'):paint='white'
        else:paint=COLORS[slug].get(color)
        if not paint:raise ValueError(f'Unmapped {slug}: {color}')
    return '<'+name+attr('fill',paint)+''.join(attr(k,e.get(k)) for k in GEOMETRY[name] if e.get(k) is not None)+'/>'
def vector(slug):
    source=BRANDS/'References'/'godot-monochrome.svg' if slug=='godot' else BRANDS/'Originals'/(slug+'.svg')
    tree=ET.fromstring(source.read_bytes());view=tree.get('viewBox')
    if view:x,y,w,h=map(float,view.split())
    else:x=y=0.;w=float(tree.get('width'));h=float(tree.get('height'))
    if min(w,h)<=0:raise ValueError(slug)
    s=22/max(w,h);tx=(24-w*s)/2-x*s;ty=(24-h*s)/2-y*s
    shape=geometry(tree,slug,slug in DIRECT)
    if not shape:raise ValueError(slug)
    if slug not in DIRECT:
        key='es-flat-'+slug+'-mask';rect=f'x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}"'
        shape=f'<defs><mask id="{key}" {rect} maskUnits="userSpaceOnUse" mask-type="luminance">{shape}</mask></defs><rect {rect} fill="currentColor" mask="url(#{key})"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g transform="translate({tx:.8g} {ty:.8g}) scale({s:.8g})">{shape}</g></svg>\n',source

def generate(check=False):
    if not check:FLAT.mkdir(exist_ok=True)
    def write(path,data):
        data=data.encode('utf-8') if isinstance(data,str) else data
        if check:
            if path.read_bytes()!=data:raise ValueError('Flat source differs: '+str(path))
        else:path.write_bytes(data)
    records=[];notice=['ENDERSTYLE — ADAPTATIONS MONOCHROMES DES MARQUES','Les géométries d’origine proviennent des titulaires ou de leurs projets explicitement licenciés ; aucun SVG Bootstrap Icons. Adaptation : peinture monochrome currentColor, mise à l’échelle centrée, évidements transparents lorsque nécessaires. Les licences et droits de marque restent ceux de chaque origine. Les images d’origine restent dans le catalogue Marques.','']
    for record in MANIFEST['assets']:
        slug=record['slug'];svg,source=vector(slug);filename=slug+'-flat.svg';asset=GODOT_SOURCE if slug=='godot' else record['assetUrl'];credit=f'{record["title"]} — {record["creator"]}; {record["license"]}: {record["licenseUrl"]}; original: {asset}; adapted to monochrome currentColor with transparent cut-outs.';credit += (' The Android robot is reproduced or modified from work created and shared by Google and used according to terms described in the Creative Commons 3.0 Attribution License. Android is a trademark of Google LLC.' if slug=='android' else '');credit += ('\n'+(BRANDS/'NOTICE.txt').read_text(encoding='utf-8').split('JavaScript — texte MIT original :',1)[1] if slug=='javascript' else '');svg=svg.replace('<g transform=', '<metadata>'+escape(credit)+'</metadata><g transform=',1);write(FLAT/filename,svg);records.append(dict(slug=slug,title=record['title'],file=filename,license=record['license'],licenseUrl=record['licenseUrl'],creator=record['creator'],source=asset,sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),sha256=hashlib.sha256(svg.encode()).hexdigest()));notice.extend([f'{filename} — {record["creator"]}, {record["license"]}',f'Licence : {record["licenseUrl"]}',f'Original : {asset}','Modification : adaptation monochrome et évidements ; aspect conservé.',''])
    notice.append('Android — mention exigée : The Android robot is reproduced or modified from work created and shared by Google and used according to terms described in the Creative Commons 3.0 Attribution License. Android is a trademark of Google LLC.')
    notice.append('JavaScript : la notice MIT intégrale figure également dans le NOTICE.txt parent. PHP : adaptation CC BY-SA 4.0, même licence que le logo original.')
    write(FLAT/'manifest.json',json.dumps(records,ensure_ascii=False,indent=2)+'\n');write(FLAT/'NOTICE.txt','\n'.join(notice)+'\n');print(len(records),'flat brand assets')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');generate(p.parse_args().check)
