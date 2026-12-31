/*!
 * EnderStyle v1.0.0 EnderIconSearch
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    function Init() {
        const Search = document.querySelector("#icon-query"),
            Box = document.querySelector("#catalog-search");
        if (!Search || !Box) return;
        Box.hidden = false;
        const Size = document.querySelector("#icon-size"),
            SizeField = document.querySelector("#icon-size-field");
        if (Size && SizeField) {
            const ApplySize = () => {
                const Value = Number(Size.value);
                document
                    .querySelector("main")
                    .style.setProperty(
                        "--es-icon-preview-size",
                        ([16, 20, 24, 32, 40].includes(Value) ? Value : 24) + "px",
                    );
            };
            SizeField.hidden = false;
            Size.addEventListener("change", ApplySize);
            ApplySize();
        }
        const Packs = globalThis.EnderIconSearchLocales || {},
            Language = document.documentElement.lang.split("-")[0].toLowerCase();
        const T = (Key, Data) =>
            String(Packs[Language]?.[Key] ?? Packs.en?.[Key] ?? Key).replace(/\{(\w+)\}/g, (_, Name) =>
                String(Data[Name] ?? ""),
            );
        const Normalize = (S) => {
            let Text = String(S ?? "")
                .normalize("NFKC")
                .toLowerCase();
            if (Language === "ja") return Text;
            Text = Text.normalize("NFD").replace(/\p{M}/gu, "");
            return Language === "de" ? Text.replace(/ß/g, "ss") : Text;
        };
        const Update = () => {
            let Motifs = 0,
                Total = 0,
                BrandTotal = 0;
            const Q = Normalize(Search.value.trim());
            for (const Group of document.querySelectorAll(
                "[data-icon-category],[data-brand-flat-category]",
            )) {
                let Count = 0;
                const Brand = Group.hasAttribute("data-brand-flat-category");
                const Category = Normalize(Group.dataset.iconLabel);
                for (const Card of Group.querySelectorAll("[data-icon-name],[data-brand-flat-name]")) {
                    Card.hidden = !(
                        Normalize(Card.dataset.iconName ?? Card.dataset.brandFlatName).includes(Q) ||
                        Normalize(Card.dataset.iconKeywords).includes(Q) ||
                        Category.includes(Q)
                    );
                    if (!Card.hidden) {
                        Count++;
                        const N = Number(Card.dataset.iconVariants ?? Card.dataset.brandFlatVariants);
                        if (Brand) BrandTotal += N;
                        else {
                            Motifs++;
                            Total += N;
                        }
                    }
                }
                Group.hidden = Count === 0;
            }
            document.querySelector("#icon-count").textContent = T(
                Q ? "original.filtered" : "original.count",
                {
                    total: Total,
                    motifs: Motifs,
                },
            );
            document.querySelector("#brand-icon-count").textContent = T(
                Q ? "brand.filtered" : "brand.count",
                {
                    total: BrandTotal,
                },
            );
        };
        Search.addEventListener("input", Update);
        Update();
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Init, {
            once: true,
        });
    else Init();
})();
