/*!
 * EnderStyle v1.0.0 Spoiler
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
    if (Ns.spoiler) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects accessible spoiler reveal controls.
     * [FR] Relie les contrôles accessibles de révélation des spoilers.
     */
    function Init(Details) {
        if (!(Details instanceof HTMLDetailsElement)) return () => {};
        if (Initialized.has(Details)) return Initialized.get(Details);
        const Content = Details.querySelector(":scope > [data-es-spoiler-content]");
        if (!Content || !("inert" in Content)) return () => {};
        const OldInert = Content.inert,
            OldAria = Content.getAttribute("aria-hidden"),
            OldReady = Details.getAttribute("data-es-spoiler-ready");
        let Active = true;
        const Sync = () => {
            if (!Active) return;
            // Closing can be programmatic while a link or form control has focus.
            // Restore focus before making the revealed content inert, but never steal external focus.
            if (!Details.open && Content.contains(Details.ownerDocument.activeElement))
                Details.querySelector(":scope > summary")?.focus({
                    preventScroll: true,
                });
            // Application focus handlers may dispose or reopen the spoiler synchronously.
            if (!Active) return;
            Content.inert = !Details.open;
            if (Details.open) Content.removeAttribute("aria-hidden");
            else Content.setAttribute("aria-hidden", "true");
        };
        Sync();
        Details.dataset.esSpoilerReady = "";
        Details.addEventListener("toggle", Sync);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Details.removeEventListener("toggle", Sync);
            if (OldReady === null) Details.removeAttribute("data-es-spoiler-ready");
            else Details.setAttribute("data-es-spoiler-ready", OldReady);
            Content.inert = OldInert;
            if (OldAria === null) Content.removeAttribute("aria-hidden");
            else Content.setAttribute("aria-hidden", OldAria);
            Initialized.delete(Details);
        };
        Initialized.set(Details, Dispose);
        return Dispose;
    }
    Ns.spoiler = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("details[data-es-spoiler]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.spoiler;
export default Api;
export const init = Api.init;
