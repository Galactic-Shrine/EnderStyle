/*!
 * EnderStyle v1.0.0 Duration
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
const Api = globalThis.EnderStyle.duration;
export default Api;
export const init = Api.init;
