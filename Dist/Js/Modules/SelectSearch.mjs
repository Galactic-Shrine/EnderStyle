/*!
 * EnderStyle v1.0.0 SelectSearch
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
const Api = globalThis.EnderStyle.selectsearch;
export default Api;
export const init = Api.init;
