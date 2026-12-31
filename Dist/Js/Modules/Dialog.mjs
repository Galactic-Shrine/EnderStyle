/*!
 * EnderStyle v1.0.0 Dialog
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
    if (Ns.dialog) return;
    const Initialized = new WeakMap(),
        Pending = new WeakMap();
    /**
     * [EN] Connects native dialogs and their triggers.
     * [FR] Relie les dialogues natifs et leurs déclencheurs.
     */
    function Init(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected dialog opener button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        const Dialog = document.getElementById(Button.dataset.esDialogOpen ?? "");
        if (
            typeof HTMLDialogElement === "undefined" ||
            !(Dialog instanceof HTMLDialogElement) ||
            typeof Dialog.showModal !== "function"
        )
            return () => {};
        const Original = ["hidden", "aria-controls", "aria-haspopup", "aria-keyshortcuts"].map((Name) => [
            Name,
            Button.getAttribute(Name),
        ]);
        const Owner = {};
        let Active = true;
        const Available = () =>
            Active &&
            Button.isConnected &&
            !Button.closest("[hidden],[inert]") &&
            !Button.matches(":disabled,[aria-disabled=true]");
        const Open = () => {
            if (Dialog.open || !Available() || !Dialog.isConnected) return;
            // A native close event is queued; a previous generation may still be pending.
            Pending.get(Dialog)?.cancel();
            const Previous = Button.hasAttribute("data-es-dialog-swap")
                ? Button.closest("dialog[open]")
                : null;
            const Destination = Previous ? (Pending.get(Previous)?.opener ?? Button) : Button;
            if (Previous && Previous !== Dialog) {
                Pending.get(Previous)?.cancel();
                Previous.close();
            }
            let StartedOutside = false;
            const Outside = (Event) => {
                const Rect = Dialog.getBoundingClientRect();
                return (
                    Event.target === Dialog &&
                    (Event.clientX < Rect.left ||
                        Event.clientX > Rect.right ||
                        Event.clientY < Rect.top ||
                        Event.clientY > Rect.bottom)
                );
            };
            const OnCancel = (Event) => {
                if (Dialog.hasAttribute("data-es-dialog-static")) Event.preventDefault();
            };
            const OnPointer = (Event) => {
                StartedOutside = Outside(Event);
            };
            const OnClick = (Event) => {
                if (
                    Dialog.dataset.esDialogDismiss === "outside" &&
                    !Dialog.hasAttribute("data-es-dialog-static") &&
                    StartedOutside &&
                    Outside(Event)
                )
                    Dialog.close();
                StartedOutside = false;
            };
            const Cancel = () => {
                Dialog.removeEventListener("close", Restore);
                Dialog.removeEventListener("cancel", OnCancel);
                Dialog.removeEventListener("pointerdown", OnPointer);
                Dialog.removeEventListener("click", OnClick);
                if (Pending.get(Dialog)?.restore === Restore) Pending.delete(Dialog);
            };
            const Restore = () => {
                if (Dialog.open) return;
                Cancel();
                const Focused = document.activeElement;
                if (
                    Active &&
                    Destination.isConnected &&
                    !Destination.closest("[hidden],[inert]") &&
                    !Destination.matches(":disabled,[aria-disabled=true]") &&
                    Destination.getClientRects().length &&
                    (!Focused ||
                        Focused === document.body ||
                        Focused === document.documentElement ||
                        Dialog.contains(Focused))
                )
                    Destination.focus({
                        preventScroll: true,
                    });
            };
            Pending.set(Dialog, {
                owner: Owner,
                restore: Restore,
                cancel: Cancel,
                opener: Destination,
            });
            Dialog.addEventListener("close", Restore);
            Dialog.addEventListener("cancel", OnCancel);
            Dialog.addEventListener("pointerdown", OnPointer);
            Dialog.addEventListener("click", OnClick);
            try {
                if (Dialog.dataset.esDialogMode === "nonmodal") Dialog.show();
                else Dialog.showModal();
            } catch (ErrorValue) {
                Cancel();
                throw ErrorValue;
            }
        };
        const Shortcut = Button.dataset.esDialogShortcut === "Alt+S";
        const Scope = Button.closest("nav") ?? Button;
        const OnShortcut = (Event) => {
            if (
                Event.defaultPrevented ||
                Event.repeat ||
                !Event.altKey ||
                Event.ctrlKey ||
                Event.metaKey ||
                Event.shiftKey ||
                (Event.code !== "KeyS" && Event.key.toLowerCase() !== "s")
            )
                return;
            if (
                Event.target instanceof Element &&
                Event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])")
            )
                return;
            if (!Available() || !Button.getClientRects().length || document.querySelector("dialog[open]"))
                return;
            Event.preventDefault();
            Open();
        };
        if (Shortcut) {
            Button.setAttribute("aria-keyshortcuts", "Alt+S");
            Scope.addEventListener("keydown", OnShortcut);
        }
        Button.addEventListener("click", Open);
        Button.hidden = false;
        Button.setAttribute("aria-haspopup", "dialog");
        Button.setAttribute("aria-controls", Dialog.id);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            if (Pending.get(Dialog)?.owner === Owner) Pending.get(Dialog).cancel();
            Button.removeEventListener("click", Open);
            if (Shortcut) Scope.removeEventListener("keydown", OnShortcut);
            for (const [Name, Value] of Original)
                Value === null ? Button.removeAttribute(Name) : Button.setAttribute(Name, Value);
            Initialized.delete(Button);
        };
        Initialized.set(Button, Dispose);
        return Dispose;
    }
    Ns.dialog = Object.freeze({
        init: Init,
    });
    const Boot = () =>
        document.querySelectorAll("button[data-es-dialog-open]").forEach((Button) => Init(Button));
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.dialog;
export default Api;
export const init = Api.init;
