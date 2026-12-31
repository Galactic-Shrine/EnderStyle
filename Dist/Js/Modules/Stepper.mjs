/*!
 * EnderStyle v1.0.0 Stepper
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
    if (Ns.stepper) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects step navigation and validation.
     * [FR] Relie la navigation et la validation par étapes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected stepper.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Pages = Array.from(Root.querySelectorAll(":scope > [data-es-step]"));
        const Marks = Array.from(Root.querySelectorAll(":scope > .es-stepper__steps > li"));
        if (!Pages.length || Marks.length !== Pages.length) return () => {};
        const Next = Root.querySelector(":scope > .es-stepper__actions [data-es-step-next]");
        const Prev = Root.querySelector(":scope > .es-stepper__actions [data-es-step-prev]");
        const Complete = Root.querySelector(":scope > .es-stepper__actions [data-es-step-complete]");
        if (!Next || !Prev) return () => {};
        let Current = 0,
            Active = true,
            InvalidTimer = null;
        const ResetTimers = new Set(),
            Original = new Map();
        function Remember(El, Attrs) {
            if (El && !Original.has(El))
                Original.set(
                    El,
                    Attrs.map((N) => [N, El.getAttribute(N)]),
                );
        }
        Remember(Root, ["data-es-stepper-ready"]);
        Pages.forEach((Page) => Remember(Page, ["hidden"]));
        Marks.forEach((Mark) => Remember(Mark, ["aria-current", "data-es-step-completed"]));
        [Next, Prev, Complete].forEach((Action) => Remember(Action, ["hidden"]));
        const GeneratedTabindex = new Set();
        const Valid = () =>
            Array.from(Pages[Current].querySelectorAll("input,select,textarea")).every(
                (El) => Active && (!El.willValidate || El.reportValidity()),
            );
        function Render(Focus, Recover = false) {
            if (!Active) return;
            const PreviousFocus = document.activeElement;
            Pages.forEach((Page, I) => {
                Page.hidden = I !== Current;
            });
            Marks.forEach((Mark, I) => {
                if (I === Current) Mark.setAttribute("aria-current", "step");
                else Mark.removeAttribute("aria-current");
                Mark.toggleAttribute("data-es-step-completed", I < Current);
            });
            if (Root.classList.contains("es-stepper--scroll")) {
                const Strip = Marks[Current].parentElement,
                    Mark = Marks[Current].getBoundingClientRect(),
                    Box = Strip.getBoundingClientRect();
                const Shift =
                    Mark.left < Box.left
                        ? Mark.left - Box.left
                        : Mark.right > Box.right
                          ? Mark.right - Box.right
                          : 0;
                if (Shift)
                    Strip.scrollBy({
                        left: Shift,
                        behavior: "instant",
                    });
            }
            Prev.hidden = Current === 0;
            Next.hidden = Current === Pages.length - 1;
            if (Complete) Complete.hidden = Current !== Pages.length - 1;
            const HiddenFocus =
                Recover &&
                PreviousFocus instanceof Element &&
                (Pages.some((Page, I) => I !== Current && Page.contains(PreviousFocus)) ||
                    [Next, Prev, Complete].some(
                        (Action) => Action?.hidden && Action.contains(PreviousFocus),
                    ));
            if (
                Focus ||
                (HiddenFocus &&
                    (document.activeElement === PreviousFocus || document.activeElement === document.body))
            ) {
                const Heading = Pages[Current].querySelector("h2,h3,h4,legend") ?? Pages[Current];
                if (!Heading.hasAttribute("tabindex")) {
                    GeneratedTabindex.add(Heading);
                    Heading.tabIndex = -1;
                }
                Heading.focus();
            }
            // Focusing a heading can synchronously invoke application teardown.
            if (Active)
                Root.dispatchEvent(
                    new CustomEvent("es:stepchange", {
                        detail: {
                            index: Current,
                        },
                        bubbles: true,
                    }),
                );
        }
        const Unavailable = (Control) =>
            Control.matches(":disabled") || !!Control.closest('[hidden],[inert],[aria-disabled="true"]');
        function Forward(Event) {
            if (Event?.defaultPrevented) return;
            if (!Active || Unavailable(Next) || Current >= Pages.length - 1) return;
            const From = Current;
            if (Valid() && Active && Current === From) {
                Current++;
                Render(true);
            }
        }
        function Backward(Event) {
            if (Active && !Event?.defaultPrevented && !Unavailable(Prev) && Current > 0) {
                Current--;
                Render(true);
            }
        }
        function Finish(Event) {
            if (!Active || Event.defaultPrevented) return;
            if (Current === Pages.length - 1 && !Unavailable(Complete)) return;
            // The browser's implicit submission activates even a hidden default
            // submit button. Consume that click rather than submit an earlier step.
            Event.preventDefault();
            Event.stopImmediatePropagation();
            if (
                Current < Pages.length - 1 &&
                Event.isTrusted &&
                Event.detail === 0 &&
                Pages[Current].contains(document.activeElement) &&
                !Complete.matches(":disabled") &&
                !Complete.closest('[inert],[aria-disabled="true"]')
            )
                Forward();
        }
        const Form = Root.closest("form");
        function Invalid(E) {
            if (!Active || InvalidTimer !== null) return;
            const Index = Pages.findIndex((Page) => Page.contains(E.target));
            if (Index < 0) return;
            // Native validation dispatches one invalid event per failing field in a
            // single attempt. Keep the first erroneous step visible for native focus.
            InvalidTimer = setTimeout(() => {
                InvalidTimer = null;
            }, 0);
            if (Index !== Current) {
                Current = Index;
                Render(false);
            }
        }
        function Reset(Event) {
            // A later listener may cancel reset; wait until dispatch has finished.
            const Id = setTimeout(() => {
                ResetTimers.delete(Id);
                if (Active && !Event.defaultPrevented) {
                    Current = 0;
                    Render(false, true);
                }
            }, 0);
            ResetTimers.add(Id);
        }
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            if (InvalidTimer !== null) clearTimeout(InvalidTimer);
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            Next.removeEventListener("click", Forward);
            Prev.removeEventListener("click", Backward);
            Complete?.removeEventListener("click", Finish, true);
            Form?.removeEventListener("invalid", Invalid, true);
            Form?.removeEventListener("reset", Reset);
            Original.forEach((Attrs, El) =>
                Attrs.forEach(([N, V]) => (V === null ? El.removeAttribute(N) : El.setAttribute(N, V))),
            );
            GeneratedTabindex.forEach((Heading) => Heading.removeAttribute("tabindex"));
            Initialized.delete(Root);
        };
        Next.addEventListener("click", Forward);
        Prev.addEventListener("click", Backward);
        Complete?.addEventListener("click", Finish, true);
        Form?.addEventListener("invalid", Invalid, true);
        Form?.addEventListener("reset", Reset);
        // Register the instance before the initial stepchange can call init again.
        Initialized.set(Root, Dispose);
        Root.setAttribute("data-es-stepper-ready", "");
        Render(false);
        return Dispose;
    }
    Ns.stepper = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-stepper]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.stepper;
export default Api;
export const init = Api.init;
