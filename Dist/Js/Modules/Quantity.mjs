/*!
 * EnderStyle v1.0.0 Quantity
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
const Api = globalThis.EnderStyle.quantity;
export default Api;
export const init = Api.init;
