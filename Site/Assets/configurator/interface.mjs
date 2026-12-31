/*!
 * EnderStyle v1.0.0 interface
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
import { createArchive } from "./archive.mjs";
import { buildClassic, ManagedOptions, resolveSelection } from "./engine.mjs";
const Root = document.querySelector("[data-configurator]");
const Get = (Name) => Root.querySelector("[data-cfg-" + Name + "]");
const Message = (Name) => Root.querySelector('[data-message="' + Name + '"]').textContent;
const Site = new URL("../../", import.meta.url);
const LocaleSite = new URL("./", location.href);
const Input = (Name) =>
    fetch(new URL(Name, import.meta.url)).then((Response) => {
        if (!Response.ok) throw Error(Name);
        return Response.json();
    });
let Manifest,
    Sources,
    Classic,
    WorkerInstance,
    Configuration,
    Result,
    Version = 0,
    PreviewVersion = 0,
    Timer;
const GroupChecks = new Map(),
    ScriptChecks = new Map(),
    ResourceChecks = new Map(),
    CachedPages = new Map();
const ColorValues = {},
    CustomThemes = {},
    ComponentTones = {},
    VisualValues = {},
    SassOptions = new Map(),
    ComponentOptions = new Map();
const DisposeUrls = new Set();
let PaletteFocus = null;
let ActiveToneGroup = "",
    ActiveToneZone = "";
function Status(Name, Extra = "") {
    Get("status").textContent = Message(Name) + (Extra ? " · " + Extra : "");
}
function ChoiceControls() {
    for (const Control of Root.querySelectorAll("[data-cfg-choice]")) {
        Object.defineProperty(Control, "value", {
            get() {
                return Control.querySelector("input:checked")?.value ?? "";
            },
            set(Value) {
                for (const Radio of Control.querySelectorAll("input[type=radio]"))
                    Radio.checked = Radio.value === Value;
            },
        });
    }
}
function Option(Value, Label) {
    const Item = document.createElement("option");
    Item.value = Value;
    Item.textContent = Label;
    return Item;
}
function Check(Container, Name, Checked) {
    const Label = document.createElement("label"),
        Box = document.createElement("input");
    Box.type = "checkbox";
    Box.value = Name;
    Box.checked = Checked;
    Label.append(Box, document.createTextNode(Name));
    Container.append(Label);
    return Box;
}
function SetVisible(Checks, Query) {
    for (const [Name, Box] of Checks)
        Box.parentElement.hidden = !Box.parentElement.textContent.toLowerCase().includes(Query.toLowerCase());
}
function SelectChecks(Checks) {
    return [...Checks.entries()].filter(([, Box]) => Box.checked).map(([Name]) => Name);
}
function BuildResources(Name, Items) {
    const Host = Get(Name + "-list"),
        Search = document.createElement("input"),
        List = document.createElement("div"),
        Count = document.createElement("p");
    Search.type = "search";
    Search.className = "es-input";
    Search.placeholder = Message("search");
    Search.setAttribute("aria-label", Message("search"));
    List.className = "cfg-list";
    Host.append(Search, Count, List);
    const Checks = new Map();
    ResourceChecks.set(Name, Checks);
    for (const Item of Items) {
        const Box = Check(List, Item, false);
        Box.parentElement.lastChild.textContent = Item.split("/").at(-1);
        Checks.set(Item, Box);
    }
    function Update() {
        Count.textContent = Message("selected") + ": " + SelectChecks(Checks).length + " / " + Items.length;
    }
    Search.addEventListener("input", (Event) => {
        SetVisible(Checks, Event.target.value);
        Event.stopPropagation();
    });
    List.addEventListener("change", Update);
    Update();
}
function Chosen(Name) {
    const Mode = Get(Name).value;
    Get(Name + "-list").hidden = Mode !== "custom";
    return Mode === "custom" ? SelectChecks(ResourceChecks.get(Name)) : Mode === "all";
}
function BuildOptions() {
    const Host = Get("options"),
        Categories = new Map();
    for (const Entry of Manifest.options) {
        const Category = Entry.name.startsWith("grid-") ? "grid" : Entry.name.slice(7).split("-")[0];
        if (!Categories.has(Category)) {
            const Section = document.createElement("details"),
                Header = document.createElement("summary");
            Section.className = "cfg-sass-category";
            Header.textContent = "$" + Category + "-*";
            Section.append(Header);
            Host.append(Section);
            Categories.set(Category, Section);
        }
        const Label = document.createElement("label"),
            Name = document.createElement("code"),
            Field = document.createElement("input");
        Name.textContent = "$" + Entry.name.replace(/^(config|grid)-/, "");
        Field.type = "text";
        Field.className = "es-input";
        Field.placeholder = Entry.value;
        Field.dataset.option = Entry.name;
        Field.disabled = ManagedOptions.has(Entry.name) || Entry.name === "config-visual-default-style";
        if (Field.disabled) Field.value = Entry.value;
        Label.append(Name, Field);
        Categories.get(Category).append(Label);
        SassOptions.set(Entry.name, Field);
        Field.addEventListener("input", () => {
            const Mirror = ComponentOptions.get(Entry.name);
            if (Mirror) Mirror.value = Field.value;
        });
    }
    Get("option-search").addEventListener("input", (Event) => {
        for (const [Name, Field] of SassOptions)
            Field.parentElement.hidden = !Name.toLowerCase().includes(Event.target.value.toLowerCase());
        for (const Section of Categories.values()) {
            Section.hidden = !Section.querySelector("label:not([hidden])");
            if (Event.target.value && !Section.hidden) Section.open = true;
        }
        Event.stopPropagation();
    });
    Get("options-reset").addEventListener("click", () => {
        for (const Field of SassOptions.values()) if (!Field.disabled) Field.value = "";
        ShowComponentOptions();
        Compile();
    });
}
function ShowComponentOptions() {
    const Host = Get("component-options"),
        Group = Manifest.groups.find((Item) => Item.id === Get("visual-group").value);
    Host.replaceChildren();
    ComponentOptions.clear();
    const Options = (Group?.sassOptions ?? [])
        .map((Name) => [Name, SassOptions.get(Name)])
        .filter(([, Field]) => Field && !Field.disabled);
    if (!Options.length) {
        Host.textContent = Message("no-component-options");
        return;
    }
    for (const [Name, Source] of Options) {
        const Label = document.createElement("label"),
            Code = document.createElement("code"),
            Field = document.createElement("input");
        Code.textContent = "$" + Name.replace(/^(config|grid)-/, "");
        Field.type = "text";
        Field.className = "es-input";
        Field.placeholder = Source.placeholder;
        Field.value = Source.value;
        Field.dataset.componentOption = Name;
        Field.addEventListener("input", () => {
            Source.value = Field.value;
        });
        Label.append(Code, Field);
        Host.append(Label);
        ComponentOptions.set(Name, Field);
    }
}
function SaveVisual() {
    const Name = Get("visual-group").value;
    if (!Manifest.groups.find((Group) => Group.id === Name)?.visualSelectors?.length) return;
    const Choice = {};
    if (Get("visual-style").value) Choice.style = Get("visual-style").value;
    if (Get("visual-custom-accent").checked) {
        Choice.accent = Get("visual-accent").value;
        Choice.onAccent = Contrast(Choice.accent);
    }
    if (Get("visual-custom-panel").checked) {
        Choice.panel = Get("visual-panel").value;
        Choice.text = Contrast(Choice.panel);
    }
    if (Object.keys(Choice).length) VisualValues[Name] = Choice;
    else delete VisualValues[Name];
}
function LoadVisual() {
    const Name = Get("visual-group").value;
    const Enabled = !!Manifest.groups.find((Group) => Group.id === Name)?.visualSelectors?.length;
    for (const Control of Get("visual-style").querySelectorAll("input")) Control.disabled = !Enabled;
    for (const Key of [
        "visual-custom-accent",
        "visual-accent",
        "visual-custom-panel",
        "visual-panel",
        "visual-reset",
    ])
        Get(Key).disabled = !Enabled;
    const Choice = VisualValues[Name] ?? {};
    Get("visual-style").value = Choice.style ?? "";
    Get("visual-custom-accent").checked = !!Choice.accent;
    Get("visual-accent").value = Choice.accent ?? "#765cab";
    Get("visual-custom-panel").checked = !!Choice.panel;
    Get("visual-panel").value = Choice.panel ?? "#f2f2f5";
}
function ThemePalette(Name) {
    return CustomThemes[Name]?.palette ?? { ...Manifest.themePalettes[Name], ...ColorValues[Name] };
}
function SaveTheme() {
    const Name = Get("theme").value;
    const Palette = Object.fromEntries(
        [...Get("palette").querySelectorAll("[data-palette-token]")].map((Field) => [
            Field.dataset.paletteToken,
            Field.value,
        ]),
    );
    if (Object.hasOwn(CustomThemes, Name)) {
        CustomThemes[Name].palette = Palette;
        CustomThemes[Name].scheme = Get("theme-scheme").value;
    } else {
        const Changed = Object.fromEntries(
            Object.entries(Palette).filter(
                ([Token, Color]) => Color.toLowerCase() !== Manifest.themePalettes[Name][Token].toLowerCase(),
            ),
        );
        if (Object.keys(Changed).length) ColorValues[Name] = Changed;
        else delete ColorValues[Name];
    }
}
function LoadTheme() {
    const Name = Get("theme").value;
    const Palette = ThemePalette(Name);
    const Custom = Object.hasOwn(CustomThemes, Name);
    for (const Field of Get("palette").querySelectorAll("[data-palette-token]"))
        Field.value = Palette[Field.dataset.paletteToken];
    Get("theme-scheme-wrap").hidden = !Custom;
    Get("theme-id").hidden = !Custom;
    Get("theme-id").textContent = Custom ? 'data-es-theme="' + Name + '"' : "";
    Get("theme-remove").disabled = !Custom;
    if (Custom) Get("theme-scheme").value = CustomThemes[Name].scheme;
}
function AddTheme() {
    const Field = Get("theme-name");
    const Name = Field.value.trim();
    if (!Name || Name.length > 64) {
        Field.setCustomValidity(Message("theme-name-required"));
        Field.reportValidity();
        return;
    }
    Field.setCustomValidity("");
    SaveTheme();
    const Current = Get("theme").value;
    const Stem =
        Name.normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 60)
            .replace(/-+$/g, "") || "theme";
    let Id = "custom-" + Stem,
        Suffix = 1;
    while (Object.hasOwn(CustomThemes, Id)) Id = "custom-" + Stem + "-" + ++Suffix;
    CustomThemes[Id] = {
        name: Name,
        scheme: CustomThemes[Current]?.scheme ?? (Current === "light" ? "light" : "dark"),
        palette: structuredClone(ThemePalette(Current)),
    };
    const Label = document.createElement("label"),
        Radio = document.createElement("input");
    Radio.type = "radio";
    Radio.name = "cfg-theme";
    Radio.value = Id;
    Label.append(Radio, document.createTextNode(" " + Name));
    Get("theme").append(Label);
    Get("theme").value = Id;
    Field.value = "";
    LoadTheme();
    Compile();
}
function ReadTone(Prefix) {
    const Tone = Get(Prefix + "-tone").value,
        Mode = Get(Prefix + "-mode").value;
    Get(Prefix + "-tone-custom").hidden = Tone !== "custom";
    if (!Mode) return null;
    const Choice = { tone: Tone, mode: Mode };
    if (Tone === "custom") {
        Choice.color = Get(Prefix + "-tone-color").value;
        Choice.onColor = Get(Prefix + "-tone-on").value;
        Choice.surface = Get(Prefix + "-tone-surface").value;
    }
    return Choice;
}
function SaveZoneTone() {
    if (!ActiveToneGroup || !ActiveToneZone) return;
    const Choice = ReadTone("component");
    if (Choice) (ComponentTones[ActiveToneGroup] ??= {})[ActiveToneZone] = Choice;
    else if (ComponentTones[ActiveToneGroup]) {
        delete ComponentTones[ActiveToneGroup][ActiveToneZone];
        if (!Object.keys(ComponentTones[ActiveToneGroup]).length) delete ComponentTones[ActiveToneGroup];
    }
}
function LoadZoneTone() {
    const Choice = ComponentTones[ActiveToneGroup]?.[ActiveToneZone] ?? {};
    Get("component-tone").value = Choice.tone ?? "primary";
    Get("component-mode").value = Choice.mode ?? "";
    Get("component-tone-color").value = Choice.color ?? "#237c89";
    Get("component-tone-on").value = Choice.onColor ?? "#ffffff";
    Get("component-tone-surface").value = Choice.surface ?? "#dbf2f6";
    ReadTone("component");
}
function LoadToneZones() {
    const Group = Manifest.groups.find((Item) => Item.id === Get("visual-group").value);
    const Host = Get("tone-zone");
    Host.replaceChildren();
    ActiveToneGroup = Group?.id ?? "";
    const Zones = Object.keys(Group?.visualZones ?? {});
    Host.closest("details").hidden = !Zones.length;
    ActiveToneZone = Zones[0] ?? "";
    for (const Zone of Zones) {
        const Label = document.createElement("label"),
            Radio = document.createElement("input");
        Radio.type = "radio";
        Radio.name = "cfg-tone-zone";
        Radio.value = Zone;
        Label.append(Radio, document.createTextNode(" " + Message("tone-zone-" + Zone)));
        Host.append(Label);
    }
    Host.value = ActiveToneZone;
    LoadZoneTone();
}
function Snapshot() {
    SaveTheme();
    SaveVisual();
    SaveZoneTone();
    const Config = {
        globalTone: ReadTone("global"),
        componentTones: structuredClone(ComponentTones),
        componentVisuals: structuredClone(VisualValues),
        options: Object.fromEntries(
            [...SassOptions]
                .filter(([, Field]) => !Field.disabled && Field.value.trim())
                .map(([Name, Field]) => [Name, Field.value.trim()]),
        ),
        groups: SelectChecks(GroupChecks),
        style: Get("style").value,
        palettes: structuredClone(ColorValues),
        customThemes: structuredClone(CustomThemes),
        previewTheme: Get("theme").value,
        flags: Chosen("flags"),
        icons: Chosen("icons"),
        brands: Chosen("brands"),
        font: Get("font").checked,
        expanded: Get("expanded").checked,
        jsMode: Get("js-mode").value,
    };
    if (Get("independent").checked) Config.javascript = SelectChecks(ScriptChecks);
    else if (Config.jsMode !== "none") {
        const Included = new Set(resolveSelection(Manifest, Config).js);
        for (const [Name, Box] of ScriptChecks) Box.checked = Included.has(Name);
    }
    for (const Box of ScriptChecks.values()) Box.disabled = Config.jsMode === "none";
    Get("script-all").disabled = Get("script-none").disabled = Config.jsMode === "none";
    Get("script-count").textContent =
        Message("script-selected") +
        ": " +
        (Config.jsMode === "none" ? 0 : SelectChecks(ScriptChecks).length) +
        " / " +
        ScriptChecks.size;
    return Config;
}
function Contrast(Color) {
    const V = Color.slice(1)
        .match(/../g)
        .map((N) => parseInt(N, 16) / 255)
        .map((N) => (N <= 0.04045 ? N / 12.92 : ((N + 0.055) / 1.055) ** 2.4));
    return 0.2126 * V[0] + 0.7152 * V[1] + 0.0722 * V[2] > 0.179 ? "#000000" : "#ffffff";
}
function Compile() {
    clearTimeout(Timer);
    Result = null;
    Get("export").disabled = true;
    const Id = ++Version;
    Status("compiling");
    Timer = setTimeout(() => {
        try {
            Configuration = Snapshot();
            WorkerInstance.postMessage({
                id: Id,
                configuration: Configuration,
            });
        } catch (ErrorValue) {
            Status("error", ErrorValue.message);
        }
    }, 130);
}
function ResourceAllowed(Url, Selection) {
    if (Url.origin !== Site.origin || !Url.pathname.startsWith(Site.pathname)) return false;
    const Path = decodeURIComponent(Url.pathname.slice(Site.pathname.length));
    if (/^Dist\/Images\/(Icons|Flags|Brands)\//.test(Path)) return Selection.resources.includes(Path);
    return /^(Assets|Dist\/Images)\//.test(Path);
}
function Clean(Node, Base, Selection) {
    Node.querySelectorAll("script,link,meta,base,object,embed,iframe,style").forEach((Element) =>
        Element.remove(),
    );
    for (const Element of Node.querySelectorAll("*")) {
        if (Element.dataset.requires && !Selection.groups.includes(Element.dataset.requires)) {
            Element.remove();
            continue;
        }
        for (const Attribute of [...Element.attributes]) {
            if (
                /^on/i.test(Attribute.name) ||
                ["action", "formaction", "srcdoc", "srcset"].includes(Attribute.name)
            )
                Element.removeAttribute(Attribute.name);
            else if (["src", "href", "poster", "xlink:href"].includes(Attribute.name)) {
                if (Attribute.value.startsWith("#")) continue;
                const Url = new URL(Attribute.value, Base);
                if (ResourceAllowed(Url, Selection)) Element.setAttribute(Attribute.name, Url.href);
                else Element.removeAttribute(Attribute.name);
            }
        }
    }
    return Node;
}
async function Example(Group, Selection) {
    const Node = document.createElement("div");
    if (!Selection.groups.includes(Group.id)) {
        Node.textContent = Message("disabled");
        return Node;
    }
    if (Group.id === "Flags") {
        for (const Code of Selection.flags.slice(0, 10)) {
            const Flag = document.createElement("span");
            Flag.className = "es-flag es-flag-" + Code + " es-flag--square";
            Flag.style.cssText = "font-size:40px;margin:6px";
            Flag.setAttribute("aria-label", Code.toUpperCase());
            Node.append(Flag);
        }
        return Node;
    }
    if (Group.id === "Icon") {
        for (const Path of Selection.icons.filter((Path) => !Path.includes("sprite")).slice(0, 18)) {
            const Icon = document.createElement("img");
            Icon.src = new URL(Path, Site).href;
            Icon.width = Icon.height = 32;
            Icon.alt = Path.split("/").at(-1);
            Node.append(Icon);
        }
        if (!Node.children.length) Node.textContent = Message("missing");
        return Node;
    }
    const Url = new URL(Group.page, LocaleSite);
    if (!CachedPages.has(Url.href))
        CachedPages.set(
            Url.href,
            fetch(Url)
                .then((Response) => {
                    if (!Response.ok) throw Error(Group.page);
                    return Response.text();
                })
                .then((Html) => new DOMParser().parseFromString(Html, "text/html")),
        );
    const Document = await CachedPages.get(Url.href);
    const Candidates = [...Document.querySelectorAll(".doc-preview,.gallery-preview,.es-example-preview")];
    const Hints = {
        FormAdorn: "es-form-adorn",
        Groups: "es-input-group",
        Controls: "es-range",
        Stepper: "es-stepper",
        AdvancedInputs: "es-dropzone",
        ControlSizes: "es-control--xs",
        Breadcrumb: "es-breadcrumb",
        Spacing: "es-p-",
        Layout: "es-display",
        Feedback: "es-alert",
    };
    const Hint = Hints[Group.id];
    let Selected = Hint
        ? Candidates.find((Item) => Item.innerHTML.includes(Hint))
        : Candidates.find((Item) => {
              const Id = Group.id.replace(
                  /[A-Z]/g,
                  (Letter, Index) => (Index ? "-" : "") + Letter.toLowerCase(),
              );
              return Item.innerHTML.includes("es-" + Id);
          });
    Selected ??= Candidates[0];
    if (!Selected) {
        Node.textContent = Message("missing");
        return Node;
    }
    const Frame = Selected.querySelector("iframe[srcdoc]");
    if (Frame) {
        const Embedded = new DOMParser().parseFromString(Frame.getAttribute("srcdoc"), "text/html");
        Node.append(...[...Embedded.body.childNodes].map((Child) => document.importNode(Child, true)));
    } else Node.append(...[...Selected.childNodes].map((Child) => document.importNode(Child, true)));
    return Clean(Node, Url, Selection);
}
const FrameStyle = `.cfg-demo-page{max-width:100%;margin:auto}.cfg-demo-page .cfg-demo-main{display:grid;gap:1rem;padding:1rem}.cfg-demo-page h1,.cfg-demo-page h2,.cfg-demo-page p{margin:0}.cfg-demo-page h2{font-size:1.05rem}.cfg-demo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:1rem}.cfg-demo-number{font-size:2rem;font-weight:700}.cfg-demo-page .es-card__body{display:grid;gap:.65rem}.cfg-demo-page label{display:grid;gap:.3rem}.cfg-demo-page .es-navbar{padding:.75rem;position:relative;display:flex;justify-content:space-between;align-items:center}.cfg-demo-page .es-navbar__links{display:flex;gap:.6rem}body{margin:0;padding:1rem;overflow-wrap:anywhere}body:has(.cfg-demo-page){padding:0}.cfg-palette-map{display:grid;gap:.45rem}.cfg-palette-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.35rem}.cfg-palette-pair{display:grid;gap:0;min-width:0;border:1px solid var(--Es-Theme-Border);border-radius:.5rem;overflow:hidden}.cfg-palette-sample,.cfg-palette-neutral{display:block;font-size:.82rem;font-weight:600;line-height:1.35;padding:.45rem .55rem;overflow-wrap:anywhere;min-width:0}.cfg-palette-neutral{border:1px solid var(--Es-Theme-Border);border-radius:.45rem;background:var(--Es-Theme-Panel);color:var(--Es-Theme-Text)}.cfg-palette-neutral[data-palette-neutral=Surface]{background:var(--Es-Theme-Surface)}.cfg-palette-neutral[data-palette-neutral=Panel]{background:var(--Es-Theme-Panel)}.cfg-palette-neutral[data-palette-neutral=Text]{color:var(--Es-Theme-Text);font-weight:700}.cfg-palette-neutral[data-palette-neutral=Muted]{color:var(--Es-Theme-Muted)}.cfg-palette-neutral[data-palette-neutral=Border]{border:2px solid var(--Es-Theme-Border)}.cfg-palette-neutral[data-palette-neutral=Field-Border]{border:2px solid var(--Es-Theme-Field-Border)}.cfg-palette-neutral[data-palette-neutral=Focus]{outline:2px solid var(--Es-Theme-Focus);outline-offset:-3px}[data-cfg-highlight]{outline:3px solid var(--Es-Theme-Focus);outline-offset:-3px}`;
function Paint(Frame, Node, Current, Config, Id) {
    if (Id !== Version) return;
    // A new browsing context resets all module guards, listeners and theme state.
    // document.open() alone retains the Window and the executed module map.
    const Fresh = Frame.cloneNode(false);
    Frame.replaceWith(Fresh);
    const Doc = Fresh.contentDocument;
    // [EN] An explicit local origin is required for Firefox's document.open() context.
    // [FR] L’origine locale explicite est requise dans le contexte document.open() de Firefox.
    const Origin = Site.origin;
    const Policy = [
        "default-src 'none'",
        "script-src 'unsafe-inline' " + Origin,
        "style-src 'unsafe-inline' " + Origin,
        "img-src data: " + Origin,
        "font-src " + Origin,
        "media-src " + Origin,
        "form-action 'none'",
        "connect-src 'none'",
    ].join("; ");
    Doc.open();
    Doc.write(
        `<!doctype html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${Policy}"></head><body class="es-surface"></body></html>`,
    );
    Doc.close();
    Doc.documentElement.setAttribute("data-es-theme", Config.previewTheme ?? Get("theme").value);
    const Base = Doc.createElement("base");
    Base.href = new URL("Dist/Css/", Site).href;
    Doc.head.append(Base);
    const Css = Doc.createElement("style");
    const Prefix = Current.css.match(/--([a-zA-Z0-9_-]+)Theme-Primary:/)?.[1] ?? "Es-";
    Css.textContent = Current.css + "\n" + FrameStyle.replaceAll("--Es-Theme-", "--" + Prefix + "Theme-");
    Doc.head.append(Css);
    if (Config.font) {
        const Link = Doc.createElement("link");
        Link.rel = "stylesheet";
        Link.href = new URL(Manifest.resources.fonts.css, Site).href;
        Doc.head.append(Link);
    }
    Doc.body.append(Doc.importNode(Node, true));
    if (PaletteFocus && Fresh.hasAttribute("data-cfg-dashboard")) {
        const Sample = [...Doc.querySelectorAll("[data-palette-sample]")].find((Element) =>
            Element.dataset.paletteSample.split(" ").includes(PaletteFocus),
        );
        if (Sample) {
            Sample.dataset.cfgHighlight = "true";
            (Doc.scrollingElement ?? Doc.documentElement).scrollTop = Math.max(
                0,
                Sample.getBoundingClientRect().top + Fresh.contentWindow.scrollY - 24,
            );
        }
    }
    Doc.addEventListener("submit", (Event) => Event.preventDefault());
    Doc.addEventListener("click", (Event) => {
        const Link = Event.target.closest?.("a[href]");
        if (Link && !Link.getAttribute("href").startsWith("#")) Event.preventDefault();
    });
    if (Current.selection.js.length) {
        if (Config.jsMode === "classic") {
            const Script = Doc.createElement("script");
            Script.textContent = buildClassic(Current.selection, Classic);
            Doc.body.append(Script);
        } else
            for (const Name of Current.selection.js) {
                const Script = Doc.createElement("script");
                Script.type = "module";
                Script.src = new URL("Dist/Js/Modules/" + Name + ".mjs", Site).href;
                Doc.body.append(Script);
            }
    }
}
async function Preview(Id, Current, Config) {
    const PreviewId = ++PreviewVersion;
    const Dash = document.createElement("div");
    Dash.append(Get("dashboard-template").content.cloneNode(true));
    const Group = Manifest.groups.find((Item) => Item.id === Get("preview-group").value);
    const ExampleNode = Group ? await Example(Group, Current.selection) : document.createElement("div");
    if (Id !== Version || PreviewId !== PreviewVersion) return;
    Paint(Get("dashboard"), Clean(Dash, Site, Current.selection), Current, Config, Id);
    Paint(Get("component"), ExampleNode, Current, Config, Id);
}
async function Start() {
    ChoiceControls();
    [Manifest, Sources, Classic] = await Promise.all([
        Input("manifest.json"),
        Input("sass-sources.json"),
        Input("classic-sources.json"),
    ]);
    for (const Group of Manifest.groups) {
        const Box = Check(Get("groups"), Group.id, true);
        GroupChecks.set(Group.id, Box);
        const Link = [...document.querySelectorAll("a[href]")].find(
            (Item) => Item.getAttribute("href") === Group.page,
        );
        const Record = globalThis.EnderDocSearchIndex?.find(
            (Entry) => Entry.href === Group.page && !Entry.heading && !Entry.anchor,
        );
        const Label = (Link?.textContent.trim() || Record?.page || Group.id) + " · " + Group.id;
        Box.parentElement.lastChild.textContent = Label;
        Get("preview-group").append(Option(Group.id, Label));
        Get("visual-group").append(Option(Group.id, Label));
    }
    Get("preview-group").value = "Button";
    Get("visual-group").value = "Button";
    BuildOptions();
    LoadVisual();
    ShowComponentOptions();
    LoadToneZones();
    Get("tone-zone").addEventListener("change", (Event) => {
        SaveZoneTone();
        ActiveToneZone = Get("tone-zone").value;
        LoadZoneTone();
        Event.stopPropagation();
    });
    for (const Prefix of ["global", "component"]) {
        Get(Prefix + "-tone").addEventListener("change", () => {
            if (Prefix === "component") SaveZoneTone();
            else ReadTone(Prefix);
        });
        Get(Prefix + "-mode").addEventListener("change", () => {
            if (Prefix === "component") SaveZoneTone();
            else ReadTone(Prefix);
        });
        for (const Key of ["color", "on", "surface"])
            Get(Prefix + "-tone-" + Key).addEventListener("input", () => {
                if (Prefix === "component") SaveZoneTone();
                Compile();
            });
    }
    Get("visual-group").addEventListener("change", (Event) => {
        SaveZoneTone();
        LoadToneZones();
        LoadVisual();
        ShowComponentOptions();
        Get("preview-group").value = Event.target.value;
        Event.stopPropagation();
        if (Result)
            Preview(Version, Result, Configuration).catch((ErrorValue) =>
                Status("error", ErrorValue.message),
            );
    });
    Get("visual-reset").addEventListener("click", () => {
        delete VisualValues[Get("visual-group").value];
        delete ComponentTones[Get("visual-group").value];
        LoadToneZones();
        LoadVisual();
        Compile();
    });
    for (const Name of ["visual-accent", "visual-panel"])
        Get(Name).addEventListener("input", () => {
            SaveVisual();
            Compile();
        });
    for (const Name of ["visual-style", "visual-custom-accent", "visual-custom-panel"])
        Get(Name).addEventListener("change", SaveVisual);
    for (const Module of Manifest.jsOrder) ScriptChecks.set(Module, Check(Get("scripts"), Module, true));
    Get("scripts").addEventListener("change", () => {
        Get("independent").checked = true;
    });
    Get("script-search").addEventListener("input", (Event) => {
        SetVisible(ScriptChecks, Event.target.value);
        Event.stopPropagation();
    });
    for (const [Name, Checked] of [
        ["script-all", true],
        ["script-none", false],
    ])
        Get(Name).addEventListener("click", () => {
            Get("independent").checked = true;
            for (const Box of ScriptChecks.values()) Box.checked = Checked;
            Compile();
        });
    for (const Name of ["flags", "icons", "brands"]) BuildResources(Name, Manifest.resources[Name]);
    Get("theme").value =
        document.documentElement.dataset.esTheme === "dark"
            ? "dark"
            : document.documentElement.dataset.esTheme === "ender"
              ? "ender"
              : "light";
    LoadTheme();
    Get("theme").addEventListener("change", LoadTheme);
    Get("palette").addEventListener("input", (Event) => {
        PaletteFocus = Event.target.dataset.paletteToken ?? null;
        SaveTheme();
        Compile();
    });
    Get("theme-name").addEventListener("input", () => Get("theme-name").setCustomValidity(""));
    Get("theme-name").addEventListener("change", (Event) => Event.stopPropagation());
    Get("theme-create").addEventListener("click", AddTheme);
    Get("theme-remove").addEventListener("click", () => {
        const Name = Get("theme").value;
        if (!Object.hasOwn(CustomThemes, Name)) return;
        delete CustomThemes[Name];
        Get("theme").querySelector("input:checked").parentElement.remove();
        Get("theme").value = "light";
        LoadTheme();
        Compile();
    });
    Get("theme-reset").addEventListener("click", () => {
        const Name = Get("theme").value;
        if (Object.hasOwn(CustomThemes, Name))
            CustomThemes[Name].palette = structuredClone(Manifest.themePalettes[CustomThemes[Name].scheme]);
        else delete ColorValues[Name];
        LoadTheme();
        Compile();
    });
    Get("search").addEventListener("input", (Event) => {
        SetVisible(GroupChecks, Event.target.value);
        Event.stopPropagation();
    });
    Get("all").addEventListener("click", () => {
        for (const Box of GroupChecks.values()) Box.checked = true;
        Compile();
    });
    Get("none").addEventListener("click", () => {
        for (const Box of GroupChecks.values()) Box.checked = false;
        Get("flags").value = "none";
        Compile();
    });
    Get("reset").addEventListener("click", () => {
        for (const Box of [...GroupChecks.values(), ...ScriptChecks.values()]) Box.checked = true;
        for (const MapValue of ResourceChecks.values())
            for (const Box of MapValue.values()) Box.checked = false;
        for (const Key of Object.keys(ColorValues)) delete ColorValues[Key];
        for (const Key of Object.keys(CustomThemes)) delete CustomThemes[Key];
        for (const Radio of Get("theme").querySelectorAll('input[value^="custom-"]'))
            Radio.parentElement.remove();
        Get("theme").value = "light";
        LoadTheme();
        for (const Key of Object.keys(VisualValues)) delete VisualValues[Key];
        for (const Key of Object.keys(ComponentTones)) delete ComponentTones[Key];
        Get("global-tone").value = "primary";
        Get("global-mode").value = "";
        ReadTone("global");
        LoadToneZones();
        for (const Field of SassOptions.values()) if (!Field.disabled) Field.value = "";
        LoadVisual();
        ShowComponentOptions();
        Get("style").value = "classic";
        Get("js-mode").value = "both";
        Get("flags").value = "all";
        Get("icons").value = Get("brands").value = "none";
        for (const Name of ["independent", "expanded", "font"]) Get(Name).checked = false;
        Compile();
    });
    Root.addEventListener("change", (Event) => {
        if (!Event.target.dataset.paletteToken) PaletteFocus = null;
        if (Event.target === Get("preview-group")) {
            if (Result)
                Preview(Version, Result, Configuration).catch((ErrorValue) =>
                    Status("error", ErrorValue.message),
                );
            return;
        }
        Compile();
    });
    WorkerInstance = new Worker(new URL("worker.mjs", import.meta.url), {
        type: "module",
    });
    WorkerInstance.addEventListener("error", (Event) => Status("error", Event.message));
    WorkerInstance.addEventListener("message", async (Event) => {
        const Current = Event.data;
        if (Current.id !== Version) return;
        if (!Current.ok) {
            Status("error", Current.error);
            return;
        }
        try {
            await Preview(Current.id, Current, Configuration);
            if (Current.id !== Version) return;
            Result = Current;
            Get("export").disabled = false;
            Status(
                "ready",
                Math.round(Current.css.length / 1024) +
                    " KiB CSS · " +
                    Current.selection.js.length +
                    " JS · " +
                    Message("dependencies") +
                    ": " +
                    Current.selection.dependencies.join(", "),
            );
        } catch (ErrorValue) {
            Status("error", ErrorValue.message);
        }
    });
    Get("export").addEventListener("click", async () => {
        if (!Result) return;
        const Id = Version;
        Get("export").disabled = true;
        Status("exporting");
        try {
            const Archive = await createArchive(Manifest, Result, Configuration, Sources, Classic);
            if (Id !== Version) return;
            const Link = document.createElement("a");
            Link.href = URL.createObjectURL(Archive.blob);
            Link.download = "EnderStyle-personnalise.zip";
            Link.click();
            setTimeout(() => URL.revokeObjectURL(Link.href), 1000);
            Status("downloaded", Archive.paths.length + " / ZIP");
        } catch (ErrorValue) {
            Status("error", ErrorValue.message);
        } finally {
            if (Id === Version) Get("export").disabled = false;
        }
    });
    Compile();
}
Start().catch((ErrorValue) => Status("error", ErrorValue.message));
