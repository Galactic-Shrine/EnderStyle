/*!
 * EnderStyle v1.0.0 Dropzone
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
    if (Ns.dropzone) return;
    const Initialized = new WeakMap();
    /**
     * [EN] Connects file selection and drop interactions.
     * [FR] Relie la sélection et le dépôt de fichiers.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected file drop zone.");
        if (Initialized.has(Root)) return Initialized.get(Root);
        const Owns = (E) =>
            E instanceof Element &&
            Root.contains(E) &&
            (E.closest("[data-es-dropzone]") === Root || !E.closest("[data-es-dropzone]"));
        const Own = (Selector) => [...Root.querySelectorAll(Selector)].find(Owns);
        const Input = Own("input[type=file]"),
            Output = Own("[data-es-dropzone-files]");
        if (!Input) return () => {};
        const ErrorValue = Own("[data-es-dropzone-error]"),
            Form = Input.form,
            OldOutput = Output?.textContent,
            OldError = ErrorValue?.hidden,
            OldDrag = Root.getAttribute("data-es-dragover");
        let Active = true;
        const Belongs = () => Active && Owns(Input) && Input.type === "file";
        const Disabled = () => Input.matches(":disabled");
        const Reject = (FilesValue) => {
            if (!Belongs()) return;
            if (ErrorValue && Owns(ErrorValue)) ErrorValue.hidden = false;
            Root.dispatchEvent(
                new CustomEvent("es:filerejected", {
                    bubbles: true,
                    detail: {
                        files: FilesValue,
                    },
                }),
            );
        };
        const Files = (E) => E.dataTransfer?.types?.includes("Files");
        const Accepts = (File) => {
            const Rules = Input.accept
                .split(",")
                .map((X) => X.trim().toLowerCase())
                .filter(Boolean);
            return (
                !Rules.length ||
                Rules.some((Rule) =>
                    Rule.startsWith(".")
                        ? File.name.toLowerCase().endsWith(Rule)
                        : Rule.endsWith("/*")
                          ? File.type.toLowerCase().startsWith(Rule.slice(0, -1))
                          : File.type.toLowerCase() === Rule,
                )
            );
        };
        const Update = () => {
            if (!Belongs()) return;
            if (ErrorValue && Owns(ErrorValue)) ErrorValue.hidden = true;
            if (Output && Owns(Output))
                Output.textContent = Array.from(Input.files ?? [], (File) => File.name).join(", ");
        };
        const Over = (E) => {
            if (!Active || !Files(E)) return;
            if (!Belongs() || !Owns(E.target)) {
                Root.removeAttribute("data-es-dragover");
                return;
            }
            E.preventDefault();
            E.dataTransfer.dropEffect = Disabled() ? "none" : "copy";
            Root.toggleAttribute("data-es-dragover", !Disabled());
        };
        const Leave = (E) => {
            if (!Owns(E.relatedTarget)) Root.removeAttribute("data-es-dragover");
        };
        const Drop = (E) => {
            if (!Belongs() || !Owns(E.target) || !Files(E)) return;
            E.preventDefault();
            Root.removeAttribute("data-es-dragover");
            if (Disabled()) return;
            const Dropped = Array.from(E.dataTransfer.files);
            if (
                !Dropped.length ||
                Dropped.some((File) => !Accepts(File)) ||
                (!Input.multiple && Dropped.length > 1)
            ) {
                Reject(Dropped);
                return;
            }
            try {
                const Dt = new DataTransfer();
                Dropped.forEach((File) => Dt.items.add(File));
                Input.files = Dt.files;
            } catch {
                Reject(Dropped);
                return;
            }
            if (!Belongs()) return;
            const Connected = Root.isConnected;
            Input.dispatchEvent(
                new Event("input", {
                    bubbles: true,
                }),
            );
            // A synchronous application listener can dispose or replace this
            // instance, move its control, or remove the zone. Keep FileList native
            // but never send a second event from a no-longer-owning instance.
            if (!Belongs() || (Connected && !Root.isConnected)) return;
            Input.dispatchEvent(
                new Event("change", {
                    bubbles: true,
                }),
            );
        };
        const Reset = (E) =>
            queueMicrotask(() => {
                if (!E.defaultPrevented && Input.form === Form) Update();
            });
        Root.addEventListener("dragover", Over);
        Root.addEventListener("dragleave", Leave);
        Root.addEventListener("drop", Drop);
        Input.addEventListener("change", Update);
        Form?.addEventListener("reset", Reset);
        Update();
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Root.removeEventListener("dragover", Over);
            Root.removeEventListener("dragleave", Leave);
            Root.removeEventListener("drop", Drop);
            Input.removeEventListener("change", Update);
            Form?.removeEventListener("reset", Reset);
            OldDrag === null
                ? Root.removeAttribute("data-es-dragover")
                : Root.setAttribute("data-es-dragover", OldDrag);
            if (Output && Owns(Output)) Output.textContent = OldOutput;
            if (ErrorValue && Owns(ErrorValue)) ErrorValue.hidden = OldError;
            Initialized.delete(Root);
        };
        Initialized.set(Root, Dispose);
        return Dispose;
    }
    Ns.dropzone = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-dropzone]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.dropzone;
export default Api;
export const init = Api.init;
