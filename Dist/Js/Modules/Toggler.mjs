/*!
 * EnderStyle v1.0.0 Toggler
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    const Namespace = (globalThis.EnderStyle ??= {});
    if (Namespace.toggler) return;
    const Selector = "[data-es-toggler]";
    const States = new WeakMap();
    const Disposed = new WeakSet();
    const BooleanAttributes = new Set([
        "hidden",
        "inert",
        "disabled",
        "readonly",
        "required",
        "open",
        "multiple",
    ]);
    const PlainAttributes = new Set(["title", "lang", "dir", "tabindex", "role", "name"]);
    function Available(Trigger) {
        return (
            Trigger instanceof HTMLElement &&
            Trigger.isConnected &&
            !Trigger.matches(':disabled,[aria-disabled="true"]') &&
            !Trigger.closest('[hidden],[inert],[aria-hidden="true"]')
        );
    }
    function Specification(Trigger) {
        const Collapse = Trigger.hasAttribute("data-es-toggler-collapse");
        const Attribute = Collapse
            ? "hidden"
            : (Trigger.getAttribute("data-es-toggler-attribute") || "class").toLowerCase();
        if (
            Attribute !== "class" &&
            !BooleanAttributes.has(Attribute) &&
            !PlainAttributes.has(Attribute) &&
            !/^aria-[a-z][a-z0-9-]*$/.test(Attribute) &&
            !/^data-(?!es-toggler(?:-|$))[a-z][a-z0-9-]*$/.test(Attribute)
        )
            return null;
        const Query = Trigger.getAttribute("data-es-toggler-target");
        let Targets;
        try {
            if (Query) Targets = [...Trigger.ownerDocument.querySelectorAll(Query)];
            else if (
                Collapse &&
                Trigger instanceof HTMLAnchorElement &&
                Trigger.getAttribute("href")?.startsWith("#")
            ) {
                const Target = Trigger.ownerDocument.getElementById(
                    decodeURIComponent(Trigger.getAttribute("href").slice(1)),
                );
                Targets = Target ? [Target] : [];
            } else Targets = [Trigger];
        } catch {
            return null;
        }
        if (!Targets.length || Targets.some((Target) => !(Target instanceof HTMLElement))) return null;
        const Value =
            Trigger.getAttribute("data-es-toggler-value") ?? (Attribute.startsWith("aria-") ? "true" : "");
        const Off = Trigger.getAttribute("data-es-toggler-off");
        const Tokens = Attribute === "class" ? Value.trim().split(/\s+/).filter(Boolean) : [];
        if (Attribute === "class" && !Tokens.length) return null;
        if (Attribute !== "class" && !BooleanAttributes.has(Attribute) && Value === Off) return null;
        return {
            attribute: Attribute,
            targets: Targets,
            value: Value,
            off: Off,
            tokens: Tokens,
            collapse: Collapse,
            action: Trigger.getAttribute("data-es-toggler-action"),
        };
    }
    function Active(Spec) {
        return Spec.targets.every((Target) =>
            Spec.attribute === "class"
                ? Spec.tokens.every((Token) => Target.classList.contains(Token))
                : BooleanAttributes.has(Spec.attribute)
                  ? Target.hasAttribute(Spec.attribute)
                  : Target.getAttribute(Spec.attribute) === Spec.value,
        );
    }
    function ReflectValue(Trigger, State) {
        if (Trigger.hasAttribute("data-es-toggler-collapse")) {
            const Spec = Specification(Trigger);
            if (Spec) {
                Trigger.setAttribute("aria-expanded", String(Spec.targets.some((Target) => !Target.hidden)));
                if (States.get(Trigger)?.ownControls || !Trigger.hasAttribute("aria-controls")) {
                    if (Spec.targets.every((Target) => Target.id))
                        Trigger.setAttribute(
                            "aria-controls",
                            Spec.targets.map((Target) => Target.id).join(" "),
                        );
                    else Trigger.removeAttribute("aria-controls");
                }
            }
        } else if (
            !Trigger.hasAttribute("data-es-toggler-action") &&
            Trigger.matches('button,[role="button"]')
        ) {
            Trigger.setAttribute("aria-pressed", String(State));
        }
    }
    /**
     * [EN] Refreshes the configured control against the current document.
     * [FR] Actualise le contrôle configuré selon le document courant.
     */
    function Refresh(Trigger) {
        const Spec = Specification(Trigger);
        if (!Spec) return false;
        ReflectValue(Trigger, Active(Spec));
        return true;
    }
    /**
     * [EN] Requests a state transition for the configured control.
     * [FR] Demande une transition d’état pour le contrôle configuré.
     */
    function Toggle(Trigger) {
        if (!Available(Trigger) || Disposed.has(Trigger)) return false;
        const Spec = Specification(Trigger);
        if (!Spec) return false;
        const Enabled = Spec.action === "on" ? true : Spec.action === "off" ? false : !Active(Spec);
        if (Spec.action === "on" && Active(Spec)) return false;
        if (
            Spec.action === "off" &&
            Spec.targets.every((Target) =>
                Spec.attribute === "class"
                    ? Spec.tokens.every((Token) => !Target.classList.contains(Token))
                    : BooleanAttributes.has(Spec.attribute)
                      ? !Target.hasAttribute(Spec.attribute)
                      : Target.getAttribute(Spec.attribute) === Spec.off,
            )
        )
            return false;
        const Detail = Object.freeze({
            attribute: Spec.attribute,
            enabled: Enabled,
            targets: Object.freeze([...Spec.targets]),
        });
        if (
            !Trigger.dispatchEvent(
                new CustomEvent("enderstyle:toggler:beforechange", {
                    bubbles: true,
                    cancelable: true,
                    detail: Detail,
                }),
            )
        )
            return false;
        // An event listener may remove or reconfigure the trigger. Avoid stale mutations.
        if (!Available(Trigger) || Disposed.has(Trigger)) return false;
        const Current = Specification(Trigger);
        if (
            !Current ||
            Current.attribute !== Spec.attribute ||
            Current.value !== Spec.value ||
            Current.off !== Spec.off ||
            Current.action !== Spec.action ||
            Current.targets.length !== Spec.targets.length ||
            Current.targets.some((Target, I) => Target !== Spec.targets[I]) ||
            (!Spec.action && Active(Current) === Enabled)
        )
            return false;
        if (
            Spec.collapse &&
            Enabled &&
            Spec.targets.some((Target) => Target.contains(Trigger.ownerDocument.activeElement))
        ) {
            Trigger.focus({
                preventScroll: true,
            });
            if (!Available(Trigger) || Disposed.has(Trigger)) return false;
            const Again = Specification(Trigger);
            if (
                !Again ||
                Again.targets.length !== Spec.targets.length ||
                Again.targets.some((Target, I) => Target !== Spec.targets[I])
            )
                return false;
        }
        for (const Target of Spec.targets) {
            if (Spec.attribute === "class") {
                for (const Token of Spec.tokens) Target.classList.toggle(Token, Enabled);
            } else if (BooleanAttributes.has(Spec.attribute)) {
                Target.toggleAttribute(Spec.attribute, Enabled);
            } else if (Enabled) {
                Target.setAttribute(Spec.attribute, Spec.value);
            } else if (Spec.off === null) {
                Target.removeAttribute(Spec.attribute);
            } else {
                Target.setAttribute(Spec.attribute, Spec.off);
            }
        }
        Refresh(Trigger);
        if (Spec.collapse) {
            for (const Other of Trigger.ownerDocument.querySelectorAll("[data-es-toggler-collapse]"))
                if (Other !== Trigger && States.has(Other) && !Disposed.has(Other)) Refresh(Other);
        }
        Trigger.dispatchEvent(
            new CustomEvent("enderstyle:toggler:change", {
                bubbles: true,
                detail: Detail,
            }),
        );
        return true;
    }
    /**
     * [EN] Applies declared state changes to configured targets.
     * [FR] Applique les changements d’état déclarés aux cibles configurées.
     */
    function Init(Trigger) {
        if (!(Trigger instanceof HTMLElement)) throw new TypeError("Expected toggler trigger.");
        if (States.has(Trigger)) return States.get(Trigger);
        Disposed.delete(Trigger);
        const SavedPressed = Trigger.getAttribute("aria-pressed");
        const SavedExpanded = Trigger.getAttribute("aria-expanded"),
            SavedControls = Trigger.getAttribute("aria-controls");
        let Alive = true;
        const Dispose = () => {
            if (!Alive) return;
            Alive = false;
            States.delete(Trigger);
            Disposed.add(Trigger);
            if (SavedPressed === null) Trigger.removeAttribute("aria-pressed");
            else Trigger.setAttribute("aria-pressed", SavedPressed);
            for (const [Name, Value] of [
                ["aria-expanded", SavedExpanded],
                ["aria-controls", SavedControls],
            ]) {
                if (Value === null) Trigger.removeAttribute(Name);
                else Trigger.setAttribute(Name, Value);
            }
        };
        Dispose.ownControls = SavedControls === null;
        Dispose.toggle = () => Alive && Toggle(Trigger);
        Dispose.refresh = () => Alive && Refresh(Trigger);
        States.set(Trigger, Dispose);
        Refresh(Trigger);
        return Dispose;
    }
    function HandleClick(Event) {
        const Trigger = Event.target instanceof Element ? Event.target.closest(Selector) : null;
        if (!Trigger || Disposed.has(Trigger) || !Available(Trigger)) return;
        if (
            Trigger.hasAttribute("data-es-toggler-collapse") &&
            Trigger instanceof HTMLAnchorElement &&
            Specification(Trigger)
        )
            Event.preventDefault();
        Init(Trigger).toggle();
    }
    function HandleKey(Event) {
        const Trigger = Event.target instanceof HTMLElement ? Event.target.closest(Selector) : null;
        if (
            !Trigger ||
            Trigger.matches("button,input,summary") ||
            (Trigger.matches("a[href]") && Event.key !== " ") ||
            Trigger.getAttribute("role") !== "button" ||
            Trigger.tabIndex < 0 ||
            !["Enter", " "].includes(Event.key) ||
            Event.repeat ||
            Event.isComposing ||
            Disposed.has(Trigger) ||
            !Available(Trigger)
        )
            return;
        Event.preventDefault();
        Init(Trigger).toggle();
    }
    Namespace.toggler = Object.freeze({
        init: Init,
        toggle: Toggle,
        refresh: Refresh,
    });
    const Boot = () => {
        document.querySelectorAll(Selector).forEach(Init);
        // Initialize newly inserted triggers before their first interaction.
        const Observer = new MutationObserver((Records) => {
            for (const Record of Records) {
                for (const Node of Record.addedNodes) {
                    if (!(Node instanceof Element)) continue;
                    if (Node.matches(Selector) && !Disposed.has(Node)) Init(Node).refresh();
                    for (const Trigger of Node.querySelectorAll(Selector)) {
                        if (!Disposed.has(Trigger)) Init(Trigger).refresh();
                    }
                }
            }
        });
        Observer.observe(document.documentElement, {
            subtree: true,
            childList: true,
        });
        document.addEventListener("click", HandleClick);
        document.addEventListener("keydown", HandleKey);
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    } else {
        Boot();
    }
})();

;
const Api = globalThis.EnderStyle.toggler;
export default Api;
export const init = Api.init;
export const toggle = Api.toggle;
export const refresh = Api.refresh;
