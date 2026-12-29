<div align="center">

# EnderStyle

### La couche front-end du framework **EnderFramework**

HTML, **SCSS** et JavaScript pour construire des interfaces web modernes, réactives, modulaires et maintenables.

<br>

[![Repository](https://img.shields.io/badge/GitHub-EnderStyle-181717?style=for-the-badge&logo=github)](https://github.com/Galactic-Shrine/EnderStyle)
[![Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/commits)
[![Top Language](https://img.shields.io/github/languages/top/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)
[![Repo Size](https://img.shields.io/github/repo-size/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)

[![SCSS](https://img.shields.io/badge/Style-SCSS-c6538c?style=for-the-badge&logo=sass&logoColor=white)](#-scss--compilation)
[![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](#-technologies)
[![Status](https://img.shields.io/badge/Status-En%20développement-6a5acd?style=for-the-badge)](#-état-du-projet)

</div>

---

## 🌍 Langues

- **Français** : `README.md`
- [English](README.en.md)
- [Español](README.es.md)
- [Italiano](README.it.md)
- [日本語](README.ja.md)

---

## 📖 Sommaire

- [✨ Présentation](#-présentation)
- [🎯 Objectifs](#-objectifs)
- [🧩 Technologies](#-technologies)
- [📁 Architecture du projet](#-architecture-du-projet)
- [🎨 SCSS & compilation](#-scss--compilation)
- [⚙️ Workflow](#️-workflow)
- [🚀 Démarrage rapide](#-démarrage-rapide)
- [🧱 Philosophie](#-philosophie)
- [🗺️ Roadmap](#️-roadmap)
- [🤝 Contribution](#-contribution)
- [👥 Auteur](#-auteur)
- [📄 Licence](#-licence)

---

## ✨ Présentation

**EnderStyle** est la couche **front-end** du framework **EnderFramework**.

Le projet réunit :

- **HTML** pour la structure ;
- **SCSS** pour la conception, l’organisation et la maintenance des styles ;
- **JavaScript** pour les comportements dynamiques côté client.

Son objectif est de proposer une base front-end claire, modulaire et évolutive, adaptée au développement d’interfaces web modernes, réactives et maintenables.

Le style n’est pas développé directement en CSS brut : il est écrit en **SCSS**, puis compilé en **CSS** pour la distribution.

---

## 🎯 Objectifs

EnderStyle a été conçu pour :

- fournir une base front-end propre et structurée ;
- centraliser la configuration visuelle d’un projet ;
- améliorer la réutilisation des styles, helpers et composants ;
- simplifier la maintenance grâce à **SCSS** ;
- séparer clairement les **sources** de développement et les fichiers **distribués** ;
- servir de fondation aux projets reposant sur **EnderFramework**.

---

## 🧩 Technologies

Le projet s’appuie principalement sur :

- **HTML5**
- **SCSS**
- **CSS** *(généré à partir du SCSS)*
- **JavaScript**

---

## 📁 Architecture du projet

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

### Description des dossiers

#### `.vscode/`
Contient la configuration locale de l’environnement de développement, notamment la configuration de compilation **SCSS** via Visual Studio Code.

#### `Dist/`
Contient les fichiers destinés à la distribution et à l’intégration dans les projets finaux.

- `Dist/Css/` : fichiers CSS générés depuis les sources SCSS ;
- `Dist/Images/` : ressources visuelles distribuées ;
- `Dist/Js/` : scripts JavaScript distribuables.

#### `Src/`
Contient les sources de développement du framework.

- `Src/Scss/Configuration/` : variables, paramètres globaux et configuration SCSS ;
- `Src/Scss/Mixins/` : mixins SCSS réutilisables ;
- `Src/Scss/...` : autres modules, composants, partiels et fichiers source du style.

---

## 🎨 SCSS & compilation

Le style du projet est développé en **SCSS** afin de bénéficier d’une structure plus moderne et plus puissante que du CSS simple.

### Pourquoi SCSS ?

Le SCSS permet notamment :

- l’utilisation de **variables** ;
- la création de **mixins** ;
- une meilleure séparation des fichiers ;
- une architecture plus propre ;
- une maintenance plus simple sur des projets de moyenne et grande taille.

### Compilation utilisée dans ce projet

La compilation est réalisée via **Visual Studio Code** avec une extension de type **Live Sass Compiler**.

La configuration actuelle permet notamment :

- la compilation automatique au lancement ;
- la génération de fichiers :
  - `.css`
  - `.min.css`
- l’export des fichiers compilés de `Src/` vers `Dist/Css/` ;
- la génération des **source maps** ;
- l’exclusion de certains dossiers comme :
  - `node_modules`
  - `.vscode`
  - `.git`

### Sorties générées

À partir des fichiers SCSS sources, le projet produit généralement :

- une version standard : `*.css`
- une version minifiée : `*.min.css`

---

## ⚙️ Workflow

Le fonctionnement général du projet suit cette logique :

1. développement des styles dans `Src/` ;
2. organisation du code avec configuration, mixins et modules SCSS ;
3. compilation automatique via **VS Code** ;
4. génération des fichiers CSS dans `Dist/Css/` ;
5. intégration des fichiers distribués dans les projets web.

Cette séparation permet de conserver une base source claire, une distribution propre et une meilleure évolutivité du framework.

---

## 🚀 Démarrage rapide

### Prérequis

Pour travailler sur le projet, il est recommandé d’utiliser :

- **Visual Studio Code**
- une extension de compilation **SCSS / Sass**
- un navigateur moderne pour les tests front-end

### Utilisation recommandée

1. ouvrir le dossier `EnderStyle` dans **Visual Studio Code** ;
2. vérifier qu’une extension de type **Live Sass Compiler** est installée ;
3. modifier les fichiers `.scss` dans `Src/` ;
4. laisser la compilation générer automatiquement les fichiers dans `Dist/Css/`.

### Configuration actuelle

Le projet est configuré pour compiler les fichiers SCSS de cette manière :

- format standard : `expanded`
- format minifié : `compressed`
- destination de sortie :
  - `/Src` → `/Dist/Css`
- génération des maps : activée
- compilation automatique au lancement : activée

---

## 🧱 Philosophie

EnderStyle suit une approche orientée :

- **modularité**
- **clarté**
- **lisibilité**
- **réutilisabilité**
- **évolutivité**
- **maintenabilité**

L’objectif n’est pas simplement d’accumuler des fichiers CSS, mais de construire une base front-end cohérente et durable pour les projets web du framework.

---

## 🗺️ Roadmap

Parmi les évolutions envisagées :

- composants UI réutilisables ;
- helpers utilitaires SCSS ;
- système de layout / grille ;
- thèmes et variantes visuelles ;
- conventions de structure plus détaillées ;
- documentation technique plus complète ;
- exemples d’intégration et de démonstration.

---

## 🤝 Contribution

Les contributions de la communauté sont les bienvenues pour faire évoluer **EnderStyle**.

Les propositions peuvent concerner :

- des corrections ;
- des améliorations de structure ;
- de nouveaux mixins ;
- des composants d’interface ;
- des optimisations SCSS ;
- de la documentation.

---

## 👥 Auteur

**⋞Galactic-Shrine⋟ et sa communauté**

---

## 📄 Licence

La licence du projet sera à préciser selon les choix retenus pour **EnderFramework** et **EnderStyle**.

---

<div align="center">

**EnderStyle** · **EnderFramework** · **⋞Galactic-Shrine⋟**

</div>
