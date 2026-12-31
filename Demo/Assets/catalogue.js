/*!
 * EnderStyle v1.0.0 catalogue
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
/* EnderStyle demo-only enhancements. Source is always plain accessible text without JS. */
(() => {
    "use strict";

    const Locale = () => document.documentElement.lang.split("-")[0].toLowerCase();
    const Tr = (Key, Values = {}, Fallback = "") => {
        const Packs = globalThis.EnderDocSearchLocales || {};
        return (Packs[Locale()]?.[Key] ?? Packs.fr?.[Key] ?? Fallback).replace(/\{(\w+)\}/g, (_, Name) =>
            String(Values[Name] ?? ""),
        );
    };
    function Init() {
        document.querySelectorAll("button[data-doc-copy]").forEach((Button) => {
            const Code = document.getElementById(Button.dataset.docCopy);
            const Status = Button.nextElementSibling;
            if (!Code || !Status) return;
            Button.hidden = false;
            Button.addEventListener("click", async () => {
                if (navigator.clipboard?.writeText) {
                    try {
                        await navigator.clipboard.writeText(Code.textContent);
                        Status.textContent = Tr("copy.success", {}, "Code copié.");
                        return;
                    } catch {}
                }
                const Selection = globalThis.getSelection(),
                    Range = document.createRange();
                Range.selectNodeContents(Code);
                Selection?.removeAllRanges();
                Selection?.addRange(Range);
                Status.textContent = Tr("copy.fallback", {}, "Code sélectionné. Copiez avec Ctrl+C.");
            });
        });
        document.querySelectorAll("form[data-doc-validation-demo]").forEach((Form) => {
            const Output = Form.querySelector("[data-doc-validation-status]");
            Form.addEventListener("submit", (Event) => {
                Event.preventDefault();
                if (Output) Output.textContent = Output.dataset.docValidationSuccess ?? "";
            });
            Form.addEventListener("reset", () => {
                if (Output) Output.textContent = "";
            });
            Form.addEventListener(
                "invalid",
                () => {
                    if (Output) Output.textContent = "";
                },
                true,
            );
        });
        document.querySelectorAll("[data-doc-context-demo]").forEach((Root) => {
            const Output = Root.querySelector("[data-doc-context-result]");
            Root.addEventListener("click", (Event) => {
                const Button = Event.target.closest("[data-es-context-panel] button:not(:disabled)");
                if (Button && Output) Output.textContent = Button.textContent.trim();
            });
        });
        document.querySelectorAll("[data-doc-command-demo]").forEach((Root) => {
            const Output = Root.querySelector("[data-doc-command-result]");
            Root.addEventListener("click", (Event) => {
                const Button = Event.target.closest("[data-es-command-item] button:not(:disabled)");
                if (Button && Output) Output.textContent = Button.textContent.trim();
            });
        });
        const Input = document.querySelector("[data-doc-search]");
        if (Input) {
            Input.closest(".doc-filter").hidden = false;
            const Tiles = [...document.querySelectorAll("[data-doc-tile]")],
                Status = document.querySelector("[data-doc-count]");
            Input.addEventListener("input", () => {
                let Visible = 0;
                const Q = Input.value.trim().toLocaleLowerCase(Locale());
                for (const Tile of Tiles) {
                    Tile.hidden = !Tile.querySelector(".doc-tile__info")
                        .textContent.toLocaleLowerCase(Locale())
                        .includes(Q);
                    if (!Tile.hidden) Visible++;
                }
                document.querySelectorAll("[data-doc-section]").forEach((Section) => {
                    Section.hidden = !Section.querySelector("[data-doc-tile]:not([hidden])");
                });
                if (Status)
                    Status.textContent = Tr(
                        Visible === 1 ? "catalogue.one" : "catalogue.many",
                        {
                            count: Visible,
                        },
                        "{count} page" + (Visible === 1 ? "" : "s"),
                    );
            });
        }
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Init, {
            once: true,
        });
    else Init();
})();
