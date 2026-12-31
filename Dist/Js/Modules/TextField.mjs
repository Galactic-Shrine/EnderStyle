/*!
 * EnderStyle v1.0.0 TextField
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
    if (Ns.textfield) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects text-field feedback and length constraints.
     * [FR] Relie les indications des champs texte et les contraintes de longueur.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected text field.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-text-field]") === Root);
        const Field = Own("[data-es-text-input]"),
            Counter = Own("[data-es-text-counter]"),
            NumberValue = Own("[data-es-text-count]"),
            Maximum = Own("[data-es-text-maximum]"),
            Status = Own("[data-es-text-status]");
        const Supported =
            Field instanceof HTMLTextAreaElement ||
            (Field instanceof HTMLInputElement &&
                ["text", "search", "url", "email", "tel"].includes(Field.type));
        if (!Supported) return () => {};
        const Original = [Counter, Status].filter(Boolean).map((E) => [E, E.hidden, E.textContent]);
        const OldDescription = Field.getAttribute("aria-describedby");
        const OldNumber = NumberValue?.textContent,
            OldMaximum = Maximum?.textContent,
            OldState = Root.getAttribute("data-es-text-limit"),
            OldReady = Root.getAttribute("data-es-text-ready");
        // Match the native maxlength unit (UTF-16 code units), not user-perceived glyphs.
        const Adaptive = Field instanceof HTMLTextAreaElement && Root.hasAttribute("data-es-text-adaptive");
        const NativeSize = globalThis.CSS?.supports("field-sizing", "content");
        const OriginalHeight = Field.style.height,
            OriginalOverflow = Field.style.overflowY;
        let Active = true,
            Observer = null,
            Frame = 0,
            LastWidth = -1;
        function Resize() {
            if (!Active || !Adaptive || NativeSize || !Field.getClientRects().length) return;
            const Style = getComputedStyle(Field),
                Border = (parseFloat(Style.borderTopWidth) || 0) + (parseFloat(Style.borderBottomWidth) || 0);
            Field.style.height = "auto";
            const Max = parseFloat(Style.maxHeight),
                Min = parseFloat(Style.minHeight) || 0;
            const Needed = Field.scrollHeight + Border;
            Field.style.height = Math.max(Min, Number.isFinite(Max) ? Math.min(Max, Needed) : Needed) + "px";
            Field.style.overflowY = Number.isFinite(Max) && Needed > Max ? "auto" : "hidden";
        }
        function Schedule() {
            if (!Frame)
                Frame = requestAnimationFrame(() => {
                    Frame = 0;
                    Resize();
                });
        }
        function Refresh() {
            if (!Active) return;
            const Length = Field.value.length,
                Max = Field.maxLength;
            if (NumberValue)
                NumberValue.textContent = String(
                    Root.dataset.esTextMode === "remaining" && Max >= 0 ? Max - Length : Length,
                );
            if (Maximum) Maximum.textContent = Max >= 0 ? String(Max) : "";
            const Raw = Root.dataset.esTextThreshold,
                Threshold = Raw && Number.isFinite(Number(Raw)) ? Math.max(0, Number(Raw)) : 10;
            let State = "";
            if (Max >= 0)
                State =
                    Length > Max ? "over" : Length === Max ? "full" : Max - Length <= Threshold ? "near" : "";
            if (State) Root.dataset.esTextLimit = State;
            else Root.removeAttribute("data-es-text-limit");
            if (Status) {
                const Message = State ? Status.getAttribute("data-es-text-" + State) || "" : "";
                if (Status.textContent !== Message) Status.textContent = Message;
                Status.hidden = !Message;
            }
            Resize();
        }
        const Reset = () => setTimeout(Refresh, 0);
        if (Counter) {
            Counter.hidden = false;
            if (Counter.id)
                Field.setAttribute(
                    "aria-describedby",
                    [...new Set((OldDescription ?? "").split(/\s+/).filter(Boolean).concat(Counter.id))].join(
                        " ",
                    ),
                );
        }
        if (Status) {
            Status.hidden = true;
            Status.textContent = "";
        }
        Root.setAttribute("data-es-text-ready", "");
        const Form = Field.form;
        Field.addEventListener("input", Refresh);
        Field.addEventListener("change", Refresh);
        Form?.addEventListener("reset", Reset);
        const Constraints = new MutationObserver(Refresh);
        Constraints.observe(Field, {
            attributes: true,
            attributeFilter: ["maxlength", "value"],
        });
        Constraints.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-text-mode", "data-es-text-threshold"],
        });
        if (Status)
            Constraints.observe(Status, {
                attributes: true,
                attributeFilter: ["data-es-text-near", "data-es-text-full", "data-es-text-over"],
            });
        if (Adaptive && !NativeSize) {
            if (globalThis.ResizeObserver) {
                Observer = new ResizeObserver((Entries) => {
                    const Width = Entries[0]?.contentRect.width;
                    if (Width !== LastWidth) {
                        LastWidth = Width;
                        Schedule();
                    }
                });
                Observer.observe(Root);
            }
            window.addEventListener("resize", Schedule);
            document.fonts?.ready.then(() => {
                if (Active) Schedule();
            });
        }
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Field.removeEventListener("input", Refresh);
            Field.removeEventListener("change", Refresh);
            Form?.removeEventListener("reset", Reset);
            Constraints.disconnect();
            Observer?.disconnect();
            window.removeEventListener("resize", Schedule);
            if (Frame) cancelAnimationFrame(Frame);
            if (Adaptive && !NativeSize) {
                Field.style.height = OriginalHeight;
                Field.style.overflowY = OriginalOverflow;
            }
            Original.forEach(([E, V, Text]) => {
                E.hidden = V;
                if (E === Status) E.textContent = Text;
            });
            if (NumberValue) NumberValue.textContent = OldNumber;
            if (Maximum) Maximum.textContent = OldMaximum;
            OldDescription === null
                ? Field.removeAttribute("aria-describedby")
                : Field.setAttribute("aria-describedby", OldDescription);
            OldState === null
                ? Root.removeAttribute("data-es-text-limit")
                : Root.setAttribute("data-es-text-limit", OldState);
            OldReady === null
                ? Root.removeAttribute("data-es-text-ready")
                : Root.setAttribute("data-es-text-ready", OldReady);
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.textfield = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-text-field]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.textfield;
export default Api;
export const init = Api.init;
