# Barcode generator

[![npm](https://img.shields.io/npm/v/@openlibsdev/barcode-generator?label=npm&color=0d6efd)](https://www.npmjs.com/package/@openlibsdev/barcode-generator) [![CI](https://github.com/OpenLibsDev/barcode-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/OpenLibsDev/barcode-generator/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-198754)](https://github.com/OpenLibsDev/barcode-generator/blob/main/LICENSE) [![Texts in 29 languages](https://img.shields.io/badge/texts-29_languages-6f42c1)](https://openlibs.dev/en/lib/barcode-generator/)

**Barcodes of 18 types (Code 128, Code 39, EAN, UPC, ITF, MSI, Pharmacode, Codabar) with labels, check digits, batch numbering, CSV and printable label sheets. Export to SVG, PNG, JPEG, WebP, PDF and ZIP.**

[Live app](https://openlibs.dev/en/app/barcode-generator/) · [Documentation](https://openlibs.dev/en/lib/barcode-generator/) · [Demo page](demo/index.html) · [npm](https://www.npmjs.com/package/@openlibsdev/barcode-generator) · [All OpenLibs libraries](https://openlibs.dev/en/lib/)

<a href="https://openlibs.dev/en/app/barcode-generator/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OpenLibsDev/barcode-generator/main/.github/screenshots/dark.png">
    <img src="https://raw.githubusercontent.com/OpenLibsDev/barcode-generator/main/.github/screenshots/light.png" alt="Barcode generator: the app" width="880">
  </picture>
</a>

`@openlibsdev/barcode-generator` is the code of the free [Barcode generator](https://openlibs.dev/en/app/barcode-generator/) app on OpenLibs, in two parts:

- **the library** — `import BarcodeGenerator from "@openlibsdev/barcode-generator"`: an ES module with no interface and no texts, for your own UI;
- **the app** — `import { init } from "@openlibsdev/barcode-generator/ui"`: the same app as on openlibs.dev, with its HTML template, styles, texts in 29 languages and a light and a dark theme, built on [App-Kit](https://github.com/OpenLibsDev/app-kit).

It runs in the browser: files are processed on the device and are not uploaded anywhere. Free, no sign-up.

**Documentation in 29 languages:** [العربية](https://openlibs.dev/ar/lib/barcode-generator/) · [བོད་ཡིག](https://openlibs.dev/bo/lib/barcode-generator/) · [Català](https://openlibs.dev/ca/lib/barcode-generator/) · [Čeština](https://openlibs.dev/cs/lib/barcode-generator/) · [Deutsch](https://openlibs.dev/de/lib/barcode-generator/) · [English](https://openlibs.dev/en/lib/barcode-generator/) · [Español](https://openlibs.dev/es/lib/barcode-generator/) · [Euskara](https://openlibs.dev/eu/lib/barcode-generator/) · [فارسی](https://openlibs.dev/fa/lib/barcode-generator/) · [Français](https://openlibs.dev/fr/lib/barcode-generator/) · [עברית](https://openlibs.dev/he/lib/barcode-generator/) · [हिन्दी](https://openlibs.dev/hi/lib/barcode-generator/) · [Hrvatski](https://openlibs.dev/hr/lib/barcode-generator/) · [Magyar](https://openlibs.dev/hu/lib/barcode-generator/) · [Bahasa Indonesia](https://openlibs.dev/id/lib/barcode-generator/) · [Íslenska](https://openlibs.dev/is/lib/barcode-generator/) · [Italiano](https://openlibs.dev/it/lib/barcode-generator/) · [日本語](https://openlibs.dev/ja/lib/barcode-generator/) · [한국어](https://openlibs.dev/ko/lib/barcode-generator/) · [Polski](https://openlibs.dev/pl/lib/barcode-generator/) · [Português](https://openlibs.dev/pt/lib/barcode-generator/) · [Português (Brasil)](https://openlibs.dev/pt-BR/lib/barcode-generator/) · [Română](https://openlibs.dev/ro/lib/barcode-generator/) · [Русский](https://openlibs.dev/ru/lib/barcode-generator/) · [Shqip](https://openlibs.dev/sq/lib/barcode-generator/) · [Türkçe](https://openlibs.dev/tr/lib/barcode-generator/) · [Українська](https://openlibs.dev/uk/lib/barcode-generator/) · [简体中文](https://openlibs.dev/zh-Hans/lib/barcode-generator/) · [繁體中文](https://openlibs.dev/zh-Hant/lib/barcode-generator/)

## Install

```sh
npm install @openlibsdev/barcode-generator
```

The app also needs `@openlibsdev/app-kit` and `bootstrap`:

```sh
npm install @openlibsdev/app-kit bootstrap
```

Or install nothing: the import maps below load everything from jsDelivr.

## The library

```js
import BarcodeGenerator from "@openlibsdev/barcode-generator";

const s = BarcodeGenerator.normalize({ format: "EAN13", data: "590123412345" });
console.log(BarcodeGenerator.isValid(s, s.data));   // true
const svg = BarcodeGenerator.svgFor(s, s.data);     // SVG markup as a string
document.body.insertAdjacentHTML("beforeend", svg);
const { name, blob } = await BarcodeGenerator.exportFile(s, "png");   // the file to save
```

Without a build step:

```html
<script type="module">
  import BarcodeGenerator from "https://cdn.jsdelivr.net/npm/@openlibsdev/barcode-generator@1.1.0/+esm";
</script>
```

### Files loaded at run time

Some files are loaded only when they are needed (`@imagemagick/magick-wasm`, `@imagemagick/magick-wasm/magick.wasm`, `dejavu-fonts/`, `google-fonts/`, `imagetracerjs`, `jspdf`). The library finds them through the page's import map, so add these entries (or point them at your own copies):

```html
<script type="importmap">
{
  "imports": {
    "@imagemagick/magick-wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/index.js",
    "@imagemagick/magick-wasm/magick.wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/magick.wasm",
    "dejavu-fonts/": "https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/",
    "google-fonts/": "https://fonts.googleapis.com/",
    "imagetracerjs": "https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/+esm",
    "jspdf": "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/+esm"
  }
}
</script>
```

### API

- `BarcodeGenerator.APP` — Name, version and release date of the library: {name, version, created}.
- `BarcodeGenerator.BACKDROPS` — Ready backgrounds by id, as SVG images.
- `BarcodeGenerator.BACKDROP_GROUPS` — Backgrounds by group: [group, [[id, English name, settings], …]].
- `BarcodeGenerator.DEFAULTS` — Default settings.
- `BarcodeGenerator.FORMATS` — Barcode types with their rules.
- `BarcodeGenerator.FORMAT_GROUPS` — Barcode types by group: universal, retail, other.
- `BarcodeGenerator.LH` — Label height in pixels at scale 1.
- `BarcodeGenerator.LW` — Label width in pixels at scale 1.
- `BarcodeGenerator.MAX_VALUES` — Most values in one batch (200).
- `BarcodeGenerator.PRESETS` — Ready label styles.
- `BarcodeGenerator.autonumber(o)` — Numbers from a start value with a step and a prefix.
- `BarcodeGenerator.backdropSrc(s)` — Image of the chosen background (a ready one or an uploaded picture), or an empty string.
- `BarcodeGenerator.canvasFor(s, value, opts)` — Barcode as a <canvas>.
- `BarcodeGenerator.cardOn(s)` — Whether a white card is drawn under the code (on a background when turned on, and always on a label).
- `BarcodeGenerator.contrastOk(s)` — Whether the bar and background colors are contrasting enough for scanners.
- `BarcodeGenerator.contrastRatio(a, b)` — Contrast ratio of two colors (1–21, as in WCAG).
- `BarcodeGenerator.csvValues(text)` — Reads values from CSV text.
- `BarcodeGenerator.drawSVG(s, value, svg)` — Draws a barcode into an existing <svg> element.
- `BarcodeGenerator.exportFile(s, kind, opts)` — Downloads one barcode or the whole batch: svg, png, jpeg, webp, pdf, zip.
- `BarcodeGenerator.fileName(s, value, ext)` — File name for a value: type_value.extension, with characters not allowed in file names replaced.
- `BarcodeGenerator.findNamedColor(text, lang)` — Finds a named color by its name in the given language ("dark blue" → #00008b).
- `BarcodeGenerator.hasBackdrop(s)` — Whether a background is chosen.
- `BarcodeGenerator.hasLabel(s)` — Whether the label has a title, a price or a logo.
- `BarcodeGenerator.isPicture(s)` — Whether the result is a picture (background or label) rather than a bare code.
- `BarcodeGenerator.isValid(s, value)` — Checks a value for the chosen barcode type (length, characters, check digit).
- `BarcodeGenerator.listNamedColors(lang)` — Lists the named colors with their names in the given language.
- `BarcodeGenerator.namedColorTexts(lang)` — Labels of the color field in the given language (the texts of the color picker), English for a missing language.
- `BarcodeGenerator.normalize(input)` — Makes full settings from a partial object: missing fields get their defaults.
- `BarcodeGenerator.printLayout(s)` — Builds a sheet of labels for printing.
- `BarcodeGenerator.svgFor(s, value)` — Barcode with its label as SVG markup.
- `BarcodeGenerator.textFontData` — Data for a text and font block: the font list, loading a font style, adding a font file, the block's labels in a language and the default values.
- `BarcodeGenerator.toCsv(vals)` — Writes values to CSV text.
- `BarcodeGenerator.validValues(s)` — Values of the batch that are valid for the chosen type.
- `BarcodeGenerator.values(s)` — All values of the batch: one value, a list or automatic numbering.

The full reference, in 29 languages: https://openlibs.dev/en/lib/barcode-generator/ · TypeScript types: `index.d.ts`.

## React, Vue and Svelte

Ready components, one file each: they draw when they mount, follow new props and clean up when they unmount.

- React 18 and 19: [`examples/react/Barcode.jsx`](https://github.com/OpenLibsDev/barcode-generator/blob/main/examples/react/Barcode.jsx)
- Vue 3 (`<script setup>`): [`examples/vue/Barcode.vue`](https://github.com/OpenLibsDev/barcode-generator/blob/main/examples/vue/Barcode.vue)
- Svelte 5 (runes): [`examples/svelte/Barcode.svelte`](https://github.com/OpenLibsDev/barcode-generator/blob/main/examples/svelte/Barcode.svelte)

Install the library with npm, and give the page the import map of the files it loads at run time (above). With server rendering (Next.js, Nuxt, SvelteKit), show the component only in the browser. On the [documentation page](https://openlibs.dev/en/lib/barcode-generator/#usage) each one opens as a ready Vite project on StackBlitz.

## The app

The whole app in a page of yours: Bootstrap 5.3 for the look, an import map for the modules, an element where the app goes.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Barcode generator</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
  <script type="importmap">
  {
    "imports": {
      "@openlibsdev/barcode-generator": "https://cdn.jsdelivr.net/npm/@openlibsdev/barcode-generator@1.1.0/src/barcode-generator.js",
      "@openlibsdev/barcode-generator/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/barcode-generator@1.1.0/src/barcode-generator_ui.js",
      "@openlibsdev/barcode-generator/": "https://cdn.jsdelivr.net/npm/@openlibsdev/barcode-generator@1.1.0/",
      "@openlibsdev/image-forge": "https://cdn.jsdelivr.net/npm/@openlibsdev/image-forge@1.1.0/src/image-forge.js",
      "@openlibsdev/image-forge/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/image-forge@1.1.0/src/image-forge_ui.js",
      "@openlibsdev/image-forge/": "https://cdn.jsdelivr.net/npm/@openlibsdev/image-forge@1.1.0/",
      "@openlibsdev/font-forge": "https://cdn.jsdelivr.net/npm/@openlibsdev/font-forge@1.1.0/src/font-forge.js",
      "@openlibsdev/font-forge/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/font-forge@1.1.0/src/font-forge_ui.js",
      "@openlibsdev/font-forge/": "https://cdn.jsdelivr.net/npm/@openlibsdev/font-forge@1.1.0/",
      "@openlibsdev/app-kit": "https://cdn.jsdelivr.net/npm/@openlibsdev/app-kit@1.0.0/src/app-kit/app-kit.js",
      "@openlibsdev/app-kit/shared/": "https://cdn.jsdelivr.net/npm/@openlibsdev/app-kit@1.0.0/src/shared/",
      "@openlibsdev/text-to-speech": "https://cdn.jsdelivr.net/npm/@openlibsdev/text-to-speech@1.0.0/src/text-to-speech.js",
      "@openlibsdev/text-to-speech/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/text-to-speech@1.0.0/src/text-to-speech_ui.js",
      "@openlibsdev/text-to-speech/": "https://cdn.jsdelivr.net/npm/@openlibsdev/text-to-speech@1.0.0/",
      "@imagemagick/magick-wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/index.js",
      "@imagemagick/magick-wasm/magick.wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/magick.wasm",
      "@popperjs/core": "https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/+esm",
      "@simonwep/pickr": "https://cdn.jsdelivr.net/npm/@simonwep/pickr@1.10.2/dist/pickr.min.mjs",
      "@simonwep/pickr/dist/themes/classic.min.css": "https://cdn.jsdelivr.net/npm/@simonwep/pickr@1.10.2/dist/themes/classic.min.css",
      "bootstrap": "https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.esm.min.js",
      "dejavu-fonts/": "https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/",
      "google-fonts/": "https://fonts.googleapis.com/",
      "harfbuzzjs": "https://cdn.jsdelivr.net/npm/harfbuzzjs@1.6.4/dist/index.mjs",
      "imagetracerjs": "https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/+esm",
      "jsbarcode": "https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/+esm",
      "jspdf": "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/+esm",
      "jszip": "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"
    }
  }
  </script>
</head>
<body>
  <main class="container py-3">
    <div data-ol-mount></div>
  </main>
  <script type="module">
    import { init } from "@openlibsdev/barcode-generator/ui";
    const app = await init({ lang: "en" });
  </script>
</body>
</html>
```

`init(options)` builds the app and resolves with it (`App` in `ui.d.ts`):

- `lang` — the language of its texts, one of the 29 below; `"en"` by default;
- `mount` — where it goes: an element or a CSS selector; by default the element with `data-ol-mount`, else the end of `<body>`;
- `template` — the address of your own template (see below).

The running app: `app.setLang("de")`, `app.log("ok", "Done")`, `app.project()` (the project as an object), `app.exportProject()`, `app.openProject(data)`, `app.t(key)` …

### Language and theme

The texts come in 29 languages: `ar`, `bo`, `ca`, `cs`, `de`, `en`, `es`, `eu`, `fa`, `fr`, `he`, `hi`, `hr`, `hu`, `id`, `is`, `it`, `ja`, `ko`, `pl`, `pt`, `pt-BR`, `ro`, `ru`, `sq`, `tr`, `uk`, `zh-Hans`, `zh-Hant`. Switch without a reload with `app.setLang(code)` or with the event the OpenLibs apps listen to:

```js
document.dispatchEvent(new CustomEvent("app:lang", { detail: { code: "de" } }));
```

The app sets `<html lang dir>`: Arabic, Hebrew and Persian go right to left.

The light or dark look is Bootstrap's `data-bs-theme` on `<html>`. After you switch it, tell the app, so that what it draws itself (canvases, previews) follows:

```js
document.documentElement.setAttribute("data-bs-theme", "dark");
document.dispatchEvent(new CustomEvent("app:theme", { detail: { mode: "dark", dark: true } }));
```

### The template

The app's markup is `src/barcode-generator_tpl.html`: blocks (`<template data-block="name">`) that go into App-Kit's frame — the title bar, the toolbar, the "Settings" and "Result" cards, the windows. Its texts are keys (`data-i18n="key"`), filled from `src/locales/<lang>.json`.

- **One block of your own**: put `<template data-block="name">…</template>` into your page; the app takes it instead of its own.
- **A template of your own**: copy `src/barcode-generator_tpl.html`, change it, and pass its address: `init({ template: "/my/barcode-generator_tpl.html" })`.
- **Only some blocks**: a template that builds on this one gives only the blocks it changes: `<template data-extends="@openlibsdev/barcode-generator/src/barcode-generator_tpl.html"></template>` and then its blocks (the address is found through the import map).

Keep the `id` and `data-*` attributes the code uses; the classes and the layout are yours. The common styles are `src/shared/layout.css` of App-Kit (linked by the app when the page does not), its own are in `src/barcode-generator.css`.

### Working offline

The toolbar gets an **Offline** button: it keeps the app and everything it needs on the device, so the app opens and works without the network. It needs one file on your site, App-Kit's service worker: copy `src/app-kit/offline-worker.js` of `@openlibsdev/app-kit` next to your page as `sw.js` and register it there:

```html
<script>
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
</script>
```

Without it there is no button, so a page never shows one that cannot work. The worker serves only the files the button kept (your site's files from the network first, so an update is never mixed with old code; the kept copy only without the network); every other request of your site goes to the network as before. The button's texts come in the 29 languages.

### Demo

`demo/index.html` is a page with the app, a light / dark switch and a language menu. Serve the package folder and open it:

```sh
npx serve .
# then http://localhost:3000/demo/
```

It loads the package's own files from `../src/` and the rest from jsDelivr. Its `sw.js` is App-Kit's worker: the Offline button works there too.

## Dependencies

| Package | Version | License |
|---|---|---|
| [@imagemagick/magick-wasm](https://github.com/dlemstra/magick-wasm) | 0.0.35 | Apache-2.0 |
| [@popperjs/core](https://github.com/floating-ui/floating-ui) | 2.11.8 | MIT |
| [@simonwep/pickr](https://github.com/simonwep/pickr#readme) | 1.10.2 | MIT |
| [bootstrap](https://getbootstrap.com/) | 5.3.9 | MIT |
| [bootstrap-icons](https://icons.getbootstrap.com/) | 1.11.3 | MIT |
| [dejavu-fonts-ttf](https://dejavu-fonts.github.io/) | 2.37.3 | Bitstream-Vera |
| [Google Fonts](https://fonts.google.com/) |  | OFL-1.1 (each font its own) |
| [harfbuzzjs](https://harfbuzz.github.io/harfbuzzjs) | 1.6.4 | MIT |
| [imagetracerjs](https://github.com/jankovicsandras/imagetracerjs#readme) | 1.2.6 | Unlicense |
| [jsbarcode](https://github.com/lindell/JsBarcode#readme) | 3.11.6 | MIT |
| [jspdf](https://github.com/parallax/jsPDF) | 4.2.1 | MIT |
| [jszip](https://github.com/Stuk/jszip) | 3.10.1 | (MIT OR GPL-3.0-or-later) |

Each is loaded from its own address (jsDelivr, esm.sh, unpkg or the import map you give); this package holds none of their files.

## Contributing

Bug reports, ideas and better translations are welcome: see [CONTRIBUTING.md](https://github.com/OpenLibsDev/barcode-generator/blob/main/CONTRIBUTING.md). A security problem: please report it privately, as [SECURITY.md](https://github.com/OpenLibsDev/barcode-generator/blob/main/SECURITY.md) says.

## License

MIT © 2026 OpenLibs team · [openlibs.dev](https://openlibs.dev)
