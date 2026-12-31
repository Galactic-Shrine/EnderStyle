/*!
 * EnderStyle v1.0.0 archive
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
import { buildClassic, buildModuleEntry, resolveSelection, buildEntry } from "./engine.mjs";
const Encoder = new TextEncoder();
const CrcTable = Uint32Array.from(
    {
        length: 256,
    },
    (_, Index) => {
        let Value = Index;
        for (let Bit = 0; Bit < 8; Bit++) Value = (Value >>> 1) ^ (Value & 1 ? 0xedb88320 : 0);
        return Value >>> 0;
    },
);
function Bytes(Value) {
    if (typeof Value === "string") return Encoder.encode(Value);
    if (Value instanceof Uint8Array) return Value;
    if (Value instanceof ArrayBuffer) return new Uint8Array(Value);
    throw new TypeError("Invalid archive contents.");
}
function PathBytes(Path) {
    if (
        typeof Path !== "string" ||
        /[\\:\u0000-\u001f\u007f]/.test(Path) ||
        Path.split("/").some(
            (Part) =>
                !Part ||
                Part === "." ||
                Part === ".." ||
                /[ .]$/.test(Part) ||
                /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(Part),
        )
    )
        throw new Error("Unsafe archive path: " + Path);
    const Name = Encoder.encode(Path);
    if (Name.length > 65535) throw new RangeError("Archive file name is too long.");
    return Name;
}
function Crc32(Data) {
    let Value = 0xffffffff;
    for (const Byte of Data) Value = CrcTable[(Value ^ Byte) & 255] ^ (Value >>> 8);
    return (Value ^ 0xffffffff) >>> 0;
}
function Header(Size) {
    return new DataView(new ArrayBuffer(Size));
}
function U16(View, Offset, Value) {
    View.setUint16(Offset, Value, true);
}
function U32(View, Offset, Value) {
    View.setUint32(Offset, Value, true);
}
function Limit(Value) {
    if (Value >= 0xffffffff) throw new RangeError("ZIP32 size limit exceeded.");
}

/**
 * [EN] Write a deterministic UTF-8 ZIP32 archive with verified CRC32 entries.
 * [FR] Produit une archive ZIP32 UTF-8 déterministe avec CRC32 par entrée.
 */
export function zipFiles(Files) {
    const Entries = [...Files].sort(([A], [B]) => (A < B ? -1 : A > B ? 1 : 0));
    if (Entries.length >= 65535) throw new RangeError("ZIP32 entry limit exceeded.");
    const Parts = [],
        Directory = [],
        Seen = new Set();
    let Offset = 0,
        DirectorySize = 0;
    for (const [Path, Value] of Entries) {
        const Name = PathBytes(Path),
            Key = Path.toLowerCase(),
            Data = Bytes(Value);
        if (Seen.has(Key)) throw new Error("Duplicate archive path: " + Path);
        Seen.add(Key);
        Limit(Data.length);
        const Crc = Crc32(Data),
            Local = Header(30),
            Central = Header(46);
        U32(Local, 0, 0x04034b50);
        U16(Local, 4, 20);
        U16(Local, 6, 0x800);
        U16(Local, 12, 0x21);
        U32(Local, 14, Crc);
        U32(Local, 18, Data.length);
        U32(Local, 22, Data.length);
        U16(Local, 26, Name.length);
        U32(Central, 0, 0x02014b50);
        U16(Central, 4, 20);
        U16(Central, 6, 20);
        U16(Central, 8, 0x800);
        U16(Central, 14, 0x21);
        U32(Central, 16, Crc);
        U32(Central, 20, Data.length);
        U32(Central, 24, Data.length);
        U16(Central, 28, Name.length);
        U32(Central, 42, Offset);
        Parts.push(Local.buffer, Name, Data);
        Directory.push(Central.buffer, Name);
        Offset += 30 + Name.length + Data.length;
        DirectorySize += 46 + Name.length;
        Limit(Offset + DirectorySize + 22);
    }
    const End = Header(22);
    U32(End, 0, 0x06054b50);
    U16(End, 8, Entries.length);
    U16(End, 10, Entries.length);
    U32(End, 12, DirectorySize);
    U32(End, 16, Offset);
    return new Blob([...Parts, ...Directory, End.buffer], {
        type: "application/zip",
    });
}
function Readme(Selection, Configuration) {
    return (
        `# EnderStyle — Configuration personnalisée / Custom distribution\n\n` +
        `## FR\nDécompressez l'archive sur votre serveur web. Utilisez \`Dist/Css/EnderStyle.css\` dans votre page HTML. Les ressources doivent conserver leurs chemins relatifs. Le fichier \`Src/Scss/EnderStyle.scss\` peut être recompilé avec Dart Sass : \`sass Src/Scss/EnderStyle.scss Dist/Css/EnderStyle.css\`. Le fichier configuration.json conserve vos choix ; selection.json liste les dépendances et ressources réellement incluses.\n\n` +
        `## EN\nExtract the archive to your web server. Link \`Dist/Css/EnderStyle.css\` in your HTML and retain the relative resource paths. To rebuild with Dart Sass: \`sass Src/Scss/EnderStyle.scss Dist/Css/EnderStyle.css\`. configuration.json preserves your settings; selection.json lists the included dependencies and assets.\n\n` +
        (Object.keys(Configuration.customThemes ?? {}).length
            ? `## Thèmes personnalisés / Custom themes\n${Object.keys(Configuration.customThemes)
                  .map((Id) => `- \`<html data-es-theme="${Id}">\``)
                  .join("\n")}\n\n`
            : "") +
        (["classic", "both"].includes(Selection.jsMode) && Selection.js.length
            ? `JavaScript classique / Classic JavaScript: \`<script src="Dist/Js/EnderStyle.js" defer></script>\`.\n\n`
            : "") +
        (["modules", "both"].includes(Selection.jsMode) && Selection.js.length
            ? `Modules ES / ES modules: \`<script type="module" src="Dist/Js/Modules/EnderStyle.mjs"></script>\`. Import an individual module as needed. Choisissez un seul format / Choose one format.\n\n`
            : "") +
        (Selection.fontRequested
            ? `## Police facultative / Optional font\nLa police Shrine Sans est soumise à sa licence distincte. Les fichiers WOFF2 ne sont pas redistribués dans cette archive. Copiez les fichiers autorisés depuis votre distribution officielle dans \`Dist/Fonts/ShrineSans/\`, puis liez \`Dist/Css/EnderStyle-ShrineSans.css\`.\nShrine Sans uses a separate license. WOFF2 files are not redistributed here. Copy the authorized originals from your official distribution into \`Dist/Fonts/ShrineSans/\`, then link \`Dist/Css/EnderStyle-ShrineSans.css\`.\n\n`
            : "") +
        `Licences / Licenses: LICENSE.txt and applicable asset notices.\n`
    );
}

/**
 * [EN] Fetch selected assets from the same version of the static documentation.
 * [FR] Récupère les ressources choisies dans la même version du site statique.
 */
export function createAssetReader(Base = new URL("../../", import.meta.url), Fetch = globalThis.fetch) {
    async function Request(Path, Json = false) {
        PathBytes(Path);
        const Response = await Fetch(new URL(Path, Base));
        if (!Response.ok) throw new Error("Missing selected asset: " + Path + " (" + Response.status + ")");
        return Json ? Response.json() : new Uint8Array(await Response.arrayBuffer());
    }
    return {
        read: (Path) => Request(Path),
        pack: (Name) => Request("Assets/configurator/" + Name + "-assets.json", true),
    };
}
export async function createArchive(
    Manifest,
    Result,
    Configuration,
    Sources,
    ClassicSources,
    Reader = createAssetReader(),
) {
    const Selection = resolveSelection(Manifest, Configuration);
    if (
        JSON.stringify(Selection) !== JSON.stringify(Result.selection) ||
        buildEntry(Manifest, Configuration, Selection) !== Result.scss ||
        typeof Result.css !== "string"
    )
        throw new Error("Compilation does not match the current configuration.");
    const Files = new Map();
    function Add(Path, Value) {
        PathBytes(Path);
        if (Files.has(Path)) throw new Error("Duplicate archive path: " + Path);
        Files.set(Path, Bytes(Value));
    }
    Add("Dist/Css/EnderStyle.css", Result.css);
    Add("Src/Scss/EnderStyle.scss", Result.scss);
    for (const Path of Result.sources) {
        if (!Object.hasOwn(Sources, Path)) throw new Error("Unknown Sass source: " + Path);
        Add("Src/Scss/" + Path, Sources[Path]);
    }
    if (Selection.js.length && ["classic", "both"].includes(Selection.jsMode))
        Add("Dist/Js/EnderStyle.js", buildClassic(Selection, ClassicSources));
    if (Selection.js.length && ["modules", "both"].includes(Selection.jsMode)) {
        Add("Dist/Js/Modules/EnderStyle.mjs", buildModuleEntry(Selection));
        for (const Name of Selection.js) {
            const Path = "Dist/Js/Modules/" + Name + ".mjs";
            Add(Path, await Reader.read(Path));
        }
    }
    const Packs = new Map();
    for (const [Name, Count] of [
        ["flags", Selection.flags.length * 2],
        ["icons", Selection.icons.length],
        ["brands", Selection.brands.length],
    ]) {
        if (Count > 25) Packs.set(Name, await Reader.pack(Name));
    }
    for (const Path of Selection.resources) {
        const Name = Path.match(/^Dist\/Images\/(Flags|Icons|Brands)\/.+\.svg$/)?.[1]?.toLowerCase();
        const Pack = Packs.get(Name);
        if (Pack && !Object.hasOwn(Pack, Path)) throw new Error("Missing packed asset: " + Path);
        Add(Path, Pack ? Pack[Path] : await Reader.read(Path));
    }
    Add("configuration.json", JSON.stringify(Configuration, null, 2) + "\n");
    Add(
        "selection.json",
        JSON.stringify(
            {
                version: Manifest.version,
                ...Selection,
            },
            null,
            2,
        ) + "\n",
    );
    Add("README.md", Readme(Selection, Configuration));
    return {
        blob: zipFiles(Files),
        paths: [...Files.keys()].sort(),
    };
}
