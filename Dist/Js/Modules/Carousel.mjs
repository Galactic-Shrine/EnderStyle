/*!
 * EnderStyle v1.0.0 Carousel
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
    if (Ns.carousel) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects carousel navigation, indicators and timing.
     * [FR] Relie la navigation, les indicateurs et la temporisation du carrousel.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected carousel element.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Own = (Selector) =>
            [...Root.querySelectorAll(Selector)].filter((E) => E.closest("[data-es-carousel]") === Root);
        const Slides = Own("[data-es-carousel-slide]"),
            Controls = Own("[data-es-carousel-controls]")[0],
            Status = Own("[data-es-carousel-status]")[0];
        if (Slides.length < 2 || !Controls) return () => {};
        const Prev = Own("button[data-es-carousel-prev]")[0],
            Next = Own("button[data-es-carousel-next]")[0],
            Indicators = Own("button[data-es-carousel-go]"),
            Toggle = Own("button[data-es-carousel-toggle]")[0];
        if (!Prev || !Next) return () => {};
        const IndicatorGroup = Own(".es-carousel__indicators")[0];
        const Settings = Own("[data-es-carousel-settings]")[0],
            PlacementSelect = Own("select[data-es-carousel-placement-select]")[0],
            OpacityInput = Own("input[data-es-carousel-opacity-input]")[0],
            TypeSelect = Own("select[data-es-carousel-indicator-select]")[0];
        const Placements = new Set([
            "inside-top",
            "inside-bottom",
            "inside-start",
            "inside-end",
            "outside-top",
            "outside-bottom",
            "outside-start",
            "outside-end",
        ]);
        const ChangePlacement = () => {
            if (!Disposed && PlacementSelect && Placements.has(PlacementSelect.value)) {
                Root.dataset.esCarouselPlacement = PlacementSelect.value;
                Configure();
            }
        };
        const ChangeType = () => {
            if (!Disposed && TypeSelect && ["number", "thumbnail", "dot"].includes(TypeSelect.value))
                Root.dataset.esCarouselIndicatorType = TypeSelect.value;
        };
        const ArrowPlacements = [
            "group",
            "top",
            "bottom",
            "sides",
            "top-center",
            "bottom-center",
            "start-center",
            "end-center",
        ];
        const SettingsAttrs = {
            "arrow-placement": ArrowPlacements,
            arrows: ["show", "hide", "hover"],
            indicators: ["show", "hide"],
            "caption-style": ["panel", "plain", "shadow", "stroke"],
            "caption-placement": ["auto", ...Placements],
            "opacity-mode": ["linked", "separate"],
        };
        const SettingsStyles = {
            "arrow-opacity": "range",
            "indicator-opacity": "range",
            "arrow-background-opacity": "range",
            "arrow-border-opacity": "range",
            "indicator-background-opacity": "range",
            "indicator-border-opacity": "range",
            "caption-background": "color",
            "caption-text": "color",
            "caption-outline": "color",
            "caption-border": "color",
        };
        const OriginalArrowHidden = [Prev.hidden, Next.hidden],
            OriginalIndicatorsHidden = IndicatorGroup?.hidden ?? false,
            OriginalTabIndex = Root.getAttribute("tabindex");
        let OwnsTabIndex = false,
            ConfigurationObserver = null,
            PlacementObserver = null,
            LastViewportSize = "";
        const Shifts = ["--es-carousel-caption-shift-x", "--es-carousel-caption-shift-y"];
        const OriginalShifts = Shifts.map((K) => [
            K,
            Root.style.getPropertyValue(K),
            Root.style.getPropertyPriority(K),
        ]);
        const RestoreShifts = () =>
            OriginalShifts.forEach(([K, V, P]) =>
                V ? Root.style.setProperty(K, V, P) : Root.style.removeProperty(K),
            );
        const Overlap = (A, B) =>
            Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 &&
            Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1;
        function PlaceCaption(Requested, Media, Obstacles) {
            if (!Status || !Media || !Placements.has(Requested) || !Requested.startsWith("inside-")) return;
            const Box = Media.getBoundingClientRect(),
                Initial = Status.getBoundingClientRect();
            if (Box.width <= 0 || Box.height <= 0 || Initial.width <= 0 || Initial.height <= 0) return;
            const Inset = 4,
                Gap = 5,
                W = Initial.width,
                H = Initial.height,
                Left = Box.left + Inset,
                Right = Box.right - Inset - W,
                Top = Box.top + Inset,
                Bottom = Box.bottom - Inset - H;
            const Xs = [
                Initial.left,
                Left,
                Right,
                ...Obstacles.flatMap((B) => [B.left - W - Gap, B.right + Gap]),
            ];
            const Ys = [
                Initial.top,
                Top,
                Bottom,
                ...Obstacles.flatMap((B) => [B.top - H - Gap, B.bottom + Gap]),
            ];
            const Clamp = (V, Min, Max) => Math.max(Min, Math.min(Max, V));
            let Chosen = null,
                Best = Infinity;
            if (Right >= Left && Bottom >= Top)
                for (const X0 of Xs)
                    for (const Y0 of Ys) {
                        const X = Clamp(X0, Left, Right),
                            Y = Clamp(Y0, Top, Bottom),
                            R = {
                                left: X,
                                right: X + W,
                                top: Y,
                                bottom: Y + H,
                            };
                        if (Obstacles.some((B) => Overlap(R, B))) continue;
                        const Dx = Math.abs(X - Initial.left),
                            Dy = Math.abs(Y - Initial.top),
                            Side = Requested.endsWith("start") || Requested.endsWith("end");
                        const Score = Side ? Dx * 3 + Dy : Dy * 3 + Dx;
                        if (Score < Best) {
                            Best = Score;
                            Chosen = [X, Y];
                        }
                    }
            if (Chosen) {
                Root.style.setProperty(Shifts[0], Chosen[0] - Initial.left + "px");
                Root.style.setProperty(Shifts[1], Chosen[1] - Initial.top + "px");
            } else {
                // At very narrow widths keep all controls usable instead of clipping the live caption.
                Root.dataset.esCarouselEffectiveCaptionPlacement =
                    Requested.endsWith("top") || Requested.endsWith("start")
                        ? "outside-top"
                        : "outside-bottom";
            }
        }
        function Configure() {
            if (Disposed) return;
            const Requested = Root.dataset.esCarouselArrowPlacement ?? "group",
                Position = Root.dataset.esCarouselPlacement ?? "";
            const CaptionRequest = Root.dataset.esCarouselCaptionPlacement,
                Media = Own(".es-carousel__slides")[0],
                ExplicitCaption =
                    !!Status &&
                    !!Media &&
                    Root.hasAttribute("data-es-carousel-placement") &&
                    Placements.has(CaptionRequest);
            const HadCaption = Root.hasAttribute("data-es-carousel-effective-caption-placement");
            if (ExplicitCaption) {
                Root.dataset.esCarouselEffectiveCaptionPlacement = CaptionRequest;
                Root.style.setProperty(Shifts[0], "0px");
                Root.style.setProperty(Shifts[1], "0px");
                if (
                    CaptionRequest.startsWith("outside-") &&
                    /-(start|end)$/.test(CaptionRequest) &&
                    Media.getBoundingClientRect().width < 150 &&
                    Media.getBoundingClientRect().width > 0
                )
                    Root.dataset.esCarouselEffectiveCaptionPlacement = CaptionRequest.endsWith("start")
                        ? "outside-top"
                        : "outside-bottom";
            } else if (HadCaption) {
                Root.removeAttribute("data-es-carousel-effective-caption-placement");
                RestoreShifts();
            }
            // If both groups explicitly request the same image edge, combine them rather than overlap.
            const OnSide = Position === "inside-start" || Position === "inside-end";
            const SameEdge =
                (Position === "inside-top" && ["top", "top-center"].includes(Requested)) ||
                (Position === "inside-bottom" && ["bottom", "bottom-center"].includes(Requested)) ||
                (OnSide &&
                    (Requested === "sides" ||
                        (Position === "inside-start" && Requested === "start-center") ||
                        (Position === "inside-end" && Requested === "end-center")));
            const IndicatorsVisible =
                Root.dataset.esCarouselIndicators !== "hide" &&
                !OriginalIndicatorsHidden &&
                Indicators.length > 0;
            const Effective =
                !ArrowPlacements.includes(Requested) || (SameEdge && IndicatorsVisible) ? "group" : Requested;
            if (Root.hasAttribute("data-es-carousel-placement"))
                Root.dataset.esCarouselEffectiveArrows = Effective;
            else Root.removeAttribute("data-es-carousel-effective-arrows");
            const Active = Root.ownerDocument.activeElement,
                HideArrows = Root.dataset.esCarouselArrows === "hide";
            Prev.hidden = HideArrows || OriginalArrowHidden[0];
            Next.hidden = HideArrows || OriginalArrowHidden[1];
            if (IndicatorGroup)
                IndicatorGroup.hidden =
                    Root.dataset.esCarouselIndicators === "hide" || OriginalIndicatorsHidden;
            if (Effective !== "group" && !HideArrows && Root.hasAttribute("data-es-carousel-placement")) {
                const Boxes = [ExplicitCaption ? null : Status, IndicatorsVisible ? IndicatorGroup : null]
                    .filter((El) => El && !El.hidden)
                    .map((El) => El.getBoundingClientRect());
                const Collision = [Prev, Next]
                    .filter((El) => !El.hidden)
                    .some((El) => Boxes.some((B) => Overlap(El.getBoundingClientRect(), B)));
                if (Collision) Root.dataset.esCarouselEffectiveArrows = "group";
            }
            if (ExplicitCaption && CaptionRequest.startsWith("inside-")) {
                const Ui = [Prev, Next, IndicatorsVisible ? IndicatorGroup : null, Toggle]
                    .filter((E) => E && !E.hidden)
                    .map((E) => E.getBoundingClientRect())
                    .filter((R) => R.width > 0 && R.height > 0);
                PlaceCaption(CaptionRequest, Media, Ui);
            }
            const None =
                Prev.hidden &&
                Next.hidden &&
                (!IndicatorGroup || IndicatorGroup.hidden || !Indicators.length);
            if (None && !OwnsTabIndex && OriginalTabIndex === null) {
                Root.tabIndex = 0;
                OwnsTabIndex = true;
            } else if (!None && OwnsTabIndex) {
                Root.removeAttribute("tabindex");
                OwnsTabIndex = false;
            }
            const HiddenFocus =
                (Active === Prev && Prev.hidden) ||
                (Active === Next && Next.hidden) ||
                (IndicatorGroup?.hidden && IndicatorGroup.contains(Active));
            if (HiddenFocus) {
                const Target =
                    (!IndicatorGroup?.hidden
                        ? Indicators.find((B) => Number(B.dataset.esCarouselGo) === Index)
                        : null) ||
                    (!Prev.hidden ? Prev : null) ||
                    (!Next.hidden ? Next : null) ||
                    Toggle ||
                    Root;
                if (Target === Root && !Root.hasAttribute("tabindex")) {
                    Root.tabIndex = -1;
                    OwnsTabIndex = true;
                }
                Target.focus();
            }
        }
        const SettingChange = (E) => {
            if (Disposed || !(E.target instanceof HTMLInputElement || E.target instanceof HTMLSelectElement))
                return;
            const El = E.target;
            if (El.closest("[data-es-carousel]") !== Root) return;
            const Attr = El.dataset.esCarouselConfig,
                Style = El.dataset.esCarouselStyle;
            if (Attr && SettingsAttrs[Attr]?.includes(El.value)) {
                Root.setAttribute("data-es-carousel-" + Attr, El.value);
                Configure();
            } else if (Style && SettingsStyles[Style]) {
                const Value =
                    SettingsStyles[Style] === "range"
                        ? Math.max(0, Math.min(100, Number(El.value))) + "%"
                        : /^#[a-f0-9]{6}$/i.test(El.value)
                          ? El.value
                          : null;
                if (Value && !Value.startsWith("NaN")) {
                    Root.style.setProperty("--es-carousel-" + Style, Value);
                    if (SettingsStyles[Style] === "range") {
                        El.setAttribute("aria-valuetext", Value);
                        const Output = El.parentElement?.querySelector("[data-es-carousel-opacity-value]");
                        if (Output) Output.textContent = Value;
                    }
                }
            }
        };
        const ChangeOpacity = () => {
            if (Disposed || !OpacityInput) return;
            const Value = Number(OpacityInput.value);
            if (Number.isFinite(Value))
                Root.style.setProperty(
                    "--es-carousel-control-opacity",
                    Math.max(0, Math.min(100, Value)) + "%",
                );
        };
        const Valid = Indicators.every(
            (E) => /^\d+$/.test(E.dataset.esCarouselGo) && Number(E.dataset.esCarouselGo) < Slides.length,
        );
        if (!Valid) return () => {};
        const Original = new Map();
        const Remember = (El, Attrs) => {
            if (El)
                Original.set(
                    El,
                    Attrs.map((A) => [A, El.getAttribute(A)]),
                );
        };
        Remember(Root, [
            "data-es-carousel-ready",
            "data-es-carousel-playing",
            "data-es-carousel-rotating",
            "data-es-carousel-effective-arrows",
            "data-es-carousel-effective-caption-placement",
            "data-es-carousel-grouped",
            "data-es-carousel-has-peek",
            "data-es-carousel-fade",
            "tabindex",
        ]);
        Remember(Controls, ["hidden"]);
        Remember(Settings, ["hidden"]);
        Remember(IndicatorGroup, ["hidden"]);
        Remember(Status, ["hidden", "aria-live"]);
        Remember(Toggle, ["hidden"]);
        Slides.forEach((S) =>
            Remember(S, [
                "hidden",
                "inert",
                "aria-hidden",
                "data-es-carousel-active",
                "data-es-carousel-partial",
            ]),
        );
        [Prev, Next].forEach((B) => Remember(B, ["aria-disabled", "hidden"]));
        Indicators.forEach((B) => Remember(B, ["aria-current", "hidden"]));
        const OriginalText = Status?.textContent ?? "",
            ToggleText = Toggle?.textContent ?? "";
        const TitleOut = Status?.querySelector("[data-es-carousel-status-title]"),
            DescriptionOut = Status?.querySelector("[data-es-carousel-status-description]"),
            RichStatus = !!TitleOut && !!DescriptionOut,
            OriginalTitle = TitleOut?.textContent ?? "",
            OriginalDescription = DescriptionOut?.textContent ?? "";
        // The default single-slide behavior is unchanged; multi-slide windows are opt-in.
        const Loop = Root.dataset.esCarouselLoop === "true";
        const Wrap = Root.dataset.esCarouselEnd === "wrap";
        const RequestedCount = Number(Root.dataset.esCarouselVisible ?? 1);
        const Count = Number.isInteger(RequestedCount)
            ? Math.min(Slides.length, Math.max(1, RequestedCount))
            : 1;
        const Peek = Root.dataset.esCarouselPeek === "true";
        const Variable = Root.dataset.esCarouselVariableWidth === "true";
        const Grouped = Count > 1 || Peek || Variable;
        const Fade = !Grouped && Root.dataset.esCarouselTransition === "fade";
        const FinalIndex = Slides.length - Count;
        const Cycle = Loop || Wrap;
        const OriginalStyles = [];
        const SetStyle = (El, Name, Value) => {
            if (!OriginalStyles.some((E) => E[0] === El && E[1] === Name))
                OriginalStyles.push([
                    El,
                    Name,
                    El.style.getPropertyValue(Name),
                    El.style.getPropertyPriority(Name),
                ]);
            El.style.setProperty(Name, Value);
        };
        const OldAttributes = new Map(
            Slides.map((S) => [
                S,
                {
                    inert: S.hasAttribute("inert"),
                    aria: S.getAttribute("aria-hidden"),
                },
            ]),
        );
        let Index = Number(Root.dataset.esCarouselStart ?? 0);
        if (!Number.isInteger(Index) || Index < 0 || Index >= Slides.length) Index = 0;
        const InitialFocus = Root.ownerDocument.activeElement,
            FocusInside = Root.contains(InitialFocus);
        const FocusedSlide = Slides.findIndex((Slide) => Slide.contains(InitialFocus));
        // Dynamic initialization must not hide a slide that already owns keyboard focus.
        if (FocusedSlide >= 0) Index = FocusedSlide;
        Index = Math.min(Index, FinalIndex);
        const PlayLabel = Toggle?.dataset.esCarouselPlayLabel,
            PauseLabel = Toggle?.dataset.esCarouselPauseLabel;
        // Autoplay requires an explicitly enabled, labeled control; otherwise manual mode remains unchanged.
        const Auto = Root.dataset.esCarouselAutoplay === "true" && !!Toggle && !!PlayLabel && !!PauseLabel;
        const Raw = Number(Root.dataset.esCarouselInterval ?? 5000),
            Interval = Number.isFinite(Raw) && Raw >= 1000 ? Math.min(Raw, 3600000) : 5000;
        const Motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let Playing = Auto && !Motion.matches && (!FocusInside || InitialFocus === Toggle),
            Hovered = false,
            FocusBlocked = FocusInside,
            InView = !("IntersectionObserver" in window),
            Timer = null,
            Disposed = false,
            Observer = null;
        function Select(Requested) {
            if (Disposed || !Number.isInteger(Requested)) return false;
            const Limit = FinalIndex;
            const I = Cycle
                ? ((Requested % (Limit + 1)) + (Limit + 1)) % (Limit + 1)
                : Math.max(0, Math.min(Limit, Requested));
            Index = I;
            const End = I + Count,
                HasPeek = Peek && End < Slides.length;
            if (Grouped) {
                Root.setAttribute("data-es-carousel-grouped", "");
                Root.toggleAttribute("data-es-carousel-has-peek", HasPeek);
                SetStyle(Root, "--es-carousel-window-count", String(Count));
                const Weight = (Slide) => {
                    const N = Number(Slide.dataset.esCarouselWeight ?? 1);
                    return Variable && Number.isFinite(N) && N > 0 ? Math.min(N, 100) : 1;
                };
                const Total = Slides.slice(I, End).reduce((Sum, Slide) => Sum + Weight(Slide), 0);
                Slides.forEach((Slide, J) => {
                    if (J >= I && J <= End)
                        SetStyle(Slide, "--es-carousel-slide-share", String(Weight(Slide) / Total));
                });
            }
            if (Fade) Root.setAttribute("data-es-carousel-fade", "");
            const Focused = Root.ownerDocument.activeElement;
            const OldFocusIndex = Slides.findIndex((Slide) => Slide.contains(Focused));
            if (
                OldFocusIndex >= 0 &&
                (OldFocusIndex < I || OldFocusIndex >= End) &&
                Controls.isConnected &&
                !Controls.hidden
            ) {
                const Target = (!Next.hidden ? Next : null) || (!Prev.hidden ? Prev : null) || Toggle || Root;
                if (Target === Root && !Root.hasAttribute("tabindex")) {
                    Root.tabIndex = -1;
                    OwnsTabIndex = true;
                }
                Target.focus({
                    preventScroll: true,
                });
            }
            Slides.forEach((Slide, J) => {
                const Shown = J >= I && J < End,
                    Partial = HasPeek && J === End;
                Slide.hidden = !Shown && !Partial;
                if (Grouped || Fade) {
                    Slide.toggleAttribute("data-es-carousel-active", Shown);
                    Slide.toggleAttribute("data-es-carousel-partial", Partial);
                    const OriginalState = OldAttributes.get(Slide);
                    Slide.toggleAttribute("inert", !Shown || OriginalState.inert);
                    const Aria = !Shown ? "true" : OriginalState.aria;
                    if (Aria === null) Slide.removeAttribute("aria-hidden");
                    else Slide.setAttribute("aria-hidden", Aria);
                }
            });
            Prev.setAttribute("aria-disabled", String(Limit === 0 || (!Cycle && Index === 0)));
            Next.setAttribute("aria-disabled", String(Limit === 0 || (!Cycle && Index === Limit)));
            Indicators.forEach((B) => {
                const Target = Number(B.dataset.esCarouselGo);
                if (Grouped)
                    B.hidden =
                        Target > Limit ||
                        Original.get(B).some(([Name, Value]) => Name === "hidden" && Value !== null);
                if (Target === Index) B.setAttribute("aria-current", "true");
                else B.removeAttribute("aria-current");
            });
            if (Status) {
                const Slide = Slides[Index],
                    Label = Slide.getAttribute("aria-label") ?? Slide.dataset.esCarouselLabel ?? "";
                if (RichStatus) {
                    TitleOut.textContent = Slide.dataset.esCarouselTitle ?? Label;
                    DescriptionOut.textContent = Slide.dataset.esCarouselDescription ?? "";
                } else Status.textContent = Label;
            }
            if (ConfigurationObserver) Configure();
            return true;
        }
        function Delay() {
            const Value = Number(Slides[Index].dataset.esCarouselInterval ?? Interval);
            return Number.isFinite(Value) && Value >= 1000 ? Math.min(Value, 3600000) : Interval;
        }
        function Sync() {
            if (!Auto || Disposed) return;
            if (Timer !== null) {
                clearTimeout(Timer);
                Timer = null;
            }
            if (FinalIndex === 0 || (!Loop && Index === FinalIndex)) Playing = false;
            Root.setAttribute("data-es-carousel-playing", String(Playing));
            const Label = Playing ? PauseLabel : PlayLabel;
            if (Toggle.textContent !== Label) Toggle.textContent = Label;
            const Rotate = Playing && !Hovered && !FocusBlocked && InView && !document.hidden;
            Root.setAttribute("data-es-carousel-rotating", String(Rotate));
            if (Status) Status.setAttribute("aria-live", Rotate ? "off" : "polite");
            if (Rotate)
                Timer = setTimeout(() => {
                    Timer = null;
                    if (!Disposed) {
                        Select(Index + 1);
                        Sync();
                    }
                }, Delay());
        }
        function SetPlaying(Value) {
            if (!Auto || Disposed) return;
            Playing = Value;
            if (Value && !Loop && Index === FinalIndex) Select(0);
            Sync();
        }
        function Manual(IndexValue) {
            if (Auto) SetPlaying(false);
            Select(IndexValue);
            Sync();
        }
        const Click = (E) => {
            if (!(E.target instanceof Element)) return;
            const B = E.target.closest("button");
            if (!B || B.getAttribute("aria-disabled") === "true") return;
            if (Auto && B === Toggle) {
                FocusBlocked = false;
                SetPlaying(!Playing);
            } else if (B === Prev) Manual(Index - 1);
            else if (B === Next) Manual(Index + 1);
            else if (Indicators.includes(B)) Manual(Number(B.dataset.esCarouselGo));
        };
        const Key = (E) => {
            if (E.target !== Root && ![Prev, Next, ...Indicators].includes(E.target)) return;
            let Update;
            const Rtl = getComputedStyle(Root).direction === "rtl";
            switch (E.key) {
                case "ArrowRight":
                    Update = Index + (Rtl ? -1 : 1);
                    break;
                case "ArrowLeft":
                    Update = Index + (Rtl ? 1 : -1);
                    break;
                case "ArrowUp":
                    if (
                        !Indicators.includes(E.target) ||
                        !/(?:-start|-end)$/.test(Root.dataset.esCarouselPlacement ?? "")
                    )
                        return;
                    Update = Index - 1;
                    break;
                case "ArrowDown":
                    if (
                        !Indicators.includes(E.target) ||
                        !/(?:-start|-end)$/.test(Root.dataset.esCarouselPlacement ?? "")
                    )
                        return;
                    Update = Index + 1;
                    break;
                case "Home":
                    Update = 0;
                    break;
                case "End":
                    Update = FinalIndex;
                    break;
                default:
                    return;
            }
            E.preventDefault();
            Manual(Update);
        };
        const Enter = (E) => {
                if (E.pointerType !== "touch") {
                    Hovered = true;
                    Sync();
                }
            },
            Leave = () => {
                Hovered = false;
                Sync();
            };
        const FocusIn = (E) => {
                FocusBlocked = true;
                if (E.target !== Toggle) Playing = false;
                Sync();
            },
            FocusOut = (E) => {
                if (!Root.contains(E.relatedTarget)) {
                    FocusBlocked = false;
                    Sync();
                }
            },
            Visibility = () => Sync(),
            MotionChange = (E) => {
                if (E.matches) SetPlaying(false);
            };
        Root.setAttribute("data-es-carousel-ready", "");
        Controls.hidden = false;
        if (Settings) Settings.hidden = false;
        if (PlacementSelect) PlacementSelect.addEventListener("change", ChangePlacement);
        if (OpacityInput) OpacityInput.addEventListener("input", ChangeOpacity);
        if (TypeSelect) TypeSelect.addEventListener("change", ChangeType);
        if (Status) Status.hidden = false;
        Controls.addEventListener("click", Click);
        Root.addEventListener("keydown", Key);
        Select(Index);
        if (Settings) {
            Settings.addEventListener("change", SettingChange);
            Settings.addEventListener("input", SettingChange);
        }
        Configure();
        ConfigurationObserver = new MutationObserver(Configure);
        ConfigurationObserver.observe(Root, {
            attributes: true,
            attributeFilter: [
                "data-es-carousel-placement",
                "data-es-carousel-arrow-placement",
                "data-es-carousel-arrows",
                "data-es-carousel-indicators",
                "data-es-carousel-indicator-type",
                "data-es-carousel-caption-style",
                "data-es-carousel-caption-placement",
                "data-es-carousel-opacity-mode",
            ],
        });
        const Viewport = Own(".es-carousel__viewport")[0];
        if (Viewport && "ResizeObserver" in window) {
            PlacementObserver = new ResizeObserver((Entries) => {
                const R = Entries[0]?.contentRect;
                const Size = R ? R.width + "x" + R.height : "";
                if (Size !== LastViewportSize) {
                    LastViewportSize = Size;
                    Configure();
                }
            });
            PlacementObserver.observe(Viewport);
        }
        if (Auto) {
            Toggle.hidden = false;
            Root.addEventListener("pointerenter", Enter);
            Root.addEventListener("pointerleave", Leave);
            Root.addEventListener("focusin", FocusIn);
            Root.addEventListener("focusout", FocusOut);
            document.addEventListener("visibilitychange", Visibility);
            Motion.addEventListener("change", MotionChange);
            if ("IntersectionObserver" in window) {
                Observer = new IntersectionObserver((Entries) => {
                    InView = Entries[0]?.isIntersecting ?? false;
                    Sync();
                });
                Observer.observe(Root);
            }
            Sync();
        }
        const Dispose = () => {
            if (Disposed) return;
            Disposed = true;
            if (Timer !== null) clearTimeout(Timer);
            Observer?.disconnect();
            Controls.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Key);
            ConfigurationObserver?.disconnect();
            PlacementObserver?.disconnect();
            Settings?.removeEventListener("change", SettingChange);
            Settings?.removeEventListener("input", SettingChange);
            PlacementSelect?.removeEventListener("change", ChangePlacement);
            OpacityInput?.removeEventListener("input", ChangeOpacity);
            TypeSelect?.removeEventListener("change", ChangeType);
            if (Auto) {
                Root.removeEventListener("pointerenter", Enter);
                Root.removeEventListener("pointerleave", Leave);
                Root.removeEventListener("focusin", FocusIn);
                Root.removeEventListener("focusout", FocusOut);
                document.removeEventListener("visibilitychange", Visibility);
                Motion.removeEventListener("change", MotionChange);
            }
            for (const [El, Attrs] of Original)
                for (const [Name, Value] of Attrs) {
                    if (Value === null) El.removeAttribute(Name);
                    else El.setAttribute(Name, Value);
                }
            if (Status) {
                if (RichStatus) {
                    TitleOut.textContent = OriginalTitle;
                    DescriptionOut.textContent = OriginalDescription;
                } else Status.textContent = OriginalText;
            }
            if (Toggle) Toggle.textContent = ToggleText;
            for (const [El, Name, Value, Priority] of OriginalStyles)
                Value ? El.style.setProperty(Name, Value, Priority) : El.style.removeProperty(Name);
            RestoreShifts();
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.carousel = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-carousel]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.carousel;
export default Api;
export const init = Api.init;
