/*!
 * EnderStyle v1.0.0 Range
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
    if (Ns.range) return;
    const Initialized = new WeakMap(),
        Documents = new WeakMap();
    // One association observer per document, not one full-tree observer per
    // range. Ignore ordinary output text mutations to avoid feedback loops.
    function WatchAssociations(Doc, Sync) {
        if (typeof MutationObserver !== "function" || !Doc.documentElement) return () => {};
        let State = Documents.get(Doc);
        if (!State) {
            const Listeners = new Set();
            const Relevant = (Node) =>
                Node instanceof Element &&
                (Node.matches("output,input[type=range]") ||
                    !!Node.querySelector("output,input[type=range]"));
            const Observer = new MutationObserver((Records) => {
                if (
                    Records.some((R) =>
                        R.type === "attributes"
                            ? R.target instanceof HTMLOutputElement
                            : [...R.addedNodes, ...R.removedNodes].some(Relevant),
                    )
                )
                    for (const Listener of Listeners) Listener();
            });
            Observer.observe(Doc.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["id", "for"],
            });
            State = {
                listeners: Listeners,
                observer: Observer,
            };
            Documents.set(Doc, State);
        }
        State.listeners.add(Sync);
        return () => {
            State.listeners.delete(Sync);
            if (!State.listeners.size) {
                State.observer.disconnect();
                Documents.delete(Doc);
            }
        };
    }
    /**
     * [EN] Synchronizes a native range control and its output.
     * [FR] Synchronise une plage native et sa sortie.
     */
    function Init(Input) {
        if (!(Input instanceof HTMLInputElement) || Input.type !== "range")
            throw new TypeError("Expected range input.");
        if (Initialized.has(Input)) return Initialized.get(Input);
        const Doc = Input.ownerDocument;
        let Active = true,
            Bound = null;
        function Sync(Force = true) {
            if (!Active) return;
            if (!Input.isConnected || Input.ownerDocument !== Doc || Input.type !== "range" || !Input.id) {
                Bound = null;
                return;
            }
            const Output = Doc.getElementById(Input.getAttribute("data-es-range-output") ?? "");
            // Resolve native HTML ownership every time: neither a detached output nor
            // one re-associated to another input may be overwritten by this instance.
            if (!(Output instanceof HTMLOutputElement) || !Output.htmlFor.contains(Input.id)) {
                Bound = null;
                return;
            }
            const Changed = Output !== Bound;
            Bound = Output;
            if (Force === false && !Changed) return;
            const Value = Input.value + (Input.getAttribute("data-es-range-suffix") ?? "");
            if (Output.value !== Value) Output.value = Value;
        }
        const Reset = (E) => {
            if (E.target === Input.form)
                queueMicrotask(() => {
                    if (!E.defaultPrevented && E.target === Input.form) Sync();
                });
        };
        const Attributes = typeof MutationObserver === "function" ? new MutationObserver(Sync) : null;
        Attributes?.observe(Input, {
            attributes: true,
            attributeFilter: [
                "min",
                "max",
                "step",
                "value",
                "type",
                "id",
                "data-es-range-output",
                "data-es-range-suffix",
            ],
        });
        const Unwatch = WatchAssociations(Doc, () => Sync(false));
        Input.addEventListener("input", Sync);
        Input.addEventListener("change", Sync);
        Doc.addEventListener("reset", Reset, true);
        Sync();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Attributes?.disconnect();
            Unwatch();
            Input.removeEventListener("input", Sync);
            Input.removeEventListener("change", Sync);
            Doc.removeEventListener("reset", Reset, true);
            Initialized.delete(Input);
        };
        Dispose.refresh = Sync;
        Initialized.set(Input, Dispose);
        return Dispose;
    }
    Ns.range = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("input[type=range][data-es-range-output]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.range;
export default Api;
export const init = Api.init;
