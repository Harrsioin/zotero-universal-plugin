const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const { JSDOM } = require("jsdom");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const xhtml = fs.readFileSync("./category-manager.xhtml", "utf8");
const script = fs.readFileSync("./category-manager.js", "utf8");

assert.match(source, /const CATEGORY_MANAGER_URI = "chrome:\/\/zotero-universal-plugin\/content\/category-manager\.xhtml"/);
assert.match(source, /function openCategoryManager/);
assert.match(source, /createCommandItem\(doc, "管理分类…", \(\) => openCategoryManager\(win\)\)/);
assert.doesNotMatch(source, /featurePopup\.appendChild\(createCommandItem\(doc, "添加分类…"/, "分类添加不再使用多级菜单");
assert.doesNotMatch(source, /const manageMenu = createManageCategoriesMenu\(doc, win\);/);

// Saving used to throw because visibleNames was never declared.
const exportsAt = source.lastIndexOf("if (typeof module !== \"undefined\" && module.exports)");
const context = { Zotero: { Prefs: { get: () => undefined, set: () => {} } } };
vm.runInNewContext(`${source.slice(0, exportsAt)}\nglobalThis.__test = { normalizeCategories };`, context);
const normalized = context.__test.normalizeCategories([
  { name: "经典文献", color: "#D9EAF7", aliases: ["旧名称", "领域必引"] },
  { name: "经典文献", color: "#FFFFFF", aliases: [] },
  { name: "领域必引", color: "#FFFFFF", aliases: [] }
]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(normalized)), [
  { name: "经典文献", color: "#D9EAF7", aliases: ["旧名称"] },
  { name: "领域必引", color: "#FFFFFF", aliases: [] }
]);

const fragment = xhtml.match(/<html:main[\s\S]*?<\/html:main>/)[0]
  .replace(/html:/g, "").replace(/<main/g, "<div").replace(/<\/main>/g, "</div>");
const dom = new JSDOM("<body></body>", { runScripts: "outside-only" });
const { window } = dom;
let saved = null;
let closed = false;
window.close = () => { closed = true; };
window.arguments = [{
  categories: [
    { name: "研究背景", color: "#D9EAF7", aliases: [] },
    { name: "讨论", color: "#FBE2D1", aliases: ["旧讨论"] }
  ],
  getNextColor: () => "#E2E8CD",
  save: (categories) => { saved = categories; return true; }
}];
window.eval(script);
window.document.body.innerHTML = fragment;
window.document.dispatchEvent(new window.Event("DOMContentLoaded"));

assert.strictEqual(window.document.querySelectorAll(".category-row").length, 2);
window.document.getElementById("category-add").click();
assert.strictEqual(window.document.querySelectorAll(".category-row").length, 3);
const rows = window.document.querySelectorAll(".category-row");
rows[2].querySelector("input[type=text]").value = "研究方法";
rows[2].querySelector("input[type=text]").dispatchEvent(new window.Event("input"));
rows[0].querySelector("input[type=text]").value = "研究现状";
rows[0].querySelector("input[type=text]").dispatchEvent(new window.Event("input"));
rows[1].querySelector(".category-delete").click();
assert.strictEqual(window.document.querySelectorAll(".category-row").length, 2);
window.document.getElementById("category-save").click();
assert.strictEqual(closed, true);
assert.deepStrictEqual(JSON.parse(JSON.stringify(saved)), [
  { name: "研究现状", color: "#D9EAF7", aliases: ["研究背景"] },
  { name: "研究方法", color: "#E2E8CD", aliases: [] }
]);

// Duplicate names must block saving instead of silently dropping a category.
const dom2 = new JSDOM("<body></body>", { runScripts: "outside-only" });
let saveCount = 0;
dom2.window.close = () => {};
dom2.window.arguments = [{
  categories: [{ name: "甲", color: "#D9EAF7", aliases: [] }],
  save: () => { saveCount++; return true; }
}];
dom2.window.eval(script);
dom2.window.document.body.innerHTML = fragment;
dom2.window.document.dispatchEvent(new dom2.window.Event("DOMContentLoaded"));
dom2.window.document.getElementById("category-add").click();
const inputs = dom2.window.document.querySelectorAll(".category-row input[type=text]");
inputs[1].value = "甲";
inputs[1].dispatchEvent(new dom2.window.Event("input"));
dom2.window.document.getElementById("category-save").click();
assert.strictEqual(saveCount, 0);
assert.match(dom2.window.document.getElementById("category-status").textContent, /重复/);

console.log("category-manager tests passed");
