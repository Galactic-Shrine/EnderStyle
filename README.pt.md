<div align="center">

# EnderStyle

O framework front-end de HTML5, SCSS e JavaScript nativo da ⋞Galactic-Shrine⋟.

[![License: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm alpha](https://img.shields.io/npm/v/@galactic-shrine/ender-style/alpha)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[Site oficial](https://enderstyle.galactic-shrine.com/) · [Repositório GitHub](https://github.com/Galactic-Shrine/EnderStyle) · [Pacote npm](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0-alpha.3) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [Versão alpha.3](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

</div>

---

## Idiomas do README

[Français](README.md) · [English](README.en.md) · [Español](README.es.md) · **Português** · [Italiano](README.it.md) · [日本語](README.ja.md)

EnderStyle complementa o Ender Framework, mantendo-se independente do motor de renderização: também funciona com páginas estáticas, aplicações PHP, Odyssey e outros motores de templates. A sua conceção privilegia HTML semântico, melhoria progressiva e módulos autónomos, sem dependência de jQuery.

**Versão documentada:** 1.0.0-alpha.3 (pré-versão). Antes de instalar, verifique a disponibilidade desta versão no canal escolhido; a pré-versão anterior publicada 1.0.0-alpha.2 continua disponível. As API podem mudar antes da versão estável.

## Índice

- [Funcionalidades](#funcionalidades)
- [Instalação](#instalação)
- [Utilização](#utilização)
- [Personalização Sass](#personalização-sass)
- [Documentação e histórico](#documentação-e-histórico)
- [Desenvolvimento](#desenvolvimento)
- [Contribuição](#contribuição)
- [Licenças](#licenças)

## Funcionalidades

Funcionalidades desta pré-versão alpha.3:

- **Estrutura e temas:** grelha CSS Grid responsiva de 12 colunas por predefinição, seis níveis responsivos, grelhas aninhadas, utilitários, estruturas de aplicações e painéis redimensionáveis; temas claro, escuro, sistema e Ender.
- **Navegação:** 25 variantes de barra de navegação, menus pendentes, barra lateral, painéis deslizantes, trilhos de navegação, paginação, separadores, ScrollSpy, navegação por âncoras e menus de contexto.
- **Formulários:** controlos HTML nativos, acordeões, assistentes por etapas, preenchimento automático, seleção múltipla filtrável, arrastar e selecionar ficheiros, datas, durações, quantidades, palavras-passe, códigos temporários, validação, campos repetíveis e condicionais.
- **Componentes e interações:** botões, cartões, listas, avatares, tabelas ordenáveis e com partes fixas, alertas, toasts, diálogos, informações flutuantes, progresso, medidores, estados de carregamento em esqueleto, cronologias, avaliações, paletas de comandos, edição em linha e cópia.
- **Multimédia:** proporções, galerias, comparação de imagens, ampliação nativa e nove carrosséis (oito exemplos fixos e um configurador).
- **Personalização e recursos:** 44 módulos JavaScript autónomos mais um ponto de entrada agregado, 611 opções Sass públicas, 1 050 pictogramas originais em variantes de contorno e preenchimento (2 100 ficheiros SVG, excluindo o sprite, as bandeiras e as marcas).

## Instalação

### npm

Quando esta versão estiver disponível no npm, instale-a no seu projeto:

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0-alpha.3
```

### Composer

Quando esta versão estiver indexada no Packagist, instale a distribuição no seu projeto Composer:

```sh
composer require galactic-shrine/ender-style:1.0.0-alpha.3 --prefer-dist
```

### GitHub ZIP

Quando a versão do GitHub estiver disponível, descarregue o arquivo de distribuição e a respetiva soma SHA-256. As fontes do site e as ferramentas de desenvolvimento não estão incluídas no pacote do utilizador.

[Arquivo de distribuição e soma](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

Depois de instalar através de npm ou Composer, publique apenas o diretório `Dist/` necessário aos recursos web, preservando os seus caminhos relativos. Adapte o destino à sua aplicação, por exemplo:

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

Nunca exponha `node_modules/` ou `vendor/` na raiz pública. Preserve os avisos de licença e respeite os termos de cada recurso.

## Utilização

Para começar sem ferramentas de compilação, carregue o CSS e o bundle JavaScript através de jsDelivr, assim que os ficheiros estiverem disponíveis, com uma versão fixa:

```html
<!doctype html>
<html lang="pt" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Exemplo EnderStyle</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>Menu de exemplo</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">Opção</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

Com uma cópia local de `Dist/`, substitua os dois URL do CDN pelos caminhos para `Dist/Css/EnderStyle.min.css` e `Dist/Js/EnderStyle.min.js` no seu diretório público.

Também pode carregar apenas os módulos ES necessários, sem o bundle clássico. Por exemplo, com um mapa de importação nativo (sirva a página através de HTTP ou HTTPS):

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

## Personalização Sass

As opções públicas utilizam os prefixos `config-` e `grid-`. Crie um ficheiro `theme.scss` no seu projeto:

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

Instale o Sass, se necessário, e compile com o caminho das fontes do pacote npm. Este exemplo pressupõe que `Dist/` já foi copiado para `public/assets/enderstyle/Dist/`; a saída permanece no seu diretório `Css/` para preservar os URL relativos dos recursos.

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

As variáveis CSS também permitem alterar cores e temas sem recompilar. Para a integração com Webpack, as opções Sass e os mapas de importação, consulte os guias da versão utilizada.

## Documentação e histórico

A documentação do site é versionada em quatro idiomas: francês, inglês, espanhol e português. Esta pré-versão tem 94 páginas por idioma, incluindo documentação de componentes, galerias e exemplos com código copiável. As versões anteriores mantêm os seus próprios conteúdos.

Documentação versionada da alpha.3 (estas ligações ficam disponíveis após a implementação pública desta versão):

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/)

[Instalação](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/installation.html) · [Módulos JavaScript](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/javascript.html) · [Guia Sass](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/webpack.html) · [Migração](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/migration.html)

Histórico de alterações por idioma:

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md)

## Desenvolvimento

Para trabalhar nas fontes, utilize Git, Node.js 24, npm e Python 3.13 (para o gerador e os testes Python, tal como na CI).

```text
EnderStyle/
├── Dist/              # Ficheiros distribuídos: CSS, JavaScript, imagens, fontes
├── Src/
│   ├── Scss/          # Fontes SCSS modulares
│   ├── Js/            # Fontes JavaScript
│   └── Icons/         # Catálogo de ícones e avisos
├── Demo/              # Testes manuais e demonstrações
├── Site/              # Gerador e traduções do site
├── Scripts/          # Ferramentas de compilação e distribuição
├── Tests/            # Testes unitários, de navegador e do site
└── .github/workflows/ # Fluxos de trabalho do GitHub Actions
```

Compilação reproduzível e testes Node:

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

Gere e verifique a documentação e, opcionalmente, inicie o seu servidor local:

```sh
npm run site:build
npm run site:check
npm run site:serve
```

Para testar no navegador, instale os navegadores Playwright necessários para o seu ambiente (Chromium, ou Edge no Windows conforme a configuração dos testes), e execute:

```sh
npx playwright install chromium
npm run test:browser
```

A extensão opcional Live Sass Compile (`glenn2223.live-sass`) do VS Code está configurada para os três pontos de entrada SCSS `EnderStyle.scss`, `EnderStyle-Construction.scss` e `EnderStyle-ShrineSans.scss`, com saída em `Dist/Css/`. Facilita a edição de estilos, mas não substitui `npm run build`, que também gera JavaScript, mapas de código-fonte e SVG.

As distribuições oficiais utilizam tags assinadas e versões validadas: GitHub Actions prepara o npm através de Trusted Publishing (OIDC), verifica a indexação Packagist/Composer e implementa separadamente o GitHub Pages. A preparação ou compilação local não publica qualquer pacote.

## Contribuição

As contribuições e notificações de problemas são bem-vindas. Adicione os testes e a documentação correspondentes às alterações, preserve a compatibilidade dos componentes nativos e os avisos de licença, e abra uma issue ou uma pull request no GitHub.

[Notificar um problema](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Abrir uma pull request](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## Licenças

- O código original do EnderStyle é distribuído sob a [licença MIT](LICENSE).
- Os 556 SVG de bandeiras (278 motivos, formatos 1×1 e 4×3) provêm de flag-icons 7.10.0 sob a sua própria licença MIT: [Licença das bandeiras](Dist/Images/Flags/LICENSE.flag-icons.txt) · [Proveniência das bandeiras](Dist/Images/Flags/ORIGIN.txt).
- Os recursos de marcas e tecnologias de terceiros têm as próprias licenças e pertencem aos respetivos titulares; não é implícita qualquer afiliação: [Avisos das marcas](Dist/Images/Brands/NOTICE.txt) · [Avisos das marcas Flat](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans é opcional (são utilizadas fontes do sistema por predefinição). A sua licença distinta permite a utilização para apresentar texto num site ou aplicação, mas proíbe a modificação e redistribuição dos ficheiros de fonte: [Licença Shrine Sans](Dist/Fonts/ShrineSans/LICENSE.txt).

Autor: ⋞Galactic-Shrine⋟ e a sua comunidade.
