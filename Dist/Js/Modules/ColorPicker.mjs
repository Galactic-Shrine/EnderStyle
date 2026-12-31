/*!
 * EnderStyle v1.0.0 ColorPicker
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
    if (Ns.colorpicker) return;
    const Roots = new WeakMap(),
        Valid = (V) => /^#[0-9a-f]{6}$/i.test(V);
    const Registered = new Set();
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
                        Entry.picker.closest("[data-es-color]") !== Entry.root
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
                        Entry.paint();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["disabled", "hidden", "inert", "aria-disabled", "form", "id"],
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
     * [EN] Synchronizes color controls, opacity and outputs.
     * [FR] Synchronise les contrôles de couleur, l’opacité et les sorties.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected color picker.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) => [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-color]") === Root);
        const Picker = Own("input[type=color][data-es-color-input]")[0],
            Hex = Own("input[type=text][data-es-color-hex]")[0],
            Preview = Own("[data-es-color-preview]"),
            Output = Own("[data-es-color-output]"),
            Controls = Own("[data-es-color-controls]");
        if (!Picker || Picker.type !== "color" || Hex?.name) return () => {};
        // A native range is optional; the color input retains its standard RGB value.
        const Candidate = Own("input[type=range][data-es-color-alpha]")[0];
        const Alpha =
            Candidate &&
            Candidate.form === Picker.form &&
            (!Candidate.min || Number(Candidate.min) === 0) &&
            (!Candidate.max || Number(Candidate.max) === 100) &&
            (!Candidate.step || Number(Candidate.step) === 1)
                ? Candidate
                : null;
        const AlphaOutput = Alpha ? Own("[data-es-color-alpha-output]") : [];
        const Swatches = Own("button[type=button][data-es-color-value]").filter((E) =>
            Valid(E.dataset.esColorValue),
        );
        const Hidden = [...Controls, ...Swatches, ...(Hex ? [Hex] : [])].map((E) => [E, E.hidden]);
        const OldHex = Hex?.value,
            OldInvalid = Hex?.getAttribute("aria-invalid");
        const OldAlphaOutput = AlphaOutput.map((E) => E.textContent);
        const Forced = new Set();
        const OldSwatches = Swatches.map((E) => [E, E.getAttribute("aria-pressed")]);
        const OldPreview = Preview.map((E) => [
                E,
                E.style.getPropertyValue("--es-color-preview"),
                E.style.getPropertyPriority("--es-color-preview"),
            ]),
            OldOutput = Output.map((E) => E.textContent);
        let Active = true,
            Internal = false;
        const Belongs = () => Active && Picker.closest("[data-es-color]") === Root;
        function Availability(Control, Unavailable) {
            if (Unavailable && !Control.matches(":disabled")) {
                Control.disabled = true;
                Forced.add(Control);
            } else if (!Unavailable && Forced.delete(Control)) Control.disabled = false;
        }
        function Paint() {
            if (!Belongs()) return null;
            const Value = Picker.value.toLowerCase();
            let Display = Value.toUpperCase(),
                PaintColor = Value;
            if (Alpha?.closest("[data-es-color]") === Root) {
                const Percent = Math.max(0, Math.min(100, Math.round(Alpha.valueAsNumber)));
                const Channels = [1, 3, 5].map((I) => parseInt(Value.slice(I, I + 2), 16));
                Display = PaintColor = "rgba(" + Channels.join(", ") + ", " + Percent / 100 + ")";
                AlphaOutput.forEach((E) => (E.textContent = Percent + "%"));
                // Preserve independent author-disabled state; only undo our own change.
                Availability(Alpha, Blocked(Picker));
            }
            Preview.forEach((E) => E.style.setProperty("--es-color-preview", PaintColor));
            Output.forEach((E) => (E.textContent = Display));
            Swatches.forEach((E) => {
                E.setAttribute("aria-pressed", String(E.dataset.esColorValue.toLowerCase() === Value));
                Availability(E, Blocked(Picker));
            });
            if (Hex) Availability(Hex, Blocked(Picker));
            return Value;
        }
        function Sync() {
            const Value = Paint();
            if (Value !== null && Hex && !Internal) {
                Hex.value = Value.toUpperCase();
                Hex.removeAttribute("aria-invalid");
            }
        }
        function FromAlpha() {
            if (
                Belongs() &&
                Alpha?.closest("[data-es-color]") === Root &&
                !Blocked(Alpha) &&
                !Blocked(Picker)
            )
                Paint();
        }
        function Dispatch(Type) {
            if (!Belongs()) return false;
            Internal = true;
            try {
                Picker.dispatchEvent(
                    new Event(Type, {
                        bubbles: true,
                    }),
                );
            } finally {
                Internal = false;
            }
            return Belongs();
        }
        function FromHex(EventValue) {
            if (
                EventValue.defaultPrevented ||
                !Belongs() ||
                !Root.isConnected ||
                !Hex ||
                Hex.closest("[data-es-color]") !== Root ||
                Blocked(Picker) ||
                Blocked(Hex) ||
                Hex.readOnly
            )
                return;
            const Value = Hex.value,
                Ok = Valid(Value);
            Hex.toggleAttribute("aria-invalid", !Ok);
            if (!Ok) {
                Hex.setAttribute("aria-invalid", "true");
                return;
            }
            if (Picker.value !== Value.toLowerCase()) {
                Picker.value = Value;
                if (!Dispatch("input")) return;
            }
            if (Paint() === null) return;
            if (EventValue.type === "change") {
                Hex.value = Picker.value.toUpperCase();
                Dispatch("change");
            }
        }
        function Choose(EventValue) {
            const B = EventValue.currentTarget;
            if (
                EventValue.defaultPrevented ||
                !Belongs() ||
                !Root.isConnected ||
                B.closest("[data-es-color]") !== Root ||
                Blocked(Picker) ||
                Blocked(B)
            )
                return;
            if (Picker.value !== B.dataset.esColorValue.toLowerCase()) {
                Picker.value = B.dataset.esColorValue;
                Sync();
                if (Dispatch("input")) Dispatch("change");
            } else Sync();
        }
        const Reset = (EventValue) => {
            if (EventValue.target === Picker.form)
                setTimeout(() => {
                    if (Active && EventValue.target === Picker.form && !EventValue.defaultPrevented) Sync();
                }, 0);
        };
        Controls.forEach((E) => (E.hidden = false));
        Swatches.forEach((E) => (E.hidden = false));
        if (Hex) Hex.hidden = false;
        Picker.addEventListener("input", Sync);
        Picker.addEventListener("change", Sync);
        Hex?.addEventListener("input", FromHex);
        Hex?.addEventListener("change", FromHex);
        Alpha?.addEventListener("input", FromAlpha);
        Alpha?.addEventListener("change", FromAlpha);
        Swatches.forEach((E) => E.addEventListener("click", Choose));
        document.addEventListener("reset", Reset, true);
        // Observe live ancestors through the shared observer. Paint only: an invalid
        // draft in the auxiliary hex field must not be overwritten.
        Sync();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            Picker.removeEventListener("input", Sync);
            Picker.removeEventListener("change", Sync);
            Alpha?.removeEventListener("input", FromAlpha);
            Alpha?.removeEventListener("change", FromAlpha);
            Forced.forEach((E) => (E.disabled = false));
            Forced.clear();
            AlphaOutput.forEach((E, I) => (E.textContent = OldAlphaOutput[I]));
            Hex?.removeEventListener("input", FromHex);
            Hex?.removeEventListener("change", FromHex);
            document.removeEventListener("reset", Reset, true);
            Swatches.forEach((E) => E.removeEventListener("click", Choose));
            Hidden.forEach(([E, V]) => (E.hidden = V));
            if (Hex) {
                Hex.value = OldHex;
                OldInvalid === null
                    ? Hex.removeAttribute("aria-invalid")
                    : Hex.setAttribute("aria-invalid", OldInvalid);
            }
            OldSwatches.forEach(([E, V]) => {
                V === null ? E.removeAttribute("aria-pressed") : E.setAttribute("aria-pressed", V);
            });
            OldPreview.forEach(([E, V, Priority]) =>
                V
                    ? E.style.setProperty("--es-color-preview", V, Priority)
                    : E.style.removeProperty("--es-color-preview"),
            );
            Output.forEach((E, I) => (E.textContent = OldOutput[I]));
            Roots.delete(Root);
        };
        const Record = {
            root: Root,
            picker: Picker,
            controls: [Picker, Alpha, Hex, ...Swatches].filter(Boolean),
            wasConnected: Root.isConnected,
            paint: Paint,
            dispose: Dispose,
        };
        Dispose.refresh = Sync;
        Roots.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.colorpicker = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-color]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.colorpicker;
export default Api;
export const init = Api.init;
