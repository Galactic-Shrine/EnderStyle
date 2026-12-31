/*!
 * EnderStyle v1.0.0 DateRange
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
    if (Ns.daterange) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Synchronizes bounds of a native date range.
     * [FR] Synchronise les bornes d’une plage de dates native.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected date range.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].find(
                (E) => E.closest("[data-es-date-range]") === Root || !E.closest("[data-es-date-range]"),
            );
        const Start = Own("input[type=date][data-es-date-start]"),
            End = Own("input[type=date][data-es-date-end]");
        if (!Start || !End) return () => {};
        const StartMax = Start.getAttribute("max"),
            EndMin = End.getAttribute("min"),
            Forms = new Set([Start.form, End.form].filter(Boolean));
        let Active = true;
        const Restore = (Input, Attr, Value) =>
            Value === null ? Input.removeAttribute(Attr) : Input.setAttribute(Attr, Value);
        const Probe = Root.ownerDocument.createElement("input");
        Probe.type = "date";
        const DateKey = (Value) => {
            // Let the browser reject invalid authored dates, then compare their
            // numeric calendar parts without assuming a four-digit year.
            Probe.value = Value ?? "";
            if (!Probe.value) return null;
            const [Year, Month, Day] = Probe.value.split("-").map((Part) => BigInt(Part));
            return Year * 10000n + Month * 100n + Day;
        };
        const Bound = (Authored, Value, Lower) => {
            const Actual = DateKey(Value);
            if (Actual === null) return Authored;
            const Baseline = DateKey(Authored);
            if (Baseline === null) return Value;
            return (Lower ? Actual > Baseline : Actual < Baseline) ? Value : Authored;
        };
        const Update = () => {
            if (!Active) return;
            Restore(End, "min", Bound(EndMin, Start.value, true));
            Restore(Start, "max", Bound(StartMax, End.value, false));
        };
        const Reset = () => queueMicrotask(Update);
        for (const Input of [Start, End]) {
            Input.addEventListener("input", Update);
            Input.addEventListener("change", Update);
        }
        Forms.forEach((Form) => Form.addEventListener("reset", Reset));
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            for (const Input of [Start, End]) {
                Input.removeEventListener("input", Update);
                Input.removeEventListener("change", Update);
            }
            Forms.forEach((Form) => Form.removeEventListener("reset", Reset));
            Restore(Start, "max", StartMax);
            Restore(End, "min", EndMin);
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.daterange = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-date-range]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.daterange;
export default Api;
export const init = Api.init;
