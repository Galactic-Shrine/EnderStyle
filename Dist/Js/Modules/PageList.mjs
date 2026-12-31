/*!
 * EnderStyle v1.0.0 PageList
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
    if (Ns.pagelist) return;
    const Roots = new WeakMap(),
        ItemStates = new WeakMap(),
        Excluded = "data-es-page-excluded";
    const Integer = (Value, Fallback) => {
        const N = Number(Value);
        return Number.isSafeInteger(N) && N >= 1 && N <= 1000 ? N : Fallback;
    };
    /**
     * [EN] Connects local pagination and page size.
     * [FR] Relie la pagination locale et la taille de page.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected paginated list.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].filter((E) => E.closest("[data-es-page-list]") === Root);
        const Panel = Own("[data-es-page-controls]")[0],
            Prev = Own("button[type=button][data-es-page-prev]")[0],
            Next = Own("button[type=button][data-es-page-next]")[0],
            Status = Own("[data-es-page-status]")[0],
            Size = Own("select[data-es-page-size]")[0];
        if (!Panel || !Prev || !Next || !Status || ![Prev, Next, Status].every((E) => Panel.contains(E)))
            return () => {};
        const Owner = {},
            Owned = new Set(),
            Saved = {
                panel: Panel.hidden,
                prev: Prev.disabled,
                next: Next.disabled,
                status: Status.textContent,
                ready: Root.getAttribute("data-es-page-list-ready"),
            };
        let Active = true,
            Page = 1,
            Last = null,
            NumberFormat;
        try {
            NumberFormat = new Intl.NumberFormat(Root.ownerDocument.documentElement.lang || undefined);
        } catch {
            NumberFormat = new Intl.NumberFormat();
        }
        const Form = Size?.form,
            ResetTimers = new Set();
        function Restore(El, Name, Value) {
            if (Value === null) El.removeAttribute(Name);
            else El.setAttribute(Name, Value);
        }
        function Release(Item) {
            const RecordValue = ItemStates.get(Item);
            if (RecordValue?.owner === Owner) {
                Restore(Item, Excluded, RecordValue.original);
                ItemStates.delete(Item);
            }
            Owned.delete(Item);
        }
        function Record(Item) {
            let State = ItemStates.get(Item);
            if (State?.owner !== Owner) {
                State = {
                    owner: Owner,
                    original: State ? State.original : Item.getAttribute(Excluded),
                };
                ItemStates.set(Item, State);
            }
            Owned.add(Item);
            return State;
        }
        const Items = () =>
            Own("[data-es-page-item]").filter(
                (E) =>
                    !E.parentElement?.closest("[data-es-page-item]") ||
                    E.parentElement.closest("[data-es-page-item]").closest("[data-es-page-list]") !== Root,
            );
        function Eligible(Item) {
            const State = Record(Item);
            const Blocker = Item.closest("[hidden],[data-es-filter-excluded]");
            return State.original === null && !(Blocker && Root.contains(Blocker));
        }
        function SetExcluded(Item, Hide) {
            const State = Record(Item),
                Value = Hide ? "" : State.original;
            if (Item.getAttribute(Excluded) !== Value) Restore(Item, Excluded, Value);
        }
        function Refresh(Requested = Page) {
            if (!Active) return;
            const All = Items(),
                SetValue = new Set(All);
            for (const Item of Owned) if (!SetValue.has(Item)) Release(Item);
            const Candidates = All.filter(Eligible),
                Count = Candidates.length;
            const PerPage = Integer(Size?.value, Integer(Root.dataset.esPageSize, 10));
            const Pages = Math.ceil(Count / PerPage);
            Page = Pages
                ? Math.max(1, Math.min(Pages, Number.isSafeInteger(Requested) ? Requested : Page))
                : 0;
            const Visible = new Set(Candidates.slice(Math.max(0, Page - 1) * PerPage, Page * PerPage));
            const Doc = Root.ownerDocument,
                Focused = Doc.activeElement;
            const FocusItem = All.find((Item) => Focused && Item.contains(Focused));
            for (const Item of All) SetExcluded(Item, !Visible.has(Item));
            Prev.disabled = Saved.prev || Page <= 1;
            Next.disabled = Saved.next || Page >= Pages;
            const Values = {
                page: Page,
                pages: Pages,
                total: Count,
                start: Count ? (Page - 1) * PerPage + 1 : 0,
                end: Math.min(Count, Page * PerPage),
            };
            const Template = Status.getAttribute("data-es-page-message") ?? "{page} / {pages}";
            const Text = Template.replace(/\{(page|pages|total|start|end)\}/g, (_, Name) =>
                NumberFormat.format(Values[Name]),
            );
            if (Status.textContent !== Text) Status.textContent = Text;
            if (
                Active &&
                ((FocusItem && !Visible.has(FocusItem)) ||
                    (Focused === Prev && Prev.disabled) ||
                    (Focused === Next && Next.disabled)) &&
                (Doc.activeElement === Focused ||
                    Doc.activeElement === Doc.body ||
                    Doc.activeElement === Doc.documentElement)
            ) {
                const Target = [Prev, Next, Size, Status].find(
                    (E) => E && !E.matches(":disabled") && E.getClientRects().length,
                );
                Target?.focus({
                    preventScroll: true,
                });
            }
            const Signature = [Page, Pages, Count, PerPage].join("/");
            if (Active && Signature !== Last) {
                Last = Signature;
                Root.dispatchEvent(
                    new CustomEvent("es:pagechange", {
                        bubbles: true,
                        detail: {
                            ...Values,
                            size: PerPage,
                        },
                    }),
                );
            }
        }
        const Backward = () => {
            if (Active && !Prev.matches(":disabled")) Refresh(Page - 1);
        };
        const Forward = () => {
            if (Active && !Next.matches(":disabled")) Refresh(Page + 1);
        };
        const SizeChange = () => Refresh(1);
        const Reset = (Event) => {
            const Id = setTimeout(() => {
                ResetTimers.delete(Id);
                if (Active && !Event.defaultPrevented) Refresh(1);
            }, 0);
            ResetTimers.add(Id);
        };
        Prev.addEventListener("click", Backward);
        Next.addEventListener("click", Forward);
        Size?.addEventListener("change", SizeChange);
        Form?.addEventListener("reset", Reset);
        const Observer = new MutationObserver((Records) => {
            if (
                Records.some(
                    (R) =>
                        R.type === "attributes" ||
                        [...R.addedNodes, ...R.removedNodes].some((N) => N.nodeType === 1),
                )
            )
                Refresh();
        });
        Observer.observe(Root, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["hidden", "data-es-filter-excluded", "data-es-page-item", "data-es-page-size"],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Prev.removeEventListener("click", Backward);
            Next.removeEventListener("click", Forward);
            Size?.removeEventListener("change", SizeChange);
            Form?.removeEventListener("reset", Reset);
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            for (const Item of Owned) Release(Item);
            Panel.hidden = Saved.panel;
            Prev.disabled = Saved.prev;
            Next.disabled = Saved.next;
            Status.textContent = Saved.status;
            Restore(Root, "data-es-page-list-ready", Saved.ready);
            Roots.delete(Root);
        };
        Dispose.refresh = () => Refresh();
        Dispose.goTo = (N) => Refresh(Number(N));
        Roots.set(Root, Dispose);
        Root.setAttribute("data-es-page-list-ready", "");
        Panel.hidden = false;
        Refresh();
        return Dispose;
    }
    Ns.pagelist = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-page-list]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.pagelist;
export default Api;
export const init = Api.init;
