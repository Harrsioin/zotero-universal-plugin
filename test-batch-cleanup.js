const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const source = fs.readFileSync("./bootstrap.js", "utf8");

// ---- 结构断言：三大功能已删除，批量清理已接入 ----
assert.doesNotMatch(source, /openReviewWorkbench|deliverReviewWorkbenchData|createReviewWorkbenchData|REVIEW_WORKBENCH_URI/);
assert.doesNotMatch(source, /openReferenceRecognition|REFERENCE_RECOGNITION_URI|locateReferenceSection/);
assert.doesNotMatch(source, /getStructuredNoteTemplates|normalizeStructuredNoteTemplates|openStructuredNoteTemplateSettings|NOTE_TEMPLATE_SETTINGS_URI|KNOWLEDGE_NOTE_TEMPLATE_DEFAULTS/);
assert.doesNotMatch(source, /createKnowledgeData|updateKnowledgeNote|migrateKnowledgeTags|KNOWLEDGE_CATEGORY_TAGS/);
assert.match(source, /const BATCH_CLEANUP_URI = "chrome:\/\/zotero-universal-plugin\/content\/batch-cleanup\.xhtml"/);
assert.match(source, /function collectBatchCleanupData/);
assert.match(source, /function deleteTagsFromItems/);
assert.match(source, /function addTagsToItems/);
assert.match(source, /addTags:\s*\(tags\)\s*=>\s*addTagsToItems\(items, tags\)/, "addTags 必须接到 addTagsToItems");
assert.match(source, /refreshData:\s*\(\)/);
assert.match(source, /function trashNotesByID/);
assert.match(source, /function openBatchCleanupDialog/);
assert.match(source, /function addBatchCleanupToolbarButton/);
assert.match(source, /addBatchCleanupToolbarButton\(win\);/, "applyFeaturesToWindow 应接入批量清理按钮");
assert.match(source, /universal-plugin-batch-cleanup-toolbar-button/);
assert.doesNotMatch(source, /universal-plugin-review-toolbar-button|universal-plugin-reference-toolbar-button/);
assert.match(source, /Zotero\.Items\.trashTx\(/, "笔记删除必须走官方 trashTx 而非手动 setDeleted");
assert.doesNotMatch(source, /setDeleted\(true\)/, "不应使用手动 setDeleted（对笔记不会真正进回收站）");
assert.match(source, /trashNotesByID/);
assert.doesNotMatch(source, /trashNotesByKeys/, "对话框不能调用不存在的 trashNotesByKeys");
assert.match(source, /deleteNotes:\s*\(ids\)\s*=>\s*trashNotesByID\(ids\)/, "deleteNotes 必须接到 trashNotesByID");
assert.match(source, /async function collectBatchCleanupData/, "收集函数需异步（getAsync 加载子笔记）");
assert.match(source, /await item\.saveTx\(\)/);

// ---- 对话框文件 ----
const dialogJS = fs.readFileSync("./batch-cleanup.js", "utf8");
const dialogXHTML = fs.readFileSync("./batch-cleanup.xhtml", "utf8");
assert.match(dialogJS, /window\.arguments\?\.\[0\]/);
assert.match(dialogJS, /deleteTags/);
assert.match(dialogJS, /deleteNotes/);
assert.match(dialogJS, /addTags/);
assert.match(dialogJS, /parseTagInput/, "前端须解析输入文本为多个标签");
assert.match(dialogJS, /add-tags-submit/);
assert.match(dialogJS, /已在回收站/);
assert.match(dialogXHTML, /batch-cleanup\.css/);
assert.match(dialogXHTML, /batch-cleanup\.js/);
assert.match(dialogXHTML, /添加标签/);
assert.match(dialogXHTML, /add-tags-input/);
assert.match(dialogXHTML, /添加到选中条目/);
assert.match(dialogXHTML, /删除标签/);
assert.match(dialogXHTML, /移入回收站/);

// ---- 偏好面板与 manifest 清理 ----
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.doesNotMatch(prefsXHTML, /enable-references|笔记模板|科研工作台/);
assert.doesNotMatch(prefsJS, /enable-references|features\.references|openStructuredNoteTemplateSettings/);
assert.strictEqual(manifest.version, "1.0.1");
assert.doesNotMatch(manifest.description, /参考文献/);
assert.match(manifest.description, /批量清理/);

// ---- 行为测试（vm 桩环境）----
const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');
const itemStore = new Map();
let savedCount = 0;
function registerItem(item) { itemStore.set(item.id, item); return item; }
let trashTxCalls = 0;
const context = {
  Zotero: {
    Items: {
      get: (id) => itemStore.get(id) || null,
      getAsync: async (ids) => {
        const list = Array.isArray(ids) ? ids : [ids];
        return list.map((id) => itemStore.get(id)).filter(Boolean);
      },
      // 模拟官方 trashTx：把 id 对应条目标记为 deleted
      trashTx: async (ids) => {
        trashTxCalls += 1;
        for (const id of ids) {
          const item = itemStore.get(id);
          if (item) item.deleted = true;
        }
      }
    },
    logError: (error) => { throw error; }
  },
  Services: { appinfo: { OS: "WINNT" } }
};
vm.runInNewContext(`${source.slice(0, exportsAt)}globalThis.__test = { collectBatchCleanupData, deleteTagsFromItems, addTagsToItems, trashNotesByID, noteSnippetText };`, context);
const plugin = context.__test;

(async () => {
// ---- noteSnippetText ----
assert.strictEqual(plugin.noteSnippetText({ getNote: () => "<h1>方法笔记</h1><p>哈曼单因子检验的适用条件</p>" }), "方法笔记");
assert.strictEqual(plugin.noteSnippetText({ getNote: () => `<p>${"很长".repeat(40)}</p>` }), `${"很长".repeat(30)}…`);
assert.strictEqual(plugin.noteSnippetText({ getNote: () => "<p><br></p>" }), "");

// ---- collectBatchCleanupData ----
const makeRegular = (id, key, tags, noteIDs, title) => registerItem({
  id, key,
  isRegularItem: () => true,
  isNote: () => false,
  isAttachment: () => false,
  getTags: () => tags.map((tag) => ({ tag })),
  getNotes: () => noteIDs,
  getDisplayTitle: () => title
});
const makeNote = (id, key, html, parentID, tags = [], deleted = false) => registerItem({
  id, key, parentID, deleted,
  isRegularItem: () => false,
  isNote: () => true,
  isAttachment: () => false,
  getTags: () => tags.map((tag) => ({ tag })),
  getNote: () => html,
  dateModified: "2026-11-06 08:30:00"
});

const paperA = makeRegular(101, "PAAAAAA", ["机器学习", "方法笔记", "/unread"], [201, 202], "研究A");
const paperB = makeRegular(102, "PBBBBBB", ["机器学习", "综述笔记"], [], "研究B");
makeNote(201, "NAAAAA1", "<p>哈曼单因子检验的适用条件</p>", 101);
makeNote(202, "NAAAAA2", "<p>空笔记</p>", 101, ["机器学习"], true); // 已在回收站

const data = await plugin.collectBatchCleanupData([paperA, paperB]);
assert.strictEqual(data.scopeLabel, "选中 2 个条目");
// 按出现次数降序；同次数的顺序依赖 locale，比较为集合
const sortedTags = JSON.parse(JSON.stringify(data.tags)).sort((a, b) => a.tag.localeCompare(b.tag));
assert.deepStrictEqual(sortedTags, [
  { tag: "/unread", count: 1 },
  { tag: "综述笔记", count: 1 },
  { tag: "机器学习", count: 2 },
  { tag: "方法笔记", count: 1 }
].sort((a, b) => a.tag.localeCompare(b.tag)));
assert.strictEqual(data.tags[0].tag, "机器学习", "出现最多的标签排在最前");
assert.strictEqual(data.notes.length, 2, "子笔记应纳入清单（含回收站中的）");
const noteA = data.notes.find((note) => note.key === "NAAAAA1");
assert.strictEqual(noteA.snippet, "哈曼单因子检验的适用条件");
assert.strictEqual(noteA.parentTitle, "研究A");
assert.strictEqual(noteA.date, "2026-11-06");
assert.strictEqual(noteA.trashed, false);
const noteB = data.notes.find((note) => note.key === "NAAAAA2");
assert.strictEqual(noteB.trashed, true, "回收站中的笔记应标记为已删除");
assert.strictEqual(data.notes[0].key, "NAAAAA1", "清单顺序稳定");

// ---- deleteTagsFromItems ----
let txCount = 0;
paperA.saveTx = paperB.saveTx = async () => { txCount += 1; };
paperA.removeTag = paperB.removeTag = function (tag) {
  const current = this._tags || this.getTags();
  this._tags = current.filter((entry) => entry.tag !== tag);
  this.getTags = () => this._tags; // 模拟 Zotero 行为：移除后 getTags 反映变化
};
const result = await plugin.deleteTagsFromItems([paperA, paperB], ["机器学习"]);
assert.strictEqual(result.removed, 2);
assert.strictEqual(result.affected, 2);
assert.strictEqual(txCount, 2, "每个实际改动的条目各保存一次");
const afterData = await plugin.collectBatchCleanupData([paperA, paperB]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(afterData.tags.map((entry) => entry.tag))).sort(), ["/unread", "方法笔记", "综述笔记"].sort());

// 只动传入的条目：未选中的条目标签不受影响
const outsider = makeRegular(103, "PCCCCCC", ["机器学习"], [], "研究C");
await plugin.deleteTagsFromItems([paperA], ["综述笔记"]);
const outsiderData = await plugin.collectBatchCleanupData([outsider]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(outsiderData.tags.map((entry) => entry.tag))), ["机器学习"], "未选中条目的标签不应被删除");

// 空列表直接返回
assert.deepStrictEqual(JSON.parse(JSON.stringify(await plugin.deleteTagsFromItems([], ["x"]))), { removed: 0, affected: 0 });

// ---- addTagsToItems ----
// 给条目加 addTag 桩（与上面 removeTag 改写的 getTags/_tags 配合）
[paperA, paperB].forEach((item) => {
  item.addTag = function (tag) {
    const current = this.getTags() || [];
    if (!current.some((entry) => entry.tag === tag)) {
      this._tags = [...current, { tag }];
      this.getTags = () => this._tags;
    }
  };
});
let addTxCount = 0;
paperA.saveTx = paperB.saveTx = async () => { addTxCount += 1; };
const addResult = await plugin.addTagsToItems([paperA, paperB], ["新标签A", "新标签B", "  新标签A  "]);
assert.strictEqual(addResult.added, 4, "空白标签 trim、去重后每个条目各加 2 个");
assert.strictEqual(addResult.affected, 2, "两个条目都被加上标签");
const addedTagsA = (paperA.getTags() || []).map((entry) => entry.tag);
assert.ok(addedTagsA.includes("新标签A") && addedTagsA.includes("新标签B"), "标签确实写到条目上");
// 同名标签再次添加应跳过
const addAgain = await plugin.addTagsToItems([paperA], ["新标签A"]);
assert.strictEqual(addAgain.added, 0, "已有同名标签应跳过");
assert.strictEqual(addAgain.affected, 0);
// 只影响传入条目
const outsiderBefore = (outsider.getTags() || []).map((entry) => entry.tag);
await plugin.addTagsToItems([paperA], ["仅A专属"]);
const outsiderAfter = (outsider.getTags() || []).map((entry) => entry.tag);
assert.deepStrictEqual(JSON.parse(JSON.stringify(outsiderAfter)), JSON.parse(JSON.stringify(outsiderBefore)), "未选中条目不应被加标签");
assert.deepStrictEqual(JSON.parse(JSON.stringify(await plugin.addTagsToItems([], ["x"]))), { added: 0, affected: 0 });

// ---- trashNotesByID（getAsync 只认 itemID，字符串 key 会被过滤掉；走官方 trashTx）----
itemStore.get(201).deleted = false; // 确保初始为未回收（上面的 collect 断言用过）
const trashResult = await plugin.trashNotesByID([201, 202, "NAAAAA1", "not-a-number"]);
assert.strictEqual(trashResult.trashed, 1, "已回收的笔记不再重复处理，非数字 id 被忽略");
assert.strictEqual(itemStore.get(201).deleted, true, "trashTx 必须把笔记标记为 deleted（真正进回收站）");
assert.strictEqual(trashTxCalls, 1, "应调用一次官方 trashTx");
console.log("batch-cleanup tests passed");
})().catch((error) => { console.error(error); process.exitCode = 1; });
