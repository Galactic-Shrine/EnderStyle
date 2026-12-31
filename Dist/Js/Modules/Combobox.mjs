/*!
 * EnderStyle v1.0.0 Combobox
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
const Api = globalThis.EnderStyle.combobox;
export default Api;
export const init = Api.init;
