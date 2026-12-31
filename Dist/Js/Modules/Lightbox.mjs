/*!
 * EnderStyle v1.0.0 Lightbox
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
    if (Ns.lightbox) return;
    const Roots = new WeakMap(),
        LinkStates = new WeakMap();
    /**
     * [EN] Connects gallery selection and enlarged media.
     * [FR] Relie la sélection de galerie et les médias agrandis.
     */
    function Init(Root) {
        if (!(Root instanceof HTMLElement)) throw new TypeError("Expected image gallery.");
        if (Roots.has(Root)) return Roots.get(Root);
        const Own = (S) =>
            [...Root.querySelectorAll(S)].filter((E) => E.closest("[data-es-lightbox]") === Root);
        const Dialog = Own("dialog[data-es-lightbox-dialog]")[0];
        if (!Dialog || typeof Dialog.showModal !== "function") return () => {};
        // A thumbnail link may itself carry data-es-lightbox-caption. Only the
        // dialog's own contents can be the rendered image, legend or controls.
        const Part = (S) => Own(S).find((E) => Dialog.contains(E));
        const Image = Part("img[data-es-lightbox-image]"),
            Caption = Part("[data-es-lightbox-caption]"),
            Status = Part("[data-es-lightbox-status]"),
            Prev = Part("button[data-es-lightbox-prev]"),
            Next = Part("button[data-es-lightbox-next]"),
            Original = Part("a[data-es-lightbox-original]");
        if (!Image || !Caption) return () => {};
        const Allowed = (A) => {
            try {
                return ["http:", "https:", "file:"].includes(new URL(A.href, document.baseURI).protocol);
            } catch {
                return false;
            }
        };
        const Links = () =>
            Own("a[href][data-es-lightbox-link]").filter(
                (A) =>
                    !Dialog.contains(A) &&
                    !A.hasAttribute("download") &&
                    ["", "_self"].includes(A.target) &&
                    Allowed(A),
            );
        const Saved = new Map(),
            OwnedLinks = new Set(),
            Owner = {},
            Initial = (El, Keys) => {
                if (El && !Saved.has(El))
                    Saved.set(
                        El,
                        Keys.map((K) => [K, El.getAttribute(K)]),
                    );
            };
        Initial(Root, ["data-es-lightbox-ready"]);
        Initial(Image, ["src", "alt"]);
        Initial(Original, ["href"]);
        Initial(Prev, ["aria-disabled", "hidden"]);
        Initial(Next, ["aria-disabled", "hidden"]);
        const OldCaption = Caption.textContent,
            OldStatus = Status?.textContent;
        let Active = true,
            Items = [],
            Index = -1,
            Opener = null,
            BackdropPress = false;
        const Labels = (A) => ({
            alt: A.querySelector("img")?.alt ?? "",
            title:
                A.dataset.esLightboxCaption ??
                A.closest("figure")?.querySelector("figcaption")?.textContent ??
                A.querySelector("img")?.alt ??
                "",
        });
        function Render() {
            const A = Items[Index];
            if (!Active || !A) return;
            const { alt: Alt, title: Title } = Labels(A);
            if (Image.alt !== Alt) Image.alt = Alt;
            if (Image.src !== A.href) Image.src = A.href;
            if (Caption.textContent !== Title) Caption.textContent = Title;
            const Progress = Index + 1 + " / " + Items.length;
            if (Status && Status.textContent !== Progress) Status.textContent = Progress;
            if (Original && Original.href !== A.href) Original.href = A.href;
            // If a mutation leaves only one image, don't hide the focused navigation button.
            if (
                Dialog.open &&
                Items.length < 2 &&
                [Prev, Next].includes(Dialog.ownerDocument.activeElement)
            ) {
                const Fallback = Dialog.querySelector("[autofocus]:not(:disabled)") || Original || Dialog;
                Fallback.focus({
                    preventScroll: true,
                });
                if (!Active || !Dialog.open) return;
            }
            for (const [B, Edge] of [
                [Prev, Index === 0],
                [Next, Index === Items.length - 1],
            ])
                if (B) {
                    B.hidden = Items.length < 2;
                    B.setAttribute(
                        "aria-disabled",
                        String(
                            Items.length < 2 ||
                                (!Root.hasAttribute("data-es-lightbox-loop") && Edge) ||
                                B.disabled,
                        ),
                    );
                }
        }
        function Move(Delta) {
            if (!Active || !Dialog.open || Items.length < 2) return;
            const N = Index + Delta;
            Index = Root.hasAttribute("data-es-lightbox-loop")
                ? (N + Items.length) % Items.length
                : Math.max(0, Math.min(N, Items.length - 1));
            Render();
        }
        function Open(A) {
            if (!Active || Dialog.open) return false;
            const Candidates = Links(),
                CandidateIndex = Candidates.indexOf(A);
            if (CandidateIndex < 0) return false;
            Items = Candidates;
            Index = CandidateIndex;
            Opener = A;
            Render();
            try {
                Dialog.showModal();
                return true;
            } catch {
                Opener = null;
                return false;
            }
        }
        function LinkClick(E) {
            if (
                E.defaultPrevented ||
                E.button !== 0 ||
                E.ctrlKey ||
                E.metaKey ||
                E.shiftKey ||
                E.altKey ||
                !(E.target instanceof Element)
            )
                return;
            const A = E.target.closest("a[data-es-lightbox-link]");
            if (!A || A.closest("[data-es-lightbox]") !== Root) return;
            if (Open(A)) E.preventDefault();
        }
        const GoPrev = () => {
                if (Prev?.getAttribute("aria-disabled") !== "true") Move(-1);
            },
            GoNext = () => {
                if (Next?.getAttribute("aria-disabled") !== "true") Move(1);
            };
        function Keyboard(E) {
            if (
                E.defaultPrevented ||
                E.altKey ||
                E.ctrlKey ||
                E.metaKey ||
                E.shiftKey ||
                (E.target instanceof Element &&
                    E.target.closest("input,textarea,select,[contenteditable=true]"))
            )
                return;
            if (E.key === "Home" || E.key === "End") {
                E.preventDefault();
                Index = E.key === "Home" ? 0 : Items.length - 1;
                Render();
            } else if (E.key === "ArrowLeft" || E.key === "ArrowRight") {
                E.preventDefault();
                const Rtl = getComputedStyle(Dialog).direction === "rtl";
                Move((E.key === "ArrowRight" ? 1 : -1) * (Rtl ? -1 : 1));
            }
        }
        function Close() {
            // A previous close event can arrive during an immediate reopen.
            if (Dialog.open) return;
            const Focused = document.activeElement;
            if (
                Opener?.isConnected &&
                (!Focused ||
                    Focused === document.body ||
                    Focused === document.documentElement ||
                    Dialog.contains(Focused))
            )
                Opener.focus({
                    preventScroll: true,
                });
            Opener = null;
            BackdropPress = false;
            Items = [];
            Index = -1;
        }
        function Outside(E) {
            const R = Dialog.getBoundingClientRect();
            return (
                E.target === Dialog &&
                (E.clientX < R.left || E.clientX > R.right || E.clientY < R.top || E.clientY > R.bottom)
            );
        }
        const Down = (E) => {
                BackdropPress = Outside(E);
            },
            Up = (E) => {
                if (BackdropPress && Outside(E) && Root.hasAttribute("data-es-lightbox-backdrop"))
                    Dialog.close();
                BackdropPress = false;
            };
        Root.addEventListener("click", LinkClick);
        Prev?.addEventListener("click", GoPrev);
        Next?.addEventListener("click", GoNext);
        Dialog.addEventListener("keydown", Keyboard);
        Dialog.addEventListener("close", Close);
        Dialog.addEventListener("pointerdown", Down);
        Dialog.addEventListener("pointerup", Up);
        const Restore = (A, Key, Value) => {
            if (Value === null) A.removeAttribute(Key);
            else A.setAttribute(Key, Value);
        };
        const Release = (A) => {
            const State = LinkStates.get(A);
            if (State?.owner === Owner) {
                for (const [Key, Value] of State.baseline) Restore(A, Key, Value);
                LinkStates.delete(A);
            }
            OwnedLinks.delete(A);
        };
        const Mark = (A) => {
            const Previous = LinkStates.get(A),
                Baseline =
                    Previous?.baseline ??
                    ["aria-haspopup", "aria-controls"].map((Key) => [Key, A.getAttribute(Key)]);
            LinkStates.set(A, {
                owner: Owner,
                baseline: Baseline,
            });
            OwnedLinks.add(A);
            A.setAttribute("aria-haspopup", "dialog");
            if (Dialog.id) A.setAttribute("aria-controls", Dialog.id);
            else Restore(A, "aria-controls", Baseline.find(([Key]) => Key === "aria-controls")[1]);
        };
        const Refresh = () => {
            if (!Active) return;
            const Candidates = Links(),
                Eligible = new Set(Candidates);
            for (const A of OwnedLinks) if (!Eligible.has(A)) Release(A);
            for (const A of Candidates) Mark(A);
            if (Dialog.open && Items.length) {
                const Selected = Items[Index];
                Items = Candidates;
                if (!Items.length) {
                    Index = -1;
                    Dialog.close();
                    return;
                }
                const Retained = Items.indexOf(Selected);
                Index = Retained >= 0 ? Retained : Math.min(Math.max(0, Index), Items.length - 1);
                Render();
            }
        };
        Refresh();
        Root.setAttribute("data-es-lightbox-ready", "");
        const Observer = new MutationObserver(Refresh);
        Observer.observe(Root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "href",
                "src",
                "alt",
                "target",
                "download",
                "data-es-lightbox-link",
                "data-es-lightbox-caption",
                "data-es-lightbox",
                "id",
            ],
        });
        const Dispose = () => {
            if (!Active) return;
            Active = false;
            Observer.disconnect();
            for (const A of OwnedLinks) Release(A);
            if (Dialog.open) {
                Dialog.close();
                Close();
            }
            Root.removeEventListener("click", LinkClick);
            Prev?.removeEventListener("click", GoPrev);
            Next?.removeEventListener("click", GoNext);
            Dialog.removeEventListener("keydown", Keyboard);
            Dialog.removeEventListener("close", Close);
            Dialog.removeEventListener("pointerdown", Down);
            Dialog.removeEventListener("pointerup", Up);
            for (const [El, Attrs] of Saved)
                for (const [K, V] of Attrs) V === null ? El.removeAttribute(K) : El.setAttribute(K, V);
            Caption.textContent = OldCaption;
            if (Status) Status.textContent = OldStatus;
            Roots.delete(Root);
        };
        Dispose.refresh = Refresh;
        Roots.set(Root, Dispose);
        return Dispose;
    }
    Ns.lightbox = Object.freeze({
        init: Init,
    });
    const Boot = () => document.querySelectorAll("[data-es-lightbox]").forEach(Init);
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Boot, {
            once: true,
        });
    else Boot();
})();

;
const Api = globalThis.EnderStyle.lightbox;
export default Api;
export const init = Api.init;
