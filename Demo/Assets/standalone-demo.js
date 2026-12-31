/*!
 * EnderStyle v1.0.0 EnderDemo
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
        const Link = document.querySelector("[data-es-demo-return]");
        if (!Link) return;
        const Origins = new Set([
            "examples.html",
            "positionnement.html",
            "navbar-variantes.html",
            "construction.html",
            "installation.html",
            "index.html",
        ]);
        const From = new URL(location.href).searchParams.get("from");
        if (Origins.has(From)) Link.href = From;
        Link.addEventListener("click", (Event) => {
            if (Event.button !== 0 || Event.ctrlKey || Event.metaKey || Event.shiftKey || Event.altKey)
                return;
            try {
                const Ref = new URL(document.referrer),
                    Own = new URL(location.href);
                const Dir = Own.pathname.slice(0, Own.pathname.lastIndexOf("/") + 1);
                if (
                    Ref.protocol === Own.protocol &&
                    Ref.host === Own.host &&
                    Ref.pathname.startsWith(Dir) &&
                    Origins.has(Ref.pathname.slice(Dir.length)) &&
                    history.length > 1
                ) {
                    Event.preventDefault();
                    history.back();
                }
            } catch {}
        });
        document
            .querySelectorAll('a[href="#demo"]')
            .forEach((A) => A.addEventListener("click", (E) => E.preventDefault()));
        document.querySelectorAll('form:not([method="dialog"])').forEach((Form) =>
            Form.addEventListener("submit", (E) => {
                E.preventDefault();
                const Target = Form.getAttribute("action");
                if (Target?.startsWith("#") && Target.length > 1)
                    document.getElementById(Target.slice(1))?.scrollIntoView();
            }),
        );
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Init, {
            once: true,
        });
    else Init();
})();
