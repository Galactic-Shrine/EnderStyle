/*!
 * EnderStyle v1.0.0 Accordion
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
const Api = globalThis.EnderStyle.accordion;
export default Api;
export const init = Api.init;
