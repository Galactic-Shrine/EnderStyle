/*!
 * EnderStyle v1.0.0 Overlay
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
    if (Ns.overlay) return;
    const Tips = new WeakMap(),
        TooltipBaselines = new WeakMap(),
        Reconciles = new WeakMap(),
        Pops = new WeakMap(),
        Panels = new WeakMap(),
        Opposite = {
            above: "below",
            below: "above",
            left: "right",
            right: "left",
        };
    const PositionProperties = [
        "--es-overlay-x",
        "--es-overlay-y",
        "--es-overlay-max-width",
        "--es-overlay-max-height",
    ];
    function Position(Anchor, Panel, Preferred = "above", Config = Anchor.dataset) {
        const A = Anchor.getBoundingClientRect(),
            Margin = 8;
        const BoundaryId = Config.esOverlayBoundary ?? "";
        const Boundary =
            BoundaryId === "parent"
                ? Anchor.parentElement
                : BoundaryId && BoundaryId !== "viewport"
                  ? document.getElementById(BoundaryId)
                  : null;
        const Viewport = {
            left: 0,
            top: 0,
            right: innerWidth,
            bottom: innerHeight,
        };
        let Bounds = Viewport;
        if (Boundary?.contains(Anchor)) {
            const R = Boundary.getBoundingClientRect();
            const Intersection = {
                left: Math.max(0, R.left),
                top: Math.max(0, R.top),
                right: Math.min(innerWidth, R.right),
                bottom: Math.min(innerHeight, R.bottom),
            };
            if (
                Intersection.right - Intersection.left > 2 * Margin &&
                Intersection.bottom - Intersection.top > 2 * Margin
            )
                Bounds = Intersection;
        }
        if (Bounds !== Viewport) {
            Panel.style.setProperty(
                "--es-overlay-max-width",
                Math.max(1, Bounds.right - Bounds.left - 2 * Margin) + "px",
            );
            Panel.style.setProperty(
                "--es-overlay-max-height",
                Math.max(1, Bounds.bottom - Bounds.top - 2 * Margin) + "px",
            );
        } else {
            Panel.style.removeProperty("--es-overlay-max-width");
            Panel.style.removeProperty("--es-overlay-max-height");
        }
        const P = Panel.getBoundingClientRect(),
            W = P.width,
            H = P.height;
        const GapValue = Number(Config.esOverlayOffset ?? 0);
        const Gap = Number.isFinite(GapValue) ? Math.max(0, Math.min(64, GapValue)) : 0;
        const Alignment = ["start", "end"].includes(Config.esOverlayAlign) ? Config.esOverlayAlign : "center";
        const Side = Object.hasOwn(Opposite, Preferred) ? Preferred : "above";
        const Space = {
            above: A.top - Bounds.top - Margin - Gap,
            below: Bounds.bottom - A.bottom - Margin - Gap,
            left: A.left - Bounds.left - Margin - Gap,
            right: Bounds.right - A.right - Margin - Gap,
        };
        const Order = [
            Side,
            Opposite[Side],
            ...Object.keys(Opposite).filter((XValue) => XValue !== Side && XValue !== Opposite[Side]),
        ];
        const Vertical = (XValue) => XValue === "above" || XValue === "below";
        const Chosen =
            Order.find((XValue) => Space[XValue] >= (Vertical(XValue) ? H : W)) ??
            Order.reduce((XValue, YValue) => (Space[XValue] > Space[YValue] ? XValue : YValue));
        const Rtl = getComputedStyle(Anchor).direction === "rtl";
        const AlignX =
            Alignment === "center"
                ? A.left + (A.width - W) / 2
                : (Alignment === "start") !== Rtl
                  ? A.left
                  : A.right - W;
        const AlignY =
            Alignment === "center"
                ? A.top + (A.height - H) / 2
                : Alignment === "start"
                  ? A.top
                  : A.bottom - H;
        let X = Vertical(Chosen) ? AlignX : Chosen === "left" ? A.left - W - Gap : A.right + Gap;
        let Y = Vertical(Chosen) ? (Chosen === "above" ? A.top - H - Gap : A.bottom + Gap) : AlignY;
        X = Math.max(Bounds.left + Margin, Math.min(X, Bounds.right - W - Margin));
        Y = Math.max(Bounds.top + Margin, Math.min(Y, Bounds.bottom - H - Margin));
        Panel.style.setProperty("--es-overlay-x", X + "px");
        Panel.style.setProperty("--es-overlay-y", Y + "px");
        Panel.dataset.esOverlayPlacement = Chosen;
        Panel.setAttribute("data-es-overlay-positioned", "");
    }
    function RestoreAttributes(Element, Names) {
        const Values = Names.map((Name) => [Name, Element.getAttribute(Name)]);
        return () => {
            for (const [Name, Value] of Values) {
                if (Value === null) Element.removeAttribute(Name);
                else if (Element.getAttribute(Name) !== Value) Element.setAttribute(Name, Value);
            }
        };
    }
    function RestorePosition(Panel) {
        const Attrs = RestoreAttributes(Panel, ["data-es-overlay-positioned", "data-es-overlay-placement"]);
        const Values = PositionProperties.map((Name) => [
            Name,
            Panel.style.getPropertyValue(Name),
            Panel.style.getPropertyPriority(Name),
        ]);
        return () => {
            for (const [Name, Value, Priority] of Values) {
                if (Value) Panel.style.setProperty(Name, Value, Priority);
                else Panel.style.removeProperty(Name);
            }
            Attrs();
        };
    }
    /**
     * [EN] Connects tooltip and popover placement and lifecycle.
     * [FR] Relie le placement et le cycle de vie des infobulles et popovers.
     */
    function InitTooltip(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected tooltip element.");
        if (Tips.has(Root)) return Tips.get(Root);
        const Target = Root.querySelector(":scope > [data-es-tooltip-target]"),
            Tip = Root.querySelector(':scope > [role="tooltip"]');
        if (!Target || !Tip || !Tip.id) return () => {};
        let Baseline = TooltipBaselines.get(Root);
        if (!Baseline || Baseline.target !== Target || Baseline.tip !== Tip) {
            Baseline = {
                target: Target,
                tip: Tip,
                description: Target.getAttribute("aria-describedby"),
                popover: Tip.getAttribute("popover"),
                wasOpen: typeof Tip.showPopover === "function" && Tip.matches(":popover-open"),
                restoreRoot: RestoreAttributes(Root, ["data-es-tooltip-ready", "data-es-tooltip-open"]),
                restoreTarget: RestoreAttributes(Target, ["aria-describedby"]),
                restorePosition: RestorePosition(Tip),
            };
            TooltipBaselines.set(Root, Baseline);
        }
        const Ids = (Baseline.description ?? "").split(/\s+/).filter(Boolean);
        if (!Ids.includes(Tip.id)) Target.setAttribute("aria-describedby", [...Ids, Tip.id].join(" "));
        let Hovered = false,
            Focused = false,
            Suppressed = false,
            Manual = typeof Tip.showPopover === "function",
            Transition = null,
            Queued = false,
            LeaveTimer = null;
        const Active = () => Tips.get(Root) === Dispose;
        const Owns = () => Active() && Target.parentElement === Root && Tip.parentElement === Root;
        const NativeOpen = () => typeof Tip.showPopover === "function" && Tip.matches(":popover-open");
        const WantsOpen = () => !Suppressed && (Hovered || Focused);
        const Begin = (Kind) => {
            Transition = Kind;
            Baseline.nativeOwner = Dispose;
        };
        const End = () => {
            Transition = null;
            if (Baseline.nativeOwner === Dispose) Baseline.nativeOwner = null;
        };
        const DeferSync = () => {
            if (!Queued) {
                Queued = true;
                queueMicrotask(() => {
                    Queued = false;
                    if (Owns()) Sync();
                });
            }
        };
        const Place = () => {
            if (Owns() && Root.hasAttribute("data-es-tooltip-open") && (!Manual || NativeOpen()))
                Position(Target, Tip, Root.dataset.esTooltipDirection || "above", Root.dataset);
        };
        function ReconcileReplacement() {
            const Current = Tips.get(Root);
            if (!Current || Current === Dispose) return;
            queueMicrotask(() => {
                if (Tips.get(Root) === Current) Reconciles.get(Current)?.();
            });
        }
        // Native beforetoggle is synchronous. Keep the original baseline available
        // until the in-flight native operation returns; a replacement initialized
        // by a listener must not snapshot old runtime state or inherit its opening.
        function FinishDisposed() {
            if (Active() || Transition || Baseline.nativeOwner) return;
            if (Tips.has(Root)) {
                ReconcileReplacement();
                return;
            }
            if (TooltipBaselines.get(Root) !== Baseline) return;
            if (Tip.parentElement === Root) {
                if (NativeOpen() && !Baseline.wasOpen) {
                    Begin("hide");
                    try {
                        Tip.hidePopover();
                    } catch {
                    } finally {
                        End();
                    }
                    if (Tips.has(Root)) {
                        ReconcileReplacement();
                        return;
                    }
                }
                Begin("attribute");
                try {
                    if (Baseline.popover === null) Tip.removeAttribute("popover");
                    else if (Tip.getAttribute("popover") !== Baseline.popover)
                        Tip.setAttribute("popover", Baseline.popover);
                } finally {
                    End();
                }
            }
            if (Tips.has(Root)) {
                ReconcileReplacement();
                return;
            }
            if (TooltipBaselines.get(Root) === Baseline) TooltipBaselines.delete(Root);
        }
        function Hide() {
            if (!Owns()) return;
            if (Baseline.nativeOwner) {
                DeferSync();
                return;
            }
            if (Manual && NativeOpen()) {
                Begin("hide");
                try {
                    Tip.hidePopover();
                } catch {
                } finally {
                    End();
                }
                if (!Active()) {
                    FinishDisposed();
                    return;
                }
                if (!Owns()) {
                    Dispose();
                    return;
                }
            }
            Root.removeAttribute("data-es-tooltip-open");
            Baseline.restorePosition();
        }
        function PrepareManual() {
            if (!Owns() || !Manual || Tip.getAttribute("popover") === "manual") return;
            if (Baseline.nativeOwner) {
                queueMicrotask(PrepareManual);
                return;
            }
            Begin("attribute");
            try {
                Tip.setAttribute("popover", "manual");
            } finally {
                End();
            }
            if (!Active()) FinishDisposed();
        }
        function Sync() {
            if (!Owns()) return;
            // A replacement may receive a new focus/hover event from an application
            // inside the old beforetoggle. Defer that legitimate request until the
            // native operation completes instead of canceling the replacement's event.
            if (Baseline.nativeOwner) {
                DeferSync();
                return;
            }
            PrepareManual();
            if (!Owns()) return;
            if (!Hovered && !Focused) {
                Suppressed = false;
                Hide();
                return;
            }
            if (Suppressed) {
                Hide();
                return;
            }
            Root.setAttribute("data-es-tooltip-open", "");
            if (Manual && !NativeOpen()) {
                // Register the guard at the last possible moment, after existing
                // application listeners: a canceled or obsolete opening stays closed.
                const Guard = (E) => {
                    if (E.newState === "open" && !Owns()) E.preventDefault();
                };
                Tip.addEventListener("beforetoggle", Guard);
                Begin("show");
                try {
                    Tip.showPopover();
                } catch {
                    if (Owns()) {
                        Manual = false;
                        Tip.removeAttribute("popover");
                    }
                } finally {
                    End();
                    Tip.removeEventListener("beforetoggle", Guard);
                }
                if (!Active()) {
                    FinishDisposed();
                    return;
                }
                if (!Owns()) {
                    Dispose();
                    return;
                }
                if (Manual && !NativeOpen()) {
                    Root.removeAttribute("data-es-tooltip-open");
                    Baseline.restorePosition();
                    return;
                }
            }
            Place();
        }
        const Enter = (E) => {
                if (E.pointerType === "touch" || !Owns()) return;
                clearTimeout(LeaveTimer);
                LeaveTimer = null;
                Hovered = true;
                Sync();
            },
            Leave = () => {
                clearTimeout(LeaveTimer);
                const Gap = Number(Root.dataset.esOverlayOffset ?? 0);
                if (Number.isFinite(Gap) && Gap > 0) {
                    LeaveTimer = setTimeout(() => {
                        LeaveTimer = null;
                        if (Owns()) {
                            Hovered = false;
                            Sync();
                        }
                    }, 180);
                } else {
                    Hovered = false;
                    Sync();
                }
            },
            Focus = () => {
                Focused = true;
                Sync();
            },
            Blur = (E) => {
                if (!Root.contains(E.relatedTarget)) {
                    Focused = false;
                    Sync();
                }
            },
            Escape = (E) => {
                if (E.key === "Escape" && Owns() && Root.hasAttribute("data-es-tooltip-open")) {
                    Suppressed = true;
                    Hide();
                }
            };
        const Dispose = () => {
            if (!Active()) return;
            clearTimeout(LeaveTimer);
            Root.removeEventListener("pointerenter", Enter);
            Root.removeEventListener("pointerleave", Leave);
            Root.removeEventListener("focusin", Focus);
            Root.removeEventListener("focusout", Blur);
            document.removeEventListener("keydown", Escape);
            window.removeEventListener("resize", Place);
            window.removeEventListener("scroll", Place, true);
            Tips.delete(Root);
            Baseline.restoreRoot();
            if (Target.parentElement === Root) Baseline.restoreTarget();
            if (Tip.parentElement === Root) Baseline.restorePosition();
            FinishDisposed();
        };
        Tips.set(Root, Dispose);
        Reconciles.set(Dispose, () => {
            if (!Owns()) return;
            if ((NativeOpen() && !WantsOpen()) || (!NativeOpen() && WantsOpen())) Sync();
            else if (NativeOpen() && WantsOpen()) Place();
        });
        Root.setAttribute("data-es-tooltip-ready", "");
        Root.addEventListener("pointerenter", Enter);
        Root.addEventListener("pointerleave", Leave);
        Root.addEventListener("focusin", Focus);
        Root.addEventListener("focusout", Blur);
        document.addEventListener("keydown", Escape);
        window.addEventListener("resize", Place);
        window.addEventListener("scroll", Place, {
            capture: true,
            passive: true,
        });
        PrepareManual();
        return Dispose;
    }
    // One native popover may have several invokers. Position it once, using
    // the actual opening source (with a click fallback for older native engines).
    /**
     * [EN] Connects tooltip and popover placement and lifecycle.
     * [FR] Relie le placement et le cycle de vie des infobulles et popovers.
     */
    function InitPopover(Trigger) {
        if (!(Trigger instanceof HTMLButtonElement)) throw new TypeError("Expected popover button.");
        if (Pops.has(Trigger)) return Pops.get(Trigger);
        const Panel = Trigger.popoverTargetElement;
        if (!Panel || typeof Panel.showPopover !== "function") return () => {};
        let State = Panels.get(Panel);
        if (!State) {
            const Invokers = new Set();
            const Restore = RestorePosition(Panel);
            let Anchor = null,
                Pending = null,
                Sequence = 0;
            const Valid = (El) => Invokers.has(El) && El.isConnected && El.popoverTargetElement === Panel;
            const First = () => [...Invokers].find(Valid) ?? null;
            const Resolve = (Source) =>
                Valid(Source)
                    ? Source
                    : Valid(Pending)
                      ? Pending
                      : Valid(document.activeElement)
                        ? document.activeElement
                        : First();
            const Place = () => {
                if (Panel.matches(":popover-open") && Valid(Anchor))
                    Position(Anchor, Panel, Anchor.dataset.esPopoverDirection || "below");
            };
            const Before = (E) => {
                if (E.newState === "open") Anchor = Resolve(E.source);
                Pending = null;
            };
            const Sync = (E) => {
                if (Panel.matches(":popover-open")) {
                    if (Valid(E?.source)) Anchor = E.source;
                    else if (!Valid(Anchor)) Anchor = Resolve(null);
                    Place();
                } else {
                    Restore();
                    Anchor = null;
                    Pending = null;
                }
            };
            const Note = (Invoker) => {
                Pending = Invoker;
                const Current = ++Sequence;
                setTimeout(() => {
                    if (Current === Sequence) Pending = null;
                }, 0);
            };
            Panel.addEventListener("beforetoggle", Before);
            Panel.addEventListener("toggle", Sync);
            window.addEventListener("resize", Place);
            window.addEventListener("scroll", Place, {
                capture: true,
                passive: true,
            });
            State = {
                add(Invoker) {
                    Invokers.add(Invoker);
                    if (Panel.matches(":popover-open") && !Valid(Anchor)) {
                        Anchor = Resolve(null);
                        Place();
                    }
                },
                note: Note,
                remove(Invoker) {
                    Invokers.delete(Invoker);
                    if (Pending === Invoker) Pending = null;
                    if (!Invokers.size) {
                        Panel.removeEventListener("beforetoggle", Before);
                        Panel.removeEventListener("toggle", Sync);
                        window.removeEventListener("resize", Place);
                        window.removeEventListener("scroll", Place, true);
                        Restore();
                        Panels.delete(Panel);
                        Anchor = null;
                    } else if (Anchor === Invoker) {
                        Anchor = First();
                        if (Anchor) Place();
                        else Restore();
                    }
                },
            };
            Panels.set(Panel, State);
        }
        const Click = () => State.note(Trigger);
        Trigger.addEventListener("click", Click);
        State.add(Trigger);
        const Dispose = () => {
            if (Pops.get(Trigger) !== Dispose) return;
            Trigger.removeEventListener("click", Click);
            State.remove(Trigger);
            Pops.delete(Trigger);
        };
        Pops.set(Trigger, Dispose);
        return Dispose;
    }
    Ns.overlay = Object.freeze({
        initTooltip: InitTooltip,
        initPopover: InitPopover,
    });
    const Boot = () => {
        document.querySelectorAll("[data-es-tooltip]").forEach(InitTooltip);
        document.querySelectorAll("button[data-es-popover]").forEach(InitPopover);
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.overlay;
export default Api;
export const initTooltip = Api.initTooltip;
export const initPopover = Api.initPopover;
