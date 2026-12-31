<div align="center">

# EnderStyle

Das Frontend-Framework mit nativem HTML5, SCSS und JavaScript von ⋞Galactic-Shrine⋟.

[![Lizenz: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm latest](https://img.shields.io/npm/v/@galactic-shrine/ender-style/latest)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[Offizielle Website](https://enderstyle.galactic-shrine.com/) · [GitHub-Repository](https://github.com/Galactic-Shrine/EnderStyle) · [npm-Paket](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [Version 1.0.0](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0)

</div>

---

## README-Sprachen

[Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · **Deutsch**

EnderStyle ergänzt Ender Framework, bleibt jedoch von der Rendering-Engine unabhängig: Es funktioniert auch mit statischen Seiten, PHP-Anwendungen, Odyssey und anderen Template-Engines. Das Framework setzt auf semantisches HTML, progressive Verbesserung und eigenständige Module ohne Abhängigkeit von jQuery.

**Dokumentierte Version:** 1.0.0 (erste stabile Version).

## Inhalt

- [Funktionen](#funktionen)
- [Installation](#installation)
- [Verwendung](#verwendung)
- [Sass-Anpassung](#sass-anpassung)
- [Dokumentation und Versionshistorie](#dokumentation-und-versionshistorie)
- [Entwicklung](#entwicklung)
- [Mitwirken](#mitwirken)
- [Lizenzen](#lizenzen)

## Funktionen

Funktionen von V1:

- **Layout und Themes:** responsives CSS Grid mit standardmäßig 12 Spalten, sechs responsiven Stufen, verschachtelten Rastern, Hilfsklassen, Anwendungslayouts und größenveränderbaren Panels; helles, dunkles, System- und Ender-Theme.
- **Navigation:** 25 Navbar-Varianten, Dropdown-Menüs, Seitenleisten, ausziehbare Panels, Brotkrumennavigation, Seitennavigation, Tabs, ScrollSpy, Ankernavigation und Kontextmenüs.
- **Formulare:** native HTML-Steuerelemente, Akkordeons, Schrittformulare, Autovervollständigung, filterbare Mehrfachauswahl, Dateiablage per Drag-and-drop und Dateiauswahl, Datumsangaben, Zeitspannen, Mengen, Passwörter, Einmalcodes, Validierung, wiederholbare und bedingte Felder.
- **Komponenten und Interaktionen:** Schaltflächen, Karten, Listen, Avatare, sortierbare Tabellen mit fixierten Bereichen, Warnmeldungen, Toast-Benachrichtigungen, Dialoge, Tooltips, Fortschrittsanzeigen, Messanzeigen, Lade-Skeletons, Zeitleisten, Bewertungen, Befehlspaletten, Inline-Bearbeitung und Kopieren in die Zwischenablage.
- **Medien:** Seitenverhältnisse, Galerien, Bildvergleiche, native Lightboxen und neun Karussells (acht feste Beispiele und ein Konfigurator).
- **Anpassung und Ressourcen:** 53 eigenständige JavaScript-Module sowie ein gemeinsamer Einstiegspunkt, 695 öffentliche Sass-Optionen, 1.051 originale Piktogramme in Kontur- und Vollvarianten (2.102 SVG-Dateien, ohne Sprite, Flaggen und Markenressourcen).

Der Online-Konfigurator erstellt angepasste Distributionen und Themes und kompiliert Sass-Einstellungen mit Live-Vorschau. Symbole und Schrift sind optional.

## Installation

### npm

Sobald diese Version auf npm verfügbar ist, installieren Sie sie in Ihrem Projekt:

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0
```

### Composer

Sobald diese Version auf Packagist indexiert wurde, installieren Sie die Distribution in Ihrem Composer-Projekt:

```sh
composer require galactic-shrine/ender-style:1.0.0 --prefer-dist
```

### GitHub ZIP

Sobald die GitHub-Version verfügbar ist, laden Sie das Distributionsarchiv und dessen SHA-256-Prüfsumme herunter. Die Website-Quellen und Entwicklungswerkzeuge sind nicht im Nutzerpaket enthalten.

[Versionsarchiv und Prüfsumme](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0)

Stellen Sie nach der Installation mit npm oder Composer nur das für Webressourcen erforderliche Verzeichnis `Dist/` bereit und behalten Sie dessen relative Pfade bei. Passen Sie das Ziel an Ihre Anwendung an, zum Beispiel:

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

Machen Sie `node_modules/` oder `vendor/` niemals in Ihrem öffentlichen Web-Stammverzeichnis zugänglich. Bewahren Sie die Lizenzhinweise auf und beachten Sie die Bedingungen der jeweiligen Ressourcen.

## Verwendung

Für einen schnellen Einstieg ohne Build-Werkzeug laden Sie CSS und das JavaScript-Bundle von jsDelivr, sobald die Dateien verfügbar sind. Verwenden Sie dabei eine festgelegte Version:

```html
<!doctype html>
<html lang="de" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>EnderStyle-Beispiel</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>Beispielmenü</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">Option</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

Mit einer lokalen Kopie von `Dist/` ersetzen Sie einfach beide CDN-URLs durch die Pfade zu `Dist/Css/EnderStyle.min.css` und `Dist/Js/EnderStyle.min.js` in Ihrem öffentlichen Verzeichnis.

Alternativ können Sie nur die erforderlichen ES-Module ohne das klassische Bundle laden, zum Beispiel mithilfe einer nativen Import Map (stellen Sie die Seite über HTTP oder HTTPS bereit):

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

## Sass-Anpassung

Öffentliche Optionen verwenden die Präfixe `config-` und `grid-`. Erstellen Sie in Ihrem Projekt eine Datei `theme.scss`:

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

Installieren Sie bei Bedarf Sass und kompilieren Sie dann mit dem Quellpfad des npm-Pakets. Dieses Beispiel setzt voraus, dass `Dist/` bereits nach `public/assets/enderstyle/Dist/` kopiert wurde. Die Ausgabe verbleibt in dessen Verzeichnis `Css/`, damit die relativen URLs der Ressourcen erhalten bleiben.

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

Mithilfe von CSS-Variablen lassen sich Farben und Themes auch ohne Neukompilierung ändern. Informationen zur Webpack-Integration, zu Sass-Optionen und Import Maps finden Sie in den Anleitungen Ihrer gewählten Version.

## Dokumentation und Versionshistorie

Die versionierte Dokumentation ist in sieben Sprachen verfügbar: Französisch, Englisch, Spanisch, Portugiesisch, Italienisch, Japanisch und Deutsch. Ältere Versionen behalten ihre Inhalte.

Versionierte Dokumentation 1.0.0:

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0/pt/) · [Italiano](https://enderstyle.galactic-shrine.com/versions/1.0.0/it/) · [日本語](https://enderstyle.galactic-shrine.com/versions/1.0.0/ja/) · [Deutsch](https://enderstyle.galactic-shrine.com/versions/1.0.0/de/)

[Installation](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/installation.html) · [JavaScript-Module](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/javascript.html) · [Sass-Anleitung](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/webpack.html) · [Migration](https://enderstyle.galactic-shrine.com/versions/1.0.0/en/migration.html)

Änderungshistorie nach Sprache:

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md) · [Deutsch](CHANGELOG.de.md)

## Entwicklung

Für die Arbeit an den Quellen werden Git, Node.js 24, npm und Python 3.13 (für den Generator und die Python-Tests, wie in der CI-Umgebung) benötigt.

```text
EnderStyle/
├── Dist/              # Distributionsdateien: CSS, JavaScript, Bilder, Schriftarten
├── Src/
│   ├── Scss/          # Modulare SCSS-Quellen
│   ├── Js/            # JavaScript-Quellen
│   └── Icons/         # Icon-Katalog und Hinweise
├── Demo/              # Beispiele und Demonstrationen
├── Site/              # Website-Generator und Übersetzungen
├── Scripts/          # Build- und Paketierungswerkzeuge
├── Tests/            # Unit-, Browser- und Website-Tests
└── .github/workflows/ # GitHub-Actions-Workflows
```

Reproduzierbarer Build und Node-Tests:

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

Generieren und prüfen Sie die generierte Dokumentation und starten Sie optional den lokalen Server:

```sh
npm run site:build
npm run site:check
npm run site:serve
```

Installieren Sie für Browser-Tests die in Ihrer Umgebung benötigten Playwright-Browser (Chromium oder Edge unter Windows entsprechend der Testkonfiguration), und führen Sie anschließend Folgendes aus:

```sh
npx playwright install chromium
npm run test:browser
```

Die optionale VS-Code-Erweiterung Live Sass Compile (`glenn2223.live-sass`) ist für die drei SCSS-Einstiegspunkte `EnderStyle.scss`, `EnderStyle-Construction.scss` und `EnderStyle-ShrineSans.scss` konfiguriert und schreibt die Ausgabe nach `Dist/Css/`. Sie erleichtert das Bearbeiten von Styles, ersetzt jedoch nicht `npm run build`, das auch JavaScript, Source Maps und SVG-Dateien erzeugt.

Offizielle Distributionen verwenden signierte Tags und validierte Versionen: GitHub Actions bereitet npm mittels Trusted Publishing (OIDC) vor, überprüft die Indexierung auf Packagist/Composer und stellt GitHub Pages separat bereit. Durch die lokale Vorbereitung oder einen lokalen Build wird kein Paket veröffentlicht.

## Mitwirken

Beiträge und Fehlermeldungen sind willkommen. Ergänzen Sie die zu Ihren Änderungen passenden Tests und die Dokumentation, erhalten Sie die Kompatibilität nativer Komponenten sowie die Lizenzhinweise und eröffnen Sie ein Issue oder einen Pull Request auf GitHub.

[Fehler melden](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Pull Request eröffnen](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## Lizenzen

- Der originale EnderStyle-Code steht unter der [MIT-Lizenz](LICENSE).
- Die 556 Flaggen-SVGs (278 Motive, Formate 1×1 und 4×3) stammen aus flag-icons 7.10.0 unter dessen eigener MIT-Lizenz: [Flaggenlizenz](Dist/Images/Flags/LICENSE.flag-icons.txt) · [Herkunft der Flaggen](Dist/Images/Flags/ORIGIN.txt).
- Marken- und Technologieressourcen Dritter unterliegen ihren eigenen Lizenzen und bleiben Eigentum ihrer jeweiligen Inhaber; eine Zugehörigkeit zu diesen wird nicht impliziert: [Markenhinweise](Dist/Images/Brands/NOTICE.txt) · [Hinweise zu flachen Markenmotiven](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans ist optional (standardmäßig werden Systemschriftarten verwendet). Die separate Lizenz erlaubt die Verwendung zur Anzeige von Text auf einer Website oder in einer Anwendung, untersagt aber Änderungen an den Schriftdateien und deren Weiterverbreitung: [Shrine-Sans-Lizenz](Dist/Fonts/ShrineSans/LICENSE.txt).

Autor: ⋞Galactic-Shrine⋟ und seine Community.
