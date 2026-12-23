/*!
 * barcode-generator_ui — the Barcode-Generator PAGE: binds the markup of
 * barcode-generator.html to barcode-generator.js (type, one code or a batch,
 * auto-numbering, CSV, look, backdrops, the white card, the label with a title
 * in the site's text + font block, price and logo, print / PDF sizes, preview
 * and zoom, downloads, print, copy, undo/redo, journal, project import/export,
 * interface language).
 *
 *   init({ lang, mount }) -> Promise<App-Kit app>      mount: where the app goes when the page does not hold it yet   (texts, intro, help, journal, undo/redo, project, autosave, shortcuts: App-Kit)
 *
 * Settings are form fields with data-key="<state key>"; the module's flat state
 * (BarcodeGenerator.DEFAULTS) is the single source of truth. Color fields are the
 * site's shared color picker (ImageMagick names via image-forge.js), the title is
 * the shared text + font block (fonts via font-forge.js).
 *
 * License: MIT.
 */
import { Modal } from "bootstrap";
import { createApp } from "@openlibsdev/app-kit";
import { state as setState } from "@openlibsdev/app-kit/shared/tpl.js";   // the look of a state, as the template says (data-ol-states)
import JSZip from "jszip";
import { autoEnhance } from "@openlibsdev/app-kit/shared/color-picker.js";
import { mountSaveBlock, mountBackground, openImageFile, saveFile } from "@openlibsdev/image-forge/ui";
import { mountTextFont } from "@openlibsdev/app-kit/shared/text-font.js";
import BarcodeGenerator, { APP } from "./barcode-generator.js";

const $ = (id) => document.getElementById(id);
const B = BarcodeGenerator;
let state = B.normalize({});
let snapTimer = null, quiet = false, app = null;   // App-Kit: texts, intro, help, journal, undo/redo, project, autosave
let block = null, renderSeq = 0, shownFormat = null;

function injectOwnCss() {
    if (document.querySelector('link[href$="barcode-generator.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("./barcode-generator.css", import.meta.url).href;
    document.head.appendChild(link);
}
function t(key, params) { return app ? app.t(key, params) : key; }
function errText(e) { return e && e.message ? e.message : String(e); }

/* ----- journal and status ----- */
/* the journal window is shared by every module: src/app-kit/app-kit.js (createJournal) (filter, copy, clear, 29 languages) */
function log(type, msg) { if (app) app.log(type, msg); }
function status(kind, msg) {
    const el = $("bcStatus");
    setState(el, msg ? kind : "off");
    el.textContent = msg || "";
}

/* ----- the selects: the template's lists ({formats}, {backdrops}, {presets}), from the module's data ----- */
function buildFormats() {
    const sel = $("format"), items = [];
    B.FORMAT_GROUPS.forEach(function (g) { g[1].forEach(function (id) { items.push({ value: id, text: B.FORMATS[id].label, group: t("grp." + g[0]) }); }); });
    app.refill(sel, { formats: items });
    sel.value = state.format;
}
function backdropName(id, english) { const k = "bg." + id, d = app ? app.texts() : {}; return d[k] || english; }
function buildBackdrops() {
    const sel = $("backdrop"), items = [];
    B.BACKDROP_GROUPS.forEach(function (g) {
        const group = t("g." + (g[0] === "business" ? "biz" : g[0]));
        g[1].forEach(function (b) { items.push({ value: b[0], text: backdropName(b[0], b[1]), group: group }); });
    });
    app.refill(sel, { uploaded: state.backdropData ? [{ value: "__uploaded", text: t("opt.uploaded") }] : [], backdrops: items });
    sel.value = state.backdrop;
}
function buildPresets() {
    const sel = $("preset"), items = [];
    [["roll", "pg.roll"], ["sheet", "pg.sheet"]].forEach(function (g) {
        Object.keys(B.PRESETS).forEach(function (id) {
            const p = B.PRESETS[id];
            if (p.group !== g[0]) return;
            items.push({ value: id, group: t(g[1]), text: p.group === "roll" ? p.mm[0] + " × " + p.mm[1] + " — " + p.cols + " " + t("perRow") : "A4: " + p.sheet + ", " + p.mm[0] + "×" + p.mm[1] });
        });
    });
    app.refill(sel, { presets: items });
    sel.value = state.preset;
}
function buildSelects() { if (app) { buildFormats(); buildBackdrops(); buildPresets(); } }

/* ----- state <-> fields ----- */
/* the code's own background through the shared "Background" block (mountBackground, image-forge_ui.js): none or a color */
let bgBlock = null;
function codeBackground() { return state.transparent ? { type: "transparent" } : { type: "color", color: state.background }; }
function fromBackground(bg) { return bg.type === "transparent" ? { transparent: true } : { transparent: false, background: bg.color }; }
function fields() { return document.querySelectorAll("[data-key]"); }
function readFields() {
    const next = Object.assign({}, state);
    fields().forEach(function (el) { next[el.dataset.key] = el.type === "checkbox" ? el.checked : el.value; });
    return B.normalize(next);
}
function writeFields() {
    shownFormat = state.format;
    fields().forEach(function (el) {
        const v = state[el.dataset.key];
        if (el.type === "checkbox") el.checked = !!v;
        else if (String(el.value) !== String(v)) el.value = String(v);
    });
    if ($("backdrop").value !== state.backdrop) buildBackdrops();
    if (bgBlock) bgBlock.set(codeBackground());
    if (block) block.setState({ text: state.title, family: state.labelFamily, bold: state.labelBold, italic: state.labelItalic });
    $("logoClearBtn").disabled = !state.logo;
}
function updateDependent() {
    document.querySelectorAll('input[type="range"][data-key]').forEach(function (el) { const o = $(el.id + "Out"); if (o) o.textContent = el.value; });
    const single = state.mode === "single", bd = B.hasBackdrop(state), card = B.cardOn(state);
    $("tabSingle").classList.toggle("active", single); $("tabBatch").classList.toggle("active", !single);
    $("singleWrap").classList.toggle("d-none", !single); $("batchWrap").classList.toggle("d-none", single);
    $("formatHint").textContent = t("hint." + state.format);
    $("batch").placeholder = B.FORMATS[state.format].bex.join("\n");
    $("bgFieldset").disabled = bd;
    $("whiteCard").disabled = !bd;
    ["cardRadius", "cardPad", "cardBorderW", "cardBorderC"].forEach(function (k) { $(k).disabled = !card; });
    $("contrastWarn").classList.toggle("d-none", B.contrastOk(state));
}

/* ----- preview ----- */
async function render() {
    const seq = ++renderSeq;
    updateDependent();
    const single = state.mode === "single";
    $("stage").classList.toggle("d-none", !single);
    $("batchGrid").classList.toggle("d-none", single);
    $("okBadge").classList.add("d-none");
    if (single) {
        const v = state.data, svg = $("barcode"), img = $("pictureImg");
        if (!v.trim()) { svg.innerHTML = ""; img.classList.add("d-none"); status("info", t("msg.enter")); return; }
        if (!B.isValid(state, v)) { svg.innerHTML = ""; img.classList.add("d-none"); status("warning", t("msg.invalid") + " " + t("hint." + state.format)); return; }
        $("okBadge").classList.remove("d-none"); status();
        if (B.isPicture(state)) {
            const c = await B.canvasFor(state, v, { scale: 2 });
            if (seq !== renderSeq) return;
            svg.innerHTML = ""; $("codeBox").classList.add("d-none");
            img.src = c.toDataURL("image/png"); img.classList.remove("d-none");
        } else {
            img.classList.add("d-none"); $("codeBox").classList.remove("d-none");
            try { B.drawSVG(state, v, svg); } catch (e) { status("danger", t("logError", { msg: errText(e) })); }
        }
        return;
    }
    const vals = B.values(state), grid = $("batchGrid");
    $("batchCount").textContent = vals.length + " " + t("msg.count");
    grid.style.setProperty("--bc-cols", state.cols);
    if (!vals.length) { grid.innerHTML = ""; status("info", t("msg.enter")); return; }
    const cells = []; let any = false;
    for (const v of vals) {
        let cell;
        if (B.isValid(state, v)) {
            any = true;
            cell = app.piece("batch-cell"); cell.dataset.value = v;   // the template's pieces: their look is there
            const im = cell.querySelector("img"); im.alt = v; im.src = (await B.canvasFor(state, v, { scale: 1 })).toDataURL("image/png");
            if (seq !== renderSeq) return;
        } else { cell = app.piece("batch-bad"); cell.textContent = "✗ " + v; }
        cells.push(cell);
    }
    if (seq !== renderSeq) return;
    grid.replaceChildren.apply(grid, cells);
    if (any) status(); else status("warning", t("msg.batchvalid"));
}

/* ----- undo steps: a change becomes one step after a short pause (App-Kit keeps the history) ----- */
function snapshot() { clearTimeout(snapTimer); snapTimer = null; if (app) app.commit(); }
function scheduleSnapshot() { if (quiet) return; clearTimeout(snapTimer); snapTimer = setTimeout(snapshot, 450); }
function applyState(next, record) {
    quiet = true;
    state = B.normalize(next);
    writeFields();
    quiet = false;
    render();
    if (record) snapshot();
}
function update(patch) { state = B.normalize(Object.assign({}, state, patch)); render(); scheduleSnapshot(); }

/* ----- files ----- */
function readFile(file, asText) {
    return new Promise(function (res, rej) { const r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; if (asText) r.readAsText(file); else r.readAsDataURL(file); });
}
function noValues() { log("error", t("msg.novalid")); status("danger", t("msg.novalid")); }
async function exportKind(kind) {
    if (!B.validValues(state).length) return noValues();
    try {
        const f = await B.exportFile(state, kind, { title: t("title"), lang: app.lang() });
        saveFile(f.blob, f.name);
        log("action", t("logFile", { name: f.name }) + (f.count > 1 && /\.zip$/.test(f.name) ? " — " + f.count + " " + t("msg.zip") : ""));
    } catch (e) { log("error", t("logError", { msg: errText(e) })); }
}
/* Saving the picture of the (first) code: the shared "Processing and saving" block (mountSaveBlock in image-forge_ui.js; image-forge
   is its model), mounted when the Export window first opens. SVG (vector) is the library's own SVG. */
let saveBlock = null, saveNatural = null;
/* The batch: the block's Download saves every code in the chosen format (with the block's processing and background)
   as one ZIP; one code (single mode) is saved by the block as usual. SVG (vector) is each code's own SVG. */
async function downloadBatch(st) {
    if (state.mode !== "batch") return false;
    const vals = B.validValues(state);
    if (!vals.length) { noValues(); return null; }
    const fmt = String(st.format).toLowerCase(), zip = new JSZip();
    for (let i = 0; i < vals.length; i++) {
        const v = vals[i], num = String(i + 1).padStart(3, "0") + "_";
        if (fmt === "svg") { zip.file(num + B.fileName(state, v, "svg"), B.svgFor(state, v)); continue; }
        const r = await saveBlock.encode(await B.canvasFor(state, v));
        zip.file(num + B.fileName(state, v, r.ext), r.blob);
    }
    const name = (String(st.name).trim() || "barcodes") + ".zip", blob = await zip.generateAsync({ type: "blob" });
    saveFile(blob, name);
    log("action", t("logBatchZip", { n: vals.length, name: name }));
    return null;
}
async function firstCanvas(size) {
    const v = B.validValues(state)[0];
    if (!v) { noValues(); throw new Error(t("msg.novalid")); }
    if (!size) return B.canvasFor(state, v);
    const one = await B.canvasFor(state, v, { scale: 1 });
    const pick = size.fit === "contain" || size.fit === "inside" ? Math.min : Math.max;   // the block makes it exactly that size
    return B.canvasFor(state, v, { scale: Math.max(1, pick(size.width / one.width, size.height / one.height)) });
}
async function ensureSaveBlock() {
    const v = B.validValues(state)[0];
    if (v) { const c = await B.canvasFor(state, v); saveNatural = { width: c.width, height: c.height }; }
    if (saveBlock) { saveBlock.refresh(); return saveBlock; }
    saveBlock = await mountSaveBlock($("saveBlock"), {
        render: firstCanvas,
        naturalSize: function () { return saveNatural; },
        vector: { svg: async function () { const v = B.validValues(state)[0]; if (!v) { noValues(); throw new Error(t("msg.novalid")); } return B.svgFor(state, v); } },
        name: function () { if (state.mode === "batch") return "barcodes"; const v = B.validValues(state)[0]; return v ? B.fileName(state, v, "x").replace(/\.x$/, "") : "barcode"; },
        download: downloadBatch,
        // the code's own background: the block's Background is the same one as in the settings
        background: {
            types: ["transparent", "color"], presets: false,
            get: codeBackground,
            set: function (bg, final) { update(fromBackground(bg)); if (bgBlock) bgBlock.set(bg); if (final) log("action", t("lbl.bg")); }
        },
        log: function (level, msg) { log(level === "ok" ? "action" : level, msg); }
    });
    return saveBlock;
}
async function printAll() {
    if (!B.validValues(state).length) return noValues();
    const p = await B.printLayout(state), area = $("bcPrintArea");
    area.style.setProperty("--bc-pcols", p.cols); area.style.setProperty("--bc-pcol", p.colWidth);
    const grid = app.piece("print-grid");
    grid.innerHTML = p.html;   // the library's print layout (its codes)
    area.replaceChildren(grid);
    log("action", t("j.print") + ": " + p.count + " " + t("item"));
    window.print();
}
async function copy(what) {
    const v = B.validValues(state)[0];
    if (!v) return noValues();
    try {
        if (what === "png") {
            const c = await B.canvasFor(state, v);
            const blob = await new Promise(function (r) { c.toBlob(r, "image/png"); });
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        } else if (what === "svg") await navigator.clipboard.writeText(B.svgFor(state, v));
        else {
            const url = (await B.canvasFor(state, v)).toDataURL("image/png");
            await navigator.clipboard.writeText(what === "data" ? url : '<img src="' + url + '" alt="' + v.replace(/"/g, "&quot;") + '">');
        }
        log("action", t("logCopy", { what: t("cp." + what) }));
    } catch (e) { log("error", t("msg.copyfail")); }
}
function FORMAT_OK(f) { return !!B.FORMATS[f]; }
/* A project saved by the original page at openlibs.dev (barcode-project.json, "v": 1). */
function fromOriginal(o) {
    return {
        format: o.format, mode: o.mode, data: o.data, batch: o.batch, cols: o.cols, width: o.width, height: o.height,
        lineColor: o.lineColor, background: o.background, fontSize: o.fontSize, margin: o.margin, displayValue: o.displayValue,
        transparent: o.transparent, backdrop: o.backdrop, backdropData: o.backdropSrc || "", whiteCard: o.whiteCard,
        cardRadius: o.cardRadius, cardPad: o.cardPad, cardBorderW: o.cardBorderW, cardBorderC: o.cardBorderC,
        title: o.title, price: o.price, logo: o.logo || "", preset: o.preset
    };
}
/* the original page's project form opens too (the app's own project files App-Kit reads itself) */
function parseProject(data) { return data && data.format && FORMAT_OK(data.format) ? fromOriginal(data) : null; }

/* ----- zoom ----- */
async function zoom(value) {
    const c = await B.canvasFor(state, value);
    $("zoomImg").src = c.toDataURL("image/png");
    $("zoomInfo").textContent = t("fs.format") + ": " + B.FORMATS[state.format].label + " · " + t("fs.value") + ": " + value + " · " + t("fs.size") + ": " + c.width + "×" + c.height + " px";
    Modal.getOrCreateInstance($("zoomModal")).show();
}

/* ----- texts the page sets itself (App-Kit fills data-i18n / data-i18n-title) ----- */
function ownTexts() {
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) { if (el.textContent.trim() || el.id === "labelBox") el.removeAttribute("aria-label"); else el.setAttribute("aria-label", t(el.getAttribute("data-i18n-title"))); });   // a name only for an icon button: visible text names the rest
    const ta = block && block.root.querySelector(".tf-text");
    if (ta) ta.placeholder = t("ph.title");
    buildSelects();
    updateDependent();
    if (app) render();
}

/* ----- wiring ----- */
function wire() {
    fields().forEach(function (el) {
        el.addEventListener("input", function () { state = readFields(); render(); scheduleSnapshot(); });
        el.addEventListener("change", function () {
            state = readFields();
            // a new barcode type gets a fitting example (compared with the type shown last, since "input" may have run first)
            if (el.id === "format" && state.format !== shownFormat) {
                state.data = B.FORMATS[state.format].ex; writeFields();
                log("action", t("logFormat", { name: B.FORMATS[state.format].label }));
            }
            shownFormat = state.format;
            render(); snapshot();
        });
    });
    $("tabSingle").addEventListener("click", function () { update({ mode: "single" }); });
    $("tabBatch").addEventListener("click", function () { update({ mode: "batch" }); });
    $("backdrop").addEventListener("change", function () {
        const v = this.value;
        if (v === "__upload") { this.value = state.backdrop; $("backdropFile").click(); return; }
        update({ backdrop: v }); snapshot();
        if (v) log("action", t("logBackdrop", { name: this.options[this.selectedIndex].textContent }));
    });
    $("backdropFile").addEventListener("change", async function () {
        const f = this.files && this.files[0]; if (!f) return;
        this.value = ""; let url; try { url = await openImageFile(f); } catch (e) { log("error", f.name + ": " + errText(e)); return; }   // any image format (ImageMagick)
        state = B.normalize(Object.assign({}, state, { backdrop: "__uploaded", backdropData: url }));
        buildBackdrops(); render(); snapshot(); log("action", t("logBackdrop", { name: f.name }));
    });
    $("logoBtn").addEventListener("click", function () { $("logoFile").click(); });
    $("logoFile").addEventListener("change", async function () {
        const f = this.files && this.files[0]; if (!f) return;
        this.value = ""; let url; try { url = await openImageFile(f); } catch (e) { log("error", f.name + ": " + errText(e)); return; }   // any image format (ImageMagick)
        update({ logo: url }); $("logoClearBtn").disabled = false; snapshot(); log("action", t("logLogo", { name: f.name }));
    });
    $("logoClearBtn").addEventListener("click", function () { update({ logo: "" }); this.disabled = true; snapshot(); log("action", t("logLogoRemoved")); });
    $("anGenBtn").addEventListener("click", function () {
        const lines = B.autonumber({ prefix: $("anPrefix").value, suffix: $("anSuffix").value, start: $("anStart").value, count: $("anCount").value, step: $("anStep").value, pad: $("anPad").value });
        const txt = lines.join("\n");
        applyState(Object.assign({}, state, { mode: "batch", batch: $("anAppend").checked && state.batch.trim() ? state.batch.replace(/\s+$/, "") + "\n" + txt : txt }), true);
        log("action", t("j.autonum") + ": " + lines.length + " " + t("item"));
    });
    $("importCsvBtn").addEventListener("click", function () { $("csvFile").click(); });
    $("csvFile").addEventListener("change", async function () {
        const f = this.files && this.files[0]; if (!f) return;
        const rows = B.csvValues(await readFile(f, true)); this.value = "";
        // a header row ("code", "SKU", "EAN" ...): the first row is not a code of this type while the next one is
        // (or, for types that take any text such as CODE 128: a word above a column of numbers)
        const word = /[^\d\s-]/.test(rows[0] || ""), numbers = rows.length > 2 && rows.slice(1).every(function (r) { return /^[\d\s-]+$/.test(r); });
        if (rows.length > 1 && word && ((!B.isValid(state, rows[0]) && B.isValid(state, rows[1])) || numbers)) rows.shift();
        applyState(Object.assign({}, state, { mode: "batch", batch: rows.join("\n") }), true);
        log("action", t("j.csvimp") + ": " + rows.length + " " + t("item"));
    });
    $("exportCsvBtn").addEventListener("click", function () {
        const vals = B.values(state); if (!vals.length) return noValues();
        saveFile(new Blob([B.toCsv(vals)], { type: "text/csv" }), "values.csv");
        log("action", t("j.csvexp") + ": " + vals.length + " " + t("item"));
    });
    $("labelBox").addEventListener("click", function () { if (state.mode === "single" && B.isValid(state, state.data)) zoom(state.data); });
    $("labelBox").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.click(); } });   // a button for the keyboard too
    $("batchGrid").addEventListener("click", function (e) { const cell = e.target.closest("[data-value]"); if (cell) zoom(cell.dataset.value); });
    document.querySelectorAll("[data-export]").forEach(function (b) { b.addEventListener("click", function () { exportKind(b.dataset.export); }); });
    $("exportModal").addEventListener("show.bs.modal", function () { ensureSaveBlock(); });
    document.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copy(b.dataset.copy); }); });
    $("printBtn").addEventListener("click", printAll);
    // this app's own shortcut (the common ones come from App-Kit): Ctrl+P prints every code
    document.addEventListener("keydown", function (e) {
        if (!(e.ctrlKey || e.metaKey) || e.code !== "KeyP" || document.querySelector(".modal.show")) return;
        e.preventDefault(); printAll();
    });
}
async function mountLabelBlock() {
    block = await mountTextFont($("labelTextFont"), {
        data: B.textFontData,
        value: { text: state.title, family: state.labelFamily, bold: state.labelBold, italic: state.labelItalic },
        hide: ["size", "underline", "letterSpacing", "lineHeight"],
        extra: $("labelExtra"),
        onInput: function (st) { update({ title: st.text, labelFamily: st.family, labelBold: st.bold, labelItalic: st.italic }); },
        onChange: function () { snapshot(); },
        onUpload: function (file, name) { log("action", t("logUploaded", { name: name })); }
    });
    const ta = block.root.querySelector(".tf-text");
    ta.rows = 1; ta.placeholder = t("ph.title");
}

let started = null;
function init(options) {
    if (started) return started;
    const o = options || {};
    started = (async function () {
        injectOwnCss();
        state = B.normalize({});
        app = await createApp({
            slug: "barcode-generator", name: APP.name, version: APP.version, base: new URL("./", import.meta.url), lang: o.lang || "en",
            template: o.template || new URL("./barcode-generator_tpl.html", import.meta.url), mount: o.mount,
            state: { get: function () { return state; }, set: function (s) { applyState(s); } },
            project: { name: "barcode-project.json", parse: parseProject },
            keys: { exported: "j.saved", imported: "j.opened", importError: "msg.projfail" },
            beforeUndo: function () { if (snapTimer) snapshot(); },
            onText: ownTexts
        });
        bgBlock = await mountBackground($("bgBlock"), {
            value: codeBackground(), types: ["transparent", "color"], presets: false,
            onInput: function (bg) { update(fromBackground(bg)); },
            onChange: function (bg) { update(fromBackground(bg)); log("action", t("lbl.bg")); }
        });
        writeFields();
        wire();
        autoEnhance({ colors: B.listNamedColors, texts: B.namedColorTexts });
        await mountLabelBlock();
        await render();
        app.reset();
        return app;
    })();
    return started;
}

const BarcodeGeneratorUI = Object.assign({ init: init }, BarcodeGenerator);
export default BarcodeGeneratorUI;
export { init };
export * from "./barcode-generator.js";
