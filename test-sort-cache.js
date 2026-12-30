const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const source = fs.readFileSync("./bootstrap.js", "utf8");
const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');

const preferences = new Map([
  ["remarks-column.pinnedItems", JSON.stringify({ pinned: ["1:PINNED"], ignoredLegacy: [] })],
  ["remarks-column.sort.rules", JSON.stringify([
    { field: "pinned", direction: "desc" },
    { field: "coding", direction: "asc" },
    { field: "year", direction: "desc" }
  ])]
]);

let sqlText = "";
let dbRows = [];
let dbShouldThrow = false;

const context = {
  Zotero: {
    Prefs: {
      get: (key) => preferences.get(key),
      set: (key, value) => preferences.set(key, value),
      registerObserver: () => 1,
      unregisterObserver() {}
    },
    Libraries: { userLibraryID: 1 },
    DB: {
      queryAsync: async (sql) => {
        sqlText = sql;
        if (dbShouldThrow) throw new Error("db unavailable");
        return dbRows;
      }
    },
    Items: { get: () => null },
    logError: () => {},
    getMainWindow: () => null
  }
};

vm.runInNewContext(
  `${source.slice(0, exportsAt)}
  globalThis.__test = {
    compareItemsByRules, getSortRules, getItemSortKey, invalidateSortCaches,
    getTagCountsForCurrentView
  };`,
  context
);
const plugin = context.__test;

function makeItem(key, { extra = "", date = "", tags = [] } = {}) {
  return {
    key,
    libraryID: 1,
    getTags: () => tags,
    getField: (field) => (field === "extra" ? extra : field === "date" ? date : "")
  };
}

const pinned = makeItem("PINNED", { date: "1990" });
const plainOld = makeItem("A", { date: "2010" });
const codedTwo = makeItem("B", { extra: "文献编码: DJC-2", date: "2005" });
const codedTen = makeItem("C", { extra: "文献编码: DJC-10", date: "2020" });

const rows = [plainOld, codedTen, pinned, codedTwo].map((ref) => ({ ref }));
rows.sort((left, right) => plugin.compareItemsByRules(left, right));
assert.deepStrictEqual(
  rows.map((row) => row.ref.key),
  ["PINNED", "B", "C", "A"],
  "置顶优先 → 编码升序（2 在 10 之前）→ 无编码排最后"
);

// 方向翻转只影响有值比较，空值仍然排在最后
preferences.set("remarks-column.sort.rules", JSON.stringify([{ field: "year", direction: "asc" }]));
const ascRows = [plainOld, codedTen, pinned, codedTwo].map((ref) => ({ ref }));
ascRows.sort((left, right) => plugin.compareItemsByRules(left, right));
assert.deepStrictEqual(ascRows.map((row) => row.ref.key), ["PINNED", "B", "A", "C"]);
preferences.set("remarks-column.sort.rules", JSON.stringify([
  { field: "pinned", direction: "desc" },
  { field: "coding", direction: "asc" },
  { field: "year", direction: "desc" }
]));

// 排序键缓存：同一对象只算一次，作废后必须重算
plugin.invalidateSortCaches();
const firstKey = plugin.getItemSortKey(pinned);
assert.strictEqual(plugin.getItemSortKey(pinned), firstKey, "同一对象应复用缓存的排序键");
plugin.invalidateSortCaches();
assert.notStrictEqual(plugin.getItemSortKey(pinned), firstKey, "作废后必须重新计算排序键");

// 置顶偏好变化后，排序键必须反映新状态
preferences.set("remarks-column.pinnedItems", JSON.stringify({ pinned: [], ignoredLegacy: [] }));
plugin.invalidateSortCaches();
assert.strictEqual(plugin.getItemSortKey(pinned).pinned, 0);

// 标签计数：走 SQL，不实例化任何文献对象
dbRows = [{ name: "A", total: 3 }, { name: " B ", total: 1 }];
const win = {
  ZoteroPane: {
    tagSelector: {
      collectionTreeRows: [
        { type: "collection", getSearchResults: async () => "tmpSearch_1" },
        { type: "collection", getSearchResults: async () => "tmpSearch_2" }
      ]
    }
  }
};
(async () => {
  const counts = await plugin.getTagCountsForCurrentView(win);
  assert.strictEqual(counts.get("A"), 3);
  assert.strictEqual(counts.get("B"), 1, "标签名应被 normalizeSingleLine 归一化");
  assert.match(sqlText, /SELECT itemID FROM tmpSearch_1 UNION SELECT itemID FROM tmpSearch_2/);
  assert.match(sqlText, /typeName NOT IN \('attachment', 'note', 'annotation'\)/);
  assert.match(sqlText, /GROUP BY it\.tagID/);

  dbShouldThrow = true;
  assert.strictEqual(await plugin.getTagCountsForCurrentView(win), null, "SQL 失败必须返回 null 以便回退");
  console.log("sort-cache tests passed");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
