<div align="center">

# EnderStyle

Il framework front-end di HTML5, SCSS e JavaScript nativo di ⋞Galactic-Shrine⋟.

[![License: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm alpha](https://img.shields.io/npm/v/@galactic-shrine/ender-style/alpha)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[Sito ufficiale](https://enderstyle.galactic-shrine.com/) · [Repository GitHub](https://github.com/Galactic-Shrine/EnderStyle) · [Pacchetto npm](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0-alpha.3) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [Release alpha.3](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

</div>

---

## Lingue del README

[Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Português](README.pt.md) · **Italiano** · [日本語](README.ja.md)

EnderStyle affianca Ender Framework pur rimanendo indipendente dal motore di rendering: funziona anche con pagine statiche, applicazioni PHP, Odyssey e altri motori di template. La progettazione privilegia HTML semantico, miglioramento progressivo e moduli autonomi, senza dipendenze da jQuery.

**Versione documentata:** 1.0.0-alpha.3 (anteprima). Prima dell’installazione, verifica che questa versione sia disponibile sul canale scelto; la precedente anteprima pubblicata 1.0.0-alpha.2 rimane disponibile. Le API possono cambiare prima della versione stabile.

## Indice

- [Funzionalità](#funzionalità)
- [Installazione](#installazione)
- [Utilizzo](#utilizzo)
- [Personalizzazione Sass](#personalizzazione-sass)
- [Documentazione e cronologia](#documentazione-e-cronologia)
- [Sviluppo](#sviluppo)
- [Contributi](#contributi)
- [Licenze](#licenze)

## Funzionalità

Funzionalità di questa anteprima alpha.3:

- **Layout e temi:** griglia CSS Grid responsiva con 12 colonne predefinite, sei livelli responsivi, griglie annidate, utilità, layout applicativi e pannelli ridimensionabili; temi chiaro, scuro, sistema ed Ender.
- **Navigazione:** 25 varianti della navbar, menu a discesa, barra laterale, pannelli scorrevoli, breadcrumb, paginazione, schede, ScrollSpy, navigazione tramite ancore e menu contestuali.
- **Moduli:** controlli HTML nativi, fisarmoniche, procedure a più passaggi, completamento automatico, selezione multipla filtrabile, trascinamento e selezione di file, date, durate, quantità, password, codici temporanei, validazione, campi ripetibili e condizionali.
- **Componenti e interazioni:** pulsanti, schede, elenchi, avatar, tabelle ordinabili e con parti fisse, avvisi, toast, finestre di dialogo, tooltip, avanzamento, misuratori, skeleton loader, cronologie, valutazioni, tavolozze dei comandi, modifica in linea e copia.
- **Contenuti multimediali:** rapporti di aspetto, gallerie, confronto delle immagini, ingrandimento nativo e nove caroselli (otto esempi fissi e un configuratore).
- **Personalizzazione e risorse:** 44 moduli JavaScript autonomi più un punto d’ingresso aggregato, 611 opzioni Sass pubbliche, 1.050 pittogrammi originali in varianti a contorno e piene (2.100 file SVG, esclusi sprite, bandiere e marchi).

## Installazione

### npm

Quando questa versione è disponibile su npm, installala nel tuo progetto:

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0-alpha.3
```

### Composer

Quando questa versione è indicizzata su Packagist, installa la distribuzione nel tuo progetto Composer:

```sh
composer require galactic-shrine/ender-style:1.0.0-alpha.3 --prefer-dist
```

### GitHub ZIP

Quando la release di GitHub è disponibile, scarica l’archivio di distribuzione e la relativa somma SHA-256. Le sorgenti del sito e gli strumenti di sviluppo non sono inclusi nel pacchetto utente.

[Archivio di distribuzione e somma](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

Dopo l’installazione con npm o Composer, pubblica solo la directory `Dist/` necessaria per le risorse web, mantenendone i percorsi relativi. Adatta la destinazione alla tua applicazione, ad esempio:

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

Non esporre mai `node_modules/` o `vendor/` nella radice pubblica. Conserva gli avvisi di licenza e rispetta le condizioni delle singole risorse.

## Utilizzo

Per iniziare senza strumenti di compilazione, carica CSS e il bundle JavaScript da jsDelivr quando i file sono disponibili, specificando una versione:

```html
<!doctype html>
<html lang="it" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Esempio EnderStyle</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>Menu di esempio</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">Opzione</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

Con una copia locale di `Dist/`, sostituisci i due URL del CDN con i percorsi di `Dist/Css/EnderStyle.min.css` e `Dist/Js/EnderStyle.min.js` nella tua directory pubblica.

Puoi anche caricare soltanto i moduli ES necessari, senza il bundle classico. Ad esempio, con una import map nativa (servi la pagina tramite HTTP o HTTPS):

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

## Personalizzazione Sass

Le opzioni pubbliche utilizzano i prefissi `config-` e `grid-`. Crea un file `theme.scss` nel tuo progetto:

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

Installa Sass, se necessario, e compila usando il percorso delle sorgenti del pacchetto npm. Questo esempio presuppone che `Dist/` sia già stata copiata in `public/assets/enderstyle/Dist/`; il file generato rimane nella directory `Css/` per preservare gli URL relativi delle risorse.

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

Le variabili CSS consentono inoltre di modificare colori e temi senza ricompilare. Per l’integrazione con Webpack, le opzioni Sass e le import map, consulta le guide della versione utilizzata.

## Documentazione e cronologia

La documentazione del sito è versionata in quattro lingue: francese, inglese, spagnolo e portoghese. Questa anteprima conta 94 pagine per lingua, inclusi documentazione dei componenti, gallerie ed esempi con codice copiabile. Le versioni precedenti conservano i propri contenuti.

Documentazione versionata per alpha.3 (questi link diventano disponibili dopo la distribuzione di questa versione):

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/)

[Installation](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/installation.html) · [JavaScript modules](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/javascript.html) · [Sass guide](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/webpack.html) · [Migration](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/migration.html)

Cronologia delle modifiche per lingua:

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md)

## Sviluppo

Per lavorare sulle sorgenti, utilizza Git, Node.js 24, npm e Python 3.13 (per il generatore e i test Python, come nella CI).

```text
EnderStyle/
├── Dist/              # File distribuiti: CSS, JavaScript, immagini, font
├── Src/
│   ├── Scss/          # Sorgenti SCSS modulari
│   ├── Js/            # Sorgenti JavaScript
│   └── Icons/         # Catalogo delle icone e avvisi
├── Demo/              # Prove manuali e dimostrazioni
├── Site/              # Generatore e traduzioni del sito
├── Scripts/          # Strumenti di compilazione e distribuzione
├── Tests/            # Test unitari, browser e sito
└── .github/workflows/ # Workflow GitHub Actions
```

Compilazione riproducibile e test Node:

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

Genera e verifica la documentazione, quindi avvia facoltativamente il server locale:

```sh
npm run site:build
npm run site:check
npm run site:serve
```

Per i test browser, installa i browser Playwright necessari nel tuo ambiente (Chromium, o Edge su Windows secondo la configurazione dei test), quindi esegui:

```sh
npx playwright install chromium
npm run test:browser
```

L’estensione facoltativa Live Sass Compile (`glenn2223.live-sass`) di VS Code è configurata per i tre punti d’ingresso SCSS `EnderStyle.scss`, `EnderStyle-Construction.scss` e `EnderStyle-ShrineSans.scss`, con output in `Dist/Css/`. Facilita l’editing degli stili ma non sostituisce `npm run build`, che genera anche JavaScript, source map e SVG.

Le distribuzioni ufficiali usano tag firmati e versioni validate: GitHub Actions prepara npm tramite Trusted Publishing (OIDC), verifica l’indicizzazione di Packagist/Composer e distribuisce GitHub Pages separatamente. La preparazione o compilazione locale non pubblica alcun pacchetto.

## Contributi

I contributi e le segnalazioni sono benvenuti. Aggiungi i test e la documentazione corrispondenti alle modifiche, preserva la compatibilità dei componenti nativi e gli avvisi di licenza, e apri una issue o una pull request su GitHub.

[Segnala un problema](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Apri una pull request](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## Licenze

- Il codice originale di EnderStyle è distribuito con [licenza MIT](LICENSE).
- I 556 SVG delle bandiere (278 motivi, formati 1×1 e 4×3) provengono da flag-icons 7.10.0 con licenza MIT separata: [Licenza bandiere](Dist/Images/Flags/LICENSE.flag-icons.txt) · [Provenienza bandiere](Dist/Images/Flags/ORIGIN.txt).
- Le risorse di marchi e tecnologie di terze parti hanno licenze proprie e restano di proprietà dei rispettivi titolari; non è implicata alcuna affiliazione: [Avvisi marchi](Dist/Images/Brands/NOTICE.txt) · [Avvisi marchi Flat](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans è facoltativo (per impostazione predefinita si usano font di sistema). La licenza distinta ne consente l’uso per visualizzare testo in un sito o un’applicazione, ma vieta la modifica e la ridistribuzione dei file dei font: [Licenza Shrine Sans](Dist/Fonts/ShrineSans/LICENSE.txt).

Autore: ⋞Galactic-Shrine⋟ e la sua comunità.
