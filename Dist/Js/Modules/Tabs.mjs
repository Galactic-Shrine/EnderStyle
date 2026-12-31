/*!
 * EnderStyle v1.0.0 Tabs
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
    if (Ns.tabs) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Manages tab selection, panels and keyboard navigation.
     * [FR] Gère la sélection des onglets, les panneaux et le clavier.
     */
    function Init(Root) {
        if (!(Root instanceof Element)) throw new TypeError("Expected tabs Element.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const List = [...Root.querySelectorAll("[data-es-tablist]")].find(
            (El) => El.closest("[data-es-tabs]") === Root,
        );
        if (!List) return () => {};
        const Tabs = [...List.querySelectorAll("a[data-es-tab]")].filter(
            (El) => El.closest("[data-es-tabs]") === Root,
        );
        if (!Tabs.length) return () => {};
        const Enabled = (Tab) => {
            if (Tab.closest('[aria-disabled="true"]')) return false;
            const Hidden = Tab.closest("[hidden],[inert]");
            return !Hidden || Hidden === Root || !Root.contains(Hidden);
        };
        const Blocked = (Tab) => !Enabled(Tab) || !!Tab.closest("[hidden],[inert]");
        const FirstEnabled = Tabs.findIndex(Enabled);
        if (FirstEnabled < 0) return () => {};
        const Panels = [],
            Ids = [],
            UsedTabs = new Set(),
            UsedPanels = new Set();
        for (const Tab of Tabs) {
            const Href = Tab.getAttribute("href") ?? "";
            if (!Href.startsWith("#") || Href.length < 2) return () => {};
            let Target;
            try {
                Target = decodeURIComponent(Href.slice(1));
            } catch {
                return () => {};
            }
            const Panel = document.getElementById(Target);
            if (
                !Panel ||
                Panel.closest("[data-es-tabs]") !== Root ||
                !Panel.hasAttribute("data-es-tabpanel") ||
                UsedPanels.has(Panel)
            )
                return () => {};
            const Id = Tab.id || Target + "-tab";
            const Existing = document.getElementById(Id);
            if ((Existing && Existing !== Tab) || UsedTabs.has(Id)) return () => {};
            UsedPanels.add(Panel);
            UsedTabs.add(Id);
            Panels.push(Panel);
            Ids.push(Id);
        }
        const Original = new Map();
        function Remember(ElementValue, Names) {
            Original.set(
                ElementValue,
                Names.map((Name) => [Name, ElementValue.getAttribute(Name)]),
            );
        }
        Remember(Root, ["data-es-tabs-ready"]);
        Remember(List, ["role", "aria-orientation"]);
        const Vertical =
            List.dataset.esOrientation === "vertical" || Root.classList.contains("es-tabs--vertical");
        List.setAttribute("role", "tablist");
        List.setAttribute("aria-orientation", Vertical ? "vertical" : "horizontal");
        Root.setAttribute("data-es-tabs-ready", "");
        Tabs.forEach((Tab, I) => {
            Remember(Tab, ["id", "role", "aria-controls", "aria-selected", "tabindex"]);
            Remember(Panels[I], ["role", "aria-labelledby", "tabindex", "hidden"]);
            Tab.id = Ids[I];
            Tab.setAttribute("role", "tab");
            Tab.setAttribute("aria-controls", Panels[I].id);
            Panels[I].setAttribute("role", "tabpanel");
            Panels[I].setAttribute("aria-labelledby", Tab.id);
            Panels[I].tabIndex = 0;
        });
        function HashIndex() {
            let Fragment;
            try {
                Fragment = decodeURIComponent(globalThis.location.hash.slice(1));
            } catch {
                return -1;
            }
            return Panels.findIndex((P, I) => P.id === Fragment && Enabled(Tabs[I]));
        }
        const Focused = document.activeElement;
        const FocusedIndex = Tabs.findIndex(
            (Tab, I) => Enabled(Tab) && (Tab === Focused || Panels[I].contains(Focused)),
        );
        let Selected = FocusedIndex >= 0 ? FocusedIndex : HashIndex(),
            Active = true;
        if (Selected < 0) Selected = FirstEnabled;
        function Select(Index, Focus = false) {
            if (
                !Active ||
                !Number.isInteger(Index) ||
                Index < 0 ||
                Index >= Tabs.length ||
                !Enabled(Tabs[Index])
            )
                return false;
            const PreviousFocus = document.activeElement;
            const RecoverFocus = Tabs.some(
                (Tab, I) => I !== Index && (Tab === PreviousFocus || Panels[I].contains(PreviousFocus)),
            );
            Selected = Index;
            Tabs.forEach((Tab, I) => {
                const Current = I === Selected;
                Tab.setAttribute("aria-selected", String(Current));
                Tab.tabIndex = Current ? 0 : -1;
                Panels[I].hidden = !Current;
            });
            if (Active && Root.classList.contains("es-tabs--scroll")) {
                const Box = List.getBoundingClientRect(),
                    Tab = Tabs[Selected].getBoundingClientRect();
                const Shift =
                    Tab.left < Box.left
                        ? Tab.left - Box.left
                        : Tab.right > Box.right
                          ? Tab.right - Box.right
                          : 0;
                if (Shift)
                    List.scrollBy({
                        left: Shift,
                        behavior: "instant",
                    });
            }
            if (
                Active &&
                (Focus ||
                    (RecoverFocus &&
                        (document.activeElement === PreviousFocus ||
                            document.activeElement === document.body)))
            )
                Tabs[Selected].focus();
            return true;
        }
        function Guard(Event) {
            if (!Active || !(Event.target instanceof Element)) return;
            const Tab = Event.target.closest("a[data-es-tab]");
            if (Tabs.includes(Tab) && Blocked(Tab)) {
                Event.preventDefault();
                Event.stopImmediatePropagation();
            }
        }
        function Clicked(Event) {
            if (!Active || Event.defaultPrevented || !(Event.target instanceof Element)) return;
            const I = Tabs.indexOf(Event.target.closest("a[data-es-tab]"));
            if (I < 0 || Event.ctrlKey || Event.metaKey || Event.altKey || Event.shiftKey) return;
            Event.preventDefault();
            Select(I, true);
        }
        function Seek(Index, Delta) {
            for (let N = 1; N <= Tabs.length; N++) {
                const I = (Index + Delta * N + Tabs.length) % Tabs.length;
                if (Enabled(Tabs[I])) return I;
            }
            return -1;
        }
        function Keydown(Event) {
            if (!Active || Event.defaultPrevented) return;
            const I = Tabs.indexOf(Event.target);
            if (I < 0 || Blocked(Tabs[I])) return;
            const Rtl = getComputedStyle(List).direction === "rtl";
            let Next;
            switch (Event.key) {
                case "Home":
                    Next = Tabs.findIndex(Enabled);
                    break;
                case "End":
                    Next = Seek(0, -1);
                    break;
                case "ArrowRight":
                    if (Vertical) return;
                    Next = Seek(I, Rtl ? -1 : 1);
                    break;
                case "ArrowLeft":
                    if (Vertical) return;
                    Next = Seek(I, Rtl ? 1 : -1);
                    break;
                case "ArrowDown":
                    if (!Vertical) return;
                    Next = Seek(I, 1);
                    break;
                case "ArrowUp":
                    if (!Vertical) return;
                    Next = Seek(I, -1);
                    break;
                case " ":
                case "Enter":
                    Next = I;
                    break;
                default:
                    return;
            }
            Event.preventDefault();
            Select(Next, true);
        }
        // Native fragment navigation can blur the old panel before hashchange.
        let LastHash = globalThis.location.hash,
            BlurredForHash = null;
        const Focusout = (Event) => {
            const Hash = globalThis.location.hash;
            if (!Active || Event.relatedTarget || Hash === LastHash || HashIndex() < 0) return;
            if (Tabs.some((Tab, I) => Tab === Event.target || Panels[I].contains(Event.target)))
                BlurredForHash = Hash;
        };
        const HashChanged = () => {
            if (!Active) return;
            const Hash = globalThis.location.hash;
            const Recover = BlurredForHash === Hash && document.activeElement === document.body;
            LastHash = Hash;
            BlurredForHash = null;
            const Index = HashIndex();
            if (Index >= 0 && Index !== Selected && Select(Index, Recover) && Active)
                Panels[Index].scrollIntoView({
                    block: "nearest",
                });
        };
        List.addEventListener("click", Guard, true);
        List.addEventListener("auxclick", Guard, true);
        List.addEventListener("click", Clicked);
        List.addEventListener("keydown", Keydown);
        Root.addEventListener("focusout", Focusout);
        globalThis.addEventListener("hashchange", HashChanged);
        Select(Selected);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            List.removeEventListener("click", Guard, true);
            List.removeEventListener("auxclick", Guard, true);
            List.removeEventListener("click", Clicked);
            List.removeEventListener("keydown", Keydown);
            globalThis.removeEventListener("hashchange", HashChanged);
            Root.removeEventListener("focusout", Focusout);
            for (const [ElementValue, Attrs] of Original)
                for (const [Name, Value] of Attrs)
                    Value === null
                        ? ElementValue.removeAttribute(Name)
                        : ElementValue.setAttribute(Name, Value);
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.tabs = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-tabs]").forEach((Root) => Init(Root));
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.tabs;
export default Api;
export const init = Api.init;
