/*!
 * EnderStyle v1.0.0 SearchField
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
    if (Ns.searchfield) return;
    const Roots = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Blocked = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    const Restore = (El, Key, Value) =>
        Value === null ? El.removeAttribute(Key) : El.setAttribute(Key, Value);
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (!Entry.root.isConnected && Entry.wasConnected) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.root.isConnected) Entry.wasConnected = true;
                    if (
                        Records.some(
                            (R) =>
                                Entry.controls.some((C) => R.target.contains(C)) ||
                                (R.type === "childList" &&
                                    [...R.addedNodes, ...R.removedNodes].some((N) =>
                                        Entry.controls.some((C) => N.contains(C)),
                                    )),
                        )
                    )
                        Entry.refresh();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "disabled",
                    "readonly",
                    "value",
                    "hidden",
                    "inert",
                    "aria-disabled",
                    "form",
                    "id",
                ],
            });
        }
    }
    function Unregister(State) {
        Registered.delete(State);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Connects search fields and clear controls.
     * [FR] Relie les champs de recherche et les contrôles d’effacement.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected search field.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-search-field]") === Root);
        const Input = Own("input[type=search][data-es-search-input]"),
            Clear = Own("button[type=button][data-es-search-clear]");
        if (!Input || !Clear) return () => {};
        const OldReady = Root.getAttribute("data-es-search-ready"),
            OldHidden = Clear.getAttribute("hidden"),
            OldDisabled = Clear.getAttribute("aria-disabled"),
            OldControls = Clear.getAttribute("aria-controls");
        let Active = true,
            AuthoredDisabled = OldDisabled,
            LastAria = OldDisabled;
        function Refresh() {
            if (!Active) return;
            const Current = Clear.getAttribute("aria-disabled");
            // aria-disabled is also an output: do not mistake our last value for an authored restriction.
            if (Current !== LastAria) AuthoredDisabled = Current;
            const Unavailable =
                Blocked(Input) ||
                Input.readOnly ||
                Clear.matches(":disabled") ||
                Clear.hasAttribute("inert") ||
                !!Clear.parentElement?.closest('[hidden],[inert],[aria-disabled="true"]') ||
                AuthoredDisabled === "true";
            const Hidden = Input.value === "" || Unavailable;
            if (Clear.hidden !== Hidden) Clear.hidden = Hidden;
            LastAria = String(Hidden);
            if (Current !== LastAria) Clear.setAttribute("aria-disabled", LastAria);
            const Id = Input.id || OldControls;
            if (Clear.getAttribute("aria-controls") !== Id) Restore(Clear, "aria-controls", Id);
        }
        function ClearValue(EventValue) {
            if (
                !Active ||
                EventValue.defaultPrevented ||
                !Root.isConnected ||
                Blocked(Clear) ||
                Blocked(Input) ||
                Input.readOnly ||
                Input.value === ""
            )
                return;
            Input.value = "";
            Input.focus({
                preventScroll: true,
            });
            if (!Active) return;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active) return;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            if (!Active) return;
            Refresh();
            Root.dispatchEvent(
                new CustomEvent("enderstyle:search-clear", {
                    bubbles: true,
                    detail: {
                        input: Input,
                    },
                }),
            );
        }
        const Reset = (EventValue) => {
            if (EventValue.target === Input.form)
                setTimeout(() => {
                    if (Active && EventValue.target === Input.form && !EventValue.defaultPrevented) Refresh();
                }, 0);
        };
        Root.setAttribute("data-es-search-ready", "");
        Input.addEventListener("input", Refresh);
        Input.addEventListener("change", Refresh);
        Input.addEventListener("search", Refresh);
        Clear.addEventListener("click", ClearValue);
        document.addEventListener("reset", Reset, true);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            Input.removeEventListener("input", Refresh);
            Input.removeEventListener("change", Refresh);
            Input.removeEventListener("search", Refresh);
            Clear.removeEventListener("click", ClearValue);
            document.removeEventListener("reset", Reset, true);
            Restore(Root, "data-es-search-ready", OldReady);
            Restore(Clear, "aria-disabled", OldDisabled);
            Restore(Clear, "aria-controls", OldControls);
            Restore(Clear, "hidden", OldHidden);
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            controls: [Input, Clear],
            wasConnected: Root.isConnected,
            refresh: Refresh,
            dispose: Dispose,
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.searchfield = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-search-field]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.searchfield;
export default Api;
export const init = Api.init;
