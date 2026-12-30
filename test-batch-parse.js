const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const readerStudy = fs.readFileSync("./reader-study.js", "utf8");
const prefsCSS = fs.readFileSync("./preferences.css", "utf8");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");

// ---- 主工具栏：批量预解析入口，而非直接打开全文翻译面板 ----
assert.match(source, /PARSE_TOOLBAR_ICON = "parse\.svg"/);
assert.match(source, /batchParseSelectedItems\(win\)/);
assert.match(source, /parseAttachmentInHiddenPreview/);
assert.match(source, /Zotero\.Reader\.openPreview/);
assert.match(source, /x-opencode-session/);
assert.match(source, /批量解析所选文献/);
assert.doesNotMatch(source, /对照翻译：打开 PDF 并在阅读器右侧显示逐段双语对照/, "主工具栏按钮不再直接打开全文翻译面板");
assert.ok(fs.existsSync("./parse.svg") && /<svg/.test(fs.readFileSync("./parse.svg", "utf8")));
assert.match(prefsXHTML, /主工具栏的“批量解析”按钮/);

// ---- 阅读面板：自动保存，不再显示“存档解析/译文”按钮 ----
assert.doesNotMatch(readerStudy, /存档解析\/译文/);
assert.doesNotMatch(readerStudy, /data-action="save-record"/);
assert.match(readerStudy, /data-action="translate">全文翻译<\/button>/, "AI 全文翻译按钮仍保留在阅读面板");
assert.match(readerStudy, /await saveRecord\(\)/, "翻译完成后仍自动存档");
assert.match(readerStudy, /PARSER_VERSION, create/);

// ---- 设置页美化结构 ----
for (const token of [
  "up-hero", "up-quicknav", "up-card", "up-toggle", "up-feature-list", "up-grid-2", "up-hint-panel",
  "universal-style-enabled", "universal-style-features", "universal-translate-api-key", "universal-translate-key-toggle",
  "universal-dedupe-enabled", "universal-sync-save"
]) {
  assert.ok(prefsXHTML.includes(token) || prefsCSS.includes(token), "设置页应包含 " + token);
}
assert.match(prefsCSS, /\.up-toggle input\[type="checkbox"\]::after/);
assert.match(prefsCSS, /prefers-color-scheme:\s*dark/);

// ---- 批量解析缓存判定 ----
const context = { module: { exports: {} }, Zotero: {}, Services: {}, URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise };
vm.runInNewContext(source, context);
const runtime = context.module.exports;
const attachment = { id: 10, key: "ABCD1234", libraryID: 1 };
const target = "简体中文";
const identity = JSON.stringify([1, "1/ABCD1234", "12345:1700000000", ["fp1"], 12, target]);
const cached = { schema: 1, parserVersion: 7, identity, paragraphs: [{ index: 1, text: "x" }] };
assert.strictEqual(runtime.batchParseCacheFresh(cached, attachment, "12345:1700000000", target), true);
assert.strictEqual(runtime.batchParseCacheFresh({ ...cached, parserVersion: 5 }, attachment, "12345:1700000000", target), true, "旧 parserVersion 像阅读面板一样直接复用");
assert.strictEqual(runtime.batchParseCacheFresh(cached, attachment, "12345:1700000001", target), false, "PDF 文件变化后缓存失效");
assert.strictEqual(runtime.batchParseCacheFresh(cached, attachment, "12345:1700000000", "English"), false, "目标语言不同不复用");
assert.strictEqual(runtime.batchParseCacheFresh(cached, { ...attachment, key: "OTHER" }, "12345:1700000000", target), false);
assert.strictEqual(runtime.batchParseCacheFresh({ ...cached, schema: 2 }, attachment, "12345:1700000000", target), false);
assert.strictEqual(runtime.batchParseCacheFresh({ ...cached, paragraphs: [] }, attachment, "12345:1700000000", target), false);
assert.strictEqual(runtime.batchParseCacheFresh({ ...cached, identity: "{bad" }, attachment, "12345:1700000000", target), false);
assert.strictEqual(runtime.batchParseCacheFresh(null, attachment, "12345:1700000000", target), false);

console.log("batch-parse: toolbar pre-parse entry, auto-save panel cleanup, settings structure and cache freshness rules passed");
