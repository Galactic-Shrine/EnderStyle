/*!
 * EnderStyle v1.0.0 InlineEdit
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
const Api = globalThis.EnderStyle.inlineedit;
export default Api;
export const init = Api.init;
