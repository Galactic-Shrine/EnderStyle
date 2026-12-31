/*!
 * EnderStyle v1.0.0 Kanban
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
    if (Ns.kanban) return;
    const Instances = new WeakMap(),
        Presentation = new WeakMap(),
        Selector = "[data-es-kanban]",
        Mime = "application/x-enderstyle-kanban";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const Integer = (Value, Fallback) =>
        /^\d+$/.test(Value ?? "") && Number.isSafeInteger(Number(Value)) ? Number(Value) : Fallback;
    /**
     * [EN] Connects task movements and column constraints.
     * [FR] Relie les déplacements de tâches et les contraintes de colonnes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected Kanban board.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Own = (S) => [...Root.querySelectorAll(S)].filter((El) => Owned(Root, El));
        const Status = Own("[data-es-kanban-status]")[0],
            Owner = {},
            Touched = new Set(),
            Homes = new Map();
        let Serial = 0,
            Active = true,
            Moving = false,
            Dragging = null,
            DropColumn = null;
        const Defaults = {
            moved: "{card} moved to {column}.",
            full: "{column} has reached its limit.",
            unavailable: "This move is not available.",
            cancelled: "Move cancelled.",
            reset: "The board was reset.",
        };
        const Msg = (Name, Data = {}) => {
            let TextValue =
                Status?.dataset["esKanban" + Name[0].toUpperCase() + Name.slice(1)] ?? Defaults[Name];
            for (const [K, V] of Object.entries(Data))
                TextValue = TextValue.replaceAll("{" + K + "}", () => String(V));
            return TextValue;
        };
        function Remember(El, Attrs = [], TextValue = false) {
            if (!El) return null;
            let State = Presentation.get(El);
            if (State?.owner !== Owner) {
                State = {
                    owner: Owner,
                    attributes: State?.attributes ?? new Map(),
                    nodes: State?.nodes ?? null,
                };
                Presentation.set(El, State);
            }
            for (const Attr of Attrs)
                if (!State.attributes.has(Attr)) State.attributes.set(Attr, El.getAttribute(Attr));
            if (TextValue && State.nodes === null) State.nodes = [...El.childNodes];
            Touched.add(El);
            return State;
        }
        function Release(El) {
            const State = Presentation.get(El);
            if (State?.owner === Owner) {
                for (const [Attr, Value] of State.attributes)
                    Value === null ? El.removeAttribute(Attr) : El.setAttribute(Attr, Value);
                if (State.nodes !== null) El.replaceChildren(...State.nodes);
                Presentation.delete(El);
            }
            Touched.delete(El);
        }
        function Attribute(El, Attr, Value) {
            if (!El) return;
            Remember(El, [Attr]);
            if (Value === null) {
                if (El.hasAttribute(Attr)) El.removeAttribute(Attr);
            } else if (El.getAttribute(Attr) !== Value) El.setAttribute(Attr, Value);
        }
        function Text(El, Value) {
            if (!El) return;
            Remember(El, [], true);
            if (El.textContent !== Value) El.textContent = Value;
        }
        const Label = (El, Marker) =>
            [...El.querySelectorAll("[data-es-kanban-label]")]
                .find((X) => Owned(Root, X) && X.closest(Marker) === El)
                ?.textContent.trim();
        const ColumnSelector = "[data-es-kanban-column]",
            CardSelector = "[data-es-kanban-card]";
        const Cols = () =>
            Own(ColumnSelector)
                .map((El) => {
                    const List = [...El.querySelectorAll("[data-es-kanban-list]")].find(
                        (X) => Owned(Root, X) && X.closest(ColumnSelector) === El,
                    );
                    return {
                        el: El,
                        list: List,
                        key: El.dataset.esKanbanColumn,
                        max: Integer(El.dataset.esKanbanMax, Infinity),
                    };
                })
                .filter((C) => C.key && C.list);
        const Unique = (Columns, Key) => {
            const Matches = Columns.filter((C) => C.key === Key);
            return Matches.length === 1 ? Matches[0] : null;
        };
        const Cards = (Column) =>
            [...Column.list.children].filter((Card) => Card.matches(CardSelector) && Owned(Root, Card));
        const InCard = (Card, S) =>
            [...Card.querySelectorAll(S)].find((X) => Owned(Root, X) && X.closest(CardSelector) === Card);
        const Field = (Card) => InCard(Card, "select[data-es-kanban-state]:not([multiple])");
        const Handle = (Card) => InCard(Card, "[data-es-kanban-handle]");
        const Current = (Card, Columns = Cols()) => Columns.find((C) => Card.parentElement === C.list);
        const Option = (Select, Key) => [...Select.options].find((O) => O.value === Key);
        const OptionAvailable = (Select, Key) => {
            const O = Option(Select, Key);
            return !!O && !O.disabled && !O.closest("optgroup[disabled],optgroup[hidden]") && !O.hidden;
        };
        const Usable = (Card, Select) =>
            Active &&
            Owned(Root, Card) &&
            Owned(Root, Select) &&
            !Card.hidden &&
            !Card.hasAttribute("data-es-kanban-fixed") &&
            !Select?.matches(":disabled");
        const SameForm = (A, B) => A.list.closest("form") === B.list.closest("form");
        const CardName = (Card) => Label(Card, CardSelector) || Card.dataset.esKanbanCard || "";
        const ColName = (Column) =>
            [...Column.el.querySelectorAll("[data-es-kanban-label]")]
                .find(
                    (X) =>
                        Owned(Root, X) && X.closest(ColumnSelector) === Column.el && !X.closest(CardSelector),
                )
                ?.textContent.trim() || Column.key;
        function Reason(Card, Select, From, To) {
            if (
                !From ||
                !To ||
                !Usable(Card, Select) ||
                !OptionAvailable(Select, To.key) ||
                !SameForm(From, To) ||
                To.list.closest("fieldset[disabled]")
            )
                return "unavailable";
            if (From.list !== To.list && Cards(To).length >= To.max) return "full";
            return "";
        }
        function Announce(Value) {
            if (Active && Status) Text(Status, Value);
        }
        function ClearDrop() {
            if (DropColumn) {
                if (Owned(Root, DropColumn.el)) Attribute(DropColumn.el, "data-es-kanban-drop-target", null);
                else Release(DropColumn.el);
                DropColumn = null;
            }
        }
        function ClearDrag() {
            ClearDrop();
            if (Dragging) {
                if (Owned(Root, Dragging)) Attribute(Dragging, "data-es-kanban-dragging", null);
                else Release(Dragging);
                Dragging = null;
            }
        }
        function Refresh() {
            if (!Active) return;
            const Columns = Cols(),
                LiveCards = new Set();
            for (const Column of Columns) {
                const Rows = Cards(Column);
                Attribute(Column.el, "data-es-kanban-full", Rows.length >= Column.max ? "" : null);
                const Count = [...Column.el.querySelectorAll("[data-es-kanban-count]")].find(
                    (X) =>
                        Owned(Root, X) && X.closest(ColumnSelector) === Column.el && !X.closest(CardSelector),
                );
                if (Count) {
                    Text(
                        Count,
                        String(Rows.length) + (Number.isFinite(Column.max) ? " / " + Column.max : ""),
                    );
                    Attribute(Count, "hidden", null);
                }
                for (const Card of Rows) {
                    LiveCards.add(Card);
                    if (!Homes.has(Card))
                        Homes.set(Card, {
                            order: Serial++,
                        });
                    const Select = Field(Card),
                        Grip = Handle(Card);
                    if (Grip) {
                        const Enabled = !!Select && Usable(Card, Select);
                        Attribute(Grip, "hidden", Enabled ? null : "");
                        Attribute(Grip, "draggable", Enabled ? "true" : "false");
                    }
                }
            }
            for (const Card of Homes.keys()) if (!LiveCards.has(Card)) Homes.delete(Card);
            if (Dragging && !LiveCards.has(Dragging)) ClearDrag();
            for (const Node of [...Touched]) if (!Owned(Root, Node)) Release(Node);
        }
        function Relocate(List, Card) {
            // An atomic DOM move preserves the open native select picker and its
            // focused option on supporting browsers. Older engines retain a fallback.
            if (Card.isConnected && List.isConnected && typeof List.moveBefore === "function") {
                try {
                    List.moveBefore(Card, null);
                    return;
                } catch {
                    /* ordinary append below */
                }
            }
            List.append(Card);
        }
        function RestoreFocus(Previous, Card) {
            if (!Previous || !Card.contains(Previous) || !Previous.isConnected) return;
            const Picker = Previous instanceof HTMLOptionElement ? Previous.closest("select") : null,
                Target = Picker ?? Previous;
            const Restore = () => {
                if (
                    Active &&
                    Owned(Root, Card) &&
                    Card.contains(Target) &&
                    Target.isConnected &&
                    (document.activeElement === document.body ||
                        document.activeElement === document.documentElement)
                )
                    Target.focus({
                        preventScroll: true,
                    });
            };
            Restore();
            // A native picker can finish closing after the input handler returns.
            if (Picker) setTimeout(Restore, 0);
        }
        function RestoreState(Select, From) {
            if (From && Option(Select, From.key)) Select.value = From.key;
        }
        function Move(Card, Destination, Native = false) {
            if (!Active || Moving || !Owned(Root, Card)) return false;
            const Columns = Cols(),
                From = Current(Card, Columns),
                To = Unique(Columns, Destination),
                Select = Field(Card);
            if (!From || !Select) return false;
            if (From.key === Destination && To?.list === From.list) return true;
            const Problem = Reason(Card, Select, From, To);
            if (Problem) {
                RestoreState(Select, From);
                Announce(
                    Msg(
                        Problem,
                        To
                            ? {
                                  column: ColName(To),
                              }
                            : {},
                    ),
                );
                return false;
            }
            const Detail = {
                card: Card,
                from: From.el,
                to: To.el,
                fromState: From.key,
                toState: To.key,
            };
            Moving = true;
            try {
                const Allowed = Card.dispatchEvent(
                    new CustomEvent("enderstyle:kanban-before-move", {
                        bubbles: true,
                        cancelable: true,
                        detail: Detail,
                    }),
                );
                if (!Active || !Root.isConnected || !Owned(Root, Card) || Field(Card) !== Select)
                    return false;
                const Actual = Cols(),
                    Present = Current(Card, Actual),
                    Target = Unique(Actual, Destination);
                if (Present?.list !== From.list || Target?.list !== To.list) return false;
                if (!Allowed) {
                    RestoreState(Select, From);
                    Announce(Msg("cancelled"));
                    return false;
                }
                if (Native && Select.value !== Destination) return false;
                const AfterProblem = Reason(Card, Select, Present, Target);
                if (AfterProblem) {
                    RestoreState(Select, From);
                    Announce(
                        Msg(AfterProblem, {
                            column: ColName(To),
                        }),
                    );
                    return false;
                }
                const Focused = document.activeElement;
                Select.value = Destination;
                Relocate(To.list, Card);
                Refresh();
                RestoreFocus(Focused, Card);
                if (
                    !Active ||
                    !Owned(Root, Card) ||
                    Card.parentElement !== To.list ||
                    Field(Card) !== Select ||
                    Select.value !== Destination
                )
                    return false;
                Announce(
                    Msg("moved", {
                        card: CardName(Card),
                        column: ColName(To),
                    }),
                );
                if (!Native) {
                    Select.dispatchEvent(
                        new Event("input", {
                            bubbles: true,
                        }),
                    );
                    if (
                        !Active ||
                        !Owned(Root, Card) ||
                        Card.parentElement !== To.list ||
                        Field(Card) !== Select ||
                        Select.value !== Destination
                    )
                        return false;
                    Select.dispatchEvent(
                        new Event("change", {
                            bubbles: true,
                        }),
                    );
                }
                if (
                    Active &&
                    Owned(Root, Card) &&
                    Card.parentElement === To.list &&
                    Field(Card) === Select &&
                    Select.value === Destination
                )
                    Root.dispatchEvent(
                        new CustomEvent("enderstyle:kanban-move", {
                            bubbles: true,
                            detail: Detail,
                        }),
                    );
                return true;
            } finally {
                Moving = false;
            }
        }
        function NativeChange(EventValue) {
            if (!Active || Moving || EventValue.defaultPrevented) return;
            const Select = EventValue.target;
            if (
                !(Select instanceof HTMLSelectElement) ||
                !Owned(Root, Select) ||
                !Select.matches("[data-es-kanban-state]")
            )
                return;
            const Card = Select.closest(CardSelector);
            if (Card && Field(Card) === Select) Move(Card, Select.value, true);
        }
        function Dragstart(EventValue) {
            const Grip =
                EventValue.target instanceof Element
                    ? EventValue.target.closest("[data-es-kanban-handle]")
                    : null;
            if (!Active || EventValue.defaultPrevented || !Owned(Root, Grip)) return;
            const Card = Grip.closest(CardSelector),
                Select = Card ? Field(Card) : null;
            if (
                !Card ||
                Handle(Card) !== Grip ||
                !Select ||
                !Usable(Card, Select) ||
                !Current(Card) ||
                !EventValue.dataTransfer
            ) {
                EventValue.preventDefault();
                return;
            }
            ClearDrag();
            try {
                EventValue.dataTransfer.setData(Mime, "move");
                EventValue.dataTransfer.effectAllowed = "move";
            } catch {
                EventValue.preventDefault();
                return;
            }
            Dragging = Card;
            Attribute(Card, "data-es-kanban-dragging", "");
        }
        const Internal = (EventValue) =>
            Active &&
            Dragging &&
            Owned(Root, Dragging) &&
            EventValue.dataTransfer &&
            Array.from(EventValue.dataTransfer.types).includes(Mime);
        function TargetColumn(EventValue) {
            const El =
                EventValue.target instanceof Element ? EventValue.target.closest(ColumnSelector) : null;
            return Owned(Root, El) ? Cols().find((C) => C.el === El) : null;
        }
        function Dragover(EventValue) {
            if (!Internal(EventValue)) return;
            const To = TargetColumn(EventValue),
                From = Current(Dragging),
                Select = Field(Dragging);
            if (!To || !Select || Reason(Dragging, Select, From, To) || To.list === From?.list) {
                ClearDrop();
                return;
            }
            EventValue.preventDefault();
            EventValue.dataTransfer.dropEffect = "move";
            if (DropColumn?.el !== To.el) {
                ClearDrop();
                DropColumn = To;
                Attribute(To.el, "data-es-kanban-drop-target", "");
            }
        }
        function Dragleave(EventValue) {
            if (
                DropColumn &&
                (!EventValue.relatedTarget || !DropColumn.el.contains(EventValue.relatedTarget))
            )
                ClearDrop();
        }
        function Drop(EventValue) {
            if (!Internal(EventValue)) return;
            const To = TargetColumn(EventValue),
                Card = Dragging;
            if (!To) return;
            EventValue.preventDefault();
            ClearDrag();
            Move(Card, To.key);
        }
        function Reconcile(Form = null, ResetValue = false) {
            if (!Active) return;
            const Columns = Cols(),
                All = Columns.flatMap(Cards).sort(
                    (A, B) => (Homes.get(A)?.order ?? 0) - (Homes.get(B)?.order ?? 0),
                );
            const Focused = document.activeElement;
            for (const Card of All) {
                const Select = Field(Card),
                    From = Current(Card, Columns);
                if (!Active || !Select || !From || (Form && Select.form !== Form)) continue;
                const To = Unique(Columns, Select.value);
                // Native defaults are authoritative during reset. Capacity limits apply
                // to user moves, not to an application-provided initial/default state.
                if (!To || !SameForm(From, To)) {
                    RestoreState(Select, From);
                    continue;
                }
                if (ResetValue || To.list !== From.list) Relocate(To.list, Card);
            }
            Refresh();
            if (Focused instanceof HTMLElement) {
                const Card = Focused.closest(CardSelector);
                if (Card && Owned(Root, Card)) RestoreFocus(Focused, Card);
            }
        }
        function Reset(EventValue) {
            const Form = EventValue.target;
            if (
                !(Form instanceof HTMLFormElement) ||
                !Cols()
                    .flatMap(Cards)
                    .some((C) => Field(C)?.form === Form)
            )
                return;
            setTimeout(() => {
                if (Active && !EventValue.defaultPrevented) {
                    Reconcile(Form, true);
                    Announce(Msg("reset"));
                }
            }, 0);
        }
        const Observer = new MutationObserver(() => {
            if (Active) Refresh();
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("input", NativeChange, true);
            Root.removeEventListener("change", NativeChange, true);
            Root.removeEventListener("dragstart", Dragstart);
            Root.removeEventListener("dragover", Dragover);
            Root.removeEventListener("dragleave", Dragleave);
            Root.removeEventListener("drop", Drop);
            document.removeEventListener("dragend", ClearDrag, true);
            document.removeEventListener("reset", Reset, true);
            Dragging = null;
            DropColumn = null;
            for (const El of [...Touched]) Release(El);
            Instances.delete(Root);
        };
        Instances.set(Root, Dispose);
        Root.addEventListener("input", NativeChange, true);
        Root.addEventListener("change", NativeChange, true);
        Root.addEventListener("dragstart", Dragstart);
        Root.addEventListener("dragover", Dragover);
        Root.addEventListener("dragleave", Dragleave);
        Root.addEventListener("drop", Drop);
        document.addEventListener("dragend", ClearDrag, true);
        document.addEventListener("reset", Reset, true);
        if (Status) Remember(Status, [], true);
        Refresh();
        Reconcile();
        Observer.observe(Root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "disabled",
                "hidden",
                "data-es-kanban-fixed",
                "data-es-kanban-max",
                "data-es-kanban-column",
            ],
        });
        for (let Ancestor = Root.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        Dispose.refresh = () => {
            if (Active) {
                Refresh();
                Reconcile();
            }
        };
        return Dispose;
    }
    Ns.kanban = Object.freeze({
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
const Api = globalThis.EnderStyle.kanban;
export default Api;
export const init = Api.init;
