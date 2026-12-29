<div align="center">

# EnderStyle

### The front-end layer of the **EnderFramework**

HTML, **SCSS**, and JavaScript to build modern, responsive, modular, and maintainable web interfaces.

<br>

[![Repository](https://img.shields.io/badge/GitHub-EnderStyle-181717?style=for-the-badge&logo=github)](https://github.com/Galactic-Shrine/EnderStyle)
[![Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/commits)
[![Top Language](https://img.shields.io/github/languages/top/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)
[![Repo Size](https://img.shields.io/github/repo-size/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)

[![SCSS](https://img.shields.io/badge/Style-SCSS-c6538c?style=for-the-badge&logo=sass&logoColor=white)](#-scss--compilation)
[![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](#-technologies)
[![Status](https://img.shields.io/badge/Status-In%20Development-6a5acd?style=for-the-badge)](#-project-status)

</div>

---

## 🌍 Languages

- [Français](README.md)
- **English** : `README.en.md`
- [Español](README.es.md)
- [Italiano](README.it.md)
- [日本語](README.ja.md)

---

## 📖 Table of Contents

- [✨ Overview](#-overview)
- [🎯 Goals](#-goals)
- [🧩 Technologies](#-technologies)
- [📁 Project Structure](#-project-structure)
- [🎨 SCSS & Compilation](#-scss--compilation)
- [⚙️ Workflow](#️-workflow)
- [🚀 Quick Start](#-quick-start)
- [🧱 Philosophy](#-philosophy)
- [🗺️ Roadmap](#️-roadmap)
- [🤝 Contribution](#-contribution)
- [👥 Author](#-author)
- [📄 License](#-license)

---

## ✨ Overview

**EnderStyle** is the **front-end** layer of **EnderFramework**.

The project brings together:

- **HTML** for structure;
- **SCSS** for style design, organization, and maintenance;
- **JavaScript** for client-side dynamic behavior.

Its goal is to provide a clean, modular, and scalable front-end foundation for building modern, responsive, and maintainable web interfaces.

Styles are not written directly in raw CSS. They are developed in **SCSS** and then compiled into **CSS** for distribution.

---

## 🎯 Goals

EnderStyle was designed to:

- provide a clean and structured front-end base;
- centralize a project's visual configuration;
- improve the reusability of styles, helpers, and components;
- simplify maintenance through **SCSS**;
- clearly separate development **sources** from distributed **assets**;
- serve as a foundation for projects built on **EnderFramework**.

---

## 🧩 Technologies

This project mainly relies on:

- **HTML5**
- **SCSS**
- **CSS** *(generated from SCSS)*
- **JavaScript**

---

## 📁 Project Structure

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

### Folder description

#### `.vscode/`
Contains the local development environment configuration, especially the **SCSS** compilation setup for Visual Studio Code.

#### `Dist/`
Contains files intended for distribution and integration into final projects.

- `Dist/Css/`: CSS files generated from SCSS sources;
- `Dist/Images/`: distributed visual resources;
- `Dist/Js/`: distributable JavaScript files.

#### `Src/`
Contains the framework development sources.

- `Src/Scss/Configuration/`: variables, global settings, and SCSS configuration;
- `Src/Scss/Mixins/`: reusable SCSS mixins;
- `Src/Scss/...`: other modules, components, partials, and style source files.

---

## 🎨 SCSS & Compilation

The project's styles are developed in **SCSS** in order to benefit from a more modern and powerful structure than plain CSS.

### Why SCSS?

SCSS provides:

- **variables**
- **mixins**
- better file separation
- cleaner architecture
- easier maintenance for medium and large projects

### Compilation used in this project

Compilation is handled through **Visual Studio Code** using a **Live Sass Compiler**-style extension.

The current configuration allows:

- automatic compilation on launch;
- generation of:
  - `.css`
  - `.min.css`
- exporting compiled files from `Src/` to `Dist/Css/`;
- generation of **source maps**;
- exclusion of folders such as:
  - `node_modules`
  - `.vscode`
  - `.git`

### Generated outputs

From SCSS source files, the project usually produces:

- a standard version: `*.css`
- a minified version: `*.min.css`

---

## ⚙️ Workflow

The general workflow is:

1. develop styles inside `Src/`;
2. organize code with configuration, mixins, and SCSS modules;
3. compile automatically through **VS Code**;
4. generate CSS files in `Dist/Css/`;
5. use the distributed files in web projects.

This separation keeps the source base clean, the distribution organized, and the framework easier to evolve.

---

## 🚀 Quick Start

### Requirements

To work on this project, it is recommended to use:

- **Visual Studio Code**
- an **SCSS / Sass** compilation extension
- a modern browser for front-end testing

### Recommended usage

1. open the `EnderStyle` folder in **Visual Studio Code**;
2. make sure a **Live Sass Compiler**-style extension is installed;
3. edit `.scss` files inside `Src/`;
4. let the extension generate files automatically inside `Dist/Css/`.

### Current configuration

The project is currently set up to compile SCSS files in this way:

- standard format: `expanded`
- minified format: `compressed`
- output destination:
  - `/Src` → `/Dist/Css`
- source maps: enabled
- automatic compilation on launch: enabled

---

## 🧱 Philosophy

EnderStyle follows an approach focused on:

- **modularity**
- **clarity**
- **readability**
- **reusability**
- **scalability**
- **maintainability**

The goal is not simply to gather CSS files, but to build a coherent and durable front-end foundation for framework-based web projects.

---

## 🗺️ Roadmap

Planned improvements may include:

- reusable UI components;
- SCSS utility helpers;
- layout / grid system;
- themes and visual variants;
- more detailed structure conventions;
- stronger technical documentation;
- integration and demonstration examples.

---

## 🤝 Contribution

Community contributions are welcome to improve **EnderStyle**.

Contributions may include:

- fixes;
- structure improvements;
- new mixins;
- interface components;
- SCSS optimizations;
- documentation.

---

## 👥 Author

**⋞Galactic-Shrine⋟ and its community**

---

## 📄 License

The project license will be defined according to the choices made for **EnderFramework** and **EnderStyle**.

---

<div align="center">

**EnderStyle** · **EnderFramework** · **⋞Galactic-Shrine⋟**

</div>
