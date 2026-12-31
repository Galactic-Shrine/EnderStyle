/*!
 * EnderStyle v1.0.0 Syntax
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.syntax) return;
    const LIMIT = 250000,
        TOKENS = 50000;
    const Types = new Set([
        "plain",
        "comment",
        "tag",
        "attribute",
        "string",
        "keyword",
        "number",
        "operator",
        "punctuation",
        "property",
        "selector",
        "variable",
        "function",
        "directive",
        "constant",
        "entity",
    ]);
    const Aliases = new Map([
        ["htm", "html"],
        ["xml", "html"],
        ["svg", "html"],
        ["js", "javascript"],
        ["mjs", "javascript"],
        ["sass", "scss"],
        ["py", "python"],
        ["cs", "csharp"],
        ["c#", "csharp"],
        ["c++", "cpp"],
    ]);
    const Custom = new Map();
    const Wordsets = {
        javascript: new Set(
            "as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch throw try typeof var void while with yield".split(
                " ",
            ),
        ),
        php: new Set(
            "abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield".split(
                " ",
            ),
        ),
        json: new Set(),
    };
    const Constants = new Set([
        "true",
        "false",
        "null",
        "undefined",
        "NaN",
        "Infinity",
        "TRUE",
        "FALSE",
        "NULL",
    ]);
    function Plain(S) {
        return S
            ? [
                  {
                      type: "plain",
                      value: S,
                  },
              ]
            : [];
    }
    function Collector() {
        const Tokens = [];
        return {
            tokens: Tokens,
            add(Type, Value) {
                if (!Value) return;
                const Last = Tokens[Tokens.length - 1];
                if (Last?.type === Type) Last.value += Value;
                else
                    Tokens.push({
                        type: Type,
                        value: Value,
                    });
                if (Tokens.length > TOKENS) throw new RangeError("Token limit");
            },
            append(Items) {
                for (const X of Items) this.add(X.type, X.value);
            },
        };
    }
    function Sticky(Re, Source, I) {
        Re.lastIndex = I;
        return Re.exec(Source)?.[0] ?? "";
    }
    const Space = /\s+/y,
        Identifier = /[$_\p{ID_Start}][$\u200c\u200d_\p{ID_Continue}]*/uy;
    const NumberValue =
        /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?)/y;
    const CssWord = /(?:--)?[-_a-zA-Z][-\w]*/y;
    const TagWord = /[a-zA-Z_][\w:.-]*/y,
        AttrWord = /[^\s"'<>/=]+/y;
    function EndAt(Source, I, Needle) {
        const End = Source.indexOf(Needle, I);
        return End < 0 ? Source.length : End + Needle.length;
    }
    function LineEnd(Source, I, StopPhp = false) {
        let J = I;
        while (
            J < Source.length &&
            Source[J] !== "\n" &&
            Source[J] !== "\r" &&
            !(StopPhp && Source.startsWith("?>", J))
        )
            J++;
        return J;
    }
    function Quoted(Source, I, Q) {
        let J = I + 1;
        while (J < Source.length) {
            if (Source[J] === "\\") {
                J = Math.min(J + 2, Source.length);
                continue;
            }
            if (Source[J++] === Q) break;
        }
        return J;
    }
    // A bounded lexical scanner, not a compiler or formatter: preserves every byte of text.
    function LexCode(Source, Lang, StopPhp = false, Start = 0) {
        const C = Collector();
        let I = Start,
            Depth = 0,
            Previous = "";
        const Css = Lang === "css" || Lang === "scss",
            Scss = Lang === "scss",
            Php = Lang === "php",
            Js = Lang === "javascript",
            Json = Lang === "json";
        function Take(Type, End) {
            const V = Source.slice(I, End);
            C.add(Type, V);
            if (Type !== "plain" && Type !== "comment") Previous = V;
            I = End;
        }
        while (I < Source.length) {
            if (StopPhp && Source.startsWith("?>", I)) break;
            const Ch = Source[I],
                Next = Source[I + 1];
            let M = Sticky(Space, Source, I);
            if (M) {
                Take("plain", I + M.length);
                continue;
            }
            if (Source.startsWith("/*", I) && !Json) {
                Take("comment", EndAt(Source, I + 2, "*/"));
                continue;
            }
            if ((Js || Php || Scss) && Source.startsWith("//", I)) {
                Take("comment", LineEnd(Source, I, StopPhp));
                continue;
            }
            if (Php && Ch === "#" && Next !== "[") {
                Take("comment", LineEnd(Source, I, StopPhp));
                continue;
            }
            if (Ch === '"' || Ch === "'" || (Js && Ch.charCodeAt(0) === 96)) {
                Take("string", Quoted(Source, I, Ch));
                continue;
            }
            if (Php && Source.startsWith("<<<", I)) {
                const Header = Source.slice(I, LineEnd(Source, I)).match(
                    /^<<<[ \t]*['"]?([A-Za-z_]\w*)['"]?[ \t]*$/,
                );
                if (Header) {
                    let J = LineEnd(Source, I);
                    while (J < Source.length) {
                        while (Source[J] === "\r" || Source[J] === "\n") J++;
                        const End = LineEnd(Source, J);
                        if (Source.slice(J, End).trim().replace(/;$/, "") === Header[1]) {
                            J = End;
                            break;
                        }
                        J = End;
                    }
                    Take("string", J);
                    continue;
                }
            }
            if (Php && Source.startsWith("<?", I)) {
                M = Sticky(/<\?(?:php|=)?/iy, Source, I);
                Take("directive", I + M.length);
                continue;
            }
            if (Php && Source.startsWith("?>", I)) {
                Take("directive", I + 2);
                continue;
            }
            if ((Php || Scss) && Ch === "$") {
                M = Sticky(Identifier, Source, I);
                if (M && M.length > 1) {
                    Take("variable", I + M.length);
                    continue;
                }
            }
            if (Css && Ch === "@") {
                M = Sticky(CssWord, Source, I + 1);
                if (M) {
                    Take("directive", I + 1 + M.length);
                    continue;
                }
            }
            if (Css && Ch === "#") {
                M = Sticky(/#[a-fA-F0-9]{3,8}(?![\w-])/y, Source, I);
                if (M && Depth) {
                    Take("constant", I + M.length);
                    continue;
                }
                M = Sticky(CssWord, Source, I + 1);
                if (M) {
                    Take("selector", I + 1 + M.length);
                    continue;
                }
            }
            if (Css && Ch === "." && Next && !/\d/.test(Next)) {
                M = Sticky(CssWord, Source, I + 1);
                if (M) {
                    Take("selector", I + 1 + M.length);
                    continue;
                }
            }
            M = Sticky(NumberValue, Source, I);
            if (M) {
                Take("number", I + M.length);
                continue;
            }
            if (
                Js &&
                Ch === "/" &&
                (!Previous ||
                    ["=", "(", ":", ",", "[", "return", "=>", "!", "?", "{", ";"].includes(Previous))
            ) {
                let J = I + 1,
                    Cl = false,
                    Done = false;
                for (; J < Source.length && Source[J] !== "\n" && Source[J] !== "\r"; J++) {
                    if (Source[J] === "\\") {
                        J++;
                        continue;
                    }
                    if (Source[J] === "[") Cl = true;
                    else if (Source[J] === "]") Cl = false;
                    else if (Source[J] === "/" && !Cl) {
                        J++;
                        while (/[a-z]/i.test(Source[J] ?? "")) J++;
                        Done = true;
                        break;
                    }
                }
                if (Done) {
                    Take("string", J);
                    continue;
                }
            }
            M = Sticky(Css ? CssWord : Identifier, Source, I);
            if (M) {
                let After = I + M.length;
                while (After < Source.length && /\s/.test(Source[After])) After++;
                const Word = Php ? M.toLowerCase() : M;
                const Type = Constants.has(M)
                    ? "constant"
                    : Wordsets[Lang]?.has(Word)
                      ? "keyword"
                      : Css && Depth && Source[After] === ":"
                        ? "property"
                        : Css && Depth === 0 && Source[After] !== "("
                          ? "selector"
                          : Source[After] === "("
                            ? "function"
                            : Css && M.startsWith("--")
                              ? "variable"
                              : "plain";
                Take(Type, I + M.length);
                continue;
            }
            if (Ch === "{") Depth++;
            else if (Ch === "}") Depth = Math.max(0, Depth - 1);
            const Op = Sticky(
                /(?:===|!==|=>|->|::|\?\?|\?\.|\+\+|--|&&|\|\||==|!=|<=|>=|[=+\-*\/%!?&|^~<>])/y,
                Source,
                I,
            );
            if (Op) {
                Take("operator", I + Op.length);
                continue;
            }
            Take("[]{}(),;:.".includes(Ch) ? "punctuation" : "plain", I + 1);
        }
        return {
            tokens: C.tokens,
            end: I,
        };
    }
    function LexMarkup(Source) {
        const C = Collector();
        let I = 0;
        while (I < Source.length) {
            if (Source.startsWith("<!--", I)) {
                const JValue = EndAt(Source, I + 4, "-->");
                C.add("comment", Source.slice(I, JValue));
                I = JValue;
                continue;
            }
            if (Source.startsWith("<?", I)) {
                const Opening = Sticky(/<\?(?:php|=)?/iy, Source, I);
                C.add("directive", Opening);
                const R = LexCode(Source, "php", true, I + Opening.length);
                C.append(R.tokens);
                I = R.end;
                if (Source.startsWith("?>", I)) {
                    C.add("directive", "?>");
                    I += 2;
                }
                continue;
            }
            if (/^<!doctype\b/i.test(Source.slice(I, I + 10))) {
                const JValue = EndAt(Source, I + 2, ">");
                C.add("directive", Source.slice(I, JValue));
                I = JValue;
                continue;
            }
            if (
                Source[I] === "<" &&
                (/[A-Za-z]/.test(Source[I + 1] ?? "") ||
                    (Source[I + 1] === "/" && /[A-Za-z]/.test(Source[I + 2] ?? "")))
            ) {
                const Close = Source[I + 1] === "/",
                    Prefix = Close ? "</" : "<";
                C.add("punctuation", Prefix);
                I += Prefix.length;
                const Name = Sticky(TagWord, Source, I);
                C.add("tag", Name);
                I += Name.length;
                let Self = false;
                while (I < Source.length) {
                    let M = Sticky(Space, Source, I);
                    if (M) {
                        C.add("plain", M);
                        I += M.length;
                        continue;
                    }
                    if (Source.startsWith("/>", I)) {
                        C.add("punctuation", "/>");
                        I += 2;
                        Self = true;
                        break;
                    }
                    if (Source[I] === ">") {
                        C.add("punctuation", ">");
                        I++;
                        break;
                    }
                    if (Source[I] === '"' || Source[I] === "'") {
                        const JValue = Quoted(Source, I, Source[I]);
                        C.add("string", Source.slice(I, JValue));
                        I = JValue;
                        continue;
                    }
                    if (Source[I] === "=") {
                        C.add("operator", "=");
                        I++;
                        continue;
                    }
                    M = Sticky(AttrWord, Source, I);
                    if (M) {
                        C.add("attribute", M);
                        I += M.length;
                        continue;
                    }
                    C.add("plain", Source[I++]);
                }
                const Lower = Name.toLowerCase();
                if (!Close && !Self && (Lower === "script" || Lower === "style")) {
                    const Match = new RegExp("</" + Lower + "\\s*>", "ig");
                    Match.lastIndex = I;
                    const Found = Match.exec(Source),
                        JValue = Found?.index ?? Source.length;
                    C.append(
                        LexCode(Source.slice(I, JValue), Lower === "script" ? "javascript" : "css").tokens,
                    );
                    I = JValue;
                }
                continue;
            }
            if (Source[I] === "&") {
                const Entity = Sticky(/&(?:#[xX][0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]+);/y, Source, I);
                if (Entity) {
                    C.add("entity", Entity);
                    I += Entity.length;
                    continue;
                }
            }
            let J = I + 1;
            while (J < Source.length && Source[J] !== "<" && Source[J] !== "&") J++;
            C.add("plain", Source.slice(I, J));
            I = J;
        }
        return C.tokens;
    }
    function Normalize(Value) {
        const S = String(Value ?? "")
            .trim()
            .toLowerCase();
        return Aliases.get(S) ?? S;
    }
    /**
     * [EN] Returns the lexical tokens of the supplied source.
     * [FR] Retourne les jetons lexicaux du code source fourni.
     */
    function Tokenize(Input, Language) {
        const Source = String(Input ?? ""),
            Lang = Normalize(Language);
        if (Source.length > LIMIT) return Plain(Source);
        try {
            let Result;
            if (Custom.has(Lang)) Result = Custom.get(Lang)(Source);
            else if (Lang === "html" || (Lang === "php" && /<\?(?:php|=)?/i.test(Source)))
                Result = LexMarkup(Source);
            else if (["css", "scss", "javascript", "php", "json"].includes(Lang))
                Result = LexCode(Source, Lang).tokens;
            else return Plain(Source);
            if (
                !Array.isArray(Result) ||
                Result.length > TOKENS ||
                Result.some((T) => !T || !Types.has(T.type) || typeof T.value !== "string") ||
                Result.map((T) => T.value).join("") !== Source
            )
                return Plain(Source);
            return Result;
        } catch {
            return Plain(Source);
        }
    }
    /**
     * [EN] Registers an additional syntax definition.
     * [FR] Enregistre une définition syntaxique supplémentaire.
     */
    function Register(Name, Lexer) {
        const Lang = Normalize(Name);
        if (
            !/^[a-z][a-z0-9-]*$/.test(Lang) ||
            ["html", "css", "scss", "javascript", "php", "json"].includes(Lang) ||
            typeof Lexer !== "function" ||
            Custom.has(Lang)
        )
            return false;
        Custom.set(Lang, Lexer);
        return true;
    }
    /**
     * [EN] Produces highlighted source using the configured language.
     * [FR] Produit le code coloré selon le langage configuré.
     */
    function Highlight(ElementValue, Language) {
        if (!(ElementValue instanceof Element) || !["CODE", "PRE"].includes(ElementValue.tagName))
            return false;
        const Source = ElementValue.textContent ?? "",
            Tokens = Tokenize(Source, Language ?? ElementValue.getAttribute("data-es-language")),
            Doc = ElementValue.ownerDocument,
            Frag = Doc.createDocumentFragment();
        for (const T of Tokens) {
            if (T.type === "plain") Frag.append(Doc.createTextNode(T.value));
            else {
                const Span = Doc.createElement("span");
                Span.className = "es-syntax-" + T.type;
                Span.textContent = T.value;
                Frag.append(Span);
            }
        }
        ElementValue.replaceChildren(Frag);
        ElementValue.classList.add("es-code");
        return true;
    }
    Ns.syntax = Object.freeze({
        tokenize: Tokenize,
        highlight: Highlight,
        register: Register,
    });
    const Boot = () => document.querySelectorAll("code[data-es-language]").forEach((E) => Highlight(E));
    if (typeof document !== "undefined") {
        if (document.readyState === "loading")
            document.addEventListener("DOMContentLoaded", Boot, {
                once: true,
            });
        else Boot();
    }
})();

;
const Api = globalThis.EnderStyle.syntax;
export default Api;
export const tokenize = Api.tokenize;
export const highlight = Api.highlight;
export const register = Api.register;
