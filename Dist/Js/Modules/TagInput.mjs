/*!
 * EnderStyle v1.0.0 TagInput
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
const Api = globalThis.EnderStyle.taginput;
export default Api;
export const init = Api.init;
