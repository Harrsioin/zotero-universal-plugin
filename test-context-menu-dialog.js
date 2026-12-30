const assert = require("assert");
const fs = require("fs");
const { JSDOM } = require("jsdom");
const xhtml = fs.readFileSync("./context-menu-manager.xhtml", "utf8");
const script = fs.readFileSync("./context-menu-manager.js", "utf8");

const fragment = xhtml.match(/<html:main[\s\S]*?<\/html:main>/)[0]
  .replace(/html:/g, "").replace(/<main/g, "<div").replace(/<\/main>/g, "</div>");
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  runScripts: "outside-only",
  url: "chrome://zotero-universal-plugin/content/context-menu-manager.xhtml"
});
const { window } = dom;
const changes = [];
let refreshCount = 0;
const catalog = [
  { key: "own:open", label: "打开 PDF", scene: "条目", source: "万能插件", sourceKind: "own", visible: true },
  { key: "native:add", label: "添加附件", scene: "条目", source: "Zotero 默认", sourceKind: "default", visible: true },
  { key: "addon:export", label: "导出 LaTeX", scene: "文件夹", source: "Better BibTeX", sourceKind: "plugin", visible: true }
];
window.arguments = [{
  catalog,
  refreshCatalog() { refreshCount++; return catalog.map((entry) => ({ ...entry })); },
  setVisible(key, visible) {
    const entry = catalog.find((item) => item.key === key);
    if (!entry) return false;
    entry.visible = visible;
    changes.push([key, visible]);
    return true;
  }
}];

// Reproduce XUL parsing: the script is evaluated before the dialog body exists.
window.eval(script);
assert.strictEqual(window.document.getElementById("context-menu-scenes"), null);
window.document.body.innerHTML = fragment;
window.document.dispatchEvent(new window.Event("DOMContentLoaded"));

assert.strictEqual(window.document.querySelectorAll(".context-menu-scene").length, 7, "初始化后必须渲染全部场景");
assert.strictEqual(window.document.querySelectorAll(".context-menu-row").length, 3);
assert.match(window.document.getElementById("context-menu-summary").textContent, /3 项功能/);
assert([...window.document.querySelectorAll(".context-menu-badge")].some((node) => node.textContent === "Better BibTeX"));

window.document.querySelectorAll(".context-menu-scene")[2].click();
assert.strictEqual(window.document.querySelectorAll(".context-menu-row").length, 1, "文件夹分类只显示对应功能");
const checkbox = window.document.querySelector(".context-menu-row input");
checkbox.checked = false;
checkbox.dispatchEvent(new window.Event("change"));
assert.deepStrictEqual(changes[0], ["addon:export", false]);
assert.match(window.document.getElementById("context-menu-summary").textContent, /隐藏 1 项/);

const filter = window.document.getElementById("context-menu-source-filter");
filter.value = "plugin";
filter.dispatchEvent(new window.Event("change"));
assert.strictEqual(window.document.querySelectorAll(".context-menu-row").length, 1);
filter.value = "all";
filter.dispatchEvent(new window.Event("change"));
window.document.querySelectorAll(".context-menu-scene")[0].click();
const search = window.document.getElementById("context-menu-search");
search.value = "Better BibTeX";
search.dispatchEvent(new window.Event("input"));
assert.strictEqual(window.document.querySelectorAll(".context-menu-row").length, 1, "搜索应匹配插件名");
search.value = "";
search.dispatchEvent(new window.Event("input"));
window.document.getElementById("context-menu-show-all").click();
assert.strictEqual(refreshCount, 1);
assert(catalog.every((entry) => entry.visible !== false));
window.document.getElementById("context-menu-refresh").click();
assert.strictEqual(refreshCount, 2);
console.log("context-menu-dialog tests passed");
window.close();
