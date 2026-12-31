/*!
 * EnderStyle v1.0.0 Password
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
    if (Ns.password) return;
    const Initialized = new WeakMap(),
        Registered = new Set();
    let Observer = null;
    const Unavailable = (Control) =>
        Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
    function Register(State) {
        Registered.add(State);
        if (!Observer) {
            Observer = new MutationObserver((Records) => {
                for (const Entry of [...Registered]) {
                    if (!Entry.root.isConnected && Entry.wasConnected) {
                        Entry.dispose();
                        continue;
                    }
                    if (Entry.root.isConnected) Entry.wasConnected = true;
                    const Controls = Entry.controls;
                    const Relevant = Records.some((Record) => {
                        if (Controls.some((Control) => Record.target.contains(Control))) return true;
                        return (
                            Record.type === "childList" &&
                            [...Record.addedNodes, ...Record.removedNodes].some((Node) =>
                                Controls.some((Control) => Node.contains(Control)),
                            )
                        );
                    });
                    if (Relevant) Entry.update();
                }
            });
            Observer.observe(document.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["disabled", "hidden", "inert", "aria-disabled", "value", "form", "id"],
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
    // Small, intentionally conservative local estimate. It is not a security
    // guarantee or a substitute for server-side password policy and breach checks.
    function Score(Value) {
        const Characters = Array.from(Value);
        const Length = Characters.length;
        if (!Length) return 0;
        const Unique = new Set(Characters).size;
        const Variety = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}\s]/u].filter((Pattern) =>
            Pattern.test(Value),
        ).length;
        if (Length < 8 || Unique < 4) return 1;
        if (Length >= 16 && Unique >= 8) return 4;
        if (Length >= 12 && Unique >= 6) return 3;
        if (Length >= 10 && Unique >= 5 && Variety >= 2) return 3;
        return 2;
    }
    const Restore = (Element, Attribute, Value) =>
        Value === null ? Element.removeAttribute(Attribute) : Element.setAttribute(Attribute, Value);
    /**
     * [EN] Connects password visibility and optional feedback.
     * [FR] Relie la visibilité du mot de passe et les indications facultatives.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected password field.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        // A nested password widget owns its own native controls and feedback.
        const AllOwn = (Selector, Container = Root) =>
            Array.from(Container.querySelectorAll(Selector)).filter(
                (Element) => Element.closest("[data-es-password]") === Root,
            );
        const Own = (Selector, Container = Root) => AllOwn(Selector, Container)[0];
        const Input = Own("input[type=password]");
        if (!(Input instanceof HTMLInputElement)) return () => {};
        const Toggle = Own("button[data-es-password-toggle]");
        const CanToggle =
            Toggle instanceof HTMLButtonElement &&
            Toggle.type === "button" &&
            !!Toggle.dataset.esPasswordShowLabel?.trim() &&
            !!Toggle.dataset.esPasswordHideLabel?.trim();
        const ShowNodes = CanToggle ? AllOwn("[data-es-password-show]", Toggle) : [];
        const HideNodes = CanToggle ? AllOwn("[data-es-password-hide]", Toggle) : [];
        const Strength = Own("[data-es-password-strength]"),
            Meter = Strength ? Own("meter", Strength) : undefined,
            Status = Strength ? Own("[data-es-password-status]", Strength) : undefined;
        const CanEstimate = Strength instanceof HTMLElement && Meter instanceof HTMLMeterElement;
        const Labels = Status
            ? ["empty", "weak", "fair", "good", "strong"].map((Key) =>
                  Status.getAttribute("data-es-password-" + Key),
              )
            : null;
        const HasLabels = Labels?.every((Label) => Label !== null);
        const PreviousToggle = CanToggle
            ? {
                  hidden: Toggle.hidden,
                  disabled: Toggle.disabled,
                  label: Toggle.getAttribute("aria-label"),
                  controls: Toggle.getAttribute("aria-controls"),
                  nodes: [...ShowNodes, ...HideNodes].map((E) => [E, E.hidden]),
              }
            : null;
        const PreviousStrength = CanEstimate
            ? {
                  hidden: Strength.hidden,
                  level: Strength.getAttribute("data-es-password-level"),
                  attributes: ["min", "max", "value", "low", "high", "optimum"].map((Name) => [
                      Name,
                      Meter.getAttribute(Name),
                  ]),
                  status: Status?.textContent,
              }
            : null;
        let Active = true,
            ImposedDisabled = false;
        function SetVisible(Visible, Teardown = false) {
            const Selection = [Input.selectionStart, Input.selectionEnd, Input.selectionDirection];
            const Focused = document.activeElement === Input;
            Input.type = Visible ? "text" : "password";
            if (Focused && document.activeElement !== Input)
                Input.focus({
                    preventScroll: true,
                });
            if (!Active && !Teardown) return;
            if (Selection[0] !== null && Selection[1] !== null)
                Input.setSelectionRange(Selection[0], Selection[1], Selection[2] ?? "none");
            if (CanToggle) {
                Toggle.setAttribute(
                    "aria-label",
                    Visible ? Toggle.dataset.esPasswordHideLabel : Toggle.dataset.esPasswordShowLabel,
                );
                ShowNodes.forEach((Node) => {
                    Node.hidden = Visible;
                });
                HideNodes.forEach((Node) => {
                    Node.hidden = !Visible;
                });
            }
        }
        function Update() {
            if (!Active) return;
            if (CanToggle) {
                if (Input.matches(":disabled")) {
                    if (!Toggle.disabled) {
                        Toggle.disabled = true;
                        ImposedDisabled = true;
                    }
                } else if (ImposedDisabled) {
                    Toggle.disabled = false;
                    ImposedDisabled = false;
                }
                if ((Unavailable(Input) || Unavailable(Toggle)) && Input.type === "text") SetVisible(false);
            }
            if (CanEstimate) {
                const Level = Score(Input.value);
                Meter.value = Level;
                Strength.dataset.esPasswordLevel = String(Level);
                if (Status && HasLabels && Status.textContent !== Labels[Level])
                    Status.textContent = Labels[Level];
            }
        }
        const Click = (Event) => {
            if (
                Active &&
                !Event.defaultPrevented &&
                Root.isConnected &&
                !Unavailable(Input) &&
                !Unavailable(Toggle)
            )
                SetVisible(Input.type === "password");
        };
        // The form's default reset action follows the reset event. The mask is
        // restored immediately, then the meter is refreshed after the native reset.
        const Reset = (Event) => {
            if (Active && Event.target === Input.form) {
                SetVisible(false);
                setTimeout(Update, 0);
            }
        };
        if (CanToggle) {
            if (Input.id) Toggle.setAttribute("aria-controls", Input.id);
            SetVisible(false);
            Toggle.hidden = false;
            Toggle.addEventListener("click", Click);
        }
        if (CanEstimate) {
            Meter.min = 0;
            Meter.max = 4;
            Meter.low = 2;
            Meter.high = 3;
            Meter.optimum = 4;
            Strength.hidden = false;
        }
        Input.addEventListener("input", Update);
        Input.addEventListener("change", Update);
        document.addEventListener("reset", Reset, true);
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Unregister(Record);
            SetVisible(false, true);
            Input.removeEventListener("input", Update);
            Input.removeEventListener("change", Update);
            document.removeEventListener("reset", Reset, true);
            if (CanToggle) {
                Toggle.removeEventListener("click", Click);
                Toggle.hidden = PreviousToggle.hidden;
                Toggle.disabled = PreviousToggle.disabled;
                Restore(Toggle, "aria-label", PreviousToggle.label);
                Restore(Toggle, "aria-controls", PreviousToggle.controls);
                PreviousToggle.nodes.forEach(([Node, Hidden]) => {
                    Node.hidden = Hidden;
                });
            }
            if (CanEstimate) {
                Strength.hidden = PreviousStrength.hidden;
                Restore(Strength, "data-es-password-level", PreviousStrength.level);
                for (const [Attribute, Value] of PreviousStrength.attributes)
                    Restore(Meter, Attribute, Value);
                if (Status) Status.textContent = PreviousStrength.status ?? "";
            }
            Initialized.delete(Root);
        };
        const Record = {
            root: Root,
            controls: CanToggle ? [Input, Toggle] : [Input],
            wasConnected: Root.isConnected,
            update: Update,
            dispose: Dispose,
        };
        Initialized.set(Root, Dispose);
        Register(Record);
        return Dispose;
    }
    Ns.password = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-password]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.password;
export default Api;
export const init = Api.init;
