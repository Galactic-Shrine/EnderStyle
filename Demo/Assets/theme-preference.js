/*!
 * EnderStyle v1.0.0 theme-preference
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
/* Demo-only preference. It does not impose storage on applications using EnderStyle. */
(() => {
    "use strict";

    const Key = "enderstyle.demo.theme.v1";
    const Valid = new Set(["light", "dark", "ender", "auto"]);
    function Read() {
        try {
            return localStorage.getItem(Key);
        } catch {
            return null;
        }
    }
    function Apply(Value) {
        if (Valid.has(Value)) document.documentElement.setAttribute("data-es-theme", Value);
    }
    // Runs in the head, before the CSS is painted. The library then syncs the buttons.
    Apply(Read());
    document.addEventListener("click", (Event) => {
        const Button =
            Event.target instanceof Element &&
            Event.target.closest("#doc-theme-menu button[data-es-theme-control]");
        if (!Button || Button.disabled) return;
        const Value = Button.dataset.esThemeControl;
        if (!Valid.has(Value)) return;
        try {
            localStorage.setItem(Key, Value);
        } catch {
            /* Storage restrictions must not break the theme switcher. */
        }
    });
    window.addEventListener("storage", (Event) => {
        if (Event.key === Key) Apply(Event.newValue);
    });
})();
