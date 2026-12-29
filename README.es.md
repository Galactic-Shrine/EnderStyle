<div align="center">

# EnderStyle

### La capa front-end del framework **EnderFramework**

HTML, **SCSS** y JavaScript para crear interfaces web modernas, responsivas, modulares y mantenibles.

<br>

[![Repository](https://img.shields.io/badge/GitHub-EnderStyle-181717?style=for-the-badge&logo=github)](https://github.com/Galactic-Shrine/EnderStyle)
[![Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/commits)
[![Top Language](https://img.shields.io/github/languages/top/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)
[![Repo Size](https://img.shields.io/github/repo-size/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)

[![SCSS](https://img.shields.io/badge/Style-SCSS-c6538c?style=for-the-badge&logo=sass&logoColor=white)](#-scss-y-compilación)
[![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](#-tecnologías)
[![Status](https://img.shields.io/badge/Status-En%20desarrollo-6a5acd?style=for-the-badge)](#-estado-del-proyecto)

</div>

---

## 🌍 Idiomas

- [Français](README.md)
- [English](README.en.md)
- **Español** : `README.es.md`
- [Italiano](README.it.md)
- [日本語](README.ja.md)

---

## 📖 Contenido

- [✨ Presentación](#-presentación)
- [🎯 Objetivos](#-objetivos)
- [🧩 Tecnologías](#-tecnologías)
- [📁 Estructura del proyecto](#-estructura-del-proyecto)
- [🎨 SCSS y compilación](#-scss-y-compilación)
- [⚙️ Flujo de trabajo](#️-flujo-de-trabajo)
- [🚀 Inicio rápido](#-inicio-rápido)
- [🧱 Filosofía](#-filosofía)
- [🗺️ Hoja de ruta](#️-hoja-de-ruta)
- [🤝 Contribución](#-contribución)
- [👥 Autor](#-autor)
- [📄 Licencia](#-licencia)

---

## ✨ Presentación

**EnderStyle** es la capa **front-end** de **EnderFramework**.

El proyecto reúne:

- **HTML** para la estructura;
- **SCSS** para el diseño, la organización y el mantenimiento de estilos;
- **JavaScript** para el comportamiento dinámico del lado del cliente.

Su objetivo es ofrecer una base front-end clara, modular y escalable para facilitar la creación de interfaces web modernas, responsivas y mantenibles.

Los estilos no se escriben directamente en CSS puro. Se desarrollan en **SCSS** y luego se compilan a **CSS** para su distribución.

---

## 🎯 Objetivos

EnderStyle fue diseñado para:

- ofrecer una base front-end limpia y estructurada;
- centralizar la configuración visual de un proyecto;
- mejorar la reutilización de estilos, helpers y componentes;
- simplificar el mantenimiento gracias a **SCSS**;
- separar claramente las **fuentes** de desarrollo de los archivos **distribuidos**;
- servir como base para proyectos construidos con **EnderFramework**.

---

## 🧩 Tecnologías

El proyecto utiliza principalmente:

- **HTML5**
- **SCSS**
- **CSS** *(generado a partir de SCSS)*
- **JavaScript**

---

## 📁 Estructura del proyecto

```text
EnderStyle/
├── .git/
├── .vscode/
├── Dist/
│   ├── Css/
│   ├── Images/
│   └── Js/
├── Src/
│   ├── Configuration/
│   ├── Mixins/
│   └── ...
```

### Descripción de carpetas

#### `.vscode/`
Contiene la configuración local del entorno de desarrollo, especialmente la configuración de compilación **SCSS** para Visual Studio Code.

#### `Dist/`
Contiene los archivos destinados a la distribución y a la integración en proyectos finales.

- `Dist/Css/`: archivos CSS generados desde las fuentes SCSS;
- `Dist/Images/`: recursos visuales distribuidos;
- `Dist/Js/`: archivos JavaScript distribuibles.

#### `Src/`
Contiene las fuentes de desarrollo del framework.

- `Src/Scss/Configuration/`: variables, ajustes globales y configuración SCSS;
- `Src/Scss/Mixins/`: mixins SCSS reutilizables;
- `Src/Scss/...`: otros módulos, componentes, parciales y archivos fuente de estilo.

---

## 🎨 SCSS y compilación

Los estilos del proyecto se desarrollan en **SCSS** para aprovechar una estructura más moderna y potente que el CSS simple.

### ¿Por qué SCSS?

SCSS permite:

- **variables**
- **mixins**
- mejor separación de archivos
- arquitectura más limpia
- mantenimiento más sencillo en proyectos medianos y grandes

### Compilación utilizada en este proyecto

La compilación se realiza mediante **Visual Studio Code** con una extensión de tipo **Live Sass Compiler**.

La configuración actual permite:

- compilación automática al iniciar;
- generación de:
  - `.css`
  - `.min.css`
- exportación de archivos compilados desde `Src/` hacia `Dist/Css/`;
- generación de **source maps**;
- exclusión de carpetas como:
  - `node_modules`
  - `.vscode`
  - `.git`

### Salidas generadas

A partir de los archivos fuente SCSS, el proyecto suele producir:

- una versión estándar: `*.css`
- una versión minificada: `*.min.css`

---

## ⚙️ Flujo de trabajo

El flujo general del proyecto es:

1. desarrollar estilos dentro de `Src/`;
2. organizar el código con configuración, mixins y módulos SCSS;
3. compilar automáticamente con **VS Code**;
4. generar archivos CSS en `Dist/Css/`;
5. usar los archivos distribuidos en proyectos web.

Esta separación mantiene limpia la base fuente, ordenada la distribución y facilita la evolución del framework.

---

## 🚀 Inicio rápido

### Requisitos

Para trabajar en este proyecto, se recomienda utilizar:

- **Visual Studio Code**
- una extensión de compilación **SCSS / Sass**
- un navegador moderno para pruebas front-end

### Uso recomendado

1. abrir la carpeta `EnderStyle` en **Visual Studio Code**;
2. verificar que haya una extensión de tipo **Live Sass Compiler** instalada;
3. modificar los archivos `.scss` dentro de `Src/`;
4. dejar que la extensión genere automáticamente los archivos dentro de `Dist/Css/`.

### Configuración actual

El proyecto está configurado actualmente para compilar los archivos SCSS de esta manera:

- formato estándar: `expanded`
- formato minificado: `compressed`
- destino de salida:
  - `/Src` → `/Dist/Css`
- generación de maps: activada
- compilación automática al iniciar: activada

---

## 🧱 Filosofía

EnderStyle sigue un enfoque orientado a:

- **modularidad**
- **claridad**
- **legibilidad**
- **reutilización**
- **escalabilidad**
- **mantenibilidad**

El objetivo no es solo reunir archivos CSS, sino construir una base front-end coherente y duradera para proyectos web basados en el framework.

---

## 🗺️ Hoja de ruta

Entre las mejoras previstas se incluyen:

- componentes UI reutilizables;
- helpers utilitarios SCSS;
- sistema de layout / rejilla;
- temas y variantes visuales;
- convenciones de estructura más detalladas;
- documentación técnica más completa;
- ejemplos de integración y demostración.

---

## 🤝 Contribución

Las contribuciones de la comunidad son bienvenidas para mejorar **EnderStyle**.

Las propuestas pueden incluir:

- correcciones;
- mejoras estructurales;
- nuevos mixins;
- componentes de interfaz;
- optimizaciones SCSS;
- documentación.

---

## 👥 Autor

**⋞Galactic-Shrine⋟ y su comunidad**

---

## 📄 Licencia

La licencia del proyecto se definirá según las decisiones tomadas para **EnderFramework** y **EnderStyle**.

---

<div align="center">

**EnderStyle** · **EnderFramework** · **⋞Galactic-Shrine⋟**

</div>
