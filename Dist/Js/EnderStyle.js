/*!
 * EnderStyle v1.0.0 JavaScript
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
    if (Ns.theme) return;
    const Themes = new Set(["light", "dark", "auto", "ender"]);
    const IsTheme = (Value) =>
        Themes.has(Value) ||
        (typeof Value === "string" && Value.length <= 80 && /^custom-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(Value));
    const Initialized = new WeakMap(),
        PressedStates = new WeakMap();
    /**
     * [EN] Applies the requested theme to the target.
     * [FR] Applique le thème demandé à la cible.
     */
    function SetTheme(Root, Value) {
        if (!(Root instanceof Element) || !IsTheme(Value)) return false;
        Root.setAttribute("data-es-theme", Value);
        return true;
    }
    /**
     * [EN] Applies a theme and connects theme controls.
     * [FR] Applique un thème et relie les contrôles de thème.
     */
    function InitThemeControls(Container, Root = document.documentElement) {
        if (!(Container instanceof Element) || !(Root instanceof Element))
            throw new TypeError("Expected theme Elements.");
        if (Initialized.has(Container)) return Initialized.get(Container);
        let Initial = Root.getAttribute("data-es-theme");
        if (!IsTheme(Initial)) SetTheme(Root, (Initial = "auto"));
        const Original = new Set(),
            Owner = {};
        let Active = true;
        const Belongs = (Button) => {
            const Nearest = Button.closest("[data-es-theme-switcher]");
            return (
                Container.contains(Button) &&
                (Nearest === Container || !Nearest || !Container.contains(Nearest))
            );
        };
        const Release = (Button) => {
            const Record = PressedStates.get(Button);
            if (Record?.owner === Owner) {
                Record.value === null
                    ? Button.removeAttribute("aria-pressed")
                    : Button.setAttribute("aria-pressed", Record.value);
                PressedStates.delete(Button);
            }
            Original.delete(Button);
        };
        const Sync = () => {
            if (!Active) return;
            const Current = Root.getAttribute("data-es-theme");
            const Buttons = new Set(
                [...Container.querySelectorAll("button[data-es-theme-control]")].filter(Belongs),
            );
            for (const Button of Original) if (!Buttons.has(Button)) Release(Button);
            for (const Button of Buttons) {
                let Record = PressedStates.get(Button);
                if (Record?.owner !== Owner) {
                    Record = {
                        owner: Owner,
                        value: Record ? Record.value : Button.getAttribute("aria-pressed"),
                    };
                    PressedStates.set(Button, Record);
                }
                Original.add(Button);
                Button.setAttribute("aria-pressed", String(Button.dataset.esThemeControl === Current));
            }
        };
        const Handler = (Event) => {
            if (!Active || !(Event.target instanceof Element)) return;
            const Button = Event.target.closest("button[data-es-theme-control]");
            if (!Button || !Belongs(Button) || Button.matches(":disabled,[aria-disabled=true]")) return;
            if (SetTheme(Root, Button.dataset.esThemeControl)) Sync();
        };
        Container.addEventListener("click", Handler);
        const Observer = new MutationObserver(Sync);
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-theme"],
        });
        Observer.observe(Container, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-es-theme-control", "data-es-theme-switcher"],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Container.removeEventListener("click", Handler);
            Observer.disconnect();
            for (const Button of Original) Release(Button);
            Initialized.delete(Container);
        };
        Initialized.set(Container, Dispose);
        Sync();
        return Dispose;
    }
    Ns.theme = Object.freeze({
        set: SetTheme,
        init: InitThemeControls,
    });
    const Boot = () => {
        document.querySelectorAll("[data-es-theme-switcher]").forEach((Container) => {
            const Target = Container.getAttribute("data-es-theme-target");
            const Root = Target ? document.getElementById(Target) : document.documentElement;
            if (Root) InitThemeControls(Container, Root);
        });
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.navigation) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects responsive navigation controls.
     * [FR] Relie les contrôles de navigation adaptative.
     */
    function Init(Nav, Breakpoint = "(max-width: 47.999rem)") {
        if (!(Nav instanceof Element)) throw new TypeError("Expected navigation Element.");
        if (Initialized.has(Nav)) return Initialized.get(Nav);
        const Toggle = Nav.querySelector("button[data-es-nav-toggle]");
        const Id = Toggle?.getAttribute("aria-controls");
        const Panel = Id ? document.getElementById(Id) : null;
        if (!Toggle || !Panel || !Nav.contains(Panel)) return () => {};
        const Small = matchMedia(Breakpoint);
        const Doc = Nav.ownerDocument;
        const Original = [
            [Toggle, "hidden", Toggle.getAttribute("hidden")],
            [Toggle, "aria-expanded", Toggle.getAttribute("aria-expanded")],
            [Panel, "hidden", Panel.getAttribute("hidden")],
        ];
        const FirstFocusable = () =>
            [
                ...Panel.querySelectorAll(
                    "a[href],button,summary,input:not([type=hidden]),select,textarea,[tabindex]",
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
        function Apply() {
            if (!Active) return;
            const WasFocused = Panel.contains(Doc.activeElement);
            const ToggleFocused = Doc.activeElement === Toggle;
            Toggle.hidden = !Small.matches;
            Panel.hidden = Small.matches && !Open;
            Toggle.setAttribute("aria-expanded", String(!Panel.hidden));
            if (Panel.hidden && WasFocused && !Toggle.matches(":disabled")) Toggle.focus();
            if (Active && Toggle.hidden && ToggleFocused) FirstFocusable()?.focus();
        }
        function Click() {
            if (Active && Small.matches && !Toggle.matches(":disabled")) {
                Open = !Open;
                Apply();
            }
        }
        function Keydown(Event) {
            if (Active && !Event.defaultPrevented && Event.key === "Escape" && Small.matches && Open) {
                const Before = Doc.activeElement;
                Event.preventDefault();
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
        function Resize() {
            if (Active) {
                Open = false;
                Apply();
            }
        }
        Toggle.addEventListener("click", Click);
        Nav.addEventListener("keydown", Keydown);
        Small.addEventListener("change", Resize);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Toggle.removeEventListener("click", Click);
            Nav.removeEventListener("keydown", Keydown);
            Small.removeEventListener("change", Resize);
            Original.forEach(([E, N, V]) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V)));
            Initialized.delete(Nav);
        };
        Initialized.set(Nav, Dispose);
        Apply();
        return Dispose;
    }
    Ns.navigation = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-nav]").forEach((Nav) => Init(Nav));
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.dialog) return;
    const Initialized = new WeakMap(),
        Pending = new WeakMap();
    /**
     * [EN] Connects native dialogs and their triggers.
     * [FR] Relie les dialogues natifs et leurs déclencheurs.
     */
    function Init(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected dialog opener button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        const Dialog = document.getElementById(Button.dataset.esDialogOpen ?? "");
        if (
            typeof HTMLDialogElement === "undefined" ||
            !(Dialog instanceof HTMLDialogElement) ||
            typeof Dialog.showModal !== "function"
        )
            return () => {};
        const Original = ["hidden", "aria-controls", "aria-haspopup", "aria-keyshortcuts"].map((Name) => [
            Name,
            Button.getAttribute(Name),
        ]);
        const Owner = {};
        let Active = true;
        const Available = () =>
            Active &&
            Button.isConnected &&
            !Button.closest("[hidden],[inert]") &&
            !Button.matches(":disabled,[aria-disabled=true]");
        const Open = () => {
            if (Dialog.open || !Available() || !Dialog.isConnected) return;
            // A native close event is queued; a previous generation may still be pending.
            Pending.get(Dialog)?.cancel();
            const Previous = Button.hasAttribute("data-es-dialog-swap")
                ? Button.closest("dialog[open]")
                : null;
            const Destination = Previous ? (Pending.get(Previous)?.opener ?? Button) : Button;
            if (Previous && Previous !== Dialog) {
                Pending.get(Previous)?.cancel();
                Previous.close();
            }
            let StartedOutside = false;
            const Outside = (Event) => {
                const Rect = Dialog.getBoundingClientRect();
                return (
                    Event.target === Dialog &&
                    (Event.clientX < Rect.left ||
                        Event.clientX > Rect.right ||
                        Event.clientY < Rect.top ||
                        Event.clientY > Rect.bottom)
                );
            };
            const OnCancel = (Event) => {
                if (Dialog.hasAttribute("data-es-dialog-static")) Event.preventDefault();
            };
            const OnPointer = (Event) => {
                StartedOutside = Outside(Event);
            };
            const OnClick = (Event) => {
                if (
                    Dialog.dataset.esDialogDismiss === "outside" &&
                    !Dialog.hasAttribute("data-es-dialog-static") &&
                    StartedOutside &&
                    Outside(Event)
                )
                    Dialog.close();
                StartedOutside = false;
            };
            const Cancel = () => {
                Dialog.removeEventListener("close", Restore);
                Dialog.removeEventListener("cancel", OnCancel);
                Dialog.removeEventListener("pointerdown", OnPointer);
                Dialog.removeEventListener("click", OnClick);
                if (Pending.get(Dialog)?.restore === Restore) Pending.delete(Dialog);
            };
            const Restore = () => {
                if (Dialog.open) return;
                Cancel();
                const Focused = document.activeElement;
                if (
                    Active &&
                    Destination.isConnected &&
                    !Destination.closest("[hidden],[inert]") &&
                    !Destination.matches(":disabled,[aria-disabled=true]") &&
                    Destination.getClientRects().length &&
                    (!Focused ||
                        Focused === document.body ||
                        Focused === document.documentElement ||
                        Dialog.contains(Focused))
                )
                    Destination.focus({
                        preventScroll: true,
                    });
            };
            Pending.set(Dialog, {
                owner: Owner,
                restore: Restore,
                cancel: Cancel,
                opener: Destination,
            });
            Dialog.addEventListener("close", Restore);
            Dialog.addEventListener("cancel", OnCancel);
            Dialog.addEventListener("pointerdown", OnPointer);
            Dialog.addEventListener("click", OnClick);
            try {
                if (Dialog.dataset.esDialogMode === "nonmodal") Dialog.show();
                else Dialog.showModal();
            } catch (ErrorValue) {
                Cancel();
                throw ErrorValue;
            }
        };
        const Shortcut = Button.dataset.esDialogShortcut === "Alt+S";
        const Scope = Button.closest("nav") ?? Button;
        const OnShortcut = (Event) => {
            if (
                Event.defaultPrevented ||
                Event.repeat ||
                !Event.altKey ||
                Event.ctrlKey ||
                Event.metaKey ||
                Event.shiftKey ||
                (Event.code !== "KeyS" && Event.key.toLowerCase() !== "s")
            )
                return;
            if (
                Event.target instanceof Element &&
                Event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])")
            )
                return;
            if (!Available() || !Button.getClientRects().length || document.querySelector("dialog[open]"))
                return;
            Event.preventDefault();
            Open();
        };
        if (Shortcut) {
            Button.setAttribute("aria-keyshortcuts", "Alt+S");
            Scope.addEventListener("keydown", OnShortcut);
        }
        Button.addEventListener("click", Open);
        Button.hidden = false;
        Button.setAttribute("aria-haspopup", "dialog");
        Button.setAttribute("aria-controls", Dialog.id);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            if (Pending.get(Dialog)?.owner === Owner) Pending.get(Dialog).cancel();
            Button.removeEventListener("click", Open);
            if (Shortcut) Scope.removeEventListener("keydown", OnShortcut);
            for (const [Name, Value] of Original)
                Value === null ? Button.removeAttribute(Name) : Button.setAttribute(Name, Value);
            Initialized.delete(Button);
        };
        Initialized.set(Button, Dispose);
        return Dispose;
    }
    Ns.dialog = Object.freeze({
        init: Init,
    });
    const Boot = () =>
        document.querySelectorAll("button[data-es-dialog-open]").forEach((Button) => Init(Button));
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.status) return;
    const Initialized = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Restore = (ElementValue, Key, Value) =>
        Value === null ? ElementValue.removeAttribute(Key) : ElementValue.setAttribute(Key, Value);
    const Available = (ElementValue) =>
        ElementValue instanceof HTMLElement &&
        ElementValue.isConnected &&
        !ElementValue.closest('[hidden],[inert],[aria-disabled="true"],[aria-hidden="true"]') &&
        !ElementValue.matches(":disabled");
    const LiveRegion = (Region) =>
        Region instanceof Element &&
        Region.isConnected &&
        (["status", "alert", "log"].includes(Region.getAttribute("role")) ||
            ["polite", "assertive"].includes(Region.getAttribute("aria-live")));
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver(() => {
                for (const Entry of [...Registered]) {
                    if (!Entry.button.isConnected && Entry.wasConnected) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.button.isConnected) Entry.wasConnected = true;
                    Entry.refresh();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "id",
                    "role",
                    "aria-live",
                    "data-es-dismissible",
                    "data-es-dismiss",
                    "data-es-show",
                    "data-es-focus-return",
                    "data-es-announce",
                    "data-es-message",
                ],
            });
        }
    }
    function Unregister(State) {
        Registered.delete(State);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }

    // Live regions must already be in the DOM. Treat message strictly as text.
    /**
     * [EN] Updates the target live region with the supplied message.
     * [FR] Met à jour la région dynamique cible avec le message fourni.
     */
    function Announce(Region, Message) {
        if (!LiveRegion(Region) || typeof Message !== "string") return false;
        if (
            Region.closest('[hidden],[inert],[aria-hidden="true"]') ||
            Region.getAttribute("aria-live") === "off"
        )
            return false;
        Region.textContent = Message;
        return true;
    }
    function Focusable(ElementValue) {
        if (!Available(ElementValue)) return false;
        return ElementValue.hasAttribute("tabindex") || ElementValue.tabIndex >= 0;
    }
    function Connect(Button, Resolve, Handler) {
        if (Initialized.has(Button)) return Initialized.get(Button);
        const PreviousHidden = Button.getAttribute("hidden"),
            PriorControls = Button.getAttribute("aria-controls");
        let Valid = null;
        const IsCurrent = () => Initialized.get(Button) === Dispose;
        function Refresh() {
            if (!IsCurrent()) return null;
            const Result = Resolve(),
                Next = !!Result;
            if (Valid !== Next) {
                Valid = Next;
                Button.hidden = !Next;
            }
            const Id = Result?.target.id ?? PriorControls;
            if (Button.getAttribute("aria-controls") !== Id) Restore(Button, "aria-controls", Id);
            return Result;
        }
        const Invoke = (Event) => {
            if (!IsCurrent() || Event.defaultPrevented || !Available(Button)) return;
            const Result = Refresh();
            if (Result) Handler(Result, IsCurrent);
        };
        const Dispose = () => {
            if (!IsCurrent()) return;
            Unregister(State);
            Button.removeEventListener("click", Invoke);
            Restore(Button, "hidden", PreviousHidden);
            Restore(Button, "aria-controls", PriorControls);
            Initialized.delete(Button);
        };
        const State = {
            button: Button,
            wasConnected: Button.isConnected,
            refresh: Refresh,
            dispose: Dispose,
        };
        Initialized.set(Button, Dispose);
        Button.addEventListener("click", Invoke);
        Register(State);
        Refresh();
        return Dispose;
    }
    /**
     * [EN] Connects status announcements and dismissible content.
     * [FR] Relie les annonces de statut et les contenus refermables.
     */
    function InitDismiss(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected dismiss button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        const Resolve = () => {
            const Target = document.getElementById(Button.dataset.esDismiss ?? "");
            const Destination = document.getElementById(Button.dataset.esFocusReturn ?? "");
            // Keep an alert available if a reliable focus destination was not supplied.
            return Target?.hasAttribute("data-es-dismissible") &&
                Target.contains(Button) &&
                Destination &&
                !Target.contains(Destination)
                ? {
                      target: Target,
                      destination: Destination,
                  }
                : null;
        };
        return Connect(Button, Resolve, ({ target: Target, destination: Destination }, IsCurrent) => {
            if (!Focusable(Destination)) return;
            Destination.focus({
                preventScroll: true,
            });
            // Focus handlers may dispose, replace or retarget this enhancement synchronously.
            if (!IsCurrent() || document.activeElement !== Destination) return;
            const Now = Resolve();
            if (Now?.target === Target && Now.destination === Destination && Focusable(Destination))
                Target.hidden = true;
        });
    }
    /**
     * [EN] Connects status announcements and dismissible content.
     * [FR] Relie les annonces de statut et les contenus refermables.
     */
    function InitShow(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected show button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        return Connect(
            Button,
            () => {
                const Target = document.getElementById(Button.dataset.esShow ?? "");
                return Target?.hasAttribute("data-es-dismissible") && !Target.contains(Button)
                    ? {
                          target: Target,
                      }
                    : null;
            },
            ({ target: Target }) => {
                Target.hidden = false;
            },
        );
    }
    /**
     * [EN] Connects status announcements and dismissible content.
     * [FR] Relie les annonces de statut et les contenus refermables.
     */
    function InitAnnounce(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected announcement button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        return Connect(
            Button,
            () => {
                const Target = document.getElementById(Button.dataset.esAnnounce ?? "");
                const Msg = Button.getAttribute("data-es-message");
                return LiveRegion(Target) && Msg !== null
                    ? {
                          target: Target,
                          msg: Msg,
                      }
                    : null;
            },
            ({ target: Target, msg: Msg }) => Announce(Target, Msg),
        );
    }
    Ns.status = Object.freeze({
        announce: Announce,
        initDismiss: InitDismiss,
        initShow: InitShow,
        initAnnounce: InitAnnounce,
    });
    const Boot = () => {
        document.querySelectorAll("button[data-es-dismiss]").forEach(InitDismiss);
        document.querySelectorAll("button[data-es-show]").forEach(InitShow);
        document.querySelectorAll("button[data-es-announce]").forEach(InitAnnounce);
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.drawer) return;
    const Initialized = new WeakMap(),
        States = new WeakMap(),
        Active = new Set();
    const Locked = new Set();
    let RemovalObserver = null;
    const Available = (Button) =>
        Button.isConnected &&
        !Button.closest("[hidden],[inert]") &&
        !Button.matches(":disabled,[aria-disabled=true]");
    function Unlock(Dialog) {
        Active.delete(Dialog);
        Locked.delete(Dialog);
        if (!Locked.size) document.documentElement.removeAttribute("data-es-drawer-lock");
        if (!Active.size) {
            RemovalObserver?.disconnect();
            RemovalObserver = null;
        }
    }
    function Lock(Dialog) {
        Active.add(Dialog);
        if (Dialog.dataset.esDrawerScroll !== "allow" && Dialog.dataset.esDrawerMode !== "nonmodal") {
            Locked.add(Dialog);
            document.documentElement.setAttribute("data-es-drawer-lock", "");
        }
        // A framework host may unmount a dialog without invoking close().
        if (!RemovalObserver) {
            RemovalObserver = new MutationObserver(() => {
                for (const Panel of [...Active])
                    if (!Panel.isConnected) {
                        if (Panel.open) Panel.close();
                        States.get(Panel)?.closed();
                    }
            });
            RemovalObserver.observe(document.documentElement, {
                childList: true,
                subtree: true,
            });
        }
    }
    function State(Dialog) {
        if (States.has(Dialog)) return States.get(Dialog);
        let Opener = null,
            StartedOutside = false;
        const Controls = new Set();
        function Outside(E) {
            const R = Dialog.getBoundingClientRect();
            return (
                E.target === Dialog &&
                (E.clientX < R.left || E.clientX > R.right || E.clientY < R.top || E.clientY > R.bottom)
            );
        }
        function Pointer(E) {
            StartedOutside = Outside(E);
        }
        function Click(E) {
            if (
                Dialog.dataset.esDrawerDismiss === "outside" &&
                !Dialog.hasAttribute("data-es-drawer-static") &&
                StartedOutside &&
                Outside(E)
            )
                Dialog.close();
            StartedOutside = false;
        }
        function OnCancel(E) {
            if (Dialog.hasAttribute("data-es-drawer-static")) E.preventDefault();
        }
        function Closed() {
            // Ignore a queued close event if this dialog was already reopened.
            if (Dialog.open && Dialog.isConnected) return;
            if (States.get(Dialog) !== Value) return;
            Unlock(Dialog);
            Controls.forEach((B) => B.setAttribute("aria-expanded", "false"));
            const Focused = document.activeElement,
                Destination = Opener;
            Opener = null;
            StartedOutside = false;
            // A focus callback can synchronously reopen the same drawer.
            if (
                Destination &&
                Controls.has(Destination) &&
                Available(Destination) &&
                (!Focused ||
                    Focused === document.body ||
                    Focused === document.documentElement ||
                    Dialog.contains(Focused))
            )
                Destination.focus({
                    preventScroll: true,
                });
        }
        Dialog.addEventListener("pointerdown", Pointer);
        Dialog.addEventListener("click", Click);
        Dialog.addEventListener("close", Closed);
        Dialog.addEventListener("cancel", OnCancel);
        const Value = {
            controls: Controls,
            closed: Closed,
            open(Button) {
                if (Dialog.open || !Controls.has(Button) || !Available(Button) || !Dialog.isConnected) return;
                Opener = Button;
                StartedOutside = false;
                if (Dialog.dataset.esDrawerMode === "nonmodal") Dialog.show();
                else Dialog.showModal();
                // Native autofocus can close, dispose, or replace this state synchronously.
                if (States.get(Dialog) !== Value || !Dialog.open || !Dialog.isConnected || !Controls.size)
                    return;
                Lock(Dialog);
                Controls.forEach((B) => B.setAttribute("aria-expanded", "true"));
            },
            remove() {
                if (Controls.size || States.get(Dialog) !== Value) return;
                // Remove ownership and unlock before close(), which may reinitialize during focus restoration.
                States.delete(Dialog);
                Unlock(Dialog);
                Dialog.removeEventListener("pointerdown", Pointer);
                Dialog.removeEventListener("click", Click);
                Dialog.removeEventListener("close", Closed);
                Dialog.removeEventListener("cancel", OnCancel);
                if (Dialog.open) Dialog.close();
            },
        };
        States.set(Dialog, Value);
        return Value;
    }
    /**
     * [EN] Connects drawer controls and focus management.
     * [FR] Relie les contrôles de panneaux coulissants et la gestion du focus.
     */
    function Init(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected drawer opener button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        const Dialog = document.getElementById(Button.dataset.esDrawerOpen ?? "");
        if (
            typeof HTMLDialogElement === "undefined" ||
            !(Dialog instanceof HTMLDialogElement) ||
            !Dialog.classList.contains("es-drawer") ||
            typeof Dialog.showModal !== "function"
        )
            return () => {};
        const Original = ["hidden", "aria-haspopup", "aria-controls", "aria-expanded"].map((Name) => [
            Name,
            Button.getAttribute(Name),
        ]);
        const S = State(Dialog);
        S.controls.add(Button);
        let ActiveValue = true;
        const Open = () => {
            if (ActiveValue && Available(Button)) S.open(Button);
        };
        Button.hidden = false;
        Button.setAttribute("aria-haspopup", "dialog");
        Button.setAttribute("aria-controls", Dialog.id);
        Button.setAttribute("aria-expanded", String(Dialog.open));
        Button.addEventListener("click", Open);
        const Dispose = () => {
            if (!ActiveValue) return;
            ActiveValue = false;
            Button.removeEventListener("click", Open);
            for (const [Name, Value] of Original)
                Value === null ? Button.removeAttribute(Name) : Button.setAttribute(Name, Value);
            Initialized.delete(Button);
            S.controls.delete(Button);
            S.remove();
        };
        Initialized.set(Button, Dispose);
        return Dispose;
    }
    Ns.drawer = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("button[data-es-drawer-open]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.range) return;
    const Initialized = new WeakMap(),
        Documents = new WeakMap();
    // One association observer per document, not one full-tree observer per
    // range. Ignore ordinary output text mutations to avoid feedback loops.
    function WatchAssociations(Doc, Sync) {
        if (typeof MutationObserver !== "function" || !Doc.documentElement) return () => {};
        let State = Documents.get(Doc);
        if (!State) {
            const Listeners = new Set();
            const Relevant = (Node) =>
                Node instanceof Element &&
                (Node.matches("output,input[type=range]") ||
                    !!Node.querySelector("output,input[type=range]"));
            const Observer = new MutationObserver((Records) => {
                if (
                    Records.some((R) =>
                        R.type === "attributes"
                            ? R.target instanceof HTMLOutputElement
                            : [...R.addedNodes, ...R.removedNodes].some(Relevant),
                    )
                )
                    for (const Listener of Listeners) Listener();
            });
            Observer.observe(Doc.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["id", "for"],
            });
            State = {
                listeners: Listeners,
                observer: Observer,
            };
            Documents.set(Doc, State);
        }
        State.listeners.add(Sync);
        return () => {
            State.listeners.delete(Sync);
            if (!State.listeners.size) {
                State.observer.disconnect();
                Documents.delete(Doc);
            }
        };
    }
    /**
     * [EN] Synchronizes a native range control and its output.
     * [FR] Synchronise une plage native et sa sortie.
     */
    function Init(Input) {
        if (!(Input instanceof HTMLInputElement) || Input.type !== "range")
            throw new TypeError("Expected range input.");
        if (Initialized.has(Input)) return Initialized.get(Input);
        const Doc = Input.ownerDocument;
        let Active = true,
            Bound = null;
        function Sync(Force = true) {
            if (!Active) return;
            if (!Input.isConnected || Input.ownerDocument !== Doc || Input.type !== "range" || !Input.id) {
                Bound = null;
                return;
            }
            const Output = Doc.getElementById(Input.getAttribute("data-es-range-output") ?? "");
            // Resolve native HTML ownership every time: neither a detached output nor
            // one re-associated to another input may be overwritten by this instance.
            if (!(Output instanceof HTMLOutputElement) || !Output.htmlFor.contains(Input.id)) {
                Bound = null;
                return;
            }
            const Changed = Output !== Bound;
            Bound = Output;
            if (Force === false && !Changed) return;
            const Value = Input.value + (Input.getAttribute("data-es-range-suffix") ?? "");
            if (Output.value !== Value) Output.value = Value;
        }
        const Reset = (E) => {
            if (E.target === Input.form)
                queueMicrotask(() => {
                    if (!E.defaultPrevented && E.target === Input.form) Sync();
                });
        };
        const Attributes = typeof MutationObserver === "function" ? new MutationObserver(Sync) : null;
        Attributes?.observe(Input, {
            attributes: true,
            attributeFilter: [
                "min",
                "max",
                "step",
                "value",
                "type",
                "id",
                "data-es-range-output",
                "data-es-range-suffix",
            ],
        });
        const Unwatch = WatchAssociations(Doc, () => Sync(false));
        Input.addEventListener("input", Sync);
        Input.addEventListener("change", Sync);
        Doc.addEventListener("reset", Reset, true);
        Sync();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Attributes?.disconnect();
            Unwatch();
            Input.removeEventListener("input", Sync);
            Input.removeEventListener("change", Sync);
            Doc.removeEventListener("reset", Reset, true);
            Initialized.delete(Input);
        };
        Dispose.refresh = Sync;
        Initialized.set(Input, Dispose);
        return Dispose;
    }
    Ns.range = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("input[type=range][data-es-range-output]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.syntax) return;
    const LIMIT = 250000,
        TOKENS = 50000;
    const Types = new Set([
        "plain",
        "comment",
        "tag",
        "attribute",
        "string",
        "keyword",
        "number",
        "operator",
        "punctuation",
        "property",
        "selector",
        "variable",
        "function",
        "directive",
        "constant",
        "entity",
    ]);
    const Aliases = new Map([
        ["htm", "html"],
        ["xml", "html"],
        ["svg", "html"],
        ["js", "javascript"],
        ["mjs", "javascript"],
        ["sass", "scss"],
        ["py", "python"],
        ["cs", "csharp"],
        ["c#", "csharp"],
        ["c++", "cpp"],
    ]);
    const Custom = new Map();
    const Wordsets = {
        javascript: new Set(
            "as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch throw try typeof var void while with yield".split(
                " ",
            ),
        ),
        php: new Set(
            "abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield".split(
                " ",
            ),
        ),
        json: new Set(),
    };
    const Constants = new Set([
        "true",
        "false",
        "null",
        "undefined",
        "NaN",
        "Infinity",
        "TRUE",
        "FALSE",
        "NULL",
    ]);
    function Plain(S) {
        return S
            ? [
                  {
                      type: "plain",
                      value: S,
                  },
              ]
            : [];
    }
    function Collector() {
        const Tokens = [];
        return {
            tokens: Tokens,
            add(Type, Value) {
                if (!Value) return;
                const Last = Tokens[Tokens.length - 1];
                if (Last?.type === Type) Last.value += Value;
                else
                    Tokens.push({
                        type: Type,
                        value: Value,
                    });
                if (Tokens.length > TOKENS) throw new RangeError("Token limit");
            },
            append(Items) {
                for (const X of Items) this.add(X.type, X.value);
            },
        };
    }
    function Sticky(Re, Source, I) {
        Re.lastIndex = I;
        return Re.exec(Source)?.[0] ?? "";
    }
    const Space = /\s+/y,
        Identifier = /[$_\p{ID_Start}][$\u200c\u200d_\p{ID_Continue}]*/uy;
    const NumberValue =
        /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?)/y;
    const CssWord = /(?:--)?[-_a-zA-Z][-\w]*/y;
    const TagWord = /[a-zA-Z_][\w:.-]*/y,
        AttrWord = /[^\s"'<>/=]+/y;
    function EndAt(Source, I, Needle) {
        const End = Source.indexOf(Needle, I);
        return End < 0 ? Source.length : End + Needle.length;
    }
    function LineEnd(Source, I, StopPhp = false) {
        let J = I;
        while (
            J < Source.length &&
            Source[J] !== "\n" &&
            Source[J] !== "\r" &&
            !(StopPhp && Source.startsWith("?>", J))
        )
            J++;
        return J;
    }
    function Quoted(Source, I, Q) {
        let J = I + 1;
        while (J < Source.length) {
            if (Source[J] === "\\") {
                J = Math.min(J + 2, Source.length);
                continue;
            }
            if (Source[J++] === Q) break;
        }
        return J;
    }
    // A bounded lexical scanner, not a compiler or formatter: preserves every byte of text.
    function LexCode(Source, Lang, StopPhp = false, Start = 0) {
        const C = Collector();
        let I = Start,
            Depth = 0,
            Previous = "";
        const Css = Lang === "css" || Lang === "scss",
            Scss = Lang === "scss",
            Php = Lang === "php",
            Js = Lang === "javascript",
            Json = Lang === "json";
        function Take(Type, End) {
            const V = Source.slice(I, End);
            C.add(Type, V);
            if (Type !== "plain" && Type !== "comment") Previous = V;
            I = End;
        }
        while (I < Source.length) {
            if (StopPhp && Source.startsWith("?>", I)) break;
            const Ch = Source[I],
                Next = Source[I + 1];
            let M = Sticky(Space, Source, I);
            if (M) {
                Take("plain", I + M.length);
                continue;
            }
            if (Source.startsWith("/*", I) && !Json) {
                Take("comment", EndAt(Source, I + 2, "*/"));
                continue;
            }
            if ((Js || Php || Scss) && Source.startsWith("//", I)) {
                Take("comment", LineEnd(Source, I, StopPhp));
                continue;
            }
            if (Php && Ch === "#" && Next !== "[") {
                Take("comment", LineEnd(Source, I, StopPhp));
                continue;
            }
            if (Ch === '"' || Ch === "'" || (Js && Ch.charCodeAt(0) === 96)) {
                Take("string", Quoted(Source, I, Ch));
                continue;
            }
            if (Php && Source.startsWith("<<<", I)) {
                const Header = Source.slice(I, LineEnd(Source, I)).match(
                    /^<<<[ \t]*['"]?([A-Za-z_]\w*)['"]?[ \t]*$/,
                );
                if (Header) {
                    let J = LineEnd(Source, I);
                    while (J < Source.length) {
                        while (Source[J] === "\r" || Source[J] === "\n") J++;
                        const End = LineEnd(Source, J);
                        if (Source.slice(J, End).trim().replace(/;$/, "") === Header[1]) {
                            J = End;
                            break;
                        }
                        J = End;
                    }
                    Take("string", J);
                    continue;
                }
            }
            if (Php && Source.startsWith("<?", I)) {
                M = Sticky(/<\?(?:php|=)?/iy, Source, I);
                Take("directive", I + M.length);
                continue;
            }
            if (Php && Source.startsWith("?>", I)) {
                Take("directive", I + 2);
                continue;
            }
            if ((Php || Scss) && Ch === "$") {
                M = Sticky(Identifier, Source, I);
                if (M && M.length > 1) {
                    Take("variable", I + M.length);
                    continue;
                }
            }
            if (Css && Ch === "@") {
                M = Sticky(CssWord, Source, I + 1);
                if (M) {
                    Take("directive", I + 1 + M.length);
                    continue;
                }
            }
            if (Css && Ch === "#") {
                M = Sticky(/#[a-fA-F0-9]{3,8}(?![\w-])/y, Source, I);
                if (M && Depth) {
                    Take("constant", I + M.length);
                    continue;
                }
                M = Sticky(CssWord, Source, I + 1);
                if (M) {
                    Take("selector", I + 1 + M.length);
                    continue;
                }
            }
            if (Css && Ch === "." && Next && !/\d/.test(Next)) {
                M = Sticky(CssWord, Source, I + 1);
                if (M) {
                    Take("selector", I + 1 + M.length);
                    continue;
                }
            }
            M = Sticky(NumberValue, Source, I);
            if (M) {
                Take("number", I + M.length);
                continue;
            }
            if (
                Js &&
                Ch === "/" &&
                (!Previous ||
                    ["=", "(", ":", ",", "[", "return", "=>", "!", "?", "{", ";"].includes(Previous))
            ) {
                let J = I + 1,
                    Cl = false,
                    Done = false;
                for (; J < Source.length && Source[J] !== "\n" && Source[J] !== "\r"; J++) {
                    if (Source[J] === "\\") {
                        J++;
                        continue;
                    }
                    if (Source[J] === "[") Cl = true;
                    else if (Source[J] === "]") Cl = false;
                    else if (Source[J] === "/" && !Cl) {
                        J++;
                        while (/[a-z]/i.test(Source[J] ?? "")) J++;
                        Done = true;
                        break;
                    }
                }
                if (Done) {
                    Take("string", J);
                    continue;
                }
            }
            M = Sticky(Css ? CssWord : Identifier, Source, I);
            if (M) {
                let After = I + M.length;
                while (After < Source.length && /\s/.test(Source[After])) After++;
                const Word = Php ? M.toLowerCase() : M;
                const Type = Constants.has(M)
                    ? "constant"
                    : Wordsets[Lang]?.has(Word)
                      ? "keyword"
                      : Css && Depth && Source[After] === ":"
                        ? "property"
                        : Css && Depth === 0 && Source[After] !== "("
                          ? "selector"
                          : Source[After] === "("
                            ? "function"
                            : Css && M.startsWith("--")
                              ? "variable"
                              : "plain";
                Take(Type, I + M.length);
                continue;
            }
            if (Ch === "{") Depth++;
            else if (Ch === "}") Depth = Math.max(0, Depth - 1);
            const Op = Sticky(
                /(?:===|!==|=>|->|::|\?\?|\?\.|\+\+|--|&&|\|\||==|!=|<=|>=|[=+\-*\/%!?&|^~<>])/y,
                Source,
                I,
            );
            if (Op) {
                Take("operator", I + Op.length);
                continue;
            }
            Take("[]{}(),;:.".includes(Ch) ? "punctuation" : "plain", I + 1);
        }
        return {
            tokens: C.tokens,
            end: I,
        };
    }
    function LexMarkup(Source) {
        const C = Collector();
        let I = 0;
        while (I < Source.length) {
            if (Source.startsWith("<!--", I)) {
                const JValue = EndAt(Source, I + 4, "-->");
                C.add("comment", Source.slice(I, JValue));
                I = JValue;
                continue;
            }
            if (Source.startsWith("<?", I)) {
                const Opening = Sticky(/<\?(?:php|=)?/iy, Source, I);
                C.add("directive", Opening);
                const R = LexCode(Source, "php", true, I + Opening.length);
                C.append(R.tokens);
                I = R.end;
                if (Source.startsWith("?>", I)) {
                    C.add("directive", "?>");
                    I += 2;
                }
                continue;
            }
            if (/^<!doctype\b/i.test(Source.slice(I, I + 10))) {
                const JValue = EndAt(Source, I + 2, ">");
                C.add("directive", Source.slice(I, JValue));
                I = JValue;
                continue;
            }
            if (
                Source[I] === "<" &&
                (/[A-Za-z]/.test(Source[I + 1] ?? "") ||
                    (Source[I + 1] === "/" && /[A-Za-z]/.test(Source[I + 2] ?? "")))
            ) {
                const Close = Source[I + 1] === "/",
                    Prefix = Close ? "</" : "<";
                C.add("punctuation", Prefix);
                I += Prefix.length;
                const Name = Sticky(TagWord, Source, I);
                C.add("tag", Name);
                I += Name.length;
                let Self = false;
                while (I < Source.length) {
                    let M = Sticky(Space, Source, I);
                    if (M) {
                        C.add("plain", M);
                        I += M.length;
                        continue;
                    }
                    if (Source.startsWith("/>", I)) {
                        C.add("punctuation", "/>");
                        I += 2;
                        Self = true;
                        break;
                    }
                    if (Source[I] === ">") {
                        C.add("punctuation", ">");
                        I++;
                        break;
                    }
                    if (Source[I] === '"' || Source[I] === "'") {
                        const JValue = Quoted(Source, I, Source[I]);
                        C.add("string", Source.slice(I, JValue));
                        I = JValue;
                        continue;
                    }
                    if (Source[I] === "=") {
                        C.add("operator", "=");
                        I++;
                        continue;
                    }
                    M = Sticky(AttrWord, Source, I);
                    if (M) {
                        C.add("attribute", M);
                        I += M.length;
                        continue;
                    }
                    C.add("plain", Source[I++]);
                }
                const Lower = Name.toLowerCase();
                if (!Close && !Self && (Lower === "script" || Lower === "style")) {
                    const Match = new RegExp("</" + Lower + "\\s*>", "ig");
                    Match.lastIndex = I;
                    const Found = Match.exec(Source),
                        JValue = Found?.index ?? Source.length;
                    C.append(
                        LexCode(Source.slice(I, JValue), Lower === "script" ? "javascript" : "css").tokens,
                    );
                    I = JValue;
                }
                continue;
            }
            if (Source[I] === "&") {
                const Entity = Sticky(/&(?:#[xX][0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]+);/y, Source, I);
                if (Entity) {
                    C.add("entity", Entity);
                    I += Entity.length;
                    continue;
                }
            }
            let J = I + 1;
            while (J < Source.length && Source[J] !== "<" && Source[J] !== "&") J++;
            C.add("plain", Source.slice(I, J));
            I = J;
        }
        return C.tokens;
    }
    function Normalize(Value) {
        const S = String(Value ?? "")
            .trim()
            .toLowerCase();
        return Aliases.get(S) ?? S;
    }
    /**
     * [EN] Returns the lexical tokens of the supplied source.
     * [FR] Retourne les jetons lexicaux du code source fourni.
     */
    function Tokenize(Input, Language) {
        const Source = String(Input ?? ""),
            Lang = Normalize(Language);
        if (Source.length > LIMIT) return Plain(Source);
        try {
            let Result;
            if (Custom.has(Lang)) Result = Custom.get(Lang)(Source);
            else if (Lang === "html" || (Lang === "php" && /<\?(?:php|=)?/i.test(Source)))
                Result = LexMarkup(Source);
            else if (["css", "scss", "javascript", "php", "json"].includes(Lang))
                Result = LexCode(Source, Lang).tokens;
            else return Plain(Source);
            if (
                !Array.isArray(Result) ||
                Result.length > TOKENS ||
                Result.some((T) => !T || !Types.has(T.type) || typeof T.value !== "string") ||
                Result.map((T) => T.value).join("") !== Source
            )
                return Plain(Source);
            return Result;
        } catch {
            return Plain(Source);
        }
    }
    /**
     * [EN] Registers an additional syntax definition.
     * [FR] Enregistre une définition syntaxique supplémentaire.
     */
    function Register(Name, Lexer) {
        const Lang = Normalize(Name);
        if (
            !/^[a-z][a-z0-9-]*$/.test(Lang) ||
            ["html", "css", "scss", "javascript", "php", "json"].includes(Lang) ||
            typeof Lexer !== "function" ||
            Custom.has(Lang)
        )
            return false;
        Custom.set(Lang, Lexer);
        return true;
    }
    /**
     * [EN] Produces highlighted source using the configured language.
     * [FR] Produit le code coloré selon le langage configuré.
     */
    function Highlight(ElementValue, Language) {
        if (!(ElementValue instanceof Element) || !["CODE", "PRE"].includes(ElementValue.tagName))
            return false;
        const Source = ElementValue.textContent ?? "",
            Tokens = Tokenize(Source, Language ?? ElementValue.getAttribute("data-es-language")),
            Doc = ElementValue.ownerDocument,
            Frag = Doc.createDocumentFragment();
        for (const T of Tokens) {
            if (T.type === "plain") Frag.append(Doc.createTextNode(T.value));
            else {
                const Span = Doc.createElement("span");
                Span.className = "es-syntax-" + T.type;
                Span.textContent = T.value;
                Frag.append(Span);
            }
        }
        ElementValue.replaceChildren(Frag);
        ElementValue.classList.add("es-code");
        return true;
    }
    Ns.syntax = Object.freeze({
        tokenize: Tokenize,
        highlight: Highlight,
        register: Register,
    });
    const Boot = () => document.querySelectorAll("code[data-es-language]").forEach((E) => Highlight(E));
    if (typeof document !== "undefined") {
        if (document.readyState === "loading")
            document.addEventListener("DOMContentLoaded", Boot, {
                once: true,
            });
        else Boot();
    }
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.table) return;
    const Initialized = new WeakMap(),
        Types = new Set(["text", "number", "date"]);
    function Value(Cell, Type) {
        const Raw = (Cell.getAttribute("data-es-sort-value") ?? Cell.textContent).trim();
        if (!Raw) return null;
        if (Type === "text") return Raw;
        if (Type === "number")
            return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(Raw) && Number.isFinite(Number(Raw))
                ? Number(Raw)
                : null;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(Raw)) return null;
        const DateValue = Date.parse(Raw + "T00:00:00Z");
        return Number.isFinite(DateValue) && new Date(DateValue).toISOString().slice(0, 10) === Raw
            ? DateValue
            : null;
    }
    /**
     * [EN] Connects sorting and configurable table interactions.
     * [FR] Relie le tri et les interactions configurables des tableaux.
     */
    function Init(Table) {
        if (!(Table instanceof HTMLTableElement)) throw new TypeError("Expected table element.");
        if (Initialized.has(Table)) return Initialized.get(Table);
        if (Table.tHead?.rows.length !== 1 || !Table.tBodies.length) return () => {};
        const Headers = [...Table.tHead.rows[0].cells];
        const SimpleRow = (Row) =>
            Row.cells.length === Headers.length &&
            [...Row.cells].every((C) => C.colSpan === 1 && C.rowSpan === 1);
        const Eligible = () =>
            Table.tHead?.rows.length === 1 &&
            SimpleRow(Table.tHead.rows[0]) &&
            Table.tBodies.length > 0 &&
            [...Table.tBodies].every((Body) => [...Body.rows].every(SimpleRow));
        if (!SimpleRow(Table.tHead.rows[0]) || !Eligible()) return () => {};
        let Collator;
        try {
            Collator = new Intl.Collator(document.documentElement.lang || undefined, {
                sensitivity: "base",
                numeric: true,
            });
        } catch {
            Collator = new Intl.Collator(undefined, {
                sensitivity: "base",
                numeric: true,
            });
        }
        let Active = null,
            Direction = 1;
        const Controls = [],
            OriginalReady = Table.getAttribute("data-es-table-ready");
        const Current = () => Initialized.get(Table) === Dispose;
        function Sort(Control, Event) {
            // Resolve the current header rather than a stale numeric index.
            const ColumnIndex = Control.header.cellIndex,
                Type = Control.header.dataset.esSortType;
            if (
                Event.defaultPrevented ||
                !Current() ||
                !Table.isConnected ||
                !Eligible() ||
                ColumnIndex < 0 ||
                !Types.has(Type) ||
                Control.header.parentElement !== Table.tHead.rows[0] ||
                Control.button.parentElement !== Control.header ||
                Control.button.matches(":disabled") ||
                Control.button.closest('[hidden],[inert],[aria-disabled="true"]') ||
                (Table.hasAttribute("data-es-table-columns-active") &&
                    Control.header.hasAttribute("data-es-table-column-hidden"))
            )
                return;
            Direction = Active === Control ? -Direction : 1;
            Active = Control;
            const Doc = Table.ownerDocument,
                Focused = Table.contains(Doc.activeElement) ? Doc.activeElement : null;
            const Selection =
                Focused && typeof Focused.selectionStart === "number"
                    ? [Focused.selectionStart, Focused.selectionEnd, Focused.selectionDirection]
                    : null;
            for (const Body of Table.tBodies) {
                const Entries = [...Body.rows].map((Row, Index) => ({
                    row: Row,
                    index: Index,
                    key: Value(Row.cells[ColumnIndex], Type),
                }));
                Entries.sort((A, B) => {
                    if (A.key === null || B.key === null)
                        return A.key === B.key ? A.index - B.index : A.key === null ? 1 : -1;
                    const Cmp =
                        Type === "text"
                            ? Collator.compare(A.key, B.key)
                            : A.key > B.key
                              ? 1
                              : A.key < B.key
                                ? -1
                                : 0;
                    return Cmp ? Cmp * Direction : A.index - B.index;
                });
                // Move only rows that actually change position. Native moveBefore preserves
                // focus and element state; older engines keep the original nodes as well.
                for (let I = 0; I < Entries.length; I++) {
                    const Row = Entries[I].row,
                        At = Body.rows[I] ?? null;
                    if (!Current()) return;
                    if (Row === At) continue;
                    if (Body.isConnected && typeof Body.moveBefore === "function") Body.moveBefore(Row, At);
                    else Body.insertBefore(Row, At);
                }
            }
            // On older engines, moving a focused row can reset focus to the document.
            // Never override a different control selected intentionally by application code.
            if (!Current()) return;
            if (
                Focused?.isConnected &&
                Table.contains(Focused) &&
                (Doc.activeElement === Doc.body || Doc.activeElement === Doc.documentElement) &&
                !Focused.matches(":disabled") &&
                !Focused.closest("[hidden],[inert]")
            ) {
                Focused.focus({
                    preventScroll: true,
                });
                if (Selection && Doc.activeElement === Focused) Focused.setSelectionRange(...Selection);
            }
            if (!Current()) return;
            for (const C of Controls) {
                if (C.header.parentElement === Table.tHead?.rows[0] && C.button.parentElement === C.header) {
                    C.header.removeAttribute("aria-sort");
                    C.button.removeAttribute("data-es-sort-direction");
                }
            }
            Control.header.setAttribute("aria-sort", Direction === 1 ? "ascending" : "descending");
            Control.button.dataset.esSortDirection = Direction === 1 ? "ascending" : "descending";
        }
        Headers.forEach((Header, Index) => {
            const Type = Header.dataset.esSortType;
            if (
                Header.tagName !== "TH" ||
                !Types.has(Type) ||
                !Header.textContent.trim() ||
                Header.querySelector("a,button,input,select,textarea,[tabindex],[contenteditable]")
            )
                return;
            const Original = [...Header.childNodes],
                Prior = Header.getAttribute("aria-sort");
            const Button = document.createElement("button");
            Button.type = "button";
            Button.className = "es-table__sort";
            const Indicator = document.createElement("span");
            Indicator.className = "es-table__sort-indicator";
            Indicator.setAttribute("aria-hidden", "true");
            Button.append(...Original, Indicator);
            Header.replaceChildren(Button);
            Header.removeAttribute("aria-sort");
            const Control = {
                header: Header,
                button: Button,
                indicator: Indicator,
                prior: Prior,
            };
            const Handler = (Event) => Sort(Control, Event);
            Control.handler = Handler;
            Button.addEventListener("click", Handler);
            Controls.push(Control);
        });
        if (!Controls.length) return () => {};
        Table.setAttribute("data-es-table-ready", "");
        let WasConnected = Table.isConnected;
        const Lifecycle = new MutationObserver(() => {
            if (!Table.isConnected && WasConnected) Dispose();
            else if (Table.isConnected) WasConnected = true;
        });
        const Dispose = () => {
            if (!Current()) return;
            Initialized.delete(Table);
            Lifecycle.disconnect();
            for (const C of Controls) {
                C.button.removeEventListener("click", C.handler);
                // Keep author edits and adjacent nodes, and never reconstruct replaced content.
                if (C.button.parentElement === C.header) {
                    C.button.replaceWith(...[...C.button.childNodes].filter((N) => N !== C.indicator));
                    if (C.prior === null) C.header.removeAttribute("aria-sort");
                    else C.header.setAttribute("aria-sort", C.prior);
                }
            }
            OriginalReady === null
                ? Table.removeAttribute("data-es-table-ready")
                : Table.setAttribute("data-es-table-ready", OriginalReady);
        };
        Initialized.set(Table, Dispose);
        Lifecycle.observe(document.documentElement, {
            childList: true,
            subtree: true,
        });
        return Dispose;
    }
    // Optional native column visibility; independent of sorting, no data is removed.
    const ColumnInstances = new WeakMap(),
        ColumnTables = new WeakMap(),
        ColumnCells = new WeakMap();
    const HiddenAttribute = "data-es-table-column-hidden",
        ActiveAttribute = "data-es-table-columns-active";
    /**
     * [EN] Connects sorting and configurable table interactions.
     * [FR] Relie le tri et les interactions configurables des tableaux.
     */
    function InitColumns(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected column visibility container.");
        if (ColumnInstances.has(Root)) return ColumnInstances.get(Root);
        const Table = document.getElementById(Root.dataset.esTableColumns ?? "");
        const Panel = Root.querySelector(":scope > [data-es-table-column-controls]");
        if (
            !(Table instanceof HTMLTableElement) ||
            !Root.contains(Table) ||
            !(Panel instanceof HTMLFieldSetElement) ||
            ColumnTables.has(Table)
        )
            return () => {};
        const Toggles = [...Panel.querySelectorAll("input[type=checkbox][data-es-table-column-toggle]")];
        const Headers = [...(Table.tHead?.rows[0]?.cells ?? [])];
        const Mapping = new Map();
        for (const Input of Toggles) {
            const Key = Input.dataset.esTableColumnToggle,
                Index = Headers.findIndex((H) => H.dataset.esTableColumn === Key);
            if (
                !Key ||
                Index < 0 ||
                Mapping.has(Index) ||
                Headers.filter((H) => H.dataset.esTableColumn === Key).length !== 1
            )
                return () => {};
            Mapping.set(Index, Input);
        }
        // A visible, non-toggleable identity column must always remain available.
        const Fixed = Headers.filter((Header, Index) => !Mapping.has(Index) && !Header.hidden);
        if (!Mapping.size || !Fixed.length) return () => {};
        const Valid = () =>
            Table.tHead?.rows.length === 1 &&
            Headers.every((H, I) => H === Table.tHead.rows[0].cells[I]) &&
            Table.tBodies.length > 0 &&
            Root.contains(Table) &&
            Root.contains(Panel) &&
            Toggles.every(
                (Input) => Panel.contains(Input) && Input.closest("[data-es-table-columns]") === Root,
            ) &&
            !Table.querySelector(":scope > colgroup") &&
            Fixed.some((H) => !H.hidden) &&
            [...Table.rows].every(
                (Row) =>
                    Row.cells.length === Headers.length &&
                    [...Row.cells].every((C) => C.colSpan === 1 && C.rowSpan === 1),
            );
        const Owner = {},
            Owned = new Set(),
            PreviousPanel = Panel.getAttribute("hidden"),
            PreviousReady = Root.getAttribute("data-es-table-columns-ready"),
            PreviousTable = Table.getAttribute(ActiveAttribute);
        const PriorControls = new Map(Toggles.map((Input) => [Input, Input.getAttribute("aria-controls")]));
        const Restore = (El, Attr, ValueValue) =>
            ValueValue === null ? El.removeAttribute(Attr) : El.setAttribute(Attr, ValueValue);
        let Active = true,
            WasConnected = Root.isConnected;
        function Release(Cell) {
            const Record = ColumnCells.get(Cell);
            if (Record?.owner === Owner) {
                Restore(Cell, HiddenAttribute, Record.original);
                ColumnCells.delete(Cell);
            }
            Owned.delete(Cell);
        }
        function Hide(Cell, Hidden) {
            let Record = ColumnCells.get(Cell);
            if (Record?.owner !== Owner) {
                Record = {
                    owner: Owner,
                    original: Record ? Record.original : Cell.getAttribute(HiddenAttribute),
                };
                ColumnCells.set(Cell, Record);
            }
            Owned.add(Cell);
            if (Hidden && !Cell.hasAttribute(HiddenAttribute)) Cell.setAttribute(HiddenAttribute, "");
            else if (!Hidden && Cell.getAttribute(HiddenAttribute) !== Record.original)
                Restore(Cell, HiddenAttribute, Record.original);
        }
        function Update() {
            if (!Active) return;
            if (!Valid()) {
                for (const Cell of Owned) Release(Cell);
                Restore(Table, ActiveAttribute, PreviousTable);
                Restore(Root, "data-es-table-columns-ready", PreviousReady);
                if (!Panel.hidden) Panel.hidden = true;
                return;
            }
            const Cells = new Set(),
                Doc = Table.ownerDocument,
                Focused = Doc.activeElement;
            let FocusControl = null;
            for (const Row of Table.rows)
                for (const [Index, Input] of Mapping) {
                    const Cell = Row.cells[Index];
                    Cells.add(Cell);
                    if (!Input.checked && Focused && Cell.contains(Focused) && !Input.matches(":disabled"))
                        FocusControl = Input;
                    Hide(Cell, !Input.checked);
                }
            for (const Cell of Owned) if (!Cells.has(Cell)) Release(Cell);
            if (!Table.hasAttribute(ActiveAttribute)) Table.setAttribute(ActiveAttribute, "");
            if (!Root.hasAttribute("data-es-table-columns-ready"))
                Root.setAttribute("data-es-table-columns-ready", "");
            if (Panel.hidden) Panel.hidden = false;
            for (const Input of Toggles) {
                const Id = Table.id || PriorControls.get(Input);
                if (Input.getAttribute("aria-controls") !== Id) Restore(Input, "aria-controls", Id);
            }
            if (
                FocusControl &&
                Active &&
                (Doc.activeElement === Focused ||
                    Doc.activeElement === Doc.body ||
                    Doc.activeElement === Doc.documentElement)
            )
                FocusControl.focus({
                    preventScroll: true,
                });
        }
        const Change = (Event) => {
            if (
                !Event.defaultPrevented &&
                Toggles.includes(Event.target) &&
                !Event.target.matches(":disabled") &&
                !Event.target.closest('[hidden],[inert],[aria-disabled="true"]')
            )
                Update();
        };
        const ResetTimers = new Set();
        const Reset = (Event) => {
            if (!Toggles.some((Input) => Input.form === Event.target)) return;
            // A microtask can precede the native default action for an actual click.
            const Id = setTimeout(() => {
                ResetTimers.delete(Id);
                if (Active && !Event.defaultPrevented && Toggles.some((Input) => Input.form === Event.target))
                    Update();
            }, 0);
            ResetTimers.add(Id);
        };
        Panel.addEventListener("change", Change);
        document.addEventListener("reset", Reset, true);
        // Sorting and row insertions preserve the actual cells. Unsupported spanning
        // rows temporarily restore the original table instead of guessing positions.
        const Observer = new MutationObserver((Records) => {
            if (!Root.isConnected && WasConnected) {
                Dispose();
                return;
            }
            if (Root.isConnected) WasConnected = true;
            if (
                Records.some(
                    (R) =>
                        R.target === Table ||
                        R.target === Root ||
                        Table.contains(R.target) ||
                        Toggles.includes(R.target) ||
                        (R.type === "childList" &&
                            [...R.addedNodes, ...R.removedNodes].some(
                                (N) =>
                                    N.contains(Root) ||
                                    N.contains(Table) ||
                                    N.contains(Panel) ||
                                    Toggles.some((I) => N.contains(I)),
                            )),
                )
            )
                Update();
        });
        Observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["colspan", "rowspan", "hidden", "id", "form"],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            Panel.removeEventListener("change", Change);
            document.removeEventListener("reset", Reset, true);
            for (const Cell of Owned) Release(Cell);
            PriorControls.forEach((ValueValue, Input) => Restore(Input, "aria-controls", ValueValue));
            Restore(Panel, "hidden", PreviousPanel);
            Restore(Root, "data-es-table-columns-ready", PreviousReady);
            Restore(Table, ActiveAttribute, PreviousTable);
            ColumnInstances.delete(Root);
            ColumnTables.delete(Table);
        };
        ColumnInstances.set(Root, Dispose);
        ColumnTables.set(Table, Owner);
        Update();
        return Dispose;
    }
    // Optional native column width controls. The first header row sets fixed
    // table layout, so visibility and sorting can keep the same native cells.
    const WidthInstances = new WeakMap(),
        WidthTables = new WeakMap();
    /**
     * [EN] Connects sorting and configurable table interactions.
     * [FR] Relie le tri et les interactions configurables des tableaux.
     */
    function InitWidths(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected column width container.");
        if (WidthInstances.has(Root)) return WidthInstances.get(Root);
        const Table = document.getElementById(Root.dataset.esTableWidths ?? "");
        const Panel = Root.querySelector(":scope > [data-es-table-width-controls]");
        if (
            !(Table instanceof HTMLTableElement) ||
            !Root.contains(Table) ||
            !(Panel instanceof HTMLFieldSetElement) ||
            WidthTables.has(Table)
        )
            return () => {};
        const Headers = [...(Table.tHead?.rows[0]?.cells ?? [])];
        const Inputs = [...Panel.querySelectorAll("input[type=range][data-es-table-width]")];
        const Own = (E) => E.closest("[data-es-table-widths]") === Root;
        const MapValue = new Map();
        for (const Input of Inputs) {
            const Key = Input.dataset.esTableWidth,
                Header = Headers.find((H) => H.dataset.esTableColumn === Key);
            if (
                !Key ||
                !Header ||
                MapValue.has(Header) ||
                Headers.filter((H) => H.dataset.esTableColumn === Key).length !== 1
            )
                return () => {};
            const Output = [...Panel.querySelectorAll("[data-es-table-width-output]")].find(
                (E) => E.dataset.esTableWidthOutput === Key,
            );
            MapValue.set(Header, {
                input: Input,
                output: Output,
            });
        }
        if (!Headers.length || MapValue.size !== Headers.length || Headers.some((H) => H.tagName !== "TH"))
            return () => {};
        const Valid = () =>
            Table.tHead?.rows.length === 1 &&
            Headers.every((H, I) => H === Table.tHead.rows[0].cells[I]) &&
            Table.tBodies.length > 0 &&
            !Table.querySelector(":scope > colgroup") &&
            Root.contains(Table) &&
            Root.contains(Panel) &&
            [...Table.rows].every(
                (Row) =>
                    Row.cells.length === Headers.length &&
                    [...Row.cells].every((C) => C.colSpan === 1 && C.rowSpan === 1),
            ) &&
            Inputs.every(
                (Input) =>
                    Panel.contains(Input) &&
                    Own(Input) &&
                    Input.type === "range" &&
                    Input.min !== "" &&
                    Input.max !== "" &&
                    Number.isFinite(Input.valueAsNumber) &&
                    Number(Input.min) > 0 &&
                    Number(Input.max) >= Number(Input.min) &&
                    Number(Input.max) <= 4096,
            );
        const Restore = (El, Attr, ValueValue) =>
            ValueValue === null ? El.removeAttribute(Attr) : El.setAttribute(Attr, ValueValue);
        const SaveStyle = (El, Key) => [
            El,
            Key,
            El.style.getPropertyValue(Key),
            El.style.getPropertyPriority(Key),
        ];
        const OriginalStyles = [
            SaveStyle(Table, "--es-table-width-total"),
            ...Headers.map((H) => SaveStyle(H, "--es-table-column-width")),
        ];
        const OriginalPanel = Panel.getAttribute("hidden"),
            OriginalReady = Root.getAttribute("data-es-table-widths-ready"),
            OriginalTable = Table.getAttribute("data-es-table-widths-active");
        const Prior = new Map(Inputs.map((Input) => [Input, Input.getAttribute("aria-controls")]));
        const Outputs = new Map(
            [...MapValue.values()].filter((R) => R.output).map((R) => [R.output, R.output.textContent]),
        );
        let Active = true,
            WasConnected = Root.isConnected;
        const ResetTimers = new Set();
        function Clear() {
            for (const [El, Key, ValueValue, Priority] of OriginalStyles)
                ValueValue ? El.style.setProperty(Key, ValueValue, Priority) : El.style.removeProperty(Key);
            Restore(Table, "data-es-table-widths-active", OriginalTable);
            Restore(Root, "data-es-table-widths-ready", OriginalReady);
            Outputs.forEach((ValueValue, El) => {
                if (El.textContent !== ValueValue) El.textContent = ValueValue;
            });
            for (const [Input, ValueValue] of Prior) Restore(Input, "aria-controls", ValueValue);
        }
        function Refresh() {
            if (!Active) return;
            if (!Valid()) {
                Clear();
                if (!Panel.hidden) Panel.hidden = true;
                return;
            }
            let Total = 0;
            for (const [Header, { input: Input, output: Output }] of MapValue) {
                const WidthValue = Input.valueAsNumber,
                    ValueValue = WidthValue + "px";
                if (Header.style.getPropertyValue("--es-table-column-width") !== ValueValue)
                    Header.style.setProperty("--es-table-column-width", ValueValue);
                const Hidden =
                    Header.hidden ||
                    (Table.hasAttribute("data-es-table-columns-active") &&
                        Header.hasAttribute("data-es-table-column-hidden"));
                if (!Hidden) Total += WidthValue;
                if (Output && Output.textContent !== String(WidthValue))
                    Output.textContent = String(WidthValue);
                const Id = Table.id || Prior.get(Input);
                if (Input.getAttribute("aria-controls") !== Id) Restore(Input, "aria-controls", Id);
            }
            if (Total <= 0) {
                Clear();
                Panel.hidden = true;
                return;
            }
            const Width = Total + "px";
            if (Table.style.getPropertyValue("--es-table-width-total") !== Width)
                Table.style.setProperty("--es-table-width-total", Width);
            if (!Table.hasAttribute("data-es-table-widths-active"))
                Table.setAttribute("data-es-table-widths-active", "");
            if (!Root.hasAttribute("data-es-table-widths-ready"))
                Root.setAttribute("data-es-table-widths-ready", "");
            if (Panel.hidden) Panel.hidden = false;
        }
        const Change = (Event) => {
            if (
                !Active ||
                Event.defaultPrevented ||
                !Inputs.includes(Event.target) ||
                !Own(Event.target) ||
                Event.target.matches(":disabled") ||
                Event.target.closest('[hidden],[inert],[aria-disabled="true"]')
            )
                return;
            Refresh();
        };
        const Reset = (Event) => {
            if (!Inputs.some((I) => I.form === Event.target)) return;
            const Timer = setTimeout(() => {
                ResetTimers.delete(Timer);
                if (Active && !Event.defaultPrevented && Inputs.some((I) => I.form === Event.target))
                    Refresh();
            }, 0);
            ResetTimers.add(Timer);
        };
        Panel.addEventListener("input", Change);
        Panel.addEventListener("change", Change);
        document.addEventListener("reset", Reset, true);
        const Observer = new MutationObserver((Records) => {
            if (!Root.isConnected && WasConnected) {
                Dispose();
                return;
            }
            if (Root.isConnected) WasConnected = true;
            if (
                Records.some(
                    (R) =>
                        R.target === Table ||
                        R.target === Root ||
                        Table.contains(R.target) ||
                        Inputs.includes(R.target) ||
                        (R.type === "childList" &&
                            [...R.addedNodes, ...R.removedNodes].some(
                                (N) =>
                                    N.contains(Root) ||
                                    N.contains(Table) ||
                                    Inputs.some((I) => N.contains(I)),
                            )),
                )
            )
                Refresh();
        });
        Observer.observe(document.documentElement, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: [
                "colspan",
                "rowspan",
                "hidden",
                "data-es-table-column-hidden",
                "data-es-table-columns-active",
                "min",
                "max",
                "step",
                "value",
                "id",
                "type",
            ],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            Panel.removeEventListener("input", Change);
            Panel.removeEventListener("change", Change);
            document.removeEventListener("reset", Reset, true);
            Clear();
            Restore(Panel, "hidden", OriginalPanel);
            WidthInstances.delete(Root);
            WidthTables.delete(Table);
        };
        Dispose.refresh = Refresh;
        WidthInstances.set(Root, Dispose);
        WidthTables.set(Table, Dispose);
        Refresh();
        return Dispose;
    }
    Ns.table = Object.freeze({
        init: Init,
        initColumns: InitColumns,
        initWidths: InitWidths,
    });
    const Boot = () => {
        document.querySelectorAll("table[data-es-table-sort]").forEach(Init);
        document.querySelectorAll("[data-es-table-columns]").forEach(InitColumns);
        document.querySelectorAll("[data-es-table-widths]").forEach(InitWidths);
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.spoiler) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects accessible spoiler reveal controls.
     * [FR] Relie les contrôles accessibles de révélation des spoilers.
     */
    function Init(Details) {
        if (!(Details instanceof HTMLDetailsElement)) return () => {};
        if (Initialized.has(Details)) return Initialized.get(Details);
        const Content = Details.querySelector(":scope > [data-es-spoiler-content]");
        if (!Content || !("inert" in Content)) return () => {};
        const OldInert = Content.inert,
            OldAria = Content.getAttribute("aria-hidden"),
            OldReady = Details.getAttribute("data-es-spoiler-ready");
        let Active = true;
        const Sync = () => {
            if (!Active) return;
            // Closing can be programmatic while a link or form control has focus.
            // Restore focus before making the revealed content inert, but never steal external focus.
            if (!Details.open && Content.contains(Details.ownerDocument.activeElement))
                Details.querySelector(":scope > summary")?.focus({
                    preventScroll: true,
                });
            // Application focus handlers may dispose or reopen the spoiler synchronously.
            if (!Active) return;
            Content.inert = !Details.open;
            if (Details.open) Content.removeAttribute("aria-hidden");
            else Content.setAttribute("aria-hidden", "true");
        };
        Sync();
        Details.dataset.esSpoilerReady = "";
        Details.addEventListener("toggle", Sync);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Details.removeEventListener("toggle", Sync);
            if (OldReady === null) Details.removeAttribute("data-es-spoiler-ready");
            else Details.setAttribute("data-es-spoiler-ready", OldReady);
            Content.inert = OldInert;
            if (OldAria === null) Content.removeAttribute("aria-hidden");
            else Content.setAttribute("aria-hidden", OldAria);
            Initialized.delete(Details);
        };
        Initialized.set(Details, Dispose);
        return Dispose;
    }
    Ns.spoiler = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("details[data-es-spoiler]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.overlay) return;
    const Tips = new WeakMap(),
        TooltipBaselines = new WeakMap(),
        Reconciles = new WeakMap(),
        Pops = new WeakMap(),
        Panels = new WeakMap(),
        Opposite = {
            above: "below",
            below: "above",
            left: "right",
            right: "left",
        };
    const PositionProperties = [
        "--es-overlay-x",
        "--es-overlay-y",
        "--es-overlay-max-width",
        "--es-overlay-max-height",
    ];
    function Position(Anchor, Panel, Preferred = "above", Config = Anchor.dataset) {
        const A = Anchor.getBoundingClientRect(),
            Margin = 8;
        const BoundaryId = Config.esOverlayBoundary ?? "";
        const Boundary =
            BoundaryId === "parent"
                ? Anchor.parentElement
                : BoundaryId && BoundaryId !== "viewport"
                  ? document.getElementById(BoundaryId)
                  : null;
        const Viewport = {
            left: 0,
            top: 0,
            right: innerWidth,
            bottom: innerHeight,
        };
        let Bounds = Viewport;
        if (Boundary?.contains(Anchor)) {
            const R = Boundary.getBoundingClientRect();
            const Intersection = {
                left: Math.max(0, R.left),
                top: Math.max(0, R.top),
                right: Math.min(innerWidth, R.right),
                bottom: Math.min(innerHeight, R.bottom),
            };
            if (
                Intersection.right - Intersection.left > 2 * Margin &&
                Intersection.bottom - Intersection.top > 2 * Margin
            )
                Bounds = Intersection;
        }
        if (Bounds !== Viewport) {
            Panel.style.setProperty(
                "--es-overlay-max-width",
                Math.max(1, Bounds.right - Bounds.left - 2 * Margin) + "px",
            );
            Panel.style.setProperty(
                "--es-overlay-max-height",
                Math.max(1, Bounds.bottom - Bounds.top - 2 * Margin) + "px",
            );
        } else {
            Panel.style.removeProperty("--es-overlay-max-width");
            Panel.style.removeProperty("--es-overlay-max-height");
        }
        const P = Panel.getBoundingClientRect(),
            W = P.width,
            H = P.height;
        const GapValue = Number(Config.esOverlayOffset ?? 0);
        const Gap = Number.isFinite(GapValue) ? Math.max(0, Math.min(64, GapValue)) : 0;
        const Alignment = ["start", "end"].includes(Config.esOverlayAlign) ? Config.esOverlayAlign : "center";
        const Side = Object.hasOwn(Opposite, Preferred) ? Preferred : "above";
        const Space = {
            above: A.top - Bounds.top - Margin - Gap,
            below: Bounds.bottom - A.bottom - Margin - Gap,
            left: A.left - Bounds.left - Margin - Gap,
            right: Bounds.right - A.right - Margin - Gap,
        };
        const Order = [
            Side,
            Opposite[Side],
            ...Object.keys(Opposite).filter((XValue) => XValue !== Side && XValue !== Opposite[Side]),
        ];
        const Vertical = (XValue) => XValue === "above" || XValue === "below";
        const Chosen =
            Order.find((XValue) => Space[XValue] >= (Vertical(XValue) ? H : W)) ??
            Order.reduce((XValue, YValue) => (Space[XValue] > Space[YValue] ? XValue : YValue));
        const Rtl = getComputedStyle(Anchor).direction === "rtl";
        const AlignX =
            Alignment === "center"
                ? A.left + (A.width - W) / 2
                : (Alignment === "start") !== Rtl
                  ? A.left
                  : A.right - W;
        const AlignY =
            Alignment === "center"
                ? A.top + (A.height - H) / 2
                : Alignment === "start"
                  ? A.top
                  : A.bottom - H;
        let X = Vertical(Chosen) ? AlignX : Chosen === "left" ? A.left - W - Gap : A.right + Gap;
        let Y = Vertical(Chosen) ? (Chosen === "above" ? A.top - H - Gap : A.bottom + Gap) : AlignY;
        X = Math.max(Bounds.left + Margin, Math.min(X, Bounds.right - W - Margin));
        Y = Math.max(Bounds.top + Margin, Math.min(Y, Bounds.bottom - H - Margin));
        Panel.style.setProperty("--es-overlay-x", X + "px");
        Panel.style.setProperty("--es-overlay-y", Y + "px");
        Panel.dataset.esOverlayPlacement = Chosen;
        Panel.setAttribute("data-es-overlay-positioned", "");
    }
    function RestoreAttributes(Element, Names) {
        const Values = Names.map((Name) => [Name, Element.getAttribute(Name)]);
        return () => {
            for (const [Name, Value] of Values) {
                if (Value === null) Element.removeAttribute(Name);
                else if (Element.getAttribute(Name) !== Value) Element.setAttribute(Name, Value);
            }
        };
    }
    function RestorePosition(Panel) {
        const Attrs = RestoreAttributes(Panel, ["data-es-overlay-positioned", "data-es-overlay-placement"]);
        const Values = PositionProperties.map((Name) => [
            Name,
            Panel.style.getPropertyValue(Name),
            Panel.style.getPropertyPriority(Name),
        ]);
        return () => {
            for (const [Name, Value, Priority] of Values) {
                if (Value) Panel.style.setProperty(Name, Value, Priority);
                else Panel.style.removeProperty(Name);
            }
            Attrs();
        };
    }
    /**
     * [EN] Connects tooltip and popover placement and lifecycle.
     * [FR] Relie le placement et le cycle de vie des infobulles et popovers.
     */
    function InitTooltip(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected tooltip element.");
        if (Tips.has(Root)) return Tips.get(Root);
        const Target = Root.querySelector(":scope > [data-es-tooltip-target]"),
            Tip = Root.querySelector(':scope > [role="tooltip"]');
        if (!Target || !Tip || !Tip.id) return () => {};
        let Baseline = TooltipBaselines.get(Root);
        if (!Baseline || Baseline.target !== Target || Baseline.tip !== Tip) {
            Baseline = {
                target: Target,
                tip: Tip,
                description: Target.getAttribute("aria-describedby"),
                popover: Tip.getAttribute("popover"),
                wasOpen: typeof Tip.showPopover === "function" && Tip.matches(":popover-open"),
                restoreRoot: RestoreAttributes(Root, ["data-es-tooltip-ready", "data-es-tooltip-open"]),
                restoreTarget: RestoreAttributes(Target, ["aria-describedby"]),
                restorePosition: RestorePosition(Tip),
            };
            TooltipBaselines.set(Root, Baseline);
        }
        const Ids = (Baseline.description ?? "").split(/\s+/).filter(Boolean);
        if (!Ids.includes(Tip.id)) Target.setAttribute("aria-describedby", [...Ids, Tip.id].join(" "));
        let Hovered = false,
            Focused = false,
            Suppressed = false,
            Manual = typeof Tip.showPopover === "function",
            Transition = null,
            Queued = false,
            LeaveTimer = null;
        const Active = () => Tips.get(Root) === Dispose;
        const Owns = () => Active() && Target.parentElement === Root && Tip.parentElement === Root;
        const NativeOpen = () => typeof Tip.showPopover === "function" && Tip.matches(":popover-open");
        const WantsOpen = () => !Suppressed && (Hovered || Focused);
        const Begin = (Kind) => {
            Transition = Kind;
            Baseline.nativeOwner = Dispose;
        };
        const End = () => {
            Transition = null;
            if (Baseline.nativeOwner === Dispose) Baseline.nativeOwner = null;
        };
        const DeferSync = () => {
            if (!Queued) {
                Queued = true;
                queueMicrotask(() => {
                    Queued = false;
                    if (Owns()) Sync();
                });
            }
        };
        const Place = () => {
            if (Owns() && Root.hasAttribute("data-es-tooltip-open") && (!Manual || NativeOpen()))
                Position(Target, Tip, Root.dataset.esTooltipDirection || "above", Root.dataset);
        };
        function ReconcileReplacement() {
            const Current = Tips.get(Root);
            if (!Current || Current === Dispose) return;
            queueMicrotask(() => {
                if (Tips.get(Root) === Current) Reconciles.get(Current)?.();
            });
        }
        // Native beforetoggle is synchronous. Keep the original baseline available
        // until the in-flight native operation returns; a replacement initialized
        // by a listener must not snapshot old runtime state or inherit its opening.
        function FinishDisposed() {
            if (Active() || Transition || Baseline.nativeOwner) return;
            if (Tips.has(Root)) {
                ReconcileReplacement();
                return;
            }
            if (TooltipBaselines.get(Root) !== Baseline) return;
            if (Tip.parentElement === Root) {
                if (NativeOpen() && !Baseline.wasOpen) {
                    Begin("hide");
                    try {
                        Tip.hidePopover();
                    } catch {
                    } finally {
                        End();
                    }
                    if (Tips.has(Root)) {
                        ReconcileReplacement();
                        return;
                    }
                }
                Begin("attribute");
                try {
                    if (Baseline.popover === null) Tip.removeAttribute("popover");
                    else if (Tip.getAttribute("popover") !== Baseline.popover)
                        Tip.setAttribute("popover", Baseline.popover);
                } finally {
                    End();
                }
            }
            if (Tips.has(Root)) {
                ReconcileReplacement();
                return;
            }
            if (TooltipBaselines.get(Root) === Baseline) TooltipBaselines.delete(Root);
        }
        function Hide() {
            if (!Owns()) return;
            if (Baseline.nativeOwner) {
                DeferSync();
                return;
            }
            if (Manual && NativeOpen()) {
                Begin("hide");
                try {
                    Tip.hidePopover();
                } catch {
                } finally {
                    End();
                }
                if (!Active()) {
                    FinishDisposed();
                    return;
                }
                if (!Owns()) {
                    Dispose();
                    return;
                }
            }
            Root.removeAttribute("data-es-tooltip-open");
            Baseline.restorePosition();
        }
        function PrepareManual() {
            if (!Owns() || !Manual || Tip.getAttribute("popover") === "manual") return;
            if (Baseline.nativeOwner) {
                queueMicrotask(PrepareManual);
                return;
            }
            Begin("attribute");
            try {
                Tip.setAttribute("popover", "manual");
            } finally {
                End();
            }
            if (!Active()) FinishDisposed();
        }
        function Sync() {
            if (!Owns()) return;
            // A replacement may receive a new focus/hover event from an application
            // inside the old beforetoggle. Defer that legitimate request until the
            // native operation completes instead of canceling the replacement's event.
            if (Baseline.nativeOwner) {
                DeferSync();
                return;
            }
            PrepareManual();
            if (!Owns()) return;
            if (!Hovered && !Focused) {
                Suppressed = false;
                Hide();
                return;
            }
            if (Suppressed) {
                Hide();
                return;
            }
            Root.setAttribute("data-es-tooltip-open", "");
            if (Manual && !NativeOpen()) {
                // Register the guard at the last possible moment, after existing
                // application listeners: a canceled or obsolete opening stays closed.
                const Guard = (E) => {
                    if (E.newState === "open" && !Owns()) E.preventDefault();
                };
                Tip.addEventListener("beforetoggle", Guard);
                Begin("show");
                try {
                    Tip.showPopover();
                } catch {
                    if (Owns()) {
                        Manual = false;
                        Tip.removeAttribute("popover");
                    }
                } finally {
                    End();
                    Tip.removeEventListener("beforetoggle", Guard);
                }
                if (!Active()) {
                    FinishDisposed();
                    return;
                }
                if (!Owns()) {
                    Dispose();
                    return;
                }
                if (Manual && !NativeOpen()) {
                    Root.removeAttribute("data-es-tooltip-open");
                    Baseline.restorePosition();
                    return;
                }
            }
            Place();
        }
        const Enter = (E) => {
                if (E.pointerType === "touch" || !Owns()) return;
                clearTimeout(LeaveTimer);
                LeaveTimer = null;
                Hovered = true;
                Sync();
            },
            Leave = () => {
                clearTimeout(LeaveTimer);
                const Gap = Number(Root.dataset.esOverlayOffset ?? 0);
                if (Number.isFinite(Gap) && Gap > 0) {
                    LeaveTimer = setTimeout(() => {
                        LeaveTimer = null;
                        if (Owns()) {
                            Hovered = false;
                            Sync();
                        }
                    }, 180);
                } else {
                    Hovered = false;
                    Sync();
                }
            },
            Focus = () => {
                Focused = true;
                Sync();
            },
            Blur = (E) => {
                if (!Root.contains(E.relatedTarget)) {
                    Focused = false;
                    Sync();
                }
            },
            Escape = (E) => {
                if (E.key === "Escape" && Owns() && Root.hasAttribute("data-es-tooltip-open")) {
                    Suppressed = true;
                    Hide();
                }
            };
        const Dispose = () => {
            if (!Active()) return;
            clearTimeout(LeaveTimer);
            Root.removeEventListener("pointerenter", Enter);
            Root.removeEventListener("pointerleave", Leave);
            Root.removeEventListener("focusin", Focus);
            Root.removeEventListener("focusout", Blur);
            document.removeEventListener("keydown", Escape);
            window.removeEventListener("resize", Place);
            window.removeEventListener("scroll", Place, true);
            Tips.delete(Root);
            Baseline.restoreRoot();
            if (Target.parentElement === Root) Baseline.restoreTarget();
            if (Tip.parentElement === Root) Baseline.restorePosition();
            FinishDisposed();
        };
        Tips.set(Root, Dispose);
        Reconciles.set(Dispose, () => {
            if (!Owns()) return;
            if ((NativeOpen() && !WantsOpen()) || (!NativeOpen() && WantsOpen())) Sync();
            else if (NativeOpen() && WantsOpen()) Place();
        });
        Root.setAttribute("data-es-tooltip-ready", "");
        Root.addEventListener("pointerenter", Enter);
        Root.addEventListener("pointerleave", Leave);
        Root.addEventListener("focusin", Focus);
        Root.addEventListener("focusout", Blur);
        document.addEventListener("keydown", Escape);
        window.addEventListener("resize", Place);
        window.addEventListener("scroll", Place, {
            capture: true,
            passive: true,
        });
        PrepareManual();
        return Dispose;
    }
    // One native popover may have several invokers. Position it once, using
    // the actual opening source (with a click fallback for older native engines).
    /**
     * [EN] Connects tooltip and popover placement and lifecycle.
     * [FR] Relie le placement et le cycle de vie des infobulles et popovers.
     */
    function InitPopover(Trigger) {
        if (!(Trigger instanceof HTMLButtonElement)) throw new TypeError("Expected popover button.");
        if (Pops.has(Trigger)) return Pops.get(Trigger);
        const Panel = Trigger.popoverTargetElement;
        if (!Panel || typeof Panel.showPopover !== "function") return () => {};
        let State = Panels.get(Panel);
        if (!State) {
            const Invokers = new Set();
            const Restore = RestorePosition(Panel);
            let Anchor = null,
                Pending = null,
                Sequence = 0;
            const Valid = (El) => Invokers.has(El) && El.isConnected && El.popoverTargetElement === Panel;
            const First = () => [...Invokers].find(Valid) ?? null;
            const Resolve = (Source) =>
                Valid(Source)
                    ? Source
                    : Valid(Pending)
                      ? Pending
                      : Valid(document.activeElement)
                        ? document.activeElement
                        : First();
            const Place = () => {
                if (Panel.matches(":popover-open") && Valid(Anchor))
                    Position(Anchor, Panel, Anchor.dataset.esPopoverDirection || "below");
            };
            const Before = (E) => {
                if (E.newState === "open") Anchor = Resolve(E.source);
                Pending = null;
            };
            const Sync = (E) => {
                if (Panel.matches(":popover-open")) {
                    if (Valid(E?.source)) Anchor = E.source;
                    else if (!Valid(Anchor)) Anchor = Resolve(null);
                    Place();
                } else {
                    Restore();
                    Anchor = null;
                    Pending = null;
                }
            };
            const Note = (Invoker) => {
                Pending = Invoker;
                const Current = ++Sequence;
                setTimeout(() => {
                    if (Current === Sequence) Pending = null;
                }, 0);
            };
            Panel.addEventListener("beforetoggle", Before);
            Panel.addEventListener("toggle", Sync);
            window.addEventListener("resize", Place);
            window.addEventListener("scroll", Place, {
                capture: true,
                passive: true,
            });
            State = {
                add(Invoker) {
                    Invokers.add(Invoker);
                    if (Panel.matches(":popover-open") && !Valid(Anchor)) {
                        Anchor = Resolve(null);
                        Place();
                    }
                },
                note: Note,
                remove(Invoker) {
                    Invokers.delete(Invoker);
                    if (Pending === Invoker) Pending = null;
                    if (!Invokers.size) {
                        Panel.removeEventListener("beforetoggle", Before);
                        Panel.removeEventListener("toggle", Sync);
                        window.removeEventListener("resize", Place);
                        window.removeEventListener("scroll", Place, true);
                        Restore();
                        Panels.delete(Panel);
                        Anchor = null;
                    } else if (Anchor === Invoker) {
                        Anchor = First();
                        if (Anchor) Place();
                        else Restore();
                    }
                },
            };
            Panels.set(Panel, State);
        }
        const Click = () => State.note(Trigger);
        Trigger.addEventListener("click", Click);
        State.add(Trigger);
        const Dispose = () => {
            if (Pops.get(Trigger) !== Dispose) return;
            Trigger.removeEventListener("click", Click);
            State.remove(Trigger);
            Pops.delete(Trigger);
        };
        Pops.set(Trigger, Dispose);
        return Dispose;
    }
    Ns.overlay = Object.freeze({
        initTooltip: InitTooltip,
        initPopover: InitPopover,
    });
    const Boot = () => {
        document.querySelectorAll("[data-es-tooltip]").forEach(InitTooltip);
        document.querySelectorAll("button[data-es-popover]").forEach(InitPopover);
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.carousel) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects carousel navigation, indicators and timing.
     * [FR] Relie la navigation, les indicateurs et la temporisation du carrousel.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected carousel element.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].filter((E) => E.closest("[data-es-carousel]") === Root);
        const Slides = Own("[data-es-carousel-slide]"),
            Controls = Own("[data-es-carousel-controls]")[0],
            Status = Own("[data-es-carousel-status]")[0];
        if (Slides.length < 2 || !Controls) return () => {};
        const Prev = Own("button[data-es-carousel-prev]")[0],
            Next = Own("button[data-es-carousel-next]")[0],
            Indicators = Own("button[data-es-carousel-go]"),
            Toggle = Own("button[data-es-carousel-toggle]")[0];
        if (!Prev || !Next) return () => {};
        const IndicatorGroup = Own(".es-carousel__indicators")[0];
        const Settings = Own("[data-es-carousel-settings]")[0],
            PlacementSelect = Own("select[data-es-carousel-placement-select]")[0],
            OpacityInput = Own("input[data-es-carousel-opacity-input]")[0],
            TypeSelect = Own("select[data-es-carousel-indicator-select]")[0];
        const Placements = new Set([
            "inside-top",
            "inside-bottom",
            "inside-start",
            "inside-end",
            "outside-top",
            "outside-bottom",
            "outside-start",
            "outside-end",
        ]);
        const ChangePlacement = () => {
            if (!Disposed && PlacementSelect && Placements.has(PlacementSelect.value)) {
                Root.dataset.esCarouselPlacement = PlacementSelect.value;
                Configure();
            }
        };
        const ChangeType = () => {
            if (!Disposed && TypeSelect && ["number", "thumbnail", "dot"].includes(TypeSelect.value))
                Root.dataset.esCarouselIndicatorType = TypeSelect.value;
        };
        const ArrowPlacements = [
            "group",
            "top",
            "bottom",
            "sides",
            "top-center",
            "bottom-center",
            "start-center",
            "end-center",
        ];
        const SettingsAttrs = {
            "arrow-placement": ArrowPlacements,
            arrows: ["show", "hide", "hover"],
            indicators: ["show", "hide"],
            "caption-style": ["panel", "plain", "shadow", "stroke"],
            "caption-placement": ["auto", ...Placements],
            "opacity-mode": ["linked", "separate"],
        };
        const SettingsStyles = {
            "arrow-opacity": "range",
            "indicator-opacity": "range",
            "arrow-background-opacity": "range",
            "arrow-border-opacity": "range",
            "indicator-background-opacity": "range",
            "indicator-border-opacity": "range",
            "caption-background": "color",
            "caption-text": "color",
            "caption-outline": "color",
            "caption-border": "color",
        };
        const OriginalArrowHidden = [Prev.hidden, Next.hidden],
            OriginalIndicatorsHidden = IndicatorGroup?.hidden ?? false,
            OriginalTabIndex = Root.getAttribute("tabindex");
        let OwnsTabIndex = false,
            ConfigurationObserver = null,
            PlacementObserver = null,
            LastViewportSize = "";
        const Shifts = ["--es-carousel-caption-shift-x", "--es-carousel-caption-shift-y"];
        const OriginalShifts = Shifts.map((K) => [
            K,
            Root.style.getPropertyValue(K),
            Root.style.getPropertyPriority(K),
        ]);
        const RestoreShifts = () =>
            OriginalShifts.forEach(([K, V, P]) =>
                V ? Root.style.setProperty(K, V, P) : Root.style.removeProperty(K),
            );
        const Overlap = (A, B) =>
            Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 &&
            Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1;
        function PlaceCaption(Requested, Media, Obstacles) {
            if (!Status || !Media || !Placements.has(Requested) || !Requested.startsWith("inside-")) return;
            const Box = Media.getBoundingClientRect(),
                Initial = Status.getBoundingClientRect();
            if (Box.width <= 0 || Box.height <= 0 || Initial.width <= 0 || Initial.height <= 0) return;
            const Inset = 4,
                Gap = 5,
                W = Initial.width,
                H = Initial.height,
                Left = Box.left + Inset,
                Right = Box.right - Inset - W,
                Top = Box.top + Inset,
                Bottom = Box.bottom - Inset - H;
            const Xs = [
                Initial.left,
                Left,
                Right,
                ...Obstacles.flatMap((B) => [B.left - W - Gap, B.right + Gap]),
            ];
            const Ys = [
                Initial.top,
                Top,
                Bottom,
                ...Obstacles.flatMap((B) => [B.top - H - Gap, B.bottom + Gap]),
            ];
            const Clamp = (V, Min, Max) => Math.max(Min, Math.min(Max, V));
            let Chosen = null,
                Best = Infinity;
            if (Right >= Left && Bottom >= Top)
                for (const X0 of Xs)
                    for (const Y0 of Ys) {
                        const X = Clamp(X0, Left, Right),
                            Y = Clamp(Y0, Top, Bottom),
                            R = {
                                left: X,
                                right: X + W,
                                top: Y,
                                bottom: Y + H,
                            };
                        if (Obstacles.some((B) => Overlap(R, B))) continue;
                        const Dx = Math.abs(X - Initial.left),
                            Dy = Math.abs(Y - Initial.top),
                            Side = Requested.endsWith("start") || Requested.endsWith("end");
                        const Score = Side ? Dx * 3 + Dy : Dy * 3 + Dx;
                        if (Score < Best) {
                            Best = Score;
                            Chosen = [X, Y];
                        }
                    }
            if (Chosen) {
                Root.style.setProperty(Shifts[0], Chosen[0] - Initial.left + "px");
                Root.style.setProperty(Shifts[1], Chosen[1] - Initial.top + "px");
            } else {
                // At very narrow widths keep all controls usable instead of clipping the live caption.
                Root.dataset.esCarouselEffectiveCaptionPlacement =
                    Requested.endsWith("top") || Requested.endsWith("start")
                        ? "outside-top"
                        : "outside-bottom";
            }
        }
        function Configure() {
            if (Disposed) return;
            const Requested = Root.dataset.esCarouselArrowPlacement ?? "group",
                Position = Root.dataset.esCarouselPlacement ?? "";
            const CaptionRequest = Root.dataset.esCarouselCaptionPlacement,
                Media = Own(".es-carousel__slides")[0],
                ExplicitCaption =
                    !!Status &&
                    !!Media &&
                    Root.hasAttribute("data-es-carousel-placement") &&
                    Placements.has(CaptionRequest);
            const HadCaption = Root.hasAttribute("data-es-carousel-effective-caption-placement");
            if (ExplicitCaption) {
                Root.dataset.esCarouselEffectiveCaptionPlacement = CaptionRequest;
                Root.style.setProperty(Shifts[0], "0px");
                Root.style.setProperty(Shifts[1], "0px");
                if (
                    CaptionRequest.startsWith("outside-") &&
                    /-(start|end)$/.test(CaptionRequest) &&
                    Media.getBoundingClientRect().width < 150 &&
                    Media.getBoundingClientRect().width > 0
                )
                    Root.dataset.esCarouselEffectiveCaptionPlacement = CaptionRequest.endsWith("start")
                        ? "outside-top"
                        : "outside-bottom";
            } else if (HadCaption) {
                Root.removeAttribute("data-es-carousel-effective-caption-placement");
                RestoreShifts();
            }
            // If both groups explicitly request the same image edge, combine them rather than overlap.
            const OnSide = Position === "inside-start" || Position === "inside-end";
            const SameEdge =
                (Position === "inside-top" && ["top", "top-center"].includes(Requested)) ||
                (Position === "inside-bottom" && ["bottom", "bottom-center"].includes(Requested)) ||
                (OnSide &&
                    (Requested === "sides" ||
                        (Position === "inside-start" && Requested === "start-center") ||
                        (Position === "inside-end" && Requested === "end-center")));
            const IndicatorsVisible =
                Root.dataset.esCarouselIndicators !== "hide" &&
                !OriginalIndicatorsHidden &&
                Indicators.length > 0;
            const Effective =
                !ArrowPlacements.includes(Requested) || (SameEdge && IndicatorsVisible) ? "group" : Requested;
            if (Root.hasAttribute("data-es-carousel-placement"))
                Root.dataset.esCarouselEffectiveArrows = Effective;
            else Root.removeAttribute("data-es-carousel-effective-arrows");
            const Active = Root.ownerDocument.activeElement,
                HideArrows = Root.dataset.esCarouselArrows === "hide";
            Prev.hidden = HideArrows || OriginalArrowHidden[0];
            Next.hidden = HideArrows || OriginalArrowHidden[1];
            if (IndicatorGroup)
                IndicatorGroup.hidden =
                    Root.dataset.esCarouselIndicators === "hide" || OriginalIndicatorsHidden;
            if (Effective !== "group" && !HideArrows && Root.hasAttribute("data-es-carousel-placement")) {
                const Boxes = [ExplicitCaption ? null : Status, IndicatorsVisible ? IndicatorGroup : null]
                    .filter((El) => El && !El.hidden)
                    .map((El) => El.getBoundingClientRect());
                const Collision = [Prev, Next]
                    .filter((El) => !El.hidden)
                    .some((El) => Boxes.some((B) => Overlap(El.getBoundingClientRect(), B)));
                if (Collision) Root.dataset.esCarouselEffectiveArrows = "group";
            }
            if (ExplicitCaption && CaptionRequest.startsWith("inside-")) {
                const Ui = [Prev, Next, IndicatorsVisible ? IndicatorGroup : null, Toggle]
                    .filter((E) => E && !E.hidden)
                    .map((E) => E.getBoundingClientRect())
                    .filter((R) => R.width > 0 && R.height > 0);
                PlaceCaption(CaptionRequest, Media, Ui);
            }
            const None =
                Prev.hidden &&
                Next.hidden &&
                (!IndicatorGroup || IndicatorGroup.hidden || !Indicators.length);
            if (None && !OwnsTabIndex && OriginalTabIndex === null) {
                Root.tabIndex = 0;
                OwnsTabIndex = true;
            } else if (!None && OwnsTabIndex) {
                Root.removeAttribute("tabindex");
                OwnsTabIndex = false;
            }
            const HiddenFocus =
                (Active === Prev && Prev.hidden) ||
                (Active === Next && Next.hidden) ||
                (IndicatorGroup?.hidden && IndicatorGroup.contains(Active));
            if (HiddenFocus) {
                const Target =
                    (!IndicatorGroup?.hidden
                        ? Indicators.find((B) => Number(B.dataset.esCarouselGo) === Index)
                        : null) ||
                    (!Prev.hidden ? Prev : null) ||
                    (!Next.hidden ? Next : null) ||
                    Toggle ||
                    Root;
                if (Target === Root && !Root.hasAttribute("tabindex")) {
                    Root.tabIndex = -1;
                    OwnsTabIndex = true;
                }
                Target.focus();
            }
        }
        const SettingChange = (E) => {
            if (Disposed || !(E.target instanceof HTMLInputElement || E.target instanceof HTMLSelectElement))
                return;
            const El = E.target;
            if (El.closest("[data-es-carousel]") !== Root) return;
            const Attr = El.dataset.esCarouselConfig,
                Style = El.dataset.esCarouselStyle;
            if (Attr && SettingsAttrs[Attr]?.includes(El.value)) {
                Root.setAttribute("data-es-carousel-" + Attr, El.value);
                Configure();
            } else if (Style && SettingsStyles[Style]) {
                const Value =
                    SettingsStyles[Style] === "range"
                        ? Math.max(0, Math.min(100, Number(El.value))) + "%"
                        : /^#[a-f0-9]{6}$/i.test(El.value)
                          ? El.value
                          : null;
                if (Value && !Value.startsWith("NaN")) {
                    Root.style.setProperty("--es-carousel-" + Style, Value);
                    if (SettingsStyles[Style] === "range") {
                        El.setAttribute("aria-valuetext", Value);
                        const Output = El.parentElement?.querySelector("[data-es-carousel-opacity-value]");
                        if (Output) Output.textContent = Value;
                    }
                }
            }
        };
        const ChangeOpacity = () => {
            if (Disposed || !OpacityInput) return;
            const Value = Number(OpacityInput.value);
            if (Number.isFinite(Value))
                Root.style.setProperty(
                    "--es-carousel-control-opacity",
                    Math.max(0, Math.min(100, Value)) + "%",
                );
        };
        const Valid = Indicators.every(
            (E) => /^\d+$/.test(E.dataset.esCarouselGo) && Number(E.dataset.esCarouselGo) < Slides.length,
        );
        if (!Valid) return () => {};
        const Original = new Map();
        const Remember = (El, Attrs) => {
            if (El)
                Original.set(
                    El,
                    Attrs.map((A) => [A, El.getAttribute(A)]),
                );
        };
        Remember(Root, [
            "data-es-carousel-ready",
            "data-es-carousel-playing",
            "data-es-carousel-rotating",
            "data-es-carousel-effective-arrows",
            "data-es-carousel-effective-caption-placement",
            "data-es-carousel-grouped",
            "data-es-carousel-has-peek",
            "data-es-carousel-fade",
            "tabindex",
        ]);
        Remember(Controls, ["hidden"]);
        Remember(Settings, ["hidden"]);
        Remember(IndicatorGroup, ["hidden"]);
        Remember(Status, ["hidden", "aria-live"]);
        Remember(Toggle, ["hidden"]);
        Slides.forEach((S) =>
            Remember(S, [
                "hidden",
                "inert",
                "aria-hidden",
                "data-es-carousel-active",
                "data-es-carousel-partial",
            ]),
        );
        [Prev, Next].forEach((B) => Remember(B, ["aria-disabled", "hidden"]));
        Indicators.forEach((B) => Remember(B, ["aria-current", "hidden"]));
        const OriginalText = Status?.textContent ?? "",
            ToggleText = Toggle?.textContent ?? "";
        const TitleOut = Status?.querySelector("[data-es-carousel-status-title]"),
            DescriptionOut = Status?.querySelector("[data-es-carousel-status-description]"),
            RichStatus = !!TitleOut && !!DescriptionOut,
            OriginalTitle = TitleOut?.textContent ?? "",
            OriginalDescription = DescriptionOut?.textContent ?? "";
        // The default single-slide behavior is unchanged; multi-slide windows are opt-in.
        const Loop = Root.dataset.esCarouselLoop === "true";
        const Wrap = Root.dataset.esCarouselEnd === "wrap";
        const RequestedCount = Number(Root.dataset.esCarouselVisible ?? 1);
        const Count = Number.isInteger(RequestedCount)
            ? Math.min(Slides.length, Math.max(1, RequestedCount))
            : 1;
        const Peek = Root.dataset.esCarouselPeek === "true";
        const Variable = Root.dataset.esCarouselVariableWidth === "true";
        const Grouped = Count > 1 || Peek || Variable;
        const Fade = !Grouped && Root.dataset.esCarouselTransition === "fade";
        const FinalIndex = Slides.length - Count;
        const Cycle = Loop || Wrap;
        const OriginalStyles = [];
        const SetStyle = (El, Name, Value) => {
            if (!OriginalStyles.some((E) => E[0] === El && E[1] === Name))
                OriginalStyles.push([
                    El,
                    Name,
                    El.style.getPropertyValue(Name),
                    El.style.getPropertyPriority(Name),
                ]);
            El.style.setProperty(Name, Value);
        };
        const OldAttributes = new Map(
            Slides.map((S) => [
                S,
                {
                    inert: S.hasAttribute("inert"),
                    aria: S.getAttribute("aria-hidden"),
                },
            ]),
        );
        let Index = Number(Root.dataset.esCarouselStart ?? 0);
        if (!Number.isInteger(Index) || Index < 0 || Index >= Slides.length) Index = 0;
        const InitialFocus = Root.ownerDocument.activeElement,
            FocusInside = Root.contains(InitialFocus);
        const FocusedSlide = Slides.findIndex((Slide) => Slide.contains(InitialFocus));
        // Dynamic initialization must not hide a slide that already owns keyboard focus.
        if (FocusedSlide >= 0) Index = FocusedSlide;
        Index = Math.min(Index, FinalIndex);
        const PlayLabel = Toggle?.dataset.esCarouselPlayLabel,
            PauseLabel = Toggle?.dataset.esCarouselPauseLabel;
        // Autoplay requires an explicitly enabled, labeled control; otherwise manual mode remains unchanged.
        const Auto = Root.dataset.esCarouselAutoplay === "true" && !!Toggle && !!PlayLabel && !!PauseLabel;
        const Raw = Number(Root.dataset.esCarouselInterval ?? 5000),
            Interval = Number.isFinite(Raw) && Raw >= 1000 ? Math.min(Raw, 3600000) : 5000;
        const Motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let Playing = Auto && !Motion.matches && (!FocusInside || InitialFocus === Toggle),
            Hovered = false,
            FocusBlocked = FocusInside,
            InView = !("IntersectionObserver" in window),
            Timer = null,
            Disposed = false,
            Observer = null;
        function Select(Requested) {
            if (Disposed || !Number.isInteger(Requested)) return false;
            const Limit = FinalIndex;
            const I = Cycle
                ? ((Requested % (Limit + 1)) + (Limit + 1)) % (Limit + 1)
                : Math.max(0, Math.min(Limit, Requested));
            Index = I;
            const End = I + Count,
                HasPeek = Peek && End < Slides.length;
            if (Grouped) {
                Root.setAttribute("data-es-carousel-grouped", "");
                Root.toggleAttribute("data-es-carousel-has-peek", HasPeek);
                SetStyle(Root, "--es-carousel-window-count", String(Count));
                const Weight = (Slide) => {
                    const N = Number(Slide.dataset.esCarouselWeight ?? 1);
                    return Variable && Number.isFinite(N) && N > 0 ? Math.min(N, 100) : 1;
                };
                const Total = Slides.slice(I, End).reduce((Sum, Slide) => Sum + Weight(Slide), 0);
                Slides.forEach((Slide, J) => {
                    if (J >= I && J <= End)
                        SetStyle(Slide, "--es-carousel-slide-share", String(Weight(Slide) / Total));
                });
            }
            if (Fade) Root.setAttribute("data-es-carousel-fade", "");
            const Focused = Root.ownerDocument.activeElement;
            const OldFocusIndex = Slides.findIndex((Slide) => Slide.contains(Focused));
            if (
                OldFocusIndex >= 0 &&
                (OldFocusIndex < I || OldFocusIndex >= End) &&
                Controls.isConnected &&
                !Controls.hidden
            ) {
                const Target = (!Next.hidden ? Next : null) || (!Prev.hidden ? Prev : null) || Toggle || Root;
                if (Target === Root && !Root.hasAttribute("tabindex")) {
                    Root.tabIndex = -1;
                    OwnsTabIndex = true;
                }
                Target.focus({
                    preventScroll: true,
                });
            }
            Slides.forEach((Slide, J) => {
                const Shown = J >= I && J < End,
                    Partial = HasPeek && J === End;
                Slide.hidden = !Shown && !Partial;
                if (Grouped || Fade) {
                    Slide.toggleAttribute("data-es-carousel-active", Shown);
                    Slide.toggleAttribute("data-es-carousel-partial", Partial);
                    const OriginalState = OldAttributes.get(Slide);
                    Slide.toggleAttribute("inert", !Shown || OriginalState.inert);
                    const Aria = !Shown ? "true" : OriginalState.aria;
                    if (Aria === null) Slide.removeAttribute("aria-hidden");
                    else Slide.setAttribute("aria-hidden", Aria);
                }
            });
            Prev.setAttribute("aria-disabled", String(Limit === 0 || (!Cycle && Index === 0)));
            Next.setAttribute("aria-disabled", String(Limit === 0 || (!Cycle && Index === Limit)));
            Indicators.forEach((B) => {
                const Target = Number(B.dataset.esCarouselGo);
                if (Grouped)
                    B.hidden =
                        Target > Limit ||
                        Original.get(B).some(([Name, Value]) => Name === "hidden" && Value !== null);
                if (Target === Index) B.setAttribute("aria-current", "true");
                else B.removeAttribute("aria-current");
            });
            if (Status) {
                const Slide = Slides[Index],
                    Label = Slide.getAttribute("aria-label") ?? Slide.dataset.esCarouselLabel ?? "";
                if (RichStatus) {
                    TitleOut.textContent = Slide.dataset.esCarouselTitle ?? Label;
                    DescriptionOut.textContent = Slide.dataset.esCarouselDescription ?? "";
                } else Status.textContent = Label;
            }
            if (ConfigurationObserver) Configure();
            return true;
        }
        function Delay() {
            const Value = Number(Slides[Index].dataset.esCarouselInterval ?? Interval);
            return Number.isFinite(Value) && Value >= 1000 ? Math.min(Value, 3600000) : Interval;
        }
        function Sync() {
            if (!Auto || Disposed) return;
            if (Timer !== null) {
                clearTimeout(Timer);
                Timer = null;
            }
            if (FinalIndex === 0 || (!Loop && Index === FinalIndex)) Playing = false;
            Root.setAttribute("data-es-carousel-playing", String(Playing));
            const Label = Playing ? PauseLabel : PlayLabel;
            if (Toggle.textContent !== Label) Toggle.textContent = Label;
            const Rotate = Playing && !Hovered && !FocusBlocked && InView && !document.hidden;
            Root.setAttribute("data-es-carousel-rotating", String(Rotate));
            if (Status) Status.setAttribute("aria-live", Rotate ? "off" : "polite");
            if (Rotate)
                Timer = setTimeout(() => {
                    Timer = null;
                    if (!Disposed) {
                        Select(Index + 1);
                        Sync();
                    }
                }, Delay());
        }
        function SetPlaying(Value) {
            if (!Auto || Disposed) return;
            Playing = Value;
            if (Value && !Loop && Index === FinalIndex) Select(0);
            Sync();
        }
        function Manual(IndexValue) {
            if (Auto) SetPlaying(false);
            Select(IndexValue);
            Sync();
        }
        const Click = (E) => {
            if (!(E.target instanceof Element)) return;
            const B = E.target.closest("button");
            if (!B || B.getAttribute("aria-disabled") === "true") return;
            if (Auto && B === Toggle) {
                FocusBlocked = false;
                SetPlaying(!Playing);
            } else if (B === Prev) Manual(Index - 1);
            else if (B === Next) Manual(Index + 1);
            else if (Indicators.includes(B)) Manual(Number(B.dataset.esCarouselGo));
        };
        const Key = (E) => {
            if (E.target !== Root && ![Prev, Next, ...Indicators].includes(E.target)) return;
            let Update;
            const Rtl = getComputedStyle(Root).direction === "rtl";
            switch (E.key) {
                case "ArrowRight":
                    Update = Index + (Rtl ? -1 : 1);
                    break;
                case "ArrowLeft":
                    Update = Index + (Rtl ? 1 : -1);
                    break;
                case "ArrowUp":
                    if (
                        !Indicators.includes(E.target) ||
                        !/(?:-start|-end)$/.test(Root.dataset.esCarouselPlacement ?? "")
                    )
                        return;
                    Update = Index - 1;
                    break;
                case "ArrowDown":
                    if (
                        !Indicators.includes(E.target) ||
                        !/(?:-start|-end)$/.test(Root.dataset.esCarouselPlacement ?? "")
                    )
                        return;
                    Update = Index + 1;
                    break;
                case "Home":
                    Update = 0;
                    break;
                case "End":
                    Update = FinalIndex;
                    break;
                default:
                    return;
            }
            E.preventDefault();
            Manual(Update);
        };
        const Enter = (E) => {
                if (E.pointerType !== "touch") {
                    Hovered = true;
                    Sync();
                }
            },
            Leave = () => {
                Hovered = false;
                Sync();
            };
        const FocusIn = (E) => {
                FocusBlocked = true;
                if (E.target !== Toggle) Playing = false;
                Sync();
            },
            FocusOut = (E) => {
                if (!Root.contains(E.relatedTarget)) {
                    FocusBlocked = false;
                    Sync();
                }
            },
            Visibility = () => Sync(),
            MotionChange = (E) => {
                if (E.matches) SetPlaying(false);
            };
        Root.setAttribute("data-es-carousel-ready", "");
        Controls.hidden = false;
        if (Settings) Settings.hidden = false;
        if (PlacementSelect) PlacementSelect.addEventListener("change", ChangePlacement);
        if (OpacityInput) OpacityInput.addEventListener("input", ChangeOpacity);
        if (TypeSelect) TypeSelect.addEventListener("change", ChangeType);
        if (Status) Status.hidden = false;
        Controls.addEventListener("click", Click);
        Root.addEventListener("keydown", Key);
        Select(Index);
        if (Settings) {
            Settings.addEventListener("change", SettingChange);
            Settings.addEventListener("input", SettingChange);
        }
        Configure();
        ConfigurationObserver = new MutationObserver(Configure);
        ConfigurationObserver.observe(Root, {
            attributes: true,
            attributeFilter: [
                "data-es-carousel-placement",
                "data-es-carousel-arrow-placement",
                "data-es-carousel-arrows",
                "data-es-carousel-indicators",
                "data-es-carousel-indicator-type",
                "data-es-carousel-caption-style",
                "data-es-carousel-caption-placement",
                "data-es-carousel-opacity-mode",
            ],
        });
        const Viewport = Own(".es-carousel__viewport")[0];
        if (Viewport && "ResizeObserver" in window) {
            PlacementObserver = new ResizeObserver((Entries) => {
                const R = Entries[0]?.contentRect;
                const Size = R ? R.width + "x" + R.height : "";
                if (Size !== LastViewportSize) {
                    LastViewportSize = Size;
                    Configure();
                }
            });
            PlacementObserver.observe(Viewport);
        }
        if (Auto) {
            Toggle.hidden = false;
            Root.addEventListener("pointerenter", Enter);
            Root.addEventListener("pointerleave", Leave);
            Root.addEventListener("focusin", FocusIn);
            Root.addEventListener("focusout", FocusOut);
            document.addEventListener("visibilitychange", Visibility);
            Motion.addEventListener("change", MotionChange);
            if ("IntersectionObserver" in window) {
                Observer = new IntersectionObserver((Entries) => {
                    InView = Entries[0]?.isIntersecting ?? false;
                    Sync();
                });
                Observer.observe(Root);
            }
            Sync();
        }
        const Dispose = () => {
            if (Disposed) return;
            Disposed = true;
            if (Timer !== null) clearTimeout(Timer);
            Observer?.disconnect();
            Controls.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Key);
            ConfigurationObserver?.disconnect();
            PlacementObserver?.disconnect();
            Settings?.removeEventListener("change", SettingChange);
            Settings?.removeEventListener("input", SettingChange);
            PlacementSelect?.removeEventListener("change", ChangePlacement);
            OpacityInput?.removeEventListener("input", ChangeOpacity);
            TypeSelect?.removeEventListener("change", ChangeType);
            if (Auto) {
                Root.removeEventListener("pointerenter", Enter);
                Root.removeEventListener("pointerleave", Leave);
                Root.removeEventListener("focusin", FocusIn);
                Root.removeEventListener("focusout", FocusOut);
                document.removeEventListener("visibilitychange", Visibility);
                Motion.removeEventListener("change", MotionChange);
            }
            for (const [El, Attrs] of Original)
                for (const [Name, Value] of Attrs) {
                    if (Value === null) El.removeAttribute(Name);
                    else El.setAttribute(Name, Value);
                }
            if (Status) {
                if (RichStatus) {
                    TitleOut.textContent = OriginalTitle;
                    DescriptionOut.textContent = OriginalDescription;
                } else Status.textContent = OriginalText;
            }
            if (Toggle) Toggle.textContent = ToggleText;
            for (const [El, Name, Value, Priority] of OriginalStyles)
                Value ? El.style.setProperty(Name, Value, Priority) : El.style.removeProperty(Name);
            RestoreShifts();
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.carousel = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-carousel]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.toast) return;
    const Initialized = new WeakMap(),
        TriggerStates = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Available = (Button) =>
        Button.isConnected &&
        !Button.closest("[hidden],[inert]") &&
        !Button.matches(":disabled,[aria-disabled=true]");
    const Restore = (ElementValue, Key, Value) => {
        if (Value === null) ElementValue.removeAttribute(Key);
        else ElementValue.setAttribute(Key, Value);
    };
    function RefreshAll() {
        const Buttons = Array.from(document.querySelectorAll("button[data-es-toast-show]"));
        for (const State of [...Registered]) {
            if (!State.toast.isConnected && State.wasConnected) {
                State.dispose();
                continue;
            }
            if (State.toast.isConnected) State.wasConnected = true;
            const Id = State.toast.id;
            State.refresh(
                State.toast.isConnected && Id && document.getElementById(Id) === State.toast
                    ? Buttons.filter((Button) => Button.dataset.esToastShow === Id)
                    : [],
            );
        }
    }
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver(RefreshAll);
            Observer.observe(document.documentElement, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["id", "data-es-toast-show"],
            });
        }
        RefreshAll();
    }
    function Unregister(State) {
        Registered.delete(State);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Connects notifications and their dismissal lifecycle.
     * [FR] Relie les notifications et leur cycle de fermeture.
     */
    function Init(Toast) {
        if (!(Toast instanceof HTMLElement)) throw new TypeError("Expected toast element.");
        if (Initialized.has(Toast)) return Initialized.get(Toast).dispose;
        const Message = Toast.querySelector("[data-es-toast-message]");
        const Live = document.getElementById(Toast.dataset.esToastLive ?? "");
        const Requested = Number(Toast.dataset.esToastDuration),
            Auto = Number.isFinite(Requested) && Requested > 0;
        const Duration = Auto ? Math.min(2147483647, Math.max(5000, Requested)) : 5000;
        const Owned = new Set(),
            Owner = {},
            InitialHidden = Toast.getAttribute("hidden");
        const Release = (Button) => {
            const State = TriggerStates.get(Button);
            if (State?.owner === Owner) {
                for (const [Key, Value] of State.baseline) Restore(Button, Key, Value);
                TriggerStates.delete(Button);
            }
            Owned.delete(Button);
        };
        function Refresh(Buttons) {
            const Eligible = new Set(Buttons);
            for (const Button of Owned) if (!Eligible.has(Button)) Release(Button);
            for (const Button of Eligible) {
                const Previous = TriggerStates.get(Button),
                    Baseline =
                        Previous?.baseline ??
                        ["hidden", "aria-controls"].map((Key) => [Key, Button.getAttribute(Key)]);
                TriggerStates.set(Button, {
                    owner: Owner,
                    baseline: Baseline,
                });
                Owned.add(Button);
                Button.hidden = false;
                Button.setAttribute("aria-controls", Toast.id);
            }
        }
        let Timer,
            Frame,
            Remaining = Duration,
            Started = 0,
            Trigger = null,
            Hover = false,
            Focus = false,
            Active = true;
        const CancelAnnouncement = () => {
            if (Frame !== undefined) {
                cancelAnimationFrame(Frame);
                Frame = undefined;
            }
        };
        const Stop = () => {
            if (Timer !== undefined) {
                clearTimeout(Timer);
                Timer = undefined;
                Remaining = Math.max(0, Remaining - (Date.now() - Started));
            }
        };
        const Schedule = () => {
            if (
                Active &&
                Auto &&
                !Hover &&
                !Focus &&
                !Toast.hidden &&
                Toast.isConnected &&
                !document.hidden
            ) {
                Stop();
                Started = Date.now();
                Timer = setTimeout(CloseValue, Remaining);
            }
        };
        function CloseValue() {
            if (!Active) return;
            Stop();
            CancelAnnouncement();
            const Destination =
                Toast.contains(document.activeElement) && Trigger && Available(Trigger) ? Trigger : null;
            Toast.hidden = true;
            Hover = false;
            Focus = false;
            Trigger = null;
            Destination?.focus({
                preventScroll: true,
            });
        }
        function ShowValue(Source) {
            if (!Active) return;
            Stop();
            CancelAnnouncement();
            Trigger =
                Source instanceof HTMLElement
                    ? Source
                    : document.activeElement instanceof HTMLElement && !Toast.contains(document.activeElement)
                      ? document.activeElement
                      : null;
            Remaining = Duration;
            Toast.hidden = false;
            // Hiding a hovered toast need not dispatch a pointerleave event.
            Hover = Toast.matches(":hover");
            Focus = Toast.contains(document.activeElement);
            if (Live && Message) {
                Live.textContent = "";
                Frame = requestAnimationFrame(() => {
                    Frame = undefined;
                    if (Active && !Toast.hidden && Toast.isConnected && Live.isConnected)
                        Live.textContent = Message.textContent;
                });
            }
            Schedule();
        }
        const Click = (E) => {
            const Button = E.target instanceof Element ? E.target.closest("button") : null;
            if (!Button || !Available(Button) || !Toast.isConnected) return;
            if (
                Toast.id &&
                document.getElementById(Toast.id) === Toast &&
                Button.dataset.esToastShow === Toast.id
            ) {
                ShowValue(Button);
            } else if (Toast.contains(Button) && Button.hasAttribute("data-es-toast-close")) CloseValue();
        };
        const Enter = () => {
                Hover = true;
                Stop();
            },
            Leave = () => {
                Hover = false;
                Schedule();
            };
        const FocusIn = () => {
                Focus = true;
                Stop();
            },
            FocusOut = (E) => {
                if (!Toast.contains(E.relatedTarget)) {
                    Focus = false;
                    Schedule();
                }
            };
        const Visibility = () => {
            if (document.hidden) Stop();
            else Schedule();
        };
        document.addEventListener("visibilitychange", Visibility);
        document.addEventListener("click", Click);
        Toast.addEventListener("pointerenter", Enter);
        Toast.addEventListener("pointerleave", Leave);
        Toast.addEventListener("focusin", FocusIn);
        Toast.addEventListener("focusout", FocusOut);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Stop();
            CancelAnnouncement();
            Unregister(Record);
            Restore(Toast, "hidden", InitialHidden);
            for (const Button of Owned) Release(Button);
            document.removeEventListener("click", Click);
            document.removeEventListener("visibilitychange", Visibility);
            Toast.removeEventListener("pointerenter", Enter);
            Toast.removeEventListener("pointerleave", Leave);
            Toast.removeEventListener("focusin", FocusIn);
            Toast.removeEventListener("focusout", FocusOut);
            Initialized.delete(Toast);
        };
        const Record = {
            toast: Toast,
            wasConnected: Toast.isConnected,
            dispose: Dispose,
            show: ShowValue,
            close: CloseValue,
            refresh: Refresh,
        };
        Initialized.set(Toast, Record);
        Register(Record);
        return Dispose;
    }
    /**
     * [EN] Shows the configured notification.
     * [FR] Affiche la notification configurée.
     */
    function Show(Toast, Source) {
        Init(Toast);
        Initialized.get(Toast).show(Source);
    }
    /**
     * [EN] Closes the configured notification.
     * [FR] Ferme la notification configurée.
     */
    function Close(Toast) {
        Init(Toast);
        Initialized.get(Toast).close();
    }
    Ns.toast = Object.freeze({
        init: Init,
        show: Show,
        close: Close,
    });
    const Boot = () => document.querySelectorAll("[data-es-toast]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.accordion) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects accordion sections and native disclosures.
     * [FR] Relie les sections d’accordéon et les ouvertures natives.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected accordion.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Panels = () => Array.from(Root.children).filter((El) => El instanceof HTMLDetailsElement);
        const Summaries = () =>
            Panels()
                .map((El) => El.querySelector(":scope > summary"))
                .filter(
                    (E) =>
                        E &&
                        E.tabIndex >= 0 &&
                        !E.closest('[hidden],[inert],[aria-disabled="true"]') &&
                        E.getClientRects().length &&
                        getComputedStyle(E).visibility === "visible",
                );
        const Single = () => Root.dataset.esAccordion === "single";
        let Active = true;
        const FocusedPanel = (Focus) => Panels().find((El) => El.contains(Focus));
        function RepairFocus(Focus) {
            const Panel = FocusedPanel(Focus);
            if (!Active || !Panel || Panel.open) return;
            const Summary = Panel.querySelector(":scope > summary");
            if (!Summary || Summary.contains(Focus)) return;
            const Candidates = Summaries();
            const Target = Candidates.includes(Summary)
                ? Summary
                : (Candidates.find((El) => El.parentElement.open) ?? Candidates[0]);
            if (Target && (document.activeElement === Focus || document.activeElement === document.body))
                Target.focus();
        }
        function CloseOthers(Chosen) {
            if (!Chosen) return;
            for (const Panel of Panels()) {
                if (!Active || !Single()) break;
                if (Panel !== Chosen && Panel.open) Panel.open = false;
            }
        }
        const PreferredOpen = (Focus) => {
            const Open = Panels().filter((El) => El.open);
            return Open.find((El) => El.contains(Focus)) ?? Open[0];
        };
        // The native toggle event is deferred; the last open mutation in a batch
        // represents the latest selection, not the first toggle event delivered.
        const Observer = new MutationObserver((Records) => {
            if (!Active) return;
            const Focus = document.activeElement;
            if (Single()) {
                let Chosen = null;
                for (let I = Records.length - 1; I >= 0 && !Chosen; I--) {
                    const R = Records[I];
                    if (
                        R.type === "attributes" &&
                        R.attributeName === "open" &&
                        R.oldValue === null &&
                        R.target instanceof HTMLDetailsElement &&
                        R.target.parentElement === Root &&
                        R.target.open
                    )
                        Chosen = R.target;
                    else if (R.type === "childList" && R.target === Root)
                        Chosen = [...R.addedNodes]
                            .reverse()
                            .find(
                                (E) => E instanceof HTMLDetailsElement && E.parentElement === Root && E.open,
                            );
                }
                if (
                    !Chosen &&
                    Records.some((R) => R.target === Root && R.attributeName === "data-es-accordion")
                )
                    Chosen = PreferredOpen(Focus);
                CloseOthers(Chosen);
            }
            // This also covers native name-group closure and explicit programmatic closure.
            RepairFocus(Focus);
        });
        const Key = (E) => {
            if (!Active || E.defaultPrevented) return;
            const Items = Summaries(),
                Index = Items.indexOf(E.target);
            if (Index < 0) return;
            const Next = {
                ArrowDown: (Index + 1) % Items.length,
                ArrowUp: (Index + Items.length - 1) % Items.length,
                Home: 0,
                End: Items.length - 1,
            }[E.key];
            if (Next === undefined) return;
            E.preventDefault();
            Items[Next].focus();
        };
        if (Single()) {
            const Focus = document.activeElement;
            CloseOthers(PreferredOpen(Focus));
            RepairFocus(Focus);
        }
        Observer.observe(Root, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["open", "data-es-accordion"],
            attributeOldValue: true,
        });
        Root.addEventListener("keydown", Key);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("keydown", Key);
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.accordion = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-accordion]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.stepper) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects step navigation and validation.
     * [FR] Relie la navigation et la validation par étapes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected stepper.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Pages = Array.from(Root.querySelectorAll(":scope > [data-es-step]"));
        const Marks = Array.from(Root.querySelectorAll(":scope > .es-stepper__steps > li"));
        if (!Pages.length || Marks.length !== Pages.length) return () => {};
        const Next = Root.querySelector(":scope > .es-stepper__actions [data-es-step-next]");
        const Prev = Root.querySelector(":scope > .es-stepper__actions [data-es-step-prev]");
        const Complete = Root.querySelector(":scope > .es-stepper__actions [data-es-step-complete]");
        if (!Next || !Prev) return () => {};
        let Current = 0,
            Active = true,
            InvalidTimer = null;
        const ResetTimers = new Set(),
            Original = new Map();
        function Remember(El, Attrs) {
            if (El && !Original.has(El))
                Original.set(
                    El,
                    Attrs.map((N) => [N, El.getAttribute(N)]),
                );
        }
        Remember(Root, ["data-es-stepper-ready"]);
        Pages.forEach((Page) => Remember(Page, ["hidden"]));
        Marks.forEach((Mark) => Remember(Mark, ["aria-current", "data-es-step-completed"]));
        [Next, Prev, Complete].forEach((Action) => Remember(Action, ["hidden"]));
        const GeneratedTabindex = new Set();
        const Valid = () =>
            Array.from(Pages[Current].querySelectorAll("input,select,textarea")).every(
                (El) => Active && (!El.willValidate || El.reportValidity()),
            );
        function Render(Focus, Recover = false) {
            if (!Active) return;
            const PreviousFocus = document.activeElement;
            Pages.forEach((Page, I) => {
                Page.hidden = I !== Current;
            });
            Marks.forEach((Mark, I) => {
                if (I === Current) Mark.setAttribute("aria-current", "step");
                else Mark.removeAttribute("aria-current");
                Mark.toggleAttribute("data-es-step-completed", I < Current);
            });
            if (Root.classList.contains("es-stepper--scroll")) {
                const Strip = Marks[Current].parentElement,
                    Mark = Marks[Current].getBoundingClientRect(),
                    Box = Strip.getBoundingClientRect();
                const Shift =
                    Mark.left < Box.left
                        ? Mark.left - Box.left
                        : Mark.right > Box.right
                          ? Mark.right - Box.right
                          : 0;
                if (Shift)
                    Strip.scrollBy({
                        left: Shift,
                        behavior: "instant",
                    });
            }
            Prev.hidden = Current === 0;
            Next.hidden = Current === Pages.length - 1;
            if (Complete) Complete.hidden = Current !== Pages.length - 1;
            const HiddenFocus =
                Recover &&
                PreviousFocus instanceof Element &&
                (Pages.some((Page, I) => I !== Current && Page.contains(PreviousFocus)) ||
                    [Next, Prev, Complete].some(
                        (Action) => Action?.hidden && Action.contains(PreviousFocus),
                    ));
            if (
                Focus ||
                (HiddenFocus &&
                    (document.activeElement === PreviousFocus || document.activeElement === document.body))
            ) {
                const Heading = Pages[Current].querySelector("h2,h3,h4,legend") ?? Pages[Current];
                if (!Heading.hasAttribute("tabindex")) {
                    GeneratedTabindex.add(Heading);
                    Heading.tabIndex = -1;
                }
                Heading.focus();
            }
            // Focusing a heading can synchronously invoke application teardown.
            if (Active)
                Root.dispatchEvent(
                    new CustomEvent("es:stepchange", {
                        detail: {
                            index: Current,
                        },
                        bubbles: true,
                    }),
                );
        }
        const Unavailable = (Control) =>
            Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
        function Forward(Event) {
            if (Event?.defaultPrevented) return;
            if (!Active || Unavailable(Next) || Current >= Pages.length - 1) return;
            const From = Current;
            if (Valid() && Active && Current === From) {
                Current++;
                Render(true);
            }
        }
        function Backward(Event) {
            if (Active && !Event?.defaultPrevented && !Unavailable(Prev) && Current > 0) {
                Current--;
                Render(true);
            }
        }
        function Finish(Event) {
            if (!Active || Event.defaultPrevented) return;
            if (Current === Pages.length - 1 && !Unavailable(Complete)) return;
            // The browser's implicit submission activates even a hidden default
            // submit button. Consume that click rather than submit an earlier step.
            Event.preventDefault();
            Event.stopImmediatePropagation();
            if (
                Current < Pages.length - 1 &&
                Event.isTrusted &&
                Event.detail === 0 &&
                Pages[Current].contains(document.activeElement) &&
                !Complete.matches(":disabled") &&
                !Complete.closest('[inert],[aria-disabled="true"]')
            )
                Forward();
        }
        const Form = Root.closest("form");
        function Invalid(E) {
            if (!Active || InvalidTimer !== null) return;
            const Index = Pages.findIndex((Page) => Page.contains(E.target));
            if (Index < 0) return;
            // Native validation dispatches one invalid event per failing field in a
            // single attempt. Keep the first erroneous step visible for native focus.
            InvalidTimer = setTimeout(() => {
                InvalidTimer = null;
            }, 0);
            if (Index !== Current) {
                Current = Index;
                Render(false);
            }
        }
        function Reset(Event) {
            // A later listener may cancel reset; wait until dispatch has finished.
            const Id = setTimeout(() => {
                ResetTimers.delete(Id);
                if (Active && !Event.defaultPrevented) {
                    Current = 0;
                    Render(false, true);
                }
            }, 0);
            ResetTimers.add(Id);
        }
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            if (InvalidTimer !== null) clearTimeout(InvalidTimer);
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            Next.removeEventListener("click", Forward);
            Prev.removeEventListener("click", Backward);
            Complete?.removeEventListener("click", Finish, true);
            Form?.removeEventListener("invalid", Invalid, true);
            Form?.removeEventListener("reset", Reset);
            Original.forEach((Attrs, El) =>
                Attrs.forEach(([N, V]) => (V === null ? El.removeAttribute(N) : El.setAttribute(N, V))),
            );
            GeneratedTabindex.forEach((Heading) => Heading.removeAttribute("tabindex"));
            Initialized.delete(Root);
        };
        Next.addEventListener("click", Forward);
        Prev.addEventListener("click", Backward);
        Complete?.addEventListener("click", Finish, true);
        Form?.addEventListener("invalid", Invalid, true);
        Form?.addEventListener("reset", Reset);
        // Register the instance before the initial stepchange can call init again.
        Initialized.set(Root, Dispose);
        Root.setAttribute("data-es-stepper-ready", "");
        Render(false);
        return Dispose;
    }
    Ns.stepper = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-stepper]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.selectsearch) return;
    const Initialized = new WeakMap();
    const OptionStates = new WeakMap();
    const Normalize = (Text) =>
        Text.normalize("NFD")
            .replace(/\p{Diacritic}/gu, "")
            .toLocaleLowerCase()
            .trim();
    /**
     * [EN] Filters the choices of an existing native select.
     * [FR] Filtre les choix d’une liste native existante.
     */
    function Init(Search) {
        if (!(Search instanceof HTMLInputElement) || Search.type !== "search")
            throw new TypeError("Expected search input.");
        if (Initialized.has(Search)) return Initialized.get(Search);
        const Select = document.getElementById(Search.dataset.esSelectSearch ?? "");
        if (!(Select instanceof HTMLSelectElement) || (Select.size < 2 && !Select.multiple)) return () => {};
        const Original = new Set(),
            Owner = {};
        const PreviousHidden = Search.hidden,
            PreviousControls = Search.getAttribute("aria-controls"),
            Forms = new Set([Search.form, Select.form].filter(Boolean));
        let Active = true;
        const Release = (Option) => {
            const Record = OptionStates.get(Option);
            if (Record?.owner === Owner) {
                Option.hidden = Record.hidden;
                OptionStates.delete(Option);
            }
            Original.delete(Option);
        };
        const Update = () => {
            if (!Active) return;
            const Query = Normalize(Search.value),
                Current = new Set(Select.options);
            for (const Option of Original) if (!Current.has(Option)) Release(Option);
            for (const Option of Current) {
                let Record = OptionStates.get(Option);
                // When an option moves, the new owner inherits its authored visibility,
                // never the temporary visibility written by the previous filter.
                if (Record?.owner !== Owner) {
                    Record = {
                        owner: Owner,
                        hidden: Record?.hidden ?? Option.hidden,
                    };
                    OptionStates.set(Option, Record);
                }
                Original.add(Option);
                const Hidden =
                    Record.hidden ||
                    (!Option.selected && Query !== "" && !Normalize(Option.label).includes(Query));
                if (Option.hidden !== Hidden) Option.hidden = Hidden;
            }
        };
        const Reset = () => queueMicrotask(Update);
        Search.hidden = false;
        Search.setAttribute("aria-controls", Select.id);
        Search.addEventListener("input", Update);
        Select.addEventListener("change", Update);
        Forms.forEach((Form) => Form.addEventListener("reset", Reset));
        const Observer = new MutationObserver(Update);
        // Ignore hidden, which is an output of the filter rather than an input.
        Observer.observe(Select, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["label", "selected"],
        });
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Search.removeEventListener("input", Update);
            Select.removeEventListener("change", Update);
            Forms.forEach((Form) => Form.removeEventListener("reset", Reset));
            for (const Option of Original) Release(Option);
            Search.hidden = PreviousHidden;
            PreviousControls === null
                ? Search.removeAttribute("aria-controls")
                : Search.setAttribute("aria-controls", PreviousControls);
            Initialized.delete(Search);
        };
        Initialized.set(Search, Dispose);
        return Dispose;
    }
    Ns.selectsearch = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("input[type=search][data-es-select-search]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.dropzone) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects file selection and drop interactions.
     * [FR] Relie la sélection et le dépôt de fichiers.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected file drop zone.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Owns = (E) =>
            E instanceof Element &&
            Root.contains(E) &&
            (E.closest("[data-es-dropzone]") === Root || !E.closest("[data-es-dropzone]"));
        const Own = (Selector) => [...Root.querySelectorAll(Selector)].find(Owns);
        const Input = Own("input[type=file]"),
            Output = Own("[data-es-dropzone-files]");
        if (!Input) return () => {};
        const ErrorValue = Own("[data-es-dropzone-error]"),
            Form = Input.form,
            OldOutput = Output?.textContent,
            OldError = ErrorValue?.hidden,
            OldDrag = Root.getAttribute("data-es-dragover");
        let Active = true;
        const Belongs = () => Active && Owns(Input) && Input.type === "file";
        const Disabled = () => Input.matches(":disabled");
        const Reject = (FilesValue) => {
            if (!Belongs()) return;
            if (ErrorValue && Owns(ErrorValue)) ErrorValue.hidden = false;
            Root.dispatchEvent(
                new CustomEvent("es:filerejected", {
                    bubbles: true,
                    detail: {
                        files: FilesValue,
                    },
                }),
            );
        };
        const Files = (E) => E.dataTransfer?.types?.includes("Files");
        const Accepts = (File) => {
            const Rules = Input.accept
                .split(",")
                .map((X) => X.trim().toLowerCase())
                .filter(Boolean);
            return (
                !Rules.length ||
                Rules.some((Rule) =>
                    Rule.startsWith(".")
                        ? File.name.toLowerCase().endsWith(Rule)
                        : Rule.endsWith("/*")
                          ? File.type.toLowerCase().startsWith(Rule.slice(0, -1))
                          : File.type.toLowerCase() === Rule,
                )
            );
        };
        const Update = () => {
            if (!Belongs()) return;
            if (ErrorValue && Owns(ErrorValue)) ErrorValue.hidden = true;
            if (Output && Owns(Output))
                Output.textContent = Array.from(Input.files ?? [], (File) => File.name).join(", ");
        };
        const Over = (E) => {
            if (!Active || !Files(E)) return;
            if (!Belongs() || !Owns(E.target)) {
                Root.removeAttribute("data-es-dragover");
                return;
            }
            E.preventDefault();
            E.dataTransfer.dropEffect = Disabled() ? "none" : "copy";
            Root.toggleAttribute("data-es-dragover", !Disabled());
        };
        const Leave = (E) => {
            if (!Owns(E.relatedTarget)) Root.removeAttribute("data-es-dragover");
        };
        const Drop = (E) => {
            if (!Belongs() || !Owns(E.target) || !Files(E)) return;
            E.preventDefault();
            Root.removeAttribute("data-es-dragover");
            if (Disabled()) return;
            const Dropped = Array.from(E.dataTransfer.files);
            if (
                !Dropped.length ||
                Dropped.some((File) => !Accepts(File)) ||
                (!Input.multiple && Dropped.length > 1)
            ) {
                Reject(Dropped);
                return;
            }
            try {
                const Dt = new DataTransfer();
                Dropped.forEach((File) => Dt.items.add(File));
                Input.files = Dt.files;
            } catch {
                Reject(Dropped);
                return;
            }
            if (!Belongs()) return;
            const Connected = Root.isConnected;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            // A synchronous application listener can dispose or replace this
            // instance, move its control, or remove the zone. Keep FileList native
            // but never send a second event from a no-longer-owning instance.
            if (!Belongs() || (Connected && !Root.isConnected)) return;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
        };
        const Reset = (E) =>
            queueMicrotask(() => {
                if (!E.defaultPrevented && Input.form === Form) Update();
            });
        Root.addEventListener("dragover", Over);
        Root.addEventListener("dragleave", Leave);
        Root.addEventListener("drop", Drop);
        Input.addEventListener("change", Update);
        Form?.addEventListener("reset", Reset);
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Root.removeEventListener("dragover", Over);
            Root.removeEventListener("dragleave", Leave);
            Root.removeEventListener("drop", Drop);
            Input.removeEventListener("change", Update);
            Form?.removeEventListener("reset", Reset);
            OldDrag === null
                ? Root.removeAttribute("data-es-dragover")
                : Root.setAttribute("data-es-dragover", OldDrag);
            if (Output && Owns(Output)) Output.textContent = OldOutput;
            if (ErrorValue && Owns(ErrorValue)) ErrorValue.hidden = OldError;
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.dropzone = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-dropzone]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.daterange) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Synchronizes bounds of a native date range.
     * [FR] Synchronise les bornes d’une plage de dates native.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected date range.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].find(
                (E) => E.closest("[data-es-date-range]") === Root || !E.closest("[data-es-date-range]"),
            );
        const Start = Own("input[type=date][data-es-date-start]"),
            End = Own("input[type=date][data-es-date-end]");
        if (!Start || !End) return () => {};
        const StartMax = Start.getAttribute("max"),
            EndMin = End.getAttribute("min"),
            Forms = new Set([Start.form, End.form].filter(Boolean));
        let Active = true;
        const Restore = (Input, Attr, Value) =>
            Value === null ? Input.removeAttribute(Attr) : Input.setAttribute(Attr, Value);
        const Probe = Root.ownerDocument.createElement("input");
        Probe.type = "date";
        const DateKey = (Value) => {
            // Let the browser reject invalid authored dates, then compare their
            // numeric calendar parts without assuming a four-digit year.
            Probe.value = Value ?? "";
            if (!Probe.value) return null;
            const [Year, Month, Day] = Probe.value.split("-").map((Part) => BigInt(Part));
            return Year * 10000n + Month * 100n + Day;
        };
        const Bound = (Authored, Value, Lower) => {
            const Actual = DateKey(Value);
            if (Actual === null) return Authored;
            const Baseline = DateKey(Authored);
            if (Baseline === null) return Value;
            return (Lower ? Actual > Baseline : Actual < Baseline) ? Value : Authored;
        };
        const Update = () => {
            if (!Active) return;
            Restore(End, "min", Bound(EndMin, Start.value, true));
            Restore(Start, "max", Bound(StartMax, End.value, false));
        };
        const Reset = () => queueMicrotask(Update);
        for (const Input of [Start, End]) {
            Input.addEventListener("input", Update);
            Input.addEventListener("change", Update);
        }
        Forms.forEach((Form) => Form.addEventListener("reset", Reset));
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            for (const Input of [Start, End]) {
                Input.removeEventListener("input", Update);
                Input.removeEventListener("change", Update);
            }
            Forms.forEach((Form) => Form.removeEventListener("reset", Reset));
            Restore(Start, "max", StartMax);
            Restore(End, "min", EndMin);
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.daterange = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-date-range]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.chip) return;
    const Initialized = new WeakMap();
    const GroupSelector = "[data-es-chip-group]";
    const ChipSelector = "[data-es-chip]";
    const ButtonSelector = "button[data-es-chip-remove]";
    const Belongs = (ElementValue, Group) => ElementValue.closest(GroupSelector) === Group;
    const Focusable = (ElementValue) =>
        ElementValue instanceof HTMLElement &&
        ElementValue.isConnected &&
        !ElementValue.closest("[hidden],[inert]") &&
        !ElementValue.matches(":disabled") &&
        ElementValue.getClientRects().length > 0;
    /**
     * [EN] Connects removable and selectable chips.
     * [FR] Relie les puces supprimables et sélectionnables.
     */
    function Init(Group) {
        if (!(Group instanceof HTMLElement) || !Group.matches(GroupSelector))
            throw new TypeError("Expected chip group.");
        if (Initialized.has(Group)) return Initialized.get(Group);
        const PreviousTabIndex = Group.getAttribute("tabindex");
        if (PreviousTabIndex === null) Group.setAttribute("tabindex", "-1");
        const OriginalButtons = new Map();
        let Active = true;
        const ChipButtons = () =>
            Array.from(Group.querySelectorAll(ButtonSelector)).filter(
                (Button) => Belongs(Button, Group) && Button.closest(ChipSelector),
            );
        // Hidden controls preserve a useful, static fallback without JavaScript.
        const Reveal = () => {
            if (!Active) return;
            for (const [Button] of OriginalButtons)
                if (!Group.contains(Button)) OriginalButtons.delete(Button);
            for (const Button of ChipButtons()) {
                if (!OriginalButtons.has(Button)) OriginalButtons.set(Button, Button.hidden);
                Button.hidden = false;
            }
        };
        const Observer = new MutationObserver(Reveal);
        Observer.observe(Group, {
            childList: true,
            subtree: true,
        });
        Reveal();
        const FocusCandidates = (Chip) => {
            return Array.from(
                Chip.querySelectorAll(ButtonSelector + ", input, button, a[href], [tabindex]"),
            ).filter((E) => E.closest(ChipSelector) === Chip && Focusable(E) && E.tabIndex >= 0);
        };
        function Click(Event) {
            const Button = Event.target instanceof Element ? Event.target.closest(ButtonSelector) : null;
            if (
                !Active ||
                !Button ||
                !Group.contains(Button) ||
                !Belongs(Button, Group) ||
                Button.matches(":disabled")
            )
                return;
            const Chip = Button.closest(ChipSelector);
            if (!Chip || !Group.contains(Chip) || !Belongs(Chip, Group)) return;
            Event.preventDefault();
            const Detail = {
                chip: Chip,
                group: Group,
                value: Chip.dataset.esChipValue ?? null,
            };
            if (
                !Chip.dispatchEvent(
                    new CustomEvent("enderstyle:chip-before-remove", {
                        bubbles: true,
                        cancelable: true,
                        detail: Detail,
                    }),
                )
            )
                return;
            if (
                !Active ||
                !Chip.isConnected ||
                !Group.contains(Chip) ||
                !Belongs(Chip, Group) ||
                !Chip.contains(Button) ||
                !Belongs(Button, Group) ||
                Button.matches(":disabled")
            )
                return;
            const Focused = Chip.contains(document.activeElement);
            const Chips = Array.from(Group.querySelectorAll(ChipSelector)).filter((Item) =>
                Belongs(Item, Group),
            );
            const Index = Chips.indexOf(Chip);
            const Following = Chips.slice(Index + 1);
            const Preceding = Chips.slice(0, Index).reverse();
            const Candidates = [...Following, ...Preceding].flatMap(FocusCandidates);
            Chip.remove();
            if (!Active) return;
            // Do not steal focus deliberately transferred by a removal or focus callback.
            const LostFocus = () =>
                !document.activeElement ||
                document.activeElement === document.body ||
                document.activeElement === document.documentElement;
            if (Focused && LostFocus()) {
                for (const Candidate of Candidates) {
                    if (!Focusable(Candidate) || !Belongs(Candidate, Group)) continue;
                    Candidate.focus({
                        preventScroll: true,
                    });
                    if (!Active) return;
                    if (!LostFocus()) break;
                }
                if (LostFocus())
                    Group.focus({
                        preventScroll: true,
                    });
            }
            if (!Active) return;
            Group.dispatchEvent(
                new CustomEvent("enderstyle:chip-removed", {
                    bubbles: true,
                    detail: Detail,
                }),
            );
        }
        Group.addEventListener("click", Click);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Group.removeEventListener("click", Click);
            for (const [Button, Hidden] of OriginalButtons)
                if (Button.isConnected && Belongs(Button, Group)) Button.hidden = Hidden;
            PreviousTabIndex === null
                ? Group.removeAttribute("tabindex")
                : Group.setAttribute("tabindex", PreviousTabIndex);
            Initialized.delete(Group);
        };
        Initialized.set(Group, Dispose);
        return Dispose;
    }
    Ns.chip = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll(GroupSelector).forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.password) return;
    const Initialized = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Unavailable = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (!Entry.root.isConnected && Entry.wasConnected) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.root.isConnected) Entry.wasConnected = true;
                    const Controls = Entry.controls;
                    const Relevant = Records.some((Record) => {
                        if (Controls.some((Control) => Record.target.contains(Control))) return true;
                        return (
                            Record.type === "childList" &&
                            [...Record.addedNodes, ...Record.removedNodes].some((Node) =>
                                Controls.some((Control) => Node.contains(Control)),
                            )
                        );
                    });
                    if (Relevant) Entry.update();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["disabled", "hidden", "inert", "aria-disabled", "value", "form", "id"],
            });
        }
    }
    function Unregister(State) {
        Registered.delete(State);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    // Small, intentionally conservative local estimate. It is not a security
    // guarantee or a substitute for server-side password policy and breach checks.
    function Score(Value) {
        const Characters = Array.from(Value);
        const Length = Characters.length;
        if (!Length) return 0;
        const Unique = new Set(Characters).size;
        const Variety = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}\s]/u].filter((Pattern) =>
            Pattern.test(Value),
        ).length;
        if (Length < 8 || Unique < 4) return 1;
        if (Length >= 16 && Unique >= 8) return 4;
        if (Length >= 12 && Unique >= 6) return 3;
        if (Length >= 10 && Unique >= 5 && Variety >= 2) return 3;
        return 2;
    }
    const Restore = (Element, Attribute, Value) =>
        Value === null ? Element.removeAttribute(Attribute) : Element.setAttribute(Attribute, Value);
    /**
     * [EN] Connects password visibility and optional feedback.
     * [FR] Relie la visibilité du mot de passe et les indications facultatives.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected password field.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        // A nested password widget owns its own native controls and feedback.
        const AllOwn = (Selector, Container = Root) =>
            Array.from(Container.querySelectorAll(Selector)).filter(
                (Element) => Element.closest("[data-es-password]") === Root,
            );
        const Own = (Selector, Container = Root) => AllOwn(Selector, Container)[0];
        const Input = Own("input[type=password]");
        if (!(Input instanceof HTMLInputElement)) return () => {};
        const Toggle = Own("button[data-es-password-toggle]");
        const CanToggle =
            Toggle instanceof HTMLButtonElement &&
            Toggle.type === "button" &&
            !!Toggle.dataset.esPasswordShowLabel?.trim() &&
            !!Toggle.dataset.esPasswordHideLabel?.trim();
        const ShowNodes = CanToggle ? AllOwn("[data-es-password-show]", Toggle) : [];
        const HideNodes = CanToggle ? AllOwn("[data-es-password-hide]", Toggle) : [];
        const Strength = Own("[data-es-password-strength]"),
            Meter = Strength ? Own("meter", Strength) : undefined,
            Status = Strength ? Own("[data-es-password-status]", Strength) : undefined;
        const CanEstimate = Strength instanceof HTMLElement && Meter instanceof HTMLMeterElement;
        const Labels = Status
            ? ["empty", "weak", "fair", "good", "strong"].map((Key) =>
                  Status.getAttribute("data-es-password-" + Key),
              )
            : null;
        const HasLabels = Labels?.every((Label) => Label !== null);
        const PreviousToggle = CanToggle
            ? {
                  hidden: Toggle.hidden,
                  disabled: Toggle.disabled,
                  label: Toggle.getAttribute("aria-label"),
                  controls: Toggle.getAttribute("aria-controls"),
                  nodes: [...ShowNodes, ...HideNodes].map((E) => [E, E.hidden]),
              }
            : null;
        const PreviousStrength = CanEstimate
            ? {
                  hidden: Strength.hidden,
                  level: Strength.getAttribute("data-es-password-level"),
                  attributes: ["min", "max", "value", "low", "high", "optimum"].map((Name) => [
                      Name,
                      Meter.getAttribute(Name),
                  ]),
                  status: Status?.textContent,
              }
            : null;
        let Active = true,
            ImposedDisabled = false;
        function SetVisible(Visible, Teardown = false) {
            const Selection = [Input.selectionStart, Input.selectionEnd, Input.selectionDirection];
            const Focused = document.activeElement === Input;
            Input.type = Visible ? "text" : "password";
            if (Focused && document.activeElement !== Input)
                Input.focus({
                    preventScroll: true,
                });
            if (!Active && !Teardown) return;
            if (Selection[0] !== null && Selection[1] !== null)
                Input.setSelectionRange(Selection[0], Selection[1], Selection[2] ?? "none");
            if (CanToggle) {
                Toggle.setAttribute(
                    "aria-label",
                    Visible ? Toggle.dataset.esPasswordHideLabel : Toggle.dataset.esPasswordShowLabel,
                );
                ShowNodes.forEach((Node) => {
                    Node.hidden = Visible;
                });
                HideNodes.forEach((Node) => {
                    Node.hidden = !Visible;
                });
            }
        }
        function Update() {
            if (!Active) return;
            if (CanToggle) {
                if (Input.matches(":disabled")) {
                    if (!Toggle.disabled) {
                        Toggle.disabled = true;
                        ImposedDisabled = true;
                    }
                } else if (ImposedDisabled) {
                    Toggle.disabled = false;
                    ImposedDisabled = false;
                }
                if ((Unavailable(Input) || Unavailable(Toggle)) && Input.type === "text") SetVisible(false);
            }
            if (CanEstimate) {
                const Level = Score(Input.value);
                Meter.value = Level;
                Strength.dataset.esPasswordLevel = String(Level);
                if (Status && HasLabels && Status.textContent !== Labels[Level])
                    Status.textContent = Labels[Level];
            }
        }
        const Click = (Event) => {
            if (
                Active &&
                !Event.defaultPrevented &&
                Root.isConnected &&
                !Unavailable(Input) &&
                !Unavailable(Toggle)
            )
                SetVisible(Input.type === "password");
        };
        // The form's default reset action follows the reset event. The mask is
        // restored immediately, then the meter is refreshed after the native reset.
        const Reset = (Event) => {
            if (Active && Event.target === Input.form) {
                SetVisible(false);
                setTimeout(Update, 0);
            }
        };
        if (CanToggle) {
            if (Input.id) Toggle.setAttribute("aria-controls", Input.id);
            SetVisible(false);
            Toggle.hidden = false;
            Toggle.addEventListener("click", Click);
        }
        if (CanEstimate) {
            Meter.min = 0;
            Meter.max = 4;
            Meter.low = 2;
            Meter.high = 3;
            Meter.optimum = 4;
            Strength.hidden = false;
        }
        Input.addEventListener("input", Update);
        Input.addEventListener("change", Update);
        document.addEventListener("reset", Reset, true);
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            SetVisible(false, true);
            Input.removeEventListener("input", Update);
            Input.removeEventListener("change", Update);
            document.removeEventListener("reset", Reset, true);
            if (CanToggle) {
                Toggle.removeEventListener("click", Click);
                Toggle.hidden = PreviousToggle.hidden;
                Toggle.disabled = PreviousToggle.disabled;
                Restore(Toggle, "aria-label", PreviousToggle.label);
                Restore(Toggle, "aria-controls", PreviousToggle.controls);
                PreviousToggle.nodes.forEach(([Node, Hidden]) => {
                    Node.hidden = Hidden;
                });
            }
            if (CanEstimate) {
                Strength.hidden = PreviousStrength.hidden;
                Restore(Strength, "data-es-password-level", PreviousStrength.level);
                for (const [Attribute, Value] of PreviousStrength.attributes)
                    Restore(Meter, Attribute, Value);
                if (Status) Status.textContent = PreviousStrength.status ?? "";
            }
            Initialized.delete(Root);
        };
        const Record = {
            root: Root,
            controls: CanToggle ? [Input, Toggle] : [Input],
            wasConnected: Root.isConnected,
            update: Update,
            dispose: Dispose,
        };
        Initialized.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.password = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-password]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.quantity) return;
    const Initialized = new WeakMap();
    const Restore = (E, N, V) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V));
    /**
     * [EN] Connects quantity controls and native number input.
     * [FR] Relie les contrôles de quantité et le champ numérique natif.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected quantity field.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Input = Root.querySelector(':scope > input[type="number"]');
        const Buttons = [...Root.querySelectorAll(":scope > button[data-es-quantity-step]")].filter(
            (B) => B.type === "button" && ["up", "down"].includes(B.dataset.esQuantityStep),
        );
        if (!(Input instanceof HTMLInputElement) || !Buttons.length) return () => {};
        const Previous = Buttons.map((B) => ({
            button: B,
            hidden: B.hidden,
            disabled: B.disabled,
            aria: B.getAttribute("aria-disabled"),
            controls: B.getAttribute("aria-controls"),
        }));
        const OriginalReady = Root.getAttribute("data-es-quantity-ready");
        const Form = Input.form;
        let Active = true;
        const Available = () => Input.type === "number" && Input.step.toLowerCase() !== "any";
        function Next(Direction) {
            // A detached native input uses exactly the same constraints and step base.
            // No custom floating-point rounding or duplicate form validation.
            if (Input.readOnly || Input.matches(":disabled") || !Available()) return null;
            const Probe = Input.cloneNode(false);
            Probe.value = Input.value;
            try {
                Direction === "up" ? Probe.stepUp() : Probe.stepDown();
            } catch {
                return null;
            }
            return Probe.value !== Input.value ? Probe.value : null;
        }
        function Update() {
            if (!Active) return;
            const Enhanced = Available();
            Root.toggleAttribute("data-es-quantity-ready", Enhanced);
            for (const State of Previous) {
                const B = State.button;
                B.hidden = Enhanced ? false : State.hidden;
                B.disabled = State.disabled || Input.matches(":disabled");
                const Blocked = B.disabled || Next(B.dataset.esQuantityStep) === null;
                if (Enhanced) B.setAttribute("aria-disabled", String(Blocked));
                else Restore(B, "aria-disabled", State.aria);
                if (Enhanced && Input.id) B.setAttribute("aria-controls", Input.id);
                else Restore(B, "aria-controls", State.controls);
            }
        }
        function Click(EventValue) {
            const B = EventValue.currentTarget;
            if (!Active || B.parentElement !== Root || Input.parentElement !== Root || B.matches(":disabled"))
                return;
            const Value = Next(B.dataset.esQuantityStep);
            if (Value === null) {
                Update();
                return;
            }
            Input.value = Value;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || Input.parentElement !== Root) return;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            Update();
        }
        const Reset = () => setTimeout(Update, 0);
        Buttons.forEach((B) => B.addEventListener("click", Click));
        Input.addEventListener("input", Update);
        Input.addEventListener("change", Update);
        Form?.addEventListener("reset", Reset);
        const Observer = new MutationObserver(Update);
        Observer.observe(Input, {
            attributes: true,
            attributeFilter: ["min", "max", "step", "disabled", "readonly", "value", "type"],
        });
        for (let Ancestor = Input.parentElement; Ancestor; Ancestor = Ancestor.parentElement) {
            if (Ancestor instanceof HTMLFieldSetElement)
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        }
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Input.removeEventListener("input", Update);
            Input.removeEventListener("change", Update);
            Form?.removeEventListener("reset", Reset);
            for (const State of Previous) {
                const B = State.button;
                B.removeEventListener("click", Click);
                B.hidden = State.hidden;
                B.disabled = State.disabled;
                Restore(B, "aria-disabled", State.aria);
                Restore(B, "aria-controls", State.controls);
            }
            Restore(Root, "data-es-quantity-ready", OriginalReady);
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.quantity = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-quantity]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.duration) return;
    const Initialized = new WeakMap();
    const Units = Object.freeze({
        seconds: 1,
        minutes: 60,
        hours: 3600,
        days: 86400,
    });
    /**
     * [EN] Connects editable duration fields.
     * [FR] Relie les champs de durée modifiables.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected duration field.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Fields = [...Root.querySelectorAll('input[type="number"][data-es-duration-unit]')].filter(
            (E) => E.closest("[data-es-duration]") === Root,
        );
        const Result = [...Root.querySelectorAll("[data-es-duration-result]")].find(
            (E) => E.closest("[data-es-duration]") === Root,
        );
        const Output =
            Result &&
            [...Result.querySelectorAll("output")].find(
                (E) =>
                    E.closest("[data-es-duration]") === Root &&
                    E.closest("[data-es-duration-result]") === Result,
            );
        const Unit = Root.getAttribute("data-es-duration-output-unit") ?? "seconds";
        if (
            !Fields.length ||
            !(Result instanceof HTMLElement) ||
            !(Output instanceof HTMLOutputElement) ||
            !Object.hasOwn(Units, Unit) ||
            Fields.some((E) => !Object.hasOwn(Units, E.dataset.esDurationUnit)) ||
            new Set(Fields.map((E) => E.dataset.esDurationUnit)).size !== Fields.length
        )
            return () => {};
        const Previous = {
            hidden: Result.hidden,
            text: Output.value,
            ready: Root.getAttribute("data-es-duration-ready"),
        };
        const Fallback = Output.getAttribute("data-es-duration-empty") ?? Output.value;
        const Language = Root.closest("[lang]")?.lang || document.documentElement.lang || undefined;
        let Format;
        try {
            Format = new Intl.NumberFormat(Language, {
                maximumFractionDigits: 6,
                useGrouping: false,
            });
        } catch {
            Format = new Intl.NumberFormat(undefined, {
                maximumFractionDigits: 6,
                useGrouping: false,
            });
        }
        let Active = true;
        function Update() {
            if (!Active) return;
            let Total = 0,
                HasValue = false,
                Valid = true;
            for (const Field of Fields) {
                if (Field.matches(":disabled")) continue;
                if (!Field.validity.valid) {
                    Valid = false;
                    break;
                }
                if (Field.value === "") continue;
                const Value = Field.valueAsNumber;
                if (!Number.isFinite(Value) || Value < 0) {
                    Valid = false;
                    break;
                }
                HasValue = true;
                Total += Value * Units[Field.dataset.esDurationUnit];
                if (!Number.isFinite(Total) || Total > Number.MAX_SAFE_INTEGER) {
                    Valid = false;
                    break;
                }
            }
            const Text = Valid && HasValue ? Format.format(Total / Units[Unit]) : Fallback;
            if (Output.value !== Text) Output.value = Text;
        }
        const Forms = new Set(Fields.map((E) => E.form).filter(Boolean));
        const Reset = () => setTimeout(Update, 0);
        for (const Field of Fields) {
            Field.addEventListener("input", Update);
            Field.addEventListener("change", Update);
        }
        Forms.forEach((Form) => Form.addEventListener("reset", Reset));
        const Observer = new MutationObserver(Update);
        const Fieldsets = new Set();
        for (const Field of Fields) {
            Observer.observe(Field, {
                attributes: true,
                attributeFilter: ["min", "max", "step", "required", "disabled", "value", "type"],
            });
            for (let Node = Field.parentElement; Node; Node = Node.parentElement) {
                if (Node instanceof HTMLFieldSetElement) Fieldsets.add(Node);
            }
        }
        Fieldsets.forEach((E) =>
            Observer.observe(E, {
                attributes: true,
                attributeFilter: ["disabled"],
            }),
        );
        Result.hidden = false;
        Root.setAttribute("data-es-duration-ready", "");
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            for (const Field of Fields) {
                Field.removeEventListener("input", Update);
                Field.removeEventListener("change", Update);
            }
            Forms.forEach((Form) => Form.removeEventListener("reset", Reset));
            Result.hidden = Previous.hidden;
            Output.value = Previous.text;
            if (Previous.ready === null) Root.removeAttribute("data-es-duration-ready");
            else Root.setAttribute("data-es-duration-ready", Previous.ready);
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.duration = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-duration]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.filter) return;
    const Roots = new WeakMap();
    const Fold = (Value) => String(Value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
    /**
     * [EN] Applies local filters to related items.
     * [FR] Applique des filtres locaux aux éléments associés.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected filter root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].filter((E) => E.closest("[data-es-filter]") === Root);
        const Input = Own("input[data-es-filter-query]")[0];
        if (!Input) return () => {};
        const Controls = Own("[data-es-filter-controls]"),
            Empty = Own("[data-es-filter-empty]"),
            Counts = Own("[data-es-filter-count]"),
            Resets = Own("button[type=button][data-es-filter-reset]");
        const States = new Map([...Controls, ...Empty, ...Resets].map((E) => [E, E.hidden]));
        const CountText = Counts.map((E) => E.textContent),
            Form = Input.form;
        const Items = new Map();
        let Active = true;
        const Belongs = (Element) => Root.contains(Element) && Element.closest("[data-es-filter]") === Root;
        const Unavailable = () => Input.matches(":disabled") || Input.readOnly || !Belongs(Input);
        function Refresh() {
            if (!Active) return;
            const Current = Own("[data-es-filter-item]");
            for (const [Item, Old] of Items)
                if (!Current.includes(Item)) {
                    Item.toggleAttribute("data-es-filter-excluded", Old);
                    Items.delete(Item);
                }
            const Tokens = Fold(Input.value).split(/\s+/).filter(Boolean);
            let Count = 0;
            for (const Item of Current) {
                if (!Items.has(Item)) Items.set(Item, Item.hasAttribute("data-es-filter-excluded"));
                const Value = Fold(Item.dataset.esFilterText ?? Item.textContent);
                const Match =
                    !Item.hidden && !Items.get(Item) && Tokens.every((Token) => Value.includes(Token));
                Item.toggleAttribute("data-es-filter-excluded", !Match);
                if (Match) Count++;
            }
            Counts.forEach((E) => {
                if (E.textContent !== String(Count)) E.textContent = String(Count);
            });
            Empty.forEach((E) => (E.hidden = Count !== 0));
            Resets.forEach((E) => {
                if (Belongs(E)) E.hidden = !Input.value || Unavailable() || E.matches(":disabled");
            });
        }
        function Clear(EventValue) {
            const Button = EventValue.currentTarget;
            if (!Active || !Belongs(Button) || Button.matches(":disabled") || Unavailable() || !Input.value)
                return;
            const PreviousFocus = document.activeElement;
            Input.value = "";
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || Unavailable()) return;
            // Preserve focus explicitly transferred by application callbacks.
            const Current = document.activeElement;
            if (
                Current === PreviousFocus ||
                !Current ||
                Current === document.body ||
                Current === document.documentElement
            )
                Input.focus();
        }
        const Reset = () => setTimeout(Refresh, 0);
        Controls.forEach((E) => (E.hidden = false));
        Input.addEventListener("input", Refresh);
        Form?.addEventListener("reset", Reset);
        Resets.forEach((E) => E.addEventListener("click", Clear));
        const Observer = new MutationObserver(Refresh);
        Observer.observe(Input, {
            attributes: true,
            attributeFilter: ["disabled", "readonly", "value"],
        });
        const Fieldsets = new Set();
        for (const Control of [Input, ...Resets]) {
            if (Control !== Input)
                Observer.observe(Control, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
            for (let Ancestor = Control.parentElement; Ancestor; Ancestor = Ancestor.parentElement) {
                if (Ancestor instanceof HTMLFieldSetElement) Fieldsets.add(Ancestor);
            }
        }
        for (const Fieldset of Fieldsets)
            Observer.observe(Fieldset, {
                attributes: true,
                attributeFilter: ["disabled"],
            });
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Input.removeEventListener("input", Refresh);
            Form?.removeEventListener("reset", Reset);
            Resets.forEach((E) => E.removeEventListener("click", Clear));
            for (const [E, Old] of Items) E.toggleAttribute("data-es-filter-excluded", Old);
            for (const [E, Hidden] of States) E.hidden = Hidden;
            Counts.forEach((E, I) => (E.textContent = CountText[I]));
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.filter = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-filter]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.bulkselect) return;
    const Roots = new WeakMap();
    /**
     * [EN] Coordinates selection across related checkboxes.
     * [FR] Coordonne la sélection de cases à cocher associées.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected selection root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].filter((E) => E.closest("[data-es-bulk]") === Root);
        const Masters = Own("input[type=checkbox][data-es-bulk-all]");
        const Controls = Own("[data-es-bulk-controls]");
        const Counts = Own("[data-es-bulk-count]"),
            VisibleCounts = Own("[data-es-bulk-visible-count]");
        const Actions = Own("button[data-es-bulk-action],button[type=button][data-es-bulk-clear]");
        const ClearButtons = Actions.filter(
            (E) => E.hasAttribute("data-es-bulk-clear") && E.type === "button",
        );
        const MasterState = Masters.map((E) => ({
            e: E,
            checked: E.checked,
            indeterminate: E.indeterminate,
            disabled: E.disabled,
        }));
        const HiddenState = Controls.map((E) => [E, E.hidden]);
        const ActionState = Actions.map((E) => [E, E.disabled]);
        const CountState = [...Counts, ...VisibleCounts].map((E) => [E, E.textContent]);
        let Active = true,
            Changing = false;
        const Items = () =>
            Own("input[type=checkbox][data-es-bulk-item]").filter((E) => !E.matches(":disabled"));
        const Visible = (E) => !E.closest("[hidden],[data-es-filter-excluded],[data-es-page-excluded]");
        const Candidates = () => Items().filter((E) => Root.dataset.esBulkScope === "all" || Visible(E));
        const Eligible = (E) =>
            Active &&
            E.closest("[data-es-bulk]") === Root &&
            E.matches("input[type=checkbox][data-es-bulk-item]:not(:disabled)");
        const InScope = (E, Scoped) =>
            Eligible(E) && (!Scoped || Root.dataset.esBulkScope === "all" || Visible(E));
        const SetDisabled = (E, V) => {
            if (E.disabled !== V) E.disabled = V;
        };
        function Refresh() {
            if (!Active) return;
            const All = Items(),
                Scope = Candidates(),
                Total = All.filter((E) => E.checked).length,
                Chosen = Scope.filter((E) => E.checked).length;
            for (const Saved of MasterState) {
                Saved.e.checked = Scope.length > 0 && Chosen === Scope.length;
                Saved.e.indeterminate = Chosen > 0 && Chosen < Scope.length;
                SetDisabled(Saved.e, Saved.disabled || Scope.length === 0);
            }
            Counts.forEach((E) => {
                if (E.textContent !== String(Total)) E.textContent = String(Total);
            });
            const VisibleTotal = All.filter((E) => Visible(E) && E.checked).length;
            VisibleCounts.forEach((E) => {
                if (E.textContent !== String(VisibleTotal)) E.textContent = String(VisibleTotal);
            });
            for (const [E, Disabled] of ActionState) SetDisabled(E, Disabled || Total === 0);
        }
        function Apply(Targets, Checked, Scoped = false) {
            if (!Active || Changing) return;
            Changing = true;
            try {
                for (const E of Targets) {
                    // An earlier app handler can move, hide or disable a later checkbox,
                    // or dispose the entire instance. Recheck ownership before each mutation.
                    if (!Active) break;
                    if (E.checked === Checked || !InScope(E, Scoped)) continue;
                    E.checked = Checked;
                    E.dispatchEvent(
                        new Event("input", {
                            bubbles: true,
                        }),
                    );
                    if (Eligible(E))
                        E.dispatchEvent(
                            new Event("change", {
                                bubbles: true,
                            }),
                        );
                }
            } finally {
                Changing = false;
                Refresh();
            }
        }
        function Change(EventValue) {
            const E = EventValue.target;
            if (Changing || !(E instanceof HTMLInputElement) || E.closest("[data-es-bulk]") !== Root) return;
            if (Masters.includes(E) && !E.matches(":disabled")) Apply(Candidates(), E.checked, true);
            else if (E.matches("input[type=checkbox][data-es-bulk-item]")) Refresh();
        }
        const Clear = (EventValue) => {
            if (
                !Active ||
                Changing ||
                EventValue.currentTarget.closest("[data-es-bulk]") !== Root ||
                EventValue.currentTarget.matches(":disabled")
            )
                return;
            const Doc = Root.ownerDocument,
                HadFocus = EventValue.currentTarget === Doc.activeElement;
            Apply(Items(), false);
            if (
                Active &&
                HadFocus &&
                (Doc.activeElement === EventValue.currentTarget || Doc.activeElement === Doc.body)
            ) {
                const Target =
                    Masters.find((E) => !E.matches(":disabled")) ??
                    Items().find(Visible) ??
                    Own("input[data-es-filter-query]").find((E) => !E.matches(":disabled") && Visible(E));
                Target?.focus();
            }
        };
        const Reset = (EventValue) => {
            if (
                Items().some((E) => E.form === EventValue.target) ||
                Masters.some((E) => E.form === EventValue.target)
            )
                setTimeout(Refresh, 0);
        };
        Controls.forEach((E) => (E.hidden = false));
        Root.addEventListener("change", Change);
        Root.ownerDocument.addEventListener("reset", Reset, true);
        ClearButtons.forEach((E) => E.addEventListener("click", Clear));
        // Watch only structural or eligibility changes, not our own counters.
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
            attributeFilter: [
                "disabled",
                "hidden",
                "checked",
                "data-es-filter-excluded",
                "data-es-page-excluded",
                "data-es-bulk-scope",
                "data-es-bulk-item",
                "type",
            ],
        });
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("change", Change);
            Root.ownerDocument.removeEventListener("reset", Reset, true);
            ClearButtons.forEach((E) => E.removeEventListener("click", Clear));
            for (const S of MasterState) {
                S.e.checked = S.checked;
                S.e.indeterminate = S.indeterminate;
                S.e.disabled = S.disabled;
            }
            HiddenState.forEach(([E, V]) => (E.hidden = V));
            ActionState.forEach(([E, V]) => (E.disabled = V));
            CountState.forEach(([E, V]) => (E.textContent = V));
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.bulkselect = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-bulk]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.clipboard) return;
    const Roots = new WeakMap();
    /**
     * [EN] Copies explicitly selected content to the clipboard.
     * [FR] Copie le contenu explicitement choisi dans le presse-papiers.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected clipboard root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].find((E) => E.closest("[data-es-copy]") === Root);
        const Source = Own("[data-es-copy-source]"),
            Button = Own("button[type=button][data-es-copy-button]"),
            Status = Own("[data-es-copy-status]");
        if (!Source || !Button || !Status) return () => {};
        const TextInput = (E) =>
            E instanceof HTMLTextAreaElement ||
            (E instanceof HTMLInputElement && ["text", "search", "url", "email", "tel"].includes(E.type));
        const Belongs = (Element) => Root.contains(Element) && Element.closest("[data-es-copy]") === Root;
        const Allowed = () =>
            Belongs(Source) &&
            !(Source instanceof HTMLInputElement && !TextInput(Source)) &&
            !Source.matches(":disabled") &&
            !Source.closest("[hidden],[inert]");
        if (!Allowed()) return () => {};
        const OldHidden = Button.hidden,
            OldBusy = Button.getAttribute("aria-busy"),
            OldState = Root.getAttribute("data-es-copy-state"),
            OldStatus = Status.textContent;
        let Active = true,
            Busy = false;
        const Restore = (E, N, V) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V));
        function Announce(State) {
            if (!Active) return;
            Root.dataset.esCopyState = State;
            Status.textContent = Root.getAttribute("data-es-copy-" + State) ?? "";
        }
        function Select(PreviousFocus) {
            if (!Active || !Allowed() || document.activeElement !== PreviousFocus) return false;
            if (TextInput(Source)) {
                try {
                    Source.focus();
                    // Focus handlers may destroy the enhancement or deliberately choose
                    // another control. Never select through that old callback.
                    if (!Active || !Allowed() || document.activeElement !== Source) return false;
                    Source.select();
                    return true;
                } catch {
                    return false;
                }
            }
            const Selection = Source.ownerDocument.getSelection();
            if (!Selection) return false;
            try {
                const Range = Source.ownerDocument.createRange();
                Range.selectNodeContents(Source);
                Selection.removeAllRanges();
                Selection.addRange(Range);
                return true;
            } catch {
                return false;
            }
        }
        async function Copy() {
            if (
                !Active ||
                Busy ||
                !Belongs(Button) ||
                Button.matches(":disabled,[aria-disabled=true]") ||
                Button.closest("[hidden],[inert]")
            )
                return;
            if (!Allowed()) {
                Announce("error");
                return;
            }
            const Text = TextInput(Source) ? Source.value : Source.textContent,
                PreviousFocus = document.activeElement;
            Busy = true;
            Button.setAttribute("aria-busy", "true");
            try {
                if (globalThis.isSecureContext && navigator.clipboard?.writeText) {
                    try {
                        await navigator.clipboard.writeText(Text);
                        if (Active) Announce("success");
                        return;
                    } catch {}
                }
                // Never execute deprecated clipboard commands; offer manual copying instead.
                if (Active) Announce(Select(PreviousFocus) ? "fallback" : "error");
            } finally {
                Busy = false;
                if (Active) Restore(Button, "aria-busy", OldBusy);
            }
        }
        Button.hidden = false;
        Button.addEventListener("click", Copy);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Button.removeEventListener("click", Copy);
            Button.hidden = OldHidden;
            Restore(Button, "aria-busy", OldBusy);
            Restore(Root, "data-es-copy-state", OldState);
            Status.textContent = OldStatus;
            Roots.delete(Root);
        };
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.clipboard = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-copy]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.validationsummary) return;
    const Roots = new WeakMap();
    /**
     * [EN] Coordinates native validation messages and summary links.
     * [FR] Coordonne les messages de validation native et les liens de synthèse.
     */
    function Init(Form) {
        if (!(Form instanceof HTMLFormElement)) throw new TypeError("Expected validation form.");
        if (Roots.has(Form)) return Roots.get(Form);
        const Box = Form.querySelector("[data-es-validation-summary]");
        const List = Box?.querySelector("[data-es-validation-list]");
        if (!Box || !List) return () => {};
        const OriginalHidden = Box.hidden,
            OriginalTab = Box.getAttribute("tabindex"),
            OriginalNodes = [...List.childNodes];
        const OriginalInvalid = new Map();
        const Doc = Form.ownerDocument;
        let Attempted = false,
            Timer = null,
            Active = true;
        const Restore = (E, N, V) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V));
        const Fields = () =>
            [...Form.elements].filter(
                (E) =>
                    (E instanceof HTMLInputElement ||
                        E instanceof HTMLSelectElement ||
                        E instanceof HTMLTextAreaElement) &&
                    E.willValidate,
            );
        const CanFocus = (E) =>
            E.isConnected &&
            !E.matches(":disabled") &&
            !E.closest("[hidden],[inert]") &&
            E.getClientRects().length > 0 &&
            getComputedStyle(E).visibility === "visible";
        function Label(E) {
            const Explicit = E.getAttribute("data-es-validation-label");
            if (Explicit) return Explicit;
            const Clean = (Node) => {
                const Copy = Node.cloneNode(true);
                Copy.querySelectorAll('input,select,textarea,button,[aria-hidden="true"]').forEach((Child) =>
                    Child.remove(),
                );
                return Copy.textContent.replace(/\s+/g, " ").trim();
            };
            const References = (E.getAttribute("aria-labelledby") ?? "")
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .map((Id) => Doc.getElementById(Id))
                .filter(Boolean);
            return (
                References.map(Clean).filter(Boolean).join(" ") ||
                E.getAttribute("aria-label") ||
                [...(E.labels ?? [])].map(Clean).filter(Boolean).join(" / ") ||
                E.name ||
                E.id ||
                ""
            );
        }
        const InvalidFields = () => Fields().filter((E) => !E.validity.valid);
        function Clear() {
            for (const [E, V] of OriginalInvalid) Restore(E, "aria-invalid", V);
            OriginalInvalid.clear();
            List.replaceChildren();
            Box.hidden = true;
        }
        function Render(Focus = false) {
            if (!Active || !Attempted) return;
            const InvalidValue = InvalidFields(),
                SetValue = new Set(InvalidValue);
            for (const [E, V] of OriginalInvalid)
                if (!SetValue.has(E)) {
                    Restore(E, "aria-invalid", V);
                    OriginalInvalid.delete(E);
                }
            if (!InvalidValue.length) {
                Box.hidden = true;
                List.replaceChildren();
                return;
            }
            const Groups = new Map(),
                Nodes = [];
            for (const E of InvalidValue) {
                if (!OriginalInvalid.has(E)) OriginalInvalid.set(E, E.getAttribute("aria-invalid"));
                E.setAttribute("aria-invalid", "true");
                const Key =
                    E instanceof HTMLInputElement && E.type === "radio" && E.name ? "radio:" + E.name : E;
                if (!Groups.has(Key)) Groups.set(Key, []);
                Groups.get(Key).push(E);
            }
            for (const Members of Groups.values()) {
                // An invalid radio group can start with a visually hidden native input.
                // Retain one error, but target an actual visible control in that group.
                const First = Members[0],
                    Target = Members.find(CanFocus);
                const Named =
                    Members.find((E) => E.hasAttribute("data-es-validation-label")) ?? Target ?? First;
                const Item = Doc.createElement("li"),
                    Text = [Label(Named), First.validationMessage].filter(Boolean).join(" : ");
                if (Target) {
                    const Button = Doc.createElement("button");
                    Button.type = "button";
                    Button.className = "es-validation-summary__link";
                    Button.textContent = Text;
                    Button.addEventListener("click", () => Members.find(CanFocus)?.focus());
                    Item.append(Button);
                } else Item.textContent = Text;
                Nodes.push(Item);
            }
            List.replaceChildren(...Nodes);
            Box.hidden = false;
            if (Focus) Box.focus();
        }
        const Invalid = (Event) => {
            const E = Event.target;
            if (E.form !== Form || !Fields().includes(E)) return;
            // The browser still blocks invalid submission; only the popup is replaced.
            Event.preventDefault();
            Attempted = true;
            if (Timer !== null) clearTimeout(Timer);
            Timer = setTimeout(() => {
                Timer = null;
                Render(true);
            }, 0);
        };
        const Change = (Event) => {
            if (Event.target.form === Form && Attempted) Render();
        };
        const Reset = (Event) => {
            if (Event.target !== Form) return;
            if (Timer !== null) {
                clearTimeout(Timer);
                Timer = null;
            }
            Attempted = false;
            Clear();
        };
        const Submit = (Event) => {
            if (Event.target === Form) {
                Attempted = false;
                Clear();
            }
        };
        if (OriginalTab === null) Box.tabIndex = -1;
        Doc.addEventListener("invalid", Invalid, true);
        Doc.addEventListener("input", Change);
        Doc.addEventListener("change", Change);
        Form.addEventListener("reset", Reset);
        Form.addEventListener("submit", Submit);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            if (Timer !== null) clearTimeout(Timer);
            Doc.removeEventListener("invalid", Invalid, true);
            Doc.removeEventListener("input", Change);
            Doc.removeEventListener("change", Change);
            Form.removeEventListener("reset", Reset);
            Form.removeEventListener("submit", Submit);
            Clear();
            Box.hidden = OriginalHidden;
            Restore(Box, "tabindex", OriginalTab);
            List.replaceChildren(...OriginalNodes);
            Roots.delete(Form);
        };
        Dispose.refresh = () => Render();
        Roots.set(Form, Dispose);
        return Dispose;
    }
    Ns.validationsummary = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("form[data-es-validation]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.inlineedit) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects editable text and confirmation controls.
     * [FR] Relie le texte modifiable et les contrôles de confirmation.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected inline editor.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].find((E) => E.closest("[data-es-inline-edit]") === Root);
        const View = Own("[data-es-edit-view]"),
            Display = Own("[data-es-edit-value]"),
            Panel = Own("[data-es-edit-panel]"),
            Field = Own("[data-es-edit-field]");
        const Start = Own("button[type=button][data-es-edit-start]"),
            Save = Own("button[type=button][data-es-edit-save]"),
            Cancel = Own("button[type=button][data-es-edit-cancel]");
        const Supported =
            Field instanceof HTMLTextAreaElement ||
            (Field instanceof HTMLSelectElement && !Field.multiple) ||
            (Field instanceof HTMLInputElement &&
                ["text", "number", "email", "url", "tel", "search", "date", "time"].includes(Field.type));
        if (
            !View ||
            !Display ||
            !Panel ||
            !Supported ||
            !Start ||
            !Save ||
            !Cancel ||
            !Panel.contains(Field) ||
            Field.matches(":disabled") ||
            Field.readOnly
        )
            return () => {};
        const Original = [View, Panel, Start, Save, Cancel].map((E) => [E, E.hidden]);
        const OldDisplay = Display.textContent,
            OldEditing = Root.getAttribute("data-es-editing"),
            Form = Field.form;
        let Committed = Field.value,
            Editing = false,
            Active = true;
        function Text() {
            const Value =
                Field instanceof HTMLSelectElement
                    ? (Field.selectedOptions[0]?.textContent ?? "")
                    : Field.value;
            Display.textContent = Value || Root.getAttribute("data-es-edit-empty-label") || "";
        }
        function Show(OpenValue, Focus = false) {
            if (!Active) return;
            Editing = OpenValue;
            View.hidden = OpenValue;
            Panel.hidden = !OpenValue;
            Root.toggleAttribute("data-es-editing", OpenValue);
            if (Focus) (OpenValue ? Field : Start).focus();
        }
        function Open() {
            if (!Active || Editing || Field.matches(":disabled") || Field.readOnly) return;
            Committed = Field.value;
            Show(true, true);
        }
        function Accept() {
            if (
                !Active ||
                !Editing ||
                Field.matches(":disabled") ||
                Field.readOnly ||
                !Field.reportValidity() ||
                !Active
            )
                return;
            const Value = Field.value,
                Changed = Value !== Committed;
            Committed = Value;
            Text();
            Show(false, true);
            if (Active && Changed)
                Root.dispatchEvent(
                    new CustomEvent("es:inlineedit-change", {
                        detail: {
                            value: Value,
                        },
                        bubbles: true,
                    }),
                );
        }
        function Rollback() {
            if (!Active || !Editing) return;
            const Changed = Field.value !== Committed;
            Field.value = Committed;
            Text();
            if (Changed) {
                Field.dispatchEvent(
                    new Event("input", {
                        bubbles: true,
                    }),
                );
                if (!Active) return;
                Field.dispatchEvent(
                    new Event("change", {
                        bubbles: true,
                    }),
                );
                if (!Active) return;
            }
            // Do not conceal a required field whose original value was invalid.
            Show(!Field.validity.valid, true);
        }
        const Keys = (EventValue) => {
            if (
                !Active ||
                !Editing ||
                EventValue.defaultPrevented ||
                !(EventValue.target instanceof Element) ||
                EventValue.target.closest("[data-es-inline-edit]") !== Root
            )
                return;
            if (EventValue.key === "Escape") {
                EventValue.preventDefault();
                Rollback();
            } else if (
                EventValue.key === "Enter" &&
                EventValue.target === Field &&
                Field instanceof HTMLInputElement
            ) {
                EventValue.preventDefault();
                Accept();
            }
        };
        const Invalid = () => {
            if (!Editing) Show(true, false);
        };
        const Reset = () =>
            setTimeout(() => {
                if (Active) {
                    Committed = Field.value;
                    Text();
                    Show(!Field.validity.valid);
                }
            }, 0);
        Start.hidden = false;
        Save.hidden = false;
        Cancel.hidden = false;
        Text();
        Show(!Field.validity.valid);
        Start.addEventListener("click", Open);
        Save.addEventListener("click", Accept);
        Cancel.addEventListener("click", Rollback);
        Root.addEventListener("keydown", Keys);
        Field.addEventListener("invalid", Invalid);
        Form?.addEventListener("reset", Reset);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Start.removeEventListener("click", Open);
            Save.removeEventListener("click", Accept);
            Cancel.removeEventListener("click", Rollback);
            Root.removeEventListener("keydown", Keys);
            Field.removeEventListener("invalid", Invalid);
            Form?.removeEventListener("reset", Reset);
            Original.forEach(([E, V]) => (E.hidden = V));
            Display.textContent = OldDisplay;
            OldEditing === null
                ? Root.removeAttribute("data-es-editing")
                : Root.setAttribute("data-es-editing", OldEditing);
            Roots.delete(Root);
        };
        Dispose.refresh = () => {
            if (Active && !Editing) {
                Committed = Field.value;
                Text();
                Show(!Field.validity.valid);
            }
        };
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.inlineedit = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-inline-edit]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.reorder) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects reordering controls and item positions.
     * [FR] Relie les contrôles de réorganisation et les positions des éléments.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected reorder root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Owned = (E) => E.closest("[data-es-reorder]") === Root;
        const List = [...Root.querySelectorAll("[data-es-reorder-list]")].find(Owned),
            Status = [...Root.querySelectorAll("[data-es-reorder-status]")].find(Owned);
        if (!List) return () => {};
        const Previous = new Map(),
            InitialStatus = Status?.textContent;
        let Active = true,
            Moving = false;
        const Rows = () => [...List.children].filter((E) => E.matches("[data-es-reorder-item]") && Owned(E));
        const OwnRow = (Row, Selector) =>
            [...Row.querySelectorAll(Selector)].find(
                (E) => Owned(E) && E.closest("[data-es-reorder-item]") === Row,
            );
        const Label = (Row) =>
            OwnRow(Row, "[data-es-reorder-label]")?.textContent?.trim() ||
            Row.dataset.esReorderItem ||
            Row.id;
        function Button(Row, Dir) {
            return OwnRow(Row, "button[type=button][data-es-reorder-" + Dir + "]");
        }
        const Rank = (Row) => OwnRow(Row, "input[type=number][data-es-reorder-rank]");
        function Remember(E) {
            if (!E || Previous.has(E)) return;
            const Snapshot = {
                hidden: E.hidden,
                disabled: E.disabled,
                text: E.textContent,
            };
            if (E instanceof HTMLInputElement) {
                Snapshot.value = E.value;
                Snapshot.attrs = ["min", "max", "step", "value"].map((Name) => [Name, E.getAttribute(Name)]);
            }
            Previous.set(E, Snapshot);
        }
        function CanStep(All, I, Dir) {
            const Row = All[I],
                Other = All[I + Dir];
            return (
                !!Row &&
                !!Other &&
                !Row.hidden &&
                !Other.hidden &&
                !Row.hasAttribute("data-es-reorder-fixed") &&
                !Other.hasAttribute("data-es-reorder-fixed") &&
                (Dir < 0 ? Row.previousElementSibling : Row.nextElementSibling) === Other
            );
        }
        function CanMove(Row, Dir) {
            const All = Rows();
            return CanStep(All, All.indexOf(Row), Dir);
        }
        function Limits(Row, All = Rows()) {
            const I = All.indexOf(Row);
            let Min = I,
                Max = I;
            // The boundaries match the arrow controls: hidden/fixed rows and unrelated
            // siblings cannot be crossed, and the rank is the absolute list position.
            while (Min > 0 && CanStep(All, Min, -1)) Min--;
            while (Max < All.length - 1 && CanStep(All, Max, 1)) Max++;
            return {
                min: Min + 1,
                max: Max + 1,
            };
        }
        function Refresh() {
            if (!Active) return;
            const All = Rows(),
                Bounds = [];
            // Determine contiguous movable segments once for the full refresh.
            let First = 0;
            for (let I = 0; I < All.length; I++)
                if (!CanStep(All, I, 1)) {
                    const Range = {
                        min: First + 1,
                        max: I + 1,
                    };
                    for (let J = First; J <= I; J++) Bounds[J] = Range;
                    First = I + 1;
                }
            All.forEach((Row, I) => {
                const Pos = OwnRow(Row, "[data-es-reorder-position]");
                if (Pos) {
                    Remember(Pos);
                    Pos.textContent = String(I + 1);
                    Pos.hidden = false;
                }
                const Field = Rank(Row);
                if (Field) {
                    Remember(Field);
                    const { min: Min, max: Max } = Bounds[I];
                    Field.min = String(Min);
                    Field.max = String(Max);
                    Field.step = "1";
                    // Rank describes the current DOM order, including after native form reset.
                    Field.defaultValue = String(I + 1);
                    Field.value = String(I + 1);
                    Field.hidden = false;
                    Field.disabled = Previous.get(Field).disabled || Min === Max;
                }
                for (const [Name, Dir] of [
                    ["up", -1],
                    ["down", 1],
                ]) {
                    const B = Button(Row, Name);
                    if (B) {
                        Remember(B);
                        B.hidden = false;
                        B.disabled = Previous.get(B).disabled || !CanStep(All, I, Dir);
                    }
                }
            });
        }
        function Relocate(Row, Element, Before, Dir, From) {
            if (Moving || !Active) return false;
            const Doc = Root.ownerDocument,
                Focus = Doc.activeElement;
            Moving = true;
            try {
                if (List.isConnected && typeof List.moveBefore === "function")
                    List.moveBefore(Element, Before);
                else List.insertBefore(Element, Before);
                if (!Active) return true;
                Refresh();
                const All = Rows(),
                    Index = All.indexOf(Row),
                    Current = Doc.activeElement;
                if (
                    From &&
                    Row.contains(Focus) &&
                    (Current === Focus || Current === Doc.body || Current === Doc.documentElement)
                ) {
                    if (Focus.matches(":disabled")) {
                        const Alternative = Button(Row, Dir < 0 ? "down" : "up");
                        (Alternative && !Alternative.matches(":disabled") ? Alternative : Row).focus({
                            preventScroll: true,
                        });
                    } else
                        Focus.focus({
                            preventScroll: true,
                        });
                }
                if (Status)
                    Status.textContent = (
                        Status.dataset.esReorderMessage ?? "{label} — {position} / {total}"
                    ).replace(
                        /\{(label|position|total)\}/g,
                        (_, K) =>
                            ({
                                label: Label(Row),
                                position: Index + 1,
                                total: All.length,
                            })[K],
                    );
                Root.dispatchEvent(
                    new CustomEvent("es:reorder-change", {
                        bubbles: true,
                        detail: {
                            order: All.map((E) => E.dataset.esReorderItem || E.id),
                            index: Index,
                            item: Row,
                        },
                    }),
                );
                return true;
            } finally {
                Moving = false;
            }
        }
        function Move(Row, Dir, From) {
            if (!CanMove(Row, Dir)) return false;
            const Other = Dir < 0 ? Row.previousElementSibling : Row.nextElementSibling;
            // Preserve the established adjacent movement, including focus behaviour.
            return Relocate(Row, Dir < 0 ? Row : Other, Dir < 0 ? Other : Row, Dir, From);
        }
        function CommitRank(Field) {
            if (Moving || !Active || !Owned(Field) || Field.matches(":disabled")) return;
            const Row = Field.closest("[data-es-reorder-item]"),
                All = Rows(),
                I = All.indexOf(Row);
            if (I < 0 || Row.parentElement !== List || Rank(Row) !== Field) return;
            const Value = Field.valueAsNumber,
                { min: Min, max: Max } = Limits(Row, All);
            if (!Number.isInteger(Value) || Value < Min || Value > Max) {
                // Keep the old order and restore the truthful rank, with localized feedback.
                Field.value = String(I + 1);
                if (Status)
                    Status.textContent = (
                        Status.dataset.esReorderInvalidMessage ?? "{label} — {min}–{max}"
                    ).replace(
                        /\{(label|min|max)\}/g,
                        (_, K) =>
                            ({
                                label: Label(Row),
                                min: Min,
                                max: Max,
                            })[K],
                    );
                return;
            }
            if (Value === I + 1) {
                Field.value = String(I + 1);
                return;
            }
            const Target = All[Value - 1],
                Dir = Value < I + 1 ? -1 : 1;
            Relocate(Row, Row, Dir < 0 ? Target : Target.nextElementSibling, Dir, Field);
        }
        const Change = (Event) => {
            const Field = Event.target;
            if (
                Field instanceof HTMLInputElement &&
                Field.matches("input[type=number][data-es-reorder-rank]")
            )
                CommitRank(Field);
        };
        function Click(Event) {
            const B = Event.target.closest(
                "button[type=button][data-es-reorder-up],button[type=button][data-es-reorder-down]",
            );
            if (!B || !Owned(B) || B.matches(":disabled")) return;
            const Row = B.closest("[data-es-reorder-item]");
            if (!Row || Row.parentElement !== List) return;
            Move(Row, B.hasAttribute("data-es-reorder-up") ? -1 : 1, B);
        }
        function Key(Event) {
            if (
                !Event.defaultPrevented &&
                Event.key === "Enter" &&
                Event.target instanceof HTMLInputElement &&
                Event.target.matches("input[type=number][data-es-reorder-rank]") &&
                Owned(Event.target)
            ) {
                Event.preventDefault();
                CommitRank(Event.target);
                return;
            }
            if (
                Event.defaultPrevented ||
                !Event.altKey ||
                Event.ctrlKey ||
                Event.metaKey ||
                Event.shiftKey ||
                !["ArrowUp", "ArrowDown"].includes(Event.key)
            )
                return;
            if (Event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])"))
                return;
            const Row = Event.target.closest("[data-es-reorder-item]");
            if (Row && Row.parentElement === List && Owned(Row)) {
                const Dir = Event.key === "ArrowUp" ? -1 : 1,
                    Control = Button(Row, Dir < 0 ? "up" : "down");
                if (!Control?.matches(":disabled") && Move(Row, Dir, Event.target)) Event.preventDefault();
            }
        }
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Key);
        Root.addEventListener("change", Change);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Key);
            Root.removeEventListener("change", Change);
            Previous.forEach((V, E) => {
                E.hidden = V.hidden;
                if (E instanceof HTMLInputElement) {
                    E.disabled = V.disabled;
                    V.attrs.forEach(([Name, Value]) =>
                        Value === null ? E.removeAttribute(Name) : E.setAttribute(Name, Value),
                    );
                    E.value = V.value;
                } else if (E instanceof HTMLButtonElement) E.disabled = V.disabled;
                else E.textContent = V.text;
            });
            if (Status) Status.textContent = InitialStatus;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.reorder = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-reorder]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.colorpicker) return;
    const Roots = new WeakMap(),
        Valid = (V) => /^#[0-9a-f]{6}$/i.test(V);
    const Registered = new Set();
    let Observer = null;
    const Blocked = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    function Register(Record) {
        Registered.add(Record);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (
                        (!Entry.root.isConnected && Entry.wasConnected) ||
                        Entry.picker.closest("[data-es-color]") !== Entry.root
                    ) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.root.isConnected) Entry.wasConnected = true;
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
                        Entry.paint();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["disabled", "hidden", "inert", "aria-disabled", "form", "id"],
            });
        }
    }
    function Unregister(Record) {
        Registered.delete(Record);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Synchronizes color controls, opacity and outputs.
     * [FR] Synchronise les contrôles de couleur, l’opacité et les sorties.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected color picker.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) => [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-color]") === Root);
        const Picker = Own("input[type=color][data-es-color-input]")[0],
            Hex = Own("input[type=text][data-es-color-hex]")[0],
            Preview = Own("[data-es-color-preview]"),
            Output = Own("[data-es-color-output]"),
            Controls = Own("[data-es-color-controls]");
        if (!Picker || Picker.type !== "color" || Hex?.name) return () => {};
        // A native range is optional; the color input retains its standard RGB value.
        const Candidate = Own("input[type=range][data-es-color-alpha]")[0];
        const Alpha =
            Candidate &&
            Candidate.form === Picker.form &&
            (!Candidate.min || Number(Candidate.min) === 0) &&
            (!Candidate.max || Number(Candidate.max) === 100) &&
            (!Candidate.step || Number(Candidate.step) === 1)
                ? Candidate
                : null;
        const AlphaOutput = Alpha ? Own("[data-es-color-alpha-output]") : [];
        const Swatches = Own("button[type=button][data-es-color-value]").filter((E) =>
            Valid(E.dataset.esColorValue),
        );
        const Hidden = [...Controls, ...Swatches, ...(Hex ? [Hex] : [])].map((E) => [E, E.hidden]);
        const OldHex = Hex?.value,
            OldInvalid = Hex?.getAttribute("aria-invalid");
        const OldAlphaOutput = AlphaOutput.map((E) => E.textContent);
        const Forced = new Set();
        const OldSwatches = Swatches.map((E) => [E, E.getAttribute("aria-pressed")]);
        const OldPreview = Preview.map((E) => [
                E,
                E.style.getPropertyValue("--es-color-preview"),
                E.style.getPropertyPriority("--es-color-preview"),
            ]),
            OldOutput = Output.map((E) => E.textContent);
        let Active = true,
            Internal = false;
        const Belongs = () => Active && Picker.closest("[data-es-color]") === Root;
        function Availability(Control, Unavailable) {
            if (Unavailable && !Control.matches(":disabled")) {
                Control.disabled = true;
                Forced.add(Control);
            } else if (!Unavailable && Forced.delete(Control)) Control.disabled = false;
        }
        function Paint() {
            if (!Belongs()) return null;
            const Value = Picker.value.toLowerCase();
            let Display = Value.toUpperCase(),
                PaintColor = Value;
            if (Alpha?.closest("[data-es-color]") === Root) {
                const Percent = Math.max(0, Math.min(100, Math.round(Alpha.valueAsNumber)));
                const Channels = [1, 3, 5].map((I) => parseInt(Value.slice(I, I + 2), 16));
                Display = PaintColor = "rgba(" + Channels.join(", ") + ", " + Percent / 100 + ")";
                AlphaOutput.forEach((E) => (E.textContent = Percent + "%"));
                // Preserve independent author-disabled state; only undo our own change.
                Availability(Alpha, Blocked(Picker));
            }
            Preview.forEach((E) => E.style.setProperty("--es-color-preview", PaintColor));
            Output.forEach((E) => (E.textContent = Display));
            Swatches.forEach((E) => {
                E.setAttribute("aria-pressed", String(E.dataset.esColorValue.toLowerCase() === Value));
                Availability(E, Blocked(Picker));
            });
            if (Hex) Availability(Hex, Blocked(Picker));
            return Value;
        }
        function Sync() {
            const Value = Paint();
            if (Value !== null && Hex && !Internal) {
                Hex.value = Value.toUpperCase();
                Hex.removeAttribute("aria-invalid");
            }
        }
        function FromAlpha() {
            if (
                Belongs() &&
                Alpha?.closest("[data-es-color]") === Root &&
                !Blocked(Alpha) &&
                !Blocked(Picker)
            )
                Paint();
        }
        function Dispatch(Type) {
            if (!Belongs()) return false;
            Internal = true;
            try {
                Picker.dispatchEvent(
                    new Event(Type, {
                        bubbles: true,
                    }),
                );
            } finally {
                Internal = false;
            }
            return Belongs();
        }
        function FromHex(EventValue) {
            if (
                EventValue.defaultPrevented ||
                !Belongs() ||
                !Root.isConnected ||
                !Hex ||
                Hex.closest("[data-es-color]") !== Root ||
                Blocked(Picker) ||
                Blocked(Hex) ||
                Hex.readOnly
            )
                return;
            const Value = Hex.value,
                Ok = Valid(Value);
            Hex.toggleAttribute("aria-invalid", !Ok);
            if (!Ok) {
                Hex.setAttribute("aria-invalid", "true");
                return;
            }
            if (Picker.value !== Value.toLowerCase()) {
                Picker.value = Value;
                if (!Dispatch("input")) return;
            }
            if (Paint() === null) return;
            if (EventValue.type === "change") {
                Hex.value = Picker.value.toUpperCase();
                Dispatch("change");
            }
        }
        function Choose(EventValue) {
            const B = EventValue.currentTarget;
            if (
                EventValue.defaultPrevented ||
                !Belongs() ||
                !Root.isConnected ||
                B.closest("[data-es-color]") !== Root ||
                Blocked(Picker) ||
                Blocked(B)
            )
                return;
            if (Picker.value !== B.dataset.esColorValue.toLowerCase()) {
                Picker.value = B.dataset.esColorValue;
                Sync();
                if (Dispatch("input")) Dispatch("change");
            } else Sync();
        }
        const Reset = (EventValue) => {
            if (EventValue.target === Picker.form)
                setTimeout(() => {
                    if (Active && EventValue.target === Picker.form && !EventValue.defaultPrevented) Sync();
                }, 0);
        };
        Controls.forEach((E) => (E.hidden = false));
        Swatches.forEach((E) => (E.hidden = false));
        if (Hex) Hex.hidden = false;
        Picker.addEventListener("input", Sync);
        Picker.addEventListener("change", Sync);
        Hex?.addEventListener("input", FromHex);
        Hex?.addEventListener("change", FromHex);
        Alpha?.addEventListener("input", FromAlpha);
        Alpha?.addEventListener("change", FromAlpha);
        Swatches.forEach((E) => E.addEventListener("click", Choose));
        document.addEventListener("reset", Reset, true);
        // Observe live ancestors through the shared observer. Paint only: an invalid
        // draft in the auxiliary hex field must not be overwritten.
        Sync();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            Picker.removeEventListener("input", Sync);
            Picker.removeEventListener("change", Sync);
            Alpha?.removeEventListener("input", FromAlpha);
            Alpha?.removeEventListener("change", FromAlpha);
            Forced.forEach((E) => (E.disabled = false));
            Forced.clear();
            AlphaOutput.forEach((E, I) => (E.textContent = OldAlphaOutput[I]));
            Hex?.removeEventListener("input", FromHex);
            Hex?.removeEventListener("change", FromHex);
            document.removeEventListener("reset", Reset, true);
            Swatches.forEach((E) => E.removeEventListener("click", Choose));
            Hidden.forEach(([E, V]) => (E.hidden = V));
            if (Hex) {
                Hex.value = OldHex;
                OldInvalid === null
                    ? Hex.removeAttribute("aria-invalid")
                    : Hex.setAttribute("aria-invalid", OldInvalid);
            }
            OldSwatches.forEach(([E, V]) => {
                V === null ? E.removeAttribute("aria-pressed") : E.setAttribute("aria-pressed", V);
            });
            OldPreview.forEach(([E, V, Priority]) =>
                V
                    ? E.style.setProperty("--es-color-preview", V, Priority)
                    : E.style.removeProperty("--es-color-preview"),
            );
            Output.forEach((E, I) => (E.textContent = OldOutput[I]));
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            picker: Picker,
            controls: [Picker, Alpha, Hex, ...Swatches].filter(Boolean),
            wasConnected: Root.isConnected,
            paint: Paint,
            dispose: Dispose,
        };
        Dispose.refresh = Sync;
        Roots.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.colorpicker = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-color]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.transferlist) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects selection and transfers between lists.
     * [FR] Relie la sélection et les transferts entre listes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected transfer list.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-transfer]") === Root);
        const Source = Own("select[multiple][data-es-transfer-source]"),
            Fallback = Own("[data-es-transfer-fallback]"),
            Panel = Own("[data-es-transfer-panel]"),
            Left = Own("select[multiple][data-es-transfer-available]"),
            Right = Own("select[multiple][data-es-transfer-selected]");
        const Add = Own("button[type=button][data-es-transfer-add]"),
            Remove = Own("button[type=button][data-es-transfer-remove]"),
            All = Own("button[type=button][data-es-transfer-add-all]"),
            None = Own("button[type=button][data-es-transfer-remove-all]");
        const Count = Own("[data-es-transfer-count]"),
            ErrorValue = Own("[data-es-transfer-error]"),
            Status = Own("[data-es-transfer-status]");
        if (
            !Source ||
            !Fallback ||
            !Fallback.contains(Source) ||
            !Panel ||
            !Left ||
            !Right ||
            !Add ||
            !Remove ||
            Left.name ||
            Right.name ||
            (Source.required && !ErrorValue)
        )
            return () => {};
        const Saved = [Fallback, Panel, ErrorValue, Status].filter(Boolean).map((E) => [E, E.hidden]);
        const Buttons = [Add, Remove, All, None].filter(Boolean),
            OriginalDisabled = new Map([Left, Right, ...Buttons].map((E) => [E, E.disabled]));
        const CountText = Count?.textContent,
            ErrorText = ErrorValue?.textContent,
            OriginalLeft = [...Left.childNodes],
            OriginalRight = [...Right.childNodes];
        const Form = Source.form,
            Doc = Root.ownerDocument;
        let Active = true,
            Options = [];
        const Belongs = () => Active && Source.closest("[data-es-transfer]") === Root;
        const Unusable = (O) =>
            O.disabled || O.hidden || O.parentElement?.matches("optgroup[disabled],optgroup[hidden]");
        function Available(Select, OnlySelected) {
            return [...Select.options].filter(
                (O) => !O.disabled && !O.hidden && (!OnlySelected || O.selected),
            );
        }
        function Controls() {
            const Disabled = Source.matches(":disabled");
            Left.disabled = Disabled || OriginalDisabled.get(Left);
            Right.disabled = Disabled || OriginalDisabled.get(Right);
            for (const [B, Select, Selected] of [
                [Add, Left, true],
                [Remove, Right, true],
                [All, Left, false],
                [None, Right, false],
            ])
                if (B)
                    B.disabled =
                        Disabled ||
                        OriginalDisabled.get(B) ||
                        Select.matches(":disabled") ||
                        !Available(Select, Selected).length;
        }
        function Refresh() {
            if (!Belongs()) return;
            // Preserve the temporary highlights by the source option identity, not its
            // index, which may change when application code inserts or renames options.
            const Highlighted = new Map(
                [Left, Right].map((Select) => [
                    Select,
                    new Set([...Select.selectedOptions].map((O) => Options[Number(O.value)])),
                ]),
            );
            Options = [...Source.options];
            // The named native select remains the only submitted field.
            for (const [Select, Selected] of [
                [Left, false],
                [Right, true],
            ]) {
                const Nodes = Options.flatMap((O, I) => {
                    if (O.selected !== Selected || O.hidden || O.parentElement?.matches("optgroup[hidden]"))
                        return [];
                    const N = document.createElement("option");
                    N.value = String(I);
                    N.textContent = O.label;
                    N.disabled = Unusable(O);
                    N.selected = !N.disabled && Highlighted.get(Select).has(O);
                    return [N];
                });
                Select.replaceChildren(...Nodes);
            }
            if (Count) Count.textContent = String(Options.filter((O) => O.selected && !Unusable(O)).length);
            if (ErrorValue && Source.validity.valid) {
                ErrorValue.hidden = true;
                ErrorValue.textContent = "";
            }
            Controls();
        }
        function Move(From, To, OnlySelected) {
            if (!Belongs() || Source.matches(":disabled") || From.matches(":disabled")) return;
            const Before = Doc.activeElement;
            const Chosen = Available(From, OnlySelected)
                .map((O) => Options[Number(O.value)])
                .filter((O) => O && O.closest("select") === Source && !Unusable(O));
            if (!Chosen.length) return;
            Chosen.forEach((O) => (O.selected = To));
            Source.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Belongs()) return;
            Source.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            if (!Belongs()) return;
            const Current = Doc.activeElement,
                Destination = To ? Right : Left;
            if (
                (Current === Before || Current === Doc.body || Current === Doc.documentElement) &&
                !Destination.matches(":disabled")
            )
                Destination.focus({
                    preventScroll: true,
                });
        }
        const Bind = (From, To, Selected) => (EventValue) => {
            const B = EventValue.currentTarget;
            if (B.closest("[data-es-transfer]") === Root && !B.matches(":disabled")) Move(From, To, Selected);
        };
        const Listeners = [
            [Add, Bind(Left, true, true)],
            [Remove, Bind(Right, false, true)],
            [All, Bind(Left, true, false)],
            [None, Bind(Right, false, false)],
        ].filter(([E]) => E);
        const Invalid = (EventValue) => {
            if (!ErrorValue) return;
            EventValue.preventDefault();
            ErrorValue.textContent = Source.validationMessage;
            ErrorValue.hidden = false;
            if (![Left, Right].includes(document.activeElement))
                Left.focus({
                    preventScroll: false,
                });
        };
        const Reset = () =>
            setTimeout(() => {
                if (Active) {
                    if (ErrorValue) {
                        ErrorValue.hidden = true;
                        ErrorValue.textContent = "";
                    }
                    Refresh();
                }
            }, 0);
        Fallback.hidden = true;
        Panel.hidden = false;
        if (Status) Status.hidden = false;
        Listeners.forEach(([E, Fn]) => E.addEventListener("click", Fn));
        Left.addEventListener("change", Controls);
        Right.addEventListener("change", Controls);
        Source.addEventListener("input", Refresh);
        Source.addEventListener("change", Refresh);
        Source.addEventListener("invalid", Invalid);
        Form?.addEventListener("reset", Reset);
        const Observer = new MutationObserver((Records) => {
            if (!Belongs()) return;
            // Source/fieldset disabled changes need only update controls; option changes
            // rebuild the mirrors while preserving selected identities.
            if (
                Records.some((R) =>
                    R.target === Source
                        ? R.type !== "attributes" || R.attributeName !== "disabled"
                        : Source.contains(R.target),
                )
            )
                Refresh();
            else Controls();
        });
        Observer.observe(Source, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["disabled", "hidden", "label", "selected", "value"],
        });
        const Fieldsets = new Set();
        for (const Element of [Source, Left, Right, ...Buttons])
            for (let Ancestor = Element.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
                if (Ancestor instanceof HTMLFieldSetElement) Fieldsets.add(Ancestor);
        Fieldsets.forEach((E) =>
            Observer.observe(E, {
                attributes: true,
                attributeFilter: ["disabled"],
            }),
        );
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Listeners.forEach(([E, Fn]) => E.removeEventListener("click", Fn));
            Left.removeEventListener("change", Controls);
            Right.removeEventListener("change", Controls);
            Source.removeEventListener("input", Refresh);
            Source.removeEventListener("change", Refresh);
            Source.removeEventListener("invalid", Invalid);
            Form?.removeEventListener("reset", Reset);
            Left.replaceChildren(...OriginalLeft);
            Right.replaceChildren(...OriginalRight);
            Saved.forEach(([E, V]) => (E.hidden = V));
            OriginalDisabled.forEach((V, E) => (E.disabled = V));
            if (Count) Count.textContent = CountText;
            if (ErrorValue) ErrorValue.textContent = ErrorText;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.transferlist = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-transfer]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.textfield) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects text-field feedback and length constraints.
     * [FR] Relie les indications des champs texte et les contraintes de longueur.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected text field.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-text-field]") === Root);
        const Field = Own("[data-es-text-input]"),
            Counter = Own("[data-es-text-counter]"),
            NumberValue = Own("[data-es-text-count]"),
            Maximum = Own("[data-es-text-maximum]"),
            Status = Own("[data-es-text-status]");
        const Supported =
            Field instanceof HTMLTextAreaElement ||
            (Field instanceof HTMLInputElement &&
                ["text", "search", "url", "email", "tel"].includes(Field.type));
        if (!Supported) return () => {};
        const Original = [Counter, Status].filter(Boolean).map((E) => [E, E.hidden, E.textContent]);
        const OldDescription = Field.getAttribute("aria-describedby");
        const OldNumber = NumberValue?.textContent,
            OldMaximum = Maximum?.textContent,
            OldState = Root.getAttribute("data-es-text-limit"),
            OldReady = Root.getAttribute("data-es-text-ready");
        // Match the native maxlength unit (UTF-16 code units), not user-perceived glyphs.
        const Adaptive = Field instanceof HTMLTextAreaElement && Root.hasAttribute("data-es-text-adaptive");
        const NativeSize = globalThis.CSS?.supports("field-sizing", "content");
        const OriginalHeight = Field.style.height,
            OriginalOverflow = Field.style.overflowY;
        let Active = true,
            Observer = null,
            Frame = 0,
            LastWidth = -1;
        function Resize() {
            if (!Active || !Adaptive || NativeSize || !Field.getClientRects().length) return;
            const Style = getComputedStyle(Field),
                Border = (parseFloat(Style.borderTopWidth) || 0) + (parseFloat(Style.borderBottomWidth) || 0);
            Field.style.height = "auto";
            const Max = parseFloat(Style.maxHeight),
                Min = parseFloat(Style.minHeight) || 0;
            const Needed = Field.scrollHeight + Border;
            Field.style.height = Math.max(Min, Number.isFinite(Max) ? Math.min(Max, Needed) : Needed) + "px";
            Field.style.overflowY = Number.isFinite(Max) && Needed > Max ? "auto" : "hidden";
        }
        function Schedule() {
            if (!Frame)
                Frame = requestAnimationFrame(() => {
                    Frame = 0;
                    Resize();
                });
        }
        function Refresh() {
            if (!Active) return;
            const Length = Field.value.length,
                Max = Field.maxLength;
            if (NumberValue)
                NumberValue.textContent = String(
                    Root.dataset.esTextMode === "remaining" && Max >= 0 ? Max - Length : Length,
                );
            if (Maximum) Maximum.textContent = Max >= 0 ? String(Max) : "";
            const Raw = Root.dataset.esTextThreshold,
                Threshold = Raw && Number.isFinite(Number(Raw)) ? Math.max(0, Number(Raw)) : 10;
            let State = "";
            if (Max >= 0)
                State =
                    Length > Max ? "over" : Length === Max ? "full" : Max - Length <= Threshold ? "near" : "";
            if (State) Root.dataset.esTextLimit = State;
            else Root.removeAttribute("data-es-text-limit");
            if (Status) {
                const Message = State ? Status.getAttribute("data-es-text-" + State) || "" : "";
                if (Status.textContent !== Message) Status.textContent = Message;
                Status.hidden = !Message;
            }
            Resize();
        }
        const Reset = () => setTimeout(Refresh, 0);
        if (Counter) {
            Counter.hidden = false;
            if (Counter.id)
                Field.setAttribute(
                    "aria-describedby",
                    [...new Set((OldDescription ?? "").split(/\s+/).filter(Boolean).concat(Counter.id))].join(
                        " ",
                    ),
                );
        }
        if (Status) {
            Status.hidden = true;
            Status.textContent = "";
        }
        Root.setAttribute("data-es-text-ready", "");
        const Form = Field.form;
        Field.addEventListener("input", Refresh);
        Field.addEventListener("change", Refresh);
        Form?.addEventListener("reset", Reset);
        const Constraints = new MutationObserver(Refresh);
        Constraints.observe(Field, {
            attributes: true,
            attributeFilter: ["maxlength", "value"],
        });
        Constraints.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-text-mode", "data-es-text-threshold"],
        });
        if (Status)
            Constraints.observe(Status, {
                attributes: true,
                attributeFilter: ["data-es-text-near", "data-es-text-full", "data-es-text-over"],
            });
        if (Adaptive && !NativeSize) {
            if (globalThis.ResizeObserver) {
                Observer = new ResizeObserver((Entries) => {
                    const Width = Entries[0]?.contentRect.width;
                    if (Width !== LastWidth) {
                        LastWidth = Width;
                        Schedule();
                    }
                });
                Observer.observe(Root);
            }
            window.addEventListener("resize", Schedule);
            document.fonts?.ready.then(() => {
                if (Active) Schedule();
            });
        }
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Field.removeEventListener("input", Refresh);
            Field.removeEventListener("change", Refresh);
            Form?.removeEventListener("reset", Reset);
            Constraints.disconnect();
            Observer?.disconnect();
            window.removeEventListener("resize", Schedule);
            if (Frame) cancelAnimationFrame(Frame);
            if (Adaptive && !NativeSize) {
                Field.style.height = OriginalHeight;
                Field.style.overflowY = OriginalOverflow;
            }
            Original.forEach(([E, V, Text]) => {
                E.hidden = V;
                if (E === Status) E.textContent = Text;
            });
            if (NumberValue) NumberValue.textContent = OldNumber;
            if (Maximum) Maximum.textContent = OldMaximum;
            OldDescription === null
                ? Field.removeAttribute("aria-describedby")
                : Field.setAttribute("aria-describedby", OldDescription);
            OldState === null
                ? Root.removeAttribute("data-es-text-limit")
                : Root.setAttribute("data-es-text-limit", OldState);
            OldReady === null
                ? Root.removeAttribute("data-es-text-ready")
                : Root.setAttribute("data-es-text-ready", OldReady);
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.textfield = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-text-field]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.imagecompare) return;
    const Roots = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Blocked = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    function Register(Record) {
        Registered.add(Record);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (
                        (!Entry.root.isConnected && Entry.wasConnected) ||
                        Entry.range.closest("[data-es-compare]") !== Entry.root
                    ) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.root.isConnected) Entry.wasConnected = true;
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
                        Entry.refresh();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "disabled",
                    "hidden",
                    "inert",
                    "aria-disabled",
                    "min",
                    "max",
                    "step",
                    "value",
                    "form",
                    "id",
                ],
            });
        }
    }
    function Unregister(Record) {
        Registered.delete(Record);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Connects image-comparison position and controls.
     * [FR] Relie la position et les contrôles de comparaison d’images.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected image comparison.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-compare]") === Root);
        const Stage = Own("[data-es-compare-stage]")[0],
            Layers = Own("[data-es-compare-layer]"),
            Range = Own("input[type=range][data-es-compare-range]")[0],
            Controls = Own("[data-es-compare-controls]")[0],
            Output = Own("[data-es-compare-output]")[0];
        const Reset = Own("button[type=button][data-es-compare-reset]")[0];
        if (!Stage || Layers.length !== 2 || !Layers.every((E) => Stage.contains(E)) || !Range || !Controls)
            return () => {};
        const OriginalReady = Root.getAttribute("data-es-compare-ready"),
            OldPosition = Stage.style.getPropertyValue("--es-compare-position"),
            OldPriority = Stage.style.getPropertyPriority("--es-compare-position"),
            OldHidden = Controls.getAttribute("hidden"),
            OldOutput = Output?.textContent;
        const Start = Range.valueAsNumber;
        let Active = true,
            ForcedReset = false;
        const Belongs = () => Active && Range.closest("[data-es-compare]") === Root;
        function UpdateReset() {
            if (!Belongs() || !Reset || Reset.closest("[data-es-compare]") !== Root) return;
            if (Blocked(Range) && !Reset.matches(":disabled")) {
                Reset.disabled = true;
                ForcedReset = true;
            } else if (!Blocked(Range) && ForcedReset) {
                Reset.disabled = false;
                ForcedReset = false;
            }
        }
        function Refresh() {
            if (!Belongs()) return;
            UpdateReset();
            const Min = Range.min === "" ? 0 : Number(Range.min),
                Max = Range.max === "" ? 100 : Number(Range.max),
                Value = Range.valueAsNumber;
            if (!Number.isFinite(Min) || !Number.isFinite(Max) || !Number.isFinite(Value) || Max <= Min)
                return;
            const Percent = Math.max(0, Math.min(100, ((Value - Min) / (Max - Min)) * 100));
            Stage.style.setProperty("--es-compare-position", Percent + "%");
            if (Output) Output.textContent = String(Math.round(Percent));
        }
        function Restore(EventValue) {
            if (
                EventValue.defaultPrevented ||
                !Belongs() ||
                !Root.isConnected ||
                Blocked(Range) ||
                !Reset ||
                Blocked(Reset) ||
                Reset.closest("[data-es-compare]") !== Root
            )
                return;
            Range.valueAsNumber = Start;
            Range.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (Belongs())
                Range.dispatchEvent(
                    new Event("change", {
                        bubbles: true,
                    }),
                );
        }
        const FormReset = (EventValue) => {
            if (EventValue.target === Range.form)
                setTimeout(() => {
                    if (Active && EventValue.target === Range.form && !EventValue.defaultPrevented) Refresh();
                }, 0);
        };
        Root.setAttribute("data-es-compare-ready", "");
        Controls.hidden = false;
        Range.addEventListener("input", Refresh);
        Range.addEventListener("change", Refresh);
        Reset?.addEventListener("click", Restore);
        document.addEventListener("reset", FormReset, true);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            Range.removeEventListener("input", Refresh);
            Range.removeEventListener("change", Refresh);
            Reset?.removeEventListener("click", Restore);
            document.removeEventListener("reset", FormReset, true);
            OriginalReady === null
                ? Root.removeAttribute("data-es-compare-ready")
                : Root.setAttribute("data-es-compare-ready", OriginalReady);
            OldPosition
                ? Stage.style.setProperty("--es-compare-position", OldPosition, OldPriority)
                : Stage.style.removeProperty("--es-compare-position");
            OldHidden === null
                ? Controls.removeAttribute("hidden")
                : Controls.setAttribute("hidden", OldHidden);
            if (ForcedReset) Reset.disabled = false;
            if (Output) Output.textContent = OldOutput;
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            range: Range,
            controls: [Range, Reset].filter(Boolean),
            wasConnected: Root.isConnected,
            refresh: Refresh,
            dispose: Dispose,
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.imagecompare = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-compare]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.lightbox) return;
    const Roots = new WeakMap(),
        LinkStates = new WeakMap();
    /**
     * [EN] Connects gallery selection and enlarged media.
     * [FR] Relie la sélection de galerie et les médias agrandis.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected image gallery.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-lightbox]") === Root);
        const Dialog = Own("dialog[data-es-lightbox-dialog]")[0];
        if (!Dialog || typeof Dialog.showModal !== "function") return () => {};
        // A thumbnail link may itself carry data-es-lightbox-caption. Only the
        // dialog's own contents can be the rendered image, legend or controls.
        const Part = (S) => Own(S).find((E) => Dialog.contains(E));
        const Image = Part("img[data-es-lightbox-image]"),
            Caption = Part("[data-es-lightbox-caption]"),
            Status = Part("[data-es-lightbox-status]"),
            Prev = Part("button[data-es-lightbox-prev]"),
            Next = Part("button[data-es-lightbox-next]"),
            Original = Part("a[data-es-lightbox-original]");
        if (!Image || !Caption) return () => {};
        const Allowed = (A) => {
            try {
                return ["http:", "https:", "file:"].includes(new URL(A.href, document.baseURI).protocol);
            } catch {
                return false;
            }
        };
        const Links = () =>
            Own("a[href][data-es-lightbox-link]").filter(
                (A) =>
                    !Dialog.contains(A) &&
                    !A.hasAttribute("download") &&
                    ["", "_self"].includes(A.target) &&
                    Allowed(A),
            );
        const Saved = new Map(),
            OwnedLinks = new Set(),
            Owner = {},
            Initial = (El, Keys) => {
                if (El && !Saved.has(El))
                    Saved.set(
                        El,
                        Keys.map((K) => [K, El.getAttribute(K)]),
                    );
            };
        Initial(Root, ["data-es-lightbox-ready"]);
        Initial(Image, ["src", "alt"]);
        Initial(Original, ["href"]);
        Initial(Prev, ["aria-disabled", "hidden"]);
        Initial(Next, ["aria-disabled", "hidden"]);
        const OldCaption = Caption.textContent,
            OldStatus = Status?.textContent;
        let Active = true,
            Items = [],
            Index = -1,
            Opener = null,
            BackdropPress = false;
        const Labels = (A) => ({
            alt: A.querySelector("img")?.alt ?? "",
            title:
                A.dataset.esLightboxCaption ??
                A.closest("figure")?.querySelector("figcaption")?.textContent ??
                A.querySelector("img")?.alt ??
                "",
        });
        function Render() {
            const A = Items[Index];
            if (!Active || !A) return;
            const { alt: Alt, title: Title } = Labels(A);
            if (Image.alt !== Alt) Image.alt = Alt;
            if (Image.src !== A.href) Image.src = A.href;
            if (Caption.textContent !== Title) Caption.textContent = Title;
            const Progress = Index + 1 + " / " + Items.length;
            if (Status && Status.textContent !== Progress) Status.textContent = Progress;
            if (Original && Original.href !== A.href) Original.href = A.href;
            // If a mutation leaves only one image, don't hide the focused navigation button.
            if (
                Dialog.open &&
                Items.length < 2 &&
                [Prev, Next].includes(Dialog.ownerDocument.activeElement)
            ) {
                const Fallback = Dialog.querySelector("[autofocus]:not(:disabled)") || Original || Dialog;
                Fallback.focus({
                    preventScroll: true,
                });
                if (!Active || !Dialog.open) return;
            }
            for (const [B, Edge] of [
                [Prev, Index === 0],
                [Next, Index === Items.length - 1],
            ])
                if (B) {
                    B.hidden = Items.length < 2;
                    B.setAttribute(
                        "aria-disabled",
                        String(
                            Items.length < 2 ||
                                (!Root.hasAttribute("data-es-lightbox-loop") && Edge) ||
                                B.disabled,
                        ),
                    );
                }
        }
        function Move(Delta) {
            if (!Active || !Dialog.open || Items.length < 2) return;
            const N = Index + Delta;
            Index = Root.hasAttribute("data-es-lightbox-loop")
                ? (N + Items.length) % Items.length
                : Math.max(0, Math.min(N, Items.length - 1));
            Render();
        }
        function Open(A) {
            if (!Active || Dialog.open) return false;
            const Candidates = Links(),
                CandidateIndex = Candidates.indexOf(A);
            if (CandidateIndex < 0) return false;
            Items = Candidates;
            Index = CandidateIndex;
            Opener = A;
            Render();
            try {
                Dialog.showModal();
                return true;
            } catch {
                Opener = null;
                return false;
            }
        }
        function LinkClick(E) {
            if (
                E.defaultPrevented ||
                E.button !== 0 ||
                E.ctrlKey ||
                E.metaKey ||
                E.shiftKey ||
                E.altKey ||
                !(E.target instanceof Element)
            )
                return;
            const A = E.target.closest("a[data-es-lightbox-link]");
            if (!A || A.closest("[data-es-lightbox]") !== Root) return;
            if (Open(A)) E.preventDefault();
        }
        const GoPrev = () => {
                if (Prev?.getAttribute("aria-disabled") !== "true") Move(-1);
            },
            GoNext = () => {
                if (Next?.getAttribute("aria-disabled") !== "true") Move(1);
            };
        function Keyboard(E) {
            if (
                E.defaultPrevented ||
                E.altKey ||
                E.ctrlKey ||
                E.metaKey ||
                E.shiftKey ||
                (E.target instanceof Element &&
                    E.target.closest("input,textarea,select,[contenteditable=true]"))
            )
                return;
            if (E.key === "Home" || E.key === "End") {
                E.preventDefault();
                Index = E.key === "Home" ? 0 : Items.length - 1;
                Render();
            } else if (E.key === "ArrowLeft" || E.key === "ArrowRight") {
                E.preventDefault();
                const Rtl = getComputedStyle(Dialog).direction === "rtl";
                Move((E.key === "ArrowRight" ? 1 : -1) * (Rtl ? -1 : 1));
            }
        }
        function Close() {
            // A previous close event can arrive during an immediate reopen.
            if (Dialog.open) return;
            const Focused = document.activeElement;
            if (
                Opener?.isConnected &&
                (!Focused ||
                    Focused === document.body ||
                    Focused === document.documentElement ||
                    Dialog.contains(Focused))
            )
                Opener.focus({
                    preventScroll: true,
                });
            Opener = null;
            BackdropPress = false;
            Items = [];
            Index = -1;
        }
        function Outside(E) {
            const R = Dialog.getBoundingClientRect();
            return (
                E.target === Dialog &&
                (E.clientX < R.left || E.clientX > R.right || E.clientY < R.top || E.clientY > R.bottom)
            );
        }
        const Down = (E) => {
                BackdropPress = Outside(E);
            },
            Up = (E) => {
                if (BackdropPress && Outside(E) && Root.hasAttribute("data-es-lightbox-backdrop"))
                    Dialog.close();
                BackdropPress = false;
            };
        Root.addEventListener("click", LinkClick);
        Prev?.addEventListener("click", GoPrev);
        Next?.addEventListener("click", GoNext);
        Dialog.addEventListener("keydown", Keyboard);
        Dialog.addEventListener("close", Close);
        Dialog.addEventListener("pointerdown", Down);
        Dialog.addEventListener("pointerup", Up);
        const Restore = (A, Key, Value) => {
            if (Value === null) A.removeAttribute(Key);
            else A.setAttribute(Key, Value);
        };
        const Release = (A) => {
            const State = LinkStates.get(A);
            if (State?.owner === Owner) {
                for (const [Key, Value] of State.baseline) Restore(A, Key, Value);
                LinkStates.delete(A);
            }
            OwnedLinks.delete(A);
        };
        const Mark = (A) => {
            const Previous = LinkStates.get(A),
                Baseline =
                    Previous?.baseline ??
                    ["aria-haspopup", "aria-controls"].map((Key) => [Key, A.getAttribute(Key)]);
            LinkStates.set(A, {
                owner: Owner,
                baseline: Baseline,
            });
            OwnedLinks.add(A);
            A.setAttribute("aria-haspopup", "dialog");
            if (Dialog.id) A.setAttribute("aria-controls", Dialog.id);
            else Restore(A, "aria-controls", Baseline.find(([Key]) => Key === "aria-controls")[1]);
        };
        const Refresh = () => {
            if (!Active) return;
            const Candidates = Links(),
                Eligible = new Set(Candidates);
            for (const A of OwnedLinks) if (!Eligible.has(A)) Release(A);
            for (const A of Candidates) Mark(A);
            if (Dialog.open && Items.length) {
                const Selected = Items[Index];
                Items = Candidates;
                if (!Items.length) {
                    Index = -1;
                    Dialog.close();
                    return;
                }
                const Retained = Items.indexOf(Selected);
                Index = Retained >= 0 ? Retained : Math.min(Math.max(0, Index), Items.length - 1);
                Render();
            }
        };
        Refresh();
        Root.setAttribute("data-es-lightbox-ready", "");
        const Observer = new MutationObserver(Refresh);
        Observer.observe(Root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "href",
                "src",
                "alt",
                "target",
                "download",
                "data-es-lightbox-link",
                "data-es-lightbox-caption",
                "data-es-lightbox",
                "id",
            ],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            for (const A of OwnedLinks) Release(A);
            if (Dialog.open) {
                Dialog.close();
                Close();
            }
            Root.removeEventListener("click", LinkClick);
            Prev?.removeEventListener("click", GoPrev);
            Next?.removeEventListener("click", GoNext);
            Dialog.removeEventListener("keydown", Keyboard);
            Dialog.removeEventListener("close", Close);
            Dialog.removeEventListener("pointerdown", Down);
            Dialog.removeEventListener("pointerup", Up);
            for (const [El, Attrs] of Saved)
                for (const [K, V] of Attrs) V === null ? El.removeAttribute(K) : El.setAttribute(K, V);
            Caption.textContent = OldCaption;
            if (Status) Status.textContent = OldStatus;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.lightbox = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-lightbox]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.repeater) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects repeated form groups and their controls.
     * [FR] Relie les groupes de formulaire répétables et leurs contrôles.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected repeating fields.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-repeat]") === Root);
        const List = Own("[data-es-repeat-list]")[0],
            Template = Own("template[data-es-repeat-template]")[0],
            Add = Own("button[type=button][data-es-repeat-add]")[0],
            Status = Own("[data-es-repeat-status]")[0];
        if (
            !List ||
            !Template ||
            !Add ||
            Template.content.children.length !== 1 ||
            !Template.content.firstElementChild.matches("[data-es-repeat-row]")
        )
            return () => {};
        const Rows = () => [...List.children].filter((E) => E.matches("[data-es-repeat-row]"));
        const Bound = (V, F) =>
            V !== undefined && /^\d+$/.test(V) && Number.isSafeInteger(Number(V)) ? Number(V) : F;
        const Min = Bound(Root.dataset.esRepeatMin, 0),
            Max = Math.max(Min, Bound(Root.dataset.esRepeatMax, Infinity));
        const Saved = new Map(),
            Initial = (El, Keys) => {
                if (El && !Saved.has(El))
                    Saved.set(
                        El,
                        Keys.map((K) => [K, El.getAttribute(K)]),
                    );
            };
        Initial(Root, ["data-es-repeat-ready"]);
        Initial(Add, ["hidden", "aria-disabled", "aria-controls"]);
        Initial(Status, ["hidden"]);
        const OldStatus = Status?.textContent;
        const NextIndex = () =>
            Rows().reduce((Next, E) => Math.max(Next, Bound(E.dataset.esRepeatRow, 0) + 1), 1);
        let Active = true,
            Serial = NextIndex();
        const Fields = (E) =>
            [...E.querySelectorAll("input:not([type=hidden]),select,textarea,button,[tabindex]")].filter(
                (X) => !X.disabled && !X.hidden && X.tabIndex >= 0 && X.getClientRects().length,
            );
        const FirstField = (E) => Fields(E).find((X) => X.matches("input,select,textarea")) ?? Fields(E)[0];
        function Announce(Message) {
            if (Status && Message) {
                Status.textContent = Message.replaceAll("{count}", String(Rows().length));
                Status.hidden = false;
            }
        }
        function Refresh() {
            const Count = Rows().length;
            Add.setAttribute("aria-disabled", String(Add.disabled || Count >= Max));
            Add.hidden = false;
            for (const Row of Rows()) {
                for (const Button of Row.querySelectorAll("button[type=button][data-es-repeat-remove]")) {
                    if (
                        Button.closest("[data-es-repeat]") !== Root ||
                        Button.closest("[data-es-repeat-row]") !== Row
                    )
                        continue;
                    Initial(Button, ["hidden", "aria-disabled"]);
                    Button.hidden = false;
                    Button.setAttribute("aria-disabled", String(Button.disabled || Count <= Min));
                }
            }
        }
        function Clone() {
            // Application code may have inserted rows since init, including fields without IDs.
            // Advance past those indices too while keeping our own sequence monotonic.
            Serial = Math.max(Serial, NextIndex());
            const Row = Template.content.firstElementChild.cloneNode(true),
                Attrs = ["id", "name", "for", "aria-labelledby", "aria-describedby", "aria-controls", "list"];
            for (let Tries = 0; Tries < 100; Tries++) {
                const Index = Serial++,
                    Nodes = [Row, ...Row.querySelectorAll("*")];
                if (!Number.isSafeInteger(Index)) return null;
                const Ids = Nodes.filter((E) => E.id).map((E) => E.id.replaceAll("__INDEX__", String(Index)));
                if (Ids.length !== new Set(Ids).size) return null;
                if (Ids.some((Id) => document.getElementById(Id))) continue;
                for (const El of Nodes)
                    for (const Attr of Attrs)
                        if (El.hasAttribute(Attr))
                            El.setAttribute(
                                Attr,
                                El.getAttribute(Attr).replaceAll("__INDEX__", String(Index)),
                            );
                Row.dataset.esRepeatRow = String(Index);
                return Row;
            }
            return null;
        }
        function AddRow() {
            if (!Active || Add.disabled || Rows().length >= Max) return;
            const Row = Clone();
            if (!Row) return;
            List.append(Row);
            Refresh();
            FirstField(Row)?.focus();
            Announce(Status?.dataset.esRepeatAdded);
            Root.dispatchEvent(
                new CustomEvent("enderstyle:repeat-add", {
                    bubbles: true,
                    detail: {
                        row: Row,
                        index: Row.dataset.esRepeatRow,
                    },
                }),
            );
        }
        function RemoveRow(Button) {
            const Row = Button.closest("[data-es-repeat-row]"),
                All = Rows(),
                Index = All.indexOf(Row);
            if (Index < 0 || Button.disabled || All.length <= Min) return;
            const Next = All[Index + 1] ?? All[Index - 1],
                HadFocus = Row.contains(document.activeElement);
            Row.remove();
            for (const El of Saved.keys()) if (Row.contains(El)) Saved.delete(El);
            Refresh();
            if (HadFocus) ((Next && FirstField(Next)) || Add).focus();
            Announce(Status?.dataset.esRepeatRemoved);
            Root.dispatchEvent(
                new CustomEvent("enderstyle:repeat-remove", {
                    bubbles: true,
                    detail: {
                        row: Row,
                        index: Row.dataset.esRepeatRow,
                    },
                }),
            );
        }
        function Click(E) {
            if (E.defaultPrevented || !(E.target instanceof Element)) return;
            const B = E.target.closest("button[type=button][data-es-repeat-remove]");
            if (!B || B.closest("[data-es-repeat]") !== Root) return;
            RemoveRow(B);
        }
        // Native form reset resets values of current rows; it deliberately does not destroy or recreate rows.
        Add.addEventListener("click", AddRow);
        List.addEventListener("click", Click);
        Root.setAttribute("data-es-repeat-ready", "");
        if (Status) Status.hidden = false;
        if (List.id) Add.setAttribute("aria-controls", List.id);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Add.removeEventListener("click", AddRow);
            List.removeEventListener("click", Click);
            for (const [El, Attrs] of Saved)
                for (const [K, V] of Attrs) V === null ? El.removeAttribute(K) : El.setAttribute(K, V);
            if (Status) Status.textContent = OldStatus;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.repeater = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-repeat]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.searchfield) return;
    const Roots = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Blocked = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    const Restore = (El, Key, Value) =>
        Value === null ? El.removeAttribute(Key) : El.setAttribute(Key, Value);
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (!Entry.root.isConnected && Entry.wasConnected) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.root.isConnected) Entry.wasConnected = true;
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
                        Entry.refresh();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "disabled",
                    "readonly",
                    "value",
                    "hidden",
                    "inert",
                    "aria-disabled",
                    "form",
                    "id",
                ],
            });
        }
    }
    function Unregister(State) {
        Registered.delete(State);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Connects search fields and clear controls.
     * [FR] Relie les champs de recherche et les contrôles d’effacement.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected search field.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-search-field]") === Root);
        const Input = Own("input[type=search][data-es-search-input]"),
            Clear = Own("button[type=button][data-es-search-clear]");
        if (!Input || !Clear) return () => {};
        const OldReady = Root.getAttribute("data-es-search-ready"),
            OldHidden = Clear.getAttribute("hidden"),
            OldDisabled = Clear.getAttribute("aria-disabled"),
            OldControls = Clear.getAttribute("aria-controls");
        let Active = true,
            AuthoredDisabled = OldDisabled,
            LastAria = OldDisabled;
        function Refresh() {
            if (!Active) return;
            const Current = Clear.getAttribute("aria-disabled");
            // aria-disabled is also an output: do not mistake our last value for an authored restriction.
            if (Current !== LastAria) AuthoredDisabled = Current;
            const Unavailable =
                Blocked(Input) ||
                Input.readOnly ||
                Clear.matches(":disabled") ||
                Clear.hasAttribute("inert") ||
                !!Clear.parentElement?.closest('[hidden],[inert],[aria-disabled="true"]') ||
                AuthoredDisabled === "true";
            const Hidden = Input.value === "" || Unavailable;
            if (Clear.hidden !== Hidden) Clear.hidden = Hidden;
            LastAria = String(Hidden);
            if (Current !== LastAria) Clear.setAttribute("aria-disabled", LastAria);
            const Id = Input.id || OldControls;
            if (Clear.getAttribute("aria-controls") !== Id) Restore(Clear, "aria-controls", Id);
        }
        function ClearValue(EventValue) {
            if (
                !Active ||
                EventValue.defaultPrevented ||
                !Root.isConnected ||
                Blocked(Clear) ||
                Blocked(Input) ||
                Input.readOnly ||
                Input.value === ""
            )
                return;
            Input.value = "";
            Input.focus({
                preventScroll: true,
            });
            if (!Active) return;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active) return;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            if (!Active) return;
            Refresh();
            Root.dispatchEvent(
                new CustomEvent("enderstyle:search-clear", {
                    bubbles: true,
                    detail: {
                        input: Input,
                    },
                }),
            );
        }
        const Reset = (EventValue) => {
            if (EventValue.target === Input.form)
                setTimeout(() => {
                    if (Active && EventValue.target === Input.form && !EventValue.defaultPrevented) Refresh();
                }, 0);
        };
        Root.setAttribute("data-es-search-ready", "");
        Input.addEventListener("input", Refresh);
        Input.addEventListener("change", Refresh);
        Input.addEventListener("search", Refresh);
        Clear.addEventListener("click", ClearValue);
        document.addEventListener("reset", Reset, true);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            Input.removeEventListener("input", Refresh);
            Input.removeEventListener("change", Refresh);
            Input.removeEventListener("search", Refresh);
            Clear.removeEventListener("click", ClearValue);
            document.removeEventListener("reset", Reset, true);
            Restore(Root, "data-es-search-ready", OldReady);
            Restore(Clear, "aria-disabled", OldDisabled);
            Restore(Clear, "aria-controls", OldControls);
            Restore(Clear, "hidden", OldHidden);
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            controls: [Input, Clear],
            wasConnected: Root.isConnected,
            refresh: Refresh,
            dispose: Dispose,
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.searchfield = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-search-field]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.conditional) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects conditional visibility of form sections.
     * [FR] Relie la visibilité conditionnelle des sections de formulaire.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected conditional field group.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-conditional]") === Root);
        const Controls = Own(
            "select[data-es-condition-control],input[type=radio][data-es-condition-control],input[type=checkbox][data-es-condition-control]",
        );
        const Targets = Own(
            "fieldset[data-es-condition-value],fieldset[data-es-condition-values],fieldset[data-es-condition-empty]",
        );
        if (!Controls.length || !Targets.length) return () => {};
        const Ready = Root.getAttribute("data-es-condition-ready"),
            Saved = Targets.map((E) => ({
                e: E,
                hidden: E.hidden,
                disabled: E.disabled,
            }));
        const Required = Own("[data-es-condition-required]")
            .filter(
                (E) =>
                    E instanceof HTMLInputElement ||
                    E instanceof HTMLSelectElement ||
                    E instanceof HTMLTextAreaElement,
            )
            .map((E) => ({
                e: E,
                required: E.required,
            }));
        const Forms = new Set(Controls.map((E) => E.form).filter(Boolean));
        let Active = true;
        const Values = () =>
            new Set(
                Controls.flatMap((E) =>
                    E instanceof HTMLSelectElement
                        ? [...E.selectedOptions].map((X) => X.value)
                        : E.checked
                          ? [E.value]
                          : [],
                ).filter((V) => V !== ""),
            );
        function Refresh() {
            if (!Active) return;
            const Chosen = Values(),
                Focused = document.activeElement;
            let Restore = false;
            for (const { e: E, hidden: Hidden, disabled: Disabled } of Saved) {
                const Rules = E.hasAttribute("data-es-condition-value")
                    ? [E.dataset.esConditionValue]
                    : (E.dataset.esConditionValues ?? "").trim().split(/\s+/).filter(Boolean);
                const Matches = E.hasAttribute("data-es-condition-empty")
                        ? Chosen.size === 0
                        : Rules.some((V) => Chosen.has(V)),
                    Show = E.hasAttribute("data-es-condition-not") ? !Matches : Matches;
                if ((!Show || Hidden) && E.contains(Focused)) Restore = true;
                E.hidden = Hidden || !Show;
                E.disabled = Disabled || Boolean(Hidden) || !Show;
            }
            for (const { e: E, required: Original } of Required) {
                const Owners = Targets.filter((T) => T.contains(E));
                E.required =
                    Original ||
                    Boolean(
                        Owners.length &&
                        Owners.every((T) => !T.hidden && !T.disabled) &&
                        !E.matches(":disabled"),
                    );
            }
            if (Restore) {
                const Focus = Controls.find((E) => !E.matches(":disabled") && E.getClientRects().length);
                Focus?.focus({
                    preventScroll: true,
                });
            }
        }
        const Reset = () => setTimeout(Refresh, 0);
        for (const Control of Controls) {
            Control.addEventListener("change", Refresh);
            Control.addEventListener("input", Refresh);
        }
        for (const Form of Forms) Form.addEventListener("reset", Reset);
        Root.setAttribute("data-es-condition-ready", "");
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            for (const Control of Controls) {
                Control.removeEventListener("change", Refresh);
                Control.removeEventListener("input", Refresh);
            }
            for (const Form of Forms) Form.removeEventListener("reset", Reset);
            for (const { e: E, hidden: Hidden, disabled: Disabled } of Saved) {
                E.hidden = Hidden;
                E.disabled = Disabled;
            }
            for (const { e: E, required: OriginalRequired } of Required) E.required = OriginalRequired;
            Ready === null
                ? Root.removeAttribute("data-es-condition-ready")
                : Root.setAttribute("data-es-condition-ready", Ready);
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.conditional = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-conditional]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.filefield) return;
    const Roots = new WeakMap();
    /**
     * [EN] Synchronizes file inputs and their feedback.
     * [FR] Synchronise les champs de fichiers et leurs indications.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected native file field.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-file-field]") === Root);
        const Input = Own("input[type=file][data-es-file-input]"),
            List = Own("[data-es-file-list]"),
            Clear = Own("button[type=button][data-es-file-clear]"),
            Status = Own("[data-es-file-status]");
        if (!Input || !List) return () => {};
        const Ready = Root.getAttribute("data-es-file-ready"),
            OldList = [...List.childNodes],
            OldHidden = List.hidden,
            OldClear = Clear?.hidden,
            OldStatus = Status?.textContent,
            OldStatusHidden = Status?.hidden,
            Form = Input.form;
        let Active = true,
            CanRemove = typeof DataTransfer === "function" && Root.hasAttribute("data-es-file-removable");
        const Doc = Root.ownerDocument,
            Belongs = () => Active && Input.closest("[data-es-file-field]") === Root;
        const Current = () => Array.from(Input.files ?? []),
            Available = () => Belongs() && !Input.matches(":disabled");
        const Locale = Root.closest("[lang]")?.lang || document.documentElement.lang || undefined;
        const Format = (Size) => {
            try {
                return new Intl.NumberFormat(Locale, {
                    style: "unit",
                    unit: "byte",
                    unitDisplay: "short",
                    notation: "compact",
                    maximumFractionDigits: 1,
                }).format(Size);
            } catch {
                return String(Size) + " B";
            }
        };
        function Emit() {
            if (!Belongs()) return false;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Belongs()) return false;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            return Belongs();
        }
        function Refresh() {
            if (!Belongs()) return;
            const Files = Current();
            List.replaceChildren();
            List.hidden = !Files.length;
            for (const [Index, File] of Files.entries()) {
                const Item = document.createElement("li");
                Item.className = "es-file-field__item";
                const Name = document.createElement("span");
                Name.className = "es-file-field__name";
                Name.textContent = File.name;
                const Size = document.createElement("span");
                Size.className = "es-file-field__size";
                Size.textContent = Format(File.size);
                Item.append(Name, Size);
                if (CanRemove && Available()) {
                    const Button = document.createElement("button");
                    Button.type = "button";
                    Button.className = "es-button es-button--secondary es-button--sm";
                    Button.dataset.esFileRemove = String(Index);
                    Button.textContent = Root.dataset.esFileRemoveLabel || "×";
                    Button.setAttribute(
                        "aria-label",
                        (Root.dataset.esFileRemoveName || "{name}").replaceAll("{name}", File.name),
                    );
                    Item.append(Button);
                }
                List.append(Item);
            }
            if (Clear) Clear.hidden = !Files.length || !Available() || Clear.matches(":disabled");
            if (Status) {
                Status.hidden = false;
                Status.textContent = (
                    Files.length ? Status.dataset.esFileCount || "" : Status.dataset.esFileEmpty || ""
                ).replaceAll("{count}", String(Files.length));
            }
        }
        function Remove(Index) {
            const Files = Current();
            if (
                !Active ||
                !Available() ||
                !CanRemove ||
                !Number.isInteger(Index) ||
                Index < 0 ||
                Index >= Files.length
            )
                return;
            const Before = Doc.activeElement;
            try {
                const Dt = new DataTransfer();
                Files.forEach((F, I) => {
                    if (I !== Index) Dt.items.add(F);
                });
                Input.files = Dt.files;
            } catch {
                CanRemove = false;
                Refresh();
                Input.focus();
                return;
            }
            if (!Emit() || !Available()) return;
            const Focused = Doc.activeElement;
            if (Focused === Before || Focused === Doc.body || Focused === Doc.documentElement) {
                const Buttons = List.querySelectorAll("[data-es-file-remove]");
                (Buttons[Math.min(Index, Buttons.length - 1)] ?? Input).focus({
                    preventScroll: true,
                });
            }
        }
        const Click = (E) => {
            if (E.defaultPrevented || !(E.target instanceof Element)) return;
            const B = E.target.closest("button[data-es-file-remove]");
            if (
                !B ||
                !List.contains(B) ||
                B.closest("[data-es-file-field]") !== Root ||
                B.matches(":disabled")
            )
                return;
            Remove(Number(B.dataset.esFileRemove));
        };
        function ClearList() {
            if (
                !Active ||
                !Available() ||
                Clear?.closest("[data-es-file-field]") !== Root ||
                Clear?.matches(":disabled") ||
                !Current().length
            )
                return;
            Input.value = "";
            Input.focus({
                preventScroll: true,
            });
            Emit();
        }
        const Reset = () => setTimeout(Refresh, 0);
        Root.setAttribute("data-es-file-ready", "");
        Input.addEventListener("change", Refresh);
        List.addEventListener("click", Click);
        Clear?.addEventListener("click", ClearList);
        Form?.addEventListener("reset", Reset);
        const Observer = typeof MutationObserver === "function" ? new MutationObserver(Refresh) : null;
        Observer?.observe(Input, {
            attributes: true,
            attributeFilter: ["disabled"],
        });
        if (Clear)
            Observer?.observe(Clear, {
                attributes: true,
                attributeFilter: ["disabled"],
            });
        const Fieldsets = new Set();
        for (const ElementValue of [Input, Clear].filter(Boolean))
            for (let Ancestor = ElementValue.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
                if (Ancestor instanceof HTMLFieldSetElement) Fieldsets.add(Ancestor);
        Fieldsets.forEach((E) =>
            Observer?.observe(E, {
                attributes: true,
                attributeFilter: ["disabled"],
            }),
        );
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer?.disconnect();
            Input.removeEventListener("change", Refresh);
            List.removeEventListener("click", Click);
            Clear?.removeEventListener("click", ClearList);
            Form?.removeEventListener("reset", Reset);
            List.replaceChildren(...OldList);
            List.hidden = OldHidden;
            if (Clear) Clear.hidden = OldClear;
            if (Status) {
                Status.hidden = OldStatusHidden;
                Status.textContent = OldStatus;
            }
            Ready === null
                ? Root.removeAttribute("data-es-file-ready")
                : Root.setAttribute("data-es-file-ready", Ready);
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.filefield = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-file-field]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.calendar) return;
    const Instances = new WeakMap(),
        EventStates = new WeakMap(),
        Selector = "[data-es-calendar]";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const MakeDate = (Y, M, D) => {
        const DateValue = new Date(0);
        DateValue.setUTCFullYear(Y, M, D);
        return DateValue;
    };
    const Iso = (DateValue) =>
        `${String(DateValue.getUTCFullYear()).padStart(4, "0")}-${String(DateValue.getUTCMonth() + 1).padStart(2, "0")}-${String(DateValue.getUTCDate()).padStart(2, "0")}`;
    const Parse = (Value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(Value ?? "") || Value.startsWith("0000")) return null;
        const [Y, M, D] = Value.split("-").map(Number),
            DateValue = MakeDate(Y, M - 1, D);
        return Iso(DateValue) === Value ? DateValue : null;
    };
    const MonthOf = (DateValue) => MakeDate(DateValue.getUTCFullYear(), DateValue.getUTCMonth(), 1);
    const ValidYear = (DateValue) => DateValue.getUTCFullYear() >= 1 && DateValue.getUTCFullYear() <= 9999;
    const Today = () => {
        const Now = new Date();
        return MakeDate(Now.getFullYear(), Now.getMonth(), Now.getDate());
    };
    const Shifted = (DateValue, Count) =>
        MakeDate(DateValue.getUTCFullYear(), DateValue.getUTCMonth(), DateValue.getUTCDate() + Count);
    const MonthShift = (DateValue, Count) => {
        const Month = MakeDate(DateValue.getUTCFullYear(), DateValue.getUTCMonth() + Count, 1);
        return MakeDate(
            Month.getUTCFullYear(),
            Month.getUTCMonth(),
            Math.min(
                DateValue.getUTCDate(),
                MakeDate(Month.getUTCFullYear(), Month.getUTCMonth() + 1, 0).getUTCDate(),
            ),
        );
    };
    /**
     * [EN] Connects month navigation and calendar selection.
     * [FR] Relie la navigation mensuelle et la sélection calendaire.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected calendar.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (S) => Array.from(Root.querySelectorAll(S)).find((El) => Owned(Root, El));
        const Field = Find("input[type=date][data-es-calendar-date]"),
            Panel = Find("[data-es-calendar-panel]"),
            Grid = Find("[data-es-calendar-grid]"),
            Heading = Find("[data-es-calendar-heading]"),
            Prev = Find("button[data-es-calendar-prev]"),
            Next = Find("button[data-es-calendar-next]"),
            Now = Find("button[data-es-calendar-today]"),
            Empty = Find("[data-es-calendar-empty]");
        if (
            !Field ||
            !Panel ||
            !Grid ||
            !Heading ||
            !Prev ||
            !Next ||
            !Now ||
            ![Grid, Heading, Prev, Next, Now].every((El) => Panel.contains(El))
        )
            return () => {};
        const Baseline = {
            panel: Panel.hidden,
            grid: [...Grid.childNodes],
            heading: [...Heading.childNodes],
            prev: Prev.disabled,
            next: Next.disabled,
            now: Now.disabled,
            empty: Empty?.hidden,
        };
        const Records = new Set(),
            Owner = {};
        let Active = true,
            View = MonthOf(Parse(Field.value) ?? Today()),
            FocusDate = null;
        const FindEvents = () =>
            Array.from(Root.querySelectorAll("[data-es-calendar-event]")).filter((El) => Owned(Root, El));
        const Locale = () => {
            try {
                return new Intl.Locale(Root.closest("[lang]")?.lang || document.documentElement.lang || "en")
                    .baseName;
            } catch {
                return "en";
            }
        };
        const WeekStart = () => {
            const Value = Root.dataset.esCalendarWeekStart;
            if (/^[0-6]$/.test(Value ?? "")) return Number(Value);
            try {
                const L = new Intl.Locale(Locale()),
                    Info = L.getWeekInfo?.() ?? L.weekInfo;
                return Info ? Info.firstDay % 7 : 1;
            } catch {
                return 1;
            }
        };
        const Formatter = (Options) =>
            new Intl.DateTimeFormat(Locale(), {
                ...Options,
                timeZone: "UTC",
                calendar: "gregory",
            });
        const Usable = () => Active && Owned(Root, Field) && !Field.matches(":disabled") && !Field.readOnly;
        const Available = (DateValue) => {
            if (!Usable() || !ValidYear(DateValue)) return false;
            // The unnamed detached clone follows the native date step/min/max rules.
            const Clone = Field.cloneNode(false);
            Clone.removeAttribute("name");
            Clone.value = Iso(DateValue);
            return Clone.value === Iso(DateValue) && Clone.validity.valid;
        };
        const Release = (El) => {
            const State = EventStates.get(El);
            if (State?.owner === Owner) {
                El.hidden = State.hidden;
                EventStates.delete(El);
            }
            Records.delete(El);
        };
        const UpdateEvents = () => {
            const Current = new Set(FindEvents()),
                Counts = new Map();
            let Visible = 0;
            for (const El of Records) if (!Current.has(El)) Release(El);
            for (const El of Current) {
                let State = EventStates.get(El);
                if (State?.owner !== Owner) {
                    State = {
                        owner: Owner,
                        hidden: State?.hidden ?? El.hidden,
                    };
                    EventStates.set(El, State);
                }
                Records.add(El);
                const DateValue = Parse(El.dataset.esCalendarEvent),
                    Key = DateValue ? Iso(DateValue) : null,
                    Initial = State.hidden;
                El.hidden = Initial || !DateValue || Iso(MonthOf(DateValue)) !== Iso(View);
                if (!El.hidden) Visible++;
                if (!Initial && Key) {
                    const Titles = Counts.get(Key) ?? [];
                    Titles.push(El.textContent.trim());
                    Counts.set(Key, Titles);
                }
            }
            if (Empty) Empty.hidden = Visible !== 0;
            return Counts;
        };
        const SetFocus = (DateValue) => {
            const B = Grid.querySelector(`button[data-es-calendar-day="${DateValue}"]`);
            if (B && !B.disabled) {
                FocusDate = DateValue;
                for (const Other of Grid.querySelectorAll("button[data-es-calendar-day]"))
                    Other.tabIndex = Other === B ? 0 : -1;
                return B;
            }
            return null;
        };
        function Render(RequestFocus = false) {
            if (!Active) return;
            const Focused = document.activeElement,
                WasInGrid = Grid.contains(Focused),
                DateFocus = Focused?.dataset.esCalendarDay;
            const Start = WeekStart(),
                MonthText = Formatter({
                    month: "long",
                    year: "numeric",
                }).format(View),
                Full = Formatter({
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                }),
                DayFormat = Formatter({
                    day: "numeric",
                }),
                WeekShort = Formatter({
                    weekday: "short",
                }),
                WeekLong = Formatter({
                    weekday: "long",
                }),
                Events = UpdateEvents(),
                Selected = Parse(Field.value),
                Current = Iso(Today());
            if (Heading.textContent !== MonthText) Heading.textContent = MonthText;
            Prev.disabled = Baseline.prev || !ValidYear(MonthShift(View, -1));
            Next.disabled = Baseline.next || !ValidYear(MonthShift(View, 1));
            Now.disabled = Baseline.now;
            const Table = document.createElement("table");
            Table.className = "es-calendar__table";
            Table.setAttribute("aria-label", MonthText);
            const Head = Table.createTHead().insertRow();
            for (let I = 0; I < 7; I++) {
                const Day = MakeDate(2023, 0, 1 + ((Start + I) % 7)),
                    Th = document.createElement("th");
                Th.scope = "col";
                Th.setAttribute("abbr", WeekLong.format(Day));
                Th.title = WeekLong.format(Day);
                Th.setAttribute("aria-label", WeekLong.format(Day));
                Th.textContent = WeekShort.format(Day);
                Head.append(Th);
            }
            const Body = Table.createTBody(),
                Offset = (View.getUTCDay() - Start + 7) % 7,
                Days = MakeDate(View.getUTCFullYear(), View.getUTCMonth() + 1, 0).getUTCDate(),
                Total = Math.ceil((Offset + Days) / 7) * 7;
            for (let I = 0; I < Total; I++) {
                const Row = I % 7 === 0 ? Body.insertRow() : Body.rows[Body.rows.length - 1],
                    Cell = Row.insertCell(),
                    DateValue = Shifted(View, I - Offset),
                    Key = Iso(DateValue);
                if (!ValidYear(DateValue) || DateValue.getUTCMonth() !== View.getUTCMonth()) {
                    Cell.className = "es-calendar__blank";
                    continue;
                }
                const ButtonValue = document.createElement("button");
                ButtonValue.type = "button";
                ButtonValue.className = "es-calendar__day";
                ButtonValue.dataset.esCalendarDay = Key;
                ButtonValue.tabIndex = -1;
                ButtonValue.disabled = !Available(DateValue);
                ButtonValue.setAttribute("aria-pressed", String(!!Selected && Iso(Selected) === Key));
                if (Key === Current) ButtonValue.setAttribute("aria-current", "date");
                const NumberValue = document.createElement("span");
                NumberValue.textContent = DayFormat.format(DateValue);
                ButtonValue.append(NumberValue);
                const Titles = Events.get(Key);
                ButtonValue.setAttribute(
                    "aria-label",
                    Full.format(DateValue) + (Titles?.length ? " — " + Titles.join(" · ") : ""),
                );
                if (Titles?.length) {
                    const Dot = document.createElement("span");
                    Dot.className = "es-calendar__event-dot";
                    Dot.setAttribute("aria-hidden", "true");
                    ButtonValue.append(Dot);
                }
                Cell.append(ButtonValue);
            }
            Grid.replaceChildren(Table);
            const Preferred = FocusDate ?? DateFocus ?? (Selected ? Iso(Selected) : Current);
            let Button = SetFocus(Preferred);
            if (!Button) {
                Button = Grid.querySelector("button:not(:disabled)");
                if (Button) Button = SetFocus(Button.dataset.esCalendarDay);
            }
            if (
                (RequestFocus || WasInGrid) &&
                Active &&
                Button &&
                (document.activeElement === document.body ||
                    document.activeElement === Focused ||
                    Grid.contains(document.activeElement))
            )
                Button.focus({
                    preventScroll: true,
                });
        }
        function SetView(DateValue, Focus = false) {
            if (!ValidYear(DateValue) || !Active) return;
            View = MonthOf(DateValue);
            FocusDate = Focus ? Iso(DateValue) : null;
            Render(Focus);
        }
        function Select(DateValue) {
            if (!Available(DateValue)) return;
            const Key = Iso(DateValue);
            if (Field.value === Key) return;
            Field.value = Key;
            FocusDate = Key;
            Field.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || !Owned(Root, Field) || Field.value !== Key) return;
            Field.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
        }
        function Input(EventValue) {
            if (EventValue.target !== Field || !Active) return;
            const DateValue = Parse(Field.value),
                Key = DateValue ? Iso(DateValue) : null;
            if (DateValue && Iso(MonthOf(DateValue)) !== Iso(View)) {
                View = MonthOf(DateValue);
                FocusDate = Key;
                Render();
                return;
            }
            // Selecting within the visible month only updates pressed state, keeping
            // the original day button and any application focus callback intact.
            for (const Button of Grid.querySelectorAll("button[data-es-calendar-day]"))
                Button.setAttribute("aria-pressed", String(Button.dataset.esCalendarDay === Key));
            if (Key) SetFocus(Key);
        }
        function Click(EventValue) {
            const Button = EventValue.target instanceof Element ? EventValue.target.closest("button") : null;
            if (!Active || !Owned(Root, Button) || Button.matches(":disabled")) return;
            if (Button === Prev) SetView(MonthShift(View, -1));
            else if (Button === Next) SetView(MonthShift(View, 1));
            else if (Button === Now) SetView(Today());
            else if (Grid.contains(Button) && Button.dataset.esCalendarDay) {
                const DateValue = Parse(Button.dataset.esCalendarDay);
                if (DateValue) Select(DateValue);
            }
        }
        function Keydown(EventValue) {
            const Button = EventValue.target;
            if (
                !Active ||
                !Owned(Root, Button) ||
                !Grid.contains(Button) ||
                !Button.matches("button[data-es-calendar-day]:not(:disabled)")
            )
                return;
            const DateValue = Parse(Button.dataset.esCalendarDay),
                Step = getComputedStyle(Root).direction === "rtl" ? -1 : 1;
            let Target;
            switch (EventValue.key) {
                case "ArrowLeft":
                    Target = Shifted(DateValue, -Step);
                    break;
                case "ArrowRight":
                    Target = Shifted(DateValue, Step);
                    break;
                case "ArrowUp":
                    Target = Shifted(DateValue, -7);
                    break;
                case "ArrowDown":
                    Target = Shifted(DateValue, 7);
                    break;
                case "Home":
                    Target = Shifted(DateValue, -((DateValue.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "End":
                    Target = Shifted(DateValue, 6 - ((DateValue.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "PageUp":
                    Target = MonthShift(DateValue, -1);
                    break;
                case "PageDown":
                    Target = MonthShift(DateValue, 1);
                    break;
                default:
                    return;
            }
            EventValue.preventDefault();
            if (!Available(Target)) return;
            if (Iso(MonthOf(Target)) !== Iso(View)) SetView(Target, true);
            else
                SetFocus(Iso(Target))?.focus({
                    preventScroll: true,
                });
        }
        function Reset(EventValue) {
            if (EventValue.target !== Field.form) return;
            setTimeout(() => {
                if (Active && !EventValue.defaultPrevented && EventValue.target === Field.form) {
                    View = MonthOf(Parse(Field.value) ?? Today());
                    FocusDate = null;
                    Render();
                }
            }, 0);
        }
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Keydown);
            Root.removeEventListener("input", Input);
            Root.removeEventListener("change", Input);
            document.removeEventListener("reset", Reset, true);
            Panel.hidden = Baseline.panel;
            Grid.replaceChildren(...Baseline.grid);
            Heading.replaceChildren(...Baseline.heading);
            Prev.disabled = Baseline.prev;
            Next.disabled = Baseline.next;
            Now.disabled = Baseline.now;
            if (Empty) Empty.hidden = Baseline.empty;
            for (const El of Records) Release(El);
            Instances.delete(Root);
        };
        // Observe author constraints and language/week configuration; never observe generated children.
        const Observer = new MutationObserver(() => {
            if (Active) Render();
        });
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-calendar-week-start", "lang", "dir"],
        });
        Observer.observe(Field, {
            attributes: true,
            attributeFilter: ["min", "max", "step", "disabled", "readonly", "required", "value"],
        });
        for (let Ancestor = Field.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        Instances.set(Root, Dispose);
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Keydown);
        Root.addEventListener("input", Input);
        Root.addEventListener("change", Input);
        document.addEventListener("reset", Reset, true);
        Panel.hidden = false;
        Render();
        Dispose.refresh = () => {
            if (Active) Render();
        };
        return Dispose;
    }
    Ns.calendar = Object.freeze({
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.taginput) return;
    const Instances = new WeakMap(),
        Selector = "[data-es-tag-input]";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const Integer = (Value, Fallback) =>
        /^\d+$/.test(Value ?? "") && Number.isSafeInteger(Number(Value)) ? Number(Value) : Fallback;
    // One line is one submitted value. Commas and other punctuation are ordinary text.
    const Values = (Text) =>
        Text.split("\n")
            .map((Raw, Index) => ({
                value: Raw.trim(),
                index: Index,
            }))
            .filter((Item) => Item.value !== "");
    const Key = (Value) => Value.normalize("NFC").toLowerCase();
    /**
     * [EN] Connects free-form tag entry and validation.
     * [FR] Relie la saisie libre d’étiquettes et leur validation.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected tag input.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (S) => Array.from(Root.querySelectorAll(S)).find((El) => Owned(Root, El));
        const Source = Find("textarea[data-es-tag-values]"),
            Details = Find("details[data-es-tag-source]"),
            Panel = Find("[data-es-tag-enhanced]"),
            Entry = Find("input[type=text][data-es-tag-entry]"),
            List = Find("[data-es-tag-list]"),
            Add = Find("button[type=button][data-es-tag-add]"),
            Status = Find("[data-es-tag-status]");
        if (
            !Source ||
            !Details ||
            !Panel ||
            !Entry ||
            !List ||
            !Add ||
            !Status ||
            Entry.name ||
            !Details.contains(Source) ||
            ![Entry, List, Add, Status].every((El) => Panel.contains(El))
        )
            return () => {};
        const Main = {
            panel: Panel.hidden,
            open: Details.open,
            list: [...List.childNodes],
            status: [...Status.childNodes],
            statusError: Status.getAttribute("data-es-tag-error"),
            entryDisabled: Entry.disabled,
            addDisabled: Add.disabled,
            entryForm: Entry.getAttribute("form"),
        };
        const DefaultMessages = {
            duplicate: "This tag already exists.",
            limit: "At most {max} tags are allowed.",
            minimum: "At least {min} tags are required.",
            length: "Each tag must contain at most {length} characters.",
            total: "The complete list is too long.",
            pending: "Add or clear the entered tag before submitting.",
            removeLabel: "Remove {value}",
            added: "Tag added: {value}.",
            removed: "Tag removed: {value}.",
        };
        const Message = (Name, Data = {}) => {
            let Text =
                Status.dataset["esTag" + Name[0].toUpperCase() + Name.slice(1)] ?? DefaultMessages[Name];
            for (const [K, V] of Object.entries(Data)) Text = Text.replaceAll("{" + K + "}", () => String(V));
            return Text;
        };
        const Bounds = () => {
            const Min = Math.max(Source.required ? 1 : 0, Integer(Root.dataset.esTagMin, 0));
            return {
                min: Min,
                max: Math.max(Min, Integer(Root.dataset.esTagMax, Infinity)),
                length: Integer(Root.dataset.esTagLength, Infinity),
            };
        };
        // Do not overwrite or clear a custom error owned by application code.
        const OwnedValidity = (El) => {
            let Last = null;
            return (Msg = "") => {
                if (
                    Last !== null &&
                    (!El.validity.customError || (El.willValidate && El.validationMessage !== Last))
                )
                    Last = null;
                if (!Msg) {
                    if (Last !== null) {
                        El.setCustomValidity("");
                        Last = null;
                    }
                    return;
                }
                if (El.validity.customError && Last === null) return;
                El.setCustomValidity(Msg);
                Last = Msg;
            };
        };
        const SourceValidity = OwnedValidity(Source),
            EntryValidity = OwnedValidity(Entry);
        let Active = true,
            RenderedValue = null,
            RenderedDisabled = null,
            LastSourceError = "";
        const Usable = () =>
            Active &&
            Owned(Root, Source) &&
            Owned(Root, Entry) &&
            !Source.matches(":disabled") &&
            !Source.readOnly &&
            !Main.entryDisabled &&
            !Entry.matches(":disabled") &&
            !Entry.readOnly;
        const ErrorFor = (Raw, { checkMin: CheckMin = true } = {}) => {
            const Tags = Values(Raw),
                Rules = Bounds(),
                Seen = new Set();
            for (const Tag of Tags) {
                const Id = Key(Tag.value);
                if (Seen.has(Id)) return Message("duplicate");
                Seen.add(Id);
                if (Tag.value.length > Rules.length) return Message("length", Rules);
            }
            if (Tags.length > Rules.max) return Message("limit", Rules);
            if (Source.maxLength >= 0 && Raw.length > Source.maxLength) return Message("total");
            if (CheckMin && Tags.length < Rules.min) return Message("minimum", Rules);
            return "";
        };
        const Available = () =>
            Active && Owned(Root, Source) && !Source.matches(":disabled") && !Source.readOnly;
        function Announce(Text, IsError = false) {
            if (!Active) return;
            if (Status.textContent !== Text) Status.textContent = Text;
            Status.toggleAttribute("data-es-tag-error", !!Text && IsError);
        }
        function MirrorForm() {
            const Association = Source.getAttribute("form");
            if (Association === null) Entry.removeAttribute("form");
            else Entry.setAttribute("form", Association);
        }
        function UpdateDraft(ErrorValue = "") {
            if (!Active) return;
            Add.disabled = Main.addDisabled || !Usable() || !Entry.value.trim();
            EntryValidity(Usable() && Entry.value.trim() ? ErrorValue || Message("pending") : "");
        }
        function Render() {
            if (!Active) return;
            const Disabled = !Available();
            Entry.disabled = Main.entryDisabled || Disabled;
            MirrorForm();
            const ErrorValue = Disabled ? "" : ErrorFor(Source.value),
                PreviousError = LastSourceError;
            LastSourceError = ErrorValue;
            SourceValidity(ErrorValue);
            UpdateDraft();
            if (RenderedValue === Source.value && RenderedDisabled === Disabled) {
                if (ErrorValue || ErrorValue !== PreviousError) Announce(ErrorValue, !!ErrorValue);
                return;
            }
            RenderedValue = Source.value;
            RenderedDisabled = Disabled;
            const Content = document.createDocumentFragment();
            for (const Tag of Values(Source.value)) {
                const Chip = document.createElement("li");
                Chip.className = "es-chip";
                const Label = document.createElement("span");
                Label.className = "es-chip__label";
                Label.textContent = Tag.value;
                const RemoveValue = document.createElement("button");
                RemoveValue.type = "button";
                RemoveValue.className = "es-chip__close";
                RemoveValue.dataset.esTagRemove = String(Tag.index);
                RemoveValue.textContent = "×";
                RemoveValue.disabled = Disabled;
                RemoveValue.setAttribute(
                    "aria-label",
                    Message("removeLabel", {
                        value: Tag.value,
                    }),
                );
                Chip.append(Label, RemoveValue);
                Content.append(Chip);
            }
            List.replaceChildren(Content);
            Announce(ErrorValue, !!ErrorValue);
        }
        function Commit(Raw) {
            if (!Available()) return false;
            Source.value = Raw;
            Source.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || !Owned(Root, Source) || !Root.isConnected) return false;
            if (Source.value !== Raw) {
                Render();
                return false;
            }
            Source.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            if (!Active || !Owned(Root, Source) || !Root.isConnected) return false;
            if (Source.value !== Raw) {
                Render();
                return false;
            }
            return true;
        }
        function Append() {
            if (!Usable() || Main.addDisabled) return;
            const Value = Entry.value.trim();
            if (!Value) return;
            const Previous = Source.value,
                Raw = Previous + (Previous && !Previous.endsWith("\n") ? "\n" : "") + Value,
                ErrorValue = ErrorFor(Raw, {
                    checkMin: false,
                });
            if (ErrorValue) {
                UpdateDraft(ErrorValue);
                Announce(ErrorValue, true);
                return;
            }
            Entry.value = "";
            EntryValidity("");
            UpdateDraft();
            const Focused = document.activeElement;
            if (!Commit(Raw)) return;
            const Remaining = ErrorFor(Source.value);
            Announce(
                Remaining ||
                    Message("added", {
                        value: Value,
                    }),
                !!Remaining,
            );
            if (
                (Focused === Add || Focused === Entry) &&
                (document.activeElement === Focused || document.activeElement === document.body) &&
                Usable()
            )
                Entry.focus({
                    preventScroll: true,
                });
        }
        function Remove(Button) {
            if (!Available() || Button.matches(":disabled") || !List.contains(Button) || !Owned(Root, Button))
                return;
            const Index = Number(Button.dataset.esTagRemove),
                Tags = Values(Source.value),
                Position = Tags.findIndex((X) => X.index === Index);
            if (Position < 0 || RenderedValue !== Source.value) {
                Render();
                return;
            }
            const Tag = Tags[Position],
                Raw = Source.value
                    .split("\n")
                    .filter((_, I) => I !== Index)
                    .join("\n"),
                Focused = document.activeElement === Button;
            if (!Commit(Raw)) return;
            const Remaining = ErrorFor(Source.value);
            Announce(
                Remaining ||
                    Message("removed", {
                        value: Tag.value,
                    }),
                !!Remaining,
            );
            if (Focused && (document.activeElement === document.body || document.activeElement === Button)) {
                const Buttons = List.querySelectorAll("button[data-es-tag-remove]:not(:disabled)");
                (Buttons[Position] ?? Buttons[Position - 1] ?? Entry).focus({
                    preventScroll: true,
                });
            }
        }
        function Click(EventValue) {
            const B = EventValue.target instanceof Element ? EventValue.target.closest("button") : null;
            if (!Active || !Owned(Root, B) || B.matches(":disabled") || EventValue.defaultPrevented) return;
            if (B === Add) Append();
            else if (B.hasAttribute("data-es-tag-remove") && List.contains(B)) Remove(B);
        }
        function Keydown(EventValue) {
            if (
                !Active ||
                EventValue.defaultPrevented ||
                EventValue.isComposing ||
                EventValue.keyCode === 229
            )
                return;
            const Target = EventValue.target,
                Rtl = getComputedStyle(Root).direction === "rtl";
            if (Target === Entry) {
                if (EventValue.key === "Enter") {
                    EventValue.preventDefault();
                    Append();
                } else if (
                    !Entry.value &&
                    (EventValue.key === "Backspace" || EventValue.key === (Rtl ? "ArrowRight" : "ArrowLeft"))
                ) {
                    const Buttons = List.querySelectorAll("button[data-es-tag-remove]:not(:disabled)");
                    if (Buttons.length) {
                        EventValue.preventDefault();
                        Buttons[Buttons.length - 1].focus();
                    }
                }
                return;
            }
            if (
                !Owned(Root, Target) ||
                !List.contains(Target) ||
                !Target.matches("button[data-es-tag-remove]:not(:disabled)")
            )
                return;
            if (EventValue.key === "Delete" || EventValue.key === "Backspace") {
                EventValue.preventDefault();
                Remove(Target);
            } else if (EventValue.key === "ArrowLeft" || EventValue.key === "ArrowRight") {
                const Buttons = [...List.querySelectorAll("button[data-es-tag-remove]:not(:disabled)")],
                    Index = Buttons.indexOf(Target),
                    Delta = (EventValue.key === "ArrowRight" ? 1 : -1) * (Rtl ? -1 : 1);
                EventValue.preventDefault();
                (Buttons[Index + Delta] ?? (Delta === 1 ? Entry : Target)).focus();
            } else if (EventValue.key === "Escape") {
                EventValue.preventDefault();
                Entry.focus();
            }
        }
        const OnSource = (EventValue) => {
            if (EventValue.target === Source && Active) Render();
        };
        const OnDraft = (EventValue) => {
            if (EventValue.target === Entry && Active) {
                UpdateDraft();
                const ErrorValue = ErrorFor(Source.value);
                Announce(ErrorValue, !!ErrorValue);
            }
        };
        const Invalid = (EventValue) => {
            if (Active && EventValue.target === Source) Details.open = true;
        };
        function Reset(EventValue) {
            if (EventValue.target !== Source.form) return;
            setTimeout(() => {
                if (Active && EventValue.target === Source.form && !EventValue.defaultPrevented) {
                    RenderedValue = null;
                    Render();
                }
            }, 0);
        }
        const Observer = new MutationObserver(() => {
            if (Active) Render();
        });
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-tag-min", "data-es-tag-max", "data-es-tag-length"],
        });
        Observer.observe(Source, {
            attributes: true,
            attributeFilter: ["disabled", "readonly", "required", "maxlength", "form"],
        });
        for (let Ancestor = Source.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Keydown);
            Root.removeEventListener("input", OnSource);
            Root.removeEventListener("change", OnSource);
            Entry.removeEventListener("input", OnDraft);
            Source.removeEventListener("invalid", Invalid);
            document.removeEventListener("reset", Reset, true);
            const Focused = Panel.contains(document.activeElement);
            SourceValidity("");
            EntryValidity("");
            Entry.disabled = Main.entryDisabled;
            Add.disabled = Main.addDisabled;
            Main.entryForm === null
                ? Entry.removeAttribute("form")
                : Entry.setAttribute("form", Main.entryForm);
            List.replaceChildren(...Main.list);
            Status.replaceChildren(...Main.status);
            Main.statusError === null
                ? Status.removeAttribute("data-es-tag-error")
                : Status.setAttribute("data-es-tag-error", Main.statusError);
            Panel.hidden = Main.panel;
            Details.open = Main.open;
            Instances.delete(Root);
            if (
                Focused &&
                document.activeElement === document.body &&
                Details.open &&
                !Source.matches(":disabled")
            )
                Source.focus({
                    preventScroll: true,
                });
        };
        Instances.set(Root, Dispose);
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Keydown);
        Root.addEventListener("input", OnSource);
        Root.addEventListener("change", OnSource);
        Entry.addEventListener("input", OnDraft);
        Source.addEventListener("invalid", Invalid);
        document.addEventListener("reset", Reset, true);
        Panel.hidden = false;
        Details.open = false;
        Render();
        Dispose.refresh = Render;
        return Dispose;
    }
    Ns.taginput = Object.freeze({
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.kanban) return;
    const Instances = new WeakMap(),
        Presentation = new WeakMap(),
        Selector = "[data-es-kanban]",
        Mime = "application/x-enderstyle-kanban";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const Integer = (Value, Fallback) =>
        /^\d+$/.test(Value ?? "") && Number.isSafeInteger(Number(Value)) ? Number(Value) : Fallback;
    /**
     * [EN] Connects task movements and column constraints.
     * [FR] Relie les déplacements de tâches et les contraintes de colonnes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected Kanban board.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Own = (S) => [...Root.querySelectorAll(S)].filter((El) => Owned(Root, El));
        const Status = Own("[data-es-kanban-status]")[0],
            Owner = {},
            Touched = new Set(),
            Homes = new Map();
        let Serial = 0,
            Active = true,
            Moving = false,
            Dragging = null,
            DropColumn = null;
        const Defaults = {
            moved: "{card} moved to {column}.",
            full: "{column} has reached its limit.",
            unavailable: "This move is not available.",
            cancelled: "Move cancelled.",
            reset: "The board was reset.",
        };
        const Msg = (Name, Data = {}) => {
            let TextValue =
                Status?.dataset["esKanban" + Name[0].toUpperCase() + Name.slice(1)] ?? Defaults[Name];
            for (const [K, V] of Object.entries(Data))
                TextValue = TextValue.replaceAll("{" + K + "}", () => String(V));
            return TextValue;
        };
        function Remember(El, Attrs = [], TextValue = false) {
            if (!El) return null;
            let State = Presentation.get(El);
            if (State?.owner !== Owner) {
                State = {
                    owner: Owner,
                    attributes: State?.attributes ?? new Map(),
                    nodes: State?.nodes ?? null,
                };
                Presentation.set(El, State);
            }
            for (const Attr of Attrs)
                if (!State.attributes.has(Attr)) State.attributes.set(Attr, El.getAttribute(Attr));
            if (TextValue && State.nodes === null) State.nodes = [...El.childNodes];
            Touched.add(El);
            return State;
        }
        function Release(El) {
            const State = Presentation.get(El);
            if (State?.owner === Owner) {
                for (const [Attr, Value] of State.attributes)
                    Value === null ? El.removeAttribute(Attr) : El.setAttribute(Attr, Value);
                if (State.nodes !== null) El.replaceChildren(...State.nodes);
                Presentation.delete(El);
            }
            Touched.delete(El);
        }
        function Attribute(El, Attr, Value) {
            if (!El) return;
            Remember(El, [Attr]);
            if (Value === null) {
                if (El.hasAttribute(Attr)) El.removeAttribute(Attr);
            } else if (El.getAttribute(Attr) !== Value) El.setAttribute(Attr, Value);
        }
        function Text(El, Value) {
            if (!El) return;
            Remember(El, [], true);
            if (El.textContent !== Value) El.textContent = Value;
        }
        const Label = (El, Marker) =>
            [...El.querySelectorAll("[data-es-kanban-label]")]
                .find((X) => Owned(Root, X) && X.closest(Marker) === El)
                ?.textContent.trim();
        const ColumnSelector = "[data-es-kanban-column]",
            CardSelector = "[data-es-kanban-card]";
        const Cols = () =>
            Own(ColumnSelector)
                .map((El) => {
                    const List = [...El.querySelectorAll("[data-es-kanban-list]")].find(
                        (X) => Owned(Root, X) && X.closest(ColumnSelector) === El,
                    );
                    return {
                        el: El,
                        list: List,
                        key: El.dataset.esKanbanColumn,
                        max: Integer(El.dataset.esKanbanMax, Infinity),
                    };
                })
                .filter((C) => C.key && C.list);
        const Unique = (Columns, Key) => {
            const Matches = Columns.filter((C) => C.key === Key);
            return Matches.length === 1 ? Matches[0] : null;
        };
        const Cards = (Column) =>
            [...Column.list.children].filter((Card) => Card.matches(CardSelector) && Owned(Root, Card));
        const InCard = (Card, S) =>
            [...Card.querySelectorAll(S)].find((X) => Owned(Root, X) && X.closest(CardSelector) === Card);
        const Field = (Card) => InCard(Card, "select[data-es-kanban-state]:not([multiple])");
        const Handle = (Card) => InCard(Card, "[data-es-kanban-handle]");
        const Current = (Card, Columns = Cols()) => Columns.find((C) => Card.parentElement === C.list);
        const Option = (Select, Key) => [...Select.options].find((O) => O.value === Key);
        const OptionAvailable = (Select, Key) => {
            const O = Option(Select, Key);
            return !!O && !O.disabled && !O.closest("optgroup[disabled],optgroup[hidden]") && !O.hidden;
        };
        const Usable = (Card, Select) =>
            Active &&
            Owned(Root, Card) &&
            Owned(Root, Select) &&
            !Card.hidden &&
            !Card.hasAttribute("data-es-kanban-fixed") &&
            !Select?.matches(":disabled");
        const SameForm = (A, B) => A.list.closest("form") === B.list.closest("form");
        const CardName = (Card) => Label(Card, CardSelector) || Card.dataset.esKanbanCard || "";
        const ColName = (Column) =>
            [...Column.el.querySelectorAll("[data-es-kanban-label]")]
                .find(
                    (X) =>
                        Owned(Root, X) && X.closest(ColumnSelector) === Column.el && !X.closest(CardSelector),
                )
                ?.textContent.trim() || Column.key;
        function Reason(Card, Select, From, To) {
            if (
                !From ||
                !To ||
                !Usable(Card, Select) ||
                !OptionAvailable(Select, To.key) ||
                !SameForm(From, To) ||
                To.list.closest("fieldset[disabled]")
            )
                return "unavailable";
            if (From.list !== To.list && Cards(To).length >= To.max) return "full";
            return "";
        }
        function Announce(Value) {
            if (Active && Status) Text(Status, Value);
        }
        function ClearDrop() {
            if (DropColumn) {
                if (Owned(Root, DropColumn.el)) Attribute(DropColumn.el, "data-es-kanban-drop-target", null);
                else Release(DropColumn.el);
                DropColumn = null;
            }
        }
        function ClearDrag() {
            ClearDrop();
            if (Dragging) {
                if (Owned(Root, Dragging)) Attribute(Dragging, "data-es-kanban-dragging", null);
                else Release(Dragging);
                Dragging = null;
            }
        }
        function Refresh() {
            if (!Active) return;
            const Columns = Cols(),
                LiveCards = new Set();
            for (const Column of Columns) {
                const Rows = Cards(Column);
                Attribute(Column.el, "data-es-kanban-full", Rows.length >= Column.max ? "" : null);
                const Count = [...Column.el.querySelectorAll("[data-es-kanban-count]")].find(
                    (X) =>
                        Owned(Root, X) && X.closest(ColumnSelector) === Column.el && !X.closest(CardSelector),
                );
                if (Count) {
                    Text(
                        Count,
                        String(Rows.length) + (Number.isFinite(Column.max) ? " / " + Column.max : ""),
                    );
                    Attribute(Count, "hidden", null);
                }
                for (const Card of Rows) {
                    LiveCards.add(Card);
                    if (!Homes.has(Card))
                        Homes.set(Card, {
                            order: Serial++,
                        });
                    const Select = Field(Card),
                        Grip = Handle(Card);
                    if (Grip) {
                        const Enabled = !!Select && Usable(Card, Select);
                        Attribute(Grip, "hidden", Enabled ? null : "");
                        Attribute(Grip, "draggable", Enabled ? "true" : "false");
                    }
                }
            }
            for (const Card of Homes.keys()) if (!LiveCards.has(Card)) Homes.delete(Card);
            if (Dragging && !LiveCards.has(Dragging)) ClearDrag();
            for (const Node of [...Touched]) if (!Owned(Root, Node)) Release(Node);
        }
        function Relocate(List, Card) {
            // An atomic DOM move preserves the open native select picker and its
            // focused option on supporting browsers. Older engines retain a fallback.
            if (Card.isConnected && List.isConnected && typeof List.moveBefore === "function") {
                try {
                    List.moveBefore(Card, null);
                    return;
                } catch {
                    /* ordinary append below */
                }
            }
            List.append(Card);
        }
        function RestoreFocus(Previous, Card) {
            if (!Previous || !Card.contains(Previous) || !Previous.isConnected) return;
            const Picker = Previous instanceof HTMLOptionElement ? Previous.closest("select") : null,
                Target = Picker ?? Previous;
            const Restore = () => {
                if (
                    Active &&
                    Owned(Root, Card) &&
                    Card.contains(Target) &&
                    Target.isConnected &&
                    (document.activeElement === document.body ||
                        document.activeElement === document.documentElement)
                )
                    Target.focus({
                        preventScroll: true,
                    });
            };
            Restore();
            // A native picker can finish closing after the input handler returns.
            if (Picker) setTimeout(Restore, 0);
        }
        function RestoreState(Select, From) {
            if (From && Option(Select, From.key)) Select.value = From.key;
        }
        function Move(Card, Destination, Native = false) {
            if (!Active || Moving || !Owned(Root, Card)) return false;
            const Columns = Cols(),
                From = Current(Card, Columns),
                To = Unique(Columns, Destination),
                Select = Field(Card);
            if (!From || !Select) return false;
            if (From.key === Destination && To?.list === From.list) return true;
            const Problem = Reason(Card, Select, From, To);
            if (Problem) {
                RestoreState(Select, From);
                Announce(
                    Msg(
                        Problem,
                        To
                            ? {
                                  column: ColName(To),
                              }
                            : {},
                    ),
                );
                return false;
            }
            const Detail = {
                card: Card,
                from: From.el,
                to: To.el,
                fromState: From.key,
                toState: To.key,
            };
            Moving = true;
            try {
                const Allowed = Card.dispatchEvent(
                    new CustomEvent("enderstyle:kanban-before-move", {
                        bubbles: true,
                        cancelable: true,
                        detail: Detail,
                    }),
                );
                if (!Active || !Root.isConnected || !Owned(Root, Card) || Field(Card) !== Select)
                    return false;
                const Actual = Cols(),
                    Present = Current(Card, Actual),
                    Target = Unique(Actual, Destination);
                if (Present?.list !== From.list || Target?.list !== To.list) return false;
                if (!Allowed) {
                    RestoreState(Select, From);
                    Announce(Msg("cancelled"));
                    return false;
                }
                if (Native && Select.value !== Destination) return false;
                const AfterProblem = Reason(Card, Select, Present, Target);
                if (AfterProblem) {
                    RestoreState(Select, From);
                    Announce(
                        Msg(AfterProblem, {
                            column: ColName(To),
                        }),
                    );
                    return false;
                }
                const Focused = document.activeElement;
                Select.value = Destination;
                Relocate(To.list, Card);
                Refresh();
                RestoreFocus(Focused, Card);
                if (
                    !Active ||
                    !Owned(Root, Card) ||
                    Card.parentElement !== To.list ||
                    Field(Card) !== Select ||
                    Select.value !== Destination
                )
                    return false;
                Announce(
                    Msg("moved", {
                        card: CardName(Card),
                        column: ColName(To),
                    }),
                );
                if (!Native) {
                    Select.dispatchEvent(
                        new Event("input", {
                            bubbles: true,
                        }),
                    );
                    if (
                        !Active ||
                        !Owned(Root, Card) ||
                        Card.parentElement !== To.list ||
                        Field(Card) !== Select ||
                        Select.value !== Destination
                    )
                        return false;
                    Select.dispatchEvent(
                        new Event("change", {
                            bubbles: true,
                        }),
                    );
                }
                if (
                    Active &&
                    Owned(Root, Card) &&
                    Card.parentElement === To.list &&
                    Field(Card) === Select &&
                    Select.value === Destination
                )
                    Root.dispatchEvent(
                        new CustomEvent("enderstyle:kanban-move", {
                            bubbles: true,
                            detail: Detail,
                        }),
                    );
                return true;
            } finally {
                Moving = false;
            }
        }
        function NativeChange(EventValue) {
            if (!Active || Moving || EventValue.defaultPrevented) return;
            const Select = EventValue.target;
            if (
                !(Select instanceof HTMLSelectElement) ||
                !Owned(Root, Select) ||
                !Select.matches("[data-es-kanban-state]")
            )
                return;
            const Card = Select.closest(CardSelector);
            if (Card && Field(Card) === Select) Move(Card, Select.value, true);
        }
        function Dragstart(EventValue) {
            const Grip =
                EventValue.target instanceof Element
                    ? EventValue.target.closest("[data-es-kanban-handle]")
                    : null;
            if (!Active || EventValue.defaultPrevented || !Owned(Root, Grip)) return;
            const Card = Grip.closest(CardSelector),
                Select = Card ? Field(Card) : null;
            if (
                !Card ||
                Handle(Card) !== Grip ||
                !Select ||
                !Usable(Card, Select) ||
                !Current(Card) ||
                !EventValue.dataTransfer
            ) {
                EventValue.preventDefault();
                return;
            }
            ClearDrag();
            try {
                EventValue.dataTransfer.setData(Mime, "move");
                EventValue.dataTransfer.effectAllowed = "move";
            } catch {
                EventValue.preventDefault();
                return;
            }
            Dragging = Card;
            Attribute(Card, "data-es-kanban-dragging", "");
        }
        const Internal = (EventValue) =>
            Active &&
            Dragging &&
            Owned(Root, Dragging) &&
            EventValue.dataTransfer &&
            Array.from(EventValue.dataTransfer.types).includes(Mime);
        function TargetColumn(EventValue) {
            const El =
                EventValue.target instanceof Element ? EventValue.target.closest(ColumnSelector) : null;
            return Owned(Root, El) ? Cols().find((C) => C.el === El) : null;
        }
        function Dragover(EventValue) {
            if (!Internal(EventValue)) return;
            const To = TargetColumn(EventValue),
                From = Current(Dragging),
                Select = Field(Dragging);
            if (!To || !Select || Reason(Dragging, Select, From, To) || To.list === From?.list) {
                ClearDrop();
                return;
            }
            EventValue.preventDefault();
            EventValue.dataTransfer.dropEffect = "move";
            if (DropColumn?.el !== To.el) {
                ClearDrop();
                DropColumn = To;
                Attribute(To.el, "data-es-kanban-drop-target", "");
            }
        }
        function Dragleave(EventValue) {
            if (
                DropColumn &&
                (!EventValue.relatedTarget || !DropColumn.el.contains(EventValue.relatedTarget))
            )
                ClearDrop();
        }
        function Drop(EventValue) {
            if (!Internal(EventValue)) return;
            const To = TargetColumn(EventValue),
                Card = Dragging;
            if (!To) return;
            EventValue.preventDefault();
            ClearDrag();
            Move(Card, To.key);
        }
        function Reconcile(Form = null, ResetValue = false) {
            if (!Active) return;
            const Columns = Cols(),
                All = Columns.flatMap(Cards).sort(
                    (A, B) => (Homes.get(A)?.order ?? 0) - (Homes.get(B)?.order ?? 0),
                );
            const Focused = document.activeElement;
            for (const Card of All) {
                const Select = Field(Card),
                    From = Current(Card, Columns);
                if (!Active || !Select || !From || (Form && Select.form !== Form)) continue;
                const To = Unique(Columns, Select.value);
                // Native defaults are authoritative during reset. Capacity limits apply
                // to user moves, not to an application-provided initial/default state.
                if (!To || !SameForm(From, To)) {
                    RestoreState(Select, From);
                    continue;
                }
                if (ResetValue || To.list !== From.list) Relocate(To.list, Card);
            }
            Refresh();
            if (Focused instanceof HTMLElement) {
                const Card = Focused.closest(CardSelector);
                if (Card && Owned(Root, Card)) RestoreFocus(Focused, Card);
            }
        }
        function Reset(EventValue) {
            const Form = EventValue.target;
            if (
                !(Form instanceof HTMLFormElement) ||
                !Cols()
                    .flatMap(Cards)
                    .some((C) => Field(C)?.form === Form)
            )
                return;
            setTimeout(() => {
                if (Active && !EventValue.defaultPrevented) {
                    Reconcile(Form, true);
                    Announce(Msg("reset"));
                }
            }, 0);
        }
        const Observer = new MutationObserver(() => {
            if (Active) Refresh();
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("input", NativeChange, true);
            Root.removeEventListener("change", NativeChange, true);
            Root.removeEventListener("dragstart", Dragstart);
            Root.removeEventListener("dragover", Dragover);
            Root.removeEventListener("dragleave", Dragleave);
            Root.removeEventListener("drop", Drop);
            document.removeEventListener("dragend", ClearDrag, true);
            document.removeEventListener("reset", Reset, true);
            Dragging = null;
            DropColumn = null;
            for (const El of [...Touched]) Release(El);
            Instances.delete(Root);
        };
        Instances.set(Root, Dispose);
        Root.addEventListener("input", NativeChange, true);
        Root.addEventListener("change", NativeChange, true);
        Root.addEventListener("dragstart", Dragstart);
        Root.addEventListener("dragover", Dragover);
        Root.addEventListener("dragleave", Dragleave);
        Root.addEventListener("drop", Drop);
        document.addEventListener("dragend", ClearDrag, true);
        document.addEventListener("reset", Reset, true);
        if (Status) Remember(Status, [], true);
        Refresh();
        Reconcile();
        Observer.observe(Root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "disabled",
                "hidden",
                "data-es-kanban-fixed",
                "data-es-kanban-max",
                "data-es-kanban-column",
            ],
        });
        for (let Ancestor = Root.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        Dispose.refresh = () => {
            if (Active) {
                Refresh();
                Reconcile();
            }
        };
        return Dispose;
    }
    Ns.kanban = Object.freeze({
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
(() => {
    "use strict";

    const Ns = (globalThis.EnderStyle ??= {});
    if (Ns.interval) return;
    const Instances = new WeakMap(),
        OutputStates = new WeakMap(),
        ValueTextStates = new WeakMap(),
        Selector = "[data-es-interval]";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const Numeric = (Value) =>
        typeof Value === "string" &&
        /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(Value) &&
        Number.isFinite(Number(Value))
            ? Number(Value)
            : null;
    const Settings = (Input) => {
        const Explicit = Numeric(Input.min),
            Min = Explicit ?? 0,
            Max = Numeric(Input.max) ?? 100,
            Parsed = Numeric(Input.step),
            Step = Input.step.toLowerCase() === "any" ? "any" : Parsed !== null && Parsed > 0 ? Parsed : 1;
        return {
            min: Min,
            max: Max,
            step: Step,
            base: Explicit ?? Numeric(Input.getAttribute("value")) ?? 0,
        };
    };
    function Compatible(A, B) {
        const X = Settings(A),
            Y = Settings(B),
            Span = X.max - X.min;
        if (
            A.type !== "range" ||
            B.type !== "range" ||
            A.form !== B.form ||
            X.min !== Y.min ||
            X.max !== Y.max ||
            !Number.isFinite(Span) ||
            Span <= 0 ||
            X.step !== Y.step
        )
            return null;
        if (X.step !== "any") {
            const Offset = (X.base - Y.base) / X.step;
            if (!Number.isFinite(Offset) || Math.abs(Offset - Math.round(Offset)) > 1e-8) return null;
        }
        return X;
    }
    /**
     * [EN] Coordinates two native range inputs and their bounds.
     * [FR] Coordonne deux champs de plage natifs et leurs bornes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected interval.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (S) => [...Root.querySelectorAll(S)].find((El) => Owned(Root, El));
        const Lower = Find("input[type=range][data-es-interval-lower]"),
            Upper = Find("input[type=range][data-es-interval-upper]"),
            Track = Find("[data-es-interval-track]"),
            Rail = Find("[data-es-interval-rail]"),
            Line = Find("[data-es-interval-line]");
        if (
            !Lower ||
            !Upper ||
            !Track ||
            !Rail ||
            !Line ||
            !Track.contains(Lower) ||
            !Track.contains(Upper) ||
            !Track.contains(Rail) ||
            !Rail.contains(Line)
        )
            return () => {};
        const Outputs = () => [
            [Lower, Find("output[data-es-interval-lower-value]")],
            [Upper, Find("output[data-es-interval-upper-value]")],
        ];
        const Attrs = ["data-es-interval-shared", "data-es-interval-active"].map((K) => [
                K,
                Root.getAttribute(K),
            ]),
            Styles = ["--es-interval-start", "--es-interval-end"].map((K) => [
                K,
                Root.style.getPropertyValue(K),
                Root.style.getPropertyPriority(K),
            ]),
            OriginalRailHidden = Rail.hidden;
        const Forced = matchMedia("(forced-colors: active)"),
            Supports =
                typeof CSS !== "undefined" &&
                CSS.supports("appearance", "none") &&
                (CSS.supports("selector(input::-webkit-slider-thumb)") ||
                    CSS.supports("selector(input::-moz-range-thumb)"));
        const Owner = {},
            Managed = new Set();
        let Active = true,
            Domain = null,
            Gesture = null;
        const Available = (Input) =>
            Active && Owned(Root, Input) && Input.type === "range" && !Input.matches(":disabled");
        const InputsOwned = () =>
            Owned(Root, Lower) &&
            Owned(Root, Upper) &&
            Track.contains(Lower) &&
            Track.contains(Upper) &&
            Lower.type === "range" &&
            Upper.type === "range";
        const ValidOutput = (Input, Output) =>
            Output instanceof HTMLOutputElement &&
            Input.id &&
            Owned(Root, Input) &&
            Owned(Root, Output) &&
            Output.htmlFor.contains(Input.id);
        function Formatted(Input) {
            const Value = Input.valueAsNumber,
                Raw = Input.value,
                Suffix = Root.dataset.esIntervalSuffix ?? "";
            let Text = Raw;
            try {
                if (Number.isFinite(Value))
                    Text = new Intl.NumberFormat(
                        Root.closest("[lang]")?.lang || document.documentElement.lang || "en",
                        {
                            useGrouping: false,
                            maximumSignificantDigits: 21,
                        },
                    ).format(Value);
            } catch {
                /* exact native value fallback */
            }
            return Text + Suffix;
        }
        function SetActive(Input) {
            if (Active) Root.setAttribute("data-es-interval-active", Input === Lower ? "lower" : "upper");
        }
        function SetStyle(Name, Value) {
            if (Root.style.getPropertyValue(Name) !== Value) Root.style.setProperty(Name, Value);
        }
        function ReleaseValueText(Input) {
            const State = ValueTextStates.get(Input);
            if (State?.owner === Owner) {
                if (State.last !== null && Input.getAttribute("aria-valuetext") === State.last) {
                    State.baseline === null
                        ? Input.removeAttribute("aria-valuetext")
                        : Input.setAttribute("aria-valuetext", State.baseline);
                }
                ValueTextStates.delete(Input);
            }
        }
        function UpdateValueText(Input, Value) {
            if (!Owned(Root, Input)) {
                ReleaseValueText(Input);
                return;
            }
            let State = ValueTextStates.get(Input),
                Current = Input.getAttribute("aria-valuetext");
            if (State?.owner !== Owner) {
                const Baseline = State?.last !== null && State?.last === Current ? State.baseline : Current;
                State = {
                    owner: Owner,
                    baseline: Baseline,
                    last: State?.last === Current ? State.last : null,
                };
                ValueTextStates.set(Input, State);
            } else if (Current !== State.last) {
                State.baseline = Current;
                State.last = null;
            }
            if (State.baseline !== null) return;
            if (Root.dataset.esIntervalSuffix) {
                if (Current !== Value) Input.setAttribute("aria-valuetext", Value);
                State.last = Value;
            } else if (State.last !== null && Current === State.last) {
                Input.removeAttribute("aria-valuetext");
                State.last = null;
            }
        }
        function ReleaseOutput(Output) {
            const State = OutputStates.get(Output);
            if (State?.owner === Owner) {
                Output.hidden = State.hidden;
                OutputStates.delete(Output);
            }
            Managed.delete(Output);
        }
        function StopGesture() {
            const Last = Gesture;
            Gesture = null;
            if (Last && Rail.hasPointerCapture?.(Last.id))
                try {
                    Rail.releasePointerCapture(Last.id);
                } catch {
                    /* already released */
                }
            return Last;
        }
        function Sync(Preferred = null) {
            if (!Active) return;
            Domain = InputsOwned() ? Compatible(Lower, Upper) : null;
            if (Domain && Lower.valueAsNumber > Upper.valueAsNumber) {
                const ChangedValue =
                    Preferred && Available(Preferred)
                        ? Preferred
                        : Available(Lower)
                          ? Lower
                          : Available(Upper)
                            ? Upper
                            : null;
                if (ChangedValue) ChangedValue.value = ChangedValue === Lower ? Upper.value : Lower.value;
            }
            const Ordered = Domain && Lower.valueAsNumber <= Upper.valueAsNumber,
                Shared = !!(
                    Ordered &&
                    Supports &&
                    !Forced.matches &&
                    Root.dataset.esIntervalLayout !== "separate"
                );
            Root.toggleAttribute("data-es-interval-shared", Shared);
            Rail.hidden = !Shared;
            if (!Shared && Gesture) StopGesture();
            if (Ordered) {
                const Percent = (N) =>
                    Math.max(0, Math.min(100, ((N - Domain.min) / (Domain.max - Domain.min)) * 100)) + "%";
                SetStyle("--es-interval-start", Percent(Lower.valueAsNumber));
                SetStyle("--es-interval-end", Percent(Upper.valueAsNumber));
            } else {
                Root.style.removeProperty("--es-interval-start");
                Root.style.removeProperty("--es-interval-end");
            }
            const Current = new Set();
            for (const [Input, Output] of Outputs()) {
                UpdateValueText(Input, Formatted(Input));
                if (ValidOutput(Input, Output)) {
                    Current.add(Output);
                    let State = OutputStates.get(Output);
                    if (State?.owner !== Owner) {
                        State = {
                            owner: Owner,
                            hidden: State?.hidden ?? Output.hidden,
                        };
                        OutputStates.set(Output, State);
                    }
                    Managed.add(Output);
                    const Value = Formatted(Input);
                    if (Output.value !== Value) Output.value = Value;
                    Output.hidden = false;
                }
            }
            for (const Output of Managed) if (!Current.has(Output)) ReleaseOutput(Output);
        }
        function Changed(EventValue) {
            const Input = EventValue.target;
            if (!Active || (Input !== Lower && Input !== Upper) || !Owned(Root, Input)) return;
            if (!Available(Input)) return;
            SetActive(Input);
            Sync(Input);
        }
        function Focus(EventValue) {
            if (EventValue.target === Lower || EventValue.target === Upper) SetActive(EventValue.target);
        }
        function RawAt(EventValue) {
            const Rect = Line.getBoundingClientRect();
            if (!Domain || !Rect.width) return null;
            let Ratio = Math.max(0, Math.min(1, (EventValue.clientX - Rect.left) / Rect.width));
            if (getComputedStyle(Track).direction === "rtl") Ratio = 1 - Ratio;
            return Domain.min + Ratio * (Domain.max - Domain.min);
        }
        function ChangeAt(EventValue) {
            const State = Gesture;
            if (!State || EventValue.pointerId !== State.id || !Available(State.input) || !Domain) return;
            const Raw = RawAt(EventValue);
            if (Raw === null) return;
            const Input = State.input,
                Other = Input === Lower ? Upper : Lower,
                Previous = Input.value;
            Input.valueAsNumber =
                Input === Lower ? Math.min(Raw, Other.valueAsNumber) : Math.max(Raw, Other.valueAsNumber);
            Sync(Input);
            if (!Active || Gesture !== State || !Available(Input) || Input.value === Previous) return;
            const Expected = Input.value;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || Gesture !== State) return;
            if (!Available(Input) || Input.value !== Expected) {
                StopGesture();
                Sync();
            }
        }
        function Pointerdown(EventValue) {
            if (
                !Active ||
                EventValue.defaultPrevented ||
                !Root.hasAttribute("data-es-interval-shared") ||
                Gesture ||
                !EventValue.isPrimary ||
                EventValue.button !== 0
            )
                return;
            const Raw = RawAt(EventValue);
            if (Raw === null) return;
            const AvailableInputs = [Lower, Upper].filter(Available);
            if (!AvailableInputs.length) return;
            let Input = AvailableInputs[0];
            if (AvailableInputs.length === 2) {
                const L = Math.abs(Raw - Lower.valueAsNumber),
                    U = Math.abs(Raw - Upper.valueAsNumber);
                Input = L < U ? Lower : U < L ? Upper : Raw < Lower.valueAsNumber ? Lower : Upper;
            }
            EventValue.preventDefault();
            SetActive(Input);
            Input.focus({
                preventScroll: true,
            });
            if (!Active || !Available(Input) || !Root.hasAttribute("data-es-interval-shared")) return;
            Gesture = {
                id: EventValue.pointerId,
                input: Input,
                start: Input.value,
            };
            try {
                Rail.setPointerCapture(EventValue.pointerId);
            } catch {
                ChangeAt(EventValue);
                Pointerend(EventValue);
                return;
            }
            ChangeAt(EventValue);
        }
        function Pointermove(EventValue) {
            if (Gesture && EventValue.pointerId === Gesture.id) {
                EventValue.preventDefault();
                ChangeAt(EventValue);
            }
        }
        function Pointerend(EventValue) {
            if (!Gesture || EventValue.pointerId !== Gesture.id) return;
            const State = StopGesture();
            if (Active && Available(State.input) && State.input.value !== State.start)
                State.input.dispatchEvent(
                    new Event("change", {
                        bubbles: true,
                    }),
                );
        }
        function Reset(EventValue) {
            if (EventValue.target !== Lower.form && EventValue.target !== Upper.form) return;
            setTimeout(() => {
                if (
                    Active &&
                    !EventValue.defaultPrevented &&
                    (EventValue.target === Lower.form || EventValue.target === Upper.form)
                ) {
                    StopGesture();
                    Sync();
                }
            }, 0);
        }
        const Observer = new MutationObserver(() => {
            if (Active) Sync();
        });
        for (const Input of [Lower, Upper])
            Observer.observe(Input, {
                attributes: true,
                attributeFilter: ["min", "max", "step", "value", "type", "disabled", "form", "id"],
            });
        Observer.observe(Root, {
            attributes: true,
            subtree: true,
            attributeFilter: [
                "data-es-interval-layout",
                "data-es-interval-suffix",
                "lang",
                "dir",
                "for",
                "id",
            ],
        });
        for (let Ancestor = Root.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        const ColorChange = () => Sync();
        Forced.addEventListener?.("change", ColorChange);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            StopGesture();
            Observer.disconnect();
            Forced.removeEventListener?.("change", ColorChange);
            Root.removeEventListener("input", Changed, true);
            Root.removeEventListener("change", Changed, true);
            Root.removeEventListener("focusin", Focus);
            Rail.removeEventListener("pointerdown", Pointerdown);
            Rail.removeEventListener("pointermove", Pointermove);
            Rail.removeEventListener("pointerup", Pointerend);
            Rail.removeEventListener("pointercancel", Pointerend);
            Rail.removeEventListener("lostpointercapture", Pointerend);
            document.removeEventListener("reset", Reset, true);
            for (const [K, V] of Attrs) V === null ? Root.removeAttribute(K) : Root.setAttribute(K, V);
            for (const [K, V, Priority] of Styles)
                V ? Root.style.setProperty(K, V, Priority) : Root.style.removeProperty(K);
            Rail.hidden = OriginalRailHidden;
            for (const Output of Managed) ReleaseOutput(Output);
            ReleaseValueText(Lower);
            ReleaseValueText(Upper);
            Instances.delete(Root);
        };
        Instances.set(Root, Dispose);
        Root.addEventListener("input", Changed, true);
        Root.addEventListener("change", Changed, true);
        Root.addEventListener("focusin", Focus);
        Rail.addEventListener("pointerdown", Pointerdown);
        Rail.addEventListener("pointermove", Pointermove);
        Rail.addEventListener("pointerup", Pointerend);
        Rail.addEventListener("pointercancel", Pointerend);
        Rail.addEventListener("lostpointercapture", Pointerend);
        document.addEventListener("reset", Reset, true);
        Sync();
        Dispose.refresh = () => Sync();
        return Dispose;
    }
    Ns.interval = Object.freeze({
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
(() => {
    "use strict";

    const Namespace = (globalThis.EnderStyle ??= {});
    if (Namespace.toggler) return;
    const Selector = "[data-es-toggler]";
    const States = new WeakMap();
    const Disposed = new WeakSet();
    const BooleanAttributes = new Set([
        "hidden",
        "inert",
        "disabled",
        "readonly",
        "required",
        "open",
        "multiple",
    ]);
    const PlainAttributes = new Set(["title", "lang", "dir", "tabindex", "role", "name"]);
    function Available(Trigger) {
        return (
            Trigger instanceof HTMLElement &&
            Trigger.isConnected &&
            !Trigger.matches(':disabled,[aria-disabled="true"]') &&
            !Trigger.closest('[hidden],[inert],[aria-hidden="true"]')
        );
    }
    function Specification(Trigger) {
        const Collapse = Trigger.hasAttribute("data-es-toggler-collapse");
        const Attribute = Collapse
            ? "hidden"
            : (Trigger.getAttribute("data-es-toggler-attribute") || "class").toLowerCase();
        if (
            Attribute !== "class" &&
            !BooleanAttributes.has(Attribute) &&
            !PlainAttributes.has(Attribute) &&
            !/^aria-[a-z][a-z0-9-]*$/.test(Attribute) &&
            !/^data-(?!es-toggler(?:-|$))[a-z][a-z0-9-]*$/.test(Attribute)
        )
            return null;
        const Query = Trigger.getAttribute("data-es-toggler-target");
        let Targets;
        try {
            if (Query) Targets = [...Trigger.ownerDocument.querySelectorAll(Query)];
            else if (
                Collapse &&
                Trigger instanceof HTMLAnchorElement &&
                Trigger.getAttribute("href")?.startsWith("#")
            ) {
                const Target = Trigger.ownerDocument.getElementById(
                    decodeURIComponent(Trigger.getAttribute("href").slice(1)),
                );
                Targets = Target ? [Target] : [];
            } else Targets = [Trigger];
        } catch {
            return null;
        }
        if (!Targets.length || Targets.some((Target) => !(Target instanceof HTMLElement))) return null;
        const Value =
            Trigger.getAttribute("data-es-toggler-value") ?? (Attribute.startsWith("aria-") ? "true" : "");
        const Off = Trigger.getAttribute("data-es-toggler-off");
        const Tokens = Attribute === "class" ? Value.trim().split(/\s+/).filter(Boolean) : [];
        if (Attribute === "class" && !Tokens.length) return null;
        if (Attribute !== "class" && !BooleanAttributes.has(Attribute) && Value === Off) return null;
        return {
            attribute: Attribute,
            targets: Targets,
            value: Value,
            off: Off,
            tokens: Tokens,
            collapse: Collapse,
            action: Trigger.getAttribute("data-es-toggler-action"),
        };
    }
    function Active(Spec) {
        return Spec.targets.every((Target) =>
            Spec.attribute === "class"
                ? Spec.tokens.every((Token) => Target.classList.contains(Token))
                : BooleanAttributes.has(Spec.attribute)
                  ? Target.hasAttribute(Spec.attribute)
                  : Target.getAttribute(Spec.attribute) === Spec.value,
        );
    }
    function ReflectValue(Trigger, State) {
        if (Trigger.hasAttribute("data-es-toggler-collapse")) {
            const Spec = Specification(Trigger);
            if (Spec) {
                Trigger.setAttribute("aria-expanded", String(Spec.targets.some((Target) => !Target.hidden)));
                if (States.get(Trigger)?.ownControls || !Trigger.hasAttribute("aria-controls")) {
                    if (Spec.targets.every((Target) => Target.id))
                        Trigger.setAttribute(
                            "aria-controls",
                            Spec.targets.map((Target) => Target.id).join(" "),
                        );
                    else Trigger.removeAttribute("aria-controls");
                }
            }
        } else if (
            !Trigger.hasAttribute("data-es-toggler-action") &&
            Trigger.matches('button,[role="button"]')
        ) {
            Trigger.setAttribute("aria-pressed", String(State));
        }
    }
    /**
     * [EN] Refreshes the configured control against the current document.
     * [FR] Actualise le contrôle configuré selon le document courant.
     */
    function Refresh(Trigger) {
        const Spec = Specification(Trigger);
        if (!Spec) return false;
        ReflectValue(Trigger, Active(Spec));
        return true;
    }
    /**
     * [EN] Requests a state transition for the configured control.
     * [FR] Demande une transition d’état pour le contrôle configuré.
     */
    function Toggle(Trigger) {
        if (!Available(Trigger) || Disposed.has(Trigger)) return false;
        const Spec = Specification(Trigger);
        if (!Spec) return false;
        const Enabled = Spec.action === "on" ? true : Spec.action === "off" ? false : !Active(Spec);
        if (Spec.action === "on" && Active(Spec)) return false;
        if (
            Spec.action === "off" &&
            Spec.targets.every((Target) =>
                Spec.attribute === "class"
                    ? Spec.tokens.every((Token) => !Target.classList.contains(Token))
                    : BooleanAttributes.has(Spec.attribute)
                      ? !Target.hasAttribute(Spec.attribute)
                      : Target.getAttribute(Spec.attribute) === Spec.off,
            )
        )
            return false;
        const Detail = Object.freeze({
            attribute: Spec.attribute,
            enabled: Enabled,
            targets: Object.freeze([...Spec.targets]),
        });
        if (
            !Trigger.dispatchEvent(
                new CustomEvent("enderstyle:toggler:beforechange", {
                    bubbles: true,
                    cancelable: true,
                    detail: Detail,
                }),
            )
        )
            return false;
        // An event listener may remove or reconfigure the trigger. Avoid stale mutations.
        if (!Available(Trigger) || Disposed.has(Trigger)) return false;
        const Current = Specification(Trigger);
        if (
            !Current ||
            Current.attribute !== Spec.attribute ||
            Current.value !== Spec.value ||
            Current.off !== Spec.off ||
            Current.action !== Spec.action ||
            Current.targets.length !== Spec.targets.length ||
            Current.targets.some((Target, I) => Target !== Spec.targets[I]) ||
            (!Spec.action && Active(Current) === Enabled)
        )
            return false;
        if (
            Spec.collapse &&
            Enabled &&
            Spec.targets.some((Target) => Target.contains(Trigger.ownerDocument.activeElement))
        ) {
            Trigger.focus({
                preventScroll: true,
            });
            if (!Available(Trigger) || Disposed.has(Trigger)) return false;
            const Again = Specification(Trigger);
            if (
                !Again ||
                Again.targets.length !== Spec.targets.length ||
                Again.targets.some((Target, I) => Target !== Spec.targets[I])
            )
                return false;
        }
        for (const Target of Spec.targets) {
            if (Spec.attribute === "class") {
                for (const Token of Spec.tokens) Target.classList.toggle(Token, Enabled);
            } else if (BooleanAttributes.has(Spec.attribute)) {
                Target.toggleAttribute(Spec.attribute, Enabled);
            } else if (Enabled) {
                Target.setAttribute(Spec.attribute, Spec.value);
            } else if (Spec.off === null) {
                Target.removeAttribute(Spec.attribute);
            } else {
                Target.setAttribute(Spec.attribute, Spec.off);
            }
        }
        Refresh(Trigger);
        if (Spec.collapse) {
            for (const Other of Trigger.ownerDocument.querySelectorAll("[data-es-toggler-collapse]"))
                if (Other !== Trigger && States.has(Other) && !Disposed.has(Other)) Refresh(Other);
        }
        Trigger.dispatchEvent(
            new CustomEvent("enderstyle:toggler:change", {
                bubbles: true,
                detail: Detail,
            }),
        );
        return true;
    }
    /**
     * [EN] Applies declared state changes to configured targets.
     * [FR] Applique les changements d’état déclarés aux cibles configurées.
     */
    function Init(Trigger) {
        if (!(Trigger instanceof HTMLElement)) throw new TypeError("Expected toggler trigger.");
        if (States.has(Trigger)) return States.get(Trigger);
        Disposed.delete(Trigger);
        const SavedPressed = Trigger.getAttribute("aria-pressed");
        const SavedExpanded = Trigger.getAttribute("aria-expanded"),
            SavedControls = Trigger.getAttribute("aria-controls");
        let Alive = true;
        const Dispose = () => {
            if (!Alive) return;
            Alive = false;
            States.delete(Trigger);
            Disposed.add(Trigger);
            if (SavedPressed === null) Trigger.removeAttribute("aria-pressed");
            else Trigger.setAttribute("aria-pressed", SavedPressed);
            for (const [Name, Value] of [
                ["aria-expanded", SavedExpanded],
                ["aria-controls", SavedControls],
            ]) {
                if (Value === null) Trigger.removeAttribute(Name);
                else Trigger.setAttribute(Name, Value);
            }
        };
        Dispose.ownControls = SavedControls === null;
        Dispose.toggle = () => Alive && Toggle(Trigger);
        Dispose.refresh = () => Alive && Refresh(Trigger);
        States.set(Trigger, Dispose);
        Refresh(Trigger);
        return Dispose;
    }
    function HandleClick(Event) {
        const Trigger = Event.target instanceof Element ? Event.target.closest(Selector) : null;
        if (!Trigger || Disposed.has(Trigger) || !Available(Trigger)) return;
        if (
            Trigger.hasAttribute("data-es-toggler-collapse") &&
            Trigger instanceof HTMLAnchorElement &&
            Specification(Trigger)
        )
            Event.preventDefault();
        Init(Trigger).toggle();
    }
    function HandleKey(Event) {
        const Trigger = Event.target instanceof HTMLElement ? Event.target.closest(Selector) : null;
        if (
            !Trigger ||
            Trigger.matches("button,input,summary") ||
            (Trigger.matches("a[href]") && Event.key !== " ") ||
            Trigger.getAttribute("role") !== "button" ||
            Trigger.tabIndex < 0 ||
            !["Enter", " "].includes(Event.key) ||
            Event.repeat ||
            Event.isComposing ||
            Disposed.has(Trigger) ||
            !Available(Trigger)
        )
            return;
        Event.preventDefault();
        Init(Trigger).toggle();
    }
    Namespace.toggler = Object.freeze({
        init: Init,
        toggle: Toggle,
        refresh: Refresh,
    });
    const Boot = () => {
        document.querySelectorAll(Selector).forEach(Init);
        // Initialize newly inserted triggers before their first interaction.
        const Observer = new MutationObserver((Records) => {
            for (const Record of Records) {
                for (const Node of Record.addedNodes) {
                    if (!(Node instanceof Element)) continue;
                    if (Node.matches(Selector) && !Disposed.has(Node)) Init(Node).refresh();
                    for (const Trigger of Node.querySelectorAll(Selector)) {
                        if (!Disposed.has(Trigger)) Init(Trigger).refresh();
                    }
                }
            }
        });
        Observer.observe(document.documentElement, {
            subtree: true,
            childList: true,
        });
        document.addEventListener("click", HandleClick);
        document.addEventListener("keydown", HandleKey);
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    } else {
        Boot();
    }
})();

;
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
(() => {
    "use strict";

    const Namespace = (globalThis.EnderStyle ??= {});
    if (Namespace.combobox) return;
    const Instances = new WeakMap();
    const Selector = "[data-es-combobox]";
    let Sequence = 0;
    const Restore = (ElementValue, Name, Value) =>
        Value === null ? ElementValue.removeAttribute(Name) : ElementValue.setAttribute(Name, Value);
    const OptionDisabled = (Option) => Option.disabled || Option.parentElement?.matches("optgroup:disabled");
    const OptionHidden = (Option) => Option.hidden || Option.parentElement?.matches("optgroup[hidden]");
    /**
     * [EN] Connects searchable selection and optional free entries.
     * [FR] Relie la sélection avec recherche et les saisies libres facultatives.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected combobox.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (Value) =>
            [...Root.querySelectorAll(Value)].find((ElementValue) => ElementValue.closest(Selector) === Root);
        const Source = Find("select[data-es-combobox-source]");
        const Ui = Find("[data-es-combobox-ui]");
        const Input = Find("input[data-es-combobox-input]");
        const Popup = Find("[data-es-combobox-popup]");
        const List = Find("[data-es-combobox-options]");
        const Chips = Find("[data-es-combobox-chips]");
        const Toggle = Find("button[data-es-combobox-toggle]");
        const Label = Find("[data-es-combobox-label]");
        const Status = Find("[data-es-combobox-status]");
        if (
            !Source ||
            !Ui ||
            !Input ||
            !Popup ||
            !List ||
            Input.name ||
            !Ui.contains(Input) ||
            !Popup.contains(List)
        )
            return () => {};
        const Doc = Root.ownerDocument;
        const Id = () => {
            let Value;
            do {
                Value = "es-combobox-" + ++Sequence;
            } while (Doc.getElementById(Value));
            return Value;
        };
        const Key = (Value) => {
            const Locale = Root.closest("[lang]")?.lang || Doc.documentElement.lang || "en";
            let Text = String(Value).normalize("NFKC");
            try {
                Text = Text.toLocaleLowerCase(Locale);
            } catch {
                Text = Text.toLowerCase();
            }
            if (!Locale.toLowerCase().startsWith("ja")) Text = Text.normalize("NFD").replace(/\p{M}/gu, "");
            if (Locale.toLowerCase().startsWith("de")) Text = Text.replaceAll("ß", "ss");
            return Text.trim();
        };
        const Equal = (A, B) => Key(A) === Key(B);
        const Message = (Name, Value = "") =>
            (
                Root.getAttribute("data-es-combobox-" + Name) ??
                ({
                    add: "Add {value}",
                    remove: "Remove {value}",
                    empty: "No results",
                    placeholder: "Select an option",
                    selected: "{value} selected",
                }[Name] ||
                    "")
            ).replaceAll("{value}", () => String(Value));
        const SourceAttrs = ["tabindex", "aria-hidden", "data-es-combobox-enhanced"];
        const InputAttrs = [
            "role",
            "aria-controls",
            "aria-autocomplete",
            "aria-expanded",
            "aria-activedescendant",
            "aria-required",
            "aria-invalid",
            "aria-labelledby",
            "aria-label",
            "disabled",
            "autocomplete",
        ];
        const Capture = (ElementValue, Names) => Names.map((Name) => [Name, ElementValue.getAttribute(Name)]);
        const SourceBaseline = Capture(Source, SourceAttrs),
            InputBaseline = Capture(Input, InputAttrs);
        const ListBaseline = Capture(List, ["id", "role", "aria-multiselectable"]);
        const ToggleBaseline = Toggle ? Capture(Toggle, ["aria-expanded", "aria-controls", "disabled"]) : [];
        const Baseline = {
            ui: Ui.hidden,
            popup: Popup.hidden,
            items: [...List.childNodes],
            chips: Chips ? [...Chips.childNodes] : [],
            label: Label?.textContent,
            status: Status?.textContent,
            input: Input.value,
            invalid: Input.getAttribute("aria-invalid"),
        };
        const Generated = new Set(),
            OptionIds = new WeakMap();
        const ButtonMode = Popup.contains(Input);
        if (ButtonMode && !Toggle) return () => {};
        let Alive = true,
            Opened = false,
            Choices = [],
            ActiveIndex = -1,
            Query = "";
        let PendingReset = new Set();
        const Usable = () =>
            Alive && Root.contains(Source) && Root.contains(Input) && !Source.matches(":disabled");
        const Selected = () => [...Source.options].filter((Option) => Option.selected && Option.value !== "");
        const CanChoose = (Option) => !OptionDisabled(Option) && !OptionHidden(Option);
        Source.setAttribute("data-es-combobox-enhanced", "");
        Source.setAttribute("aria-hidden", "true");
        Source.tabIndex = -1;
        Ui.hidden = false;
        Popup.hidden = true;
        if (!List.id) List.id = Id();
        List.setAttribute("role", "listbox");
        Input.setAttribute("role", "combobox");
        Input.setAttribute("aria-controls", List.id);
        Input.setAttribute("aria-autocomplete", "list");
        Input.setAttribute("autocomplete", "off");
        if (!Input.hasAttribute("aria-label") && !Input.hasAttribute("aria-labelledby")) {
            const AuthoredLabel = Source.labels?.[0];
            if (AuthoredLabel?.id) Input.setAttribute("aria-labelledby", AuthoredLabel.id);
            else if (AuthoredLabel?.textContent.trim())
                Input.setAttribute("aria-label", AuthoredLabel.textContent.trim());
        }
        if (Toggle) Toggle.setAttribute("aria-controls", List.id);
        function Announce(Text) {
            if (Status) Status.textContent = Text;
        }
        function Display() {
            const Values = Selected();
            if (!Opened && !ButtonMode) Input.value = Source.multiple ? "" : (Values[0]?.label ?? "");
            if (Label)
                Label.textContent = Values.length
                    ? Source.multiple
                        ? Message("selected", Values.length)
                        : Values[0].label
                    : Message("placeholder");
            if (Chips) {
                const Fragment = Doc.createDocumentFragment();
                if (Source.multiple)
                    for (const Option of Values) {
                        const Item = Doc.createElement("li");
                        Item.className = "es-chip";
                        const Text = Doc.createElement("span");
                        Text.className = "es-chip__label";
                        Text.textContent = Option.label;
                        const Remove = Doc.createElement("button");
                        Remove.className = "es-chip__close";
                        Remove.type = "button";
                        Remove.textContent = "×";
                        Remove.disabled = !Usable() || OptionDisabled(Option);
                        Remove.setAttribute("aria-label", Message("remove", Option.label));
                        Remove.addEventListener("click", () => {
                            if (!Usable() || OptionDisabled(Option)) return;
                            Option.selected = false;
                            Commit();
                            if (Alive && Usable()) (ButtonMode && !Opened ? Toggle : Input)?.focus();
                        });
                        Item.append(Text, Remove);
                        Fragment.append(Item);
                    }
                Chips.replaceChildren(Fragment);
            }
        }
        function SetActive(Index, Scroll = false) {
            ActiveIndex = Index >= 0 && Index < Choices.length ? Index : -1;
            const Item = Choices[ActiveIndex]?.element;
            for (const Choice of Choices)
                Choice.element.toggleAttribute("data-es-combobox-active", Choice.element === Item);
            if (Opened && Item) {
                Input.setAttribute("aria-activedescendant", Item.id);
                if (Scroll)
                    Item.scrollIntoView({
                        block: "nearest",
                    });
            } else Input.removeAttribute("aria-activedescendant");
        }
        function RenderOptions(Preferred = null) {
            Choices = [];
            const Fragment = Doc.createDocumentFragment(),
                Groups = new Map(),
                Term = Key(Query);
            const Options = [...Source.options];
            for (const Option of Options) {
                if (OptionHidden(Option) || (Option.value === "" && Option.disabled)) continue;
                if (
                    Term &&
                    !Key(
                        Option.label +
                            " " +
                            Option.value +
                            " " +
                            (Option.dataset.esComboboxDescription ?? ""),
                    ).includes(Term)
                )
                    continue;
                const Parent = Option.parentElement;
                let Container = Fragment;
                if (Parent?.tagName === "OPTGROUP") {
                    if (!Groups.has(Parent)) {
                        const Wrapper = Doc.createElement("li"),
                            Group = Doc.createElement("ul"),
                            Heading = Doc.createElement("span");
                        Wrapper.setAttribute("role", "presentation");
                        Group.setAttribute("role", "group");
                        Group.setAttribute("aria-label", Parent.label);
                        Heading.className = "es-combobox__heading";
                        Heading.textContent = Parent.label;
                        Heading.setAttribute("aria-hidden", "true");
                        Wrapper.append(Heading, Group);
                        Fragment.append(Wrapper);
                        Groups.set(Parent, Group);
                    }
                    Container = Groups.get(Parent);
                }
                const Item = Doc.createElement("li");
                Item.className = "es-combobox__option";
                if (!OptionIds.has(Option)) OptionIds.set(Option, Id());
                Item.id = OptionIds.get(Option);
                Item.setAttribute("role", "option");
                Item.setAttribute("aria-selected", String(Option.selected));
                if (OptionDisabled(Option)) Item.setAttribute("aria-disabled", "true");
                const Text = Doc.createElement("span");
                Text.textContent = Option.label;
                if (Option.dataset.esComboboxIcon) {
                    const Icon = Doc.createElement("span");
                    Icon.className = "es-combobox__icon";
                    Icon.textContent = Option.dataset.esComboboxIcon;
                    Icon.setAttribute("aria-hidden", "true");
                    Item.append(Icon);
                }
                Item.append(Text);
                if (Option.dataset.esComboboxDescription) {
                    const Desc = Doc.createElement("small");
                    Desc.textContent = Option.dataset.esComboboxDescription;
                    Item.append(Desc);
                }
                if (!OptionDisabled(Option)) {
                    const IndexValue = Choices.length;
                    Item.dataset.esComboboxIndex = String(IndexValue);
                    Choices.push({
                        option: Option,
                        element: Item,
                    });
                }
                Container.append(Item);
            }
            if (
                Root.hasAttribute("data-es-combobox-free") &&
                Query.trim() &&
                !Options.some((Option) => Equal(Option.label, Query) || Equal(Option.value, Query))
            ) {
                const Item = Doc.createElement("li");
                Item.className = "es-combobox__option";
                Item.id = Id();
                Item.setAttribute("role", "option");
                Item.setAttribute("aria-selected", "false");
                Item.textContent = Message("add", Query.trim());
                Item.dataset.esComboboxIndex = String(Choices.length);
                Choices.push({
                    free: Query.trim(),
                    element: Item,
                });
                Fragment.append(Item);
            }
            List.replaceChildren(Fragment);
            const Index = Preferred ? Choices.findIndex((Choice) => Choice.option === Preferred) : -1;
            SetActive(Index >= 0 ? Index : Choices.findIndex((Choice) => Choice.option?.selected));
            if (!Choices.length && Opened) Announce(Message("empty"));
            else if (Opened) Announce("");
        }
        function Sync() {
            if (!Alive) return;
            Input.disabled = !Usable() || InputBaseline.some(([N, V]) => N === "disabled" && V !== null);
            if (Toggle)
                Toggle.disabled =
                    !Usable() || ToggleBaseline.some(([N, V]) => N === "disabled" && V !== null);
            Input.setAttribute("aria-required", String(Source.required));
            List.setAttribute("aria-multiselectable", String(Source.multiple));
            Input.setAttribute("aria-expanded", String(Opened));
            if (Toggle) Toggle.setAttribute("aria-expanded", String(Opened));
            if (!Usable() && Opened) Close(false);
            if (Source.validity.valid) Input.removeAttribute("aria-invalid");
            Display();
            if (Opened) RenderOptions(Choices[ActiveIndex]?.option);
        }
        function Open({ focus: Focus = false, preserve: Preserve = false } = {}) {
            if (!Usable() || Input.disabled) return false;
            if (!Opened) {
                Opened = true;
                Popup.hidden = false;
                if (!Preserve) {
                    Query = "";
                    Input.value = "";
                }
                Input.setAttribute("aria-expanded", "true");
                if (Toggle) Toggle.setAttribute("aria-expanded", "true");
                RenderOptions();
            }
            if (Focus)
                Input.focus({
                    preventScroll: true,
                });
            return true;
        }
        function Close(ReturnFocus = false) {
            if (!Opened) return;
            Opened = false;
            Popup.hidden = true;
            Query = "";
            Input.removeAttribute("aria-activedescendant");
            Input.setAttribute("aria-expanded", "false");
            if (Toggle) Toggle.setAttribute("aria-expanded", "false");
            Display();
            if (ButtonMode) Input.value = "";
            Announce("");
            if (ReturnFocus && ButtonMode) Toggle?.focus();
        }
        function Commit() {
            Input.removeAttribute("aria-invalid");
            Source.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Alive || !Root.contains(Source)) return;
            Source.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            if (Alive) Sync();
        }
        function Choose(Index) {
            if (!Usable() || !Opened) return;
            const Choice = Choices[Index];
            if (!Choice) return;
            let Option = Choice.option;
            if (Choice.free) {
                Option = Doc.createElement("option");
                Option.value = Choice.free;
                Option.textContent = Choice.free;
                Generated.add(Option);
                Source.append(Option);
            }
            if (!Option || !Source.contains(Option) || !CanChoose(Option)) return;
            const WasSelected = Option.selected;
            if (Source.multiple) Option.selected = !WasSelected;
            else Source.selectedIndex = Option.index;
            Query = "";
            Input.value = "";
            if (!Source.multiple) Close(ButtonMode);
            if (!WasSelected || Source.multiple) Commit();
            else Sync();
            if (Source.multiple && Alive && Usable())
                Input.focus({
                    preventScroll: true,
                });
        }
        function InputChanged() {
            if (!Usable()) return;
            Query = Input.value;
            Open({
                preserve: true,
            });
            RenderOptions();
            if (Choices.length) SetActive(0);
        }
        function Keydown(EventValue) {
            if (!Usable() || EventValue.isComposing) return;
            if (EventValue.key === "Tab") {
                Close(false);
                return;
            }
            if (EventValue.key === "Escape" && Opened) {
                EventValue.preventDefault();
                Close(ButtonMode);
                return;
            }
            if (EventValue.key === "ArrowDown" || EventValue.key === "ArrowUp") {
                EventValue.preventDefault();
                if (!Opened) Open();
                if (!Choices.length) return;
                const Direction = EventValue.key === "ArrowDown" ? 1 : -1;
                const Index =
                    ActiveIndex < 0
                        ? Direction > 0
                            ? 0
                            : Choices.length - 1
                        : (ActiveIndex + Direction + Choices.length) % Choices.length;
                SetActive(Index, true);
                return;
            }
            if (EventValue.key === "Enter" && Opened) {
                EventValue.preventDefault();
                if (ActiveIndex >= 0) Choose(ActiveIndex);
                else if (Choices.length === 1) Choose(0);
                return;
            }
            if (EventValue.key === "Backspace" && Source.multiple && !Input.value) {
                const Last = Selected().filter(CanChoose).at(-1);
                if (Last) {
                    EventValue.preventDefault();
                    Last.selected = false;
                    Commit();
                }
            }
        }
        function PointerOption(EventValue) {
            if (EventValue.target instanceof Element && EventValue.target.closest("[data-es-combobox-index]"))
                EventValue.preventDefault();
        }
        function ClickOption(EventValue) {
            const Item =
                EventValue.target instanceof Element
                    ? EventValue.target.closest("[data-es-combobox-index]")
                    : null;
            if (Item && List.contains(Item)) Choose(Number(Item.dataset.esComboboxIndex));
        }
        function FocusInput() {
            if (!ButtonMode && Usable()) Open();
        }
        function ToggleClick() {
            if (Opened) Close(ButtonMode);
            else
                Open({
                    focus: true,
                });
        }
        function Outside(EventValue) {
            if (Opened && !Root.contains(EventValue.target)) Close(false);
        }
        function Focusout() {
            setTimeout(() => {
                if (Alive && Opened && !Root.contains(Doc.activeElement)) Close(false);
            }, 0);
        }
        function SourceFocus() {
            if (Usable()) (ButtonMode ? Toggle : Input)?.focus();
        }
        function Invalid(EventValue) {
            if (!Usable()) return;
            EventValue.preventDefault();
            Input.setAttribute("aria-invalid", "true");
            if (ButtonMode)
                Open({
                    focus: true,
                });
            else Input.focus();
            Announce(Source.validationMessage);
        }
        function Reset(EventValue) {
            if (EventValue.target !== Source.form) return;
            const Timer = setTimeout(() => {
                PendingReset.delete(Timer);
                if (!Alive || EventValue.defaultPrevented) return;
                for (const Option of Generated) if (Source.contains(Option)) Option.remove();
                Generated.clear();
                Close(false);
                Sync();
            }, 0);
            PendingReset.add(Timer);
        }
        const Observer = new MutationObserver(Sync);
        Observer.observe(Source, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: [
                "disabled",
                "required",
                "multiple",
                "selected",
                "value",
                "label",
                "hidden",
                "data-es-combobox-description",
                "data-es-combobox-icon",
            ],
        });
        Input.addEventListener("input", InputChanged);
        Input.addEventListener("keydown", Keydown);
        Input.addEventListener("focus", FocusInput);
        List.addEventListener("click", ClickOption);
        List.addEventListener("pointerdown", PointerOption);
        Toggle?.addEventListener("click", ToggleClick);
        Source.addEventListener("input", Sync);
        Source.addEventListener("change", Sync);
        Source.addEventListener("focus", SourceFocus);
        Source.addEventListener("invalid", Invalid);
        Root.addEventListener("focusout", Focusout);
        Doc.addEventListener("pointerdown", Outside);
        Doc.addEventListener("reset", Reset, true);
        const Dispose = () => {
            if (!Alive) return;
            Alive = false;
            Observer.disconnect();
            PendingReset.forEach(clearTimeout);
            PendingReset.clear();
            Input.removeEventListener("input", InputChanged);
            Input.removeEventListener("keydown", Keydown);
            Input.removeEventListener("focus", FocusInput);
            List.removeEventListener("click", ClickOption);
            List.removeEventListener("pointerdown", PointerOption);
            Toggle?.removeEventListener("click", ToggleClick);
            Source.removeEventListener("input", Sync);
            Source.removeEventListener("change", Sync);
            Source.removeEventListener("focus", SourceFocus);
            Source.removeEventListener("invalid", Invalid);
            Root.removeEventListener("focusout", Focusout);
            Doc.removeEventListener("pointerdown", Outside);
            Doc.removeEventListener("reset", Reset, true);
            for (const [Name, Value] of SourceBaseline) Restore(Source, Name, Value);
            for (const [Name, Value] of InputBaseline) Restore(Input, Name, Value);
            for (const [Name, Value] of ListBaseline) Restore(List, Name, Value);
            if (Toggle) for (const [Name, Value] of ToggleBaseline) Restore(Toggle, Name, Value);
            Ui.hidden = Baseline.ui;
            Popup.hidden = Baseline.popup;
            List.replaceChildren(...Baseline.items);
            if (Chips) Chips.replaceChildren(...Baseline.chips);
            if (Label) Label.textContent = Baseline.label;
            if (Status) Status.textContent = Baseline.status;
            Input.value = Baseline.input;
            Instances.delete(Root);
        };
        Dispose.refresh = Sync;
        Dispose.open = Open;
        Dispose.close = Close;
        Instances.set(Root, Dispose);
        Sync();
        return Dispose;
    }
    Namespace.combobox = Object.freeze({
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
(() => {
    "use strict";

    const Namespace = (globalThis.EnderStyle ??= {});
    if (Namespace.datepicker) return;
    const Instances = new WeakMap(),
        Selector = "[data-es-datepicker]";
    let NextId = 0;
    const Restore = (ElementValue, Name, Value) =>
        Value === null ? ElementValue.removeAttribute(Name) : ElementValue.setAttribute(Name, Value);
    const DateValue = (Year, Month, Day) => {
        const Result = new Date(0);
        Result.setUTCFullYear(Year, Month, Day);
        Result.setUTCHours(0, 0, 0, 0);
        return Result;
    };
    const Valid = (Value) =>
        Value instanceof Date &&
        !Number.isNaN(+Value) &&
        Value.getUTCFullYear() >= 1 &&
        Value.getUTCFullYear() <= 9999;
    const Iso = (Value) =>
        String(Value.getUTCFullYear()).padStart(4, "0") +
        "-" +
        String(Value.getUTCMonth() + 1).padStart(2, "0") +
        "-" +
        String(Value.getUTCDate()).padStart(2, "0");
    const Parse = (Text) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(Text ?? "")) return null;
        const [Year, Month, Day] = Text.split("-").map(Number),
            Value = DateValue(Year, Month - 1, Day);
        return Valid(Value) && Iso(Value) === Text ? Value : null;
    };
    const Today = () => {
        const Value = new Date();
        return DateValue(Value.getFullYear(), Value.getMonth(), Value.getDate());
    };
    const MonthOf = (Value) => DateValue(Value.getUTCFullYear(), Value.getUTCMonth(), 1);
    const Shift = (Value, Days) =>
        DateValue(Value.getUTCFullYear(), Value.getUTCMonth(), Value.getUTCDate() + Days);
    const Months = (Value, Count) => {
        const First = DateValue(Value.getUTCFullYear(), Value.getUTCMonth() + Count, 1);
        return DateValue(
            First.getUTCFullYear(),
            First.getUTCMonth(),
            Math.min(
                Value.getUTCDate(),
                DateValue(First.getUTCFullYear(), First.getUTCMonth() + 1, 0).getUTCDate(),
            ),
        );
    };
    /**
     * [EN] Connects contextual date selection and calendar navigation.
     * [FR] Relie la sélection contextuelle de dates et la navigation calendaire.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected date picker.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (Name) =>
            [...Root.querySelectorAll(Name)].find((ElementValue) => ElementValue.closest(Selector) === Root);
        const Mode = ["range", "multiple"].includes(Root.dataset.esDatepickerMode)
            ? Root.dataset.esDatepickerMode
            : "single";
        const Start = Find("input[type=date][data-es-datepicker-start]"),
            End = Find("input[type=date][data-es-datepicker-end]");
        const Values = Find("textarea[data-es-datepicker-values]");
        const Toggle = Find("button[data-es-datepicker-toggle]"),
            Panel = Find("[data-es-datepicker-panel]");
        const Grid = Find("[data-es-datepicker-grid]"),
            Heading = Find("[data-es-datepicker-heading]");
        const Prev = Find("button[data-es-datepicker-prev]"),
            Next = Find("button[data-es-datepicker-next]");
        const MonthField = Find("select[data-es-datepicker-month]"),
            YearField = Find("input[data-es-datepicker-year]");
        const Summary = Find("[data-es-datepicker-summary]"),
            Status = Find("[data-es-datepicker-status]");
        const Source = Mode === "multiple" ? Values : Start,
            Fields = Mode === "range" ? [Start, End] : [Source];
        const Inline = Root.hasAttribute("data-es-datepicker-inline");
        if (
            Fields.some((Field) => !Field) ||
            !Panel ||
            !Grid ||
            !Heading ||
            !Prev ||
            !Next ||
            (!Inline && !Toggle) ||
            !Panel.contains(Grid)
        )
            return () => {};
        const Doc = Root.ownerDocument;
        const Capture = (ElementValue, Names) =>
            ElementValue ? Names.map((Name) => [Name, ElementValue.getAttribute(Name)]) : [];
        const Initial = {
            panel: Panel.hidden,
            toggle: Toggle?.hidden,
            expanded: Toggle?.getAttribute("aria-expanded"),
            grid: [...Grid.childNodes],
            heading: Heading.textContent,
            prev: Prev.disabled,
            next: Next.disabled,
            month: MonthField ? [...MonthField.childNodes] : [],
            year: YearField?.value,
            summary: Summary?.textContent,
            status: Status?.textContent,
            rootMonths: Root.style.getPropertyValue("--es-datepicker-months"),
            above: Panel.getAttribute("data-es-datepicker-above"),
            panelHeight: Panel.style.getPropertyValue("--es-datepicker-available-height"),
            panelShift: Panel.style.getPropertyValue("--es-datepicker-shift-x"),
            toggleAttrs: Capture(Toggle, ["aria-expanded", "aria-controls", "disabled"]),
            panelAttrs: Capture(Panel, ["aria-hidden", "id", "role", "aria-label"]),
        };
        let Alive = true,
            Opened = Inline,
            Pending = null,
            View = MonthOf(Today()),
            FocusKey = null,
            ReturnTo = null,
            OwnedError = null,
            Returning = false,
            Committing = false;
        if (!Panel.id) {
            let Name;
            do {
                Name = "es-datepicker-" + ++NextId;
            } while (Doc.getElementById(Name));
            Panel.id = Name;
        }
        if (Toggle) Toggle.setAttribute("aria-controls", Panel.id);
        if (!Inline) {
            Panel.setAttribute("role", "dialog");
            if (!Panel.hasAttribute("aria-label") && !Panel.hasAttribute("aria-labelledby"))
                Panel.setAttribute("aria-label", Toggle.textContent.trim());
        }
        const Timers = new Set();
        const Locale = () => {
            try {
                return new Intl.Locale(Root.closest("[lang]")?.lang || Doc.documentElement.lang || "en")
                    .baseName;
            } catch {
                return "en";
            }
        };
        const Formatter = (Options) =>
            new Intl.DateTimeFormat(Locale(), {
                ...Options,
                timeZone: "UTC",
                calendar: "gregory",
            });
        const WeekStart = () => {
            const Value = Root.dataset.esDatepickerWeekStart;
            if (/^[0-6]$/.test(Value ?? "")) return Number(Value);
            try {
                const L = new Intl.Locale(Locale()),
                    Info = L.getWeekInfo?.() ?? L.weekInfo;
                return Info ? Info.firstDay % 7 : 1;
            } catch {
                return 1;
            }
        };
        const Amount = () =>
            Math.min(3, Math.max(1, Number.parseInt(Root.dataset.esDatepickerMonths, 10) || 1));
        const Usable = () =>
            Alive &&
            Fields.every((Field) => Root.contains(Field) && !Field.matches(":disabled") && !Field.readOnly);
        const Announce = (Text) => {
            if (Status) Status.textContent = Text;
        };
        const InvalidText = () => Root.dataset.esDatepickerInvalid || "Enter valid ISO dates, one per line.";
        function ValidFor(Field, Value) {
            if (!Valid(Value) || !Field) return false;
            const Clone = Field.cloneNode(false);
            Clone.removeAttribute("name");
            Clone.value = Iso(Value);
            return Clone.value === Iso(Value) && Clone.validity.valid;
        }
        function MultipleValues() {
            const Lines = Values.value
                    .split(/\r?\n/)
                    .map((Line) => Line.trim())
                    .filter(Boolean),
                Result = [];
            for (const Line of Lines) {
                const Value = Parse(Line);
                if (!Value || !AllowedMultiple(Value) || Result.includes(Line)) return null;
                Result.push(Line);
            }
            return Result;
        }
        function AllowedMultiple(Value) {
            if (!Valid(Value)) return false;
            const Key = Iso(Value),
                Min = Parse(Root.dataset.esDatepickerMin),
                Max = Parse(Root.dataset.esDatepickerMax);
            return (!Min || Key >= Iso(Min)) && (!Max || Key <= Iso(Max));
        }
        function Bounds(Value) {
            if (!Usable() || !Valid(Value)) return false;
            if (Mode === "multiple") return AllowedMultiple(Value);
            if (Mode === "single") return ValidFor(Start, Value);
            if (Pending) {
                const First = Iso(Value) < Iso(Pending) ? Value : Pending,
                    Last = First === Value ? Pending : Value;
                return ValidFor(Start, First) && ValidFor(End, Last);
            }
            return ValidFor(Start, Value);
        }
        function FirstDate() {
            const InitialValue =
                Mode === "multiple" ? Parse((MultipleValues() ?? [])[0]) : Parse(Start.value);
            const Min = Mode === "multiple" ? Parse(Root.dataset.esDatepickerMin) : Parse(Start.min);
            return InitialValue ?? (Min && Min > Today() ? Min : Today());
        }
        function CheckValidity() {
            if (Mode !== "multiple") return;
            if (
                OwnedError !== null &&
                (!Values.validity.customError ||
                    (Values.willValidate && Values.validationMessage !== OwnedError))
            )
                OwnedError = null;
            const ErrorValue = Usable() && MultipleValues() === null ? InvalidText() : "";
            if (ErrorValue && !Values.validity.customError) {
                Values.setCustomValidity(ErrorValue);
                OwnedError = ErrorValue;
            } else if (!ErrorValue && OwnedError !== null) {
                Values.setCustomValidity("");
                OwnedError = null;
            }
            Announce(ErrorValue);
        }
        function DisplaySummary() {
            if (!Summary) return;
            const Style = ["short", "medium", "long", "full"].includes(Root.dataset.esDatepickerFormat)
                ? Root.dataset.esDatepickerFormat
                : "medium";
            const Format = Formatter({
                dateStyle: Style,
            });
            if (Mode === "multiple")
                Summary.textContent = (MultipleValues() ?? [])
                    .map((Key) => Format.format(Parse(Key)))
                    .join(" · ");
            else
                Summary.textContent = [Parse(Start.value), Mode === "range" ? Parse(End.value) : null]
                    .filter(Boolean)
                    .map((Value) => Format.format(Value))
                    .join(" – ");
        }
        function Position() {
            if (Inline || !Opened) return;
            const Rect = Root.getBoundingClientRect(),
                Height = Panel.getBoundingClientRect().height,
                Vh = Doc.documentElement.clientHeight;
            const Below = Vh - Rect.bottom - 8,
                Above = Rect.top - 8;
            const Upper =
                Root.dataset.esDatepickerPlacement === "above" ||
                (Root.dataset.esDatepickerPlacement !== "below" && Height > Below && Above > Below);
            Panel.toggleAttribute("data-es-datepicker-above", Upper);
            Panel.style.setProperty(
                "--es-datepicker-available-height",
                Math.max(100, Upper ? Above : Below) + "px",
            );
            Panel.style.setProperty("--es-datepicker-shift-x", "0px");
            const BoundsValue = Panel.getBoundingClientRect(),
                Vw = Doc.documentElement.clientWidth;
            const Adjust =
                BoundsValue.left < 8
                    ? 8 - BoundsValue.left
                    : BoundsValue.right > Vw - 8
                      ? Vw - 8 - BoundsValue.right
                      : 0;
            Panel.style.setProperty("--es-datepicker-shift-x", Adjust + "px");
        }
        function ActiveDay(Key, Focus = false) {
            let Found = Grid.querySelector('button[data-es-datepicker-day="' + Key + '"]:not(:disabled)');
            if (!Found) Found = Grid.querySelector("button[data-es-datepicker-day]:not(:disabled)");
            for (const Button of Grid.querySelectorAll("button[data-es-datepicker-day]"))
                Button.tabIndex = Button === Found ? 0 : -1;
            FocusKey = Found?.dataset.esDatepickerDay ?? null;
            if (Focus && Found)
                Found.focus({
                    preventScroll: true,
                });
            return Found;
        }
        function SelectedKey(Key) {
            if (Mode === "multiple") return (MultipleValues() ?? []).includes(Key);
            return Start.value === Key || (Mode === "range" && End.value === Key);
        }
        function Render(Focus = false) {
            if (!Alive) return;
            const Focused = Doc.activeElement,
                WasInGrid = Grid.contains(Focused),
                Preferred = FocusKey ?? Focused?.dataset.esDatepickerDay ?? Iso(FirstDate());
            const Count = Amount(),
                Week = WeekStart(),
                MonthFormat = Formatter({
                    month: "long",
                    year: "numeric",
                }),
                Full = Formatter({
                    dateStyle: "full",
                }),
                DayFormat = Formatter({
                    day: "numeric",
                }),
                Short = Formatter({
                    weekday: "short",
                }),
                Long = Formatter({
                    weekday: "long",
                });
            const Fragment = Doc.createDocumentFragment(),
                Last = Months(View, Count - 1);
            Root.style.setProperty("--es-datepicker-months", String(Count));
            Heading.textContent =
                MonthFormat.format(View) + (Count > 1 && Valid(Last) ? " – " + MonthFormat.format(Last) : "");
            Prev.disabled = Initial.prev || !Valid(Months(View, -1));
            Next.disabled = Initial.next || !Valid(Months(View, 1));
            if (MonthField) MonthField.value = String(View.getUTCMonth());
            if (YearField) YearField.value = String(View.getUTCFullYear());
            for (let Index = 0; Index < Count; Index++) {
                const Month = MonthOf(Months(View, Index));
                if (!Valid(Month)) break;
                const Wrapper = Doc.createElement("section"),
                    Title = Doc.createElement("h3");
                Title.className = "es-datepicker__month";
                Title.textContent = MonthFormat.format(Month);
                Wrapper.append(Title);
                const Table = Doc.createElement("table");
                Table.className = "es-calendar__table";
                Table.setAttribute("aria-label", Title.textContent);
                const Head = Table.createTHead().insertRow();
                for (let I = 0; I < 7; I++) {
                    const Value = DateValue(2023, 0, 1 + ((Week + I) % 7)),
                        Th = Doc.createElement("th");
                    Th.scope = "col";
                    Th.textContent = Short.format(Value);
                    Th.setAttribute("aria-label", Long.format(Value));
                    Head.append(Th);
                }
                const Body = Table.createTBody(),
                    Offset = (Month.getUTCDay() - Week + 7) % 7,
                    Days = DateValue(Month.getUTCFullYear(), Month.getUTCMonth() + 1, 0).getUTCDate();
                for (let I = 0; I < Math.ceil((Offset + Days) / 7) * 7; I++) {
                    const Row = I % 7 === 0 ? Body.insertRow() : Body.rows[Body.rows.length - 1],
                        Cell = Row.insertCell(),
                        Candidate = Shift(Month, I - Offset);
                    if (!Valid(Candidate) || Candidate.getUTCMonth() !== Month.getUTCMonth()) continue;
                    const Key = Iso(Candidate),
                        Button = Doc.createElement("button");
                    Button.className = "es-calendar__day";
                    Button.type = "button";
                    Button.dataset.esDatepickerDay = Key;
                    Button.tabIndex = -1;
                    Button.disabled = !Bounds(Candidate);
                    Button.textContent = DayFormat.format(Candidate);
                    Button.setAttribute("aria-label", Full.format(Candidate));
                    Button.setAttribute("aria-pressed", String(SelectedKey(Key)));
                    if (Key === Iso(Today())) Button.setAttribute("aria-current", "date");
                    if (Mode === "range" && Start.value && End.value && Key > Start.value && Key < End.value)
                        Button.setAttribute("data-es-datepicker-in-range", "");
                    Cell.append(Button);
                }
                Wrapper.append(Table);
                Fragment.append(Wrapper);
            }
            Grid.replaceChildren(Fragment);
            ActiveDay(Preferred, Focus || (WasInGrid && Opened));
            DisplaySummary();
            CheckValidity();
            Position();
        }
        function Dispatch(ChangedValue) {
            for (const Field of ChangedValue) {
                if (!Alive || !Root.contains(Field)) break;
                Field.dispatchEvent(
                    new Event("input", {
                        bubbles: true,
                    }),
                );
                if (Alive && Root.contains(Field))
                    Field.dispatchEvent(
                        new Event("change", {
                            bubbles: true,
                        }),
                    );
            }
        }
        function Assign(Pairs) {
            const ChangedValue = [];
            for (const [Field, Value] of Pairs)
                if (Field.value !== Value) {
                    Field.value = Value;
                    ChangedValue.push(Field);
                }
            Committing = true;
            try {
                Dispatch(ChangedValue);
            } finally {
                Committing = false;
            }
            if (Alive) Render();
        }
        function Choose(Value) {
            if (!Bounds(Value)) return;
            FocusKey = Iso(Value);
            if (Mode === "multiple") {
                const Previous = MultipleValues();
                if (!Previous) {
                    Announce(InvalidText());
                    return;
                }
                const Key = Iso(Value),
                    SetValue = new Set(Previous);
                if (SetValue.has(Key)) SetValue.delete(Key);
                else SetValue.add(Key);
                Assign([[Values, [...SetValue].sort().join("\n")]]);
                ActiveDay(Key, true);
                return;
            }
            if (Mode === "single") {
                Assign([[Start, Iso(Value)]]);
                Close(true);
                return;
            }
            if (!Pending) {
                Pending = Value;
                Assign([
                    [Start, Iso(Value)],
                    [End, ""],
                ]);
                ActiveDay(Iso(Value), true);
            } else {
                const First = Iso(Value) < Iso(Pending) ? Value : Pending,
                    Last = First === Value ? Pending : Value;
                Pending = null;
                Assign([
                    [Start, Iso(First)],
                    [End, Iso(Last)],
                ]);
                Close(true);
            }
        }
        function SetView(Value, Focus = false) {
            if (!Valid(Value)) return;
            View = MonthOf(Value);
            FocusKey = Focus ? Iso(Value) : null;
            Render(Focus);
        }
        function Open({ focus: Focus = true, trigger: Trigger = Toggle } = {}) {
            if (!Usable()) return false;
            Opened = true;
            Panel.hidden = false;
            Panel.setAttribute("aria-hidden", "false");
            Toggle?.setAttribute("aria-expanded", "true");
            ReturnTo = Trigger;
            View = MonthOf(FirstDate());
            FocusKey = Iso(FirstDate());
            Render(Focus);
            return true;
        }
        function Close(Focus = false) {
            if (Inline || !Opened) return;
            Opened = false;
            Panel.hidden = true;
            Panel.setAttribute("aria-hidden", "true");
            Toggle?.setAttribute("aria-expanded", "false");
            Pending = null;
            if (Focus && ReturnTo?.isConnected && !ReturnTo.matches(":disabled")) {
                Returning = true;
                try {
                    ReturnTo.focus({
                        preventScroll: true,
                    });
                } finally {
                    Returning = false;
                }
            }
        }
        function Preset(Button) {
            const Raw = Button.dataset.esDatepickerPreset;
            if (Raw === "clear") {
                Pending = null;
                Assign(
                    Mode === "multiple"
                        ? [[Values, ""]]
                        : Mode === "range"
                          ? [
                                [Start, ""],
                                [End, ""],
                            ]
                          : [[Start, ""]],
                );
                return;
            }
            const First =
                Raw === "today" || Raw === "week" || Raw === "month"
                    ? Today()
                    : Parse(Button.dataset.esDatepickerPresetStart || Raw);
            if (!First) return;
            const Last =
                Raw === "week"
                    ? Shift(First, 6)
                    : Raw === "month"
                      ? DateValue(First.getUTCFullYear(), First.getUTCMonth() + 1, 0)
                      : Parse(Button.dataset.esDatepickerPresetEnd) || First;
            if (Mode === "range" && ValidFor(Start, First) && ValidFor(End, Last) && First <= Last) {
                Pending = null;
                Assign([
                    [Start, Iso(First)],
                    [End, Iso(Last)],
                ]);
            } else if (Mode === "multiple" && AllowedMultiple(First)) Assign([[Values, Iso(First)]]);
            else if (Mode === "single" && ValidFor(Start, First)) Assign([[Start, Iso(First)]]);
        }
        function Click(EventValue) {
            const Button = EventValue.target instanceof Element ? EventValue.target.closest("button") : null;
            if (!Button || Button.closest(Selector) !== Root || Button.disabled) return;
            if (Button === Toggle) {
                if (Opened && !Inline) Close();
                else Open();
                return;
            }
            if (!Usable()) return;
            if (Button === Prev) SetView(Months(View, -1));
            else if (Button === Next) SetView(Months(View, 1));
            else if (Button.hasAttribute("data-es-datepicker-today")) SetView(Today());
            else if (Button.hasAttribute("data-es-datepicker-preset")) Preset(Button);
            else if (Grid.contains(Button) && Button.dataset.esDatepickerDay) {
                const Value = Parse(Button.dataset.esDatepickerDay);
                if (Value) Choose(Value);
            }
        }
        function Keydown(EventValue) {
            if (EventValue.key === "Escape" && Opened && !Inline) {
                EventValue.preventDefault();
                Close(true);
                return;
            }
            const Button = EventValue.target;
            if (!(Button instanceof HTMLElement) || !Grid.contains(Button) || !Button.dataset.esDatepickerDay)
                return;
            const Value = Parse(Button.dataset.esDatepickerDay),
                Rtl = getComputedStyle(Root).direction === "rtl" ? -1 : 1;
            let Target;
            switch (EventValue.key) {
                case "ArrowLeft":
                    Target = Shift(Value, -Rtl);
                    break;
                case "ArrowRight":
                    Target = Shift(Value, Rtl);
                    break;
                case "ArrowUp":
                    Target = Shift(Value, -7);
                    break;
                case "ArrowDown":
                    Target = Shift(Value, 7);
                    break;
                case "Home":
                    Target = Shift(Value, -((Value.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "End":
                    Target = Shift(Value, 6 - ((Value.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "PageUp":
                    Target = Months(Value, EventValue.shiftKey ? -12 : -1);
                    break;
                case "PageDown":
                    Target = Months(Value, EventValue.shiftKey ? 12 : 1);
                    break;
                default:
                    return;
            }
            EventValue.preventDefault();
            if (!Bounds(Target)) return;
            const Key = Iso(Target);
            FocusKey = Key;
            if (Grid.querySelector('button[data-es-datepicker-day="' + Key + '"]')) ActiveDay(Key, true);
            else SetView(Target, true);
        }
        function Changed(EventValue) {
            if (!Alive || Committing) return;
            if (Fields.includes(EventValue.target)) {
                DisplaySummary();
                CheckValidity();
                if (Opened) Render();
            } else if (EventValue.target === MonthField || EventValue.target === YearField) {
                const Year = YearField ? Number(YearField.value) : View.getUTCFullYear(),
                    Month = MonthField ? Number(MonthField.value) : View.getUTCMonth();
                if (
                    Number.isInteger(Year) &&
                    Year >= 1 &&
                    Year <= 9999 &&
                    Number.isInteger(Month) &&
                    Month >= 0 &&
                    Month < 12
                )
                    SetView(DateValue(Year, Month, 1));
            }
        }
        function FocusField(EventValue) {
            if (
                !Returning &&
                Root.hasAttribute("data-es-datepicker-open-on-focus") &&
                Fields.includes(EventValue.target) &&
                !Opened &&
                !Inline
            )
                Open({
                    focus: false,
                    trigger: EventValue.target,
                });
        }
        function Outside(EventValue) {
            if (Opened && !Inline && !Root.contains(EventValue.target)) Close(false);
        }
        function Reset(EventValue) {
            if (!Fields.some((Field) => Field.form === EventValue.target)) return;
            const Timer = setTimeout(() => {
                Timers.delete(Timer);
                if (!Alive || EventValue.defaultPrevented) return;
                Pending = null;
                View = MonthOf(FirstDate());
                FocusKey = null;
                Render();
            }, 0);
            Timers.add(Timer);
        }
        const Observer = new MutationObserver(() => {
            if (Toggle) Toggle.disabled = !Usable();
            if (!Usable() && !Inline) Close();
            Render();
        });
        for (const Field of Fields)
            Observer.observe(Field, {
                attributes: true,
                attributeFilter: ["min", "max", "step", "disabled", "readonly", "required"],
            });
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: [
                "data-es-datepicker-min",
                "data-es-datepicker-max",
                "data-es-datepicker-months",
                "data-es-datepicker-week-start",
                "data-es-datepicker-format",
            ],
        });
        if (MonthField) {
            const Options = [];
            for (let I = 0; I < 12; I++) {
                const Option = Doc.createElement("option");
                Option.value = String(I);
                Option.textContent = Formatter({
                    month: "long",
                }).format(DateValue(2024, I, 1));
                Options.push(Option);
            }
            MonthField.replaceChildren(...Options);
        }
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Keydown);
        Root.addEventListener("input", Changed);
        Root.addEventListener("change", Changed);
        // [EN] WebKit date fields may emit focus without a bubbling focusin.
        // [FR] Les champs de date WebKit peuvent émettre focus sans focusin bouillonnant.
        Root.addEventListener("focus", FocusField, true);
        Doc.addEventListener("pointerdown", Outside);
        Doc.addEventListener("reset", Reset, true);
        if (Toggle) {
            Toggle.hidden = Inline;
            Toggle.disabled = !Usable();
            Toggle.setAttribute("aria-expanded", String(Inline));
        }
        Panel.hidden = !Inline;
        Panel.setAttribute("aria-hidden", String(!Inline));
        const Dispose = () => {
            if (!Alive) return;
            Alive = false;
            Observer.disconnect();
            Timers.forEach(clearTimeout);
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Keydown);
            Root.removeEventListener("input", Changed);
            Root.removeEventListener("change", Changed);
            Root.removeEventListener("focus", FocusField, true);
            Doc.removeEventListener("pointerdown", Outside);
            Doc.removeEventListener("reset", Reset, true);
            if (
                OwnedError !== null &&
                Values?.validity.customError &&
                Values.validationMessage === OwnedError
            )
                Values.setCustomValidity("");
            Panel.hidden = Initial.panel;
            if (Toggle) Toggle.hidden = Initial.toggle;
            for (const [Name, Value] of Initial.toggleAttrs) Restore(Toggle, Name, Value);
            for (const [Name, Value] of Initial.panelAttrs) Restore(Panel, Name, Value);
            Grid.replaceChildren(...Initial.grid);
            Heading.textContent = Initial.heading;
            Prev.disabled = Initial.prev;
            Next.disabled = Initial.next;
            if (MonthField) MonthField.replaceChildren(...Initial.month);
            if (YearField) YearField.value = Initial.year;
            if (Summary) Summary.textContent = Initial.summary;
            if (Status) Status.textContent = Initial.status;
            Restore(Panel, "data-es-datepicker-above", Initial.above);
            for (const [ElementValue, Name, Value] of [
                [Root, "--es-datepicker-months", Initial.rootMonths],
                [Panel, "--es-datepicker-available-height", Initial.panelHeight],
                [Panel, "--es-datepicker-shift-x", Initial.panelShift],
            ]) {
                if (Value) ElementValue.style.setProperty(Name, Value);
                else ElementValue.style.removeProperty(Name);
            }
            Instances.delete(Root);
        };
        Dispose.open = Open;
        Dispose.close = Close;
        Dispose.refresh = Render;
        Instances.set(Root, Dispose);
        View = MonthOf(FirstDate());
        Render();
        return Dispose;
    }
    Namespace.datepicker = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll(Selector).forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

