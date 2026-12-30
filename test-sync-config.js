const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
assert.match(source, /registerObserver\(\{[\s\S]*?\}, \["item"\], `\$\{PLUGIN_ID\}-config-sync`\);/);
const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');
const preferences = new Map([["remarks-column.features.tags", false], ["remarks-column.pinnedItems", { "1": ["ABC12345"] }], ["remarks-column.annotations.showColorNameHints", true]]);
const notes = [];
class MockNote {
  constructor() { this.id = notes.length + 1; this.tags = []; }
  addTag(tag) { this.tags.push({ tag }); }
  getTags() { return this.tags; }
  isNote() { return true; }
  setNote(note) { this.note = note; }
  getNote() { return this.note; }
  async saveTx() { if (!notes.includes(this)) notes.push(this); }
}
class MockSearch {
  addCondition() {}
  async search() { return notes.map((note) => note.id); }
}
const context = { Zotero: {
  Prefs: { get: (key) => preferences.get(key), set: (key, value) => preferences.set(key, value) },
  Libraries: { userLibraryID: 1 }, Search: MockSearch, Item: MockNote,
  Items: { get: (id) => notes.find((note) => note.id === id) },
  getMainWindow: () => null, logError: (error) => { throw error; }
}, Services: { appinfo: { OS: "Darwin" } } };
vm.runInNewContext(`${source.slice(0, exportsAt)}globalThis.__test = { SYNC_CONFIG_SCHEMA, SYNC_CONFIG_VERSION, SYNC_CONFIG_PREFS, getPortablePreferences, parseSyncedConfig, renderSyncedConfigNote, saveSyncedConfig, isMacOS, applyAnnotationColorNames };`, context);
const plugin = context.__test;

// 非同步白名单里的偏好（如已废弃的模板配置）永远不进便携配置
const EXTERNAL_PREF = "remarks-column.review.noteTemplates";
preferences.set(EXTERNAL_PREF, "user-custom-template");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes(EXTERNAL_PREF), false);
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes("remarks-column.contextMenus.enabled"), true, "菜单管理总开关应纳入同步");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes("remarks-column.contextMenus.rules"), true, "菜单显示规则应纳入同步");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes("remarks-column.archive.collectionKey"), true, "归档目标 key 应纳入同步");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes("remarks-column.pdfReader.readers"), false, "阅读器程序路径不得跨设备同步");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes("remarks-column.pdfReader.command"), false, "旧阅读器程序路径不得跨设备同步");
assert.strictEqual(Object.prototype.hasOwnProperty.call(plugin.getPortablePreferences(), EXTERNAL_PREF), false);

const config = {
  schema: plugin.SYNC_CONFIG_SCHEMA,
  version: plugin.SYNC_CONFIG_VERSION,
  updatedAt: "2026-10-02T00:00:00.000Z",
  preferences: {
    "remarks-column.annotations.colors": [["提问", "#FFD400"]],
    "remarks-column.features.tags": false,
    "remarks-column.pinnedItems": { "1": ["ABC12345"] }
  }
};
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.parseSyncedConfig(plugin.renderSyncedConfigNote(config)))), config);
assert.throws(() => plugin.parseSyncedConfig("<pre data-universal-plugin-config=\"1\">{}</pre>"), /格式不受支持/);
assert.throws(() => plugin.parseSyncedConfig("<p>not a config</p>"), /未找到/);
const macPopup = { style: {} };
const macPalette = { style: {}, sibling: null, after(node) { this.sibling = node; }, closest: () => macPopup };
const macButton = {
  style: { display: "native", width: "20px" }, parentNode: macPalette,
  querySelector: (selector) => selector.includes("universal-plugin") ? null : { getAttribute: () => "#FFD400" },
  setAttribute(name, value) { this[name] = value; },
  after(label) { this.sibling = label; }
};
let macElementCount = 0;
const macDoc = {
  querySelectorAll: (selector) => selector === ".selection-popup .colors button" ? [macButton] : [],
  createElement: () => ({ style: {}, scrollWidth: macElementCount++ === 0 ? 640 : 0, children: [], append(...nodes) { this.children.push(...nodes); }, addEventListener() {} })
};
plugin.applyAnnotationColorNames(macDoc);
assert.strictEqual(plugin.isMacOS(), true);
assert.strictEqual(macButton.title, "提问");
assert.deepStrictEqual(macButton.style, { display: "native", width: "20px" });
assert.strictEqual(macPalette.style.display, "none");
assert.deepStrictEqual(macPopup.style, { maxWidth: "none", minWidth: "", width: "656px" });
assert.strictEqual(macPalette.sibling.className, "universal-plugin-color-strip-macos");
assert.strictEqual(macPalette.sibling.children[0].children[1].textContent, "提问");
(async () => {
  await plugin.saveSyncedConfig();
  assert.strictEqual(notes.length, 1);
  preferences.set("remarks-column.features.tags", true);
  await plugin.saveSyncedConfig();
  assert.strictEqual(notes.length, 1);
  assert.strictEqual(plugin.parseSyncedConfig(notes[0].getNote()).preferences["remarks-column.features.tags"], true);
  console.log("sync-config tests passed");
})().catch((error) => { console.error(error); process.exitCode = 1; });
