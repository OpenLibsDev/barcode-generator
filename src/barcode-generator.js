/*!
 * barcode-generator — a standalone ES module for 1D barcodes and printable
 * labels, built on JsBarcode (MIT, https://github.com/lindell/JsBarcode).
 * Logic only: no page wiring, no storage, no external URLs. Engines and data
 * are bare specifiers resolved by the page's import map:
 *   "jsbarcode"    the barcode engine (ES module build)
 *   "jszip"        ZIP archives (batch downloads)
 *   "jspdf"        PDF pages (label sheets)
 *   "@openlibsdev/image-forge"  ImageMagick's named colors for the color fields
 *   "@openlibsdev/font-forge"   fonts for the label text (the site's text + font block)
 *
 * The settings are one flat object (see DEFAULTS). Everything below takes it:
 *
 *   import BarcodeGenerator from "@openlibsdev/barcode-generator";
 *   const s = BarcodeGenerator.normalize({ format: "EAN13", data: "590123412345" });
 *   BarcodeGenerator.isValid(s, s.data)                 // true / false for the chosen type
 *   BarcodeGenerator.drawSVG(s, s.data, svgElement)     // the plain code into an <svg>
 *   await BarcodeGenerator.canvasFor(s, s.data)         // the finished picture (backdrop, card, label)
 *   BarcodeGenerator.svgFor(s, s.data)                  // the same as SVG text
 *   await BarcodeGenerator.exportFile(s, "pdf")         // -> { name, blob } png|jpeg|webp|svg|zip|pdf|html
 *   BarcodeGenerator.autonumber({ prefix: "SKU-", start: 1, count: 10, pad: 4 })
 *
 * A "label" appears when the state has a backdrop, a title, a caption or a logo:
 * a 600 x 360 picture with the code on a white card (the quiet zone keeps it
 * scannable on any background). Without them the file is the bare code.
 *
 * License: MIT.
 *
 * Live demo:     https://openlibs.dev/en/app/barcode-generator/
 * Documentation: https://openlibs.dev/en/lib/barcode-generator/
 * Source:        https://github.com/OpenLibsDev/barcode-generator
 */
import JsBarcode from "jsbarcode";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { listNamedColors, namedColorTexts, findNamedColor } from "@openlibsdev/image-forge";
import { textFontData } from "@openlibsdev/font-forge";

const APP = { name: "Barcode-Generator", version: "1.0.1", created: "2026-11-13" };
const LW = 600, LH = 360;                                   // label size, px at scale 1
const SYSTEM_FONT = "system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif";
const MAX_VALUES = 200;

/* ----- barcode types: example value, batch examples, what the data must be ----- */
const FORMATS = {
    CODE128: { label: "CODE 128", ex: "ABC-1234", bex: ["ABC-001", "ABC-002", "ABC-003"], hint: "Any ASCII characters." },
    CODE128A: { label: "CODE 128 A", ex: "HELLO123", bex: ["HELLO1", "HELLO2", "HELLO3"], hint: "Uppercase, digits, symbols." },
    CODE128B: { label: "CODE 128 B", ex: "Order-42", bex: ["Order-1", "Order-2", "Order-3"], hint: "Letters, digits, punctuation." },
    CODE128C: { label: "CODE 128 C", ex: "12345678", bex: ["12345678", "23456780", "34567890"], hint: "Digits only, even count." },
    CODE39: { label: "CODE 39", ex: "CODE39", bex: ["CODE-39A", "CODE-39B", "CODE-39C"], hint: "A–Z, 0–9 and - . $ / + %." },
    EAN13: { label: "EAN-13", ex: "590123412345", bex: ["590123412345", "590123412346", "590123412347"], hint: "12 digits (13th auto)." },
    EAN8: { label: "EAN-8", ex: "9638507", bex: ["9638507", "9638508", "9638509"], hint: "7 digits (8th auto)." },
    EAN5: { label: "EAN-5", ex: "52495", bex: ["52495", "52496", "52497"], hint: "5 digits — add-on." },
    EAN2: { label: "EAN-2", ex: "53", bex: ["53", "54", "55"], hint: "2 digits — add-on." },
    UPC: { label: "UPC-A", ex: "12345678901", bex: ["12345678901", "12345678902", "12345678903"], hint: "11 digits (12th auto)." },
    UPCE: { label: "UPC-E", ex: "01234565", bex: ["01234565", "04252614", "01984353"], hint: "Compact UPC." },
    ITF14: { label: "ITF-14", ex: "1234567890123", bex: ["1234567890123", "1234567890124", "1234567890125"], hint: "13 digits (14th auto)." },
    ITF: { label: "ITF", ex: "123456", bex: ["123456", "123458", "123460"], hint: "Digits only, even count." },
    MSI: { label: "MSI", ex: "1234567", bex: ["1234567", "1234568", "1234569"], hint: "Digits only." },
    MSI10: { label: "MSI mod 10", ex: "1234567", bex: ["1234567", "1234568", "1234569"], hint: "Digits, mod 10." },
    MSI11: { label: "MSI mod 11", ex: "1234567", bex: ["1234567", "1234568", "1234569"], hint: "Digits, mod 11." },
    pharmacode: { label: "Pharmacode", ex: "1234", bex: ["1234", "1235", "1236"], hint: "Number 3–131070." },
    codabar: { label: "Codabar", ex: "A40156B", bex: ["A40156B", "A40157B", "A40158B"], hint: "Digits and A–D at ends." }
};
const FORMAT_GROUPS = [
    ["universal", ["CODE128", "CODE128A", "CODE128B", "CODE128C", "CODE39"]],
    ["retail", ["EAN13", "EAN8", "EAN5", "EAN2", "UPC", "UPCE"]],
    ["other", ["ITF14", "ITF", "MSI", "MSI10", "MSI11", "pharmacode", "codabar"]]
];

/* ----- label backdrops: small SVG pictures drawn from a description ----- */
function svgUri(inner, defs) {
    return "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + LW + "' height='" + LH + "' viewBox='0 0 " + LW + " " + LH + "'>" + (defs || "") + inner + "</svg>");
}
const SCATTER = [[46, 34], [110, 64], [168, 30], [300, 22], [432, 30], [500, 60], [556, 36], [40, 300], [120, 332], [300, 338], [480, 332], [560, 302], [210, 336], [392, 330]];
function spark(x, y, r, c) { return "<path d='M" + x + " " + (y - r) + " L" + (x + r * 0.28) + " " + (y - r * 0.28) + " L" + (x + r) + " " + y + " L" + (x + r * 0.28) + " " + (y + r * 0.28) + " L" + x + " " + (y + r) + " L" + (x - r * 0.28) + " " + (y + r * 0.28) + " L" + (x - r) + " " + y + " L" + (x - r * 0.28) + " " + (y - r * 0.28) + " Z' fill='" + c + "'/>"; }
function rays(ox, oy, c) { let s = "<g stroke='" + c + "' stroke-width='6' opacity='.4'>"; for (let a = 0; a < 360; a += 24) s += "<line x1='" + ox + "' y1='" + oy + "' x2='" + Math.round(ox + Math.cos(a * Math.PI / 180) * 170) + "' y2='" + Math.round(oy + Math.sin(a * Math.PI / 180) * 170) + "'/>"; return s + "</g>"; }
function motif(m) {
    const type = m[0], c1 = m[1], c2 = m[2];
    let defs = "", s = "";
    switch (type) {
        case "dots": for (let x = 24; x < LW; x += 38) s += "<circle cx='" + x + "' cy='22' r='4' fill='" + c1 + "' opacity='.55'/><circle cx='" + x + "' cy='338' r='4' fill='" + c1 + "' opacity='.55'/>"; break;
        case "snow": SCATTER.forEach(function (p, i) { s += "<circle cx='" + p[0] + "' cy='" + p[1] + "' r='" + (3 + i % 3) + "' fill='" + c1 + "' opacity='.85'/>"; }); break;
        case "confetti": { const cols = Array.isArray(c1) ? c1 : [c1]; SCATTER.forEach(function (p, i) { s += "<rect x='" + p[0] + "' y='" + p[1] + "' width='11' height='5' rx='1' fill='" + cols[i % cols.length] + "' transform='rotate(" + ((i * 37) % 90 - 45) + " " + p[0] + " " + p[1] + ")'/>"; }); break; }
        case "sparkle": [[42, 42], [558, 42], [42, 318], [558, 318]].forEach(function (p) { s += spark(p[0], p[1], 11, c1); }); break;
        case "waves": s += "<path d='M0 300 Q150 270 300 300 T600 300 V360 H0 Z' fill='" + c1 + "' opacity='.9'/><path d='M0 322 Q150 294 300 322 T600 322 V360 H0 Z' fill='" + c1 + "' opacity='.45'/>"; break;
        case "leaves": [[38, 38, 0], [562, 38, 90], [38, 322, -90], [562, 322, 180]].forEach(function (p) { s += "<g transform='translate(" + p[0] + " " + p[1] + ") rotate(" + p[2] + ")'><path d='M0 0 C30 -6 44 12 26 34 C8 20 -6 8 0 0 Z' fill='" + c1 + "' opacity='.8'/></g>"; }); break;
        case "circuit": s += "<g stroke='" + c1 + "' stroke-width='2' fill='none' opacity='.7'><path d='M0 40 H120 V80 M600 60 H500 V20 M0 320 H90 V280 M600 300 H520 V340 M60 0 V60 M540 0 V50'/></g>"; [[120, 80], [500, 20], [90, 280], [520, 340], [60, 60], [540, 50]].forEach(function (p) { s += "<circle cx='" + p[0] + "' cy='" + p[1] + "' r='4' fill='" + c1 + "'/>"; }); break;
        case "burst": s += rays(0, 0, c1) + rays(LW, LH, c1); break;
        case "hazard": defs = "<pattern id='hz' width='34' height='26' patternUnits='userSpaceOnUse'><rect width='34' height='26' fill='" + c1 + "'/><path d='M-10 26 L18 0 M4 26 L32 0 M18 26 L46 0' stroke='" + c2 + "' stroke-width='9'/></pattern>"; s = "<rect width='" + LW + "' height='26' fill='url(#hz)'/><rect y='" + (LH - 26) + "' width='" + LW + "' height='26' fill='url(#hz)'/>"; break;
    }
    return { defs: defs, inner: s };
}
function makeBackdrop(cfg) {
    let defs = "", inner = "";
    if (Array.isArray(cfg.base)) {
        defs += "<linearGradient id='bg' x1='0' y1='0' x2='" + (cfg.base[2] ? "1" : "0") + "' y2='1'><stop offset='0' stop-color='" + cfg.base[0] + "'/><stop offset='1' stop-color='" + cfg.base[1] + "'/></linearGradient>";
        inner += "<rect width='" + LW + "' height='" + LH + "' fill='url(#bg)'/>";
    } else inner += "<rect width='" + LW + "' height='" + LH + "' fill='" + cfg.base + "'/>";
    if (cfg.band) inner += "<rect width='" + LW + "' height='30' fill='" + cfg.band + "'/><rect y='" + (LH - 30) + "' width='" + LW + "' height='30' fill='" + cfg.band + "'/>";
    if (cfg.motif) { const m = motif(cfg.motif); defs += m.defs; inner += m.inner; }
    if (cfg.frame) { const fw = cfg.fw || 3; inner += "<rect x='" + fw / 2 + "' y='" + fw / 2 + "' width='" + (LW - fw) + "' height='" + (LH - fw) + "' fill='none' stroke='" + cfg.frame + "' stroke-width='" + fw + "' rx='" + (cfg.rx || 0) + "'/>"; }
    return svgUri(inner, defs);
}
/* [group, [[id, English name, description], ...]] */
const BACKDROP_GROUPS = [
    ["print", [
        ["classic", "Classic white", { base: "#ffffff", frame: "#d3d6da", fw: 2, rx: 16 }],
        ["cream", "Cream framed", { base: "#faf8f2", frame: "#c9a24a", fw: 3, rx: 18, motif: ["sparkle", "#c9a24a"] }],
        ["kraft", "Kraft", { base: "#d8c3a0", motif: ["dots", "#8a6d3b"], frame: "#8a6d3b", fw: 4, rx: 8 }],
        ["graymin", "Gray minimal", { base: "#eef1f4", band: "#dbe0e6" }],
        ["hazard", "Industrial", { base: "#ffffff", motif: ["hazard", "#f4c20d", "#1a1a1a"] }]]],
    ["pastel", [
        ["pblue", "Pastel blue", { base: ["#e7f3ff", "#ffffff", false], motif: ["sparkle", "#90caf9"] }],
        ["pmint", "Pastel mint", { base: ["#e6fff2", "#ffffff", false], motif: ["dots", "#8fe3bd"] }],
        ["ppeach", "Pastel peach", { base: ["#fff0e6", "#ffffff", false], motif: ["confetti", ["#ffb59e", "#ffd6a5", "#f9a1bc"]] }],
        ["eco", "Eco / organic", { base: ["#eef4e5", "#ffffff", false], motif: ["leaves", "#6a994e"] }],
        ["sea", "Nautical", { base: ["#eaf4fb", "#ffffff", false], band: "#1b5e8c", motif: ["waves", "#1b5e8c"] }]]],
    ["holiday", [
        ["ny", "New Year", { base: ["#0b3d2e", "#0f5138", true], motif: ["snow", "#ffffff"], frame: "#e6b800", fw: 4, rx: 16 }],
        ["red", "Festive red", { base: "#b3122b", band: "#8f0f22", motif: ["snow", "#ffd966"] }],
        ["bday", "Birthday", { base: ["#ffffff", "#f3e8ff", false], motif: ["confetti", ["#ff6b6b", "#ffd166", "#4ecdc4", "#7c5cff"]] }],
        ["kids", "Kids bright", { base: "#fffdf5", motif: ["confetti", ["#ff5d8f", "#ffb703", "#48cae4", "#80ed99"]], frame: "#ffb703", fw: 3, rx: 18 }]]],
    ["business", [
        ["corp", "Corporate blue", { base: ["#0d3b66", "#1d6fb8", true], motif: ["sparkle", "#bcd8f2"] }],
        ["graphite", "Graphite", { base: ["#1b1e23", "#2b2f36", true], motif: ["sparkle", "#5bd1ff"] }],
        ["tech", "Tech circuit", { base: ["#08131f", "#0c1c2b", true], motif: ["circuit", "#1f9d8f"] }]]],
    ["style", [
        ["neon", "Neon", { base: "#0f1020", motif: ["burst", "#ff3ca6"], frame: "#3a2f6b", fw: 2, rx: 14 }],
        ["goldblack", "Gold on black", { base: "#111111", motif: ["sparkle", "#c8a24a"], frame: "#c8a24a", fw: 2, rx: 6 }],
        ["wine", "Wine", { base: ["#3d0a14", "#6b1120", true], frame: "#c8a24a", fw: 3, rx: 10 }]]]
];
const BACKDROPS = {};
BACKDROP_GROUPS.forEach(function (g) { g[1].forEach(function (b) { BACKDROPS[b[0]] = makeBackdrop(b[2]); }); });

/* ----- label sizes for printing and PDF (mm), and how many fit in a row ----- */
const PRESETS = {
    "58x40": { group: "roll", cols: 1, mm: [58, 40] }, "40x30": { group: "roll", cols: 2, mm: [40, 30] }, "30x20": { group: "roll", cols: 3, mm: [30, 20] },
    "avery-3x8": { group: "sheet", cols: 3, mm: [70, 37], sheet: "3×8 (24)" }, "avery-4x10": { group: "sheet", cols: 4, mm: [52, 30], sheet: "4×10 (40)" },
    "avery-2x7": { group: "sheet", cols: 2, mm: [99, 38], sheet: "2×7 (14)" }, "avery-5x13": { group: "sheet", cols: 5, mm: [38, 21], sheet: "5×13 (65)" }
};

const DEFAULTS = Object.freeze({
    format: "CODE128", mode: "single", data: "ABC-1234", batch: "", cols: 2,
    width: 2, height: 100, lineColor: "#000000", background: "#ffffff", transparent: false,
    fontSize: 20, margin: 10, displayValue: true,
    backdrop: "", backdropData: "", whiteCard: true, cardRadius: 14, cardPad: 16, cardBorderW: 0, cardBorderC: "#cccccc",
    title: "", price: "", logo: "", labelFamily: (textFontData.defaults && textFontData.defaults.family) || "", labelBold: false, labelItalic: false,
    preset: ""
});
const RANGES = { cols: [1, 4], width: [1, 6], height: [30, 200], fontSize: [10, 40], margin: [0, 40], cardRadius: [0, 40], cardPad: [4, 48], cardBorderW: [0, 8] };
const COLORS = ["lineColor", "background", "cardBorderC"];

function normalize(input) {
    const src = Object.assign({}, DEFAULTS, input || {});
    const o = {};
    Object.keys(DEFAULTS).forEach(function (k) {
        const d = DEFAULTS[k];
        let v = src[k];
        if (typeof d === "boolean") v = v === true || v === "true";
        else if (typeof d === "number") { v = Number(v); if (!isFinite(v)) v = d; if (RANGES[k]) v = Math.min(RANGES[k][1], Math.max(RANGES[k][0], v)); }
        else { v = v == null ? d : String(v); if (COLORS.indexOf(k) >= 0 && !/^#[0-9a-f]{6}$/i.test(v)) v = d; }
        o[k] = v;
    });
    if (!FORMATS[o.format]) o.format = DEFAULTS.format;
    if (o.mode !== "batch") o.mode = "single";
    if (o.backdrop && o.backdrop !== "__uploaded" && !BACKDROPS[o.backdrop]) o.backdrop = "";
    if (o.backdrop === "__uploaded" && !/^data:image\//.test(o.backdropData)) o.backdrop = "";
    if (o.preset && !PRESETS[o.preset]) o.preset = "";
    if (o.logo && !/^data:image\//.test(o.logo)) o.logo = "";
    return o;
}

/* ----- values ----- */
function isValid(s, value) {
    if (!value || !String(value).trim()) return false;
    let ok = false;
    try { JsBarcode(document.createElement("canvas"), String(value), { format: s.format, valid: function (x) { ok = x; } }); } catch (e) { return false; }
    return ok;
}
function batchValues(s) { return s.batch.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, MAX_VALUES); }
function values(s) { return s.mode === "single" ? (s.data.trim() ? [s.data] : []) : batchValues(s); }
function validValues(s) { return values(s).filter(function (v) { return isValid(s, v); }); }

function backdropSrc(s) { return s.backdrop === "__uploaded" ? s.backdropData : (BACKDROPS[s.backdrop] || ""); }
function hasBackdrop(s) { return !!backdropSrc(s); }
function hasLabel(s) { return !!(s.title.trim() || s.price.trim() || s.logo); }
/* The white card shows under the code on a backdrop (when on) and always on a label. */
function cardOn(s) { return (hasBackdrop(s) && s.whiteCard) || hasLabel(s); }
function isPicture(s) { return hasBackdrop(s) || hasLabel(s); }

function engineOptions(s, scale, background) {
    return {
        format: s.format, width: s.width * scale, height: s.height * scale, displayValue: s.displayValue,
        lineColor: s.lineColor, background: background, fontSize: s.fontSize * scale, margin: s.margin * scale, font: "monospace"
    };
}
function plainBackground(s) { return hasBackdrop(s) || s.transparent ? "transparent" : s.background; }

/* The bare code into an <svg> element (the preview). */
function drawSVG(s, value, svg) { JsBarcode(svg, String(value), engineOptions(s, 1, plainBackground(s))); return svg; }
function codeCanvas(s, value, scale, background) {
    const c = document.createElement("canvas");
    JsBarcode(c, String(value), engineOptions(s, scale, background));
    return c;
}

/* ----- the label picture ----- */
function loadImage(src) { return new Promise(function (res, rej) { const i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error("image did not load")); }; i.src = src; }); }
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawCover(ctx, img, W, H) { const ir = img.width / img.height, r = W / H; let dw, dh; if (ir > r) { dh = H; dw = H * ir; } else { dw = W; dh = W / ir; } ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh); }
function layout(s, bw, bh, W, H) {
    const pad = (s.cardPad / LW) * W, gap = 0.02 * H;
    const logoH = s.logo ? 0.15 * H : 0, titleH = s.title.trim() ? 0.085 * H : 0, priceH = s.price.trim() ? 0.11 * H : 0;
    const top = (logoH ? logoH + gap : 0) + (titleH ? titleH + gap : 0), bot = priceH ? gap + priceH : 0;
    const availW = W * 0.9 - 2 * pad, availH = (hasLabel(s) ? H * 0.82 : H * 0.78) - 2 * pad - top - bot;
    const k = Math.min(availW / bw, availH / bh), dw = bw * k, dh = bh * k;
    const cardW = (hasLabel(s) ? Math.max(dw, availW * 0.5) : dw) + 2 * pad, cardH = 2 * pad + top + dh + bot;
    const cardX = (W - cardW) / 2, cardY = (H - cardH) / 2;
    let y = cardY + pad; const logoY = y; if (logoH) y += logoH + gap; const titleY = y; if (titleH) y += titleH + gap; const codeY = y; y += dh;
    return { pad: pad, logoH: logoH, titleH: titleH, priceH: priceH, dw: dw, dh: dh, cardW: cardW, cardH: cardH, cardX: cardX, cardY: cardY, codeX: (W - dw) / 2, codeY: codeY, logoY: logoY, titleY: titleY, priceY: y + (priceH ? gap : 0) };
}
/* The real font name for the label text (font-forge), or the system font. */
async function labelFont(s) {
    if (!s.labelFamily) return SYSTEM_FONT;
    try { const name = await textFontData.useFamily(s.labelFamily, { bold: s.labelBold, italic: s.labelItalic }); return '"' + name + '"'; }
    catch (e) { return SYSTEM_FONT; }
}
function fitFont(ctx, text, maxW, base, weight, family) {
    let fs = base;
    ctx.font = weight + " " + fs + "px " + family;
    while (fs > 8 && ctx.measureText(text).width > maxW) { fs--; ctx.font = weight + " " + fs + "px " + family; }
    return fs;
}
/* The finished picture of one value: the bare code, or the label.
   print: true puts it on white (the way it is printed). */
async function canvasFor(s, value, opts) {
    opts = opts || {};
    const scale = opts.scale || 3, print = !!opts.print;
    if (!isPicture(s)) return codeCanvas(s, value, scale, print ? "#ffffff" : (s.transparent ? "#00000000" : s.background));
    const W = LW * scale, H = LH * scale, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const bg = backdropSrc(s);
    if (print && hasLabel(s)) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); }
    else if (bg) drawCover(ctx, await loadImage(bg), W, H);
    if (print && !hasLabel(s)) return codeCanvas(s, value, scale, "#ffffff");
    const code = codeCanvas(s, value, scale, "#00000000");
    const g = layout(s, code.width, code.height, W, H);
    if (cardOn(s)) {
        roundRect(ctx, g.cardX, g.cardY, g.cardW, g.cardH, s.cardRadius * scale); ctx.fillStyle = "#fff"; ctx.fill();
        if (s.cardBorderW > 0) { ctx.lineWidth = s.cardBorderW * scale; ctx.strokeStyle = s.cardBorderC; ctx.stroke(); }
    }
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    const innerW = g.cardW - 2 * g.pad, family = await labelFont(s);
    // a font-forge family is already the real bold / italic cut; the system font gets them from CSS
    const sys = s.labelFamily ? "" : (s.labelItalic ? "italic " : ""), titleW = s.labelFamily ? "" : sys + (s.labelBold ? "700 " : "600 "), priceW = s.labelFamily ? "" : sys + "700 ";
    if (s.logo) { const li = await loadImage(s.logo); const k = Math.min(innerW / li.width, g.logoH / li.height); ctx.drawImage(li, (W - li.width * k) / 2, g.logoY + (g.logoH - li.height * k) / 2, li.width * k, li.height * k); }
    if (g.titleH) { const t = s.title.trim(), fs = fitFont(ctx, t, innerW, g.titleH * 0.82, titleW, family); ctx.fillStyle = "#111111"; ctx.fillText(t, W / 2, g.titleY + (g.titleH - fs) / 2); }
    ctx.drawImage(code, g.codeX, g.codeY, g.dw, g.dh);
    if (g.priceH) { const t = s.price.trim(), fs = fitFont(ctx, t, innerW, g.priceH * 0.82, priceW, family); ctx.fillStyle = "#111111"; ctx.fillText(t, W / 2, g.priceY + (g.priceH - fs) / 2); }
    return c;
}
function esc(t) { return String(t).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
/* The same picture as SVG text (the label font is referenced by name, not embedded). */
function svgFor(s, value) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    drawSVG(s, value, el);
    el.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const head = '<?xml version="1.0" encoding="UTF-8"?>\n';
    if (!isPicture(s)) return head + el.outerHTML;
    const bw = parseFloat(el.getAttribute("width")) || 300, bh = parseFloat(el.getAttribute("height")) || 150;
    const g = layout(s, bw, bh, LW, LH), bg = backdropSrc(s), innerW = g.cardW - 2 * g.pad;
    const family = s.labelFamily ? "'" + esc(s.labelFamily) + "', " + SYSTEM_FONT : SYSTEM_FONT;
    const style = (s.labelBold || !s.labelFamily ? " font-weight='700'" : "") + (s.labelItalic ? " font-style='italic'" : "");
    let out = "<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' width='" + LW + "' height='" + LH + "' viewBox='0 0 " + LW + " " + LH + "'>";
    if (bg) out += "<image href='" + bg + "' xlink:href='" + bg + "' x='0' y='0' width='" + LW + "' height='" + LH + "' preserveAspectRatio='xMidYMid slice'/>";
    if (cardOn(s)) out += "<rect x='" + g.cardX + "' y='" + g.cardY + "' width='" + g.cardW + "' height='" + g.cardH + "' rx='" + s.cardRadius + "' fill='#fff'" + (s.cardBorderW > 0 ? " stroke='" + s.cardBorderC + "' stroke-width='" + s.cardBorderW + "'" : "") + "/>";
    if (s.logo) out += "<image href='" + s.logo + "' xlink:href='" + s.logo + "' x='" + (LW - innerW) / 2 + "' y='" + g.logoY + "' width='" + innerW + "' height='" + g.logoH + "' preserveAspectRatio='xMidYMid meet'/>";
    [[s.title.trim(), g.titleH, g.titleY, 0.8], [s.price.trim(), g.priceH, g.priceY, 0.82]].forEach(function (p) {
        if (!p[1]) return;
        const fs = Math.min(p[1] * 0.82, innerW / Math.max(p[0].length * 0.6, 1));
        const fit = p[0].length * fs * 0.6 > innerW ? " textLength='" + innerW + "' lengthAdjust='spacingAndGlyphs'" : "";
        out += "<text x='" + LW / 2 + "' y='" + (p[2] + p[1] * p[3]) + "' text-anchor='middle' font-family=\"" + family + "\"" + style + " font-size='" + fs + "' fill='#111'" + fit + ">" + esc(p[0]) + "</text>";
    });
    out += "<svg x='" + g.codeX + "' y='" + g.codeY + "' width='" + g.dw + "' height='" + g.dh + "' viewBox='0 0 " + bw + " " + bh + "'>" + el.innerHTML + "</svg></svg>";
    return head + out;
}

/* ----- files ----- */
const MIME = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };
function safe(v) { return (String(v || "") || "barcode").replace(/[^\w\-]+/g, "_").slice(0, 40) || "barcode"; }
function fileName(s, value, ext) { return s.format + "_" + safe(value) + "." + ext; }
function seqName(i, value, ext) { return String(i + 1).padStart(3, "0") + "_" + safe(value) + "." + ext; }
function flattenWhite(c) { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const x = o.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; }
function canvasBlob(c, mime) { return new Promise(function (res, rej) { c.toBlob(function (b) { if (b && b.type === mime) res(b); else rej(new Error("the browser could not create " + mime)); }, mime, 0.95); }); }
async function imageBlob(s, value, ext) {
    let c = await canvasFor(s, value);
    if (ext === "jpeg") c = flattenWhite(c);
    return canvasBlob(c, MIME[ext]);
}
function svgBlob(s, value) { return new Blob([svgFor(s, value)], { type: "image/svg+xml" }); }
function needValues(s) { const v = validValues(s); if (!v.length) throw new Error("no valid values"); return v; }
async function zipOf(list, name) { const zip = new JSZip(); list.forEach(function (f) { zip.file(f.name, f.blob); }); return { name: name, blob: await zip.generateAsync({ type: "blob" }), count: list.length }; }

/* A ready file: { name, blob, count }. Images and SVG of several values come in one ZIP;
   "zip" is PNG files in a ZIP; "pdf" lays the values out on A4 (by preset or columns);
   "html" is one page with all the pictures (opts.title, opts.lang). */
async function exportFile(s, kind, opts) {
    s = normalize(s); opts = opts || {};
    const vals = needValues(s);
    if (MIME[kind]) {
        if (vals.length === 1) return { name: fileName(s, vals[0], kind), blob: await imageBlob(s, vals[0], kind), count: 1 };
        const list = []; for (let i = 0; i < vals.length; i++) list.push({ name: seqName(i, vals[i], kind), blob: await imageBlob(s, vals[i], kind) });
        return zipOf(list, "barcodes_" + kind + ".zip");
    }
    if (kind === "svg") {
        if (vals.length === 1) return { name: fileName(s, vals[0], "svg"), blob: svgBlob(s, vals[0]), count: 1 };
        return zipOf(vals.map(function (v, i) { return { name: seqName(i, v, "svg"), blob: svgBlob(s, v) }; }), "barcodes_svg.zip");
    }
    if (kind === "zip") {
        const list = []; for (let i = 0; i < vals.length; i++) list.push({ name: seqName(i, vals[i], "png"), blob: await imageBlob(s, vals[i], "png") });
        return zipOf(list, "barcodes_png.zip");
    }
    if (kind === "pdf") {
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        const pageW = 210, pageH = 297, m = 12, gap = 8, P = PRESETS[s.preset];
        const cols = P ? P.cols : (s.mode === "batch" ? s.cols : 1);
        const slotW = P ? P.mm[0] : (pageW - 2 * m - (cols - 1) * gap) / cols;
        let col = 0, y = m, rowH = 0;
        for (let i = 0; i < vals.length; i++) {
            const c = flattenWhite(await canvasFor(s, vals[i])), ratio = c.height / c.width;
            let dw = slotW, dh = slotW * ratio, slotH;
            if (P) { slotH = P.mm[1]; if (dh > slotH - 2) { dh = slotH - 2; dw = dh / ratio; } } else slotH = dh;
            if (col === 0 && y + slotH > pageH - m) { pdf.addPage(); y = m; rowH = 0; }
            pdf.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", m + col * (slotW + gap) + (slotW - dw) / 2, y + (slotH - dh) / 2, dw, dh);
            rowH = Math.max(rowH, slotH); col++;
            if (col >= cols) { col = 0; y += rowH + gap; rowH = 0; }
        }
        return { name: s.mode === "batch" ? "barcodes.pdf" : fileName(s, vals[0], "pdf"), blob: pdf.output("blob"), count: vals.length };
    }
    if (kind === "html") {
        const cols = s.mode === "batch" ? s.cols : 1, title = esc(opts.title || "Barcodes"), lang = esc(opts.lang || "en");
        let cells = "";
        for (const v of vals) { const c = await canvasFor(s, v); cells += '<figure><img src="' + c.toDataURL("image/png") + '" alt="' + esc(v) + '"><figcaption>' + esc(v) + "</figcaption></figure>"; }
        const doc = '<!doctype html><html lang="' + lang + '" dir="' + (/^(ar|he|fa)$/.test(opts.lang || "") ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + "</title><style>body{font-family:system-ui,Arial,sans-serif;margin:24px;background:#fff;color:#111}.g{display:grid;gap:16px;grid-template-columns:repeat(" + cols + ",1fr)}figure{margin:0;padding:12px;border:1px solid #ddd;border-radius:8px;text-align:center;background:#fff}img{max-width:100%}figcaption{margin-top:6px;font:13px monospace;color:#444}@media print{figure{break-inside:avoid}}</style></head><body><h1>" + title + " — " + vals.length + '</h1><div class="g">' + cells + "</div></body></html>";
        return { name: "barcodes.html", blob: new Blob([doc], { type: "text/html" }), count: vals.length };
    }
    throw new Error("unknown export: " + kind);
}

/* A print-ready page body: { cols, cellMm, html } with the values on white. */
async function printLayout(s) {
    s = normalize(s);
    const vals = needValues(s), P = PRESETS[s.preset], cols = P ? P.cols : (s.mode === "batch" ? s.cols : 1);
    const cell = P ? "width:" + P.mm[0] + "mm;" : "", img = P ? "max-height:" + Math.max(P.mm[1] - 6, 8) + "mm;width:auto;" : "max-width:100%;";
    let html = "";
    for (const v of vals) { const c = await canvasFor(s, v, { print: true }); html += '<div class="bc-p-cell" style="' + cell + '"><img style="' + img + '" src="' + c.toDataURL("image/png") + '" alt=""><div class="bc-p-caption">' + esc(v) + "</div></div>"; }
    return { cols: cols, colWidth: P ? P.mm[0] + "mm" : "1fr", html: html, count: vals.length };
}

/* ----- lists ----- */
function autonumber(o) {
    o = o || {};
    const start = parseInt(o.start, 10) || 0, count = Math.min(Math.max(parseInt(o.count, 10) || 1, 1), MAX_VALUES);
    const step = parseInt(o.step, 10) || 1, pad = Math.min(Math.max(parseInt(o.pad, 10) || 0, 0), 12), out = [];
    for (let i = 0; i < count; i++) { let n = String(start + i * step); if (pad > 0) n = n.padStart(pad, "0"); out.push((o.prefix || "") + n + (o.suffix || "")); }
    return out;
}
/* The first column of a CSV / TXT file (separators , ; or tab). */
function csvValues(text) { return String(text).split(/\r?\n/).map(function (r) { return r.split(/[,;\t]/)[0].trim().replace(/^"(.*)"$/, "$1"); }).filter(Boolean).filter(function (v, i) { return !(i === 0 && v.toLowerCase() === "value"); }).slice(0, MAX_VALUES); }
function toCsv(vals) { return "value\n" + vals.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join("\n"); }

/* ----- contrast (WCAG ratio) ----- */
function luminance(hex) {
    const c = String(hex || "#000000").replace("#", "");
    if (c.length < 6) return 0;
    const f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(parseInt(c.substr(0, 2), 16)) + 0.7152 * f(parseInt(c.substr(2, 2), 16)) + 0.0722 * f(parseInt(c.substr(4, 2), 16));
}
function contrastRatio(a, b) { const L1 = luminance(a), L2 = luminance(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); }
/* Lines against what is really behind them: the white card, or the background color. */
function contrastOk(s) { const bg = isPicture(s) || s.transparent ? "#ffffff" : s.background; return contrastRatio(s.lineColor, bg) >= 2.5; }

const BarcodeGenerator = {
    APP, LW, LH, FORMATS, FORMAT_GROUPS, BACKDROP_GROUPS, BACKDROPS, PRESETS, DEFAULTS, MAX_VALUES,
    normalize, isValid, values, validValues, backdropSrc, hasBackdrop, hasLabel, cardOn, isPicture,
    drawSVG, canvasFor, svgFor, exportFile, printLayout, fileName, autonumber, csvValues, toCsv, contrastRatio, contrastOk,
    listNamedColors, namedColorTexts, findNamedColor, textFontData
};
export default BarcodeGenerator;
export {
    APP, LW, LH, FORMATS, FORMAT_GROUPS, BACKDROP_GROUPS, BACKDROPS, PRESETS, DEFAULTS, MAX_VALUES,
    normalize, isValid, values, validValues, backdropSrc, hasBackdrop, hasLabel, cardOn, isPicture,
    drawSVG, canvasFor, svgFor, exportFile, printLayout, fileName, autonumber, csvValues, toCsv, contrastRatio, contrastOk,
    listNamedColors, namedColorTexts, findNamedColor, textFontData
};
