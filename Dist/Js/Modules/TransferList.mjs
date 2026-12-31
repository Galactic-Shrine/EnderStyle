/*!
 * EnderStyle v1.0.0 TransferList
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
    if (Ns.transferlist) return;
    const Roots = new WeakMap();
    /**
     * [EN] Connects selection and transfers between lists.
     * [FR] Relie la sélection et les transferts entre listes.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected transfer list.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-transfer]") === Root);
        const Source = Own("select[multiple][data-es-transfer-source]"),
            Fallback = Own("[data-es-transfer-fallback]"),
            Panel = Own("[data-es-transfer-panel]"),
            Left = Own("select[multiple][data-es-transfer-available]"),
            Right = Own("select[multiple][data-es-transfer-selected]");
        const Add = Own("button[type=button][data-es-transfer-add]"),
            Remove = Own("button[type=button][data-es-transfer-remove]"),
            All = Own("button[type=button][data-es-transfer-add-all]"),
            None = Own("button[type=button][data-es-transfer-remove-all]");
        const Count = Own("[data-es-transfer-count]"),
            ErrorValue = Own("[data-es-transfer-error]"),
            Status = Own("[data-es-transfer-status]");
        if (
            !Source ||
            !Fallback ||
            !Fallback.contains(Source) ||
            !Panel ||
            !Left ||
            !Right ||
            !Add ||
            !Remove ||
            Left.name ||
            Right.name ||
            (Source.required && !ErrorValue)
        )
            return () => {};
        const Saved = [Fallback, Panel, ErrorValue, Status].filter(Boolean).map((E) => [E, E.hidden]);
        const Buttons = [Add, Remove, All, None].filter(Boolean),
            OriginalDisabled = new Map([Left, Right, ...Buttons].map((E) => [E, E.disabled]));
        const CountText = Count?.textContent,
            ErrorText = ErrorValue?.textContent,
            OriginalLeft = [...Left.childNodes],
            OriginalRight = [...Right.childNodes];
        const Form = Source.form,
            Doc = Root.ownerDocument;
        let Active = true,
            Options = [];
        const Belongs = () => Active && Source.closest("[data-es-transfer]") === Root;
        const Unusable = (O) =>
            O.disabled || O.hidden || O.parentElement?.matches("optgroup[disabled],optgroup[hidden]");
        function Available(Select, OnlySelected) {
            return [...Select.options].filter(
                (O) => !O.disabled && !O.hidden && (!OnlySelected || O.selected),
            );
        }
        function Controls() {
            const Disabled = Source.matches(":disabled");
            Left.disabled = Disabled || OriginalDisabled.get(Left);
            Right.disabled = Disabled || OriginalDisabled.get(Right);
            for (const [B, Select, Selected] of [
                [Add, Left, true],
                [Remove, Right, true],
                [All, Left, false],
                [None, Right, false],
            ])
                if (B)
                    B.disabled =
                        Disabled ||
                        OriginalDisabled.get(B) ||
                        Select.matches(":disabled") ||
                        !Available(Select, Selected).length;
        }
        function Refresh() {
            if (!Belongs()) return;
            // Preserve the temporary highlights by the source option identity, not its
            // index, which may change when application code inserts or renames options.
            const Highlighted = new Map(
                [Left, Right].map((Select) => [
                    Select,
                    new Set([...Select.selectedOptions].map((O) => Options[Number(O.value)])),
                ]),
            );
            Options = [...Source.options];
            // The named native select remains the only submitted field.
            for (const [Select, Selected] of [
                [Left, false],
                [Right, true],
            ]) {
                const Nodes = Options.flatMap((O, I) => {
                    if (O.selected !== Selected || O.hidden || O.parentElement?.matches("optgroup[hidden]"))
                        return [];
                    const N = document.createElement("option");
                    N.value = String(I);
                    N.textContent = O.label;
                    N.disabled = Unusable(O);
                    N.selected = !N.disabled && Highlighted.get(Select).has(O);
                    return [N];
                });
                Select.replaceChildren(...Nodes);
            }
            if (Count) Count.textContent = String(Options.filter((O) => O.selected && !Unusable(O)).length);
            if (ErrorValue && Source.validity.valid) {
                ErrorValue.hidden = true;
                ErrorValue.textContent = "";
            }
            Controls();
        }
        function Move(From, To, OnlySelected) {
            if (!Belongs() || Source.matches(":disabled") || From.matches(":disabled")) return;
            const Before = Doc.activeElement;
            const Chosen = Available(From, OnlySelected)
                .map((O) => Options[Number(O.value)])
                .filter((O) => O && O.closest("select") === Source && !Unusable(O));
            if (!Chosen.length) return;
            Chosen.forEach((O) => (O.selected = To));
            Source.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Belongs()) return;
            Source.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            if (!Belongs()) return;
            const Current = Doc.activeElement,
                Destination = To ? Right : Left;
            if (
                (Current === Before || Current === Doc.body || Current === Doc.documentElement) &&
                !Destination.matches(":disabled")
            )
                Destination.focus({
                    preventScroll: true,
                });
        }
        const Bind = (From, To, Selected) => (EventValue) => {
            const B = EventValue.currentTarget;
            if (B.closest("[data-es-transfer]") === Root && !B.matches(":disabled")) Move(From, To, Selected);
        };
        const Listeners = [
            [Add, Bind(Left, true, true)],
            [Remove, Bind(Right, false, true)],
            [All, Bind(Left, true, false)],
            [None, Bind(Right, false, false)],
        ].filter(([E]) => E);
        const Invalid = (EventValue) => {
            if (!ErrorValue) return;
            EventValue.preventDefault();
            ErrorValue.textContent = Source.validationMessage;
            ErrorValue.hidden = false;
            if (![Left, Right].includes(document.activeElement))
                Left.focus({
                    preventScroll: false,
                });
        };
        const Reset = () =>
            setTimeout(() => {
                if (Active) {
                    if (ErrorValue) {
                        ErrorValue.hidden = true;
                        ErrorValue.textContent = "";
                    }
                    Refresh();
                }
            }, 0);
        Fallback.hidden = true;
        Panel.hidden = false;
        if (Status) Status.hidden = false;
        Listeners.forEach(([E, Fn]) => E.addEventListener("click", Fn));
        Left.addEventListener("change", Controls);
        Right.addEventListener("change", Controls);
        Source.addEventListener("input", Refresh);
        Source.addEventListener("change", Refresh);
        Source.addEventListener("invalid", Invalid);
        Form?.addEventListener("reset", Reset);
        const Observer = new MutationObserver((Records) => {
            if (!Belongs()) return;
            // Source/fieldset disabled changes need only update controls; option changes
            // rebuild the mirrors while preserving selected identities.
            if (
                Records.some((R) =>
                    R.target === Source
                        ? R.type !== "attributes" || R.attributeName !== "disabled"
                        : Source.contains(R.target),
                )
            )
                Refresh();
            else Controls();
        });
        Observer.observe(Source, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["disabled", "hidden", "label", "selected", "value"],
        });
        const Fieldsets = new Set();
        for (const Element of [Source, Left, Right, ...Buttons])
            for (let Ancestor = Element.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
                if (Ancestor instanceof HTMLFieldSetElement) Fieldsets.add(Ancestor);
        Fieldsets.forEach((E) =>
            Observer.observe(E, {
                attributes: true,
                attributeFilter: ["disabled"],
            }),
        );
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            Listeners.forEach(([E, Fn]) => E.removeEventListener("click", Fn));
            Left.removeEventListener("change", Controls);
            Right.removeEventListener("change", Controls);
            Source.removeEventListener("input", Refresh);
            Source.removeEventListener("change", Refresh);
            Source.removeEventListener("invalid", Invalid);
            Form?.removeEventListener("reset", Reset);
            Left.replaceChildren(...OriginalLeft);
            Right.replaceChildren(...OriginalRight);
            Saved.forEach(([E, V]) => (E.hidden = V));
            OriginalDisabled.forEach((V, E) => (E.disabled = V));
            if (Count) Count.textContent = CountText;
            if (ErrorValue) ErrorValue.textContent = ErrorText;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.transferlist = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-transfer]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.transferlist;
export default Api;
export const init = Api.init;
