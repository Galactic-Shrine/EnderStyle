/*!
 * EnderStyle v1.0.0 Calendar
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
    if (Ns.calendar) return;
    const Instances = new WeakMap(),
        EventStates = new WeakMap(),
        Selector = "[data-es-calendar]";
    const Owned = (Root, El) => El?.closest(Selector) === Root;
    const MakeDate = (Y, M, D) => {
        const DateValue = new Date(0);
        DateValue.setUTCFullYear(Y, M, D);
        return DateValue;
    };
    const Iso = (DateValue) =>
        `${String(DateValue.getUTCFullYear()).padStart(4, "0")}-${String(DateValue.getUTCMonth() + 1).padStart(2, "0")}-${String(DateValue.getUTCDate()).padStart(2, "0")}`;
    const Parse = (Value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(Value ?? "") || Value.startsWith("0000")) return null;
        const [Y, M, D] = Value.split("-").map(Number),
            DateValue = MakeDate(Y, M - 1, D);
        return Iso(DateValue) === Value ? DateValue : null;
    };
    const MonthOf = (DateValue) => MakeDate(DateValue.getUTCFullYear(), DateValue.getUTCMonth(), 1);
    const ValidYear = (DateValue) => DateValue.getUTCFullYear() >= 1 && DateValue.getUTCFullYear() <= 9999;
    const Today = () => {
        const Now = new Date();
        return MakeDate(Now.getFullYear(), Now.getMonth(), Now.getDate());
    };
    const Shifted = (DateValue, Count) =>
        MakeDate(DateValue.getUTCFullYear(), DateValue.getUTCMonth(), DateValue.getUTCDate() + Count);
    const MonthShift = (DateValue, Count) => {
        const Month = MakeDate(DateValue.getUTCFullYear(), DateValue.getUTCMonth() + Count, 1);
        return MakeDate(
            Month.getUTCFullYear(),
            Month.getUTCMonth(),
            Math.min(
                DateValue.getUTCDate(),
                MakeDate(Month.getUTCFullYear(), Month.getUTCMonth() + 1, 0).getUTCDate(),
            ),
        );
    };
    /**
     * [EN] Connects month navigation and calendar selection.
     * [FR] Relie la navigation mensuelle et la sélection calendaire.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement) || !Root.matches(Selector))
            throw new TypeError("Expected calendar.");
        if (Instances.has(Root)) return Instances.get(Root);
        const Find = (S) => Array.from(Root.querySelectorAll(S)).find((El) => Owned(Root, El));
        const Field = Find("input[type=date][data-es-calendar-date]"),
            Panel = Find("[data-es-calendar-panel]"),
            Grid = Find("[data-es-calendar-grid]"),
            Heading = Find("[data-es-calendar-heading]"),
            Prev = Find("button[data-es-calendar-prev]"),
            Next = Find("button[data-es-calendar-next]"),
            Now = Find("button[data-es-calendar-today]"),
            Empty = Find("[data-es-calendar-empty]");
        if (
            !Field ||
            !Panel ||
            !Grid ||
            !Heading ||
            !Prev ||
            !Next ||
            !Now ||
            ![Grid, Heading, Prev, Next, Now].every((El) => Panel.contains(El))
        )
            return () => {};
        const Baseline = {
            panel: Panel.hidden,
            grid: [...Grid.childNodes],
            heading: [...Heading.childNodes],
            prev: Prev.disabled,
            next: Next.disabled,
            now: Now.disabled,
            empty: Empty?.hidden,
        };
        const Records = new Set(),
            Owner = {};
        let Active = true,
            View = MonthOf(Parse(Field.value) ?? Today()),
            FocusDate = null;
        const FindEvents = () =>
            Array.from(Root.querySelectorAll("[data-es-calendar-event]")).filter((El) => Owned(Root, El));
        const Locale = () => {
            try {
                return new Intl.Locale(Root.closest("[lang]")?.lang || document.documentElement.lang || "en")
                    .baseName;
            } catch {
                return "en";
            }
        };
        const WeekStart = () => {
            const Value = Root.dataset.esCalendarWeekStart;
            if (/^[0-6]$/.test(Value ?? "")) return Number(Value);
            try {
                const L = new Intl.Locale(Locale()),
                    Info = L.getWeekInfo?.() ?? L.weekInfo;
                return Info ? Info.firstDay % 7 : 1;
            } catch {
                return 1;
            }
        };
        const Formatter = (Options) =>
            new Intl.DateTimeFormat(Locale(), {
                ...Options,
                timeZone: "UTC",
                calendar: "gregory",
            });
        const Usable = () => Active && Owned(Root, Field) && !Field.matches(":disabled") && !Field.readOnly;
        const Available = (DateValue) => {
            if (!Usable() || !ValidYear(DateValue)) return false;
            // The unnamed detached clone follows the native date step/min/max rules.
            const Clone = Field.cloneNode(false);
            Clone.removeAttribute("name");
            Clone.value = Iso(DateValue);
            return Clone.value === Iso(DateValue) && Clone.validity.valid;
        };
        const Release = (El) => {
            const State = EventStates.get(El);
            if (State?.owner === Owner) {
                El.hidden = State.hidden;
                EventStates.delete(El);
            }
            Records.delete(El);
        };
        const UpdateEvents = () => {
            const Current = new Set(FindEvents()),
                Counts = new Map();
            let Visible = 0;
            for (const El of Records) if (!Current.has(El)) Release(El);
            for (const El of Current) {
                let State = EventStates.get(El);
                if (State?.owner !== Owner) {
                    State = {
                        owner: Owner,
                        hidden: State?.hidden ?? El.hidden,
                    };
                    EventStates.set(El, State);
                }
                Records.add(El);
                const DateValue = Parse(El.dataset.esCalendarEvent),
                    Key = DateValue ? Iso(DateValue) : null,
                    Initial = State.hidden;
                El.hidden = Initial || !DateValue || Iso(MonthOf(DateValue)) !== Iso(View);
                if (!El.hidden) Visible++;
                if (!Initial && Key) {
                    const Titles = Counts.get(Key) ?? [];
                    Titles.push(El.textContent.trim());
                    Counts.set(Key, Titles);
                }
            }
            if (Empty) Empty.hidden = Visible !== 0;
            return Counts;
        };
        const SetFocus = (DateValue) => {
            const B = Grid.querySelector(`button[data-es-calendar-day="${DateValue}"]`);
            if (B && !B.disabled) {
                FocusDate = DateValue;
                for (const Other of Grid.querySelectorAll("button[data-es-calendar-day]"))
                    Other.tabIndex = Other === B ? 0 : -1;
                return B;
            }
            return null;
        };
        function Render(RequestFocus = false) {
            if (!Active) return;
            const Focused = document.activeElement,
                WasInGrid = Grid.contains(Focused),
                DateFocus = Focused?.dataset.esCalendarDay;
            const Start = WeekStart(),
                MonthText = Formatter({
                    month: "long",
                    year: "numeric",
                }).format(View),
                Full = Formatter({
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                }),
                DayFormat = Formatter({
                    day: "numeric",
                }),
                WeekShort = Formatter({
                    weekday: "short",
                }),
                WeekLong = Formatter({
                    weekday: "long",
                }),
                Events = UpdateEvents(),
                Selected = Parse(Field.value),
                Current = Iso(Today());
            if (Heading.textContent !== MonthText) Heading.textContent = MonthText;
            Prev.disabled = Baseline.prev || !ValidYear(MonthShift(View, -1));
            Next.disabled = Baseline.next || !ValidYear(MonthShift(View, 1));
            Now.disabled = Baseline.now;
            const Table = document.createElement("table");
            Table.className = "es-calendar__table";
            Table.setAttribute("aria-label", MonthText);
            const Head = Table.createTHead().insertRow();
            for (let I = 0; I < 7; I++) {
                const Day = MakeDate(2023, 0, 1 + ((Start + I) % 7)),
                    Th = document.createElement("th");
                Th.scope = "col";
                Th.setAttribute("abbr", WeekLong.format(Day));
                Th.title = WeekLong.format(Day);
                Th.setAttribute("aria-label", WeekLong.format(Day));
                Th.textContent = WeekShort.format(Day);
                Head.append(Th);
            }
            const Body = Table.createTBody(),
                Offset = (View.getUTCDay() - Start + 7) % 7,
                Days = MakeDate(View.getUTCFullYear(), View.getUTCMonth() + 1, 0).getUTCDate(),
                Total = Math.ceil((Offset + Days) / 7) * 7;
            for (let I = 0; I < Total; I++) {
                const Row = I % 7 === 0 ? Body.insertRow() : Body.rows[Body.rows.length - 1],
                    Cell = Row.insertCell(),
                    DateValue = Shifted(View, I - Offset),
                    Key = Iso(DateValue);
                if (!ValidYear(DateValue) || DateValue.getUTCMonth() !== View.getUTCMonth()) {
                    Cell.className = "es-calendar__blank";
                    continue;
                }
                const ButtonValue = document.createElement("button");
                ButtonValue.type = "button";
                ButtonValue.className = "es-calendar__day";
                ButtonValue.dataset.esCalendarDay = Key;
                ButtonValue.tabIndex = -1;
                ButtonValue.disabled = !Available(DateValue);
                ButtonValue.setAttribute("aria-pressed", String(!!Selected && Iso(Selected) === Key));
                if (Key === Current) ButtonValue.setAttribute("aria-current", "date");
                const NumberValue = document.createElement("span");
                NumberValue.textContent = DayFormat.format(DateValue);
                ButtonValue.append(NumberValue);
                const Titles = Events.get(Key);
                ButtonValue.setAttribute(
                    "aria-label",
                    Full.format(DateValue) + (Titles?.length ? " — " + Titles.join(" · ") : ""),
                );
                if (Titles?.length) {
                    const Dot = document.createElement("span");
                    Dot.className = "es-calendar__event-dot";
                    Dot.setAttribute("aria-hidden", "true");
                    ButtonValue.append(Dot);
                }
                Cell.append(ButtonValue);
            }
            Grid.replaceChildren(Table);
            const Preferred = FocusDate ?? DateFocus ?? (Selected ? Iso(Selected) : Current);
            let Button = SetFocus(Preferred);
            if (!Button) {
                Button = Grid.querySelector("button:not(:disabled)");
                if (Button) Button = SetFocus(Button.dataset.esCalendarDay);
            }
            if (
                (RequestFocus || WasInGrid) &&
                Active &&
                Button &&
                (document.activeElement === document.body ||
                    document.activeElement === Focused ||
                    Grid.contains(document.activeElement))
            )
                Button.focus({
                    preventScroll: true,
                });
        }
        function SetView(DateValue, Focus = false) {
            if (!ValidYear(DateValue) || !Active) return;
            View = MonthOf(DateValue);
            FocusDate = Focus ? Iso(DateValue) : null;
            Render(Focus);
        }
        function Select(DateValue) {
            if (!Available(DateValue)) return;
            const Key = Iso(DateValue);
            if (Field.value === Key) return;
            Field.value = Key;
            FocusDate = Key;
            Field.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Active || !Owned(Root, Field) || Field.value !== Key) return;
            Field.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
        }
        function Input(EventValue) {
            if (EventValue.target !== Field || !Active) return;
            const DateValue = Parse(Field.value),
                Key = DateValue ? Iso(DateValue) : null;
            if (DateValue && Iso(MonthOf(DateValue)) !== Iso(View)) {
                View = MonthOf(DateValue);
                FocusDate = Key;
                Render();
                return;
            }
            // Selecting within the visible month only updates pressed state, keeping
            // the original day button and any application focus callback intact.
            for (const Button of Grid.querySelectorAll("button[data-es-calendar-day]"))
                Button.setAttribute("aria-pressed", String(Button.dataset.esCalendarDay === Key));
            if (Key) SetFocus(Key);
        }
        function Click(EventValue) {
            const Button = EventValue.target instanceof Element ? EventValue.target.closest("button") : null;
            if (!Active || !Owned(Root, Button) || Button.matches(":disabled")) return;
            if (Button === Prev) SetView(MonthShift(View, -1));
            else if (Button === Next) SetView(MonthShift(View, 1));
            else if (Button === Now) SetView(Today());
            else if (Grid.contains(Button) && Button.dataset.esCalendarDay) {
                const DateValue = Parse(Button.dataset.esCalendarDay);
                if (DateValue) Select(DateValue);
            }
        }
        function Keydown(EventValue) {
            const Button = EventValue.target;
            if (
                !Active ||
                !Owned(Root, Button) ||
                !Grid.contains(Button) ||
                !Button.matches("button[data-es-calendar-day]:not(:disabled)")
            )
                return;
            const DateValue = Parse(Button.dataset.esCalendarDay),
                Step = getComputedStyle(Root).direction === "rtl" ? -1 : 1;
            let Target;
            switch (EventValue.key) {
                case "ArrowLeft":
                    Target = Shifted(DateValue, -Step);
                    break;
                case "ArrowRight":
                    Target = Shifted(DateValue, Step);
                    break;
                case "ArrowUp":
                    Target = Shifted(DateValue, -7);
                    break;
                case "ArrowDown":
                    Target = Shifted(DateValue, 7);
                    break;
                case "Home":
                    Target = Shifted(DateValue, -((DateValue.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "End":
                    Target = Shifted(DateValue, 6 - ((DateValue.getUTCDay() - WeekStart() + 7) % 7));
                    break;
                case "PageUp":
                    Target = MonthShift(DateValue, -1);
                    break;
                case "PageDown":
                    Target = MonthShift(DateValue, 1);
                    break;
                default:
                    return;
            }
            EventValue.preventDefault();
            if (!Available(Target)) return;
            if (Iso(MonthOf(Target)) !== Iso(View)) SetView(Target, true);
            else
                SetFocus(Iso(Target))?.focus({
                    preventScroll: true,
                });
        }
        function Reset(EventValue) {
            if (EventValue.target !== Field.form) return;
            setTimeout(() => {
                if (Active && !EventValue.defaultPrevented && EventValue.target === Field.form) {
                    View = MonthOf(Parse(Field.value) ?? Today());
                    FocusDate = null;
                    Render();
                }
            }, 0);
        }
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Root.removeEventListener("click", Click);
            Root.removeEventListener("keydown", Keydown);
            Root.removeEventListener("input", Input);
            Root.removeEventListener("change", Input);
            document.removeEventListener("reset", Reset, true);
            Panel.hidden = Baseline.panel;
            Grid.replaceChildren(...Baseline.grid);
            Heading.replaceChildren(...Baseline.heading);
            Prev.disabled = Baseline.prev;
            Next.disabled = Baseline.next;
            Now.disabled = Baseline.now;
            if (Empty) Empty.hidden = Baseline.empty;
            for (const El of Records) Release(El);
            Instances.delete(Root);
        };
        // Observe author constraints and language/week configuration; never observe generated children.
        const Observer = new MutationObserver(() => {
            if (Active) Render();
        });
        Observer.observe(Root, {
            attributes: true,
            attributeFilter: ["data-es-calendar-week-start", "lang", "dir"],
        });
        Observer.observe(Field, {
            attributes: true,
            attributeFilter: ["min", "max", "step", "disabled", "readonly", "required", "value"],
        });
        for (let Ancestor = Field.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
            if (Ancestor.matches("fieldset"))
                Observer.observe(Ancestor, {
                    attributes: true,
                    attributeFilter: ["disabled"],
                });
        Instances.set(Root, Dispose);
        Root.addEventListener("click", Click);
        Root.addEventListener("keydown", Keydown);
        Root.addEventListener("input", Input);
        Root.addEventListener("change", Input);
        document.addEventListener("reset", Reset, true);
        Panel.hidden = false;
        Render();
        Dispose.refresh = () => {
            if (Active) Render();
        };
        return Dispose;
    }
    Ns.calendar = Object.freeze({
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
const Api = globalThis.EnderStyle.calendar;
export default Api;
export const init = Api.init;
