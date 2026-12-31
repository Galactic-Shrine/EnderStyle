/*!
 * EnderStyle v1.0.0 Navigation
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
    if (Ns.navigation) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects responsive navigation controls.
     * [FR] Relie les contrôles de navigation adaptative.
     */
    function Init(Nav, Breakpoint = "(max-width: 47.999rem)") {
        if (!(Nav instanceof Element)) throw new TypeError("Expected navigation Element.");
        if (Initialized.has(Nav)) return Initialized.get(Nav);
        const Toggle = Nav.querySelector("button[data-es-nav-toggle]");
        const Id = Toggle?.getAttribute("aria-controls");
        const Panel = Id ? document.getElementById(Id) : null;
        if (!Toggle || !Panel || !Nav.contains(Panel)) return () => {};
        const Small = matchMedia(Breakpoint);
        const Doc = Nav.ownerDocument;
        const Original = [
            [Toggle, "hidden", Toggle.getAttribute("hidden")],
            [Toggle, "aria-expanded", Toggle.getAttribute("aria-expanded")],
            [Panel, "hidden", Panel.getAttribute("hidden")],
        ];
        const FirstFocusable = () =>
            [
                ...Panel.querySelectorAll(
                    "a[href],button,summary,input:not([type=hidden]),select,textarea,[tabindex]",
                ),
            ].find(
                (E) =>
                    E.tabIndex >= 0 &&
                    !E.matches(":disabled") &&
                    !E.closest('[hidden],[inert],[aria-disabled="true"]') &&
                    E.getClientRects().length &&
                    getComputedStyle(E).visibility === "visible",
            );
        let Open = false,
            Active = true;
        function Apply() {
            if (!Active) return;
            const WasFocused = Panel.contains(Doc.activeElement);
            const ToggleFocused = Doc.activeElement === Toggle;
            Toggle.hidden = !Small.matches;
            Panel.hidden = Small.matches && !Open;
            Toggle.setAttribute("aria-expanded", String(!Panel.hidden));
            if (Panel.hidden && WasFocused && !Toggle.matches(":disabled")) Toggle.focus();
            if (Active && Toggle.hidden && ToggleFocused) FirstFocusable()?.focus();
        }
        function Click() {
            if (Active && Small.matches && !Toggle.matches(":disabled")) {
                Open = !Open;
                Apply();
            }
        }
        function Keydown(Event) {
            if (Active && !Event.defaultPrevented && Event.key === "Escape" && Small.matches && Open) {
                const Before = Doc.activeElement;
                Event.preventDefault();
                Open = false;
                Apply();
                if (
                    Active &&
                    (Doc.activeElement === Before ||
                        Doc.activeElement === Doc.body ||
                        Doc.activeElement === Doc.documentElement) &&
                    !Toggle.matches(":disabled")
                )
                    Toggle.focus();
            }
        }
        function Resize() {
            if (Active) {
                Open = false;
                Apply();
            }
        }
        Toggle.addEventListener("click", Click);
        Nav.addEventListener("keydown", Keydown);
        Small.addEventListener("change", Resize);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Toggle.removeEventListener("click", Click);
            Nav.removeEventListener("keydown", Keydown);
            Small.removeEventListener("change", Resize);
            Original.forEach(([E, N, V]) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V)));
            Initialized.delete(Nav);
        };
        Initialized.set(Nav, Dispose);
        Apply();
        return Dispose;
    }
    Ns.navigation = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-nav]").forEach((Nav) => Init(Nav));
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.navigation;
export default Api;
export const init = Api.init;
