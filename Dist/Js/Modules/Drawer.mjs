/*!
 * EnderStyle v1.0.0 Drawer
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
    if (Ns.drawer) return;
    const Initialized = new WeakMap(),
        States = new WeakMap(),
        Active = new Set();
    const Locked = new Set();
    let RemovalObserver = null;
    const Available = (Button) =>
        Button.isConnected &&
        !Button.closest("[hidden],[inert]") &&
        !Button.matches(":disabled,[aria-disabled=true]");
    function Unlock(Dialog) {
        Active.delete(Dialog);
        Locked.delete(Dialog);
        if (!Locked.size) document.documentElement.removeAttribute("data-es-drawer-lock");
        if (!Active.size) {
            RemovalObserver?.disconnect();
            RemovalObserver = null;
        }
    }
    function Lock(Dialog) {
        Active.add(Dialog);
        if (Dialog.dataset.esDrawerScroll !== "allow" && Dialog.dataset.esDrawerMode !== "nonmodal") {
            Locked.add(Dialog);
            document.documentElement.setAttribute("data-es-drawer-lock", "");
        }
        // A framework host may unmount a dialog without invoking close().
        if (!RemovalObserver) {
            RemovalObserver = new MutationObserver(() => {
                for (const Panel of [...Active])
                    if (!Panel.isConnected) {
                        if (Panel.open) Panel.close();
                        States.get(Panel)?.closed();
                    }
            });
            RemovalObserver.observe(document.documentElement, {
                childList: true,
                subtree: true,
            });
        }
    }
    function State(Dialog) {
        if (States.has(Dialog)) return States.get(Dialog);
        let Opener = null,
            StartedOutside = false;
        const Controls = new Set();
        function Outside(E) {
            const R = Dialog.getBoundingClientRect();
            return (
                E.target === Dialog &&
                (E.clientX < R.left || E.clientX > R.right || E.clientY < R.top || E.clientY > R.bottom)
            );
        }
        function Pointer(E) {
            StartedOutside = Outside(E);
        }
        function Click(E) {
            if (
                Dialog.dataset.esDrawerDismiss === "outside" &&
                !Dialog.hasAttribute("data-es-drawer-static") &&
                StartedOutside &&
                Outside(E)
            )
                Dialog.close();
            StartedOutside = false;
        }
        function OnCancel(E) {
            if (Dialog.hasAttribute("data-es-drawer-static")) E.preventDefault();
        }
        function Closed() {
            // Ignore a queued close event if this dialog was already reopened.
            if (Dialog.open && Dialog.isConnected) return;
            if (States.get(Dialog) !== Value) return;
            Unlock(Dialog);
            Controls.forEach((B) => B.setAttribute("aria-expanded", "false"));
            const Focused = document.activeElement,
                Destination = Opener;
            Opener = null;
            StartedOutside = false;
            // A focus callback can synchronously reopen the same drawer.
            if (
                Destination &&
                Controls.has(Destination) &&
                Available(Destination) &&
                (!Focused ||
                    Focused === document.body ||
                    Focused === document.documentElement ||
                    Dialog.contains(Focused))
            )
                Destination.focus({
                    preventScroll: true,
                });
        }
        Dialog.addEventListener("pointerdown", Pointer);
        Dialog.addEventListener("click", Click);
        Dialog.addEventListener("close", Closed);
        Dialog.addEventListener("cancel", OnCancel);
        const Value = {
            controls: Controls,
            closed: Closed,
            open(Button) {
                if (Dialog.open || !Controls.has(Button) || !Available(Button) || !Dialog.isConnected) return;
                Opener = Button;
                StartedOutside = false;
                if (Dialog.dataset.esDrawerMode === "nonmodal") Dialog.show();
                else Dialog.showModal();
                // Native autofocus can close, dispose, or replace this state synchronously.
                if (States.get(Dialog) !== Value || !Dialog.open || !Dialog.isConnected || !Controls.size)
                    return;
                Lock(Dialog);
                Controls.forEach((B) => B.setAttribute("aria-expanded", "true"));
            },
            remove() {
                if (Controls.size || States.get(Dialog) !== Value) return;
                // Remove ownership and unlock before close(), which may reinitialize during focus restoration.
                States.delete(Dialog);
                Unlock(Dialog);
                Dialog.removeEventListener("pointerdown", Pointer);
                Dialog.removeEventListener("click", Click);
                Dialog.removeEventListener("close", Closed);
                Dialog.removeEventListener("cancel", OnCancel);
                if (Dialog.open) Dialog.close();
            },
        };
        States.set(Dialog, Value);
        return Value;
    }
    /**
     * [EN] Connects drawer controls and focus management.
     * [FR] Relie les contrôles de panneaux coulissants et la gestion du focus.
     */
    function Init(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected drawer opener button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        const Dialog = document.getElementById(Button.dataset.esDrawerOpen ?? "");
        if (
            typeof HTMLDialogElement === "undefined" ||
            !(Dialog instanceof HTMLDialogElement) ||
            !Dialog.classList.contains("es-drawer") ||
            typeof Dialog.showModal !== "function"
        )
            return () => {};
        const Original = ["hidden", "aria-haspopup", "aria-controls", "aria-expanded"].map((Name) => [
            Name,
            Button.getAttribute(Name),
        ]);
        const S = State(Dialog);
        S.controls.add(Button);
        let ActiveValue = true;
        const Open = () => {
            if (ActiveValue && Available(Button)) S.open(Button);
        };
        Button.hidden = false;
        Button.setAttribute("aria-haspopup", "dialog");
        Button.setAttribute("aria-controls", Dialog.id);
        Button.setAttribute("aria-expanded", String(Dialog.open));
        Button.addEventListener("click", Open);
        const Dispose = () => {
            if (!ActiveValue) return;
            ActiveValue = false;
            Button.removeEventListener("click", Open);
            for (const [Name, Value] of Original)
                Value === null ? Button.removeAttribute(Name) : Button.setAttribute(Name, Value);
            Initialized.delete(Button);
            S.controls.delete(Button);
            S.remove();
        };
        Initialized.set(Button, Dispose);
        return Dispose;
    }
    Ns.drawer = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("button[data-es-drawer-open]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.drawer;
export default Api;
export const init = Api.init;
