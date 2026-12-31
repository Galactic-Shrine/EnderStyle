/*!
 * EnderStyle v1.0.0 BulkSelect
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
const Api = globalThis.EnderStyle.bulkselect;
export default Api;
export const init = Api.init;
