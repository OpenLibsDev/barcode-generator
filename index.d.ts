// Type definitions for @openlibsdev/barcode-generator 1.1.0: the library (src/barcode-generator.js).
// Made from the library's own exports. Documentation: https://openlibs.dev/en/lib/barcode-generator/

/** Barcodes of 18 types (Code 128, Code 39, EAN, UPC, ITF, MSI, Pharmacode, Codabar) with labels, check digits, batch numbering, CSV and printable label sheets. Export to SVG, PNG, JPEG, WebP, PDF and ZIP. */
declare const BarcodeGenerator: {
  /** Name, version and release date of the library: {name, version, created}. */
  readonly APP: { readonly name: string; readonly version: string; readonly created?: string; readonly [key: string]: any };
  /** Ready backgrounds by id, as SVG images. */
  readonly BACKDROPS: Record<string, any>;
  /** Backgrounds by group: [group, [[id, English name, settings], …]]. */
  readonly BACKDROP_GROUPS: readonly any[];
  /** Default settings. */
  readonly DEFAULTS: Record<string, any>;
  /** Barcode types with their rules. */
  readonly FORMATS: Record<string, any>;
  /** Barcode types by group: universal, retail, other. */
  readonly FORMAT_GROUPS: readonly any[];
  /** Label height in pixels at scale 1. */
  readonly LH: number;
  /** Label width in pixels at scale 1. */
  readonly LW: number;
  /** Most values in one batch (200). */
  readonly MAX_VALUES: number;
  /** Ready label styles. */
  readonly PRESETS: Record<string, any>;
  /** Numbers from a start value with a step and a prefix. */
  readonly autonumber: (o?: any) => any;
  /** Image of the chosen background (a ready one or an uploaded picture), or an empty string. */
  readonly backdropSrc: (s?: any) => any;
  /** Barcode as a <canvas>. */
  readonly canvasFor: (s?: any, value?: any, opts?: any) => Promise<any>;
  /** Whether a white card is drawn under the code (on a background when turned on, and always on a label). */
  readonly cardOn: (s?: any) => any;
  /** Whether the bar and background colors are contrasting enough for scanners. */
  readonly contrastOk: (s?: any) => any;
  /** Contrast ratio of two colors (1–21, as in WCAG). */
  readonly contrastRatio: (a?: any, b?: any) => any;
  /** Reads values from CSV text. */
  readonly csvValues: (text?: any) => any;
  /** Draws a barcode into an existing <svg> element. */
  readonly drawSVG: (s?: any, value?: any, svg?: any) => any;
  /** Downloads one barcode or the whole batch: svg, png, jpeg, webp, pdf, zip. */
  readonly exportFile: (s?: any, kind?: any, opts?: any) => Promise<any>;
  /** File name for a value: type_value.extension, with characters not allowed in file names replaced. */
  readonly fileName: (s?: any, value?: any, ext?: any) => any;
  /** Finds a named color by its name in the given language ("dark blue" → #00008b). */
  readonly findNamedColor: (text?: any, lang?: any) => Promise<any>;
  /** Whether a background is chosen. */
  readonly hasBackdrop: (s?: any) => any;
  /** Whether the label has a title, a price or a logo. */
  readonly hasLabel: (s?: any) => any;
  /** Whether the result is a picture (background or label) rather than a bare code. */
  readonly isPicture: (s?: any) => any;
  /** Checks a value for the chosen barcode type (length, characters, check digit). */
  readonly isValid: (s?: any, value?: any) => any;
  /** Lists the named colors with their names in the given language. */
  readonly listNamedColors: (lang?: any) => Promise<any>;
  /** Labels of the color field in the given language (the texts of the color picker), English for a missing language. */
  readonly namedColorTexts: (lang?: any) => Promise<any>;
  /** Makes full settings from a partial object: missing fields get their defaults. */
  readonly normalize: (input?: any) => any;
  /** Builds a sheet of labels for printing. */
  readonly printLayout: (s?: any) => Promise<any>;
  /** Barcode with its label as SVG markup. */
  readonly svgFor: (s?: any, value?: any) => any;
  /** Data for a text and font block: the font list, loading a font style, adding a font file, the block's labels in a language and the default values. */
  readonly textFontData: Record<string, any>;
  /** Writes values to CSV text. */
  readonly toCsv: (vals?: any) => any;
  /** Values of the batch that are valid for the chosen type. */
  readonly validValues: (s?: any) => any;
  /** All values of the batch: one value, a list or automatic numbering. */
  readonly values: (s?: any) => any;
};
export default BarcodeGenerator;

export declare const APP: typeof BarcodeGenerator["APP"];
export declare const BACKDROPS: typeof BarcodeGenerator["BACKDROPS"];
export declare const BACKDROP_GROUPS: typeof BarcodeGenerator["BACKDROP_GROUPS"];
export declare const DEFAULTS: typeof BarcodeGenerator["DEFAULTS"];
export declare const FORMATS: typeof BarcodeGenerator["FORMATS"];
export declare const FORMAT_GROUPS: typeof BarcodeGenerator["FORMAT_GROUPS"];
export declare const LH: typeof BarcodeGenerator["LH"];
export declare const LW: typeof BarcodeGenerator["LW"];
export declare const MAX_VALUES: typeof BarcodeGenerator["MAX_VALUES"];
export declare const PRESETS: typeof BarcodeGenerator["PRESETS"];
export declare const autonumber: typeof BarcodeGenerator["autonumber"];
export declare const backdropSrc: typeof BarcodeGenerator["backdropSrc"];
export declare const canvasFor: typeof BarcodeGenerator["canvasFor"];
export declare const cardOn: typeof BarcodeGenerator["cardOn"];
export declare const contrastOk: typeof BarcodeGenerator["contrastOk"];
export declare const contrastRatio: typeof BarcodeGenerator["contrastRatio"];
export declare const csvValues: typeof BarcodeGenerator["csvValues"];
export declare const drawSVG: typeof BarcodeGenerator["drawSVG"];
export declare const exportFile: typeof BarcodeGenerator["exportFile"];
export declare const fileName: typeof BarcodeGenerator["fileName"];
export declare const findNamedColor: typeof BarcodeGenerator["findNamedColor"];
export declare const hasBackdrop: typeof BarcodeGenerator["hasBackdrop"];
export declare const hasLabel: typeof BarcodeGenerator["hasLabel"];
export declare const isPicture: typeof BarcodeGenerator["isPicture"];
export declare const isValid: typeof BarcodeGenerator["isValid"];
export declare const listNamedColors: typeof BarcodeGenerator["listNamedColors"];
export declare const namedColorTexts: typeof BarcodeGenerator["namedColorTexts"];
export declare const normalize: typeof BarcodeGenerator["normalize"];
export declare const printLayout: typeof BarcodeGenerator["printLayout"];
export declare const svgFor: typeof BarcodeGenerator["svgFor"];
export declare const textFontData: typeof BarcodeGenerator["textFontData"];
export declare const toCsv: typeof BarcodeGenerator["toCsv"];
export declare const validValues: typeof BarcodeGenerator["validValues"];
export declare const values: typeof BarcodeGenerator["values"];
