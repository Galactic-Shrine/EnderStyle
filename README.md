<div align="center">

# EnderStyle

Le framework front-end HTML5, SCSS et JavaScript natif de ⋞Galactic-Shrine⋟.

[![License: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm alpha](https://img.shields.io/npm/v/@galactic-shrine/ender-style/alpha)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[Site officiel](https://enderstyle.galactic-shrine.com/) · [Dépôt GitHub](https://github.com/Galactic-Shrine/EnderStyle) · [Paquet npm](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0-alpha.3) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [Release alpha.3](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

</div>

---

## Langues du README

**Français** · [English](README.en.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [日本語](README.ja.md)

EnderStyle accompagne Ender Framework tout en restant indépendant du moteur de rendu : il fonctionne également avec des pages statiques, des applications PHP, Odyssey ou d’autres moteurs de templates. Le framework privilégie le HTML sémantique, l’amélioration progressive et des modules autonomes, sans jQuery.

**Version documentée :** 1.0.0-alpha.3 (préversion). Avant toute installation, vérifiez que cette version est disponible sur le canal choisi ; la préversion antérieure publiée 1.0.0-alpha.2 reste disponible. Les API peuvent évoluer avant la version stable.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Installation](#installation)
- [Utilisation](#utilisation)
- [Personnalisation Sass](#personnalisation-sass)
- [Documentation et historique](#documentation-et-historique)
- [Développement](#développement)
- [Contribution](#contribution)
- [Licences](#licences)

## Fonctionnalités

Fonctions de cette préversion alpha.3 :

- **Mise en page et thèmes :** grille CSS Grid responsive à 12 colonnes par défaut, six niveaux responsives, grilles imbriquées, utilitaires, dispositions applicatives et panneaux redimensionnables ; thèmes clair, sombre, système et Ender.
- **Navigation :** 25 variantes de navbar, menus déroulants, barre latérale, panneaux coulissants, fil d’Ariane, pagination, onglets, ScrollSpy, navigation par ancres et menus contextuels.
- **Formulaires :** contrôles HTML natifs, accordéons, steppers, autocomplétion, sélection multiple filtrable, dépôt et sélection de fichiers, dates, durées, quantités, mots de passe, code temporaire, validation, champs répétables et conditionnels.
- **Composants et interactions :** boutons, cartes, listes, avatars, tableaux triables et épinglés, alertes, toasts, dialogues, infobulles, progression, jauges, squelettes de chargement, chronologies, évaluations, palettes de commandes, édition en ligne et copie.
- **Médias :** ratios, galeries, comparaison d’images, agrandissement natif et neuf carrousels (huit exemples fixes et un configurateur).
- **Personnalisation et ressources :** 44 modules JavaScript autonomes plus une entrée agrégée, 611 options Sass publiques, 1 050 pictogrammes originaux en variantes contour et pleine (2 100 fichiers SVG, hors sprite, drapeaux et marques).

## Installation

### npm

Lorsque cette version est disponible sur npm, installez-la dans votre projet :

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0-alpha.3
```

### Composer

Lorsque l’indexation de cette version est confirmée sur Packagist, installez la distribution dans votre projet Composer :

```sh
composer require galactic-shrine/ender-style:1.0.0-alpha.3 --prefer-dist
```

### GitHub ZIP

Lorsque la release GitHub est disponible, téléchargez l’archive de distribution et son empreinte SHA-256. Les sources du site et les outils de développement ne sont pas inclus dans le paquet utilisateur.

[Archive de distribution et empreinte](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

Après une installation npm ou Composer, publiez uniquement le dossier `Dist/` nécessaire aux ressources web, en conservant ses chemins relatifs. Adaptez la cible à votre application, par exemple :

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

N’exposez jamais `node_modules/` ou `vendor/` dans la racine publique. Préservez les notices de licence et respectez les conditions de chaque ressource.

## Utilisation

Pour un démarrage sans outil de compilation, chargez le CSS et le bundle JavaScript depuis jsDelivr après leur mise à disposition, avec une version épinglée :

```html
<!doctype html>
<html lang="fr" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Exemple EnderStyle</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>Menu de démonstration</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">Option</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

Avec une copie locale de `Dist/`, les deux URL du CDN sont simplement remplacées par les chemins vers `Dist/Css/EnderStyle.min.css` et `Dist/Js/EnderStyle.min.js` dans votre dossier public.

Vous pouvez aussi charger uniquement les modules ES nécessaires, sans bundle classique. Par exemple, avec une import map native (servez la page en HTTP ou HTTPS) :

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

## Personnalisation Sass

Les options publiques utilisent les préfixes `config-` et `grid-`. Créez un fichier `theme.scss` dans votre projet :

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

Installez Sass si nécessaire, puis compilez avec le chemin des sources du paquet npm. Cet exemple suppose que `Dist/` a déjà été copié vers `public/assets/enderstyle/Dist/` ; la sortie reste dans son dossier `Css/` pour préserver les URL relatives de ressources.

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

Les variables CSS permettent aussi de modifier les couleurs et les thèmes sans recompilation. Pour les intégrations avec Webpack, les options Sass et les import maps, consultez les guides de la version utilisée.

## Documentation et historique

La documentation du site est versionnée en quatre langues : français, anglais, espagnol et portugais. Cette préversion comporte 94 pages par langue, incluant la documentation de composants, les galeries et les exemples avec code copiable. Les anciennes versions conservent leurs propres contenus.

Documentation versionnée alpha.3 (ces liens deviennent accessibles après le déploiement de cette version) :

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/)

[Installation](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/installation.html) · [Modules JavaScript](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/javascript.html) · [Guide Sass](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/webpack.html) · [Migration](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/migration.html)

Historique des changements, par langue :

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md)

## Développement

Pour contribuer aux sources, utilisez Git, Node.js 24, npm et Python 3.13 (pour le générateur et les tests Python, comme dans la CI).

```text
EnderStyle/
├── Dist/              # Fichiers distribués : CSS, JavaScript, images, polices
├── Src/
│   ├── Scss/          # Sources SCSS modulaires
│   ├── Js/            # Sources JavaScript
│   └── Icons/         # Catalogue d’icônes et notices
├── Demo/              # Recettes et démonstrations
├── Site/              # Générateur et traductions du site
├── Scripts/          # Outils de compilation et distribution
├── Tests/            # Tests unitaires, navigateurs et site
└── .github/workflows/ # Workflows GitHub Actions
```

Compilation reproductible et tests Node :

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

Construire et vérifier la documentation générée, puis éventuellement démarrer son serveur local :

```sh
npm run site:build
npm run site:check
npm run site:serve
```

Pour les tests navigateur, installez les navigateurs Playwright nécessaires à votre environnement (Chromium, ou Edge sur Windows selon la configuration de la recette), puis exécutez :

```sh
npx playwright install chromium
npm run test:browser
```

L’extension facultative Live Sass Compile (`glenn2223.live-sass`) de VS Code est configurée pour les trois points d’entrée SCSS `EnderStyle.scss`, `EnderStyle-Construction.scss` et `EnderStyle-ShrineSans.scss`, avec sortie dans `Dist/Css/`. Elle facilite l’édition des styles mais ne remplace pas `npm run build`, qui génère également JavaScript, cartes de source et SVG.

Les distributions officielles partent de tags signés et de versions validées : GitHub Actions prépare npm via Trusted Publishing (OIDC), vérifie l’indexation Packagist/Composer et déploie séparément GitHub Pages. La préparation ou une compilation locale ne publie aucun paquet.

## Contribution

Les contributions et signalements sont les bienvenus. Ajoutez les tests et la documentation correspondants aux modifications, conservez la compatibilité des composants natifs et les notices de licence, et ouvrez une issue ou une pull request sur le dépôt GitHub.

[Signaler un problème](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Ouvrir une pull request](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## Licences

- Le code original d’EnderStyle est sous [licence MIT](LICENSE).
- Les 556 SVG de drapeaux (278 motifs, formats 1×1 et 4×3) proviennent de flag-icons 7.10.0, sous licence MIT distincte : [Licence des drapeaux](Dist/Images/Flags/LICENSE.flag-icons.txt) · [Provenance des drapeaux](Dist/Images/Flags/ORIGIN.txt).
- Les marques et technologies tierces suivent leurs propres licences et restent la propriété de leurs titulaires ; aucune affiliation n’est sous-entendue : [Notice des marques](Dist/Images/Brands/NOTICE.txt) · [Notice des marques Flat](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans est facultative (les polices système sont utilisées par défaut). Sa licence distincte autorise l’utilisation pour afficher le texte sur un site ou une application, mais interdit la modification et la redistribution des fichiers de police : [Licence Shrine Sans](Dist/Fonts/ShrineSans/LICENSE.txt).

Auteur : ⋞Galactic-Shrine⋟ et sa communauté.
