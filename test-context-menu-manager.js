const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const dialogXHTML = fs.readFileSync("./context-menu-manager.xhtml", "utf8");
const dialogJS = fs.readFileSync("./context-menu-manager.js", "utf8");

assert.match(source, /const CONTEXT_MENU_ENABLED_PREF = "remarks-column\.contextMenus\.enabled"/);
assert.match(source, /const CONTEXT_MENU_RULES_PREF = "remarks-column\.contextMenus\.rules"/);
assert.match(source, /CONTEXT_MENU_RULES_PREF,/, "菜单规则应纳入跨设备同步白名单");
assert.match(source, /CONTEXT_MENU_RULES_PREF,/, "菜单规则应注册偏好观察者");
assert.match(source, /win\.document\.addEventListener\("popupshowing", popupShowing, true\)/);
assert.match(source, /state\.timers\.add\(timer\)/);
assert.match(source, /function removeContextMenuManager/);
assert.match(source, /removeContextMenuManager\(win\)/);
assert.match(source, /cleanupWindowFeatures\(window\)/);
assert.match(source, /getContextMenuCatalog,\s*setContextMenuVisible/);
assert.match(prefsJS, /bindContextMenuManager/);
assert.match(prefsXHTML, /id="universal-context-menu-manager"/);
assert.match(prefsXHTML, /右键菜单管理/);
assert.match(prefsXHTML, /id="universal-context-menu-open"/);
assert.match(prefsXHTML, /id="universal-enable-context-menus"/);
assert.match(prefsJS, /universal-enable-context-menus": PREFS\.contextMenus/);
assert.doesNotMatch(prefsXHTML, /id="universal-context-menu-list"/, "设置页不再内嵌菜单列表");
assert.match(dialogXHTML, /id="context-menu-scenes"/);
assert.match(dialogXHTML, /id="context-menu-source-filter"/);
assert.match(dialogJS, /entry\.sourceKind === "default"/);
assert.match(dialogJS, /function sourceBadge/);
assert.match(source, /"tag-menu", "menu_ToolsPopup"/);
assert.match(source, /data-universal-plugin-hidden/, "插件隐藏必须使用独立标记，不能改写 Zotero 的 hidden");
assert.match(source, /display: none !important/, "独立标记必须通过样式真正隐藏菜单项与分隔线");
assert.doesNotMatch(source, /setAttribute\("hidden", CONTEXT_MENU_HIDDEN_VALUE\)/, "不得再向 hidden 写入自定义标记值");

function element(id, label, localName = "menuitem", hidden = null) {
  const attributes = new Map();
  if (id) attributes.set("id", id);
  if (label) attributes.set("label", label);
  if (hidden !== null) attributes.set("hidden", hidden);
  return {
    id: id || "", localName, children: [],
    addEventListener() {}, removeEventListener() {},
    getAttribute: (name) => attributes.has(name) ? attributes.get(name) : null,
    setAttribute: (name, value) => attributes.set(name, String(value)),
    removeAttribute: (name) => attributes.delete(name),
    querySelectorAll: () => []
  };
}

const popups = new Map();
for (const id of ["zotero-itemmenu", "zotero-collectionmenu", "tag-menu", "menu_ToolsPopup"]) {
  popups.set(id, element(id, ""));
}
const native = element("zotero-itemmenu-native", "打开 PDF");
native.setAttribute("class", "zotero-menuitem-find-file");
const addonItem = element("better-bibtex@iris-ways.org-action", "导出 LaTeX");
addonItem.setAttribute("class", "better-bibtex-menu");
const unknownItem = element("", "某插件动作");
const duplicateA = element("", "插件动作");
const duplicateB = element("", "插件动作");
const conditionallyHidden = element("zotero-itemmenu-conditional", "条件菜单", "menuitem", "true");
const ownExternal = element("universal-plugin-open-pdf-external", "用其他阅读器打开 PDF");
const contextHidden = element("zotero-itemmenu-context-hidden", "其他场景专属");
contextHidden.setAttribute("class", "zotero-menuitem-context-hidden");
contextHidden.setAttribute("hidden", "true");
const restoreItem = element("", "还原条目");
restoreItem.setAttribute("class", "zotero-menuitem-restore-to-library");
restoreItem.setAttribute("hidden", "true");
const permanentDeleteItem = element("", "从文献库中删除");
permanentDeleteItem.setAttribute("class", "zotero-menuitem-delete-from-lib");
permanentDeleteItem.setAttribute("hidden", "true");
const emptyTrashItem = element("emptyTrash", "清空回收站…");
emptyTrashItem.setAttribute("hidden", "true");
const separatorBeforeAddon = element("", "", "menuseparator");
const separatorAfterAddon = element("", "", "menuseparator");
const nestedMenu = element("nested-menu", "更多操作", "menu");
const nestedPopup = element("nested-popup", "", "menupopup");
const nestedItem = element("nested-item", "嵌套功能");
const nestedTrailingSeparator = element("", "", "menuseparator");
nestedMenu.children.push(nestedPopup);
nestedPopup.children.push(nestedItem, nestedTrailingSeparator);
nestedMenu.parentNode = popups.get("zotero-itemmenu");
nestedPopup.parentNode = nestedMenu;
nestedItem.parentNode = nestedPopup;
nestedTrailingSeparator.parentNode = nestedPopup;
popups.get("zotero-itemmenu").children.push(native, separatorBeforeAddon, addonItem, separatorAfterAddon, unknownItem, duplicateA, duplicateB, conditionallyHidden, ownExternal, contextHidden, restoreItem, permanentDeleteItem, nestedMenu);
for (const node of popups.get("zotero-itemmenu").children) node.parentNode = popups.get("zotero-itemmenu");
const collectionItem = element("universal-plugin-annotation-overview", "批注总览…");
const collectionOnlyIconItem = element("editSelectedCollection", "", "menuitem", "true");
collectionOnlyIconItem.setAttribute("class", "zotero-menuitem-edit-collection");
popups.get("zotero-collectionmenu").children.push(collectionItem, collectionOnlyIconItem, emptyTrashItem);
collectionItem.parentNode = popups.get("zotero-collectionmenu");
collectionOnlyIconItem.parentNode = popups.get("zotero-collectionmenu");
function descendants(node) {
  return (node.children || []).flatMap((child) => [child, ...descendants(child)]);
}
for (const popup of popups.values()) popup.querySelectorAll = () => descendants(popup).filter((node) => ["menuitem", "menu", "menupopup"].includes(node.localName));

const documentListeners = new Map();
const doc = {
  documentElement: { append() {}, remove() {} },
  createElement: (localName) => {
    const node = element("", "", localName);
    node.remove = () => {};
    return node;
  },
  getElementById: (id) => popups.get(id) || null,
  addEventListener: (type, listener) => {
    if (!documentListeners.has(type)) documentListeners.set(type, new Set());
    documentListeners.get(type).add(listener);
  },
  removeEventListener: (type, listener) => documentListeners.get(type)?.delete(listener),
  querySelectorAll: () => []
};
doc.createXULElement = (localName) => {
  const node = element("", "", localName);
  node.remove = () => {
    const list = popups.get("zotero-itemmenu").children;
    const index = list.indexOf(node);
    if (index >= 0) list.splice(index, 1);
  };
  return node;
};
for (const popup of popups.values()) popup.append = (...nodes) => {
  for (const node of nodes) { node.parentNode = popup; popup.children.push(node); }
};
Object.defineProperty(native, "remove", { value() { const list = popups.get("zotero-itemmenu").children; list.splice(list.indexOf(this), 1); } });
let trashContext = false;
const win = { document: doc, ZoteroPane: { itemsView: {}, getCollectionTreeRows: () => [{ isTrash: () => trashContext }] }, setTimeout: (fn) => 1, clearTimeout() {} };
const preferences = new Map([
  ["remarks-column.features.archive", false],
  ["remarks-column.features.annotations", false]
]);
const context = {
  Zotero: {
    Prefs: {
      get: (key) => preferences.get(key),
      set: (key, value) => preferences.set(key, value)
    },
    getMainWindows: () => [win],
    getMainWindow: () => win,
    logError: (error) => { throw error; }
  }
};
const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');
vm.runInNewContext(`${source.slice(0, exportsAt)}globalThis.__test = {
  CONTEXT_MENU_MANAGER_KEY, CONTEXT_MENU_MANAGED_ATTR, OWN_CONTEXT_MENU_DEFINITIONS, getContextMenuRules,
  isContextMenuVisible, getContextMenuEntryKey, getManagedContextMenuElements,
  isContextMenuHiddenValue, isContextMenuElementHidden, isContextMenuElementAvailable, isTrashContextMenuElement,
  applyContextMenuRulesToWindow, getContextMenuCatalog, getContextMenuSource, setContextMenuVisible,
  installContextMenuManager, removeContextMenuManager, CONTEXT_MENU_SCENES, CONTEXT_MENU_ENABLED_PREF
};`, context);
const plugin = context.__test;

assert.strictEqual(plugin.isContextMenuVisible(plugin.CONTEXT_MENU_MANAGER_KEY), true);
assert.strictEqual(plugin.isContextMenuVisible("unknown"), true);
const entries = plugin.getManagedContextMenuElements(doc);
const duplicateKeys = entries.filter((entry) => entry.element === duplicateA || entry.element === duplicateB)
  .map((entry) => entry.key);
assert.strictEqual(duplicateKeys.length, 2);
assert.notStrictEqual(duplicateKeys[0], duplicateKeys[1], "同名无 ID 菜单必须使用不同稳定键");
const nativeKey = plugin.getContextMenuEntryKey(native, popups.get("zotero-itemmenu"));
assert.strictEqual(nativeKey, "zotero-itemmenu::id:zotero-itemmenu-native");

plugin.installContextMenuManager(win);
assert(popups.get("zotero-itemmenu").children.some((entry) => entry.id === "universal-plugin-manage-context-menus"));
assert.strictEqual(nestedTrailingSeparator.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), "true", "嵌套子菜单尾部分隔线也应隐藏");
for (const listener of documentListeners.get("popupshowing") || []) listener({ target: nestedPopup });
for (const listener of documentListeners.get("popupshown") || []) listener({ target: nestedPopup });
assert.strictEqual(nestedTrailingSeparator.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), "true", "子菜单打开时应重新整理分隔线");
nestedTrailingSeparator.removeAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR);
for (const listener of documentListeners.get("popupshown") || []) listener({ target: nestedPopup });
assert.strictEqual(nestedTrailingSeparator.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), "true", "异步构建完成后的空白分隔线也应再次收拢");
plugin.setContextMenuVisible(nativeKey, false);
plugin.applyContextMenuRulesToWindow(win);
assert.strictEqual(native.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), "true", "隐藏规则必须标记真实菜单元素");
assert.strictEqual(native.getAttribute("hidden"), null, "插件隐藏不得改写 Zotero 的 hidden 属性");
plugin.setContextMenuVisible(nativeKey, true);
plugin.applyContextMenuRulesToWindow(win);
assert.strictEqual(native.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), null, "恢复显示时必须移除插件标记");
assert.strictEqual(native.getAttribute("hidden"), null, "恢复显示时不得改写 Zotero 的 hidden 属性");
assert.strictEqual(conditionallyHidden.getAttribute("hidden"), "true", "不得破坏 Zotero 原本的条件隐藏");
native.setAttribute("hidden", "true");
plugin.applyContextMenuRulesToWindow(win);
assert.strictEqual(native.getAttribute("hidden"), "true", "Zotero 后续设置的条件隐藏不得被强行清除");
native.removeAttribute("hidden");

// Regression: Zotero rebuilds the library/collection menu with hidden="false"
// for visible native items and hidden="true" for scene-only items. Plugin rules
// use a separate marker, so restoring a user-visible rule cannot disturb this.
assert.strictEqual(plugin.isContextMenuHiddenValue("false"), false);
assert.strictEqual(plugin.isContextMenuHiddenValue("true"), true);
assert.strictEqual(plugin.isContextMenuElementHidden(collectionOnlyIconItem), true);
const collectionOnlyKey = plugin.getContextMenuEntryKey(collectionOnlyIconItem, popups.get("zotero-collectionmenu"));
plugin.setContextMenuVisible(collectionOnlyKey, false);
assert.strictEqual(collectionOnlyIconItem.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), "true");
assert.strictEqual(collectionOnlyIconItem.getAttribute("hidden"), "true", "插件隐藏不得覆盖场景隐藏");
collectionOnlyIconItem.setAttribute("hidden", "true"); // Zotero rebuilds for library row
plugin.setContextMenuVisible(collectionOnlyKey, true);
assert.strictEqual(collectionOnlyIconItem.getAttribute("hidden"), "true", "恢复显示时仍应尊重 Zotero 的场景隐藏");
collectionOnlyIconItem.setAttribute("hidden", "false"); // Zotero rebuilds for collection row
plugin.applyContextMenuRulesToWindow(win);
assert.strictEqual(collectionOnlyIconItem.getAttribute("hidden"), "false", "hidden=false 应按可见处理");
assert.strictEqual(plugin.isContextMenuElementHidden(collectionOnlyIconItem), false);

const addonKey = plugin.getContextMenuEntryKey(addonItem, popups.get("zotero-itemmenu"));
plugin.setContextMenuVisible(addonKey, false);
assert.strictEqual(separatorBeforeAddon.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), null, "保留前后均有可见项的分隔线");
assert.strictEqual(separatorAfterAddon.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), "true", "隐藏菜单后应折叠多余分隔线");
plugin.setContextMenuVisible(addonKey, true);
assert.strictEqual(separatorAfterAddon.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), null, "恢复菜单后应恢复分隔线");

plugin.setContextMenuVisible(nativeKey, false);
preferences.set(plugin.CONTEXT_MENU_ENABLED_PREF, false);
plugin.removeContextMenuManager(win);
assert(!popups.get("zotero-itemmenu").children.some((entry) => entry.id === "universal-plugin-manage-context-menus"));
assert.strictEqual(native.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), null, "关闭总开关必须恢复被隐藏的菜单");
assert.strictEqual(separatorAfterAddon.getAttribute(plugin.CONTEXT_MENU_MANAGED_ATTR), null, "关闭总开关必须恢复分隔线");
assert.strictEqual(conditionallyHidden.getAttribute("hidden"), "true");
plugin.installContextMenuManager(win);
assert(!popups.get("zotero-itemmenu").children.some((entry) => entry.id === "universal-plugin-manage-context-menus"), "关闭时不得安装管理入口");
preferences.set(plugin.CONTEXT_MENU_ENABLED_PREF, true);
plugin.installContextMenuManager(win);
assert(popups.get("zotero-itemmenu").children.some((entry) => entry.id === "universal-plugin-manage-context-menus"));
plugin.setContextMenuVisible(nativeKey, true);
plugin.removeContextMenuManager(win);

const addons = [{ id: "better-bibtex@iris-ways.org", name: "Better BibTeX" }];
const catalog = plugin.getContextMenuCatalog(win, addons);
assert.strictEqual(catalog.filter((entry) => entry.source === "万能插件").length, plugin.OWN_CONTEXT_MENU_DEFINITIONS.length);
assert(catalog.some((entry) => entry.key === nativeKey && entry.source === "Zotero 默认" && entry.sourceKind === "default"));
assert(catalog.some((entry) => entry.label === "打开 PDF" && entry.scene === "条目"));
assert(catalog.some((entry) => entry.label === "导出 LaTeX" && entry.source === "Better BibTeX" && entry.sourceKind === "plugin"));
assert(catalog.some((entry) => entry.label === "某插件动作" && entry.source === "第三方插件（未标识）" && entry.sourceKind === "unknown"));
assert(catalog.some((entry) => entry.label === "批注总览…" && entry.scene === "文件夹"));
assert(!catalog.some((entry) => entry.label === "其他场景专属"), "当前场景隐藏且未管理的菜单不应列出");
assert(!catalog.some((entry) => entry.label === "还原条目" || entry.label === "从文献库中删除" || entry.label === "清空回收站…"), "普通场景不应列出回收站专属功能");
trashContext = true;
restoreItem.removeAttribute("hidden");
permanentDeleteItem.removeAttribute("hidden");
emptyTrashItem.removeAttribute("hidden");
const trashCatalog = plugin.getContextMenuCatalog(win, addons);
assert(trashCatalog.some((entry) => entry.label === "还原条目" && entry.scene === "回收站"));
assert(trashCatalog.some((entry) => entry.label === "从文献库中删除" && entry.scene === "回收站"));
assert(trashCatalog.some((entry) => entry.label === "清空回收站…" && entry.scene === "回收站"));
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.CONTEXT_MENU_SCENES.map((entry) => entry.label))), ["条目", "文件夹", "回收站", "标签", "工具", "阅读器批注"]);
assert.strictEqual(plugin.getContextMenuSource(native, popups.get("zotero-itemmenu"), addons).sourceKind, "default");
assert.strictEqual(catalog.find((entry) => entry.key === plugin.CONTEXT_MENU_MANAGER_KEY).protected, true);
assert(!catalog.some((entry) => entry.label === "用其他阅读器打开 PDF" && entry.source !== "万能插件"), "本插件菜单不能重复列出");

// Test setter persistence and protected entry independently of the window state.
assert.strictEqual(plugin.setContextMenuVisible(plugin.CONTEXT_MENU_MANAGER_KEY, false), false);
assert.strictEqual(plugin.isContextMenuVisible(nativeKey), true);
plugin.setContextMenuVisible(nativeKey, false);
assert.strictEqual(plugin.isContextMenuVisible(nativeKey), false);
assert.strictEqual(JSON.parse(preferences.get("remarks-column.contextMenus.rules"))[nativeKey], false);
plugin.setContextMenuVisible(nativeKey, true);
assert.strictEqual(plugin.isContextMenuVisible(nativeKey), true);

preferences.set("remarks-column.contextMenus.rules", "not-json");
assert.deepStrictEqual(JSON.parse(JSON.stringify(plugin.getContextMenuRules())), {});
assert.strictEqual(plugin.isContextMenuVisible(nativeKey), true);
preferences.set("remarks-column.contextMenus.rules", { [nativeKey]: false });
assert.strictEqual(plugin.isContextMenuVisible(nativeKey), false, "兼容偏好 API 直接返回对象的情况");

console.log("context-menu-manager tests passed");
