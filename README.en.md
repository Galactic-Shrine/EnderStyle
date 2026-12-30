<div align="center">

# EnderStyle

The native HTML5, SCSS and JavaScript front-end framework from ⋞Galactic-Shrine⋟.

[![License: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm alpha](https://img.shields.io/npm/v/@galactic-shrine/ender-style/alpha)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[Official website](https://enderstyle.galactic-shrine.com/) · [GitHub repository](https://github.com/Galactic-Shrine/EnderStyle) · [npm package](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0-alpha.3) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [alpha.3 release](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

</div>

---

## README languages

[Français](README.md) · **English** · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [日本語](README.ja.md)

EnderStyle complements Ender Framework while remaining independent of the rendering engine: it also works with static pages, PHP applications, Odyssey and other template engines. Its design favours semantic HTML, progressive enhancement and standalone modules, with no jQuery dependency.

**Documented version:** 1.0.0-alpha.3 (prerelease). Before installing, verify that this version is available through the selected channel; the previously published prerelease 1.0.0-alpha.2 remains available. APIs may change before the stable release.

## Contents

- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [Sass customization](#sass-customization)
- [Documentation and history](#documentation-and-history)
- [Development](#development)
- [Contributing](#contributing)
- [Licenses](#licenses)

## Features

Features of this alpha.3 prerelease:

- **Layout and themes:** responsive CSS Grid with 12 columns by default, six responsive tiers, nested grids, utilities, application layouts and resizable panels; light, dark, system and Ender themes.
- **Navigation:** 25 navbar variants, dropdowns, sidebar, drawers, breadcrumbs, pagination, tabs, ScrollSpy, anchor navigation and context menus.
- **Forms:** native HTML controls, accordions, steppers, autocomplete, filterable multiple selection, file drop and selection, dates, durations, quantities, passwords, one-time codes, validation, repeatable and conditional fields.
- **Components and interactions:** buttons, cards, lists, avatars, sortable and pinned tables, alerts, toasts, dialogs, tooltips, progress, meters, skeleton loaders, timelines, ratings, command palettes, inline editing and clipboard copying.
- **Media:** aspect ratios, galleries, image comparisons, native lightboxes and nine carousels (eight fixed examples and one configurator).
- **Customization and assets:** 44 standalone JavaScript modules plus an aggregate entry point, 611 public Sass options, 1,050 original pictograms in outline and filled variants (2,100 SVG files, excluding the sprite, flags and brand assets).

## Installation

### npm

Once this version is available on npm, install it in your project:

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0-alpha.3
```

### Composer

Once this version has been indexed on Packagist, install the distribution in your Composer project:

```sh
composer require galactic-shrine/ender-style:1.0.0-alpha.3 --prefer-dist
```

### GitHub ZIP

When the GitHub release is available, download the distribution archive and its SHA-256 checksum. The site source and development tools are not included in the user package.

[Release archive and checksum](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

After installation with npm or Composer, expose only the `Dist/` directory needed for web assets, preserving its relative paths. Adapt the destination to your application, for example:

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

Never expose `node_modules/` or `vendor/` in your public document root. Keep the license notices and comply with the terms of each asset.

## Usage

For a quick start without a build tool, load CSS and the JavaScript bundle from jsDelivr once the files are available, pinned to a specific version:

```html
<!doctype html>
<html lang="en" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>EnderStyle example</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>Example menu</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">Option</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

With a local copy of `Dist/`, simply replace both CDN URLs with the paths to `Dist/Css/EnderStyle.min.css` and `Dist/Js/EnderStyle.min.js` in your public directory.

You can instead load only the necessary ES modules, without the classic bundle. For example, with a native import map (serve the page over HTTP or HTTPS):

```html
<link rel="stylesheet" href="./assets/enderstyle/Dist/Css/EnderStyle.min.css">
<script type="importmap">
{
  "imports": {
    "enderstyle": "./assets/enderstyle/Dist/Js/Modules/EnderStyle.mjs",
    "enderstyle/": "./assets/enderstyle/Dist/Js/Modules/"
  }
}
</script>
<script type="module">
  import "enderstyle/Dropdown.mjs";
</script>
```

## Sass customization

Public options use the `config-` and `grid-` prefixes. Create a `theme.scss` file in your project:

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

Install Sass if needed, then compile using the npm package's source path. This example assumes `Dist/` has already been copied to `public/assets/enderstyle/Dist/`; the output remains in its `Css/` directory to preserve relative asset URLs.

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

CSS variables also let you change colors and themes without recompiling. For Webpack integration, Sass options and import maps, refer to the guides for the version you use.

## Documentation and history

The website documentation is versioned in four languages: French, English, Spanish and Portuguese. This prerelease has 94 pages per language, including component documentation, galleries and copyable code examples. Older releases retain their own content.

Versioned alpha.3 documentation (these links become available after this version is deployed):

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/)

[Installation](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/installation.html) · [JavaScript modules](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/javascript.html) · [Sass guide](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/webpack.html) · [Migration](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/migration.html)

Change history, by language:

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md)

## Development

To work on the sources, use Git, Node.js 24, npm and Python 3.13 (for the generator and Python tests, as in CI).

```text
EnderStyle/
├── Dist/              # Distributed files: CSS, JavaScript, images, fonts
├── Src/
│   ├── Scss/          # Modular SCSS sources
│   ├── Js/            # JavaScript sources
│   └── Icons/         # Icon catalog and notices
├── Demo/              # Recipes and demonstrations
├── Site/              # Site generator and translations
├── Scripts/          # Build and packaging tools
├── Tests/            # Unit, browser and site tests
└── .github/workflows/ # GitHub Actions workflows
```

Reproducible build and Node tests:

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

Build and check the generated documentation, then optionally start its local server:

```sh
npm run site:build
npm run site:check
npm run site:serve
```

For browser tests, install the Playwright browsers required by your environment (Chromium, or Edge on Windows as configured by the test fixture), then run:

```sh
npx playwright install chromium
npm run test:browser
```

The optional VS Code Live Sass Compile extension (`glenn2223.live-sass`) is configured for the three SCSS entry points `EnderStyle.scss`, `EnderStyle-Construction.scss` and `EnderStyle-ShrineSans.scss`, with output in `Dist/Css/`. It helps edit styles but does not replace `npm run build`, which also generates JavaScript, source maps and SVG files.

Official distributions use signed tags and validated versions: GitHub Actions prepares npm via Trusted Publishing (OIDC), verifies Packagist/Composer indexing and deploys GitHub Pages separately. Preparing or building locally does not publish any package.

## Contributing

Contributions and issue reports are welcome. Add the tests and documentation corresponding to your changes, preserve native-component compatibility and license notices, and open an issue or pull request on GitHub.

[Report an issue](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Open a pull request](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## Licenses

- Original EnderStyle code is released under the [MIT license](LICENSE).
- The 556 flag SVGs (278 designs, 1×1 and 4×3 formats) come from flag-icons 7.10.0 under its separate MIT license: [Flag license](Dist/Images/Flags/LICENSE.flag-icons.txt) · [Flag provenance](Dist/Images/Flags/ORIGIN.txt).
- Third-party brand and technology assets carry their own licenses and remain the property of their respective owners; no affiliation is implied: [Brand notices](Dist/Images/Brands/NOTICE.txt) · [Flat brand notices](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans is optional (system fonts are used by default). Its separate license allows use to display text on a website or application, but prohibits modifying or redistributing the font files: [Shrine Sans license](Dist/Fonts/ShrineSans/LICENSE.txt).

Author: ⋞Galactic-Shrine⋟ and its community.
