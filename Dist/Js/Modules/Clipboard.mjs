/*!
 * EnderStyle v1.0.0 Clipboard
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
    if (Ns.clipboard) return;
    const Roots = new WeakMap();
    /**
     * [EN] Copies explicitly selected content to the clipboard.
     * [FR] Copie le contenu explicitement choisi dans le presse-papiers.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected clipboard root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].find((E) => E.closest("[data-es-copy]") === Root);
        const Source = Own("[data-es-copy-source]"),
            Button = Own("button[type=button][data-es-copy-button]"),
            Status = Own("[data-es-copy-status]");
        if (!Source || !Button || !Status) return () => {};
        const TextInput = (E) =>
            E instanceof HTMLTextAreaElement ||
            (E instanceof HTMLInputElement && ["text", "search", "url", "email", "tel"].includes(E.type));
        const Belongs = (Element) => Root.contains(Element) && Element.closest("[data-es-copy]") === Root;
        const Allowed = () =>
            Belongs(Source) &&
            !(Source instanceof HTMLInputElement && !TextInput(Source)) &&
            !Source.matches(":disabled") &&
            !Source.closest("[hidden],[inert]");
        if (!Allowed()) return () => {};
        const OldHidden = Button.hidden,
            OldBusy = Button.getAttribute("aria-busy"),
            OldState = Root.getAttribute("data-es-copy-state"),
            OldStatus = Status.textContent;
        let Active = true,
            Busy = false;
        const Restore = (E, N, V) => (V === null ? E.removeAttribute(N) : E.setAttribute(N, V));
        function Announce(State) {
            if (!Active) return;
            Root.dataset.esCopyState = State;
            Status.textContent = Root.getAttribute("data-es-copy-" + State) ?? "";
        }
        function Select(PreviousFocus) {
            if (!Active || !Allowed() || document.activeElement !== PreviousFocus) return false;
            if (TextInput(Source)) {
                try {
                    Source.focus();
                    // Focus handlers may destroy the enhancement or deliberately choose
                    // another control. Never select through that old callback.
                    if (!Active || !Allowed() || document.activeElement !== Source) return false;
                    Source.select();
                    return true;
                } catch {
                    return false;
                }
            }
            const Selection = Source.ownerDocument.getSelection();
            if (!Selection) return false;
            try {
                const Range = Source.ownerDocument.createRange();
                Range.selectNodeContents(Source);
                Selection.removeAllRanges();
                Selection.addRange(Range);
                return true;
            } catch {
                return false;
            }
        }
        async function Copy() {
            if (
                !Active ||
                Busy ||
                !Belongs(Button) ||
                Button.matches(":disabled,[aria-disabled=true]") ||
                Button.closest("[hidden],[inert]")
            )
                return;
            if (!Allowed()) {
                Announce("error");
                return;
            }
            const Text = TextInput(Source) ? Source.value : Source.textContent,
                PreviousFocus = document.activeElement;
            Busy = true;
            Button.setAttribute("aria-busy", "true");
            try {
                if (globalThis.isSecureContext && navigator.clipboard?.writeText) {
                    try {
                        await navigator.clipboard.writeText(Text);
                        if (Active) Announce("success");
                        return;
                    } catch {}
                }
                // Never execute deprecated clipboard commands; offer manual copying instead.
                if (Active) Announce(Select(PreviousFocus) ? "fallback" : "error");
            } finally {
                Busy = false;
                if (Active) Restore(Button, "aria-busy", OldBusy);
            }
        }
        Button.hidden = false;
        Button.addEventListener("click", Copy);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Button.removeEventListener("click", Copy);
            Button.hidden = OldHidden;
            Restore(Button, "aria-busy", OldBusy);
            Restore(Root, "data-es-copy-state", OldState);
            Status.textContent = OldStatus;
            Roots.delete(Root);
        };
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.clipboard = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-copy]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.clipboard;
export default Api;
export const init = Api.init;
