/*!
 * EnderStyle v1.0.0 Interval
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
    if (Ns.interval) return;
    const Instances = new WeakMap(),
        OutputStates = new WeakMap(),
        ValueTextStates = new WeakMap(),
        Selector = "[data-es-interval]";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const Numeric = (Value) =>
        typeof Value === "string" &&
        /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(Value) &&
        Number.isFinite(Number(Value))
            ? Number(Value)
            : null;
    const Settings = (Input) => {
        const Explicit = Numeric(Input.min),
            Min = Explicit ?? 0,
            Max = Numeric(Input.max) ?? 100,
            Parsed = Numeric(Input.step),
            Step = Input.step.toLowerCase() === "any" ? "any" : Parsed !== null && Parsed > 0 ? Parsed : 1;
        return {
            min: Min,
            max: Max,
            step: Step,
            base: Explicit ?? Numeric(Input.getAttribute("value")) ?? 0,
        };
    };
    function Compatible(A, B) {
        const X = Settings(A),
            Y = Settings(B),
            Span = X.max - X.min;
        if (
            A.type !== "range" ||
            B.type !== "range" ||
            A.form !== B.form ||
            X.min !== Y.min ||
            X.max !== Y.max ||
            !Number.isFinite(Span) ||
            Span <= 0 ||
            X.step !== Y.step
        )
            return null;
        if (X.step !== "any") {
            const Offset = (X.base - Y.base) / X.step;
            if (!Number.isFinite(Offset) || Math.abs(Offset - Math.round(Offset)) > 1e-8) return null;
        }
        return X;
    }
    /**
     * [EN] Coordinates two native range inputs and their bounds.
     * [FR] Coordonne deux champs de plage natifs et leurs bornes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected interval.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (S) => [...Root.querySelectorAll(S)].find((El) => Owned(Root, El));
        const Lower = Find("input[type=range][data-es-interval-lower]"),
            Upper = Find("input[type=range][data-es-interval-upper]"),
            Track = Find("[data-es-interval-track]"),
            Rail = Find("[data-es-interval-rail]"),
            Line = Find("[data-es-interval-line]");
        if (
            !Lower ||
            !Upper ||
            !Track ||
            !Rail ||
            !Line ||
            !Track.contains(Lower) ||
            !Track.contains(Upper) ||
            !Track.contains(Rail) ||
            !Rail.contains(Line)
        )
            return () => {};
        const Outputs = () => [
            [Lower, Find("output[data-es-interval-lower-value]")],
            [Upper, Find("output[data-es-interval-upper-value]")],
        ];
        const Attrs = ["data-es-interval-shared", "data-es-interval-active"].map((K) => [
                K,
                Root.getAttribute(K),
            ]),
            Styles = ["--es-interval-start", "--es-interval-end"].map((K) => [
                K,
                Root.style.getPropertyValue(K),
                Root.style.getPropertyPriority(K),
            ]),
            OriginalRailHidden = Rail.hidden;
        const Forced = matchMedia("(forced-colors: active)"),
            Supports =
                typeof CSS !== "undefined" &&
                CSS.supports("appearance", "none") &&
                (CSS.supports("selector(input::-webkit-slider-thumb)") ||
                    CSS.supports("selector(input::-moz-range-thumb)"));
        const Owner = {},
            Managed = new Set();
        let Active = true,
            Domain = null,
            Gesture = null;
        const Available = (Input) =>
            Active && Owned(Root, Input) && Input.type === "range" && !Input.matches(":disabled");
        const InputsOwned = () =>
            Owned(Root, Lower) &&
            Owned(Root, Upper) &&
            Track.contains(Lower) &&
            Track.contains(Upper) &&
            Lower.type === "range" &&
            Upper.type === "range";
        const ValidOutput = (Input, Output) =>
            Output instanceof HTMLOutputElement &&
            Input.id &&
            Owned(Root, Input) &&
            Owned(Root, Output) &&
            Output.htmlFor.contains(Input.id);
        function Formatted(Input) {
            const Value = Input.valueAsNumber,
                Raw = Input.value,
                Suffix = Root.dataset.esIntervalSuffix ?? "";
            let Text = Raw;
            try {
                if (Number.isFinite(Value))
                    Text = new Intl.NumberFormat(
                        Root.closest("[lang]")?.lang || document.documentElement.lang || "en",
                        {
                            useGrouping: false,
                            maximumSignificantDigits: 21,
                        },
                    ).format(Value);
            } catch {
                /* exact native value fallback */
            }
            return Text + Suffix;
        }
        function SetActive(Input) {
            if (Active) Root.setAttribute("data-es-interval-active", Input === Lower ? "lower" : "upper");
        }
        function SetStyle(Name, Value) {
            if (Root.style.getPropertyValue(Name) !== Value) Root.style.setProperty(Name, Value);
        }
        function ReleaseValueText(Input) {
            const State = ValueTextStates.get(Input);
            if (State?.owner === Owner) {
                if (State.last !== null && Input.getAttribute("aria-valuetext") === State.last) {
                    State.baseline === null
                        ? Input.removeAttribute("aria-valuetext")
                        : Input.setAttribute("aria-valuetext", State.baseline);
                }
                ValueTextStates.delete(Input);
            }
        }
        function UpdateValueText(Input, Value) {
            if (!Owned(Root, Input)) {
                ReleaseValueText(Input);
                return;
            }
            let State = ValueTextStates.get(Input),
                Current = Input.getAttribute("aria-valuetext");
            if (State?.owner !== Owner) {
                const Baseline = State?.last !== null && State?.last === Current ? State.baseline : Current;
                State = {
                    owner: Owner,
                    baseline: Baseline,
                    last: State?.last === Current ? State.last : null,
                };
                ValueTextStates.set(Input, State);
            } else if (Current !== State.last) {
                State.baseline = Current;
                State.last = null;
            }
            if (State.baseline !== null) return;
            if (Root.dataset.esIntervalSuffix) {
                if (Current !== Value) Input.setAttribute("aria-valuetext", Value);
                State.last = Value;
            } else if (State.last !== null && Current === State.last) {
                Input.removeAttribute("aria-valuetext");
                State.last = null;
            }
        }
        function ReleaseOutput(Output) {
            const State = OutputStates.get(Output);
            if (State?.owner === Owner) {
                Output.hidden = State.hidden;
                OutputStates.delete(Output);
            }
            Managed.delete(Output);
        }
        function StopGesture() {
            const Last = Gesture;
            Gesture = null;
            if (Last && Rail.hasPointerCapture?.(Last.id))
                try {
                    Rail.releasePointerCapture(Last.id);
                } catch {
                    /* already released */
                }
            return Last;
        }
        function Sync(Preferred = null) {
            if (!Active) return;
            Domain = InputsOwned() ? Compatible(Lower, Upper) : null;
            if (Domain && Lower.valueAsNumber > Upper.valueAsNumber) {
                const ChangedValue =
                    Preferred && Available(Preferred)
                        ? Preferred
                        : Available(Lower)
                          ? Lower
                          : Available(Upper)
                            ? Upper
                            : null;
                if (ChangedValue) ChangedValue.value = ChangedValue === Lower ? Upper.value : Lower.value;
            }
            const Ordered = Domain && Lower.valueAsNumber <= Upper.valueAsNumber,
                Shared = !!(
                    Ordered &&
                    Supports &&
                    !Forced.matches &&
                    Root.dataset.esIntervalLayout !== "separate"
                );
            Root.toggleAttribute("data-es-interval-shared", Shared);
            Rail.hidden = !Shared;
            if (!Shared && Gesture) StopGesture();
            if (Ordered) {
                const Percent = (N) =>
                    Math.max(0, Math.min(100, ((N - Domain.min) / (Domain.max - Domain.min)) * 100)) + "%";
                SetStyle("--es-interval-start", Percent(Lower.valueAsNumber));
                SetStyle("--es-interval-end", Percent(Upper.valueAsNumber));
            } else {
                Root.style.removeProperty("--es-interval-start");
                Root.style.removeProperty("--es-interval-end");
            }
            const Current = new Set();
            for (const [Input, Output] of Outputs()) {
                UpdateValueText(Input, Formatted(Input));
                if (ValidOutput(Input, Output)) {
                    Current.add(Output);
                    let State = OutputStates.get(Output);
                    if (State?.owner !== Owner) {
                        State = {
                            owner: Owner,
                            hidden: State?.hidden ?? Output.hidden,
                        };
                        OutputStates.set(Output, State);
                    }
                    Managed.add(Output);
                    const Value = Formatted(Input);
                    if (Output.value !== Value) Output.value = Value;
                    Output.hidden = false;
                }
            }
            for (const Output of Managed) if (!Current.has(Output)) ReleaseOutput(Output);
        }
        function Changed(EventValue) {
            const Input = EventValue.target;
            if (!Active || (Input !== Lower && Input !== Upper) || !Owned(Root, Input)) return;
            if (!Available(Input)) return;
            SetActive(Input);
            Sync(Input);
        }
        function Focus(EventValue) {
            if (EventValue.target === Lower || EventValue.target === Upper) SetActive(EventValue.target);
        }
        function RawAt(EventValue) {
            const Rect = Line.getBoundingClientRect();
            if (!Domain || !Rect.width) return null;
            let Ratio = Math.max(0, Math.min(1, (EventValue.clientX - Rect.left) / Rect.width));
            if (getComputedStyle(Track).direction === "rtl") Ratio = 1 - Ratio;
            return Domain.min + Ratio * (Domain.max - Domain.min);
        }
        function ChangeAt(EventValue) {
            const State = Gesture;
            if (!State || EventValue.pointerId !== State.id || !Available(State.input) || !Domain) return;
            const Raw = RawAt(EventValue);
            if (Raw === null) return;
            const Input = State.input,
                Other = Input === Lower ? Upper : Lower,
                Previous = Input.value;
            Input.valueAsNumber =
                Input === Lower ? Math.min(Raw, Other.valueAsNumber) : Math.max(Raw, Other.valueAsNumber);
            Sync(Input);
            if (!Active || Gesture !== State || !Available(Input) || Input.value === Previous) return;
            const Expected = Input.value;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || Gesture !== State) return;
            if (!Available(Input) || Input.value !== Expected) {
                StopGesture();
                Sync();
            }
        }
        function Pointerdown(EventValue) {
            if (
                !Active ||
                EventValue.defaultPrevented ||
                !Root.hasAttribute("data-es-interval-shared") ||
                Gesture ||
                !EventValue.isPrimary ||
                EventValue.button !== 0
            )
                return;
            const Raw = RawAt(EventValue);
            if (Raw === null) return;
            const AvailableInputs = [Lower, Upper].filter(Available);
            if (!AvailableInputs.length) return;
            let Input = AvailableInputs[0];
            if (AvailableInputs.length === 2) {
                const L = Math.abs(Raw - Lower.valueAsNumber),
                    U = Math.abs(Raw - Upper.valueAsNumber);
                Input = L < U ? Lower : U < L ? Upper : Raw < Lower.valueAsNumber ? Lower : Upper;
            }
            EventValue.preventDefault();
            SetActive(Input);
            Input.focus({
                preventScroll: true,
            });
            if (!Active || !Available(Input) || !Root.hasAttribute("data-es-interval-shared")) return;
            Gesture = {
                id: EventValue.pointerId,
                input: Input,
                start: Input.value,
            };
            try {
                Rail.setPointerCapture(EventValue.pointerId);
            } catch {
                ChangeAt(EventValue);
                Pointerend(EventValue);
                return;
            }
            ChangeAt(EventValue);
        }
        function Pointermove(EventValue) {
            if (Gesture && EventValue.pointerId === Gesture.id) {
                EventValue.preventDefault();
                ChangeAt(EventValue);
            }
        }
        function Pointerend(EventValue) {
            if (!Gesture || EventValue.pointerId !== Gesture.id) return;
            const State = StopGesture();
            if (Active && Available(State.input) && State.input.value !== State.start)
                State.input.dispatchEvent(
                    new Event("change", {
                        bubbles: true,
                    }),
                );
        }
        function Reset(EventValue) {
            if (EventValue.target !== Lower.form && EventValue.target !== Upper.form) return;
            setTimeout(() => {
                if (
                    Active &&
                    !EventValue.defaultPrevented &&
                    (EventValue.target === Lower.form || EventValue.target === Upper.form)
                ) {
                    StopGesture();
                    Sync();
                }
            }, 0);
        }
        const Observer = new MutationObserver(() => {
            if (Active) Sync();
        });
        for (const Input of [Lower, Upper])
            Observer.observe(Input, {
                attributes: true,
                attributeFilter: ["min", "max", "step", "value", "type", "disabled", "form", "id"],
            });
        Observer.observe(Root, {
            attributes: true,
            subtree: true,
            attributeFilter: [
                "data-es-interval-layout",
                "data-es-interval-suffix",
                "lang",
                "dir",
                "for",
                "id",
            ],
        });
        for (let Ancestor = Root.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        const ColorChange = () => Sync();
        Forced.addEventListener?.("change", ColorChange);
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            StopGesture();
            Observer.disconnect();
            Forced.removeEventListener?.("change", ColorChange);
            Root.removeEventListener("input", Changed, true);
            Root.removeEventListener("change", Changed, true);
            Root.removeEventListener("focusin", Focus);
            Rail.removeEventListener("pointerdown", Pointerdown);
            Rail.removeEventListener("pointermove", Pointermove);
            Rail.removeEventListener("pointerup", Pointerend);
            Rail.removeEventListener("pointercancel", Pointerend);
            Rail.removeEventListener("lostpointercapture", Pointerend);
            document.removeEventListener("reset", Reset, true);
            for (const [K, V] of Attrs) V === null ? Root.removeAttribute(K) : Root.setAttribute(K, V);
            for (const [K, V, Priority] of Styles)
                V ? Root.style.setProperty(K, V, Priority) : Root.style.removeProperty(K);
            Rail.hidden = OriginalRailHidden;
            for (const Output of Managed) ReleaseOutput(Output);
            ReleaseValueText(Lower);
            ReleaseValueText(Upper);
            Instances.delete(Root);
        };
        Instances.set(Root, Dispose);
        Root.addEventListener("input", Changed, true);
        Root.addEventListener("change", Changed, true);
        Root.addEventListener("focusin", Focus);
        Rail.addEventListener("pointerdown", Pointerdown);
        Rail.addEventListener("pointermove", Pointermove);
        Rail.addEventListener("pointerup", Pointerend);
        Rail.addEventListener("pointercancel", Pointerend);
        Rail.addEventListener("lostpointercapture", Pointerend);
        document.addEventListener("reset", Reset, true);
        Sync();
        Dispose.refresh = () => Sync();
        return Dispose;
    }
    Ns.interval = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll(Selector).forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.interval;
export default Api;
export const init = Api.init;
