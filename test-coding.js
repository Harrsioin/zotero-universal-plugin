const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const source = fs.readFileSync("./bootstrap.js", "utf8");
assert.match(source, /button\.setAttribute\("type", "menu"\)/);
assert.match(source, /popup\.addEventListener\("popupshowing", popupShowing\)/);
// 菜单型按钮（编码/排序）与原生一致：保留下拉箭头（wantdropmarker），不再隐藏
assert.match(source, /wantdropmarker", "true"/);
assert.doesNotMatch(source, /toolbarbutton-menu-dropmarker/);
// 工具栏按钮统一尺寸 + 跟随主题配色 + 分组分隔线
assert.match(source, /-moz-context-properties: fill, fill-opacity/);
assert.match(source, /universal-plugin-toolbar-separator/);
assert.match(source, /ensurePluginToolbarGroup\(win\)/);
assert.match(source, /showCodingSuccess\(/);
assert.match(source, /new win\.Zotero\.ProgressWindow\(\)/);
assert.match(source, /progress\.startCloseTimer\(3000\)/);
assert.doesNotMatch(source, /alertUser\(win, `已为 \$\{regularItems\.length\} 篇文献生成编码/);
assert.match(source, /Zotero\.Items\.getAll\(libraryID\)/);
assert.match(source, /const SORT_TOOLBAR_ICON = "sort\.svg"/);
assert.match(source, /const BATCH_CLEANUP_TOOLBAR_ICON = "cleanup\.svg"/);
assert.doesNotMatch(source, /REVIEW_TOOLBAR_ICON|REFERENCE_TOOLBAR_ICON/);
assert.doesNotMatch(source, /openReviewWorkbench|reference-recognition|noteTemplates/);
assert.match(source, /const COPY_ITEM_LINK_TOOLBAR_ICON = "copy-link\.svg"/);
assert.match(source, /universal-plugin-copy-item-link-button/);
assert.doesNotMatch(source, /registerBodyOnlySelectionGuard/);
assert.match(source, /label: "合并为一条跨页批注"/);
assert.match(source, /buildCrossPageAnnotationMerge/);
assert.match(source, /Zotero\.DB\.executeTransaction/);
assert.match(source, /nextPageRects/);
assert.match(source, /typeof rowProvider\?\.sort === "function"/);
// Zotero.DB.queryAsync 对前导空白的 SQL 会误判操作符并返回 undefined（omni.ja db.js:678），
// 所有查询必须走带 trim 的 dbQueryAsync 辅助函数——直连调用只允许出现在辅助函数内部（恰好 1 次）
assert.strictEqual((source.match(/Zotero\.DB\.queryAsync/g) || []).length, 1, "Zotero.DB.queryAsync 只能在 dbQueryAsync 辅助函数内调用一次");
assert.doesNotMatch(source, /document\.addEventListener\("click", queueSort/);
assert.doesNotMatch(source, /document\.addEventListener\("keydown", queueSort/);
assert.doesNotMatch(source, /itemTree\?\.addEventListener\("select", queueSort/);
assert.doesNotMatch(source, /persistent-sort`\)/);
assert.doesNotMatch(source, /settleTimer/);
assert.match(source, /label: \{ l10nID: "zotero-remarks-column-label" \}/);
assert.match(source, /Zotero\.ItemPaneManager\.registerInfoRow\(INFO_ROW\)/);
assert.doesNotMatch(source, /createElement\("input"\)/);
const exportsAt = source.lastIndexOf("if (typeof module !== \"undefined\" && module.exports)");
const preferences = new Map();
const context = {
  Zotero: {
    Prefs: { get: (key) => preferences.get(key), set: (key, value) => preferences.set(key, value) },
    getMainWindows: () => [], logError: (error) => { throw error; }
  },
  Services: { appinfo: { OS: "WINNT" } }
};
vm.runInNewContext(`${source.slice(0, exportsAt)}globalThis.__test = { CODING_PREFIX, CODING_PROJECTS_PREF, SORT_RULES_PREF, getCodingFromExtra, setCodingInExtra, getCodingProjects, saveCodingProjects, normalizeSortRules, getSortRules, saveSortRules, getSortValue, compareSortValues, compareItemsByRules, CODING_COLUMN, INFO_ROW, sortCurrentView, buildCrossPageAnnotationMerge, mergeCrossPageAnnotations, getItemSelectLink, buildItemLinkMarkdown };`, context);
const plugin = context.__test;

assert.strictEqual(plugin.getCodingFromExtra("标题: 示例\n文献编码: DBC-001"), "DBC-001");
assert.strictEqual(plugin.setCodingInExtra("标题: 示例\n文献编码: OLD-001\n备注栏: 保留", "DBC-002"), "标题: 示例\n文献编码: DBC-002\n备注栏: 保留");
assert.strictEqual(plugin.setCodingInExtra("标题: 示例", "DBC-001"), "标题: 示例\n文献编码: DBC-001");
plugin.saveCodingProjects([{ name: "东北超赛事", alias: "DBC" }]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.getCodingProjects())), [{ name: "东北超赛事", alias: "DBC" }]);
assert.strictEqual(plugin.CODING_COLUMN.label, "编码");
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.INFO_ROW.label)), { l10nID: "zotero-remarks-column-label" });
assert.strictEqual(plugin.CODING_COLUMN.dataProvider({ isRegularItem: () => true, getField: () => "文献编码: DBC-002" }), "DBC-002");
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.normalizeSortRules([{ field: "year", direction: "asc" }, { field: "year", direction: "desc" }]))), [{ field: "year", direction: "asc" }]);
plugin.saveSortRules([{ field: "coding", direction: "asc" }, { field: "pinned", direction: "desc" }]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.getSortRules())), [{ field: "coding", direction: "asc" }, { field: "pinned", direction: "desc" }]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.getSortValue({ getField: (field) => field === "extra" ? "文献编码: DBC-002" : "" }, "coding"))), { prefix: "DBC", number: 2 });
assert.strictEqual(plugin.compareSortValues(2025, 2024, "desc"), -1);
const personalItem = { key: "ABCD1234", libraryID: 1, library: { libraryType: "user" }, getDisplayTitle: () => "示例文献" };
assert.strictEqual(plugin.getItemSelectLink(personalItem), "zotero://select/library/items/ABCD1234");
assert.strictEqual(plugin.buildItemLinkMarkdown(personalItem), "[示例文献](zotero://select/library/items/ABCD1234)");
const groupItem = { key: "EFGH5678", libraryID: 9, library: { libraryType: "group" }, getDisplayTitle: () => "含[括号]文献" };
assert.strictEqual(plugin.getItemSelectLink(groupItem, () => 42), "zotero://select/groups/42/items/EFGH5678");
assert.strictEqual(plugin.buildItemLinkMarkdown(groupItem, () => 42), "[含\\[括号\\]文献](zotero://select/groups/42/items/EFGH5678)");
const makeAnnotation = (pageIndex, options = {}) => ({
  isAnnotation: () => true,
  parentItemID: options.parentItemID || 99,
  annotationType: options.type || "highlight",
  annotationColor: options.color || "#ffd400",
  annotationText: options.text || `第${pageIndex + 1}页正文`,
  annotationComment: options.comment || "",
  annotationPosition: JSON.stringify({
    pageIndex,
    rects: options.rects || [[10, 100, 200, 120]],
    ...(options.nextPageRects ? { nextPageRects: options.nextPageRects } : {})
  }),
  getTags: () => options.tags || []
});
const firstPageAnnotation = makeAnnotation(255, {
  text: "第一页正文",
  comment: "第一页评论",
  tags: [{ tag: "背景数据" }],
  rects: [[10, 80, 200, 100]]
});
const secondPageAnnotation = makeAnnotation(256, {
  text: "第二页正文",
  comment: "第二页评论",
  tags: [{ tag: "背景数据" }, { tag: "核心概念" }],
  rects: [[10, 700, 220, 720]]
});
const merge = plugin.buildCrossPageAnnotationMerge([secondPageAnnotation, firstPageAnnotation]);
assert.strictEqual(merge.primary, firstPageAnnotation);
assert.strictEqual(merge.secondary, secondPageAnnotation);
assert.deepStrictEqual(JSON.parse(JSON.stringify(merge.position)), {
  pageIndex: 255,
  rects: [[10, 80, 200, 100]],
  nextPageRects: [[10, 700, 220, 720]]
});
assert.strictEqual(merge.text, "第一页正文\n第二页正文");
assert.strictEqual(merge.comment, "第一页评论\n\n第二页评论");
assert.deepStrictEqual(JSON.parse(JSON.stringify(merge.tags)), [{ tag: "背景数据" }, { tag: "核心概念" }]);
assert.throws(() => plugin.buildCrossPageAnnotationMerge([makeAnnotation(255), makeAnnotation(257)]), /相邻两页/);
assert.throws(() => plugin.buildCrossPageAnnotationMerge([makeAnnotation(255), makeAnnotation(256, { color: "#ff6666" })]), /相同颜色/);
assert.throws(() => plugin.buildCrossPageAnnotationMerge([makeAnnotation(255), makeAnnotation(256, { type: "underline" })]), /相同类型/);
assert.throws(() => plugin.buildCrossPageAnnotationMerge([makeAnnotation(255), makeAnnotation(256, { nextPageRects: [[1, 2, 3, 4]] })]), /单页文字批注/);
assert.strictEqual(plugin.buildCrossPageAnnotationMerge([
  makeAnnotation(255, { text: "重复正文" }),
  makeAnnotation(256, { text: "重复正文" })
]).text, "重复正文\n重复正文");
let mergedSaveCount = 0;
let mergedEraseCount = 0;
const appliedFirst = Object.assign(makeAnnotation(255, { text: "第一页正文", tags: [{ tag: "背景数据" }] }), {
  isEditable: () => true,
  setTags(tags) { this.savedTags = tags; },
  async save() { mergedSaveCount += 1; }
});
const appliedSecond = Object.assign(makeAnnotation(256, { text: "第二页正文", tags: [{ tag: "核心概念" }] }), {
  isEditable: () => true,
  async erase() { mergedEraseCount += 1; }
});
const mergeItems = new Map([["FIRST", appliedFirst], ["SECOND", appliedSecond]]);
context.Zotero.Items = {
  get: (id) => id === 1 ? { isAttachment: () => true, libraryID: 10 } : null,
  getByLibraryAndKey: (libraryID, key) => libraryID === 10 ? mergeItems.get(key) : null
};
context.Zotero.DB = { executeTransaction: async (callback) => callback() };
const codingRows = [
  { ref: { getField: (field) => field === "extra" ? "文献编码: DBC-003" : "", getTags: () => [] } },
  { ref: { getField: () => "", getTags: () => [] } },
  { ref: { getField: (field) => field === "extra" ? "文献编码: DBC-001" : "", getTags: () => [] } },
  { ref: { getField: (field) => field === "extra" ? "文献编码: DBC-004" : "", getTags: () => [] } },
  { ref: { getField: (field) => field === "extra" ? "文献编码: DBC-002" : "", getTags: () => [] } },
  { ref: { key: "PINNED", libraryID: 1, getField: () => "", getTags: () => [{ tag: "/pinned" }] } }
];
codingRows.sort((left, right) => plugin.compareItemsByRules(left, right, [
  { field: "pinned", direction: "desc" },
  { field: "coding", direction: "asc" }
]));
assert.deepStrictEqual(
  codingRows.map((row) => row.ref.key || plugin.getCodingFromExtra(row.ref.getField("extra"))),
  ["PINNED", "DBC-001", "DBC-002", "DBC-003", "DBC-004", ""]
);
const rows = [
  { ref: { getField: (field) => field === "date" ? "2021" : "" } },
  { ref: { getField: (field) => field === "date" ? "2024" : "" } }
];
let refreshes = 0;
const mockWindow = { ZoteroPane: { itemsView: { rowProvider: {
  _rows: rows,
  refreshRowMap: () => { refreshes += 1; },
  runListeners: () => Promise.resolve()
} } } };
let nativeSorts = 0;
const hierarchyRows = [{ level: 0, id: 1 }, { level: 1, id: 2 }];
const nativeWindow = { ZoteroPane: { itemsView: { rowProvider: {
  _rows: hierarchyRows,
  sort: () => { nativeSorts += 1; }
} } } };
Promise.all([
  plugin.mergeCrossPageAnnotations({ itemID: 1 }, ["SECOND", "FIRST"]).then((annotation) => {
    assert.strictEqual(annotation, appliedFirst);
    assert.strictEqual(mergedSaveCount, 1);
    assert.strictEqual(mergedEraseCount, 1);
    assert.strictEqual(appliedFirst.annotationText, "第一页正文\n第二页正文");
    assert.deepStrictEqual(JSON.parse(appliedFirst.annotationPosition), {
      pageIndex: 255,
      rects: [[10, 100, 200, 120]],
      nextPageRects: [[10, 100, 200, 120]]
    });
    assert.deepStrictEqual(JSON.parse(JSON.stringify(appliedFirst.savedTags)), [{ tag: "背景数据" }, { tag: "核心概念" }]);
  }),
  plugin.sortCurrentView(nativeWindow).then(() => {
    assert.strictEqual(nativeSorts, 1);
    assert.deepStrictEqual(nativeWindow.ZoteroPane.itemsView.rowProvider._rows, hierarchyRows);
  }),
  plugin.sortCurrentView(mockWindow, [{ field: "year", direction: "desc" }]).then(() => {
    assert.strictEqual(rows[0].ref.getField("date"), "2024");
    assert.strictEqual(refreshes, 1);
  })
]).then(() => {
  console.log("coding tests passed");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
