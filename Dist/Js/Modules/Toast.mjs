/*!
 * EnderStyle v1.0.0 Toast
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
    if (Ns.toast) return;
    const Initialized = new WeakMap(),
        TriggerStates = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Available = (Button) =>
        Button.isConnected &&
        !Button.closest("[hidden],[inert]") &&
        !Button.matches(":disabled,[aria-disabled=true]");
    const Restore = (ElementValue, Key, Value) => {
        if (Value === null) ElementValue.removeAttribute(Key);
        else ElementValue.setAttribute(Key, Value);
    };
    function RefreshAll() {
        const Buttons = Array.from(document.querySelectorAll("button[data-es-toast-show]"));
        for (const State of [...Registered]) {
            if (!State.toast.isConnected && State.wasConnected) {
                State.dispose();
                continue;
            }
            if (State.toast.isConnected) State.wasConnected = true;
            const Id = State.toast.id;
            State.refresh(
                State.toast.isConnected && Id && document.getElementById(Id) === State.toast
                    ? Buttons.filter((Button) => Button.dataset.esToastShow === Id)
                    : [],
            );
        }
    }
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver(RefreshAll);
            Observer.observe(document.documentElement, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["id", "data-es-toast-show"],
            });
        }
        RefreshAll();
    }
    function Unregister(State) {
        Registered.delete(State);
        if (!Registered.size) {
            Observer?.disconnect();
            Observer = null;
        }
    }
    /**
     * [EN] Connects notifications and their dismissal lifecycle.
     * [FR] Relie les notifications et leur cycle de fermeture.
     */
    function Init(Toast) {
        if (!(Toast instanceof HTMLElement)) throw new TypeError("Expected toast element.");
        if (Initialized.has(Toast)) return Initialized.get(Toast).dispose;
        const Message = Toast.querySelector("[data-es-toast-message]");
        const Live = document.getElementById(Toast.dataset.esToastLive ?? "");
        const Requested = Number(Toast.dataset.esToastDuration),
            Auto = Number.isFinite(Requested) && Requested > 0;
        const Duration = Auto ? Math.min(2147483647, Math.max(5000, Requested)) : 5000;
        const Owned = new Set(),
            Owner = {},
            InitialHidden = Toast.getAttribute("hidden");
        const Release = (Button) => {
            const State = TriggerStates.get(Button);
            if (State?.owner === Owner) {
                for (const [Key, Value] of State.baseline) Restore(Button, Key, Value);
                TriggerStates.delete(Button);
            }
            Owned.delete(Button);
        };
        function Refresh(Buttons) {
            const Eligible = new Set(Buttons);
            for (const Button of Owned) if (!Eligible.has(Button)) Release(Button);
            for (const Button of Eligible) {
                const Previous = TriggerStates.get(Button),
                    Baseline =
                        Previous?.baseline ??
                        ["hidden", "aria-controls"].map((Key) => [Key, Button.getAttribute(Key)]);
                TriggerStates.set(Button, {
                    owner: Owner,
                    baseline: Baseline,
                });
                Owned.add(Button);
                Button.hidden = false;
                Button.setAttribute("aria-controls", Toast.id);
            }
        }
        let Timer,
            Frame,
            Remaining = Duration,
            Started = 0,
            Trigger = null,
            Hover = false,
            Focus = false,
            Active = true;
        const CancelAnnouncement = () => {
            if (Frame !== undefined) {
                cancelAnimationFrame(Frame);
                Frame = undefined;
            }
        };
        const Stop = () => {
            if (Timer !== undefined) {
                clearTimeout(Timer);
                Timer = undefined;
                Remaining = Math.max(0, Remaining - (Date.now() - Started));
            }
        };
        const Schedule = () => {
            if (
                Active &&
                Auto &&
                !Hover &&
                !Focus &&
                !Toast.hidden &&
                Toast.isConnected &&
                !document.hidden
            ) {
                Stop();
                Started = Date.now();
                Timer = setTimeout(CloseValue, Remaining);
            }
        };
        function CloseValue() {
            if (!Active) return;
            Stop();
            CancelAnnouncement();
            const Destination =
                Toast.contains(document.activeElement) && Trigger && Available(Trigger) ? Trigger : null;
            Toast.hidden = true;
            Hover = false;
            Focus = false;
            Trigger = null;
            Destination?.focus({
                preventScroll: true,
            });
        }
        function ShowValue(Source) {
            if (!Active) return;
            Stop();
            CancelAnnouncement();
            Trigger =
                Source instanceof HTMLElement
                    ? Source
                    : document.activeElement instanceof HTMLElement && !Toast.contains(document.activeElement)
                      ? document.activeElement
                      : null;
            Remaining = Duration;
            Toast.hidden = false;
            // Hiding a hovered toast need not dispatch a pointerleave event.
            Hover = Toast.matches(":hover");
            Focus = Toast.contains(document.activeElement);
            if (Live && Message) {
                Live.textContent = "";
                Frame = requestAnimationFrame(() => {
                    Frame = undefined;
                    if (Active && !Toast.hidden && Toast.isConnected && Live.isConnected)
                        Live.textContent = Message.textContent;
                });
            }
            Schedule();
        }
        const Click = (E) => {
            const Button = E.target instanceof Element ? E.target.closest("button") : null;
            if (!Button || !Available(Button) || !Toast.isConnected) return;
            if (
                Toast.id &&
                document.getElementById(Toast.id) === Toast &&
                Button.dataset.esToastShow === Toast.id
            ) {
                ShowValue(Button);
            } else if (Toast.contains(Button) && Button.hasAttribute("data-es-toast-close")) CloseValue();
        };
        const Enter = () => {
                Hover = true;
                Stop();
            },
            Leave = () => {
                Hover = false;
                Schedule();
            };
        const FocusIn = () => {
                Focus = true;
                Stop();
            },
            FocusOut = (E) => {
                if (!Toast.contains(E.relatedTarget)) {
                    Focus = false;
                    Schedule();
                }
            };
        const Visibility = () => {
            if (document.hidden) Stop();
            else Schedule();
        };
        document.addEventListener("visibilitychange", Visibility);
        document.addEventListener("click", Click);
        Toast.addEventListener("pointerenter", Enter);
        Toast.addEventListener("pointerleave", Leave);
        Toast.addEventListener("focusin", FocusIn);
        Toast.addEventListener("focusout", FocusOut);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Stop();
            CancelAnnouncement();
            Unregister(Record);
            Restore(Toast, "hidden", InitialHidden);
            for (const Button of Owned) Release(Button);
            document.removeEventListener("click", Click);
            document.removeEventListener("visibilitychange", Visibility);
            Toast.removeEventListener("pointerenter", Enter);
            Toast.removeEventListener("pointerleave", Leave);
            Toast.removeEventListener("focusin", FocusIn);
            Toast.removeEventListener("focusout", FocusOut);
            Initialized.delete(Toast);
        };
        const Record = {
            toast: Toast,
            wasConnected: Toast.isConnected,
            dispose: Dispose,
            show: ShowValue,
            close: CloseValue,
            refresh: Refresh,
        };
        Initialized.set(Toast, Record);
        Register(Record);
        return Dispose;
    }
    /**
     * [EN] Shows the configured notification.
     * [FR] Affiche la notification configurée.
     */
    function Show(Toast, Source) {
        Init(Toast);
        Initialized.get(Toast).show(Source);
    }
    /**
     * [EN] Closes the configured notification.
     * [FR] Ferme la notification configurée.
     */
    function Close(Toast) {
        Init(Toast);
        Initialized.get(Toast).close();
    }
    Ns.toast = Object.freeze({
        init: Init,
        show: Show,
        close: Close,
    });
    const Boot = () => document.querySelectorAll("[data-es-toast]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.toast;
export default Api;
export const init = Api.init;
export const show = Api.show;
export const close = Api.close;
