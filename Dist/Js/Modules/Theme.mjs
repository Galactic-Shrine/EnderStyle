/*!
 * EnderStyle v1.0.0 Theme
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
    if (Ns.theme) return;
    const Themes = new Set(["light", "dark", "auto", "ender"]);
    const IsTheme = (Value) =>
        Themes.has(Value) ||
        (typeof Value === "string" && Value.length <= 80 && /^custom-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(Value));
    const Initialized = new WeakMap(),
        PressedStates = new WeakMap();
    /**
     * [EN] Applies the requested theme to the target.
     * [FR] Applique le thème demandé à la cible.
     */
    function SetTheme(Root, Value) {
        if (!(Root instanceof Element) || !IsTheme(Value)) return false;
        Root.setAttribute("data-es-theme", Value);
        return true;
    }
    /**
     * [EN] Applies a theme and connects theme controls.
     * [FR] Applique un thème et relie les contrôles de thème.
     */
    function InitThemeControls(Container, Root = document.documentElement) {
        if (!(Container instanceof Element) || !(Root instanceof Element))
            throw new TypeError("Expected theme Elements.");
        if (Initialized.has(Container)) return Initialized.get(Container);
        let Initial = Root.getAttribute("data-es-theme");
        if (!IsTheme(Initial)) SetTheme(Root, (Initial = "auto"));
        const Original = new Set(),
            Owner = {};
        let Active = true;
        const Belongs = (Button) => {
            const Nearest = Button.closest("[data-es-theme-switcher]");
            return (
                Container.contains(Button) &&
                (Nearest === Container || !Nearest || !Container.contains(Nearest))
            );
        };
        const Release = (Button) => {
            const Record = PressedStates.get(Button);
            if (Record?.owner === Owner) {
                Record.value === null
                    ? Button.removeAttribute("aria-pressed")
                    : Button.setAttribute("aria-pressed", Record.value);
                PressedStates.delete(Button);
            }
            Original.delete(Button);
        };
        const Sync = () => {
            if (!Active) return;
            const Current = Root.getAttribute("data-es-theme");
            const Buttons = new Set(
                [...Container.querySelectorAll("button[data-es-theme-control]")].filter(Belongs),
            );
            for (const Button of Original) if (!Buttons.has(Button)) Release(Button);
            for (const Button of Buttons) {
                let Record = PressedStates.get(Button);
                if (Record?.owner !== Owner) {
                    Record = {
                        owner: Owner,
                        value: Record ? Record.value : Button.getAttribute("aria-pressed"),
                    };
                    PressedStates.set(Button, Record);
                }
                Original.add(Button);
                Button.setAttribute("aria-pressed", String(Button.dataset.esThemeControl === Current));
            }
        };
        const Handler = (Event) => {
            if (!Active || !(Event.target instanceof Element)) return;
            const Button = Event.target.closest("button[data-es-theme-control]");
            if (!Button || !Belongs(Button) || Button.matches(":disabled,[aria-disabled=true]")) return;
            if (SetTheme(Root, Button.dataset.esThemeControl)) Sync();
        };
        Container.addEventListener("click", Handler);
        const Observer = new MutationObserver(Sync);
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-theme"],
        });
        Observer.observe(Container, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-es-theme-control", "data-es-theme-switcher"],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Container.removeEventListener("click", Handler);
            Observer.disconnect();
            for (const Button of Original) Release(Button);
            Initialized.delete(Container);
        };
        Initialized.set(Container, Dispose);
        Sync();
        return Dispose;
    }
    Ns.theme = Object.freeze({
        set: SetTheme,
        init: InitThemeControls,
    });
    const Boot = () => {
        document.querySelectorAll("[data-es-theme-switcher]").forEach((Container) => {
            const Target = Container.getAttribute("data-es-theme-target");
            const Root = Target ? document.getElementById(Target) : document.documentElement;
            if (Root) InitThemeControls(Container, Root);
        });
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.theme;
export default Api;
export const set = Api.set;
export const init = Api.init;
