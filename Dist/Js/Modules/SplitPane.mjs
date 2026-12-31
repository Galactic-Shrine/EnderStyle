/*!
 * EnderStyle v1.0.0 SplitPane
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
    if (Ns.splitpane) return;
    const Initialized = new WeakMap();
    const NumberValue = (Root, Name, Fallback) => {
        const Raw = Root.getAttribute(Name);
        if (Raw === null || Raw.trim() === "") return Fallback;
        const Value = Number(Raw);
        return Number.isFinite(Value) ? Value : Fallback;
    };
    const Restore = (E, N, V) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V));
    /**
     * [EN] Connects resizable panels and keyboard controls.
     * [FR] Relie les panneaux redimensionnables et leurs contrôles clavier.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected split pane.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Panes = [...Root.querySelectorAll(":scope > [data-es-split-pane]")],
            Handle = Root.querySelector(":scope > [data-es-split-handle]");
        const Axis = Root.getAttribute("data-es-split-axis") ?? "horizontal";
        if (
            Panes.length !== 2 ||
            !(Handle instanceof HTMLElement) ||
            !["horizontal", "vertical"].includes(Axis) ||
            !(Handle.getAttribute("aria-label")?.trim() || Handle.getAttribute("aria-labelledby")?.trim())
        )
            return () => {};
        const Vertical = Axis === "vertical";
        let Min = Math.max(0, Math.min(100, NumberValue(Root, "data-es-split-min", 20)));
        let Max = Math.max(0, Math.min(100, NumberValue(Root, "data-es-split-max", 80)));
        if (Min >= Max) {
            Min = 20;
            Max = 80;
        }
        const Step = Math.max(0.1, Math.min(100, NumberValue(Root, "data-es-split-step", 5)));
        const Attributes = [
            "role",
            "tabindex",
            "aria-orientation",
            "aria-valuemin",
            "aria-valuemax",
            "aria-valuenow",
            "aria-controls",
            "hidden",
        ];
        const Previous = Attributes.map((N) => [N, Handle.getAttribute(N)]);
        const OldReady = Root.getAttribute("data-es-split-ready"),
            OldRatio = Root.style.getPropertyValue("--es-split-ratio"),
            OldPriority = Root.style.getPropertyPriority("--es-split-ratio");
        const OldDragging = Root.getAttribute("data-es-split-dragging");
        let Value,
            Pointer = null,
            Offset = 0,
            Active = true;
        const Clamp = (V) => Math.min(Max, Math.max(Min, V));
        function SetValue(Next, Notify = true) {
            if (!Active || !Number.isFinite(Next)) return;
            const Updated = Clamp(Math.round(Clamp(Next) * 100) / 100);
            if (Updated === Value) return;
            Value = Updated;
            Root.style.setProperty("--es-split-ratio", String(Value / 100));
            Handle.setAttribute("aria-valuenow", String(Value));
            if (Notify)
                Root.dispatchEvent(
                    new CustomEvent("enderstyle:split", {
                        bubbles: true,
                        detail: {
                            value: Value,
                            axis: Axis,
                        },
                    }),
                );
        }
        const Rtl = () => !Vertical && getComputedStyle(Root).direction === "rtl";
        function Key(Event) {
            let Next = Value;
            if (Event.key === "Home") Next = Min;
            else if (Event.key === "End") Next = Max;
            else {
                const Increment = Event.shiftKey ? Step * 2 : Step;
                if (Vertical && Event.key === "ArrowDown") Next += Increment;
                else if (Vertical && Event.key === "ArrowUp") Next -= Increment;
                else if (!Vertical && Event.key === "ArrowRight") Next += Rtl() ? -Increment : Increment;
                else if (!Vertical && Event.key === "ArrowLeft") Next += Rtl() ? Increment : -Increment;
                else return;
            }
            Event.preventDefault();
            SetValue(Next);
        }
        const Coordinate = (Event) => (Vertical ? Event.clientY : Event.clientX);
        function Down(Event) {
            if (!Active || Pointer !== null || Event.button !== 0 || Event.isPrimary === false) return;
            Event.preventDefault();
            Handle.focus({
                preventScroll: true,
            });
            // A focus listener may have disposed/replaced this instance synchronously.
            if (!Active || Handle.parentElement !== Root || !Handle.isConnected) return;
            const Rect = Handle.getBoundingClientRect();
            Offset = Coordinate(Event) - (Vertical ? Rect.top + Rect.height / 2 : Rect.left + Rect.width / 2);
            Pointer = Event.pointerId;
            Root.setAttribute("data-es-split-dragging", "");
            try {
                Handle.setPointerCapture(Pointer);
            } catch {
                Pointer = null;
                Restore(Root, "data-es-split-dragging", OldDragging);
            }
        }
        function Move(Event) {
            if (Event.pointerId !== Pointer) return;
            const Rect = Root.getBoundingClientRect(),
                Hr = Handle.getBoundingClientRect();
            const Available = Vertical ? Root.clientHeight - Hr.height : Root.clientWidth - Hr.width;
            if (Available <= 0) return;
            let Distance =
                Coordinate(Event) -
                Offset -
                (Vertical ? Rect.top + Root.clientTop : Rect.left + Root.clientLeft);
            if (Rtl()) Distance = Root.clientWidth - Distance;
            SetValue(((Distance - (Vertical ? Hr.height : Hr.width) / 2) / Available) * 100);
        }
        function Stop(Event) {
            if (Pointer === null || (Event && Event.pointerId !== Pointer)) return;
            const Id = Pointer;
            Pointer = null;
            Restore(Root, "data-es-split-dragging", OldDragging);
            try {
                if (Handle.hasPointerCapture(Id)) Handle.releasePointerCapture(Id);
            } catch {}
        }
        Handle.hidden = false;
        Handle.setAttribute("role", "separator");
        Handle.tabIndex = 0;
        Handle.setAttribute("aria-orientation", Vertical ? "horizontal" : "vertical");
        Handle.setAttribute("aria-valuemin", String(Min));
        Handle.setAttribute("aria-valuemax", String(Max));
        if (Panes[0].id) Handle.setAttribute("aria-controls", Panes[0].id);
        Root.setAttribute("data-es-split-ready", "");
        SetValue(NumberValue(Root, "data-es-split-initial", 50), false);
        Handle.addEventListener("keydown", Key);
        Handle.addEventListener("pointerdown", Down);
        Handle.addEventListener("pointermove", Move);
        for (const Name of ["pointerup", "pointercancel", "lostpointercapture"])
            Handle.addEventListener(Name, Stop);
        const Dispose = () => {
            if (!Active) return;
            Stop();
            Active = false;
            Handle.removeEventListener("keydown", Key);
            Handle.removeEventListener("pointerdown", Down);
            Handle.removeEventListener("pointermove", Move);
            for (const Name of ["pointerup", "pointercancel", "lostpointercapture"])
                Handle.removeEventListener(Name, Stop);
            Previous.forEach(([N, V]) => Restore(Handle, N, V));
            Restore(Root, "data-es-split-ready", OldReady);
            Restore(Root, "data-es-split-dragging", OldDragging);
            if (OldRatio) Root.style.setProperty("--es-split-ratio", OldRatio, OldPriority);
            else Root.style.removeProperty("--es-split-ratio");
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.splitpane = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-split]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.splitpane;
export default Api;
export const init = Api.init;
