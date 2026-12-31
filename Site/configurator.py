"""Build the configurator's public, deterministic inputs from the packaged sources."""
from pathlib import Path
import json,re

def encoded(value):
    return (json.dumps(value,ensure_ascii=False,separators=(",",":"))+"\n").encode("utf-8")

def assets(root):
    root=Path(root)
    src=root/"Src"
    scss=src/"Scss"
    dist=root/"Dist"
    modules=json.loads((root/"Site/configurator-modules.json").read_text(encoding="utf-8"))
    canonical=(scss/"EnderStyle.scss").read_text(encoding="utf-8-sig")
    matches=list(re.finditer(r'^@use "([^"]+)"[^\n]*;',canonical,re.M))
    ordered=["Layout/Grid"]+[match.group(1) for match in matches if match.group(1)!="Mixins/Banner"]
    core=["Configuration/Colors","Configuration/Colors-Map","Configuration/Variables","root","Body","Theme/Tokens","Theme/VisualStyles","Theme/ForcedColors"]
    css=[item for group in modules for item in group["css"]]
    if len(css)!=len(set(css)) or set(css)|set(core)!=set(ordered) or set(css)&set(core):
        raise ValueError(f"Unclassified Sass entry: {set(ordered)^ (set(css)|set(core))}")
    aggregate=(dist/"Js/Modules/EnderStyle.mjs").read_text(encoding="utf-8-sig")
    javascript=re.findall(r"export \{ default as (\w+) \} from '\./\1\.mjs';",aggregate)
    selected_js=[name for group in modules for name in group["js"]]
    if len(selected_js)!=len(set(selected_js)) or set(selected_js)!=set(javascript):
        raise ValueError(f"Unclassified JS module: {set(selected_js)^set(javascript)}")
    ids={group["id"] for group in modules}
    if len(ids)!=len(modules) or any(set(g["requires"])-ids for g in modules):
        raise ValueError("Invalid configurator dependencies")
    if any(not re.fullmatch(r"\.es-[a-z0-9-]+",selector) for group in modules for selector in group.get("visualSelectors",[])):
        raise ValueError("Invalid visual component selector")
    pages=json.loads((root/"Site/site.json").read_text(encoding="utf-8"))["pages"]+list(json.loads((root/"Site/pages.json").read_text(encoding="utf-8")))
    if any(group["page"] not in pages for group in modules):
        raise ValueError("Invalid configurator guide reference")
    sources={p.relative_to(scss).as_posix():p.read_text(encoding="utf-8-sig") for p in sorted(scss.rglob("*.scss")) if p.is_file() and not p.is_symlink()}
    def options(path,prefix):
        return [dict(name=prefix+m.group(1),value=m.group(2).strip()) for m in re.finditer(r"(?m)^\$([a-zA-Z0-9_-]+)\s*:\s*([^;]+?)\s*!default\s*;",sources[path])]
    all_options=[item for path in sorted(sources) if path.startswith("Configuration/Variables/") for item in options(path,"config-")]+options("Layout/_Grid.scss","grid-")
    # Resolve each component's public Sass inputs from its own stylesheets and dependencies.
    # The global inventory remains canonical and both UI paths edit the same values.
    registry={g["id"]:g for g in modules}
    known={item["name"] for item in all_options}
    def group_options(group,visited=None):
        visited=set() if visited is None else visited
        if group["id"] in visited:return set()
        visited.add(group["id"]); found=set()
        for stylesheet in group["css"]:
            path=Path(stylesheet); direct=path.as_posix()+".scss"; partial=(path.parent/("_"+path.name+".scss")).as_posix()
            source=sources.get(direct,sources.get(partial,"")); assert source,stylesheet
            for name in re.findall(r"\$([a-zA-Z0-9_-]+)",source):
                prefix="grid-" if stylesheet=="Layout/Grid" else "config-"
                if prefix+name in known:found.add(prefix+name)
            if stylesheet=="Layout/Grid":found.update(k for k in known if k.startswith("grid-"))
        for dependency in group["requires"]:found.update(group_options(registry[dependency],visited))
        return found
    for group in modules:group["sassOptions"]=sorted(group_options(group))
    # Zones are derived from component source selectors, with explicit semantic table regions.
    zone_suffixes={"header":("header","title","trigger","summary"),"body":("body","content","panel","description"),"footer":("footer",),"controls":("actions","controls"),"items":("item","column","row")}
    for group in modules:
        zones={"self":group.get("visualSelectors",[])} if group.get("visualSelectors") else {}
        names=set()
        for stylesheet in group["css"]:
            path=Path(stylesheet);source=sources.get(path.as_posix()+".scss",sources.get((path.parent/("_"+path.name+".scss")).as_posix(),""))
            names.update(re.findall(r"\.es-[a-z0-9-]+__[a-z0-9-]+\b",source))
        for zone,suffixes in zone_suffixes.items():
            found=sorted(n for n in names if n.split("__",1)[1] in suffixes)
            if found:zones[zone]=found
        if group["id"]=="Table":zones.update({"header":[".es-table > thead > tr > *"],"body":[".es-table > tbody > tr > *"],"footer":[".es-table > tfoot > tr > *"]})
        # Avoid applying a color twice to titles inside explicitly colored structural zones.
        for zone,values in list(zones.items()):
            structural=[n for n in values if n.endswith(("__header","__body","__content","__footer","__panel","__trigger"))]
            if structural:zones[zone]=structural
        group["visualZones"]=zones

    flags=dist/"Images/Flags"
    rect={p.stem for p in (flags/"4x3").glob("*.svg")}
    square={p.stem for p in (flags/"1x1").glob("*.svg")}
    if rect!=square:raise ValueError("Flag ratios do not match")
    def listing(path,extensions):
        directory=dist/path
        return [p.relative_to(root).as_posix() for p in sorted(directory.rglob("*")) if p.is_file() and p.suffix.lower() in extensions]
    icons=listing("Images/Icons",(".svg",))
    brands=listing("Images/Brands",(".svg",))
    # Derive the exact default palette values from the authoritative Sass source.
    tokens=sources["Theme/_Tokens.scss"]
    def palette(text):
        def normalize(value):return "#"+"".join(c*2 for c in value[1:]) if len(value)==4 else value
        return {key:normalize(value) for key,value in re.findall(r"Theme-([A-Za-z-]+):\s*(#[0-9a-fA-F]{3,6});",text)}
    light=palette(tokens.split("@mixin light",1)[1].split("@mixin dark",1)[0])
    dark=palette(tokens.split("@mixin dark",1)[1].split(":root,",1)[0])
    ender={**dark,**palette(tokens.split('[data-es-theme="ender"]',1)[1].split("@media",1)[0])}
    if len(light)!=21 or set(light)!=set(dark) or set(light)!=set(ender):raise ValueError("Invalid theme palette inventory")
    manifest={
        "themePalettes":{"light":light,"dark":dark,"ender":ender},
        "version":json.loads((root/"package.json").read_text(encoding="utf-8"))["version"],
        "cssOrder":ordered,"coreCss":core,"jsOrder":javascript,"groups":modules,
        "options":all_options,"legacyTail":canonical[matches[-1].end():].strip(),
        "resources":{
            "flags":sorted(rect),
            "icons":icons,"brands":brands,
            "fonts":{"redistributable":False,"css":"Dist/Css/EnderStyle-ShrineSans.css","notice":"Dist/Fonts/ShrineSans/LICENSE.txt"},
            "notices":["LICENSE.txt","Dist/Images/Flags/LICENSE.flag-icons.txt","Dist/Images/Flags/ORIGIN.txt","Dist/Images/Brands/NOTICE.txt"]
        }
    }
    # Use the browser build of the exact installed Sass compiler, not a Node
    # adapter and not a network compiler. Preserve both upstream licenses.
    sass=root/"node_modules/sass"
    immutable=root/"node_modules/immutable"
    compiler=(sass/"sass.default.js").read_text(encoding="utf-8")
    if 'from "immutable"' not in compiler:raise ValueError("Sass browser entry changed")
    result={
        "manifest.json":encoded(manifest),
        "sass-sources.json":encoded(sources),
        "classic-sources.json":encoded({name:(src/"Js"/(name+".js")).read_text(encoding="utf-8-sig") for name in javascript}),
        "vendor/sass.default.js":compiler.replace('from "immutable"','from "./immutable.es.js"',1).encode("utf-8"),
        "vendor/sass.dart.js":(sass/"sass.dart.js").read_bytes(),
        "vendor/immutable.es.js":(immutable/"dist/immutable.es.js").read_bytes(),
        "vendor/LICENSE.sass.txt":(sass/"LICENSE").read_bytes(),
        "vendor/LICENSE.immutable.txt":(immutable/"LICENSE").read_bytes()
    }
    # Bulk text resources prevent thousands of HTTP requests on complete exports.
    for name, paths in {"flags": listing("Images/Flags",(".svg",)), "icons": icons, "brands": brands}.items():
        result[name+"-assets.json"]=encoded({path:(root/path).read_bytes().decode("utf-8") for path in paths})
    directory=root/"Site/Assets/configurator"
    for path in sorted([*directory.glob("*.mjs"),*directory.glob("*.css")]):
        result[path.name]=path.read_bytes()
    return {"Assets/configurator/"+name:data for name,data in result.items()}
