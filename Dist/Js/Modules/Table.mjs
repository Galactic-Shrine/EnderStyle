/*!
 * EnderStyle v1.0.0 Table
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
    if (Ns.table) return;
    const Initialized = new WeakMap(),
        Types = new Set(["text", "number", "date"]);
    function Value(Cell, Type) {
        const Raw = (Cell.getAttribute("data-es-sort-value") ?? Cell.textContent).trim();
        if (!Raw) return null;
        if (Type === "text") return Raw;
        if (Type === "number")
            return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(Raw) && Number.isFinite(Number(Raw))
                ? Number(Raw)
                : null;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(Raw)) return null;
        const DateValue = Date.parse(Raw + "T00:00:00Z");
        return Number.isFinite(DateValue) && new Date(DateValue).toISOString().slice(0, 10) === Raw
            ? DateValue
            : null;
    }
    /**
     * [EN] Connects sorting and configurable table interactions.
     * [FR] Relie le tri et les interactions configurables des tableaux.
     */
    function Init(Table) {
        if (!(Table instanceof HTMLTableElement)) throw new TypeError("Expected table element.");
        if (Initialized.has(Table)) return Initialized.get(Table);
        if (Table.tHead?.rows.length !== 1 || !Table.tBodies.length) return () => {};
        const Headers = [...Table.tHead.rows[0].cells];
        const SimpleRow = (Row) =>
            Row.cells.length === Headers.length &&
            [...Row.cells].every((C) => C.colSpan === 1 && C.rowSpan === 1);
        const Eligible = () =>
            Table.tHead?.rows.length === 1 &&
            SimpleRow(Table.tHead.rows[0]) &&
            Table.tBodies.length > 0 &&
            [...Table.tBodies].every((Body) => [...Body.rows].every(SimpleRow));
        if (!SimpleRow(Table.tHead.rows[0]) || !Eligible()) return () => {};
        let Collator;
        try {
            Collator = new Intl.Collator(document.documentElement.lang || undefined, {
                sensitivity: "base",
                numeric: true,
            });
        } catch {
            Collator = new Intl.Collator(undefined, {
                sensitivity: "base",
                numeric: true,
            });
        }
        let Active = null,
            Direction = 1;
        const Controls = [],
            OriginalReady = Table.getAttribute("data-es-table-ready");
        const Current = () => Initialized.get(Table) === Dispose;
        function Sort(Control, Event) {
            // Resolve the current header rather than a stale numeric index.
            const ColumnIndex = Control.header.cellIndex,
                Type = Control.header.dataset.esSortType;
            if (
                Event.defaultPrevented ||
                !Current() ||
                !Table.isConnected ||
                !Eligible() ||
                ColumnIndex < 0 ||
                !Types.has(Type) ||
                Control.header.parentElement !== Table.tHead.rows[0] ||
                Control.button.parentElement !== Control.header ||
                Control.button.matches(":disabled") ||
                Control.button.closest('[hidden],[inert],[aria-disabled="true"]') ||
                (Table.hasAttribute("data-es-table-columns-active") &&
                    Control.header.hasAttribute("data-es-table-column-hidden"))
            )
                return;
            Direction = Active === Control ? -Direction : 1;
            Active = Control;
            const Doc = Table.ownerDocument,
                Focused = Table.contains(Doc.activeElement) ? Doc.activeElement : null;
            const Selection =
                Focused && typeof Focused.selectionStart === "number"
                    ? [Focused.selectionStart, Focused.selectionEnd, Focused.selectionDirection]
                    : null;
            for (const Body of Table.tBodies) {
                const Entries = [...Body.rows].map((Row, Index) => ({
                    row: Row,
                    index: Index,
                    key: Value(Row.cells[ColumnIndex], Type),
                }));
                Entries.sort((A, B) => {
                    if (A.key === null || B.key === null)
                        return A.key === B.key ? A.index - B.index : A.key === null ? 1 : -1;
                    const Cmp =
                        Type === "text"
                            ? Collator.compare(A.key, B.key)
                            : A.key > B.key
                              ? 1
                              : A.key < B.key
                                ? -1
                                : 0;
                    return Cmp ? Cmp * Direction : A.index - B.index;
                });
                // Move only rows that actually change position. Native moveBefore preserves
                // focus and element state; older engines keep the original nodes as well.
                for (let I = 0; I < Entries.length; I++) {
                    const Row = Entries[I].row,
                        At = Body.rows[I] ?? null;
                    if (!Current()) return;
                    if (Row === At) continue;
                    if (Body.isConnected && typeof Body.moveBefore === "function") Body.moveBefore(Row, At);
                    else Body.insertBefore(Row, At);
                }
            }
            // On older engines, moving a focused row can reset focus to the document.
            // Never override a different control selected intentionally by application code.
            if (!Current()) return;
            if (
                Focused?.isConnected &&
                Table.contains(Focused) &&
                (Doc.activeElement === Doc.body || Doc.activeElement === Doc.documentElement) &&
                !Focused.matches(":disabled") &&
                !Focused.closest("[hidden],[inert]")
            ) {
                Focused.focus({
                    preventScroll: true,
                });
                if (Selection && Doc.activeElement === Focused) Focused.setSelectionRange(...Selection);
            }
            if (!Current()) return;
            for (const C of Controls) {
                if (C.header.parentElement === Table.tHead?.rows[0] && C.button.parentElement === C.header) {
                    C.header.removeAttribute("aria-sort");
                    C.button.removeAttribute("data-es-sort-direction");
                }
            }
            Control.header.setAttribute("aria-sort", Direction === 1 ? "ascending" : "descending");
            Control.button.dataset.esSortDirection = Direction === 1 ? "ascending" : "descending";
        }
        Headers.forEach((Header, Index) => {
            const Type = Header.dataset.esSortType;
            if (
                Header.tagName !== "TH" ||
                !Types.has(Type) ||
                !Header.textContent.trim() ||
                Header.querySelector("a,button,input,select,textarea,[tabindex],[contenteditable]")
            )
                return;
            const Original = [...Header.childNodes],
                Prior = Header.getAttribute("aria-sort");
            const Button = document.createElement("button");
            Button.type = "button";
            Button.className = "es-table__sort";
            const Indicator = document.createElement("span");
            Indicator.className = "es-table__sort-indicator";
            Indicator.setAttribute("aria-hidden", "true");
            Button.append(...Original, Indicator);
            Header.replaceChildren(Button);
            Header.removeAttribute("aria-sort");
            const Control = {
                header: Header,
                button: Button,
                indicator: Indicator,
                prior: Prior,
            };
            const Handler = (Event) => Sort(Control, Event);
            Control.handler = Handler;
            Button.addEventListener("click", Handler);
            Controls.push(Control);
        });
        if (!Controls.length) return () => {};
        Table.setAttribute("data-es-table-ready", "");
        let WasConnected = Table.isConnected;
        const Lifecycle = new MutationObserver(() => {
            if (!Table.isConnected && WasConnected) Dispose();
            else if (Table.isConnected) WasConnected = true;
        });
        const Dispose = () => {
            if (!Current()) return;
            Initialized.delete(Table);
            Lifecycle.disconnect();
            for (const C of Controls) {
                C.button.removeEventListener("click", C.handler);
                // Keep author edits and adjacent nodes, and never reconstruct replaced content.
                if (C.button.parentElement === C.header) {
                    C.button.replaceWith(...[...C.button.childNodes].filter((N) => N !== C.indicator));
                    if (C.prior === null) C.header.removeAttribute("aria-sort");
                    else C.header.setAttribute("aria-sort", C.prior);
                }
            }
            OriginalReady === null
                ? Table.removeAttribute("data-es-table-ready")
                : Table.setAttribute("data-es-table-ready", OriginalReady);
        };
        Initialized.set(Table, Dispose);
        Lifecycle.observe(document.documentElement, {
            childList: true,
            subtree: true,
        });
        return Dispose;
    }
    // Optional native column visibility; independent of sorting, no data is removed.
    const ColumnInstances = new WeakMap(),
        ColumnTables = new WeakMap(),
        ColumnCells = new WeakMap();
    const HiddenAttribute = "data-es-table-column-hidden",
        ActiveAttribute = "data-es-table-columns-active";
    /**
     * [EN] Connects sorting and configurable table interactions.
     * [FR] Relie le tri et les interactions configurables des tableaux.
     */
    function InitColumns(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected column visibility container.");
        if (ColumnInstances.has(Root)) return ColumnInstances.get(Root);
        const Table = document.getElementById(Root.dataset.esTableColumns ?? "");
        const Panel = Root.querySelector(":scope > [data-es-table-column-controls]");
        if (
            !(Table instanceof HTMLTableElement) ||
            !Root.contains(Table) ||
            !(Panel instanceof HTMLFieldSetElement) ||
            ColumnTables.has(Table)
        )
            return () => {};
        const Toggles = [...Panel.querySelectorAll("input[type=checkbox][data-es-table-column-toggle]")];
        const Headers = [...(Table.tHead?.rows[0]?.cells ?? [])];
        const Mapping = new Map();
        for (const Input of Toggles) {
            const Key = Input.dataset.esTableColumnToggle,
                Index = Headers.findIndex((H) => H.dataset.esTableColumn === Key);
            if (
                !Key ||
                Index < 0 ||
                Mapping.has(Index) ||
                Headers.filter((H) => H.dataset.esTableColumn === Key).length !== 1
            )
                return () => {};
            Mapping.set(Index, Input);
        }
        // A visible, non-toggleable identity column must always remain available.
        const Fixed = Headers.filter((Header, Index) => !Mapping.has(Index) && !Header.hidden);
        if (!Mapping.size || !Fixed.length) return () => {};
        const Valid = () =>
            Table.tHead?.rows.length === 1 &&
            Headers.every((H, I) => H === Table.tHead.rows[0].cells[I]) &&
            Table.tBodies.length > 0 &&
            Root.contains(Table) &&
            Root.contains(Panel) &&
            Toggles.every(
                (Input) => Panel.contains(Input) && Input.closest("[data-es-table-columns]") === Root,
            ) &&
            !Table.querySelector(":scope > colgroup") &&
            Fixed.some((H) => !H.hidden) &&
            [...Table.rows].every(
                (Row) =>
                    Row.cells.length === Headers.length &&
                    [...Row.cells].every((C) => C.colSpan === 1 && C.rowSpan === 1),
            );
        const Owner = {},
            Owned = new Set(),
            PreviousPanel = Panel.getAttribute("hidden"),
            PreviousReady = Root.getAttribute("data-es-table-columns-ready"),
            PreviousTable = Table.getAttribute(ActiveAttribute);
        const PriorControls = new Map(Toggles.map((Input) => [Input, Input.getAttribute("aria-controls")]));
        const Restore = (El, Attr, ValueValue) =>
            ValueValue === null ? El.removeAttribute(Attr) : El.setAttribute(Attr, ValueValue);
        let Active = true,
            WasConnected = Root.isConnected;
        function Release(Cell) {
            const Record = ColumnCells.get(Cell);
            if (Record?.owner === Owner) {
                Restore(Cell, HiddenAttribute, Record.original);
                ColumnCells.delete(Cell);
            }
            Owned.delete(Cell);
        }
        function Hide(Cell, Hidden) {
            let Record = ColumnCells.get(Cell);
            if (Record?.owner !== Owner) {
                Record = {
                    owner: Owner,
                    original: Record ? Record.original : Cell.getAttribute(HiddenAttribute),
                };
                ColumnCells.set(Cell, Record);
            }
            Owned.add(Cell);
            if (Hidden && !Cell.hasAttribute(HiddenAttribute)) Cell.setAttribute(HiddenAttribute, "");
            else if (!Hidden && Cell.getAttribute(HiddenAttribute) !== Record.original)
                Restore(Cell, HiddenAttribute, Record.original);
        }
        function Update() {
            if (!Active) return;
            if (!Valid()) {
                for (const Cell of Owned) Release(Cell);
                Restore(Table, ActiveAttribute, PreviousTable);
                Restore(Root, "data-es-table-columns-ready", PreviousReady);
                if (!Panel.hidden) Panel.hidden = true;
                return;
            }
            const Cells = new Set(),
                Doc = Table.ownerDocument,
                Focused = Doc.activeElement;
            let FocusControl = null;
            for (const Row of Table.rows)
                for (const [Index, Input] of Mapping) {
                    const Cell = Row.cells[Index];
                    Cells.add(Cell);
                    if (!Input.checked && Focused && Cell.contains(Focused) && !Input.matches(":disabled"))
                        FocusControl = Input;
                    Hide(Cell, !Input.checked);
                }
            for (const Cell of Owned) if (!Cells.has(Cell)) Release(Cell);
            if (!Table.hasAttribute(ActiveAttribute)) Table.setAttribute(ActiveAttribute, "");
            if (!Root.hasAttribute("data-es-table-columns-ready"))
                Root.setAttribute("data-es-table-columns-ready", "");
            if (Panel.hidden) Panel.hidden = false;
            for (const Input of Toggles) {
                const Id = Table.id || PriorControls.get(Input);
                if (Input.getAttribute("aria-controls") !== Id) Restore(Input, "aria-controls", Id);
            }
            if (
                FocusControl &&
                Active &&
                (Doc.activeElement === Focused ||
                    Doc.activeElement === Doc.body ||
                    Doc.activeElement === Doc.documentElement)
            )
                FocusControl.focus({
                    preventScroll: true,
                });
        }
        const Change = (Event) => {
            if (
                !Event.defaultPrevented &&
                Toggles.includes(Event.target) &&
                !Event.target.matches(":disabled") &&
                !Event.target.closest('[hidden],[inert],[aria-disabled="true"]')
            )
                Update();
        };
        const ResetTimers = new Set();
        const Reset = (Event) => {
            if (!Toggles.some((Input) => Input.form === Event.target)) return;
            // A microtask can precede the native default action for an actual click.
            const Id = setTimeout(() => {
                ResetTimers.delete(Id);
                if (Active && !Event.defaultPrevented && Toggles.some((Input) => Input.form === Event.target))
                    Update();
            }, 0);
            ResetTimers.add(Id);
        };
        Panel.addEventListener("change", Change);
        document.addEventListener("reset", Reset, true);
        // Sorting and row insertions preserve the actual cells. Unsupported spanning
        // rows temporarily restore the original table instead of guessing positions.
        const Observer = new MutationObserver((Records) => {
            if (!Root.isConnected && WasConnected) {
                Dispose();
                return;
            }
            if (Root.isConnected) WasConnected = true;
            if (
                Records.some(
                    (R) =>
                        R.target === Table ||
                        R.target === Root ||
                        Table.contains(R.target) ||
                        Toggles.includes(R.target) ||
                        (R.type === "childList" &&
                            [...R.addedNodes, ...R.removedNodes].some(
                                (N) =>
                                    N.contains(Root) ||
                                    N.contains(Table) ||
                                    N.contains(Panel) ||
                                    Toggles.some((I) => N.contains(I)),
                            )),
                )
            )
                Update();
        });
        Observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["colspan", "rowspan", "hidden", "id", "form"],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            Panel.removeEventListener("change", Change);
            document.removeEventListener("reset", Reset, true);
            for (const Cell of Owned) Release(Cell);
            PriorControls.forEach((ValueValue, Input) => Restore(Input, "aria-controls", ValueValue));
            Restore(Panel, "hidden", PreviousPanel);
            Restore(Root, "data-es-table-columns-ready", PreviousReady);
            Restore(Table, ActiveAttribute, PreviousTable);
            ColumnInstances.delete(Root);
            ColumnTables.delete(Table);
        };
        ColumnInstances.set(Root, Dispose);
        ColumnTables.set(Table, Owner);
        Update();
        return Dispose;
    }
    // Optional native column width controls. The first header row sets fixed
    // table layout, so visibility and sorting can keep the same native cells.
    const WidthInstances = new WeakMap(),
        WidthTables = new WeakMap();
    /**
     * [EN] Connects sorting and configurable table interactions.
     * [FR] Relie le tri et les interactions configurables des tableaux.
     */
    function InitWidths(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected column width container.");
        if (WidthInstances.has(Root)) return WidthInstances.get(Root);
        const Table = document.getElementById(Root.dataset.esTableWidths ?? "");
        const Panel = Root.querySelector(":scope > [data-es-table-width-controls]");
        if (
            !(Table instanceof HTMLTableElement) ||
            !Root.contains(Table) ||
            !(Panel instanceof HTMLFieldSetElement) ||
            WidthTables.has(Table)
        )
            return () => {};
        const Headers = [...(Table.tHead?.rows[0]?.cells ?? [])];
        const Inputs = [...Panel.querySelectorAll("input[type=range][data-es-table-width]")];
        const Own = (E) => E.closest("[data-es-table-widths]") === Root;
        const MapValue = new Map();
        for (const Input of Inputs) {
            const Key = Input.dataset.esTableWidth,
                Header = Headers.find((H) => H.dataset.esTableColumn === Key);
            if (
                !Key ||
                !Header ||
                MapValue.has(Header) ||
                Headers.filter((H) => H.dataset.esTableColumn === Key).length !== 1
            )
                return () => {};
            const Output = [...Panel.querySelectorAll("[data-es-table-width-output]")].find(
                (E) => E.dataset.esTableWidthOutput === Key,
            );
            MapValue.set(Header, {
                input: Input,
                output: Output,
            });
        }
        if (!Headers.length || MapValue.size !== Headers.length || Headers.some((H) => H.tagName !== "TH"))
            return () => {};
        const Valid = () =>
            Table.tHead?.rows.length === 1 &&
            Headers.every((H, I) => H === Table.tHead.rows[0].cells[I]) &&
            Table.tBodies.length > 0 &&
            !Table.querySelector(":scope > colgroup") &&
            Root.contains(Table) &&
            Root.contains(Panel) &&
            [...Table.rows].every(
                (Row) =>
                    Row.cells.length === Headers.length &&
                    [...Row.cells].every((C) => C.colSpan === 1 && C.rowSpan === 1),
            ) &&
            Inputs.every(
                (Input) =>
                    Panel.contains(Input) &&
                    Own(Input) &&
                    Input.type === "range" &&
                    Input.min !== "" &&
                    Input.max !== "" &&
                    Number.isFinite(Input.valueAsNumber) &&
                    Number(Input.min) > 0 &&
                    Number(Input.max) >= Number(Input.min) &&
                    Number(Input.max) <= 4096,
            );
        const Restore = (El, Attr, ValueValue) =>
            ValueValue === null ? El.removeAttribute(Attr) : El.setAttribute(Attr, ValueValue);
        const SaveStyle = (El, Key) => [
            El,
            Key,
            El.style.getPropertyValue(Key),
            El.style.getPropertyPriority(Key),
        ];
        const OriginalStyles = [
            SaveStyle(Table, "--es-table-width-total"),
            ...Headers.map((H) => SaveStyle(H, "--es-table-column-width")),
        ];
        const OriginalPanel = Panel.getAttribute("hidden"),
            OriginalReady = Root.getAttribute("data-es-table-widths-ready"),
            OriginalTable = Table.getAttribute("data-es-table-widths-active");
        const Prior = new Map(Inputs.map((Input) => [Input, Input.getAttribute("aria-controls")]));
        const Outputs = new Map(
            [...MapValue.values()].filter((R) => R.output).map((R) => [R.output, R.output.textContent]),
        );
        let Active = true,
            WasConnected = Root.isConnected;
        const ResetTimers = new Set();
        function Clear() {
            for (const [El, Key, ValueValue, Priority] of OriginalStyles)
                ValueValue ? El.style.setProperty(Key, ValueValue, Priority) : El.style.removeProperty(Key);
            Restore(Table, "data-es-table-widths-active", OriginalTable);
            Restore(Root, "data-es-table-widths-ready", OriginalReady);
            Outputs.forEach((ValueValue, El) => {
                if (El.textContent !== ValueValue) El.textContent = ValueValue;
            });
            for (const [Input, ValueValue] of Prior) Restore(Input, "aria-controls", ValueValue);
        }
        function Refresh() {
            if (!Active) return;
            if (!Valid()) {
                Clear();
                if (!Panel.hidden) Panel.hidden = true;
                return;
            }
            let Total = 0;
            for (const [Header, { input: Input, output: Output }] of MapValue) {
                const WidthValue = Input.valueAsNumber,
                    ValueValue = WidthValue + "px";
                if (Header.style.getPropertyValue("--es-table-column-width") !== ValueValue)
                    Header.style.setProperty("--es-table-column-width", ValueValue);
                const Hidden =
                    Header.hidden ||
                    (Table.hasAttribute("data-es-table-columns-active") &&
                        Header.hasAttribute("data-es-table-column-hidden"));
                if (!Hidden) Total += WidthValue;
                if (Output && Output.textContent !== String(WidthValue))
                    Output.textContent = String(WidthValue);
                const Id = Table.id || Prior.get(Input);
                if (Input.getAttribute("aria-controls") !== Id) Restore(Input, "aria-controls", Id);
            }
            if (Total <= 0) {
                Clear();
                Panel.hidden = true;
                return;
            }
            const Width = Total + "px";
            if (Table.style.getPropertyValue("--es-table-width-total") !== Width)
                Table.style.setProperty("--es-table-width-total", Width);
            if (!Table.hasAttribute("data-es-table-widths-active"))
                Table.setAttribute("data-es-table-widths-active", "");
            if (!Root.hasAttribute("data-es-table-widths-ready"))
                Root.setAttribute("data-es-table-widths-ready", "");
            if (Panel.hidden) Panel.hidden = false;
        }
        const Change = (Event) => {
            if (
                !Active ||
                Event.defaultPrevented ||
                !Inputs.includes(Event.target) ||
                !Own(Event.target) ||
                Event.target.matches(":disabled") ||
                Event.target.closest('[hidden],[inert],[aria-disabled="true"]')
            )
                return;
            Refresh();
        };
        const Reset = (Event) => {
            if (!Inputs.some((I) => I.form === Event.target)) return;
            const Timer = setTimeout(() => {
                ResetTimers.delete(Timer);
                if (Active && !Event.defaultPrevented && Inputs.some((I) => I.form === Event.target))
                    Refresh();
            }, 0);
            ResetTimers.add(Timer);
        };
        Panel.addEventListener("input", Change);
        Panel.addEventListener("change", Change);
        document.addEventListener("reset", Reset, true);
        const Observer = new MutationObserver((Records) => {
            if (!Root.isConnected && WasConnected) {
                Dispose();
                return;
            }
            if (Root.isConnected) WasConnected = true;
            if (
                Records.some(
                    (R) =>
                        R.target === Table ||
                        R.target === Root ||
                        Table.contains(R.target) ||
                        Inputs.includes(R.target) ||
                        (R.type === "childList" &&
                            [...R.addedNodes, ...R.removedNodes].some(
                                (N) =>
                                    N.contains(Root) ||
                                    N.contains(Table) ||
                                    Inputs.some((I) => N.contains(I)),
                            )),
                )
            )
                Refresh();
        });
        Observer.observe(document.documentElement, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: [
                "colspan",
                "rowspan",
                "hidden",
                "data-es-table-column-hidden",
                "data-es-table-columns-active",
                "min",
                "max",
                "step",
                "value",
                "id",
                "type",
            ],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            ResetTimers.forEach((Id) => clearTimeout(Id));
            ResetTimers.clear();
            Panel.removeEventListener("input", Change);
            Panel.removeEventListener("change", Change);
            document.removeEventListener("reset", Reset, true);
            Clear();
            Restore(Panel, "hidden", OriginalPanel);
            WidthInstances.delete(Root);
            WidthTables.delete(Table);
        };
        Dispose.refresh = Refresh;
        WidthInstances.set(Root, Dispose);
        WidthTables.set(Table, Dispose);
        Refresh();
        return Dispose;
    }
    Ns.table = Object.freeze({
        init: Init,
        initColumns: InitColumns,
        initWidths: InitWidths,
    });
    const Boot = () => {
        document.querySelectorAll("table[data-es-table-sort]").forEach(Init);
        document.querySelectorAll("[data-es-table-columns]").forEach(InitColumns);
        document.querySelectorAll("[data-es-table-widths]").forEach(InitWidths);
    };
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.table;
export default Api;
export const init = Api.init;
