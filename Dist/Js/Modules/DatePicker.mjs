/*!
 * EnderStyle v1.0.0 DatePicker
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    const Namespace = (globalThis.EnderStyle ??= {});
    if (Namespace.datepicker) return;
    const Instances = new WeakMap(),
        Selector = "[data-es-datepicker]";
    let NextId = 0;
    const Restore = (ElementValue, Name, Value) =>
        Value === null ? ElementValue.removeAttribute(Name) : ElementValue.setAttribute(Name, Value);
    const DateValue = (Year, Month, Day) => {
        const Result = new Date(0);
        Result.setUTCFullYear(Year, Month, Day);
        Result.setUTCHours(0, 0, 0, 0);
        return Result;
    };
    const Valid = (Value) =>
        Value instanceof Date &&
        !Number.isNaN(+Value) &&
        Value.getUTCFullYear() >= 1 &&
        Value.getUTCFullYear() <= 9999;
    const Iso = (Value) =>
        String(Value.getUTCFullYear()).padStart(4, "0") +
        "-" +
        String(Value.getUTCMonth() + 1).padStart(2, "0") +
        "-" +
        String(Value.getUTCDate()).padStart(2, "0");
    const Parse = (Text) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(Text ?? "")) return null;
        const [Year, Month, Day] = Text.split("-").map(Number),
            Value = DateValue(Year, Month - 1, Day);
        return Valid(Value) && Iso(Value) === Text ? Value : null;
    };
    const Today = () => {
        const Value = new Date();
        return DateValue(Value.getFullYear(), Value.getMonth(), Value.getDate());
    };
    const MonthOf = (Value) => DateValue(Value.getUTCFullYear(), Value.getUTCMonth(), 1);
    const Shift = (Value, Days) =>
        DateValue(Value.getUTCFullYear(), Value.getUTCMonth(), Value.getUTCDate() + Days);
    const Months = (Value, Count) => {
        const First = DateValue(Value.getUTCFullYear(), Value.getUTCMonth() + Count, 1);
        return DateValue(
            First.getUTCFullYear(),
            First.getUTCMonth(),
            Math.min(
                Value.getUTCDate(),
                DateValue(First.getUTCFullYear(), First.getUTCMonth() + 1, 0).getUTCDate(),
            ),
        );
    };
    /**
     * [EN] Connects contextual date selection and calendar navigation.
     * [FR] Relie la sélection contextuelle de dates et la navigation calendaire.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected date picker.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (Name) =>
            [...Root.querySelectorAll(Name)].find((ElementValue) => ElementValue.closest(Selector) === Root);
        const Mode = ["range", "multiple"].includes(Root.dataset.esDatepickerMode)
            ? Root.dataset.esDatepickerMode
            : "single";
        const Start = Find("input[type=date][data-es-datepicker-start]"),
            End = Find("input[type=date][data-es-datepicker-end]");
        const Values = Find("textarea[data-es-datepicker-values]");
        const Toggle = Find("button[data-es-datepicker-toggle]"),
            Panel = Find("[data-es-datepicker-panel]");
        const Grid = Find("[data-es-datepicker-grid]"),
            Heading = Find("[data-es-datepicker-heading]");
        const Prev = Find("button[data-es-datepicker-prev]"),
            Next = Find("button[data-es-datepicker-next]");
        const MonthField = Find("select[data-es-datepicker-month]"),
            YearField = Find("input[data-es-datepicker-year]");
        const Summary = Find("[data-es-datepicker-summary]"),
            Status = Find("[data-es-datepicker-status]");
        const Source = Mode === "multiple" ? Values : Start,
            Fields = Mode === "range" ? [Start, End] : [Source];
        const Inline = Root.hasAttribute("data-es-datepicker-inline");
        if (
            Fields.some((Field) => !Field) ||
            !Panel ||
            !Grid ||
            !Heading ||
            !Prev ||
            !Next ||
            (!Inline && !Toggle) ||
            !Panel.contains(Grid)
        )
            return () => {};
        const Doc = Root.ownerDocument;
        const Capture = (ElementValue, Names) =>
            ElementValue ? Names.map((Name) => [Name, ElementValue.getAttribute(Name)]) : [];
        const Initial = {
            panel: Panel.hidden,
            toggle: Toggle?.hidden,
            expanded: Toggle?.getAttribute("aria-expanded"),
            grid: [...Grid.childNodes],
            heading: Heading.textContent,
            prev: Prev.disabled,
            next: Next.disabled,
            month: MonthField ? [...MonthField.childNodes] : [],
            year: YearField?.value,
            summary: Summary?.textContent,
            status: Status?.textContent,
            rootMonths: Root.style.getPropertyValue("--es-datepicker-months"),
            above: Panel.getAttribute("data-es-datepicker-above"),
            panelHeight: Panel.style.getPropertyValue("--es-datepicker-available-height"),
            panelShift: Panel.style.getPropertyValue("--es-datepicker-shift-x"),
            toggleAttrs: Capture(Toggle, ["aria-expanded", "aria-controls", "disabled"]),
            panelAttrs: Capture(Panel, ["aria-hidden", "id", "role", "aria-label"]),
        };
        let Alive = true,
            Opened = Inline,
            Pending = null,
            View = MonthOf(Today()),
            FocusKey = null,
            ReturnTo = null,
            OwnedError = null,
            Returning = false,
            Committing = false;
        if (!Panel.id) {
            let Name;
            do {
                Name = "es-datepicker-" + ++NextId;
            } while (Doc.getElementById(Name));
            Panel.id = Name;
        }
        if (Toggle) Toggle.setAttribute("aria-controls", Panel.id);
        if (!Inline) {
            Panel.setAttribute("role", "dialog");
            if (!Panel.hasAttribute("aria-label") && !Panel.hasAttribute("aria-labelledby"))
                Panel.setAttribute("aria-label", Toggle.textContent.trim());
        }
        const Timers = new Set();
        const Locale = () => {
            try {
                return new Intl.Locale(Root.closest("[lang]")?.lang || Doc.documentElement.lang || "en")
                    .baseName;
            } catch {
                return "en";
            }
        };
        const Formatter = (Options) =>
            new Intl.DateTimeFormat(Locale(), {
                ...Options,
                timeZone: "UTC",
                calendar: "gregory",
            });
        const WeekStart = () => {
            const Value = Root.dataset.esDatepickerWeekStart;
            if (/^[0-6]$/.test(Value ?? "")) return Number(Value);
            try {
                const L = new Intl.Locale(Locale()),
                    Info = L.getWeekInfo?.() ?? L.weekInfo;
                return Info ? Info.firstDay % 7 : 1;
            } catch {
                return 1;
            }
        };
        const Amount = () =>
            Math.min(3, Math.max(1, Number.parseInt(Root.dataset.esDatepickerMonths, 10) || 1));
        const Usable = () =>
            Alive &&
            Fields.every((Field) => Root.contains(Field) && !Field.matches(":disabled") && !Field.readOnly);
        const Announce = (Text) => {
            if (Status) Status.textContent = Text;
        };
        const InvalidText = () => Root.dataset.esDatepickerInvalid || "Enter valid ISO dates, one per line.";
        function ValidFor(Field, Value) {
            if (!Valid(Value) || !Field) return false;
            const Clone = Field.cloneNode(false);
            Clone.removeAttribute("name");
            Clone.value = Iso(Value);
            return Clone.value === Iso(Value) && Clone.validity.valid;
        }
        function MultipleValues() {
            const Lines = Values.value
                    .split(/\r?\n/)
                    .map((Line) => Line.trim())
                    .filter(Boolean),
                Result = [];
            for (const Line of Lines) {
                const Value = Parse(Line);
                if (!Value || !AllowedMultiple(Value) || Result.includes(Line)) return null;
                Result.push(Line);
            }
            return Result;
        }
        function AllowedMultiple(Value) {
            if (!Valid(Value)) return false;
            const Key = Iso(Value),
                Min = Parse(Root.dataset.esDatepickerMin),
                Max = Parse(Root.dataset.esDatepickerMax);
            return (!Min || Key >= Iso(Min)) && (!Max || Key <= Iso(Max));
        }
        function Bounds(Value) {
            if (!Usable() || !Valid(Value)) return false;
            if (Mode === "multiple") return AllowedMultiple(Value);
            if (Mode === "single") return ValidFor(Start, Value);
            if (Pending) {
                const First = Iso(Value) < Iso(Pending) ? Value : Pending,
                    Last = First === Value ? Pending : Value;
                return ValidFor(Start, First) && ValidFor(End, Last);
            }
            return ValidFor(Start, Value);
        }
        function FirstDate() {
            const InitialValue =
                Mode === "multiple" ? Parse((MultipleValues() ?? [])[0]) : Parse(Start.value);
            const Min = Mode === "multiple" ? Parse(Root.dataset.esDatepickerMin) : Parse(Start.min);
            return InitialValue ?? (Min && Min > Today() ? Min : Today());
        }
        function CheckValidity() {
            if (Mode !== "multiple") return;
            if (
                OwnedError !== null &&
                (!Values.validity.customError ||
                    (Values.willValidate && Values.validationMessage !== OwnedError))
            )
                OwnedError = null;
            const ErrorValue = Usable() && MultipleValues() === null ? InvalidText() : "";
            if (ErrorValue && !Values.validity.customError) {
                Values.setCustomValidity(ErrorValue);
                OwnedError = ErrorValue;
            } else if (!ErrorValue && OwnedError !== null) {
                Values.setCustomValidity("");
                OwnedError = null;
            }
            Announce(ErrorValue);
        }
        function DisplaySummary() {
            if (!Summary) return;
            const Style = ["short", "medium", "long", "full"].includes(Root.dataset.esDatepickerFormat)
                ? Root.dataset.esDatepickerFormat
                : "medium";
            const Format = Formatter({
                dateStyle: Style,
            });
            if (Mode === "multiple")
                Summary.textContent = (MultipleValues() ?? [])
                    .map((Key) => Format.format(Parse(Key)))
                    .join(" · ");
            else
                Summary.textContent = [Parse(Start.value), Mode === "range" ? Parse(End.value) : null]
                    .filter(Boolean)
                    .map((Value) => Format.format(Value))
                    .join(" – ");
        }
        function Position() {
            if (Inline || !Opened) return;
            const Rect = Root.getBoundingClientRect(),
                Height = Panel.getBoundingClientRect().height,
                Vh = Doc.documentElement.clientHeight;
            const Below = Vh - Rect.bottom - 8,
                Above = Rect.top - 8;
            const Upper =
                Root.dataset.esDatepickerPlacement === "above" ||
                (Root.dataset.esDatepickerPlacement !== "below" && Height > Below && Above > Below);
            Panel.toggleAttribute("data-es-datepicker-above", Upper);
            Panel.style.setProperty(
                "--es-datepicker-available-height",
                Math.max(100, Upper ? Above : Below) + "px",
            );
            Panel.style.setProperty("--es-datepicker-shift-x", "0px");
            const BoundsValue = Panel.getBoundingClientRect(),
                Vw = Doc.documentElement.clientWidth;
            const Adjust =
                BoundsValue.left < 8
                    ? 8 - BoundsValue.left
                    : BoundsValue.right > Vw - 8
                      ? Vw - 8 - BoundsValue.right
                      : 0;
            Panel.style.setProperty("--es-datepicker-shift-x", Adjust + "px");
        }
        function ActiveDay(Key, Focus = false) {
            let Found = Grid.querySelector('button[data-es-datepicker-day="' + Key + '"]:not(:disabled)');
            if (!Found) Found = Grid.querySelector("button[data-es-datepicker-day]:not(:disabled)");
            for (const Button of Grid.querySelectorAll("button[data-es-datepicker-day]"))
                Button.tabIndex = Button === Found ? 0 : -1;
            FocusKey = Found?.dataset.esDatepickerDay ?? null;
            if (Focus && Found)
                Found.focus({
                    preventScroll: true,
                });
            return Found;
        }
        function SelectedKey(Key) {
            if (Mode === "multiple") return (MultipleValues() ?? []).includes(Key);
            return Start.value === Key || (Mode === "range" && End.value === Key);
        }
        function Render(Focus = false) {
            if (!Alive) return;
            const Focused = Doc.activeElement,
                WasInGrid = Grid.contains(Focused),
                Preferred = FocusKey ?? Focused?.dataset.esDatepickerDay ?? Iso(FirstDate());
            const Count = Amount(),
                Week = WeekStart(),
                MonthFormat = Formatter({
                    month: "long",
                    year: "numeric",
                }),
                Full = Formatter({
                    dateStyle: "full",
                }),
                DayFormat = Formatter({
                    day: "numeric",
                }),
                Short = Formatter({
                    weekday: "short",
                }),
                Long = Formatter({
                    weekday: "long",
                });
            const Fragment = Doc.createDocumentFragment(),
                Last = Months(View, Count - 1);
            Root.style.setProperty("--es-datepicker-months", String(Count));
            Heading.textContent =
                MonthFormat.format(View) + (Count > 1 && Valid(Last) ? " – " + MonthFormat.format(Last) : "");
            Prev.disabled = Initial.prev || !Valid(Months(View, -1));
            Next.disabled = Initial.next || !Valid(Months(View, 1));
            if (MonthField) MonthField.value = String(View.getUTCMonth());
            if (YearField) YearField.value = String(View.getUTCFullYear());
            for (let Index = 0; Index < Count; Index++) {
                const Month = MonthOf(Months(View, Index));
                if (!Valid(Month)) break;
                const Wrapper = Doc.createElement("section"),
                    Title = Doc.createElement("h3");
                Title.className = "es-datepicker__month";
                Title.textContent = MonthFormat.format(Month);
                Wrapper.append(Title);
                const Table = Doc.createElement("table");
                Table.className = "es-calendar__table";
                Table.setAttribute("aria-label", Title.textContent);
                const Head = Table.createTHead().insertRow();
                for (let I = 0; I < 7; I++) {
                    const Value = DateValue(2023, 0, 1 + ((Week + I) % 7)),
                        Th = Doc.createElement("th");
                    Th.scope = "col";
                    Th.textContent = Short.format(Value);
                    Th.setAttribute("aria-label", Long.format(Value));
                    Head.append(Th);
                }
                const Body = Table.createTBody(),
                    Offset = (Month.getUTCDay() - Week + 7) % 7,
                    Days = DateValue(Month.getUTCFullYear(), Month.getUTCMonth() + 1, 0).getUTCDate();
                for (let I = 0; I < Math.ceil((Offset + Days) / 7) * 7; I++) {
                    const Row = I % 7 === 0 ? Body.insertRow() : Body.rows[Body.rows.length - 1],
                        Cell = Row.insertCell(),
                        Candidate = Shift(Month, I - Offset);
                    if (!Valid(Candidate) || Candidate.getUTCMonth() !== Month.getUTCMonth()) continue;
                    const Key = Iso(Candidate),
                        Button = Doc.createElement("button");
                    Button.className = "es-calendar__day";
                    Button.type = "button";
                    Button.dataset.esDatepickerDay = Key;
                    Button.tabIndex = -1;
                    Button.disabled = !Bounds(Candidate);
                    Button.textContent = DayFormat.format(Candidate);
                    Button.setAttribute("aria-label", Full.format(Candidate));
                    Button.setAttribute("aria-pressed", String(SelectedKey(Key)));
                    if (Key === Iso(Today())) Button.setAttribute("aria-current", "date");
                    if (Mode === "range" && Start.value && End.value && Key > Start.value && Key < End.value)
                        Button.setAttribute("data-es-datepicker-in-range", "");
                    Cell.append(Button);
                }
                Wrapper.append(Table);
                Fragment.append(Wrapper);
            }
            Grid.replaceChildren(Fragment);
            ActiveDay(Preferred, Focus || (WasInGrid && Opened));
            DisplaySummary();
            CheckValidity();
            Position();
        }
        function Dispatch(ChangedValue) {
            for (const Field of ChangedValue) {
                if (!Alive || !Root.contains(Field)) break;
                Field.dispatchEvent(
                    new Event("input", {
                        bubbles: true,
                    }),
                );
                if (Alive && Root.contains(Field))
                    Field.dispatchEvent(
                        new Event("change", {
                            bubbles: true,
                        }),
                    );
            }
        }
        function Assign(Pairs) {
            const ChangedValue = [];
            for (const [Field, Value] of Pairs)
                if (Field.value !== Value) {
                    Field.value = Value;
                    ChangedValue.push(Field);
                }
            Committing = true;
            try {
                Dispatch(ChangedValue);
            } finally {
                Committing = false;
            }
            if (Alive) Render();
        }
        function Choose(Value) {
            if (!Bounds(Value)) return;
            FocusKey = Iso(Value);
            if (Mode === "multiple") {
                const Previous = MultipleValues();
                if (!Previous) {
                    Announce(InvalidText());
                    return;
                }
                const Key = Iso(Value),
                    SetValue = new Set(Previous);
                if (SetValue.has(Key)) SetValue.delete(Key);
                else SetValue.add(Key);
                Assign([[Values, [...SetValue].sort().join("\n")]]);
                ActiveDay(Key, true);
                return;
            }
            if (Mode === "single") {
                Assign([[Start, Iso(Value)]]);
                Close(true);
                return;
            }
            if (!Pending) {
                Pending = Value;
                Assign([
                    [Start, Iso(Value)],
                    [End, ""],
                ]);
                ActiveDay(Iso(Value), true);
            } else {
                const First = Iso(Value) < Iso(Pending) ? Value : Pending,
                    Last = First === Value ? Pending : Value;
                Pending = null;
                Assign([
                    [Start, Iso(First)],
                    [End, Iso(Last)],
                ]);
                Close(true);
            }
        }
        function SetView(Value, Focus = false) {
            if (!Valid(Value)) return;
            View = MonthOf(Value);
            FocusKey = Focus ? Iso(Value) : null;
            Render(Focus);
        }
        function Open({ focus: Focus = true, trigger: Trigger = Toggle } = {}) {
            if (!Usable()) return false;
            Opened = true;
            Panel.hidden = false;
            Panel.setAttribute("aria-hidden", "false");
            Toggle?.setAttribute("aria-expanded", "true");
            ReturnTo = Trigger;
            View = MonthOf(FirstDate());
            FocusKey = Iso(FirstDate());
            Render(Focus);
            return true;
        }
        function Close(Focus = false) {
            if (Inline || !Opened) return;
            Opened = false;
            Panel.hidden = true;
            Panel.setAttribute("aria-hidden", "true");
            Toggle?.setAttribute("aria-expanded", "false");
            Pending = null;
            if (Focus && ReturnTo?.isConnected && !ReturnTo.matches(":disabled")) {
                Returning = true;
                try {
                    ReturnTo.focus({
                        preventScroll: true,
                    });
                } finally {
                    Returning = false;
                }
            }
        }
        function Preset(Button) {
            const Raw = Button.dataset.esDatepickerPreset;
            if (Raw === "clear") {
                Pending = null;
                Assign(
                    Mode === "multiple"
                        ? [[Values, ""]]
                        : Mode === "range"
                          ? [
                                [Start, ""],
                                [End, ""],
                            ]
                          : [[Start, ""]],
                );
                return;
            }
            const First =
                Raw === "today" || Raw === "week" || Raw === "month"
                    ? Today()
                    : Parse(Button.dataset.esDatepickerPresetStart || Raw);
            if (!First) return;
            const Last =
                Raw === "week"
                    ? Shift(First, 6)
                    : Raw === "month"
                      ? DateValue(First.getUTCFullYear(), First.getUTCMonth() + 1, 0)
                      : Parse(Button.dataset.esDatepickerPresetEnd) || First;
            if (Mode === "range" && ValidFor(Start, First) && ValidFor(End, Last) && First <= Last) {
                Pending = null;
                Assign([
                    [Start, Iso(First)],
                    [End, Iso(Last)],
                ]);
            } else if (Mode === "multiple" && AllowedMultiple(First)) Assign([[Values, Iso(First)]]);
            else if (Mode === "single" && ValidFor(Start, First)) Assign([[Start, Iso(First)]]);
        }
        function Click(EventValue) {
            const Button = EventValue.target instanceof Element ? EventValue.target.closest("button") : null;
            if (!Button || Button.closest(Selector) !== Root || Button.disabled) return;
            if (Button === Toggle) {
                if (Opened && !Inline) Close();
                else Open();
                return;
            }
            if (!Usable()) return;
            if (Button === Prev) SetView(Months(View, -1));
            else if (Button === Next) SetView(Months(View, 1));
            else if (Button.hasAttribute("data-es-datepicker-today")) SetView(Today());
            else if (Button.hasAttribute("data-es-datepicker-preset")) Preset(Button);
            else if (Grid.contains(Button) && Button.dataset.esDatepickerDay) {
                const Value = Parse(Button.dataset.esDatepickerDay);
                if (Value) Choose(Value);
            }
        }
        function Keydown(EventValue) {
            if (EventValue.key === "Escape" && Opened && !Inline) {
                EventValue.preventDefault();
                Close(true);
                return;
            }
            const Button = EventValue.target;
            if (!(Button instanceof HTMLElement) || !Grid.contains(Button) || !Button.dataset.esDatepickerDay)
                return;
            const Value = Parse(Button.dataset.esDatepickerDay),
                Rtl = getComputedStyle(Root).direction === "rtl" ? -1 : 1;
            let Target;
            switch (EventValue.key) {
                case "ArrowLeft":
                    Target = Shift(Value, -Rtl);
                    break;
                case "ArrowRight":
                    Target = Shift(Value, Rtl);
                    break;
                case "ArrowUp":
                    Target = Shift(Value, -7);
                    break;
                case "ArrowDown":
                    Target = Shift(Value, 7);
                    break;
                case "Home":
                    Target = Shift(Value, -((Value.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "End":
                    Target = Shift(Value, 6 - ((Value.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "PageUp":
                    Target = Months(Value, EventValue.shiftKey ? -12 : -1);
                    break;
                case "PageDown":
                    Target = Months(Value, EventValue.shiftKey ? 12 : 1);
                    break;
                default:
                    return;
            }
            EventValue.preventDefault();
            if (!Bounds(Target)) return;
            const Key = Iso(Target);
            FocusKey = Key;
            if (Grid.querySelector('button[data-es-datepicker-day="' + Key + '"]')) ActiveDay(Key, true);
            else SetView(Target, true);
        }
        function Changed(EventValue) {
            if (!Alive || Committing) return;
            if (Fields.includes(EventValue.target)) {
                DisplaySummary();
                CheckValidity();
                if (Opened) Render();
            } else if (EventValue.target === MonthField || EventValue.target === YearField) {
                const Year = YearField ? Number(YearField.value) : View.getUTCFullYear(),
                    Month = MonthField ? Number(MonthField.value) : View.getUTCMonth();
                if (
                    Number.isInteger(Year) &&
                    Year >= 1 &&
                    Year <= 9999 &&
                    Number.isInteger(Month) &&
                    Month >= 0 &&
                    Month < 12
                )
                    SetView(DateValue(Year, Month, 1));
            }
        }
        function FocusField(EventValue) {
            if (
                !Returning &&
                Root.hasAttribute("data-es-datepicker-open-on-focus") &&
                Fields.includes(EventValue.target) &&
                !Opened &&
                !Inline
            )
                Open({
                    focus: false,
                    trigger: EventValue.target,
                });
        }
        function Outside(EventValue) {
            if (Opened && !Inline && !Root.contains(EventValue.target)) Close(false);
        }
        function Reset(EventValue) {
            if (!Fields.some((Field) => Field.form === EventValue.target)) return;
            const Timer = setTimeout(() => {
                Timers.delete(Timer);
                if (!Alive || EventValue.defaultPrevented) return;
                Pending = null;
                View = MonthOf(FirstDate());
                FocusKey = null;
                Render();
            }, 0);
            Timers.add(Timer);
        }
        const Observer = new MutationObserver(() => {
            if (Toggle) Toggle.disabled = !Usable();
            if (!Usable() && !Inline) Close();
            Render();
        });
        for (const Field of Fields)
            Observer.observe(Field, {
                attributes: true,
                attributeFilter: ["min", "max", "step", "disabled", "readonly", "required"],
            });
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: [
                "data-es-datepicker-min",
                "data-es-datepicker-max",
                "data-es-datepicker-months",
                "data-es-datepicker-week-start",
                "data-es-datepicker-format",
            ],
        });
        if (MonthField) {
            const Options = [];
            for (let I = 0; I < 12; I++) {
                const Option = Doc.createElement("option");
                Option.value = String(I);
                Option.textContent = Formatter({
                    month: "long",
                }).format(DateValue(2024, I, 1));
                Options.push(Option);
            }
            MonthField.replaceChildren(...Options);
        }
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Keydown);
        Root.addEventListener("input", Changed);
        Root.addEventListener("change", Changed);
        // [EN] WebKit date fields may emit focus without a bubbling focusin.
        // [FR] Les champs de date WebKit peuvent émettre focus sans focusin bouillonnant.
        Root.addEventListener("focus", FocusField, true);
        Doc.addEventListener("pointerdown", Outside);
        Doc.addEventListener("reset", Reset, true);
        if (Toggle) {
            Toggle.hidden = Inline;
            Toggle.disabled = !Usable();
            Toggle.setAttribute("aria-expanded", String(Inline));
        }
        Panel.hidden = !Inline;
        Panel.setAttribute("aria-hidden", String(!Inline));
        const Dispose = () => {
            if (!Alive) return;
            Alive = false;
            Observer.disconnect();
            Timers.forEach(clearTimeout);
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Keydown);
            Root.removeEventListener("input", Changed);
            Root.removeEventListener("change", Changed);
            Root.removeEventListener("focus", FocusField, true);
            Doc.removeEventListener("pointerdown", Outside);
            Doc.removeEventListener("reset", Reset, true);
            if (
                OwnedError !== null &&
                Values?.validity.customError &&
                Values.validationMessage === OwnedError
            )
                Values.setCustomValidity("");
            Panel.hidden = Initial.panel;
            if (Toggle) Toggle.hidden = Initial.toggle;
            for (const [Name, Value] of Initial.toggleAttrs) Restore(Toggle, Name, Value);
            for (const [Name, Value] of Initial.panelAttrs) Restore(Panel, Name, Value);
            Grid.replaceChildren(...Initial.grid);
            Heading.textContent = Initial.heading;
            Prev.disabled = Initial.prev;
            Next.disabled = Initial.next;
            if (MonthField) MonthField.replaceChildren(...Initial.month);
            if (YearField) YearField.value = Initial.year;
            if (Summary) Summary.textContent = Initial.summary;
            if (Status) Status.textContent = Initial.status;
            Restore(Panel, "data-es-datepicker-above", Initial.above);
            for (const [ElementValue, Name, Value] of [
                [Root, "--es-datepicker-months", Initial.rootMonths],
                [Panel, "--es-datepicker-available-height", Initial.panelHeight],
                [Panel, "--es-datepicker-shift-x", Initial.panelShift],
            ]) {
                if (Value) ElementValue.style.setProperty(Name, Value);
                else ElementValue.style.removeProperty(Name);
            }
            Instances.delete(Root);
        };
        Dispose.open = Open;
        Dispose.close = Close;
        Dispose.refresh = Render;
        Instances.set(Root, Dispose);
        View = MonthOf(FirstDate());
        Render();
        return Dispose;
    }
    Namespace.datepicker = Object.freeze({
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
const Api = globalThis.EnderStyle.datepicker;
export default Api;
export const init = Api.init;
