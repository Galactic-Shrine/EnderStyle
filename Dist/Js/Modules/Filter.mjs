/*!
 * EnderStyle v1.0.0 Filter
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
    if (Ns.filter) return;
    const Roots = new WeakMap();
    const Fold = (Value) => String(Value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
    /**
     * [EN] Applies local filters to related items.
     * [FR] Applique des filtres locaux aux éléments associés.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected filter root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].filter((E) => E.closest("[data-es-filter]") === Root);
        const Input = Own("input[data-es-filter-query]")[0];
        if (!Input) return () => {};
        const Controls = Own("[data-es-filter-controls]"),
            Empty = Own("[data-es-filter-empty]"),
            Counts = Own("[data-es-filter-count]"),
            Resets = Own("button[type=button][data-es-filter-reset]");
        const States = new Map([...Controls, ...Empty, ...Resets].map((E) => [E, E.hidden]));
        const CountText = Counts.map((E) => E.textContent),
            Form = Input.form;
        const Items = new Map();
        let Active = true;
        const Belongs = (Element) => Root.contains(Element) && Element.closest("[data-es-filter]") === Root;
        const Unavailable = () => Input.matches(":disabled") || Input.readOnly || !Belongs(Input);
        function Refresh() {
            if (!Active) return;
            const Current = Own("[data-es-filter-item]");
            for (const [Item, Old] of Items)
                if (!Current.includes(Item)) {
                    Item.toggleAttribute("data-es-filter-excluded", Old);
                    Items.delete(Item);
                }
            const Tokens = Fold(Input.value).split(/\s+/).filter(Boolean);
            let Count = 0;
            for (const Item of Current) {
                if (!Items.has(Item)) Items.set(Item, Item.hasAttribute("data-es-filter-excluded"));
                const Value = Fold(Item.dataset.esFilterText ?? Item.textContent);
                const Match =
                    !Item.hidden && !Items.get(Item) && Tokens.every((Token) => Value.includes(Token));
                Item.toggleAttribute("data-es-filter-excluded", !Match);
                if (Match) Count++;
            }
            Counts.forEach((E) => {
                if (E.textContent !== String(Count)) E.textContent = String(Count);
            });
            Empty.forEach((E) => (E.hidden = Count !== 0));
            Resets.forEach((E) => {
                if (Belongs(E)) E.hidden = !Input.value || Unavailable() || E.matches(":disabled");
            });
        }
        function Clear(EventValue) {
            const Button = EventValue.currentTarget;
            if (!Active || !Belongs(Button) || Button.matches(":disabled") || Unavailable() || !Input.value)
                return;
            const PreviousFocus = document.activeElement;
            Input.value = "";
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || Unavailable()) return;
            // Preserve focus explicitly transferred by application callbacks.
            const Current = document.activeElement;
            if (
                Current === PreviousFocus ||
                !Current ||
                Current === document.body ||
                Current === document.documentElement
            )
                Input.focus();
        }
        const Reset = () => setTimeout(Refresh, 0);
        Controls.forEach((E) => (E.hidden = false));
        Input.addEventListener("input", Refresh);
        Form?.addEventListener("reset", Reset);
        Resets.forEach((E) => E.addEventListener("click", Clear));
        const Observer = new MutationObserver(Refresh);
        Observer.observe(Input, {
            attributes: true,
            attributeFilter: ["disabled", "readonly", "value"],
        });
        const Fieldsets = new Set();
        for (const Control of [Input, ...Resets]) {
            if (Control !== Input)
                Observer.observe(Control, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
            for (let Ancestor = Control.parentElement; Ancestor; Ancestor = Ancestor.parentElement) {
                if (Ancestor instanceof HTMLFieldSetElement) Fieldsets.add(Ancestor);
            }
        }
        for (const Fieldset of Fieldsets)
            Observer.observe(Fieldset, {
                attributes: true,
                attributeFilter: ["disabled"],
            });
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Input.removeEventListener("input", Refresh);
            Form?.removeEventListener("reset", Reset);
            Resets.forEach((E) => E.removeEventListener("click", Clear));
            for (const [E, Old] of Items) E.toggleAttribute("data-es-filter-excluded", Old);
            for (const [E, Hidden] of States) E.hidden = Hidden;
            Counts.forEach((E, I) => (E.textContent = CountText[I]));
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.filter = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-filter]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.filter;
export default Api;
export const init = Api.init;
