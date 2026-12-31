/*!
 * EnderStyle v1.0.0 NavOverflow
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    const Namespace = (globalThis.EnderStyle ??= {});
    if (Namespace.navoverflow) return;
    const Instances = new WeakMap();
    const Selector = "[data-es-nav-overflow]";
    const Restore = (Element, Name, Value) =>
        Value === null ? Element.removeAttribute(Name) : Element.setAttribute(Name, Value);
    const Integer = (Value, Fallback = 0) => {
        if (Value === null || Value === "") return Fallback;
        const NumberValue = Number(Value);
        return Number.isSafeInteger(NumberValue) && NumberValue >= 0 ? NumberValue : Fallback;
    };
    const Focusable = (Element) =>
        [...Element.querySelectorAll("a[href],button,summary,input,select,textarea,[tabindex]")].find(
            (Node) =>
                Node.tabIndex >= 0 &&
                !Node.matches(':disabled,[aria-disabled="true"]') &&
                !Node.closest("[hidden],[inert]") &&
                Node.getClientRects().length,
        );
    /**
     * [EN] Moves overflowing navigation items into an additional menu.
     * [FR] Déplace les éléments de navigation excédentaires dans un menu supplémentaire.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected overflow navigation.");
        if (Instances.has(Root)) return Instances.get(Root);
        const List = Root.matches("[data-es-overflow-list]")
            ? Root
            : Root.querySelector(":scope > [data-es-overflow-list]");
        const More = List?.querySelector(":scope > li[data-es-overflow-more]");
        const Disclosure = More?.querySelector(":scope > details");
        const Summary = Disclosure?.querySelector(":scope > summary");
        const Menu = Disclosure?.querySelector(":scope > ul[data-es-overflow-menu]");
        if (!List || !More || !Disclosure || !Summary || !Menu || Menu.children.length) return () => {};
        const Doc = Root.ownerDocument;
        const Originals = {
            ready: Root.getAttribute("data-es-overflow-ready"),
            hidden: More.hidden,
            open: Disclosure.open,
            expanded: Summary.getAttribute("aria-expanded"),
            next: More.nextSibling,
            placement: Menu.getAttribute("data-es-overflow-above"),
            menuStyle: Menu.getAttribute("style"),
        };
        const Anchors = new Map();
        let Alive = true,
            Frame = 0,
            LastWidth = -1,
            LastCount = -1;
        function Observe() {
            if (Alive)
                Changes.observe(Root, {
                    subtree: true,
                    childList: true,
                    characterData: true,
                    attributes: true,
                    attributeFilter: [
                        "hidden",
                        "dir",
                        "class",
                        "style",
                        "data-es-overflow-keep",
                        "data-es-overflow-min",
                        "data-es-overflow-collapse-below",
                    ],
                });
        }
        function Schedule() {
            if (!Alive || Frame) return;
            Frame = requestAnimationFrame(() => {
                Frame = 0;
                Refresh();
            });
        }
        function DirectItems() {
            return [...List.children].filter((Element) => Element.tagName === "LI" && Element !== More);
        }
        function Collect() {
            for (const [Item, Anchor] of Anchors) {
                if (Item.parentElement !== List && Item.parentElement !== Menu) {
                    Anchor.remove();
                    Anchors.delete(Item);
                }
            }
            // Preserve authored order, including additions or reordering while visible.
            for (const Item of DirectItems()) {
                let Anchor = Anchors.get(Item);
                if (!Anchor) {
                    Anchor = Doc.createComment("enderstyle-overflow");
                    Anchors.set(Item, Anchor);
                }
                if (Anchor.nextSibling !== Item) List.insertBefore(Anchor, Item);
            }
            for (const [Item, Anchor] of Anchors) {
                if (Item.parentElement === Menu) {
                    if (Anchor.parentNode !== List) List.insertBefore(Anchor, More);
                    Anchor.after(Item);
                }
            }
            List.append(More);
            return DirectItems();
        }
        function PositionMenu() {
            if (!Disclosure.open || More.hidden) return;
            const Anchor = Summary.getBoundingClientRect();
            const Fixed = Root.hasAttribute("data-es-overflow-fixed");
            const Vw = Doc.documentElement.clientWidth,
                Vh = Doc.documentElement.clientHeight;
            Menu.style.setProperty("--es-overflow-shift-x", "0px");
            if (Fixed) {
                Menu.style.setProperty("--es-overflow-left", "0px");
                Menu.style.setProperty("--es-overflow-top", "0px");
            }
            const Bounds = Menu.getBoundingClientRect();
            const Above =
                Root.getAttribute("data-es-overflow-placement") === "above" ||
                (Anchor.bottom + Bounds.height + 8 > Vh && Anchor.top > Vh - Anchor.bottom);
            Menu.toggleAttribute("data-es-overflow-above", Above);
            if (Fixed) {
                const Preferred =
                    getComputedStyle(Root).direction === "rtl" ? Anchor.left : Anchor.right - Bounds.width;
                Menu.style.setProperty(
                    "--es-overflow-left",
                    Math.max(8, Math.min(Preferred, Vw - Bounds.width - 8)) + "px",
                );
                const Y = Above ? Anchor.top - Bounds.height - 4 : Anchor.bottom + 4;
                Menu.style.setProperty(
                    "--es-overflow-top",
                    Math.max(4, Math.min(Y, Vh - Bounds.height - 4)) + "px",
                );
            } else {
                const Rect = Menu.getBoundingClientRect();
                const Shift = Rect.left < 8 ? 8 - Rect.left : Rect.right > Vw - 8 ? Vw - 8 - Rect.right : 0;
                Menu.style.setProperty("--es-overflow-shift-x", Shift + "px");
            }
        }
        function SyncExpanded() {
            Summary.setAttribute("aria-expanded", String(Disclosure.open && !More.hidden));
            PositionMenu();
        }
        function Refresh() {
            if (!Alive || !Root.isConnected) return false;
            const Width = List.clientWidth;
            if (Width <= 0) return false;
            LastWidth = Width;
            const Focused = Doc.activeElement;
            const FocusedInside = Root.contains(Focused);
            const WasOpen = Disclosure.open;
            Changes.disconnect();
            try {
                const All = Collect();
                const Items = All.filter((Item) => !Item.hidden && getComputedStyle(Item).display !== "none");
                const Style = getComputedStyle(List);
                const ContentWidth =
                    Width -
                    (parseFloat(Style.paddingInlineStart) || 0) -
                    (parseFloat(Style.paddingInlineEnd) || 0);
                const Gap = parseFloat(Style.columnGap) || 0;
                const ItemWidth = (Item) => {
                    const Css = getComputedStyle(Item);
                    return (
                        Item.getBoundingClientRect().width +
                        (parseFloat(Css.marginInlineStart) || 0) +
                        (parseFloat(Css.marginInlineEnd) || 0)
                    );
                };
                const Sizes = new Map(Items.map((Item) => [Item, ItemWidth(Item)]));
                const Minimum = Math.min(Items.length, Integer(Root.getAttribute("data-es-overflow-min")));
                const Collapse = Integer(Root.getAttribute("data-es-overflow-collapse-below"));
                const ForceAll = Collapse > 0 && Root.clientWidth < Collapse;
                const Visible = new Set(Items);
                const Overflow = new Set();
                const Total =
                    [...Sizes.values()].reduce((Sum, Size) => Sum + Size, 0) +
                    Gap * Math.max(0, Items.length - 1);
                if (ForceAll || Total > ContentWidth + 0.5) {
                    More.hidden = false;
                    const MoreWidth = ItemWidth(More);
                    let Required = Total + MoreWidth + (Items.length ? Gap : 0);
                    for (let Index = Items.length - 1; Index >= 0; --Index) {
                        const Item = Items[Index];
                        if (Item.hasAttribute("data-es-overflow-keep")) continue;
                        if (!ForceAll && (Required <= ContentWidth + 0.5 || Visible.size <= Minimum)) break;
                        Visible.delete(Item);
                        Overflow.add(Item);
                        Required -= Sizes.get(Item) + Gap;
                    }
                }
                for (const Item of Items) {
                    if (Overflow.has(Item)) Menu.append(Item);
                }
                More.hidden = Overflow.size === 0;
                Disclosure.open = !More.hidden && WasOpen;
                SyncExpanded();
                // Moving actual DOM nodes keeps listeners, form state and identity.
                // Re-establish focus only if the reflow moved or hid the focused control.
                if (FocusedInside && Focused instanceof HTMLElement && Doc.activeElement !== Focused) {
                    if (Menu.contains(Focused) && !Disclosure.open) Summary.focus();
                    else if (Focused.isConnected && !Focused.closest("[hidden],[inert]")) Focused.focus();
                    else if (More.hidden) Focusable(List)?.focus();
                } else if (Focused === Summary && More.hidden) {
                    Focusable(List)?.focus();
                } else if (Menu.contains(Focused) && !Disclosure.open) {
                    Summary.focus();
                }
                if (Overflow.size !== LastCount) {
                    LastCount = Overflow.size;
                    Root.dispatchEvent(
                        new CustomEvent("enderstyle:navoverflow:change", {
                            bubbles: true,
                            detail: {
                                visibleCount: Visible.size,
                                overflowCount: Overflow.size,
                            },
                        }),
                    );
                }
                return true;
            } finally {
                Observe();
            }
        }
        const Changes = new MutationObserver((Records) => {
            if (Records.some((Record) => Record.target !== Menu || Record.attributeName !== "style"))
                Schedule();
        });
        const Resize = new ResizeObserver(() => {
            if (List.clientWidth !== LastWidth) Schedule();
        });
        function Keydown(Event) {
            if (Event.key !== "Escape" || Event.defaultPrevented || !Disclosure.open) return;
            Event.preventDefault();
            Disclosure.open = false;
            SyncExpanded();
            Summary.focus();
        }
        function Outside(Event) {
            if (Disclosure.open && !Disclosure.contains(Event.target)) {
                Disclosure.open = false;
                SyncExpanded();
            }
        }
        Root.setAttribute("data-es-overflow-ready", "");
        Disclosure.addEventListener("toggle", SyncExpanded);
        Root.addEventListener("keydown", Keydown);
        Doc.addEventListener("pointerdown", Outside);
        Doc.defaultView.addEventListener("scroll", PositionMenu, true);
        Doc.defaultView.addEventListener("resize", PositionMenu);
        Resize.observe(Root);
        Resize.observe(List);
        Doc.fonts?.ready.then(Schedule);
        const Dispose = () => {
            if (!Alive) return;
            Alive = false;
            cancelAnimationFrame(Frame);
            Changes.disconnect();
            Resize.disconnect();
            Root.removeEventListener("keydown", Keydown);
            Doc.removeEventListener("pointerdown", Outside);
            Doc.defaultView.removeEventListener("scroll", PositionMenu, true);
            Doc.defaultView.removeEventListener("resize", PositionMenu);
            Disclosure.removeEventListener("toggle", SyncExpanded);
            const Focused = Doc.activeElement;
            for (const [Item, Anchor] of Anchors) {
                if (Item.parentElement === Menu && Anchor.parentNode === List) Anchor.after(Item);
                Anchor.remove();
            }
            Anchors.clear();
            if (Originals.next?.parentNode === List) List.insertBefore(More, Originals.next);
            More.hidden = Originals.hidden;
            Disclosure.open = Originals.open;
            Restore(Summary, "aria-expanded", Originals.expanded);
            Restore(Root, "data-es-overflow-ready", Originals.ready);
            Restore(Menu, "style", Originals.menuStyle);
            Restore(Menu, "data-es-overflow-above", Originals.placement);
            Instances.delete(Root);
            if (Focused instanceof HTMLElement && Root.contains(Focused) && Doc.activeElement !== Focused)
                Focused.focus();
        };
        Dispose.refresh = Refresh;
        Instances.set(Root, Dispose);
        Refresh();
        Observe();
        return Dispose;
    }
    Namespace.navoverflow = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll(Selector).forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.navoverflow;
export default Api;
export const init = Api.init;
