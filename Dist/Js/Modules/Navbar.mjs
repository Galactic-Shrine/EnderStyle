/*!
 * EnderStyle v1.0.0 Navbar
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
    if (Ns.navbar) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects responsive navbar controls.
     * [FR] Relie les contrôles de barre de navigation adaptative.
     */
    function Init(Nav) {
        if (!(Nav instanceof Element)) throw new TypeError("Expected navbar element.");
        if (Initialized.has(Nav)) return Initialized.get(Nav);
        const Toggle = Nav.querySelector("button[data-es-navbar-toggle]");
        const Panel = Toggle?.getAttribute("aria-controls")
            ? document.getElementById(Toggle.getAttribute("aria-controls"))
            : null;
        if (!Toggle || !Panel || !Nav.contains(Panel)) return () => {};
        const Breakpoint = Nav.classList.contains("es-navbar--expand-md")
            ? "47.999rem"
            : Nav.classList.contains("es-navbar--expand-xl")
              ? "74.999rem"
              : "61.999rem";
        const Mobile = matchMedia("(max-width:" + Breakpoint + ")");
        const Doc = Nav.ownerDocument;
        const Original = [
            [Toggle, "hidden", Toggle.getAttribute("hidden")],
            [Toggle, "aria-expanded", Toggle.getAttribute("aria-expanded")],
            [Panel, "hidden", Panel.getAttribute("hidden")],
            [Nav, "data-es-navbar-ready", Nav.getAttribute("data-es-navbar-ready")],
            [Nav, "data-es-navbar-fixed", Nav.getAttribute("data-es-navbar-fixed")],
        ];
        const FirstFocusable = () =>
            [
                ...Panel.querySelectorAll(
                    "a[href],summary,button,input:not([type=hidden]),select,textarea,[tabindex]",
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
        const SpacerId = Nav.getAttribute("data-es-navbar-spacer");
        const Spacer = SpacerId ? document.getElementById(SpacerId) : null;
        const Fixed =
            Nav.classList.contains("es-navbar--fixed") &&
            Spacer?.classList.contains("es-navbar__spacer") &&
            !Nav.contains(Spacer);
        const OldOffset = Fixed ? Spacer.style.getPropertyValue("--es-navbar-offset") : "",
            OldPriority = Fixed ? Spacer.style.getPropertyPriority("--es-navbar-offset") : "";
        function Size() {
            if (Active && Fixed) {
                const Style = getComputedStyle(Nav);
                const Edge = Nav.classList.contains("es-navbar--bottom")
                    ? Style.insetBlockEnd
                    : Style.insetBlockStart;
                const Gap = Number.parseFloat(Edge) || 0;
                const Offset = Nav.getBoundingClientRect().height + Math.max(0, Gap) + "px";
                if (Spacer.style.getPropertyValue("--es-navbar-offset") !== Offset)
                    Spacer.style.setProperty("--es-navbar-offset", Offset);
            }
        }
        function Apply() {
            if (!Active) return;
            const Inside = Panel.contains(Doc.activeElement),
                OnToggle = Doc.activeElement === Toggle;
            Toggle.hidden = !Mobile.matches;
            Panel.hidden = Mobile.matches && !Open;
            Toggle.setAttribute("aria-expanded", String(!Panel.hidden));
            if (Panel.hidden) {
                Panel.querySelectorAll("details[data-es-dropdown][open]").forEach((X) => (X.open = false));
                if (Inside && !Toggle.matches(":disabled")) Toggle.focus();
            }
            if (Active && Toggle.hidden && OnToggle) FirstFocusable()?.focus();
            Size();
        }
        function Click() {
            if (Active && Mobile.matches && !Toggle.matches(":disabled")) {
                Open = !Open;
                Apply();
            }
        }
        function Key(E) {
            if (Active && !E.defaultPrevented && E.key === "Escape" && Mobile.matches && Open) {
                const Before = Doc.activeElement;
                E.preventDefault();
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
        function Outside(E) {
            if (Active && Mobile.matches && Open && !Nav.contains(E.target)) {
                Open = false;
                Apply();
            }
        }
        function Resize() {
            if (Active) {
                Open = false;
                Apply();
            }
        }
        Nav.setAttribute("data-es-navbar-ready", "");
        if (Fixed) Nav.setAttribute("data-es-navbar-fixed", "");
        // [EN] Defer layout writes outside ResizeObserver delivery to avoid feedback loops.
        // [FR] Diffère les écritures de mise en page hors de ResizeObserver pour éviter les boucles.
        let ResizeFrame = 0;
        function ScheduleSize() {
            if (!Active || ResizeFrame) return;
            ResizeFrame = requestAnimationFrame(() => {
                ResizeFrame = 0;
                Size();
            });
        }
        const Observer =
            Fixed && typeof ResizeObserver === "function" ? new ResizeObserver(ScheduleSize) : null;
        Observer?.observe(Nav);
        Toggle.addEventListener("click", Click);
        Nav.addEventListener("keydown", Key);
        document.addEventListener("click", Outside);
        Mobile.addEventListener("change", Resize);
        window.addEventListener("resize", Size);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer?.disconnect();
            if (ResizeFrame) cancelAnimationFrame(ResizeFrame);
            Toggle.removeEventListener("click", Click);
            Nav.removeEventListener("keydown", Key);
            document.removeEventListener("click", Outside);
            Mobile.removeEventListener("change", Resize);
            window.removeEventListener("resize", Size);
            Original.forEach(([E, N, V]) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V)));
            if (Fixed) {
                if (OldOffset) Spacer.style.setProperty("--es-navbar-offset", OldOffset, OldPriority);
                else Spacer.style.removeProperty("--es-navbar-offset");
            }
            Initialized.delete(Nav);
        };
        Initialized.set(Nav, Dispose);
        Apply();
        return Dispose;
    }
    Ns.navbar = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-navbar]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.navbar;
export default Api;
export const init = Api.init;
