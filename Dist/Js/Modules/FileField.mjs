/*!
 * EnderStyle v1.0.0 FileField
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
    if (Ns.filefield) return;
    const Roots = new WeakMap();
    /**
     * [EN] Synchronizes file inputs and their feedback.
     * [FR] Synchronise les champs de fichiers et leurs indications.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected native file field.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].find((E) => E.closest("[data-es-file-field]") === Root);
        const Input = Own("input[type=file][data-es-file-input]"),
            List = Own("[data-es-file-list]"),
            Clear = Own("button[type=button][data-es-file-clear]"),
            Status = Own("[data-es-file-status]");
        if (!Input || !List) return () => {};
        const Ready = Root.getAttribute("data-es-file-ready"),
            OldList = [...List.childNodes],
            OldHidden = List.hidden,
            OldClear = Clear?.hidden,
            OldStatus = Status?.textContent,
            OldStatusHidden = Status?.hidden,
            Form = Input.form;
        let Active = true,
            CanRemove = typeof DataTransfer === "function" && Root.hasAttribute("data-es-file-removable");
        const Doc = Root.ownerDocument,
            Belongs = () => Active && Input.closest("[data-es-file-field]") === Root;
        const Current = () => Array.from(Input.files ?? []),
            Available = () => Belongs() && !Input.matches(":disabled");
        const Locale = Root.closest("[lang]")?.lang || document.documentElement.lang || undefined;
        const Format = (Size) => {
            try {
                return new Intl.NumberFormat(Locale, {
                    style: "unit",
                    unit: "byte",
                    unitDisplay: "short",
                    notation: "compact",
                    maximumFractionDigits: 1,
                }).format(Size);
            } catch {
                return String(Size) + " B";
            }
        };
        function Emit() {
            if (!Belongs()) return false;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            if (!Belongs()) return false;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
            return Belongs();
        }
        function Refresh() {
            if (!Belongs()) return;
            const Files = Current();
            List.replaceChildren();
            List.hidden = !Files.length;
            for (const [Index, File] of Files.entries()) {
                const Item = document.createElement("li");
                Item.className = "es-file-field__item";
                const Name = document.createElement("span");
                Name.className = "es-file-field__name";
                Name.textContent = File.name;
                const Size = document.createElement("span");
                Size.className = "es-file-field__size";
                Size.textContent = Format(File.size);
                Item.append(Name, Size);
                if (CanRemove && Available()) {
                    const Button = document.createElement("button");
                    Button.type = "button";
                    Button.className = "es-button es-button--secondary es-button--sm";
                    Button.dataset.esFileRemove = String(Index);
                    Button.textContent = Root.dataset.esFileRemoveLabel || "×";
                    Button.setAttribute(
                        "aria-label",
                        (Root.dataset.esFileRemoveName || "{name}").replaceAll("{name}", File.name),
                    );
                    Item.append(Button);
                }
                List.append(Item);
            }
            if (Clear) Clear.hidden = !Files.length || !Available() || Clear.matches(":disabled");
            if (Status) {
                Status.hidden = false;
                Status.textContent = (
                    Files.length ? Status.dataset.esFileCount || "" : Status.dataset.esFileEmpty || ""
                ).replaceAll("{count}", String(Files.length));
            }
        }
        function Remove(Index) {
            const Files = Current();
            if (
                !Active ||
                !Available() ||
                !CanRemove ||
                !Number.isInteger(Index) ||
                Index < 0 ||
                Index >= Files.length
            )
                return;
            const Before = Doc.activeElement;
            try {
                const Dt = new DataTransfer();
                Files.forEach((F, I) => {
                    if (I !== Index) Dt.items.add(F);
                });
                Input.files = Dt.files;
            } catch {
                CanRemove = false;
                Refresh();
                Input.focus();
                return;
            }
            if (!Emit() || !Available()) return;
            const Focused = Doc.activeElement;
            if (Focused === Before || Focused === Doc.body || Focused === Doc.documentElement) {
                const Buttons = List.querySelectorAll("[data-es-file-remove]");
                (Buttons[Math.min(Index, Buttons.length - 1)] ?? Input).focus({
                    preventScroll: true,
                });
            }
        }
        const Click = (E) => {
            if (E.defaultPrevented || !(E.target instanceof Element)) return;
            const B = E.target.closest("button[data-es-file-remove]");
            if (
                !B ||
                !List.contains(B) ||
                B.closest("[data-es-file-field]") !== Root ||
                B.matches(":disabled")
            )
                return;
            Remove(Number(B.dataset.esFileRemove));
        };
        function ClearList() {
            if (
                !Active ||
                !Available() ||
                Clear?.closest("[data-es-file-field]") !== Root ||
                Clear?.matches(":disabled") ||
                !Current().length
            )
                return;
            Input.value = "";
            Input.focus({
                preventScroll: true,
            });
            Emit();
        }
        const Reset = () => setTimeout(Refresh, 0);
        Root.setAttribute("data-es-file-ready", "");
        Input.addEventListener("change", Refresh);
        List.addEventListener("click", Click);
        Clear?.addEventListener("click", ClearList);
        Form?.addEventListener("reset", Reset);
        const Observer = typeof MutationObserver === "function" ? new MutationObserver(Refresh) : null;
        Observer?.observe(Input, {
            attributes: true,
            attributeFilter: ["disabled"],
        });
        if (Clear)
            Observer?.observe(Clear, {
                attributes: true,
                attributeFilter: ["disabled"],
            });
        const Fieldsets = new Set();
        for (const ElementValue of [Input, Clear].filter(Boolean))
            for (let Ancestor = ElementValue.parentElement; Ancestor; Ancestor = Ancestor.parentElement)
                if (Ancestor instanceof HTMLFieldSetElement) Fieldsets.add(Ancestor);
        Fieldsets.forEach((E) =>
            Observer?.observe(E, {
                attributes: true,
                attributeFilter: ["disabled"],
            }),
        );
        Refresh();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer?.disconnect();
            Input.removeEventListener("change", Refresh);
            List.removeEventListener("click", Click);
            Clear?.removeEventListener("click", ClearList);
            Form?.removeEventListener("reset", Reset);
            List.replaceChildren(...OldList);
            List.hidden = OldHidden;
            if (Clear) Clear.hidden = OldClear;
            if (Status) {
                Status.hidden = OldStatusHidden;
                Status.textContent = OldStatus;
            }
            Ready === null
                ? Root.removeAttribute("data-es-file-ready")
                : Root.setAttribute("data-es-file-ready", Ready);
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.filefield = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-file-field]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.filefield;
export default Api;
export const init = Api.init;
