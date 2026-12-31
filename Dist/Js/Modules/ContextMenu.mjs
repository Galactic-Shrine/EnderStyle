/*!
 * EnderStyle v1.0.0 ContextMenu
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
    if (Ns.contextmenu) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects context-menu interactions and positioning.
     * [FR] Relie les interactions et le placement des menus contextuels.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected context region.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) => [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-context]") === Root);
        const Area = Own("[data-es-context-area]"),
            Details = Own("details[data-es-context-details]");
        const Summary = Details?.querySelector(":scope > summary"),
            Panel = Details?.querySelector(":scope > [data-es-context-panel]");
        if (!Area || !Summary || !Panel) return () => {};
        const OriginalOpen = Details.open,
            OriginalPosition = Panel.getAttribute("style");
        let Opener = Summary,
            X = 0,
            Y = 0,
            Active = true,
            AnchorRect = null,
            ElementAnchor = false;
        const Items = () =>
            [...Panel.querySelectorAll("a[href],button:not(:disabled)")].filter(
                (E) =>
                    E.getClientRects().length &&
                    !E.closest("[hidden],[inert]") &&
                    E.getAttribute("aria-disabled") !== "true",
            );
        function Place() {
            if (!Details.open) return;
            const Gap = 8,
                Bounds = Panel.getBoundingClientRect();
            // Element-triggered menus align to the logical start; pointer menus stay at the click.
            if (ElementAnchor) {
                const R = Opener.getBoundingClientRect();
                X = getComputedStyle(Opener).direction === "rtl" ? R.right - Bounds.width : R.left;
                Y = R.bottom + 4;
                AnchorRect = R;
            }
            Panel.style.setProperty(
                "--es-context-x",
                Math.max(Gap, Math.min(X, document.documentElement.clientWidth - Bounds.width - Gap)) + "px",
            );
            Panel.style.setProperty(
                "--es-context-y",
                Math.max(Gap, Math.min(Y, window.innerHeight - Bounds.height - Gap)) + "px",
            );
        }
        function Open(From, Left, Top, AlignElement = false) {
            Opener = From;
            X = Left;
            Y = Top;
            ElementAnchor = AlignElement;
            Details.open = true;
            Place();
            (Items()[0] || Summary).focus({
                preventScroll: true,
            });
            AnchorRect = Opener.getBoundingClientRect();
        }
        function Close(Restore = false) {
            if (!Details.open) return;
            Details.open = false;
            if (Restore && Opener.isConnected)
                Opener.focus({
                    preventScroll: true,
                });
        }
        function FromElement(From) {
            Open(From, 0, 0, true);
        }
        function Context(Event) {
            if (
                Event.target.closest(
                    "input,textarea,select,[contenteditable]:not([contenteditable=false]),a,button",
                ) ||
                Event.defaultPrevented
            )
                return;
            Event.preventDefault();
            Open(Area, Event.clientX, Event.clientY);
        }
        function Trigger(Event) {
            Event.preventDefault();
            Details.open ? Close(true) : FromElement(Summary);
        }
        function Keys(Event) {
            if (Event.defaultPrevented) return;
            if (
                Event.target === Area &&
                (Event.key === "ContextMenu" || (Event.shiftKey && Event.key === "F10"))
            ) {
                Event.preventDefault();
                FromElement(Area);
                return;
            }
            if (!Details.open) return;
            if (Event.key === "Escape") {
                Event.preventDefault();
                Event.stopPropagation();
                Close(true);
                return;
            }
            if (!Panel.contains(Event.target)) return;
            const List = Items(),
                I = List.indexOf(Event.target);
            if (!List.length || I < 0) return;
            let Next;
            if (Event.key === "ArrowDown") Next = (I + 1) % List.length;
            else if (Event.key === "ArrowUp") Next = (I + List.length - 1) % List.length;
            else if (Event.key === "Home") Next = 0;
            else if (Event.key === "End") Next = List.length - 1;
            else return;
            Event.preventDefault();
            List[Next].focus();
        }
        function Outside(Event) {
            if (!Panel.contains(Event.target) && !Summary.contains(Event.target)) Close();
        }
        function GuardAction(Event) {
            const Item = Event.target instanceof Element ? Event.target.closest("a[href],button") : null;
            if (
                Item &&
                Panel.contains(Item) &&
                (Item.matches(":disabled") || Item.getAttribute("aria-disabled") === "true")
            ) {
                Event.preventDefault();
                Event.stopImmediatePropagation();
            }
        }
        function Action(Event) {
            const Item =
                Event.target instanceof Element
                    ? Event.target.closest("a[href],button:not(:disabled)")
                    : null;
            if (Item && Panel.contains(Item) && Item.getAttribute("aria-disabled") !== "true") {
                // A command may deliberately transfer focus to a field or another control.
                const Current = document.activeElement;
                Close(Item.tagName === "BUTTON" && (Panel.contains(Current) || Current === document.body));
            }
        }
        function Focusout(Event) {
            if (Event.relatedTarget && !Root.contains(Event.relatedTarget)) Close();
        }
        function Scroll(Event) {
            if (!Details.open || Panel.contains(Event.target) || !AnchorRect) return;
            // A delayed scroll event from bringing the trigger into view must not close a newly opened menu.
            const Current = Opener.getBoundingClientRect();
            if (Math.abs(Current.left - AnchorRect.left) > 1 || Math.abs(Current.top - AnchorRect.top) > 1)
                Close();
        }
        Root.setAttribute("data-es-context-ready", "");
        Details.open = false;
        Area.addEventListener("contextmenu", Context);
        Summary.addEventListener("click", Trigger);
        Root.addEventListener("keydown", Keys);
        Root.addEventListener("focusout", Focusout);
        Panel.addEventListener("click", Action);
        Panel.addEventListener("click", GuardAction, true);
        Panel.addEventListener("auxclick", GuardAction, true);
        document.addEventListener("pointerdown", Outside);
        window.addEventListener("resize", Place);
        document.addEventListener("scroll", Scroll, true);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Area.removeEventListener("contextmenu", Context);
            Summary.removeEventListener("click", Trigger);
            Root.removeEventListener("keydown", Keys);
            Root.removeEventListener("focusout", Focusout);
            Panel.removeEventListener("click", Action);
            Panel.removeEventListener("click", GuardAction, true);
            Panel.removeEventListener("auxclick", GuardAction, true);
            document.removeEventListener("pointerdown", Outside);
            window.removeEventListener("resize", Place);
            document.removeEventListener("scroll", Scroll, true);
            Root.removeAttribute("data-es-context-ready");
            Details.open = OriginalOpen;
            OriginalPosition === null
                ? Panel.removeAttribute("style")
                : Panel.setAttribute("style", OriginalPosition);
            Roots.delete(Root);
        };
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.contextmenu = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-context]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.contextmenu;
export default Api;
export const init = Api.init;
