/*!
 * EnderStyle v1.0.0 EnderDocToc
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
(() => {
    "use strict";

    function Init() {
        const Layout = document.querySelector(".es-doc-layout");
        if (!Layout) return;
        const Main = Layout.querySelector(":scope > main"),
            Toc = Layout.querySelector("[data-es-doc-toc]"),
            Panel = Toc?.closest("aside");
        if (!Main || !Toc || !Panel) return;
        const VisibleHeading = (El) => !El.closest(".doc-preview,.gallery-preview,[aria-hidden=true]");
        const Headings = [...Main.querySelectorAll("h2")].filter(VisibleHeading);
        const Groups = new Map(),
            Entries = [],
            Seen = new Set();
        let Serial = 0;
        function Label(Heading, StripBadge = false) {
            if (!StripBadge) return Heading.textContent.trim();
            const Clone = Heading.cloneNode(true);
            Clone.querySelectorAll(".es-badge").forEach((E) => E.remove());
            return Clone.textContent.trim();
        }
        function Target(Heading) {
            if (!Heading.id) {
                let Id = "doc-heading-" + ++Serial;
                while (document.getElementById(Id)) Id = "doc-heading-" + ++Serial;
                Heading.id = Id;
            }
            return Heading.id;
        }
        function Item(Heading, GroupName) {
            if (Seen.has(Heading)) return;
            Seen.add(Heading);
            if (GroupName) {
                let Group = Groups.get(GroupName);
                if (!Group) {
                    Group = {
                        name: GroupName,
                        headings: [],
                    };
                    Groups.set(GroupName, Group);
                    Entries.push(Group);
                }
                Group.headings.push(Heading);
            } else
                Entries.push({
                    heading: Heading,
                });
        }
        for (const Heading of Headings) {
            const Meta = Heading.closest(".gallery-meta,.doc-meta"),
                Badge = Meta?.querySelector(".es-badge");
            const Category = Meta?.dataset.docCategory ?? Badge?.textContent.trim();
            if (Category) {
                Item(Heading, Category);
                continue;
            }
            const Section = Heading.closest(
                "section[data-icon-category],section[data-doc-section],section[data-brand-flat-category],section[data-brand-category]",
            );
            if (Section && Section.querySelector("h2") === Heading) {
                const Children = [...Section.querySelectorAll("h3")].filter(VisibleHeading);
                if (Children.length) {
                    const Name = Label(Heading, true);
                    Target(Heading);
                    Children.forEach((Child) => Item(Child, Name));
                    continue;
                }
            }
            Item(Heading, null);
        }
        function Link(Heading) {
            const Li = document.createElement("li"),
                A = document.createElement("a");
            A.className = "es-sidebar__link";
            A.href = "#" + encodeURIComponent(Target(Heading));
            A.textContent = Label(Heading);
            Li.append(A);
            return Li;
        }
        let First = true;
        for (const Entry of Entries) {
            if (Entry.heading) {
                Toc.append(Link(Entry.heading));
                continue;
            }
            const Li = document.createElement("li"),
                Details = document.createElement("details"),
                Summary = document.createElement("summary"),
                List = document.createElement("ul");
            Details.className = "es-sidebar es-doc-toc-group";
            Details.dataset.esDocTocCategory = Entry.name;
            Details.open = First;
            First = false;
            Summary.textContent = Entry.name;
            List.className = "es-sidebar__list";
            Entry.headings.forEach((H) => List.append(Link(H)));
            Details.append(Summary, List);
            Li.append(Details);
            Toc.append(Li);
        }
        Panel.hidden = !Entries.length;
        const Small = matchMedia("(max-width:55.99rem)");
        const Sync = () => {
            Layout.querySelectorAll("aside > details.es-doc-disclosure").forEach((El) => {
                El.open = !Small.matches;
            });
        };
        Sync();
        Small.addEventListener("change", Sync);
        // Native fragments can refer to an ID assigned while assembling this outline.
        let Fragment;
        try {
            Fragment = decodeURIComponent(location.hash.slice(1));
        } catch {}
        if (Fragment) {
            const Match = [...Toc.querySelectorAll("a")].find(
                (A) => A.hash === "#" + encodeURIComponent(Fragment),
            );
            const Group = Match?.closest("details.es-doc-toc-group");
            if (Group) Group.open = true;
            if (Fragment.startsWith("doc-heading-")) document.getElementById(Fragment)?.scrollIntoView();
        }
        if (!Entries.length || !globalThis.EnderStyle?.scrollspy) return;
        const Outer = Panel.querySelector(":scope > details.es-doc-disclosure");
        const Pixel = (Value) => Number.parseFloat(Value) || 0;
        const FirstTarget = document.getElementById(decodeURIComponent(Toc.querySelector("a").hash.slice(1)));
        const Offset =
            Pixel(getComputedStyle(document.documentElement).scrollPaddingTop) +
            Pixel(getComputedStyle(FirstTarget).scrollMarginTop);
        Toc.setAttribute("data-es-scrollspy-offset", String(Offset));
        let PreviousGroup = null,
            PreviousLink = null;
        function SyncActive() {
            const LinkValue = Toc.querySelector('a[aria-current="location"]');
            const Group = LinkValue?.closest("details.es-doc-toc-group") ?? null;
            const Sticky = getComputedStyle(Panel).position === "sticky";
            if (Group !== PreviousGroup) {
                PreviousGroup?.removeAttribute("data-es-doc-toc-current");
                if (Group) {
                    Group.setAttribute("data-es-doc-toc-current", "");
                    // A visible, static outline must not resize the document on scroll.
                    if (Sticky || !Outer?.open) Group.open = true;
                }
                PreviousGroup = Group;
            }
            if (LinkValue && LinkValue !== PreviousLink && Sticky && LinkValue.getClientRects().length) {
                const Bounds = Panel.getBoundingClientRect(),
                    ItemValue = LinkValue.getBoundingClientRect();
                const Top = Bounds.top + Panel.clientTop,
                    Bottom = Top + Panel.clientHeight;
                if (ItemValue.top < Top) Panel.scrollTop += ItemValue.top - Top;
                else if (ItemValue.bottom > Bottom) Panel.scrollTop += ItemValue.bottom - Bottom;
            }
            PreviousLink = LinkValue;
        }
        const CurrentObserver = new MutationObserver(SyncActive);
        CurrentObserver.observe(Toc, {
            attributes: true,
            subtree: true,
            attributeFilter: ["aria-current"],
        });
        EnderStyle.scrollspy.init(Toc);
        SyncActive();
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", Init, {
            once: true,
        });
    else Init();
})();
