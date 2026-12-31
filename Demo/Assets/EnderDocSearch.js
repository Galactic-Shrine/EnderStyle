/*!
 * EnderStyle v1.0.0 EnderDocSearch
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    const Dictionaries = globalThis.EnderDocSearchLocales || {};
    const Normalize = (Value) => {
        let Text = String(Value ?? "")
            .normalize("NFKC")
            .toLowerCase();
        const Lang = Language();
        if (Lang === "ja") return Text.trim();
        Text = Text.normalize("NFD").replace(/\p{M}/gu, "");
        return (Lang === "de" ? Text.replace(/ß/g, "ss") : Text).trim();
    };
    const Words = (Value) => Normalize(Value).split(/\s+/).filter(Boolean);
    const Matches = (Value, Query) => Words(Query).every((Word) => Normalize(Value).includes(Word));
    const Language = () => document.documentElement.lang.toLowerCase().split("-")[0];
    const Tr = (Key, Values = {}) => {
        const Template = Dictionaries[Language()]?.[Key] ?? Dictionaries.en?.[Key] ?? Key;
        return Template.replace(/\{([\w]+)\}/g, (_, Name) => String(Values[Name] ?? ""));
    };
    function Element(Tag, ClassName, Text) {
        const E = document.createElement(Tag);
        if (ClassName) E.className = ClassName;
        if (Text !== undefined) E.textContent = Text;
        return E;
    }
    function LocateHeading() {
        const Hash = location.hash;
        if (!Hash.startsWith("#es-find=")) return;
        let Text;
        try {
            Text = decodeURIComponent(Hash.slice(9));
        } catch {
            return;
        }
        const Main = document.querySelector(".es-doc-layout > main,body > main");
        if (!Main) return;
        const Heading = [...Main.querySelectorAll("h1,h2,h3")].find(
            (E) => Normalize(E.textContent) === Normalize(Text),
        );
        if (!Heading) return;
        Heading.setAttribute("tabindex", "-1");
        Heading.focus({
            preventScroll: true,
        });
        Heading.scrollIntoView({
            block: "start",
        });
    }
    function GlobalSearch() {
        const Nav = document.querySelector("#doc-shell-navbar,#main-navbar,#edge-top-nav"),
            Actions = Nav?.querySelector(".es-navbar__actions");
        const Index = Array.isArray(globalThis.EnderDocSearchIndex)
            ? globalThis.EnderDocSearchIndex.map((Record) =>
                  Record.flagCode
                      ? {
                            ...Record,
                            title:
                                (globalThis.EnderStyleFlagName?.(Record.flagCode) ??
                                    Record.flagCode.toUpperCase()) +
                                " (" +
                                Record.flagCode.toUpperCase() +
                                ")",
                        }
                      : Record,
              )
            : null;
        if (!Actions || !Array.isArray(Index) || !globalThis.EnderStyle?.dialog) return;
        const Li = Element("li"),
            Button = Element("button", "es-button es-button--secondary es-doc-search-trigger");
        Button.type = "button";
        Button.dataset.esDocGlobalOpen = "";
        Button.dataset.esDialogOpen = "es-doc-search-dialog";
        Button.setAttribute("aria-label", Tr("global.open"));
        Button.title = Tr("global.open");
        const Svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        Svg.setAttribute("viewBox", "0 0 24 24");
        Svg.setAttribute("class", "es-icon");
        Svg.setAttribute("aria-hidden", "true");
        Svg.setAttribute("fill", "none");
        Svg.setAttribute("stroke", "currentColor");
        Svg.setAttribute("stroke-width", "1.8");
        Svg.setAttribute("stroke-linecap", "round");
        const Circle = document.createElementNS(Svg.namespaceURI, "circle");
        Circle.setAttribute("cx", "10.5");
        Circle.setAttribute("cy", "10.5");
        Circle.setAttribute("r", "6.5");
        const Path = document.createElementNS(Svg.namespaceURI, "path");
        Path.setAttribute("d", "m15.2 15.2 5.3 5.3");
        Svg.append(Circle, Path);
        Button.append(Svg, Element("span", "es-doc-search-trigger-label", Tr("global.short")));
        Li.append(Button);
        Actions.prepend(Li);
        const Dialog = Element("dialog", "es-dialog es-doc-search-dialog");
        Dialog.id = "es-doc-search-dialog";
        Dialog.setAttribute("aria-labelledby", "es-doc-search-title");
        const Header = Element("header", "es-dialog__header"),
            Title = Element("h2", "es-dialog__title", Tr("global.title"));
        Title.id = "es-doc-search-title";
        Header.append(Title);
        const Body = Element("div", "es-dialog__body"),
            Label = Element("label", "es-label", Tr("global.open"));
        Label.htmlFor = "es-doc-global-input";
        const Input = Element("input", "es-input");
        Input.id = Label.htmlFor;
        Input.type = "search";
        Input.placeholder = Tr("global.placeholder");
        Input.autofocus = true;
        Input.autocomplete = "off";
        const Status = Element("p", "es-doc-search-status", Tr("global.hint"));
        Status.setAttribute("role", "status");
        const List = Element("ul", "es-sidebar__list es-doc-search-results");
        List.dataset.esDocResults = "";
        Body.append(Label, Input, Status, List);
        const Footer = Element("footer", "es-dialog__footer"),
            Form = Element("form");
        Form.method = "dialog";
        const Close = Element("button", "es-button es-button--secondary", Tr("global.close"));
        Close.type = "submit";
        Form.append(Close);
        Footer.append(Form);
        Dialog.append(Header, Body, Footer);
        document.body.append(Dialog);
        globalThis.EnderStyle.dialog.init(Button);
        function Render() {
            List.replaceChildren();
            const Query = Input.value.trim();
            if (!Query) {
                Status.textContent = Tr("global.hint");
                return;
            }
            const Found = Index.filter((Record) =>
                Matches(Record.title + " " + Record.page + " " + (Record.aliases ?? ""), Query),
            ).sort((A, B) => {
                const Q = Normalize(Query);
                const Score = (R) =>
                    Number(Normalize(R.title) === Q || R.flagCode === Q) * 100 +
                    Number(Normalize(R.title).startsWith(Q)) * 40 +
                    Number(Matches(R.title, Q)) * 20 +
                    Number(!R.heading) * (Matches(R.title, Q) ? 15 : 0) +
                    Number(Normalize(R.aliases).includes(Q)) * 10;
                return Score(B) - Score(A);
            });
            Status.textContent = Found.length
                ? Tr("global.count", {
                      count: Found.length,
                  })
                : Tr("global.empty");
            for (const Record of Found.slice(0, 40)) {
                if (!/^[a-z0-9-]+\.html$/.test(Record.href)) continue;
                const Item = Element("li"),
                    A = Element("a", "es-sidebar__link");
                A.href =
                    Record.href +
                    (Record.anchor && /^[a-zA-Z0-9_-]+$/.test(Record.anchor)
                        ? "#" + Record.anchor
                        : Record.heading
                          ? "#es-find=" + encodeURIComponent(Record.title)
                          : "");
                A.append(Element("strong", "", Record.title), Element("small", "", Record.page));
                A.addEventListener("click", () => {
                    Dialog.close();
                    if (Record.anchor && new URL(A.href).pathname === location.pathname)
                        document.dispatchEvent(
                            new CustomEvent("enderstyle:search-navigate", {
                                detail: Record.anchor,
                            }),
                        );
                });
                Item.append(A);
                List.append(Item);
            }
        }
        Input.addEventListener("input", Render);
        Button.addEventListener("click", () => {
            Input.focus();
            Render();
        });
        Dialog.addEventListener("close", () => {
            Input.value = "";
            Render();
        });
        Dialog.addEventListener(
            "keydown",
            (E) => {
                if (E.isComposing || E.keyCode === 229) return;
                if (E.key === "Escape") {
                    E.preventDefault();
                    E.stopPropagation();
                    Dialog.close();
                }
            },
            true,
        );
        Input.addEventListener("keydown", (E) => {
            if (E.isComposing || E.keyCode === 229) return;
            if (E.key === "ArrowDown") {
                const First = List.querySelector("a");
                if (First) {
                    E.preventDefault();
                    First.focus();
                }
            }
        });
        List.addEventListener("keydown", (E) => {
            if (E.isComposing || E.keyCode === 229 || !["ArrowDown", "ArrowUp"].includes(E.key)) return;
            const Links = [...List.querySelectorAll("a")],
                I = Links.indexOf(document.activeElement);
            if (I < 0) return;
            E.preventDefault();
            if (E.key === "ArrowUp" && I === 0) Input.focus();
            else Links[Math.max(0, Math.min(Links.length - 1, I + (E.key === "ArrowDown" ? 1 : -1)))].focus();
        });
    }
    function LocalSearch() {
        const Main = document.querySelector(".es-doc-layout > main");
        if (!Main || Main.querySelector("[data-doc-search],[data-icon-search]")) return;
        const Cards = [...Main.querySelectorAll(".gallery-card,.doc-card")];
        if (Cards.length < 2) return;
        const Box = Element("div", "es-doc-local-search"),
            Label = Element("label", "es-label", Tr("local.label")),
            Input = Element("input", "es-input"),
            Status = Element(
                "p",
                "es-doc-search-status",
                Tr("local.count", {
                    count: Cards.length,
                }),
            );
        Input.id = "es-doc-local-input";
        Input.type = "search";
        Input.placeholder = Tr("local.placeholder");
        Label.htmlFor = Input.id;
        Status.setAttribute("role", "status");
        Box.append(Label, Input, Status);
        (Cards[0].closest(".es-doc-index-grid") ?? Cards[0]).before(Box);
        const Descriptions = Cards.map((Card) => ({
            card: Card,
            text:
                (Card.querySelector(".gallery-meta,.doc-meta") ?? Card).textContent +
                " " +
                (Card.querySelector("[data-doc-category]")?.dataset.docCategory ?? ""),
        }));
        const Update = () => {
            let Count = 0;
            Descriptions.forEach(({ card: Card, text: Text }) => {
                Card.hidden = !Matches(Text, Input.value);
                if (!Card.hidden) Count++;
            });
            Status.textContent = Count
                ? Tr("local.count", {
                      count: Count,
                  })
                : Tr("local.empty");
        };
        Input.addEventListener("input", Update);
    }
    function Boot() {
        GlobalSearch();
        LocalSearch();
        LocateHeading();
        addEventListener("hashchange", LocateHeading);
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();
