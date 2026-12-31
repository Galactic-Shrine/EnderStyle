/*!
 * EnderStyle v1.0.0 Reorder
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
    if (Ns.reorder) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects reordering controls and item positions.
     * [FR] Relie les contrôles de réorganisation et les positions des éléments.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected reorder root.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Owned = (E) => E.closest("[data-es-reorder]") === Root;
        const List = [...Root.querySelectorAll("[data-es-reorder-list]")].find(Owned),
            Status = [...Root.querySelectorAll("[data-es-reorder-status]")].find(Owned);
        if (!List) return () => {};
        const Previous = new Map(),
            InitialStatus = Status?.textContent;
        let Active = true,
            Moving = false;
        const Rows = () => [...List.children].filter((E) => E.matches("[data-es-reorder-item]") && Owned(E));
        const OwnRow = (Row, Selector) =>
            [...Row.querySelectorAll(Selector)].find(
                (E) => Owned(E) && E.closest("[data-es-reorder-item]") === Row,
            );
        const Label = (Row) =>
            OwnRow(Row, "[data-es-reorder-label]")?.textContent?.trim() ||
            Row.dataset.esReorderItem ||
            Row.id;
        function Button(Row, Dir) {
            return OwnRow(Row, "button[type=button][data-es-reorder-" + Dir + "]");
        }
        const Rank = (Row) => OwnRow(Row, "input[type=number][data-es-reorder-rank]");
        function Remember(E) {
            if (!E || Previous.has(E)) return;
            const Snapshot = {
                hidden: E.hidden,
                disabled: E.disabled,
                text: E.textContent,
            };
            if (E instanceof HTMLInputElement) {
                Snapshot.value = E.value;
                Snapshot.attrs = ["min", "max", "step", "value"].map((Name) => [Name, E.getAttribute(Name)]);
            }
            Previous.set(E, Snapshot);
        }
        function CanStep(All, I, Dir) {
            const Row = All[I],
                Other = All[I + Dir];
            return (
                !!Row &&
                !!Other &&
                !Row.hidden &&
                !Other.hidden &&
                !Row.hasAttribute("data-es-reorder-fixed") &&
                !Other.hasAttribute("data-es-reorder-fixed") &&
                (Dir < 0 ? Row.previousElementSibling : Row.nextElementSibling) === Other
            );
        }
        function CanMove(Row, Dir) {
            const All = Rows();
            return CanStep(All, All.indexOf(Row), Dir);
        }
        function Limits(Row, All = Rows()) {
            const I = All.indexOf(Row);
            let Min = I,
                Max = I;
            // The boundaries match the arrow controls: hidden/fixed rows and unrelated
            // siblings cannot be crossed, and the rank is the absolute list position.
            while (Min > 0 && CanStep(All, Min, -1)) Min--;
            while (Max < All.length - 1 && CanStep(All, Max, 1)) Max++;
            return {
                min: Min + 1,
                max: Max + 1,
            };
        }
        function Refresh() {
            if (!Active) return;
            const All = Rows(),
                Bounds = [];
            // Determine contiguous movable segments once for the full refresh.
            let First = 0;
            for (let I = 0; I < All.length; I++)
                if (!CanStep(All, I, 1)) {
                    const Range = {
                        min: First + 1,
                        max: I + 1,
                    };
                    for (let J = First; J <= I; J++) Bounds[J] = Range;
                    First = I + 1;
                }
            All.forEach((Row, I) => {
                const Pos = OwnRow(Row, "[data-es-reorder-position]");
                if (Pos) {
                    Remember(Pos);
                    Pos.textContent = String(I + 1);
                    Pos.hidden = false;
                }
                const Field = Rank(Row);
                if (Field) {
                    Remember(Field);
                    const { min: Min, max: Max } = Bounds[I];
                    Field.min = String(Min);
                    Field.max = String(Max);
                    Field.step = "1";
                    // Rank describes the current DOM order, including after native form reset.
                    Field.defaultValue = String(I + 1);
                    Field.value = String(I + 1);
                    Field.hidden = false;
                    Field.disabled = Previous.get(Field).disabled || Min === Max;
                }
                for (const [Name, Dir] of [
                    ["up", -1],
                    ["down", 1],
                ]) {
                    const B = Button(Row, Name);
                    if (B) {
                        Remember(B);
                        B.hidden = false;
                        B.disabled = Previous.get(B).disabled || !CanStep(All, I, Dir);
                    }
                }
            });
        }
        function Relocate(Row, Element, Before, Dir, From) {
            if (Moving || !Active) return false;
            const Doc = Root.ownerDocument,
                Focus = Doc.activeElement;
            Moving = true;
            try {
                if (List.isConnected && typeof List.moveBefore === "function")
                    List.moveBefore(Element, Before);
                else List.insertBefore(Element, Before);
                if (!Active) return true;
                Refresh();
                const All = Rows(),
                    Index = All.indexOf(Row),
                    Current = Doc.activeElement;
                if (
                    From &&
                    Row.contains(Focus) &&
                    (Current === Focus || Current === Doc.body || Current === Doc.documentElement)
                ) {
                    if (Focus.matches(":disabled")) {
                        const Alternative = Button(Row, Dir < 0 ? "down" : "up");
                        (Alternative && !Alternative.matches(":disabled") ? Alternative : Row).focus({
                            preventScroll: true,
                        });
                    } else
                        Focus.focus({
                            preventScroll: true,
                        });
                }
                if (Status)
                    Status.textContent = (
                        Status.dataset.esReorderMessage ?? "{label} — {position} / {total}"
                    ).replace(
                        /\{(label|position|total)\}/g,
                        (_, K) =>
                            ({
                                label: Label(Row),
                                position: Index + 1,
                                total: All.length,
                            })[K],
                    );
                Root.dispatchEvent(
                    new CustomEvent("es:reorder-change", {
                        bubbles: true,
                        detail: {
                            order: All.map((E) => E.dataset.esReorderItem || E.id),
                            index: Index,
                            item: Row,
                        },
                    }),
                );
                return true;
            } finally {
                Moving = false;
            }
        }
        function Move(Row, Dir, From) {
            if (!CanMove(Row, Dir)) return false;
            const Other = Dir < 0 ? Row.previousElementSibling : Row.nextElementSibling;
            // Preserve the established adjacent movement, including focus behaviour.
            return Relocate(Row, Dir < 0 ? Row : Other, Dir < 0 ? Other : Row, Dir, From);
        }
        function CommitRank(Field) {
            if (Moving || !Active || !Owned(Field) || Field.matches(":disabled")) return;
            const Row = Field.closest("[data-es-reorder-item]"),
                All = Rows(),
                I = All.indexOf(Row);
            if (I < 0 || Row.parentElement !== List || Rank(Row) !== Field) return;
            const Value = Field.valueAsNumber,
                { min: Min, max: Max } = Limits(Row, All);
            if (!Number.isInteger(Value) || Value < Min || Value > Max) {
                // Keep the old order and restore the truthful rank, with localized feedback.
                Field.value = String(I + 1);
                if (Status)
                    Status.textContent = (
                        Status.dataset.esReorderInvalidMessage ?? "{label} — {min}–{max}"
                    ).replace(
                        /\{(label|min|max)\}/g,
                        (_, K) =>
                            ({
                                label: Label(Row),
                                min: Min,
                                max: Max,
                            })[K],
                    );
                return;
            }
            if (Value === I + 1) {
                Field.value = String(I + 1);
                return;
            }
            const Target = All[Value - 1],
                Dir = Value < I + 1 ? -1 : 1;
            Relocate(Row, Row, Dir < 0 ? Target : Target.nextElementSibling, Dir, Field);
        }
        const Change = (Event) => {
            const Field = Event.target;
            if (
                Field instanceof HTMLInputElement &&
                Field.matches("input[type=number][data-es-reorder-rank]")
            )
                CommitRank(Field);
        };
        function Click(Event) {
            const B = Event.target.closest(
                "button[type=button][data-es-reorder-up],button[type=button][data-es-reorder-down]",
            );
            if (!B || !Owned(B) || B.matches(":disabled")) return;
            const Row = B.closest("[data-es-reorder-item]");
            if (!Row || Row.parentElement !== List) return;
            Move(Row, B.hasAttribute("data-es-reorder-up") ? -1 : 1, B);
        }
        function Key(Event) {
            if (
                !Event.defaultPrevented &&
                Event.key === "Enter" &&
                Event.target instanceof HTMLInputElement &&
                Event.target.matches("input[type=number][data-es-reorder-rank]") &&
                Owned(Event.target)
            ) {
                Event.preventDefault();
                CommitRank(Event.target);
                return;
            }
            if (
                Event.defaultPrevented ||
                !Event.altKey ||
                Event.ctrlKey ||
                Event.metaKey ||
                Event.shiftKey ||
                !["ArrowUp", "ArrowDown"].includes(Event.key)
            )
                return;
            if (Event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])"))
                return;
            const Row = Event.target.closest("[data-es-reorder-item]");
            if (Row && Row.parentElement === List && Owned(Row)) {
                const Dir = Event.key === "ArrowUp" ? -1 : 1,
                    Control = Button(Row, Dir < 0 ? "up" : "down");
                if (!Control?.matches(":disabled") && Move(Row, Dir, Event.target)) Event.preventDefault();
            }
        }
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Key);
        Root.addEventListener("change", Change);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Key);
            Root.removeEventListener("change", Change);
            Previous.forEach((V, E) => {
                E.hidden = V.hidden;
                if (E instanceof HTMLInputElement) {
                    E.disabled = V.disabled;
                    V.attrs.forEach(([Name, Value]) =>
                        Value === null ? E.removeAttribute(Name) : E.setAttribute(Name, Value),
                    );
                    E.value = V.value;
                } else if (E instanceof HTMLButtonElement) E.disabled = V.disabled;
                else E.textContent = V.text;
            });
            if (Status) Status.textContent = InitialStatus;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.reorder = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-reorder]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.reorder;
export default Api;
export const init = Api.init;
