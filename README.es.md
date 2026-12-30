<div align="center">

# EnderStyle

El framework front-end de HTML5, SCSS y JavaScript nativo de ⋞Galactic-Shrine⋟.

[![License: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm alpha](https://img.shields.io/npm/v/@galactic-shrine/ender-style/alpha)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[Sitio oficial](https://enderstyle.galactic-shrine.com/) · [Repositorio GitHub](https://github.com/Galactic-Shrine/EnderStyle) · [Paquete npm](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0-alpha.3) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [Versión alpha.3](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

</div>

---

## Idiomas del README

[Français](README.md) · [English](README.en.md) · **Español** · [Português](README.pt.md) · [Italiano](README.it.md) · [日本語](README.ja.md)

EnderStyle complementa Ender Framework sin depender del motor de renderizado: también funciona con páginas estáticas, aplicaciones PHP, Odyssey y otros motores de plantillas. Su diseño prioriza HTML semántico, mejora progresiva y módulos autónomos, sin depender de jQuery.

**Versión documentada:** 1.0.0-alpha.3 (versión preliminar). Antes de instalarla, compruebe su disponibilidad en el canal elegido; la versión preliminar anterior publicada 1.0.0-alpha.2 sigue disponible. Las API pueden cambiar antes de la versión estable.

## Índice

- [Funcionalidades](#funcionalidades)
- [Instalación](#instalación)
- [Uso](#uso)
- [Personalización Sass](#personalización-sass)
- [Documentación e historial](#documentación-e-historial)
- [Desarrollo](#desarrollo)
- [Contribución](#contribución)
- [Licencias](#licencias)

## Funcionalidades

Funcionalidades de esta versión preliminar alpha.3:

- **Diseño y temas:** cuadrícula CSS Grid adaptable de 12 columnas por defecto, seis niveles adaptables, cuadrículas anidadas, utilidades, diseños de aplicaciones y paneles redimensionables; temas claro, oscuro, sistema y Ender.
- **Navegación:** 25 variantes de barra de navegación, menús desplegables, barra lateral, paneles deslizantes, migas de pan, paginación, pestañas, ScrollSpy, navegación por anclas y menús contextuales.
- **Formularios:** controles HTML nativos, acordeones, asistentes por pasos, autocompletado, selección múltiple filtrable, arrastre y selección de archivos, fechas, duraciones, cantidades, contraseñas, códigos temporales, validación y campos repetibles o condicionales.
- **Componentes e interacciones:** botones, tarjetas, listas, avatares, tablas ordenables y con partes fijas, alertas, toasts, diálogos, información emergente, progreso, medidores, esqueleto de carga, cronologías, valoraciones, paletas de comandos, edición en línea y copia.
- **Multimedia:** relaciones de aspecto, galerías, comparación de imágenes, ampliación nativa y nueve carruseles (ocho ejemplos fijos y un configurador).
- **Personalización y recursos:** 44 módulos JavaScript independientes más una entrada agregada, 611 opciones públicas de Sass, 1.050 pictogramas originales con variantes de contorno y relleno (2.100 archivos SVG, sin contar el sprite, las banderas ni las marcas).

## Instalación

### npm

Cuando esta versión esté disponible en npm, instálela en su proyecto:

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0-alpha.3
```

### Composer

Cuando esta versión esté indexada en Packagist, instale la distribución en su proyecto Composer:

```sh
composer require galactic-shrine/ender-style:1.0.0-alpha.3 --prefer-dist
```

### GitHub ZIP

Cuando la versión de GitHub esté disponible, descargue el archivo de distribución y su suma SHA-256. El paquete de usuario no incluye las fuentes del sitio ni las herramientas de desarrollo.

[Archivo de distribución y suma](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

Después de instalar mediante npm o Composer, publique únicamente el directorio `Dist/` necesario para los recursos web, manteniendo sus rutas relativas. Adapte el destino a su aplicación, por ejemplo:

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

No exponga nunca `node_modules/` ni `vendor/` en la raíz pública. Conserve los avisos de licencia y respete las condiciones de cada recurso.

## Uso

Para empezar sin herramientas de compilación, cargue el CSS y el bundle JavaScript desde jsDelivr una vez que los archivos estén disponibles, fijando la versión:

```html
<!doctype html>
<html lang="es" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ejemplo de EnderStyle</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>Menú de ejemplo</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">Opción</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

Con una copia local de `Dist/`, sustituya ambas URL del CDN por las rutas a `Dist/Css/EnderStyle.min.css` y `Dist/Js/EnderStyle.min.js` de su directorio público.

También puede cargar solo los módulos ES necesarios, sin el bundle clásico. Por ejemplo, con un mapa de importación nativo (sirva la página mediante HTTP o HTTPS):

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

## Personalización Sass

Las opciones públicas utilizan los prefijos `config-` y `grid-`. Cree un archivo `theme.scss` en su proyecto:

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

Instale Sass si es necesario y compile utilizando la ruta a las fuentes del paquete npm. Este ejemplo supone que `Dist/` ya se ha copiado en `public/assets/enderstyle/Dist/`; la salida queda en su directorio `Css/` para conservar las URL relativas de recursos.

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

Las variables CSS también permiten cambiar colores y temas sin recompilar. Para Webpack, las opciones Sass y los mapas de importación, consulte las guías de la versión que utilice.

## Documentación e historial

La documentación del sitio está versionada en cuatro idiomas: francés, inglés, español y portugués. Esta versión preliminar cuenta con 94 páginas por idioma, incluidas la documentación de componentes, las galerías y los ejemplos con código copiable. Las versiones anteriores conservan su propio contenido.

Documentación versionada de alpha.3 (los enlaces estarán disponibles una vez desplegada esta versión):

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/)

[Instalación](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/installation.html) · [Módulos JavaScript](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/javascript.html) · [Guía Sass](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/webpack.html) · [Migración](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/migration.html)

Historial de cambios por idioma:

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md)

## Desarrollo

Para trabajar con las fuentes, utilice Git, Node.js 24, npm y Python 3.13 (para el generador y las pruebas Python, igual que en CI).

```text
EnderStyle/
├── Dist/              # Archivos distribuidos: CSS, JavaScript, imágenes, fuentes
├── Src/
│   ├── Scss/          # Fuentes SCSS modulares
│   ├── Js/            # Fuentes JavaScript
│   └── Icons/         # Catálogo de iconos y avisos
├── Demo/              # Pruebas manuales y demostraciones
├── Site/              # Generador y traducciones del sitio
├── Scripts/          # Herramientas de compilación y distribución
├── Tests/            # Pruebas unitarias, del navegador y del sitio
└── .github/workflows/ # Flujos de trabajo de GitHub Actions
```

Compilación reproducible y pruebas Node:

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

Genere y verifique la documentación, y opcionalmente inicie su servidor local:

```sh
npm run site:build
npm run site:check
npm run site:serve
```

Para las pruebas del navegador, instale los navegadores Playwright necesarios para su entorno (Chromium, o Edge en Windows según la configuración de las pruebas), y ejecute:

```sh
npx playwright install chromium
npm run test:browser
```

La extensión opcional Live Sass Compile (`glenn2223.live-sass`) de VS Code está configurada para los tres puntos de entrada SCSS `EnderStyle.scss`, `EnderStyle-Construction.scss` y `EnderStyle-ShrineSans.scss`, con salida en `Dist/Css/`. Facilita la edición de estilos, pero no sustituye a `npm run build`, que también genera JavaScript, mapas de código fuente y SVG.

Las distribuciones oficiales utilizan etiquetas firmadas y versiones validadas: GitHub Actions prepara npm mediante Trusted Publishing (OIDC), verifica la indexación de Packagist/Composer y despliega GitHub Pages por separado. La preparación o compilación local no publica ningún paquete.

## Contribución

Las contribuciones y los informes de problemas son bienvenidos. Añada las pruebas y la documentación correspondientes a sus cambios, conserve la compatibilidad de los componentes nativos y los avisos de licencia, y abra una incidencia o una pull request en GitHub.

[Notificar un problema](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Abrir una pull request](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## Licencias

- El código original de EnderStyle se distribuye bajo la [licencia MIT](LICENSE).
- Los 556 SVG de banderas (278 diseños, formatos 1×1 y 4×3) proceden de flag-icons 7.10.0 bajo su propia licencia MIT: [Licencia de banderas](Dist/Images/Flags/LICENSE.flag-icons.txt) · [Procedencia de banderas](Dist/Images/Flags/ORIGIN.txt).
- Los recursos de marcas y tecnologías de terceros se rigen por sus propias licencias y pertenecen a sus titulares; no se implica ninguna afiliación: [Avisos de marcas](Dist/Images/Brands/NOTICE.txt) · [Avisos de marcas Flat](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans es opcional (por defecto se utilizan las fuentes del sistema). Su licencia independiente permite utilizarla para mostrar texto en un sitio o aplicación, pero prohíbe modificar y redistribuir los archivos de fuente: [Licencia Shrine Sans](Dist/Fonts/ShrineSans/LICENSE.txt).

Autor: ⋞Galactic-Shrine⋟ y su comunidad.
