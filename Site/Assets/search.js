/*!
 * EnderStyle v1.0.0 search
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    function Init() {
        const Button = document.querySelector("#doc-shell-navbar [data-es-doc-global-open]");
        if (!Button) return;
        Button.setAttribute("aria-haspopup", "dialog");
        Button.setAttribute("aria-keyshortcuts", "Alt+S");
        const Label = Button.querySelector(".es-doc-search-trigger-label");
        if (Label && !Label.textContent.endsWith("…")) Label.textContent += "…";
        const Shortcut = document.createElement("kbd");
        Shortcut.className = "es-doc-search-shortcut";
        Shortcut.setAttribute("aria-hidden", "true");
        Shortcut.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "Option S" : "Alt S";
        Button.append(Shortcut);
        document.addEventListener("keydown", (Event) => {
            if (
                Event.defaultPrevented ||
                Event.repeat ||
                !Event.altKey ||
                Event.ctrlKey ||
                Event.metaKey ||
                Event.shiftKey ||
                (Event.code !== "KeyS" && Event.key.toLowerCase() !== "s")
            )
                return;
            if (
                Event.target instanceof Element &&
                Event.target.closest('input,textarea,select,[contenteditable="true"]')
            )
                return;
            if (document.querySelector("dialog[open]") || !Button.getClientRects().length) return;
            Event.preventDefault();
            Button.click();
        });
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Init, {
            once: true,
        });
    else if (document.querySelector("#doc-shell-navbar [data-es-doc-global-open]")) Init();
    else
        document.addEventListener("DOMContentLoaded", Init, {
            once: true,
        });
})();
