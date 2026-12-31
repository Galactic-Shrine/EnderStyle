/*!
 * EnderStyle v1.0.0 engine
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
export const ManagedOptions = new Set([
    "config-flag-path",
    "config-flag-rectangle-path",
    "config-flag-square-path",
    "config-flag-use-square",
    "config-flags-included-countries",
    "config-font-path",
]);
const PaletteTokens = new Set([
    "Surface",
    "Panel",
    "Text",
    "Muted",
    "Border",
    "Field-Border",
    "Success",
    "Success-Surface",
    "Warning",
    "Warning-Surface",
    "Danger",
    "Danger-Surface",
    "Info",
    "Info-Surface",
    "Primary",
    "On-Primary",
    "Primary-Surface",
    "Secondary",
    "On-Secondary",
    "Secondary-Surface",
    "Focus",
]);
function SelectResources(Available, Requested, Label) {
    if (Requested === true || Requested === "all") return [...Available];
    if (Requested == null || Requested === false) return [];
    if (!Array.isArray(Requested)) throw new TypeError("Invalid resource selection: " + Label);
    const Wanted = new Set(Requested);
    for (const Name of Wanted) {
        if (!Available.includes(Name)) throw new RangeError("Unknown " + Label + ": " + Name);
    }
    return Available.filter((Name) => Wanted.has(Name));
}

/**
 * [EN] Expand dependencies and keep the original stylesheet and script order.
 * [FR] Résout les dépendances et conserve l'ordre des feuilles et scripts.
 */
export function resolveSelection(Manifest, Configuration = {}) {
    const Registry = new Map(Manifest.groups.map((Group) => [Group.id, Group]));
    const Requested =
        Configuration.groups === undefined ? Manifest.groups.map((Group) => Group.id) : Configuration.groups;
    if (!Array.isArray(Requested)) throw new TypeError("Expected component selection.");
    const Included = new Set();
    function Add(Id) {
        if (Included.has(Id)) return;
        const Group = Registry.get(Id);
        if (!Group) throw new RangeError("Unknown component: " + Id);
        Included.add(Id);
        for (const Dependency of Group.requires) Add(Dependency);
    }
    for (const Id of Requested) Add(Id);
    const ExplicitJs = Configuration.javascript;
    if (ExplicitJs !== undefined) {
        if (!Array.isArray(ExplicitJs)) throw new TypeError("Expected JavaScript module selection.");
        for (const Name of ExplicitJs) {
            if (!Manifest.jsOrder.includes(Name)) throw new RangeError("Unknown JavaScript module: " + Name);
            if (Configuration.jsMode !== "none") {
                const Owner = Manifest.groups.find((Group) => Group.js.includes(Name));
                if (Owner) Add(Owner.id);
            }
        }
    }
    const FlagRequest =
        Configuration.flags === undefined ? (Included.has("Flags") ? true : false) : Configuration.flags;
    const Flags = SelectResources(Manifest.resources.flags, FlagRequest, "flag");
    if (Flags.length) Add("Flags");
    else Included.delete("Flags");
    const Icons = SelectResources(Manifest.resources.icons, Configuration.icons, "icon");
    const Brands = SelectResources(Manifest.resources.brands, Configuration.brands, "brand");
    if (Icons.length) Add("Icon");
    if (Object.keys(Configuration.options ?? {}).some((Name) => Name.startsWith("grid-"))) Add("Grid");
    const Mode = Configuration.jsMode ?? "both";
    if (!["none", "classic", "modules", "both"].includes(Mode))
        throw new RangeError("Unknown JavaScript format.");
    const Css = new Set(Manifest.coreCss);
    const Js = new Set();
    for (const Id of Included) {
        const Group = Registry.get(Id);
        for (const Name of Group.css) Css.add(Name);
        for (const Name of Group.js) Js.add(Name);
    }
    const Resources = ["LICENSE.txt"];
    for (const Code of Flags) {
        Resources.push("Dist/Images/Flags/4x3/" + Code + ".svg", "Dist/Images/Flags/1x1/" + Code + ".svg");
    }
    if (Flags.length)
        Resources.push("Dist/Images/Flags/LICENSE.flag-icons.txt", "Dist/Images/Flags/ORIGIN.txt");
    Resources.push(...Icons, ...Brands);
    if (Brands.length) Resources.push("Dist/Images/Brands/NOTICE.txt");
    const FontRequested = Configuration.font === true;
    if (FontRequested) Resources.push(Manifest.resources.fonts.css, Manifest.resources.fonts.notice);
    return {
        groups: Manifest.groups.filter((Group) => Included.has(Group.id)).map((Group) => Group.id),
        dependencies: Manifest.groups
            .filter((Group) => Included.has(Group.id) && !Requested.includes(Group.id))
            .map((Group) => Group.id),
        css: Manifest.cssOrder.filter((Name) => Css.has(Name)),
        js:
            Mode === "none"
                ? []
                : Manifest.jsOrder.filter((Name) =>
                      ExplicitJs === undefined ? Js.has(Name) : ExplicitJs.includes(Name),
                  ),
        jsMode: Mode,
        flags: Flags,
        icons: Icons,
        brands: Brands,
        resources: [...new Set(Resources)],
        fontRequested: FontRequested,
        fontRedistributable: Manifest.resources.fonts.redistributable,
    };
}
function SassValue(Value, Name) {
    if (typeof Value !== "string" || Value.length > 8192 || !Value.trim() || /[;{}@]/.test(Value)) {
        throw new TypeError("Invalid Sass value: " + Name);
    }
    // A user-supplied expression may contain maps and strings, but cannot end the
    // generated configuration statement or introduce additional directives.
    return Value.trim();
}
function OptionValues(Manifest, Configuration, Selection) {
    const Known = new Set(Manifest.options.map((Option) => Option.name));
    const Values = new Map();
    for (const [Name, Value] of Object.entries(Configuration.options ?? {})) {
        if (!Known.has(Name) || ManagedOptions.has(Name))
            throw new RangeError("Unknown or managed Sass option: " + Name);
        Values.set(Name, SassValue(Value, Name));
    }
    if (Configuration.style !== undefined) {
        if (!["classic", "3d", "mixed"].includes(Configuration.style))
            throw new RangeError("Unknown visual family.");
        Values.set(
            "config-visual-default-style",
            JSON.stringify(Configuration.style === "mixed" ? "classic" : Configuration.style),
        );
    }
    for (const [Theme, Palette] of Object.entries(Configuration.palettes ?? {})) {
        if (!["light", "dark", "ender"].includes(Theme)) throw new RangeError("Unknown theme: " + Theme);
        const Entries = [];
        for (const [Token, Color] of Object.entries(Palette)) {
            if (
                (!PaletteTokens.has(Token) && !["Accent", "On-Accent"].includes(Token)) ||
                typeof Color !== "string" ||
                !/^#[0-9a-f]{3}([0-9a-f]{1}|[0-9a-f]{3}|[0-9a-f]{5})?$/i.test(Color)
            ) {
                throw new TypeError("Invalid theme color: " + Token);
            }
            Entries.push(Token + ": " + Color);
        }
        Values.set("config-theme-" + Theme + "-overrides", "(" + Entries.join(", ") + ")");
    }
    if (Selection.flags.length && Selection.flags.length !== Manifest.resources.flags.length) {
        Values.set(
            "config-flags-included-countries",
            "(" + Selection.flags.map((Code) => JSON.stringify(Code)).join(", ") + ",)",
        );
    }
    return Values;
}

/**
 * [EN] Generate a standalone Sass entry with real selected imports.
 * [FR] Génère un point d'entrée Sass autonome avec les imports réels choisis.
 */
export function buildEntry(
    Manifest,
    Configuration = {},
    Selection = resolveSelection(Manifest, Configuration),
) {
    const Options = OptionValues(Manifest, Configuration, Selection);
    const With = (Prefix) => {
        const Lines = [...Options]
            .filter(([Name]) => Name.startsWith(Prefix))
            .map(([Name, Value]) => "    $" + Name.slice(Prefix.length) + ": " + Value);
        return Lines.length ? " with (\n" + Lines.join(",\n") + "\n)" : "";
    };
    const Version = String(Manifest.version);
    if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(Version))
        throw new Error("Invalid distribution version.");
    const Lines = [
        '@charset "UTF-8";',
        '@use "Mixins/Banner" with ($emit-file: "Configured", $emit-version: "' +
            Version +
            '", $emit-date: 2026);',
        '@use "Configuration/Variables" as vars' + With("config-") + ";",
    ];
    for (const Name of Selection.css) {
        if (Name === "Configuration/Variables") continue;
        Lines.push('@use "' + Name + '"' + (Name === "Layout/Grid" ? With("grid-") : "") + ";");
    }
    const Tail = Manifest.legacyTail;
    const Spoiler = Tail.indexOf("\nspolier {");
    Lines.push(
        "",
        Selection.groups.includes("Spoiler") || Spoiler < 0 ? Tail : Tail.slice(0, Spoiler).trim(),
        "",
    );
    // Custom palettes are complete, named selectors independent of the three built-in themes.
    const CustomThemes = Configuration.customThemes ?? {};
    if (!CustomThemes || typeof CustomThemes !== "object" || Array.isArray(CustomThemes))
        throw new TypeError("Invalid custom themes.");
    for (const [Id, Theme] of Object.entries(CustomThemes)) {
        if (!/^custom-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(Id) || Id.length > 80)
            throw new RangeError("Invalid custom theme identifier: " + Id);
        if (
            !Theme ||
            typeof Theme.name !== "string" ||
            !Theme.name.trim() ||
            Theme.name.length > 64 ||
            !["light", "dark"].includes(Theme.scheme)
        )
            throw new TypeError("Invalid custom theme: " + Id);
        const Palette = Theme.palette;
        if (
            !Palette ||
            typeof Palette !== "object" ||
            Array.isArray(Palette) ||
            Object.keys(Palette).length !== PaletteTokens.size
        )
            throw new TypeError("Incomplete custom theme palette: " + Id);
        const Entries = [];
        for (const Token of PaletteTokens) {
            if (typeof Palette[Token] !== "string" || !/^#[0-9a-f]{6}$/i.test(Palette[Token]))
                throw new TypeError("Invalid custom theme color: " + Token);
            Entries.push(Token + ": " + Palette[Token]);
        }
        Lines.push(
            '[data-es-theme="' +
                Id +
                '"] { @include Tokens.override-palette((' +
                Entries.join(", ") +
                ")); color-scheme: " +
                Theme.scheme +
                "; }",
            "",
        );
    }
    const Visuals = { ...(Configuration.componentVisuals ?? {}) };
    if (Configuration.style === "mixed") {
        // A combined configuration is not a third visual family: classic surfaces, 3D buttons,
        // and independent component overrides, all exported by the same Sass rules.
        Visuals.Button = { style: "3d", ...(Visuals.Button ?? {}) };
    }
    for (const Name of Object.keys(Visuals)) {
        if (!Manifest.groups.some((Group) => Group.id === Name && Group.visualSelectors?.length))
            throw new RangeError("Unknown visual component: " + Name);
    }
    const Rules = [];
    const FamilyMixins = {
        classic: "classic",
        "3d": "three-dimensional",
    };
    const ColorTokens = {
        accent: "Accent",
        onAccent: "On-Accent",
        panel: "Panel",
        text: "Text",
    };
    for (const Group of Manifest.groups) {
        if (!Object.hasOwn(Visuals, Group.id)) continue;
        const Visual = Visuals[Group.id];
        if (!Visual || typeof Visual !== "object" || Array.isArray(Visual))
            throw new TypeError("Invalid component customization: " + Group.id);
        if (Object.keys(Visual).some((Key) => Key !== "style" && !Object.hasOwn(ColorTokens, Key)))
            throw new RangeError("Unknown component customization: " + Group.id);
        if (Visual.style !== undefined && !Object.hasOwn(FamilyMixins, Visual.style))
            throw new RangeError("Unknown visual family: " + Group.id);
        const Tokens = [];
        for (const [Key, Token] of Object.entries(ColorTokens)) {
            if (Visual[Key] === undefined) continue;
            if (typeof Visual[Key] !== "string" || !/^#[0-9a-f]{6}$/i.test(Visual[Key]))
                throw new TypeError("Invalid component color: " + Group.id + "/" + Key);
            Tokens.push("--#{vars.$prefix}Theme-" + Token + ": " + Visual[Key] + ";");
            if (Token === "Accent" || Token === "On-Accent")
                Tokens.push(
                    "--#{vars.$prefix}Theme-" +
                        (Token === "Accent" ? "Primary" : "On-Primary") +
                        ": " +
                        Visual[Key] +
                        ";",
                );
        }
        if (!Selection.groups.includes(Group.id)) continue;
        // Explicit element styles remain authoritative, even under component defaults.
        if (Visual.style)
            Rules.push(
                ":where(" +
                    Group.visualSelectors
                        .map(
                            (Selector) =>
                                Selector + ":not([data-es-style]):not(.es-style--classic):not(.es-style--3d)",
                        )
                        .join(", ") +
                    ") { @include VisualStyles." +
                    FamilyMixins[Visual.style] +
                    "; }",
            );
        if (Tokens.length)
            Rules.push(":where(" + Group.visualSelectors.join(", ") + ") { " + Tokens.join(" ") + " }");
    }
    const ToneTokens = {
        primary: "Primary",
        secondary: "Secondary",
        accent: "Accent",
        success: "Success",
        warning: "Warning",
        danger: "Danger",
        info: "Info",
    };
    function ToneRule(Selectors, Choice) {
        if (
            !Choice ||
            typeof Choice !== "object" ||
            !["soft", "filled", "outline", "text", "glass"].includes(Choice.mode)
        )
            throw new TypeError("Invalid coloration mode.");
        let Color;
        if (Choice.tone === "custom") {
            for (const Key of ["color", "onColor", "surface"])
                if (typeof Choice[Key] !== "string" || !/^#[0-9a-f]{6}$/i.test(Choice[Key]))
                    throw new TypeError("Invalid custom coloration color.");
            Color =
                "--es-tone-color: " +
                Choice.color +
                "; --es-tone-on-color: " +
                Choice.onColor +
                "; --es-tone-surface: " +
                Choice.surface +
                ";";
        } else {
            if (!Object.hasOwn(ToneTokens, Choice.tone)) throw new RangeError("Unknown coloration tone.");
            Color = "@include VisualStyles.tone(" + ToneTokens[Choice.tone] + ");";
        }
        if (
            Selectors.some(
                (Selector) => !/^\.es-[a-z0-9_-]+(?: > (?:thead|tbody|tfoot) > tr > \*)?$/.test(Selector),
            )
        )
            throw new RangeError("Invalid coloration selector.");
        if (Selectors.length)
            Rules.push(
                ":where(" +
                    Selectors.join(", ") +
                    ") { " +
                    Color +
                    " @include VisualStyles.tone-mode(" +
                    Choice.mode +
                    "); }",
            );
    }
    if (Configuration.globalTone) {
        const Selectors = [
            ...new Set(
                Manifest.groups
                    .filter((Group) => Selection.groups.includes(Group.id))
                    .flatMap((Group) => Group.visualSelectors ?? []),
            ),
        ];
        ToneRule(Selectors, Configuration.globalTone);
    }
    for (const [Name, Zones] of Object.entries(Configuration.componentTones ?? {})) {
        const Group = Manifest.groups.find((Item) => Item.id === Name);
        if (!Group) throw new RangeError("Unknown coloration component: " + Name);
        for (const [Zone, Choice] of Object.entries(Zones)) {
            if (!Object.hasOwn(Group.visualZones ?? {}, Zone))
                throw new RangeError("Unknown coloration zone: " + Zone);
            ToneRule(Selection.groups.includes(Name) ? Group.visualZones[Zone] : [], Choice);
        }
    }
    if (Rules.length) Lines.push("@media (forced-colors: none) {", ...Rules, "}", "");
    return Lines.join("\n");
}

/**
 * [EN] Resolve imports only against the shipped, virtual Sass source catalogue.
 * [FR] Résout les imports exclusivement dans le catalogue Sass virtuel livré.
 */
export function createImporter(Sources) {
    return {
        canonicalize(Input, Context) {
            if (Input.startsWith("sass:")) return null;
            const Url = new URL(Input, Context.containingUrl ?? "enderstyle:///custom.scss");
            if (Url.protocol !== "enderstyle:") return null;
            const Key = decodeURIComponent(Url.pathname.slice(1));
            const Slash = Key.lastIndexOf("/");
            const Directory = Key.slice(0, Slash + 1);
            const Name = Key.slice(Slash + 1);
            const Candidates = [
                Key,
                Key + ".scss",
                Directory + "_" + Name,
                Directory + "_" + Name + ".scss",
                Key + "/_index.scss",
            ];
            const Found = Candidates.find((Path) => Object.hasOwn(Sources, Path));
            return Found ? new URL("enderstyle:///" + Found) : null;
        },
        load(Url) {
            if (Url.protocol !== "enderstyle:") return null;
            const Key = decodeURIComponent(Url.pathname.slice(1));
            return Object.hasOwn(Sources, Key)
                ? {
                      contents: Sources[Key],
                      syntax: "scss",
                  }
                : null;
        },
    };
}
export function compileSelection(Compiler, Manifest, Sources, Configuration = {}) {
    const Selection = resolveSelection(Manifest, Configuration);
    const Scss = buildEntry(Manifest, Configuration, Selection);
    const Warnings = [];
    const Result = Compiler.compileString(Scss, {
        url: new URL("enderstyle:///custom.scss"),
        importers: [createImporter(Sources)],
        style: Configuration.expanded ? "expanded" : "compressed",
        logger: {
            warn(Message) {
                Warnings.push(Message);
            },
            debug() {},
        },
        fatalDeprecations: ["import", "global-builtin"],
    });
    const LoadedPaths = Result.loadedUrls
        .map((Url) => decodeURIComponent(Url.pathname.slice(1)))
        .filter((Path) => Object.hasOwn(Sources, Path));
    return {
        selection: Selection,
        scss: Scss,
        css: Result.css,
        sources: [...new Set(LoadedPaths)],
        warnings: Warnings,
    };
}
/**
 * [EN] Emit the same bilingual license header for custom JavaScript distributions.
 * [FR] Émet le même en-tête de licence bilingue pour les distributions JavaScript personnalisées.
 */
function JavaScriptBanner() {
    return `/*!
 * EnderStyle v1.0.0 JavaScript
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */\n`;
}
export function buildClassic(Selection, Sources) {
    return (
        JavaScriptBanner() +
        Selection.js
            .map((Name) => {
                if (!Object.hasOwn(Sources, Name)) throw new Error("Missing script: " + Name);
                return Sources[Name].replace(/^\/\*![\s\S]*?\*\/\s*/, "");
            })
            .join("\n;\n") +
        "\n"
    );
}
export function buildModuleEntry(Selection) {
    return (
        JavaScriptBanner() +
        Selection.js
            .map((Name) => "export { default as " + Name + " } from './" + Name + ".mjs';")
            .join("\n") +
        "\n"
    );
}
