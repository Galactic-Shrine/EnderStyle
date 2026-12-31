/*!
 * EnderStyle v1.0.0 Status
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
    if (Ns.status) return;
    const Initialized = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Restore = (ElementValue, Key, Value) =>
        Value === null ? ElementValue.removeAttribute(Key) : ElementValue.setAttribute(Key, Value);
    const Available = (ElementValue) =>
        ElementValue instanceof HTMLElement &&
        ElementValue.isConnected &&
        !ElementValue.closest('[hidden],[inert],[aria-disabled="true"],[aria-hidden="true"]') &&
        !ElementValue.matches(":disabled");
    const LiveRegion = (Region) =>
        Region instanceof Element &&
        Region.isConnected &&
        (["status", "alert", "log"].includes(Region.getAttribute("role")) ||
            ["polite", "assertive"].includes(Region.getAttribute("aria-live")));
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver(() => {
                for (const Entry of [...Registered]) {
                    if (!Entry.button.isConnected && Entry.wasConnected) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.button.isConnected) Entry.wasConnected = true;
                    Entry.refresh();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: [
                    "id",
                    "role",
                    "aria-live",
                    "data-es-dismissible",
                    "data-es-dismiss",
                    "data-es-show",
                    "data-es-focus-return",
                    "data-es-announce",
                    "data-es-message",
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

    // Live regions must already be in the DOM. Treat message strictly as text.
    /**
     * [EN] Updates the target live region with the supplied message.
     * [FR] Met à jour la région dynamique cible avec le message fourni.
     */
    function Announce(Region, Message) {
        if (!LiveRegion(Region) || typeof Message !== "string") return false;
        if (
            Region.closest('[hidden],[inert],[aria-hidden="true"]') ||
            Region.getAttribute("aria-live") === "off"
        )
            return false;
        Region.textContent = Message;
        return true;
    }
    function Focusable(ElementValue) {
        if (!Available(ElementValue)) return false;
        return ElementValue.hasAttribute("tabindex") || ElementValue.tabIndex >= 0;
    }
    function Connect(Button, Resolve, Handler) {
        if (Initialized.has(Button)) return Initialized.get(Button);
        const PreviousHidden = Button.getAttribute("hidden"),
            PriorControls = Button.getAttribute("aria-controls");
        let Valid = null;
        const IsCurrent = () => Initialized.get(Button) === Dispose;
        function Refresh() {
            if (!IsCurrent()) return null;
            const Result = Resolve(),
                Next = !!Result;
            if (Valid !== Next) {
                Valid = Next;
                Button.hidden = !Next;
            }
            const Id = Result?.target.id ?? PriorControls;
            if (Button.getAttribute("aria-controls") !== Id) Restore(Button, "aria-controls", Id);
            return Result;
        }
        const Invoke = (Event) => {
            if (!IsCurrent() || Event.defaultPrevented || !Available(Button)) return;
            const Result = Refresh();
            if (Result) Handler(Result, IsCurrent);
        };
        const Dispose = () => {
            if (!IsCurrent()) return;
            Unregister(State);
            Button.removeEventListener("click", Invoke);
            Restore(Button, "hidden", PreviousHidden);
            Restore(Button, "aria-controls", PriorControls);
            Initialized.delete(Button);
        };
        const State = {
            button: Button,
            wasConnected: Button.isConnected,
            refresh: Refresh,
            dispose: Dispose,
        };
        Initialized.set(Button, Dispose);
        Button.addEventListener("click", Invoke);
        Register(State);
        Refresh();
        return Dispose;
    }
    /**
     * [EN] Connects status announcements and dismissible content.
     * [FR] Relie les annonces de statut et les contenus refermables.
     */
    function InitDismiss(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected dismiss button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        const Resolve = () => {
            const Target = document.getElementById(Button.dataset.esDismiss ?? "");
            const Destination = document.getElementById(Button.dataset.esFocusReturn ?? "");
            // Keep an alert available if a reliable focus destination was not supplied.
            return Target?.hasAttribute("data-es-dismissible") &&
                Target.contains(Button) &&
                Destination &&
                !Target.contains(Destination)
                ? {
                      target: Target,
                      destination: Destination,
                  }
                : null;
        };
        return Connect(Button, Resolve, ({ target: Target, destination: Destination }, IsCurrent) => {
            if (!Focusable(Destination)) return;
            Destination.focus({
                preventScroll: true,
            });
            // Focus handlers may dispose, replace or retarget this enhancement synchronously.
            if (!IsCurrent() || document.activeElement !== Destination) return;
            const Now = Resolve();
            if (Now?.target === Target && Now.destination === Destination && Focusable(Destination))
                Target.hidden = true;
        });
    }
    /**
     * [EN] Connects status announcements and dismissible content.
     * [FR] Relie les annonces de statut et les contenus refermables.
     */
    function InitShow(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected show button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        return Connect(
            Button,
            () => {
                const Target = document.getElementById(Button.dataset.esShow ?? "");
                return Target?.hasAttribute("data-es-dismissible") && !Target.contains(Button)
                    ? {
                          target: Target,
                      }
                    : null;
            },
            ({ target: Target }) => {
                Target.hidden = false;
            },
        );
    }
    /**
     * [EN] Connects status announcements and dismissible content.
     * [FR] Relie les annonces de statut et les contenus refermables.
     */
    function InitAnnounce(Button) {
        if (!(Button instanceof HTMLButtonElement)) throw new TypeError("Expected announcement button.");
        if (Initialized.has(Button)) return Initialized.get(Button);
        return Connect(
            Button,
            () => {
                const Target = document.getElementById(Button.dataset.esAnnounce ?? "");
                const Msg = Button.getAttribute("data-es-message");
                return LiveRegion(Target) && Msg !== null
                    ? {
                          target: Target,
                          msg: Msg,
                      }
                    : null;
            },
            ({ target: Target, msg: Msg }) => Announce(Target, Msg),
        );
    }
    Ns.status = Object.freeze({
        announce: Announce,
        initDismiss: InitDismiss,
        initShow: InitShow,
        initAnnounce: InitAnnounce,
    });
    const Boot = () => {
        document.querySelectorAll("button[data-es-dismiss]").forEach(InitDismiss);
        document.querySelectorAll("button[data-es-show]").forEach(InitShow);
        document.querySelectorAll("button[data-es-announce]").forEach(InitAnnounce);
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.status;
export default Api;
export const announce = Api.announce;
export const initDismiss = Api.initDismiss;
export const initShow = Api.initShow;
export const initAnnounce = Api.initAnnounce;
