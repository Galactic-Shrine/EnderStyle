/*!
 * EnderStyle v1.0.0 ImageCompare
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
    if (Ns.imagecompare) return;
    const Roots = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Blocked = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    function Register(Record) {
        Registered.add(Record);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (
                        (!Entry.root.isConnected && Entry.wasConnected) ||
                        Entry.range.closest("[data-es-compare]") !== Entry.root
                    ) {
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
                    "hidden",
                    "inert",
                    "aria-disabled",
                    "min",
                    "max",
                    "step",
                    "value",
                    "form",
                    "id",
                ],
            });
        }
    }
    function Unregister(Record) {
        Registered.delete(Record);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Connects image-comparison position and controls.
     * [FR] Relie la position et les contrôles de comparaison d’images.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected image comparison.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-compare]") === Root);
        const Stage = Own("[data-es-compare-stage]")[0],
            Layers = Own("[data-es-compare-layer]"),
            Range = Own("input[type=range][data-es-compare-range]")[0],
            Controls = Own("[data-es-compare-controls]")[0],
            Output = Own("[data-es-compare-output]")[0];
        const Reset = Own("button[type=button][data-es-compare-reset]")[0];
        if (!Stage || Layers.length !== 2 || !Layers.every((E) => Stage.contains(E)) || !Range || !Controls)
            return () => {};
        const OriginalReady = Root.getAttribute("data-es-compare-ready"),
            OldPosition = Stage.style.getPropertyValue("--es-compare-position"),
            OldPriority = Stage.style.getPropertyPriority("--es-compare-position"),
            OldHidden = Controls.getAttribute("hidden"),
            OldOutput = Output?.textContent;
        const Start = Range.valueAsNumber;
        let Active = true,
            ForcedReset = false;
        const Belongs = () => Active && Range.closest("[data-es-compare]") === Root;
        function UpdateReset() {
            if (!Belongs() || !Reset || Reset.closest("[data-es-compare]") !== Root) return;
            if (Blocked(Range) && !Reset.matches(":disabled")) {
                Reset.disabled = true;
                ForcedReset = true;
            } else if (!Blocked(Range) && ForcedReset) {
                Reset.disabled = false;
                ForcedReset = false;
            }
        }
        function Refresh() {
            if (!Belongs()) return;
            UpdateReset();
            const Min = Range.min === "" ? 0 : Number(Range.min),
                Max = Range.max === "" ? 100 : Number(Range.max),
                Value = Range.valueAsNumber;
            if (!Number.isFinite(Min) || !Number.isFinite(Max) || !Number.isFinite(Value) || Max <= Min)
                return;
            const Percent = Math.max(0, Math.min(100, ((Value - Min) / (Max - Min)) * 100));
            Stage.style.setProperty("--es-compare-position", Percent + "%");
            if (Output) Output.textContent = String(Math.round(Percent));
        }
        function Restore(EventValue) {
            if (
                EventValue.defaultPrevented ||
                !Belongs() ||
                !Root.isConnected ||
                Blocked(Range) ||
                !Reset ||
                Blocked(Reset) ||
                Reset.closest("[data-es-compare]") !== Root
            )
                return;
            Range.valueAsNumber = Start;
            Range.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (Belongs())
                Range.dispatchEvent(
                    new Event("change", {
                        bubbles: true,
                    }),
                );
        }
        const FormReset = (EventValue) => {
            if (EventValue.target === Range.form)
                setTimeout(() => {
                    if (Active && EventValue.target === Range.form && !EventValue.defaultPrevented) Refresh();
                }, 0);
        };
        Root.setAttribute("data-es-compare-ready", "");
        Controls.hidden = false;
        Range.addEventListener("input", Refresh);
        Range.addEventListener("change", Refresh);
        Reset?.addEventListener("click", Restore);
        document.addEventListener("reset", FormReset, true);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            Range.removeEventListener("input", Refresh);
            Range.removeEventListener("change", Refresh);
            Reset?.removeEventListener("click", Restore);
            document.removeEventListener("reset", FormReset, true);
            OriginalReady === null
                ? Root.removeAttribute("data-es-compare-ready")
                : Root.setAttribute("data-es-compare-ready", OriginalReady);
            OldPosition
                ? Stage.style.setProperty("--es-compare-position", OldPosition, OldPriority)
                : Stage.style.removeProperty("--es-compare-position");
            OldHidden === null
                ? Controls.removeAttribute("hidden")
                : Controls.setAttribute("hidden", OldHidden);
            if (ForcedReset) Reset.disabled = false;
            if (Output) Output.textContent = OldOutput;
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            range: Range,
            controls: [Range, Reset].filter(Boolean),
            wasConnected: Root.isConnected,
            refresh: Refresh,
            dispose: Dispose,
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.imagecompare = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-compare]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.imagecompare;
export default Api;
export const init = Api.init;
