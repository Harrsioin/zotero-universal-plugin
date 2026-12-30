const assert = require("assert");
const fs = require("fs");
const { JSDOM } = require("jsdom");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const script = fs.readFileSync("./batch-cleanup.js", "utf8");
const xhtml = fs.readFileSync("./batch-cleanup.xhtml", "utf8");

// Zotero emits item-tag IDs as `${itemID}-${tagID}`. The old Items.get() guard
// treated them as item IDs and suppressed every refresh.
assert.doesNotMatch(source, /type === "item-tag"[\s\S]{0,180}Zotero\.Items\.get\(id\)/);
assert.match(source, /scheduleTagCountRefresh\(win, state\);/);

const fragment = xhtml.match(/<html:main[\s\S]*?<\/html:main>/)[0]
  .replace(/html:/g, "").replace(/<main/g, "<div").replace(/<\/main>/g, "</div>");
const dom = new JSDOM("<body></body>", { runScripts: "outside-only" });
const { window } = dom;
const data = {
  scopeLabel: "选中 2 个条目",
  tags: [{ tag: "旧标签", count: 2 }, { tag: "保留标签", count: 1 }],
  notes: [{ id: 1, snippet: "第一篇笔记", parentTitle: "文献A", trashed: false }]
};
const calls = [];
window.arguments = [{
  data,
  addTags: async (tags) => {
    calls.push(["add", tags]);
    for (const tag of tags) {
      const found = data.tags.find((entry) => entry.tag === tag);
      if (found) found.count++;
      else data.tags.push({ tag, count: 2 });
    }
    return { added: tags.length, affected: 2 };
  },
  deleteTags: async (tags) => {
    calls.push(["delete", tags]);
    data.tags = data.tags.filter((entry) => !tags.includes(entry.tag));
    return { removed: tags.length, affected: 2 };
  },
  deleteNotes: async () => ({ trashed: 1 }),
  refreshData: async () => data
}];
window.eval(script);
window.document.body.innerHTML = fragment;
window.document.dispatchEvent(new window.Event("DOMContentLoaded", { bubbles: true }));

const tick = () => new Promise((resolve) => setImmediate(resolve));
(async () => {
  const $ = (id) => window.document.getElementById(id);
  assert.strictEqual(window.document.querySelectorAll(".cleanup-tab").length, 0, "不再显示顶部分类页签");
  for (const id of ["panel-add", "panel-tags", "panel-notes"]) {
    assert.strictEqual($(id).hidden, false, `${id} 应始终显示`);
  }
  $("add-tags-input").value = "新标签";
  $("add-tags-parse").click();
  assert.strictEqual($("add-count").textContent, "1");
  $("add-tags-submit").click();
  await tick();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(calls[0])), ["add", ["新标签"]]);
  assert.match($("add-result").textContent, /已给 2 个条目添加 1 个标签/);
  assert($("add-existing-tags").textContent.includes("新标签"), "添加后已有标签列表必须刷新");

  $("tags-search").value = "旧";
  $("tags-search").dispatchEvent(new window.Event("input"));
  assert.strictEqual(window.document.querySelectorAll("#tags-list .cleanup-row").length, 1);
  $("tags-select-all").click();
  assert.match($("tags-summary").textContent, /已选 1 个/);
  $("tags-delete").click();
  await tick();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(calls[1])), ["delete", ["旧标签"]]);
  assert(!$("tags-list").textContent.includes("旧标签"), "删除后列表必须刷新");
  assert.match($("tags-result").textContent, /移除 1 个标签/);
  assert.strictEqual($("tags-delete").disabled, true);

  $("notes-select-all").click();
  assert.strictEqual($("notes-delete").disabled, false);
  $("notes-delete").click();
  await tick();
  assert.match($("notes-result").textContent, /已把 1 篇笔记移入回收站/);
  console.log("batch-cleanup dialog tests passed");
})().catch((error) => { console.error(error); process.exitCode = 1; });
