/*!
 * EnderStyle v1.0.0 ScrollSpy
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
    if (Ns.scrollspy) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Tracks navigation targets during scrolling.
     * [FR] Suit les cibles de navigation pendant le défilement.
     */
    function Init(Nav) {
        if (!(Nav instanceof Element)) throw new TypeError("Expected scrollspy navigation Element.");
        if (Initialized.has(Nav)) return Initialized.get(Nav);
        const RootId = Nav.getAttribute("data-es-scrollspy-root");
        const Root = RootId ? document.getElementById(RootId) : null;
        if (RootId && !Root) return () => {};
        const Previous = new Map(),
            Entries = [];
        for (const Link of Nav.querySelectorAll('a[href^="#"]')) {
            const Owner = Link.closest("[data-es-scrollspy]");
            if (Owner && Owner !== Nav && Nav.contains(Owner)) continue;
            let Id;
            try {
                Id = decodeURIComponent(Link.getAttribute("href").slice(1));
            } catch {
                continue;
            }
            if (!Id) continue;
            const Target = document.getElementById(Id);
            if (!Target || (Root && !Root.contains(Target)) || Entries.some((E) => E.target === Target))
                continue;
            Entries.push({
                link: Link,
                target: Target,
            });
            Previous.set(Link, Link.getAttribute("aria-current"));
        }
        if (!Entries.length) return () => {};
        const ScrollTarget = Root ?? window;
        let Frame = 0,
            Selected,
            Disposed = false;
        const Raw = Number(Nav.getAttribute("data-es-scrollspy-offset") ?? 12);
        const Offset = Number.isFinite(Raw) ? Math.max(0, Raw) : 12;
        function Select(Link) {
            if (Selected === Link) return;
            Selected = Link;
            for (const Entry of Entries) {
                if (Entry.link === Selected) Entry.link.setAttribute("aria-current", "location");
                else Entry.link.removeAttribute("aria-current");
            }
        }
        function Update() {
            Frame = 0;
            if (Disposed) return;
            const Y = Root ? Root.getBoundingClientRect().top + Root.clientTop : 0;
            const Height = Root ? Root.clientHeight : window.innerHeight;
            const Line = Y + Math.min(Offset, Math.max(0, Height - 1));
            // Only a first/last heading and the one immediately preceding the
            // viewport line are needed. Avoid allocating and sorting on every frame
            // for long outlines (the icon catalogue alone has over a thousand links).
            let First = null,
                Last = null,
                Next = null,
                FirstTop = Infinity,
                LastTop = -Infinity,
                NextTop = -Infinity;
            for (const Entry of Entries) {
                if (!Entry.target.isConnected || !Entry.target.getClientRects().length) continue;
                const Top = Entry.target.getBoundingClientRect().top;
                if (Top < FirstTop) {
                    First = Entry;
                    FirstTop = Top;
                }
                if (Top >= LastTop) {
                    Last = Entry;
                    LastTop = Top;
                }
                if (Top <= Line + 1 && Top >= NextTop) {
                    Next = Entry;
                    NextTop = Top;
                }
            }
            if (!First) {
                Select(null);
                return;
            }
            const Scrolling = Root ?? document.scrollingElement;
            if (
                Scrolling &&
                Scrolling.scrollHeight > Scrolling.clientHeight + 2 &&
                Scrolling.scrollTop + Scrolling.clientHeight >= Scrolling.scrollHeight - 2
            )
                Next = Last;
            Select((Next ?? First).link);
        }
        function Schedule() {
            if (!Frame && !Disposed) Frame = requestAnimationFrame(Update);
        }
        ScrollTarget.addEventListener("scroll", Schedule, {
            passive: true,
        });
        window.addEventListener("resize", Schedule);
        window.addEventListener("hashchange", Schedule);
        const Observer = typeof ResizeObserver === "function" ? new ResizeObserver(Schedule) : null;
        if (Observer) {
            Observer.observe(Root ?? document.documentElement);
            Entries.forEach((E) => Observer.observe(E.target));
        }
        function Dispose() {
            if (Disposed) return;
            Disposed = true;
            if (Frame) cancelAnimationFrame(Frame);
            ScrollTarget.removeEventListener("scroll", Schedule);
            window.removeEventListener("resize", Schedule);
            window.removeEventListener("hashchange", Schedule);
            Observer?.disconnect();
            for (const [Link, Value] of Previous) {
                if (Value === null) Link.removeAttribute("aria-current");
                else Link.setAttribute("aria-current", Value);
            }
            Nav.removeAttribute("data-es-scrollspy-ready");
            Initialized.delete(Nav);
        }
        Initialized.set(Nav, Dispose);
        Nav.setAttribute("data-es-scrollspy-ready", "");
        Update();
        return Dispose;
    }
    Ns.scrollspy = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-scrollspy]").forEach((Nav) => Init(Nav));
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.scrollspy;
export default Api;
export const init = Api.init;
