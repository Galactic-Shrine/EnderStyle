# Changelog — EnderStyle

This document summarises how EnderStyle has evolved since its creation. The first commits were reconstructed from development backups and pushed together. Changes are grouped by area, without individual modification dates. Development entries do not represent published releases.

## [1.0.0]

### Added
- Documentation and examples in seven languages; stable and prerelease version selector.
- Dedicated configurator: selective CSS, SCSS, JS/MJS and assets; custom themes, two synchronized previews and per-component Sass settings.
- Independent Primary and Secondary colors, Sass-generated palette, global or per-zone solid, soft, outline, text and glass tones.
- Flags grouped by continent, two formats, five sizes, reusable shapes and image/class examples; five icon sizes.
- Modules and variants: ScrollSpy, numeric ranges, calendars, tag inputs, Kanban, component previews, utilities, expanded cards and forms.
- Customizable scrollbars, global shapes, invisible button and combined visual mode.

### Changed
- Sass variables organized by function; standalone core, optional icons and font.
- Flag classes prefixed es-; current-version migration only, with before/after examples.
- JavaScript sources formatted consistently; classic JS and ESM distribution.

### Fixed
- Accessibility, focus, keyboard, RTL, mobile layout and dynamic component lifecycle.
- Button/link alignment; colored and rounded notifications, cards, lists and accordions without overlap.

## [1.0.0-alpha.3]

### Added
- Native ScrollSpy scroll-based navigation, with three demonstrations, independent tracking of sections and native links.
- 13 new file and transfer designs in outline and solid variants: 26 original SVGs.
- Native HTML one-time code field, with six visual variants and validation states; no built-in authentication transmission or verification.
- Layout helpers and new responsive utilities (alignment, logical positioning, overflow, widths and radii), with configurable SCSS scales.
- 17 additional original designs for time, calendars and weather (34 SVGs).
- Native measurement indicators with semantic thresholds, seven gauge and size variants, distinct from progress bars.
- Native HTML timelines: six vertical, horizontal, alternating and semantic variants, with configurable markers.
- 28 additional original communication designs (emails, conversations, calls and broadcasting), 56 SVGs.
- Native HTML ratings using radio buttons, star and heart variants, compact and read-only formats.
- Native tree views: six variants, connectors, icons, links and independent checkboxes.
- Numeric quantity fields with native increment and decrement controls, constraints and eight variants; standalone JavaScript module and HTML fallback.
- 31 additional original commerce, payment and delivery designs, 62 SVGs.
- Native duration fields and a calculated preview in a selected unit, with seven variants and a standalone module.
- Native HTML date, time, month and week pickers, eight demonstrations and documentation of Sass sizing options.
- 38 additional original development and systems designs, 76 SVGs.
- Panels resizable with keyboard, mouse and touch, with six variants and a standalone module.
- Responsive HTML grid layouts for applications, six variants with navigation and secondary panels.
- 32 original tools and maintenance designs, 64 SVGs, in a dedicated category.
- Local accent-insensitive filtering of lists, tables and cards, five variants and a standalone module.
- Native statistics cards, seven variants and configurable Sass sizing options.
- 37 additional original navigation, action and editing designs, 74 SVGs.
- Grouped selection of native checkboxes with an indeterminate state, filtering, sorting and six variants.
- Accessible empty states, seven layout variants and configurable Sass sizing options.
- 40 original business and organisation designs, 80 SVGs, in a dedicated category.
- Native tables with sticky headers, footers and columns, six additional variants and logical reading direction support.
- Explicit text and code copying, five variants and a standalone module with a manual selection fallback.
- 44 additional original travel, places, transport and outdoor designs, 88 SVGs.
- Accessible summary of native form validation, five variants and a standalone module.
- Inline editing of native HTML fields, five variants and a standalone module with confirmation and cancellation.
- 46 additional original education, science, mathematics and astronomy designs, 92 SVGs.

- Progressively enhanced context menus, five variants and a standalone module with native HTML actions and keyboard navigation.
- Helpers for displaying keys and keyboard shortcuts, six HTML kbd variants, without global key interception.

- 46 original health, accessibility and everyday life designs, 92 additional SVGs.

- Local command palettes, five variants and a standalone JavaScript module with search, keyboard focus and a native fallback.
- Reorderable ordered lists, five variants and a standalone module with accessible buttons, fixed items and field preservation.

- 54 additional original sports, activities, recreation and creative designs, 108 SVGs.

- Native HTML colour pickers with synchronised HEX input, colour swatches and six variants.
- Native multiple-selection transfer lists, five variants and a standalone module.

- 58 additional original plant, garden and animal designs, 116 SVGs.

- Text fields with a character counter compatible with maxlength and adaptive height, seven variants and a standalone module.
- Native HTML description lists, six variants and configurable Sass sizing options.

- 69 additional original fruit, vegetable, food, drink and cooking designs, 138 SVGs.

- Native horizontal and vertical scroll areas, six variants and a standalone module.
- Progressively enhanced comparison of two illustrations using a native HTML slider, five variants and a standalone module.

- 75 additional original security, privacy, infrastructure and service designs, 150 SVGs.

- Expandable image galleries with native HTML dialogs, keyboard navigation and six variants.
- Native anchor navigation helpers, back-to-top controls, offsets and skip links, six variants.

- 67 additional original architecture, signage and logistics designs, 134 SVGs.

- Repeatable HTML field groups with native templates, limits, unique labels and six variants.
- Native search fields with an accessible clear control, seven variants.

- 85 additional original environment, energy, industry and computer peripheral designs, 170 SVGs.

- Native conditional HTML fields with fieldsets hidden and disabled according to the selection, six variants.
- Native file pickers with a list of file names and sizes, optional removal, six variants.

- 98 additional original home and smart home, stationery, data and format designs, 196 SVGs. The target of 2,100 original SVGs has been reached.

- 93 new public Sass options: sizing for buttons, forms, cards, navbars, dropdown menus, badges, alerts, notifications, progress and loading. Existing default values are preserved.
- Detailed, searchable Sass reference in all four languages, with 611 public settings in total; utilities for logical positioning, alignment, order and stacking.
- Carousels: nine demonstrations, eight fixed examples and one configurator. Three indicator types (numbers, thumbnails, dots), eight internal and external anchor positions on all four sides, dynamic changes to type and position without rebuilding buttons or losing the selection.
- Carousel controls: grouped or independently positioned arrows, separate visibility settings for arrows and indicators, and background opacity; internal or external captions, title and description, adjustable backgrounds and colours, text with a shadow or outline. Two demonstrations using actual 21:9 banner images.
- Current documentation available in FR/EN/ES/PT, 94 reference pages per language; 44 standalone JavaScript modules and 25 navbar variants.

### Fixed
- Focus restoration in command palettes without taking focus away from another control that intentionally received it.
- Refinement of eight SVG designs after comparing silhouettes across the complete catalogue.
- Context menus close only after their anchor actually moves during scrolling.
- Preferences form identifier distinct from its documentation anchor.
- Full visual review of all 2,100 original SVGs: 1,050 outline/solid designs and 36 categories. Refinement of 27 designs and regeneration of the sprite; cropping, silhouette and legibility checks across multiple sizes and themes.
- Lifecycle of dialogs, menus, tooltips, notifications, alerts, tabs, accordions, spoilers and carousels: restoring author-defined state, intentional focus, disabled controls and safe reinitialisation during interactions.
- Robustness of native HTML forms: date ranges, conditional and repeatable groups, dynamic selections, search, passwords, quantities, durations, file fields, validation and events interrupted on disposal.
- Tables, grouped selection, reorderable lists and transfer lists: ownership of nested controls, sorting, limits, dynamic mutations and focus restoration.
- Scroll areas, image comparison and galleries, resizable panels: native limits, reinitialisation and logical RTL, keyboard and focus controls.
- Themes, forced colours, responsive navigation, command palettes, text copying, filtering and inline editing: enhanced accessibility and preserved behaviour during updates.
- Carousels: placement and captions checked on mobile and in RTL, controls grouped when a shared anchor could cause overlap; background transparency without dimming the glyphs.
- Removed the duplicate icon category index below the search and the redundant brands catalogue button; the side menus and search remain available.

## [1.0.0-alpha.2]

### Added
- Accessible toast notifications, exclusive or multiple accordions and step-by-step forms.
- Native HTML autocomplete, filterable multiple selection, file drop zones and date ranges.
- Eight new independent ES modules, themeable styles and expanded documentation.
- Static, selectable and removable chips; floating labels and password fields with configurable visibility.
- Documentation organised into nine categories, responsive typography scale, 21 pagination variants, 10 navigation variants, 9 tab models and 6 progress examples, 9 badge and card models, separate alerts and sliding panels with dedicated variants.
- Documentation and search available in French, English, Spanish and Portuguese; previous versions retain their own languages.

- CSS Grid layout with six responsive levels, automatic columns, nested grids, per-axis spacing, fluid and adaptive containers; expanded Sass settings and sixteen examples.
- Twenty-five navbar variants, including six with transparent controls and centred search, with an optional Alt S shortcut indicator.
- Composer guide, Webpack integration and Migration page, in four languages.
- Alerts separate from toasts, with twenty-three individual demonstrations; ten toast notification variants, including four with inverted coloured backgrounds.
- Diagonal dropdown menu anchors; independent sidebar navigation and sliding panel variants.

### Changed and fixed
- Softer light theme, more compact cards, uninterrupted animated progress patterns and consistent pagination.
- Transparent site navbar, active page indicated by text colour, and a language selector with rounded flags.
- Documentation organised by use, examples with copyable code and preserved version history.
- Controlled publishing via GitHub Actions: npm through a trusted publisher, Packagist synchronisation from tags.

## [1.0.0-alpha.1]

### Fixed
- Smaller GitHub and Composer archives: site sources, examples and development tools excluded.
- Rebuilding versioned documentation from the exact Git sources, independently of distribution archives.
- Verified npm and CDN access, managed by version.

## [1.0.0-alpha.0] — First prerelease

### Added
- Complete responsive navbar: choice of positions and shapes, logos, four-direction dropdown menus, search, sidebar navigation and sliding panels.
- Light, dark, system and Ender themes, with a remembered preference and customisable variables.
- Original SVG icon catalogue (344 files, 172 pictograms in outline and solid variants), categorisation, search and a separate brand catalogue.
- Consistent full-width documentation, collapsible tables of contents, global and local search, multilingual syntax highlighting, examples with copyable code and standalone galleries.
- Presentation homepage and planned distribution channels, without fictitious official release links.
- Lists, avatars (round, square, rounded, hexagonal and octagonal), buttons, loading skeletons, tooltips, popovers, spoilers, sortable tables, media and configurable carousels.
- Native JavaScript ES modules and import maps, in addition to the classic bundle.
- Typography configurable in SCSS and CSS: system fonts by default, optional Shrine Sans under a separate licence, used in the official documentation.

### Changed and fixed
- Custom static site generator and GitHub Pages site preparation, with internal test fixtures filtered out and links checked.
- Versioned documentation and version selector; dedicated distribution archive, independent of site sources.
- Bilingual French/English site, documentation index by category, language selector, breadcrumbs and a search index derived from the pages actually generated.
- 39 pages per language, expanded grid, utilities and dropdown menu documentation, local HTTP preview with MIME types for native modules.
- Synchronisation with the flag-icons 7.10.0 SVG flag collection, retaining its MIT licence and provenance.
- Internal documentation kept locally; public documentation separated within the site.
- Security update of Terser to 5.51.3 (development minification tool).
- Reorganisation of SCSS sources, consistent components, and optimised examples, navigation and focus.
- Corrections to the magnifying glass, key and hand SVGs; visual verification of the variants.
- Optional automatic carousel, respect for reduced-motion preferences, pause and resume, browser compatibility fixes.

### Foundation and first components
- HTML5, SCSS and native JavaScript foundation, configurable grid (12 columns by default), themes and basic components.
- Forms, buttons, navigation, tables, dialogs, tabs, progress, pagination, interactive messages and utilities.
- Compiled and minified CSS and JavaScript; Odyssey demonstration and local test archives.
- Flag configuration and initial automated component and browser validation.

### Initial history

- Backed up and consolidated existing local changes before organising the project into multiple repositories. This step marks the documented resumption of work on the sources.

- Added distribution CSS files and SVG flag resources.

- Updated the README and created the French documentation.

- Created the EnderStyle repository and made the first commit.
