/*!
 * EnderStyle v1.0.0 Dropdown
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
    if (Ns.dropdown) return;
    const Initialized = new WeakMap();
    const Selector = "details[data-es-dropdown]";
    const ParentOf = (Root) => Root.parentElement?.closest(Selector) ?? null;
    function CommonMenu(Root, Other) {
        for (let Ancestor = ParentOf(Root); Ancestor; Ancestor = ParentOf(Ancestor)) {
            if (Ancestor.contains(Other)) return Ancestor;
        }
        return null;
    }
    function RetainSiblings(Root, Other) {
        return CommonMenu(Root, Other)?.hasAttribute("data-es-dropdown-multiple") === true;
    }
    const ClosesOutside = (Root) => !["inside", "none", "false"].includes(Root.dataset.esDropdownAutoclose);
    const ClosesInside = (Root) => ["inside", "both", "true"].includes(Root.dataset.esDropdownAutoclose);
    function CloseDescendants(Root) {
        Root.querySelectorAll(Selector + "[open]").forEach((Child) => {
            Child.open = false;
        });
    }
    function CloseTree(Root) {
        CloseDescendants(Root);
        Root.open = false;
    }
    function Activate(Root) {
        document.querySelectorAll(Selector + "[open]").forEach((Other) => {
            if (
                Other !== Root &&
                !Other.contains(Root) &&
                !Root.contains(Other) &&
                !RetainSiblings(Root, Other) &&
                ClosesOutside(Other)
            )
                CloseTree(Other);
        });
    }
    // Native toggle events are asynchronous and can arrive in the order of the first
    // opening, not the last selection. Attribute mutations preserve the actual order.
    const Openings = new MutationObserver((Records) => {
        const Seen = new Set();
        for (let I = Records.length - 1; I >= 0; I--) {
            const { target: Target, oldValue: OldValue } = Records[I];
            if (OldValue !== null || Seen.has(Target) || !Initialized.has(Target) || !Target.open) continue;
            Seen.add(Target);
            Activate(Target);
        }
    });
    let ActiveCount = 0;
    /**
     * [EN] Connects dropdown disclosure, placement and keyboard navigation.
     * [FR] Relie l’ouverture, le placement et le clavier des menus déroulants.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLDetailsElement)) throw new TypeError("Expected details element.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Trigger = Root.querySelector(":scope > summary");
        const Panel = Root.querySelector(":scope > .es-dropdown__panel");
        if (!Trigger || !Panel) return () => {};
        function Place() {
            if (!Root.open) return;
            const ScrollTop = Panel.scrollTop,
                ScrollLeft = Panel.scrollLeft;
            Root.style.removeProperty("--es-dropdown-shift");
            Root.style.removeProperty("--es-dropdown-shift-y");
            Root.style.removeProperty("--es-dropdown-width");
            Root.style.removeProperty("--es-dropdown-max");
            Root.removeAttribute("data-es-dropdown-placement");
            if (getComputedStyle(Panel).position !== "absolute") return;
            const Bounds = Root.getBoundingClientRect();
            const ViewportWidth = document.documentElement.clientWidth,
                ViewportHeight = document.documentElement.clientHeight;
            // Long nested menus must not hide actions under a fixed EnderStyle navbar.
            // Menus owned by that navbar retain their own positioning rules.
            let TopInset = 0,
                BottomInset = 0;
            if (Panel.querySelector(Selector)) {
                document.querySelectorAll(".es-navbar--fixed[data-es-navbar-fixed]").forEach((Nav) => {
                    if (Nav.contains(Root) || getComputedStyle(Nav).position !== "fixed") return;
                    const R = Nav.getBoundingClientRect();
                    if (R.width <= 0 || R.height <= 0 || R.right <= Bounds.left || R.left >= Bounds.right)
                        return;
                    if (R.top <= 32 && R.bottom > 0) TopInset = Math.max(TopInset, R.bottom);
                    else if (R.bottom >= ViewportHeight - 32 && R.top < ViewportHeight)
                        BottomInset = Math.max(BottomInset, ViewportHeight - R.top);
                });
            }
            const UsableHeight = Math.max(0, ViewportHeight - TopInset - BottomInset - 16);
            const Available = {
                below: ViewportHeight - BottomInset - Bounds.bottom,
                above: Bounds.top - TopInset,
                right: ViewportWidth - Bounds.right,
                left: Bounds.left,
            };
            const Margin = {
                below: "marginTop",
                above: "marginBottom",
                right: "marginLeft",
                left: "marginRight",
            };
            const Style = getComputedStyle(Panel);
            const Height = Math.min(
                Panel.scrollHeight +
                    (parseFloat(Style.borderTopWidth) || 0) +
                    (parseFloat(Style.borderBottomWidth) || 0),
                448,
            );
            const Width = Panel.getBoundingClientRect().width;
            // The public Sass gap is configurable: measure the real margin for each
            // placement rather than reserving a fixed amount of viewport space.
            const Spaces = {};
            for (const DirectionValue of Object.keys(Available)) {
                Root.dataset.esDropdownPlacement = DirectionValue;
                const Gap = parseFloat(getComputedStyle(Panel)[Margin[DirectionValue]]) || 0;
                Spaces[DirectionValue] = Math.max(0, Available[DirectionValue] - 8 - Math.max(0, Gap));
            }
            const Opposite = {
                below: "above",
                above: "below",
                right: "left",
                left: "right",
            };
            const Preferred = Object.hasOwn(Opposite, Root.dataset.esDropdownDirection)
                ? Root.dataset.esDropdownDirection
                : "below";
            const Order = [
                Preferred,
                Opposite[Preferred],
                ...["below", "above", "right", "left"].filter(
                    (P) => P !== Preferred && P !== Opposite[Preferred],
                ),
            ];
            const Vertical = (P) => P === "below" || P === "above";
            // First fit in design-supplied direction; then its opposite; then perpendicular sides.
            const Fixed = Root.dataset.esDropdownMode === "fixed";
            let Direction = Fixed
                ? Preferred
                : Order.find((P) =>
                      Vertical(P) ? Spaces[P] >= Height : Spaces[P] >= Width && UsableHeight >= Height,
                  );
            // A long menu still needs a scrollable panel when no full fit exists.
            if (!Direction) Direction = Spaces.below >= Spaces.above ? "below" : "above";
            Root.dataset.esDropdownPlacement = Direction;
            Root.style.setProperty(
                "--es-dropdown-max",
                Math.max(24, Math.min(Vertical(Direction) ? Spaces[Direction] : UsableHeight, 448)) + "px",
            );
            if (Fixed && !Vertical(Direction))
                Root.style.setProperty("--es-dropdown-width", Math.max(24, Spaces[Direction]) + "px");
            const Menu = Panel.getBoundingClientRect();
            const Shift =
                Fixed && !Vertical(Direction)
                    ? 0
                    : Math.min(0, ViewportWidth - 8 - Menu.right) + Math.max(0, 8 - Menu.left);
            const ShiftY = Vertical(Direction)
                ? 0
                : Math.min(0, ViewportHeight - BottomInset - 8 - Menu.bottom) +
                  Math.max(0, TopInset + 8 - Menu.top);
            Root.style.setProperty("--es-dropdown-shift", Shift + "px");
            Root.style.setProperty("--es-dropdown-shift-y", ShiftY + "px");
            // Intermediate measurements can clamp scrolling before the final size is applied.
            Panel.scrollTop = ScrollTop;
            Panel.scrollLeft = ScrollLeft;
        }
        function Sync(Event) {
            // Native toggle does not bubble, but capture lets the root resize after a nested branch changes.
            if (Event.target === Root && !Root.open) CloseDescendants(Root);
            if (Root.open) Place();
        }
        // Scrolling inside this panel does not move its own anchor. Ancestor scrolling
        // still repositions nested menus, whose anchors may have moved.
        function OnScroll(Event) {
            if (!(Event.target instanceof Node) || !Panel.contains(Event.target)) Place();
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
        function CloseOutside(Event) {
            if (!Root.open || !(Event.target instanceof Node)) return;
            if (Root.contains(Event.target)) {
                if (Event.defaultPrevented || !ClosesInside(Root) || !(Event.target instanceof Element))
                    return;
                const Item = Event.target.closest("a.es-dropdown__item[href],button.es-dropdown__item");
                // A nested menu owns its own actions, and editable form content stays open.
                if (
                    !Item ||
                    Item.closest(Selector) !== Root ||
                    !Panel.contains(Item) ||
                    Item.matches(":disabled,[aria-disabled=true]")
                )
                    return;
                const Recover = Panel.contains(document.activeElement);
                CloseTree(Root);
                if (
                    Recover &&
                    (Panel.contains(document.activeElement) || document.activeElement === document.body)
                )
                    Trigger.focus({
                        preventScroll: true,
                    });
                return;
            }
            if (!ClosesOutside(Root)) return;
            const Menu = Event.target instanceof Element ? Event.target.closest(Selector) : null;
            // Clicking an adjacent branch inside a multiple-open group is not an outside click.
            if (Menu && RetainSiblings(Root, Menu)) return;
            CloseTree(Root);
        }
        function Keydown(Event) {
            if (Event.key === "Escape" && Root.open) {
                Event.preventDefault();
                Event.stopPropagation();
                CloseTree(Root);
                Trigger.focus();
                return;
            }
            // Keep native disclosure keyboard behaviour. Only nested summary elements
            // gain optional logical direction keys, never text inputs or other controls.
            if (
                Event.target !== Trigger ||
                !ParentOf(Root) ||
                Event.altKey ||
                Event.ctrlKey ||
                Event.metaKey ||
                Event.shiftKey
            )
                return;
            const Forward = getComputedStyle(Root).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
            const Backward = Forward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
            if (Event.key === Forward && !Root.open) {
                Event.preventDefault();
                Event.stopPropagation();
                Root.open = true;
            } else if (Event.key === Backward && Root.open) {
                Event.preventDefault();
                Event.stopPropagation();
                CloseTree(Root);
            }
        }
        Root.setAttribute("data-es-dropdown-ready", "");
        Root.addEventListener("toggle", Sync, true);
        Root.addEventListener("keydown", Keydown);
        Panel.addEventListener("click", GuardAction, true);
        Panel.addEventListener("auxclick", GuardAction, true);
        document.addEventListener("click", CloseOutside);
        window.addEventListener("resize", Place);
        window.addEventListener("scroll", OnScroll, {
            capture: true,
            passive: true,
        });
        const Dispose = () => {
            if (Initialized.get(Root) !== Dispose) return;
            Root.removeEventListener("toggle", Sync, true);
            Root.removeEventListener("keydown", Keydown);
            Panel.removeEventListener("click", GuardAction, true);
            Panel.removeEventListener("auxclick", GuardAction, true);
            document.removeEventListener("click", CloseOutside);
            window.removeEventListener("resize", Place);
            window.removeEventListener("scroll", OnScroll, true);
            Root.removeAttribute("data-es-dropdown-ready");
            Root.removeAttribute("data-es-dropdown-placement");
            Root.style.removeProperty("--es-dropdown-shift");
            Root.style.removeProperty("--es-dropdown-shift-y");
            Root.style.removeProperty("--es-dropdown-width");
            Root.style.removeProperty("--es-dropdown-max");
            Initialized.delete(Root);
            if (--ActiveCount === 0) Openings.disconnect();
        };
        Initialized.set(Root, Dispose);
        if (ActiveCount++ === 0)
            Openings.observe(document, {
                subtree: true,
                attributes: true,
                attributeFilter: ["open"],
                attributeOldValue: true,
            });
        if (Root.open) {
            Activate(Root);
            Place();
        }
        return Dispose;
    }
    Ns.dropdown = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("details[data-es-dropdown]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.dropdown;
export default Api;
export const init = Api.init;
