const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const source = fs.readFileSync("./bootstrap.js", "utf8");
const prefsXhtml = fs.readFileSync("./preferences.xhtml", "utf8");
const prefsJs = fs.readFileSync("./preferences.js", "utf8");

assert.match(source, /const ARCHIVE_COLLECTION_KEY_PREF = "remarks-column\.archive\.collectionKey"/);
assert.match(source, /archiveCollectionKey: getStringPref\(ARCHIVE_COLLECTION_KEY_PREF, ""\)/);
assert.match(source, /function resolveArchiveCollection/);
assert.match(source, /findArchiveCollection\(libraryID, config\.archiveCollectionName, config\.archiveCollectionKey\)/);
assert.match(source, /const command = \(\) => archiveSelectedItems\(win\);/, "工具栏归档必须与右键使用同一套移动逻辑");
assert.match(source, /if \(context\.archiveCollection\) \{[\s\S]*?addItems\(itemIDs\)[\s\S]*?removeItems\(itemIDs\)/, "只有选择归档文件夹时才移动条目");
assert.match(source, /!config\.archiveCollectionName \|\| archiveCollection/, "仅标记已读时不需要归档文件夹");
assert.match(prefsXhtml, /universal-archive-collection/);
assert.match(prefsXhtml, /universal-archive-collection-refresh/);
assert.match(prefsJs, /bindArchiveCollection\(doc\)/);
assert.match(prefsJs, /archiveCollectionKey: "remarks-column\.archive\.collectionKey"/);

const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');
const context = { Zotero: { Prefs: { get: () => undefined } }, Services: { appinfo: { OS: "WINNT" } } };
vm.runInNewContext(
  `${source.slice(0, exportsAt)}globalThis.__test = { resolveArchiveCollection, getArchiveCollectionNamePref };`,
  context
);
const { resolveArchiveCollection, getArchiveCollectionNamePref } = context.__test;
assert.strictEqual(getArchiveCollectionNamePref(), "09_归档", "未设置时使用默认归档文件夹");
context.Zotero.Prefs.get = () => "";
assert.strictEqual(getArchiveCollectionNamePref(), "", "显式空值表示不移动文件夹");
const collections = [
  { key: "AAA", name: "归档" },
  { key: "BBB", name: "归档" },
  { key: "CCC", name: "09_归档" }
];
assert.strictEqual(resolveArchiveCollection(collections, "归档", "BBB"), collections[1], "优先按稳定 key 精确定位同名文件夹");
assert.strictEqual(resolveArchiveCollection(collections, "归档", "MISSING"), collections[0], "key 不存在时按名称回退");
assert.strictEqual(resolveArchiveCollection(collections, "09_归档", ""), collections[2], "旧配置按名称兼容");
assert.strictEqual(resolveArchiveCollection(collections, "", ""), null, "空目标表示仅标记已读");
assert.strictEqual(resolveArchiveCollection(null, "09_归档", ""), null, "空集合安全返回 null");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.strictEqual(manifest.version, "1.0.1");
console.log("archive tests passed");
