# Changelog

## 1.1.0

- The library is unchanged; the package now holds the app.
- The app in the package: its interface (`src/barcode-generator_ui.js`, `import { init } from "@openlibsdev/barcode-generator/ui"`), its HTML template (`src/barcode-generator_tpl.html`), styles and texts in 29 languages, a demo page (`demo/index.html`) and types (`ui.d.ts`). `init({ template })` takes a template of your own. The app is built on [`@openlibsdev/app-kit`](https://github.com/OpenLibsDev/app-kit).
- Release notes: https://openlibs.dev/en/blog/library-updates-1-1-0/#barcode-generator

## 1.0.1

- The label text now uses font-forge's default family for the page's language (Zakon Text or DejaVu Sans) instead of a fixed font; requires @openlibsdev/font-forge 1.0.1.
- jsPDF updated from 2.5.2 to 4.2.1: the older version and its DOMPurify have known vulnerabilities (npm audit). The browser API is the same, nothing changes in your code.

## 1.0.0

First release as a separate package (ES module) on npm and GitHub.

Documentation: https://openlibs.dev/en/lib/barcode-generator/
