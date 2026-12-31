/*!
 * EnderStyle v1.0.0 Repeater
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
    if (Ns.repeater) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects repeated form groups and their controls.
     * [FR] Relie les groupes de formulaire répétables et leurs contrôles.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected repeating fields.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-repeat]") === Root);
        const List = Own("[data-es-repeat-list]")[0],
            Template = Own("template[data-es-repeat-template]")[0],
            Add = Own("button[type=button][data-es-repeat-add]")[0],
            Status = Own("[data-es-repeat-status]")[0];
        if (
            !List ||
            !Template ||
            !Add ||
            Template.content.children.length !== 1 ||
            !Template.content.firstElementChild.matches("[data-es-repeat-row]")
        )
            return () => {};
        const Rows = () => [...List.children].filter((E) => E.matches("[data-es-repeat-row]"));
        const Bound = (V, F) =>
            V !== undefined && /^\d+$/.test(V) && Number.isSafeInteger(Number(V)) ? Number(V) : F;
        const Min = Bound(Root.dataset.esRepeatMin, 0),
            Max = Math.max(Min, Bound(Root.dataset.esRepeatMax, Infinity));
        const Saved = new Map(),
            Initial = (El, Keys) => {
                if (El && !Saved.has(El))
                    Saved.set(
                        El,
                        Keys.map((K) => [K, El.getAttribute(K)]),
                    );
            };
        Initial(Root, ["data-es-repeat-ready"]);
        Initial(Add, ["hidden", "aria-disabled", "aria-controls"]);
        Initial(Status, ["hidden"]);
        const OldStatus = Status?.textContent;
        const NextIndex = () =>
            Rows().reduce((Next, E) => Math.max(Next, Bound(E.dataset.esRepeatRow, 0) + 1), 1);
        let Active = true,
            Serial = NextIndex();
        const Fields = (E) =>
            [...E.querySelectorAll("input:not([type=hidden]),select,textarea,button,[tabindex]")].filter(
                (X) => !X.disabled && !X.hidden && X.tabIndex >= 0 && X.getClientRects().length,
            );
        const FirstField = (E) => Fields(E).find((X) => X.matches("input,select,textarea")) ?? Fields(E)[0];
        function Announce(Message) {
            if (Status && Message) {
                Status.textContent = Message.replaceAll("{count}", String(Rows().length));
                Status.hidden = false;
            }
        }
        function Refresh() {
            const Count = Rows().length;
            Add.setAttribute("aria-disabled", String(Add.disabled || Count >= Max));
            Add.hidden = false;
            for (const Row of Rows()) {
                for (const Button of Row.querySelectorAll("button[type=button][data-es-repeat-remove]")) {
                    if (
                        Button.closest("[data-es-repeat]") !== Root ||
                        Button.closest("[data-es-repeat-row]") !== Row
                    )
                        continue;
                    Initial(Button, ["hidden", "aria-disabled"]);
                    Button.hidden = false;
                    Button.setAttribute("aria-disabled", String(Button.disabled || Count <= Min));
                }
            }
        }
        function Clone() {
            // Application code may have inserted rows since init, including fields without IDs.
            // Advance past those indices too while keeping our own sequence monotonic.
            Serial = Math.max(Serial, NextIndex());
            const Row = Template.content.firstElementChild.cloneNode(true),
                Attrs = ["id", "name", "for", "aria-labelledby", "aria-describedby", "aria-controls", "list"];
            for (let Tries = 0; Tries < 100; Tries++) {
                const Index = Serial++,
                    Nodes = [Row, ...Row.querySelectorAll("*")];
                if (!Number.isSafeInteger(Index)) return null;
                const Ids = Nodes.filter((E) => E.id).map((E) => E.id.replaceAll("__INDEX__", String(Index)));
                if (Ids.length !== new Set(Ids).size) return null;
                if (Ids.some((Id) => document.getElementById(Id))) continue;
                for (const El of Nodes)
                    for (const Attr of Attrs)
                        if (El.hasAttribute(Attr))
                            El.setAttribute(
                                Attr,
                                El.getAttribute(Attr).replaceAll("__INDEX__", String(Index)),
                            );
                Row.dataset.esRepeatRow = String(Index);
                return Row;
            }
            return null;
        }
        function AddRow() {
            if (!Active || Add.disabled || Rows().length >= Max) return;
            const Row = Clone();
            if (!Row) return;
            List.append(Row);
            Refresh();
            FirstField(Row)?.focus();
            Announce(Status?.dataset.esRepeatAdded);
            Root.dispatchEvent(
                new CustomEvent("enderstyle:repeat-add", {
                    bubbles: true,
                    detail: {
                        row: Row,
                        index: Row.dataset.esRepeatRow,
                    },
                }),
            );
        }
        function RemoveRow(Button) {
            const Row = Button.closest("[data-es-repeat-row]"),
                All = Rows(),
                Index = All.indexOf(Row);
            if (Index < 0 || Button.disabled || All.length <= Min) return;
            const Next = All[Index + 1] ?? All[Index - 1],
                HadFocus = Row.contains(document.activeElement);
            Row.remove();
            for (const El of Saved.keys()) if (Row.contains(El)) Saved.delete(El);
            Refresh();
            if (HadFocus) ((Next && FirstField(Next)) || Add).focus();
            Announce(Status?.dataset.esRepeatRemoved);
            Root.dispatchEvent(
                new CustomEvent("enderstyle:repeat-remove", {
                    bubbles: true,
                    detail: {
                        row: Row,
                        index: Row.dataset.esRepeatRow,
                    },
                }),
            );
        }
        function Click(E) {
            if (E.defaultPrevented || !(E.target instanceof Element)) return;
            const B = E.target.closest("button[type=button][data-es-repeat-remove]");
            if (!B || B.closest("[data-es-repeat]") !== Root) return;
            RemoveRow(B);
        }
        // Native form reset resets values of current rows; it deliberately does not destroy or recreate rows.
        Add.addEventListener("click", AddRow);
        List.addEventListener("click", Click);
        Root.setAttribute("data-es-repeat-ready", "");
        if (Status) Status.hidden = false;
        if (List.id) Add.setAttribute("aria-controls", List.id);
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Add.removeEventListener("click", AddRow);
            List.removeEventListener("click", Click);
            for (const [El, Attrs] of Saved)
                for (const [K, V] of Attrs) V === null ? El.removeAttribute(K) : El.setAttribute(K, V);
            if (Status) Status.textContent = OldStatus;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.repeater = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-repeat]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.repeater;
export default Api;
export const init = Api.init;
