/*!
 * EnderStyle v1.0.0 ValidationSummary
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
const Api = globalThis.EnderStyle.validationsummary;
export default Api;
export const init = Api.init;
