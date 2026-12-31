/*!
 * EnderStyle v1.0.0 Conditional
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
const Api = globalThis.EnderStyle.conditional;
export default Api;
export const init = Api.init;
