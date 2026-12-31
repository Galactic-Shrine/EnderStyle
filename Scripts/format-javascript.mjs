/*!
 * EnderStyle v1.0.0 format-javascript
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { basename, join, relative } from "node:path";
import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import generate from "@babel/generator";
import * as prettier from "prettier";
import { minify } from "terser";

const Root = fileURLToPath(new URL("../", import.meta.url));
const Version = JSON.parse(await readFile(join(Root, "package.json"), "utf8")).version;
const Format = {
    parser: "babel",
    tabWidth: 4,
    useTabs: false,
    singleQuote: false,
    trailingComma: "all",
    semi: true,
    printWidth: 110,
    endOfLine: "lf",
};
const Migrate = process.argv.includes("--migrate"),
    Write = Migrate || process.argv.includes("--write");
const Directories = ["Src/Js", "Src/Js/Documentation", "Site/Assets", "Site/Assets/configurator"];
const Files = [];
for (const Directory of Directories)
    for (const Entry of await readdir(join(Root, Directory), { withFileTypes: true }))
        if (Entry.isFile() && /\.(?:js|mjs)$/.test(Entry.name)) Files.push(join(Root, Directory, Entry.name));
const DemoSources = ["Demo/Assets/catalogue.js", "Demo/Assets/theme-preference.js"].map((Name) => join(Root, Name));
if (process.argv.includes("--demo-only")) Files.length = 0;
Files.push(...DemoSources);
Files.sort();
function Banner(Path) {
    return `/*!\n * EnderStyle v${Version} ${basename(Path).replace(/\.(?:js|mjs)$/i, "")}\n * https://Galactic-Shrine.com/Project/EnderStyle\n * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.\n * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)\n *\n * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.\n * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.\n */`;
}
function StripBanner(Code) {
    return Code.replace(/^\uFEFF/, "").replace(/^\s*\/\*![\s\S]*?\*\/\s*/, "");
}
function Pascal(Name) {
    return Name.replace(/^_+/, "").replace(/(?:^|_+)([a-z])/g, (_, Letter) => Letter.toUpperCase());
}
function Overlap(A, B) {
    for (let S = A; S; S = S.parent) if (S === B) return true;
    for (let S = B; S; S = S.parent) if (S === A) return true;
    return false;
}
function Exported(Binding) {
    let P = Binding.path;
    if (P.isImportSpecifier() || P.isImportDefaultSpecifier() || P.isImportNamespaceSpecifier()) return true;
    while (P && !P.isProgram()) {
        if (P.isExportNamedDeclaration() || P.isExportDefaultDeclaration()) return true;
        if (P.isFunction() && P !== Binding.path) break;
        P = P.parentPath;
    }
    return false;
}
function PublicTopLevel(Binding, Module) {
    return Binding.scope.path.isProgram() && (!Module || Exported(Binding));
}
const ApiDescriptions = {
    Theme: [
        "Applies a theme and connects theme controls.",
        "Applique un thème et relie les contrôles de thème.",
    ],
    Navigation: ["Connects responsive navigation controls.", "Relie les contrôles de navigation adaptative."],
    Dialog: [
        "Connects native dialogs and their triggers.",
        "Relie les dialogues natifs et leurs déclencheurs.",
    ],
    Tabs: [
        "Manages tab selection, panels and keyboard navigation.",
        "Gère la sélection des onglets, les panneaux et le clavier.",
    ],
    Status: [
        "Connects status announcements and dismissible content.",
        "Relie les annonces de statut et les contenus refermables.",
    ],
    Dropdown: [
        "Connects dropdown disclosure, placement and keyboard navigation.",
        "Relie l’ouverture, le placement et le clavier des menus déroulants.",
    ],
    Navbar: [
        "Connects responsive navbar controls.",
        "Relie les contrôles de barre de navigation adaptative.",
    ],
    Drawer: [
        "Connects drawer controls and focus management.",
        "Relie les contrôles de panneaux coulissants et la gestion du focus.",
    ],
    Range: [
        "Synchronizes a native range control and its output.",
        "Synchronise une plage native et sa sortie.",
    ],
    Syntax: [
        "Tokenizes and highlights source code without executing it.",
        "Analyse et colore le code source sans l’exécuter.",
    ],
    Table: [
        "Connects sorting and configurable table interactions.",
        "Relie le tri et les interactions configurables des tableaux.",
    ],
    Spoiler: [
        "Connects accessible spoiler reveal controls.",
        "Relie les contrôles accessibles de révélation des spoilers.",
    ],
    Overlay: [
        "Connects tooltip and popover placement and lifecycle.",
        "Relie le placement et le cycle de vie des infobulles et popovers.",
    ],
    Carousel: [
        "Connects carousel navigation, indicators and timing.",
        "Relie la navigation, les indicateurs et la temporisation du carrousel.",
    ],
    Toast: [
        "Connects notifications and their dismissal lifecycle.",
        "Relie les notifications et leur cycle de fermeture.",
    ],
    Accordion: [
        "Connects accordion sections and native disclosures.",
        "Relie les sections d’accordéon et les ouvertures natives.",
    ],
    Stepper: ["Connects step navigation and validation.", "Relie la navigation et la validation par étapes."],
    SelectSearch: [
        "Filters the choices of an existing native select.",
        "Filtre les choix d’une liste native existante.",
    ],
    Dropzone: [
        "Connects file selection and drop interactions.",
        "Relie la sélection et le dépôt de fichiers.",
    ],
    DateRange: [
        "Synchronizes bounds of a native date range.",
        "Synchronise les bornes d’une plage de dates native.",
    ],
    Chip: ["Connects removable and selectable chips.", "Relie les puces supprimables et sélectionnables."],
    Password: [
        "Connects password visibility and optional feedback.",
        "Relie la visibilité du mot de passe et les indications facultatives.",
    ],
    ScrollSpy: [
        "Tracks navigation targets during scrolling.",
        "Suit les cibles de navigation pendant le défilement.",
    ],
    Quantity: [
        "Connects quantity controls and native number input.",
        "Relie les contrôles de quantité et le champ numérique natif.",
    ],
    Duration: ["Connects editable duration fields.", "Relie les champs de durée modifiables."],
    SplitPane: [
        "Connects resizable panels and keyboard controls.",
        "Relie les panneaux redimensionnables et leurs contrôles clavier.",
    ],
    Filter: ["Applies local filters to related items.", "Applique des filtres locaux aux éléments associés."],
    BulkSelect: [
        "Coordinates selection across related checkboxes.",
        "Coordonne la sélection de cases à cocher associées.",
    ],
    Clipboard: [
        "Copies explicitly selected content to the clipboard.",
        "Copie le contenu explicitement choisi dans le presse-papiers.",
    ],
    ValidationSummary: [
        "Coordinates native validation messages and summary links.",
        "Coordonne les messages de validation native et les liens de synthèse.",
    ],
    InlineEdit: [
        "Connects editable text and confirmation controls.",
        "Relie le texte modifiable et les contrôles de confirmation.",
    ],
    ContextMenu: [
        "Connects context-menu interactions and positioning.",
        "Relie les interactions et le placement des menus contextuels.",
    ],
    CommandPalette: [
        "Connects command search and keyboard selection.",
        "Relie la recherche de commandes et la sélection clavier.",
    ],
    Reorder: [
        "Connects reordering controls and item positions.",
        "Relie les contrôles de réorganisation et les positions des éléments.",
    ],
    ColorPicker: [
        "Synchronizes color controls, opacity and outputs.",
        "Synchronise les contrôles de couleur, l’opacité et les sorties.",
    ],
    TransferList: [
        "Connects selection and transfers between lists.",
        "Relie la sélection et les transferts entre listes.",
    ],
    TextField: [
        "Connects text-field feedback and length constraints.",
        "Relie les indications des champs texte et les contraintes de longueur.",
    ],
    ScrollRegion: ["Connects controls for scrollable content.", "Relie les contrôles du contenu défilant."],
    ImageCompare: [
        "Connects image-comparison position and controls.",
        "Relie la position et les contrôles de comparaison d’images.",
    ],
    Lightbox: [
        "Connects gallery selection and enlarged media.",
        "Relie la sélection de galerie et les médias agrandis.",
    ],
    Repeater: [
        "Connects repeated form groups and their controls.",
        "Relie les groupes de formulaire répétables et leurs contrôles.",
    ],
    SearchField: [
        "Connects search fields and clear controls.",
        "Relie les champs de recherche et les contrôles d’effacement.",
    ],
    Conditional: [
        "Connects conditional visibility of form sections.",
        "Relie la visibilité conditionnelle des sections de formulaire.",
    ],
    FileField: [
        "Synchronizes file inputs and their feedback.",
        "Synchronise les champs de fichiers et leurs indications.",
    ],
    Calendar: [
        "Connects month navigation and calendar selection.",
        "Relie la navigation mensuelle et la sélection calendaire.",
    ],
    TagInput: [
        "Connects free-form tag entry and validation.",
        "Relie la saisie libre d’étiquettes et leur validation.",
    ],
    Kanban: [
        "Connects task movements and column constraints.",
        "Relie les déplacements de tâches et les contraintes de colonnes.",
    ],
    Interval: [
        "Coordinates two native range inputs and their bounds.",
        "Coordonne deux champs de plage natifs et leurs bornes.",
    ],
    PageList: [
        "Connects local pagination and page size.",
        "Relie la pagination locale et la taille de page.",
    ],
    Toggler: [
        "Applies declared state changes to configured targets.",
        "Applique les changements d’état déclarés aux cibles configurées.",
    ],
    NavOverflow: [
        "Moves overflowing navigation items into an additional menu.",
        "Déplace les éléments de navigation excédentaires dans un menu supplémentaire.",
    ],
    Combobox: [
        "Connects searchable selection and optional free entries.",
        "Relie la sélection avec recherche et les saisies libres facultatives.",
    ],
    DatePicker: [
        "Connects contextual date selection and calendar navigation.",
        "Relie la sélection contextuelle de dates et la navigation calendaire.",
    ],
};
const VerbDescriptions = {
    show: ["Shows the configured notification.", "Affiche la notification configurée."],
    close: ["Closes the configured notification.", "Ferme la notification configurée."],
    set: ["Applies the requested theme to the target.", "Applique le thème demandé à la cible."],
    announce: [
        "Updates the target live region with the supplied message.",
        "Met à jour la région dynamique cible avec le message fourni.",
    ],
    tokenize: [
        "Returns the lexical tokens of the supplied source.",
        "Retourne les jetons lexicaux du code source fourni.",
    ],
    highlight: [
        "Produces highlighted source using the configured language.",
        "Produit le code coloré selon le langage configuré.",
    ],
    register: [
        "Registers an additional syntax definition.",
        "Enregistre une définition syntaxique supplémentaire.",
    ],
    toggle: [
        "Requests a state transition for the configured control.",
        "Demande une transition d’état pour le contrôle configuré.",
    ],
    refresh: [
        "Refreshes the configured control against the current document.",
        "Actualise le contrôle configuré selon le document courant.",
    ],
};
function AddDocs(Ast, Path) {
    const Name = basename(Path, ".js"),
        Default = ApiDescriptions[Name];
    if (!Default) return;
    const Seen = new Set();
    traverse(Ast, {
        AssignmentExpression(P) {
            const R = P.node.right;
            if (
                R.type !== "CallExpression" ||
                R.callee.type !== "MemberExpression" ||
                R.callee.object.name !== "Object" ||
                R.callee.property.name !== "freeze" ||
                R.arguments[0]?.type !== "ObjectExpression"
            )
                return;
            const L = P.node.left;
            if (L.type !== "MemberExpression" || L.property.name !== Name.toLowerCase()) return;
            for (const Prop of R.arguments[0].properties) {
                if (Prop.type !== "ObjectProperty" || Prop.value.type !== "Identifier") continue;
                const Api = Prop.key.name ?? Prop.key.value;
                const Binding = P.scope.getBinding(Prop.value.name);
                if (!Binding || Seen.has(Binding)) continue;
                Seen.add(Binding);
                let Decl = Binding.path;
                if (Decl.isVariableDeclarator()) Decl = Decl.parentPath;
                if (!Decl.isFunctionDeclaration() && !Decl.isVariableDeclaration()) continue;
                const Description = VerbDescriptions[Api] ?? Default;
                if (Decl.node.leadingComments?.some((C) => C.value.includes("[EN]"))) continue;
                Decl.addComment("leading", `*\n * [EN] ${Description[0]}\n * [FR] ${Description[1]}\n `);
            }
        },
    });
}
async function Canonical(Code, Module) {
    const Result = await minify(Code, {
        module: Module,
        ecma: 2022,
        compress: false,
        mangle: { toplevel: true },
        format: { comments: false, semicolons: true },
    });
    return Result.code;
}
const Pending = [];
const Issues = [];
let Renamed = 0;
for (const Path of Files) {
    const Original = await readFile(Path, "utf8"),
        Module = Path.endsWith(".mjs"),
        Source = StripBanner(Original);
    let Code = Source;
    if (Migrate) {
        const Ast = parse(Source, { sourceType: Module ? "module" : "script" });
        AddDocs(Ast, Path);
        const Bindings = new Set(),
            OriginalPascal = new Set(),
            Global = new Set(),
            Chosen = [];
        traverse(Ast, {
            Scope(P) {
                for (const Binding of Object.values(P.scope.bindings)) {
                    Bindings.add(Binding);
                    if (/^[A-Z]/.test(Binding.identifier.name)) OriginalPascal.add(Binding.identifier.name);
                }
            },
            ReferencedIdentifier(P) {
                if (!P.scope.getBinding(P.node.name)) Global.add(P.node.name);
            },
        });
        for (const Binding of Bindings) {
            const Old = Binding.identifier.name;
            if (!/^[a-z_]/.test(Old) || PublicTopLevel(Binding, Module) || Exported(Binding)) continue;
            const Base = Pascal(Old);
            if (!/^[A-Z][A-Za-z0-9_$]*$/.test(Base)) continue;
            let Name = Base,
                Index = 0;
            while (
                Global.has(Name) ||
                OriginalPascal.has(Name) ||
                Chosen.some((C) => C.name === Name && Overlap(C.scope, Binding.scope)) ||
                Binding.scope.hasBinding(Name)
            ) {
                Name = Base + (++Index === 1 ? "Value" : `Value${Index}`);
            }
            Binding.scope.rename(Old, Name);
            Chosen.push({ name: Name, scope: Binding.scope });
            Renamed++;
        }
        Code = generate(Ast, { comments: true }).code;
    }
    if (!Migrate) {
        const Ast = parse(Code, { sourceType: Module ? "module" : "script" });
        const Seen = new Set();
        traverse(Ast, {
            Scope(P) {
                for (const Binding of Object.values(P.scope.bindings)) {
                    if (Seen.has(Binding)) continue;
                    Seen.add(Binding);
                    if (
                        /^[a-z_]/.test(Binding.identifier.name) &&
                        !(Binding.identifier.name === "_" && !Binding.referenced) &&
                        !PublicTopLevel(Binding, Module) &&
                        !Exported(Binding)
                    )
                        Issues.push(
                            relative(Root, Path) +
                                ": non-PascalCase local binding " +
                                Binding.identifier.name,
                        );
                }
            },
        });
    }
    const Formatted = await prettier.format(Banner(Path) + "\n" + Code, Format);
    if (Migrate) {
        const Before = await Canonical(Source, Module),
            After = await Canonical(StripBanner(Formatted), Module);
        if (Before !== After) {
            let I = 0;
            while (I < Before.length && Before[I] === After[I]) I++;
            Issues.push(
                `${relative(Root, Path)} normalized difference at ${I}: ${Before.slice(Math.max(0, I - 55), I + 100)} -> ${After.slice(Math.max(0, I - 55), I + 100)}`,
            );
        }
    }
    if (Formatted !== Original) Pending.push([Path, Formatted]);
}
if (Issues.length) {
    console.error(Issues.join("\n"));
    throw Error("JavaScript convention check failed; no files written.");
}
if (Write) {
    for (const [Path, Code] of Pending) await writeFile(Path, Code, "utf8");
    console.log(`Formatted ${Pending.length}/${Files.length} sources; ${Renamed} local binding renames.`);
} else {
    if (Pending.length) {
        console.error(Pending.map(([Path]) => relative(Root, Path)).join("\n"));
        process.exitCode = 1;
    } else console.log(`All ${Files.length} JavaScript sources match the format and license header.`);
}
