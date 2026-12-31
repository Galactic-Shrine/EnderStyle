/*!
 * EnderStyle v1.0.0 ScrollRegion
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
    if (Ns.scrollregion) return;
    const Roots = new WeakMap(),
        Registered = new Set();
    let StateObserver = null;
    const Blocked = (Element) =>
        Element.matches(":disabled") || !!Element.closest('[hidden],[inert],[aria-disabled="true"]');
    function ProcessRecords(Records) {
        if (!Records.length) return;
        for (const Entry of [...Registered]) {
            if (
                (!Entry.root.isConnected && Entry.wasConnected) ||
                Entry.viewport.closest("[data-es-scroll-region]") !== Entry.root
            ) {
                Entry.dispose();
                continue;
            }
            if (Entry.root.isConnected) Entry.wasConnected = true;
            Entry.readAria(Records);
            if (
                Records.some(
                    (R) =>
                        Entry.controls.some((C) => R.target.contains(C)) ||
                        (R.type === "childList" &&
                            [...R.addedNodes, ...R.removedNodes].some((N) =>
                                Entry.controls.some((C) => N.contains(C)),
                            )),
                )
            )
                Entry.schedule();
        }
    }
    function Register(Record) {
        Registered.add(Record);
        if (!StateObserver) {
            StateObserver = new MutationObserver(ProcessRecords);
            StateObserver.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeOldValue: true,
                attributeFilter: [
                    "disabled",
                    "hidden",
                    "inert",
                    "aria-disabled",
                    "id",
                    "dir",
                    "data-es-scroll-axis",
                ],
            });
        }
    }
    function Unregister(Record) {
        Registered.delete(Record);
        if (!Registered.size) {
            StateObserver?.disconnect();
            StateObserver = null;
        }
    }
    /**
     * [EN] Connects controls for scrollable content.
     * [FR] Relie les contrôles du contenu défilant.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected scroll region.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-scroll-region]") === Root);
        const Viewport = Own("[data-es-scroll-viewport]"),
            Track = Own("[data-es-scroll-track]"),
            Controls = Own("[data-es-scroll-controls]"),
            Prev = Own("button[type=button][data-es-scroll-prev]"),
            Next = Own("button[type=button][data-es-scroll-next]"),
            Progress = Own("[data-es-scroll-progress]");
        if (!Viewport || !Track || !Viewport.contains(Track)) return () => {};
        const Attrs = new Map(
            [
                [Root, ["data-es-scroll-ready", "data-es-scroll-start", "data-es-scroll-end"]],
                [Controls, ["hidden"]],
                [Prev, ["aria-disabled", "aria-controls"]],
                [Next, ["aria-disabled", "aria-controls"]],
                [Progress, ["hidden"]],
            ]
                .filter(([E]) => E)
                .map(([E, Keys]) => [E, Keys.map((K) => [K, E.getAttribute(K)])]),
        );
        const OldProgress = Progress?.textContent;
        const ButtonStates = new Map(
            [Prev, Next].filter(Boolean).map((Button) => [
                Button,
                {
                    authored: Button.getAttribute("aria-disabled"),
                    last: Button.getAttribute("aria-disabled"),
                    controls: Button.getAttribute("aria-controls"),
                    pending: [],
                },
            ]),
        );
        let Active = true,
            Frame = 0;
        const Vertical = () => Root.dataset.esScrollAxis === "block",
            Rtl = () => !Vertical() && getComputedStyle(Viewport).direction === "rtl";
        const Geometry = () => {
            const Max = Math.max(
                0,
                Vertical()
                    ? Viewport.scrollHeight - Viewport.clientHeight
                    : Viewport.scrollWidth - Viewport.clientWidth,
            );
            const Raw = Vertical() ? Viewport.scrollTop : Rtl() ? -Viewport.scrollLeft : Viewport.scrollLeft;
            return {
                max: Max,
                pos: Math.max(0, Math.min(Max, Raw)),
            };
        };
        function ReadAria(Records) {
            for (const [Button, State] of ButtonStates) {
                const Changes = Records.filter(
                    (R) => R.target === Button && R.attributeName === "aria-disabled",
                );
                Changes.forEach((R, I) => {
                    const Value =
                        I + 1 < Changes.length
                            ? Changes[I + 1].oldValue
                            : Button.getAttribute("aria-disabled");
                    const OwnValue = State.pending[0];
                    if (OwnValue && OwnValue[0] === R.oldValue && OwnValue[1] === Value)
                        State.pending.shift();
                    else State.authored = Value;
                });
            }
        }
        function Unavailable(Button) {
            const State = ButtonStates.get(Button),
                Current = Button.getAttribute("aria-disabled");
            if (Current !== State.last) State.authored = Current;
            return (
                State.authored === "true" ||
                Button.matches(":disabled") ||
                Button.matches("[hidden],[inert]") ||
                !!Button.parentElement?.closest('[hidden],[inert],[aria-disabled="true"]') ||
                Blocked(Viewport)
            );
        }
        function Update() {
            Frame = 0;
            if (!Active) return;
            const { max: Max, pos: Pos } = Geometry(),
                Start = Pos <= 1,
                End = Max - Pos <= 1;
            Root.toggleAttribute("data-es-scroll-start", Start);
            Root.toggleAttribute("data-es-scroll-end", End);
            for (const [Button, Disabled] of [
                [Prev, Start],
                [Next, End],
            ])
                if (Button && Button.closest("[data-es-scroll-region]") === Root) {
                    const State = ButtonStates.get(Button),
                        Value = String(Disabled || Unavailable(Button));
                    State.last = Value;
                    if (Button.getAttribute("aria-disabled") !== Value) {
                        if (Button.isConnected)
                            State.pending.push([Button.getAttribute("aria-disabled"), Value]);
                        Button.setAttribute("aria-disabled", Value);
                    }
                    const Id = Viewport.id || State.controls;
                    if (Button.getAttribute("aria-controls") !== Id)
                        Id === null
                            ? Button.removeAttribute("aria-controls")
                            : Button.setAttribute("aria-controls", Id);
                }
            if (Progress) {
                const Value = String(Max ? Math.round((Pos / Max) * 100) : 100);
                if (Progress.textContent !== Value) Progress.textContent = Value;
                if (Progress.hidden) Progress.hidden = false;
            }
        }
        function Schedule() {
            if (!Frame && Active) Frame = requestAnimationFrame(Update);
        }
        function Move(Dir, Button, Event) {
            if (StateObserver) ProcessRecords(StateObserver.takeRecords());
            if (
                Event.defaultPrevented ||
                !Active ||
                !Root.isConnected ||
                !Button ||
                Button.closest("[data-es-scroll-region]") !== Root ||
                Unavailable(Button)
            )
                return;
            // The reflected ARIA state can lag a native disabled change by one frame.
            // Determine whether movement is possible from current native geometry.
            const { max: Max, pos: Pos } = Geometry();
            if (Dir < 0 ? Pos <= 1 : Max - Pos <= 1) return;
            const Size = Vertical() ? Viewport.clientHeight : Viewport.clientWidth;
            const Amount = Math.max(1, Size * 0.8) * Dir;
            const Smooth =
                Root.hasAttribute("data-es-scroll-smooth") &&
                !matchMedia("(prefers-reduced-motion: reduce)").matches;
            Viewport.scrollBy(
                Vertical()
                    ? {
                          top: Amount,
                          behavior: Smooth ? "smooth" : "instant",
                      }
                    : {
                          left: Rtl() ? -Amount : Amount,
                          behavior: Smooth ? "smooth" : "instant",
                      },
            );
            Schedule();
        }
        const GoPrev = (Event) => Move(-1, Prev, Event),
            GoNext = (Event) => Move(1, Next, Event);
        Viewport.addEventListener("scroll", Schedule, {
            passive: true,
        });
        window.addEventListener("resize", Schedule);
        Prev?.addEventListener("click", GoPrev);
        Next?.addEventListener("click", GoNext);
        const Observer = typeof ResizeObserver === "function" ? new ResizeObserver(Schedule) : null;
        Observer?.observe(Viewport);
        Observer?.observe(Track);
        const Mutation = typeof MutationObserver === "function" ? new MutationObserver(Schedule) : null;
        Mutation?.observe(Track, {
            childList: true,
            subtree: true,
            characterData: true,
        });
        if (Controls) Controls.hidden = false;
        if (Viewport.id) {
            Prev?.setAttribute("aria-controls", Viewport.id);
            Next?.setAttribute("aria-controls", Viewport.id);
        }
        Root.setAttribute("data-es-scroll-ready", "");
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            if (Frame) cancelAnimationFrame(Frame);
            Observer?.disconnect();
            Mutation?.disconnect();
            Viewport.removeEventListener("scroll", Schedule);
            window.removeEventListener("resize", Schedule);
            Prev?.removeEventListener("click", GoPrev);
            Next?.removeEventListener("click", GoNext);
            Attrs.forEach((Values, E) =>
                Values.forEach(([K, V]) => (V === null ? E.removeAttribute(K) : E.setAttribute(K, V))),
            );
            if (Progress) Progress.textContent = OldProgress;
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            viewport: Viewport,
            controls: [Viewport, Prev, Next].filter(Boolean),
            wasConnected: Root.isConnected,
            schedule: Schedule,
            readAria: ReadAria,
            dispose: Dispose,
        };
        Dispose.refresh = Update;
        Roots.set(Root, Dispose);
        Register(Record);
        Update();
        return Dispose;
    }
    Ns.scrollregion = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-scroll-region]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.scrollregion;
export default Api;
export const init = Api.init;
