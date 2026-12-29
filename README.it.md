<div align="center">

# EnderStyle

### Il layer front-end del framework **EnderFramework**

HTML, **SCSS** e JavaScript per creare interfacce web moderne, reattive, modulari e manutenibili.

<br>

[![Repository](https://img.shields.io/badge/GitHub-EnderStyle-181717?style=for-the-badge&logo=github)](https://github.com/Galactic-Shrine/EnderStyle)
[![Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/commits)
[![Top Language](https://img.shields.io/github/languages/top/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)
[![Repo Size](https://img.shields.io/github/repo-size/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)

[![SCSS](https://img.shields.io/badge/Style-SCSS-c6538c?style=for-the-badge&logo=sass&logoColor=white)](#-scss-e-compilazione)
[![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](#-tecnologie)
[![Status](https://img.shields.io/badge/Status-In%20sviluppo-6a5acd?style=for-the-badge)](#-stato-del-progetto)

</div>

---

## 🌍 Lingue

- [Français](README.md)
- [English](README.en.md)
- [Español](README.es.md)
- **Italiano** : `README.it.md`
- [日本語](README.ja.md)

---

## 📖 Indice

- [✨ Presentazione](#-presentazione)
- [🎯 Obiettivi](#-obiettivi)
- [🧩 Tecnologie](#-tecnologie)
- [📁 Struttura del progetto](#-struttura-del-progetto)
- [🎨 SCSS e compilazione](#-scss-e-compilazione)
- [⚙️ Workflow](#️-workflow)
- [🚀 Avvio rapido](#-avvio-rapido)
- [🧱 Filosofia](#-filosofia)
- [🗺️ Roadmap](#️-roadmap)
- [🤝 Contributi](#-contributi)
- [👥 Autore](#-autore)
- [📄 Licenza](#-licenza)

---

## ✨ Presentazione

**EnderStyle** è il layer **front-end** di **EnderFramework**.

Il progetto riunisce:

- **HTML** per la struttura;
- **SCSS** per la progettazione, l’organizzazione e la manutenzione degli stili;
- **JavaScript** per il comportamento dinamico lato client.

L’obiettivo è offrire una base front-end chiara, modulare ed evolutiva, adatta alla creazione di interfacce web moderne, reattive e manutenibili.

Gli stili non vengono scritti direttamente in CSS puro. Sono sviluppati in **SCSS** e poi compilati in **CSS** per la distribuzione.

---

## 🎯 Obiettivi

EnderStyle è stato progettato per:

- fornire una base front-end pulita e strutturata;
- centralizzare la configurazione visiva di un progetto;
- migliorare il riutilizzo di stili, helper e componenti;
- semplificare la manutenzione grazie a **SCSS**;
- separare chiaramente le **sorgenti** di sviluppo dai file **distribuiti**;
- fungere da base per i progetti costruiti su **EnderFramework**.

---

## 🧩 Tecnologie

Il progetto si basa principalmente su:

- **HTML5**
- **SCSS**
- **CSS** *(generato da SCSS)*
- **JavaScript**

---

## 📁 Struttura del progetto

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

### Descrizione delle cartelle

#### `.vscode/`
Contiene la configurazione locale dell’ambiente di sviluppo, in particolare la configurazione di compilazione **SCSS** per Visual Studio Code.

#### `Dist/`
Contiene i file destinati alla distribuzione e all’integrazione nei progetti finali.

- `Dist/Css/`: file CSS generati dalle sorgenti SCSS;
- `Dist/Images/`: risorse visive distribuite;
- `Dist/Js/`: file JavaScript distribuibili.

#### `Src/`
Contiene le sorgenti di sviluppo del framework.

- `Src/Scss/Configuration/`: variabili, impostazioni globali e configurazione SCSS;
- `Src/Scss/Mixins/`: mixin SCSS riutilizzabili;
- `Src/Scss/...`: altri moduli, componenti, partial e file sorgente degli stili.

---

## 🎨 SCSS e compilazione

Gli stili del progetto sono sviluppati in **SCSS** per sfruttare una struttura più moderna e potente rispetto al CSS semplice.

### Perché SCSS?

SCSS permette:

- **variabili**
- **mixin**
- migliore separazione dei file
- architettura più pulita
- manutenzione più semplice per progetti medi e grandi

### Compilazione utilizzata in questo progetto

La compilazione viene gestita tramite **Visual Studio Code** con un’estensione di tipo **Live Sass Compiler**.

La configurazione attuale consente:

- compilazione automatica all’avvio;
- generazione di:
  - `.css`
  - `.min.css`
- esportazione dei file compilati da `Src/` a `Dist/Css/`;
- generazione delle **source map**;
- esclusione di cartelle come:
  - `node_modules`
  - `.vscode`
  - `.git`

### Output generati

A partire dai file sorgente SCSS, il progetto produce generalmente:

- una versione standard: `*.css`
- una versione minificata: `*.min.css`

---

## ⚙️ Workflow

Il flusso generale del progetto è:

1. sviluppare gli stili dentro `Src/`;
2. organizzare il codice con configurazione, mixin e moduli SCSS;
3. compilare automaticamente tramite **VS Code**;
4. generare i file CSS in `Dist/Css/`;
5. utilizzare i file distribuiti nei progetti web.

Questa separazione mantiene pulita la base sorgente, ordinata la distribuzione e più semplice l’evoluzione del framework.

---

## 🚀 Avvio rapido

### Requisiti

Per lavorare su questo progetto è consigliato usare:

- **Visual Studio Code**
- un’estensione di compilazione **SCSS / Sass**
- un browser moderno per i test front-end

### Utilizzo consigliato

1. aprire la cartella `EnderStyle` in **Visual Studio Code**;
2. verificare che sia installata un’estensione di tipo **Live Sass Compiler**;
3. modificare i file `.scss` dentro `Src/`;
4. lasciare che l’estensione generi automaticamente i file dentro `Dist/Css/`.

### Configurazione attuale

Il progetto è attualmente configurato per compilare i file SCSS in questo modo:

- formato standard: `expanded`
- formato minificato: `compressed`
- destinazione di output:
  - `/Src` → `/Dist/Css`
- generazione delle mappe: attiva
- compilazione automatica all’avvio: attiva

---

## 🧱 Filosofia

EnderStyle segue un approccio orientato a:

- **modularità**
- **chiarezza**
- **leggibilità**
- **riutilizzabilità**
- **scalabilità**
- **manutenibilità**

L’obiettivo non è semplicemente raccogliere file CSS, ma costruire una base front-end coerente e durevole per i progetti web basati sul framework.

---

## 🗺️ Roadmap

Tra i miglioramenti previsti:

- componenti UI riutilizzabili;
- helper utilitari SCSS;
- sistema di layout / griglia;
- temi e varianti visive;
- convenzioni di struttura più dettagliate;
- documentazione tecnica più completa;
- esempi di integrazione e dimostrazione.

---

## 🤝 Contributi

I contributi della comunità sono benvenuti per migliorare **EnderStyle**.

Le proposte possono includere:

- correzioni;
- miglioramenti strutturali;
- nuovi mixin;
- componenti di interfaccia;
- ottimizzazioni SCSS;
- documentazione.

---

## 👥 Autore

**⋞Galactic-Shrine⋟ e la sua comunità**

---

## 📄 Licenza

La licenza del progetto sarà definita in base alle scelte effettuate per **EnderFramework** e **EnderStyle**.

---

<div align="center">

**EnderStyle** · **EnderFramework** · **⋞Galactic-Shrine⋟**

</div>
