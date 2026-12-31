/*!
 * EnderStyle v1.0.0 Chip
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
    if (Ns.chip) return;
    const Initialized = new WeakMap();
    const GroupSelector = "[data-es-chip-group]";
    const ChipSelector = "[data-es-chip]";
    const ButtonSelector = "button[data-es-chip-remove]";
    const Belongs = (ElementValue, Group) => ElementValue.closest(GroupSelector) === Group;
    const Focusable = (ElementValue) =>
        ElementValue instanceof HTMLElement &&
        ElementValue.isConnected &&
        !ElementValue.closest("[hidden],[inert]") &&
        !ElementValue.matches(":disabled") &&
        ElementValue.getClientRects().length > 0;
    /**
     * [EN] Connects removable and selectable chips.
     * [FR] Relie les puces supprimables et sélectionnables.
     */
    function Init(Group) {
        if (!(Group instanceof HTMLElement) || !Group.matches(GroupSelector))
            throw new TypeError("Expected chip group.");
        if (Initialized.has(Group)) return Initialized.get(Group);
        const PreviousTabIndex = Group.getAttribute("tabindex");
        if (PreviousTabIndex === null) Group.setAttribute("tabindex", "-1");
        const OriginalButtons = new Map();
        let Active = true;
        const ChipButtons = () =>
            Array.from(Group.querySelectorAll(ButtonSelector)).filter(
                (Button) => Belongs(Button, Group) && Button.closest(ChipSelector),
            );
        // Hidden controls preserve a useful, static fallback without JavaScript.
        const Reveal = () => {
            if (!Active) return;
            for (const [Button] of OriginalButtons)
                if (!Group.contains(Button)) OriginalButtons.delete(Button);
            for (const Button of ChipButtons()) {
                if (!OriginalButtons.has(Button)) OriginalButtons.set(Button, Button.hidden);
                Button.hidden = false;
            }
        };
        const Observer = new MutationObserver(Reveal);
        Observer.observe(Group, {
            childList: true,
            subtree: true,
        });
        Reveal();
        const FocusCandidates = (Chip) => {
            return Array.from(
                Chip.querySelectorAll(ButtonSelector + ", input, button, a[href], [tabindex]"),
            ).filter((E) => E.closest(ChipSelector) === Chip && Focusable(E) && E.tabIndex >= 0);
        };
        function Click(Event) {
            const Button = Event.target instanceof Element ? Event.target.closest(ButtonSelector) : null;
            if (
                !Active ||
                !Button ||
                !Group.contains(Button) ||
                !Belongs(Button, Group) ||
                Button.matches(":disabled")
            )
                return;
            const Chip = Button.closest(ChipSelector);
            if (!Chip || !Group.contains(Chip) || !Belongs(Chip, Group)) return;
            Event.preventDefault();
            const Detail = {
                chip: Chip,
                group: Group,
                value: Chip.dataset.esChipValue ?? null,
            };
            if (
                !Chip.dispatchEvent(
                    new CustomEvent("enderstyle:chip-before-remove", {
                        bubbles: true,
                        cancelable: true,
                        detail: Detail,
                    }),
                )
            )
                return;
            if (
                !Active ||
                !Chip.isConnected ||
                !Group.contains(Chip) ||
                !Belongs(Chip, Group) ||
                !Chip.contains(Button) ||
                !Belongs(Button, Group) ||
                Button.matches(":disabled")
            )
                return;
            const Focused = Chip.contains(document.activeElement);
            const Chips = Array.from(Group.querySelectorAll(ChipSelector)).filter((Item) =>
                Belongs(Item, Group),
            );
            const Index = Chips.indexOf(Chip);
            const Following = Chips.slice(Index + 1);
            const Preceding = Chips.slice(0, Index).reverse();
            const Candidates = [...Following, ...Preceding].flatMap(FocusCandidates);
            Chip.remove();
            if (!Active) return;
            // Do not steal focus deliberately transferred by a removal or focus callback.
            const LostFocus = () =>
                !document.activeElement ||
                document.activeElement === document.body ||
                document.activeElement === document.documentElement;
            if (Focused && LostFocus()) {
                for (const Candidate of Candidates) {
                    if (!Focusable(Candidate) || !Belongs(Candidate, Group)) continue;
                    Candidate.focus({
                        preventScroll: true,
                    });
                    if (!Active) return;
                    if (!LostFocus()) break;
                }
                if (LostFocus())
                    Group.focus({
                        preventScroll: true,
                    });
            }
            if (!Active) return;
            Group.dispatchEvent(
                new CustomEvent("enderstyle:chip-removed", {
                    bubbles: true,
                    detail: Detail,
                }),
            );
        }
        Group.addEventListener("click", Click);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Group.removeEventListener("click", Click);
            for (const [Button, Hidden] of OriginalButtons)
                if (Button.isConnected && Belongs(Button, Group)) Button.hidden = Hidden;
            PreviousTabIndex === null
                ? Group.removeAttribute("tabindex")
                : Group.setAttribute("tabindex", PreviousTabIndex);
            Initialized.delete(Group);
        };
        Initialized.set(Group, Dispose);
        return Dispose;
    }
    Ns.chip = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll(GroupSelector).forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.chip;
export default Api;
export const init = Api.init;
