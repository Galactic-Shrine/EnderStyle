/*!
 * EnderStyle v1.0.0 CommandPalette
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
    if (Ns.commandpalette) return;
    const Roots = new WeakMap(),
        Fold = (Value) => String(Value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
    /**
     * [EN] Connects command search and keyboard selection.
     * [FR] Relie la recherche de commandes et la sélection clavier.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected command palette.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) => [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-command]") === Root);
        const Fallback = Own("[data-es-command-fallback]"),
            Body = Own("[data-es-command-body]"),
            Query = Own("input[data-es-command-query]"),
            Search = Own("[data-es-command-search]");
        const Dialog = Own("dialog[data-es-command-dialog]"),
            Open = Own("button[type=button][data-es-command-open]"),
            Close = Own("button[type=button][data-es-command-close]"),
            Empty = Own("[data-es-command-empty]"),
            Count = Own("[data-es-command-count]");
        if (
            !Fallback ||
            !Body ||
            !Fallback.contains(Body) ||
            !Query ||
            !Search ||
            !Body.contains(Query) ||
            !Dialog ||
            !Open ||
            !Close ||
            typeof Dialog.showModal !== "function"
        )
            return () => {};
        const Holder = Body.parentNode,
            After = Body.nextSibling;
        const Original = [Fallback, Search, Open, Empty].filter(Boolean).map((E) => [E, E.hidden]);
        const OldCount = Count?.textContent;
        const OldKeys = Open.getAttribute("aria-keyshortcuts");
        const OriginalQuery = Query.value;
        const Changed = new Map();
        const Shortcut = Root.hasAttribute("data-es-command-shortcut");
        let Active = true;
        const Entries = () =>
            [...Body.querySelectorAll("[data-es-command-item]")].filter(
                (E) => E.closest("[data-es-command]") === Root,
            );
        const Control = (E) =>
            E.matches("a[href],button[type=button]") ? E : E.querySelector("a[href],button[type=button]");
        const Available = () =>
            Entries()
                .filter((E) => !E.closest("[hidden],[inert]"))
                .map(Control)
                .filter(
                    (E) => E && !E.matches(":disabled,[aria-disabled=true]") && E.getClientRects().length,
                );
        function Remember(E) {
            if (!Changed.has(E)) Changed.set(E, E.hidden);
        }
        function Refresh() {
            if (!Active) return;
            const Words = Fold(Query.value).split(/\s+/).filter(Boolean);
            let Visible = 0;
            for (const Row of Entries()) {
                Remember(Row);
                const Value = Fold((Row.textContent ?? "") + " " + (Row.dataset.esCommandKeywords ?? ""));
                Row.hidden = Changed.get(Row) || !Words.every((Term) => Value.includes(Term));
                if (!Row.hidden) Visible++;
            }
            for (const Group of Body.querySelectorAll("[data-es-command-group]")) {
                if (Group.closest("[data-es-command]") !== Root) continue;
                Remember(Group);
                Group.hidden =
                    Changed.get(Group) ||
                    ![...Group.querySelectorAll("[data-es-command-item]")].some(
                        (E) => E.closest("[data-es-command]") === Root && !E.hidden,
                    );
            }
            if (Empty) Empty.hidden = Visible !== 0;
            if (Count) Count.textContent = String(Visible);
        }
        const OpenerAvailable = () =>
            Active &&
            Open.isConnected &&
            !Open.closest("[hidden],[inert]") &&
            !Open.matches(":disabled,[aria-disabled=true]");
        const CanOpen = () =>
            OpenerAvailable() &&
            Dialog.isConnected &&
            !Dialog.open &&
            !document.querySelector("dialog[open]");
        function Show() {
            if (!CanOpen()) return;
            Query.value = "";
            Refresh();
            Dialog.showModal();
            // Native autofocus can close or dispose the palette before showModal returns.
            if (Active && Dialog.open && Dialog.contains(Query))
                Query.focus({
                    preventScroll: true,
                });
        }
        function Restore() {
            if (!OpenerAvailable() || Dialog.open) return;
            const Focused = document.activeElement;
            if (
                Focused === Open ||
                Focused === document.body ||
                Focused === document.documentElement ||
                Dialog.contains(Focused)
            )
                Open.focus({
                    preventScroll: true,
                });
        }
        function Hide() {
            if (Dialog.open) {
                Dialog.close();
                Restore();
            }
        }
        function Keys(Event) {
            if (
                !Active ||
                Event.defaultPrevented ||
                Event.isComposing ||
                !(Event.target instanceof Element) ||
                Event.target.closest("[data-es-command]") !== Root
            )
                return;
            if (
                Shortcut &&
                CanOpen() &&
                !Event.repeat &&
                Event.altKey &&
                !Event.ctrlKey &&
                !Event.metaKey &&
                !Event.shiftKey &&
                Event.key.toLowerCase() === "k" &&
                !Event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])")
            ) {
                Event.preventDefault();
                Show();
                return;
            }
            if (Dialog.open && Dialog.contains(Event.target) && Event.key === "Escape") {
                Event.preventDefault();
                Event.stopPropagation();
                Hide();
                return;
            }
            if (!Dialog.open || !Body.contains(Event.target)) return;
            const List = Available(),
                Index = List.indexOf(Event.target);
            if (Event.target === Query) {
                if (Event.key === "ArrowDown" && List.length) {
                    Event.preventDefault();
                    List[0].focus();
                } else if (Event.key === "ArrowUp" && List.length) {
                    Event.preventDefault();
                    List.at(-1).focus();
                } else if (Event.key === "Enter") {
                    Event.preventDefault();
                    List[0]?.click();
                }
            } else if (Index !== -1) {
                let Next;
                if (Event.key === "ArrowDown") Next = (Index + 1) % List.length;
                else if (Event.key === "ArrowUp") Next = (Index + List.length - 1) % List.length;
                else if (Event.key === "Home") Next = 0;
                else if (Event.key === "End") Next = List.length - 1;
                else return;
                Event.preventDefault();
                List[Next].focus();
            }
        }
        function Action(Event) {
            if (
                !Active ||
                !(Event.target instanceof Element) ||
                Event.target.closest("[data-es-command]") !== Root
            )
                return;
            const Item = Event.target.closest("a[href],button[type=button]");
            if (Item && Available().includes(Item)) Hide();
        }
        Dialog.append(Body);
        Fallback.hidden = true;
        Open.hidden = false;
        Search.hidden = false;
        if (Shortcut) Open.setAttribute("aria-keyshortcuts", "Alt+K");
        Query.addEventListener("input", Refresh);
        Open.addEventListener("click", Show);
        Close.addEventListener("click", Hide);
        Dialog.addEventListener("close", Restore);
        Body.addEventListener("click", Action);
        Root.addEventListener("keydown", Keys);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Hide();
            Query.removeEventListener("input", Refresh);
            Open.removeEventListener("click", Show);
            Close.removeEventListener("click", Hide);
            Dialog.removeEventListener("close", Restore);
            Body.removeEventListener("click", Action);
            Root.removeEventListener("keydown", Keys);
            Holder.insertBefore(Body, After);
            Original.forEach(([E, V]) => (E.hidden = V));
            Changed.forEach((V, E) => (E.hidden = V));
            if (Count) Count.textContent = OldCount;
            Query.value = OriginalQuery;
            OldKeys === null
                ? Open.removeAttribute("aria-keyshortcuts")
                : Open.setAttribute("aria-keyshortcuts", OldKeys);
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.commandpalette = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-command]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.commandpalette;
export default Api;
export const init = Api.init;
