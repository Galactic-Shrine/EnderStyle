/*!
 * EnderStyle v1.0.0 flags
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    const Input = document.querySelector("#flag-search"),
        Status = document.querySelector("#flag-result");
    if (!Input || !Status) return;
    const Cards = [...document.querySelectorAll("[data-flag-card]")];
    const Normalize = (S) => {
        let Text = S.normalize("NFKC").toLowerCase();
        const LocaleValue = document.documentElement.lang.split("-")[0].toLowerCase();
        if (LocaleValue === "ja") return Text.trim();
        Text = Text.normalize("NFD").replace(/\p{M}/gu, "");
        return (LocaleValue === "de" ? Text.replace(/ß/g, "ss") : Text).trim();
    };
    for (const Card of Cards) {
        const Code = Card.dataset.flagCard;
        const Label = globalThis.EnderStyleFlagName(Code);
        Card.querySelector("[data-flag-name]").textContent = Label;
        Card.dataset.flagLabel = Normalize(Label + " " + Code);
    }
    const Locale = document.documentElement.lang.split("-")[0];
    const Collator = new Intl.Collator(Locale, {
        sensitivity: "base",
        numeric: true,
    });
    for (const Grid of document.querySelectorAll(".flag-grid")) {
        const Members = [...Grid.querySelectorAll("[data-flag-card]")];
        Members.sort(
            (A, B) =>
                Collator.compare(
                    A.querySelector("[data-flag-name]").textContent,
                    B.querySelector("[data-flag-name]").textContent,
                ) || A.dataset.flagCard.localeCompare(B.dataset.flagCard),
        );
        Grid.append(...Members);
    }
    const SizeControl = document.querySelector("#flag-size");
    const RadiusControl = document.querySelector("#flag-radius");
    const ShapeControl = document.querySelector("#flag-shape");
    const Radii = ["es-rounded-sm", "es-rounded-md", "es-rounded-lg", "es-rounded-pill"];
    const Shapes = [
        "es-rounded-sm",
        "es-rounded-md",
        "es-rounded-lg",
        "es-rounded-circle",
        "es-shape-hexagon",
        "es-shape-octagon",
        "es-shape-diamond",
        "es-shape-pentagon",
        "es-shape-shield",
    ];
    const Sizes = [16, 20, 24, 32, 40];
    // [EN] Serialize copyable snippets in an inert document to avoid image downloads.
    // [FR] Sérialise le code à copier dans un document inerte, sans télécharger les images.
    const SnippetDocument = document.implementation.createHTMLDocument("");
    function UpdateSamples() {
        const Size = Sizes.includes(Number(SizeControl?.value)) ? Number(SizeControl.value) : 24;
        const Radius = Radii.includes(RadiusControl?.value) ? RadiusControl.value : "";
        const Shape = Shapes.includes(ShapeControl?.value) ? ShapeControl.value : "";
        const Root = document.querySelector("main");
        Root.style.setProperty("--es-flag-preview-size", Size + "px");
        for (const Card of Cards) {
            const Code = Card.dataset.flagCard;
            const Label = Card.querySelector("[data-flag-name]").textContent;
            const Images = [],
                Classes = [];
            const Previews = Card.querySelectorAll(".flag-samples img");
            for (const Square of [false, true]) {
                const Style = Square ? Shape : Radius;
                const Preview = Previews[Number(Square)];
                Preview.classList.remove(...new Set([...Radii, ...Shapes]));
                if (Style) Preview.classList.add(Style);
                const Img = SnippetDocument.createElement("img");
                Img.setAttribute(
                    "src",
                    "./Dist/Images/Flags/" + (Square ? "1x1" : "4x3") + "/" + Code + ".svg",
                );
                Img.setAttribute("alt", Label);
                Img.setAttribute("width", Square ? "96" : "128");
                Img.setAttribute("height", "96");
                Img.style.height = Size + "px";
                Img.style.width = "auto";
                if (Style) Img.classList.add(Style);
                Images.push(Img.outerHTML);
                const Span = SnippetDocument.createElement("span");
                Span.className =
                    "es-flag es-flag-" +
                    Code +
                    (Square ? " es-flag--square" : "") +
                    (Style ? " " + Style : "");
                Span.setAttribute("role", "img");
                Span.setAttribute("aria-label", Label);
                Span.style.fontSize = Size + "px";
                Classes.push(Span.outerHTML);
            }
            Card.querySelector("[data-flag-code=image]").textContent = Images.join("\n");
            Card.querySelector("[data-flag-code=classes]").textContent = Classes.join("\n");
        }
    }
    SizeControl?.addEventListener("change", UpdateSamples);
    RadiusControl?.addEventListener("change", UpdateSamples);
    ShapeControl?.addEventListener("change", UpdateSamples);
    UpdateSamples();
    function Filter() {
        const Words = Normalize(Input.value).split(/\s+/).filter(Boolean);
        let Count = 0;
        for (const Card of Cards) {
            const Visible = Words.every((Word) => Card.dataset.flagLabel.includes(Word));
            Card.hidden = !Visible;
            if (Visible) Count++;
        }
        for (const Group of document.querySelectorAll("[data-flag-group]"))
            Group.hidden = !Group.querySelector("[data-flag-card]:not([hidden])");
        const LocaleValue = document.documentElement.lang.split("-")[0].toLowerCase();
        const Packs = globalThis.EnderDocSearchLocales || {};
        const Template =
            Packs[LocaleValue]?.[Count === 1 ? "flags.one" : "flags.many"] ??
            "{count} drapeau" + (Count === 1 ? "" : "x") + " sur {total}";
        Status.textContent = Template.replace("{count}", Count).replace("{total}", Cards.length);
    }
    Input.addEventListener("input", Filter);
    Filter();
    function Reveal(Id) {
        if (!Id?.startsWith("flag-")) return;
        const Card = document.getElementById(Id);
        if (Card?.hidden) {
            Input.value = "";
            Filter();
        }
        if (Card)
            Card.scrollIntoView({
                block: "start",
            });
    }
    window.addEventListener("hashchange", () => Reveal(location.hash.slice(1)));
    document.addEventListener("enderstyle:search-navigate", (Event) => Reveal(Event.detail));
})();
