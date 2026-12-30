const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JSDOM } = require("jsdom");

const glassMod = require("./glass-theme-pet.js");
const cssText = fs.readFileSync("./glass-theme.css", "utf8");
const xhtmlText = fs.readFileSync("./preferences.xhtml", "utf8");
const bootstrapText = fs.readFileSync("./bootstrap.js", "utf8");

// 1. 零卡顿 CSS 静态守卫检查
assert.ok(cssText.includes(':root[data-up-glass-theme="dark"]'), "应定义暗色液态玻璃主题");
assert.ok(cssText.includes(':root[data-up-glass-theme="light"]'), "应定义浅色液态玻璃主题");
assert.ok(cssText.includes("--material-text:"), "应覆盖 --material-text 确保 AI 侧栏在暗色模式下文字清晰可读");
assert.ok(cssText.includes(".virtualized-table .row.odd"), "应覆盖虚拟列表奇偶斑马纹，防止暗色模式出现白底行");
assert.ok(cssText.includes(".upra-shell.upra-main-dock"), "应完整适配右侧 AI 多文献分析侧栏玻璃样式");
assert.ok(cssText.includes("#zotero-tb-search > *"), "应消除搜索框内外双层椭圆边框");
assert.ok(cssText.includes("#3b82f6") && cssText.includes("#2563eb"), "应采用冰曜蓝学术液态玻璃配色体系");
assert.ok(cssText.includes(".row.selected .upl-status"), "应修复浅色/暗色选中行中状态徽章可读性");
assert.ok(cssText.includes("#zotero-prefs") && cssText.includes("#categories .category"), "应适配 Zotero 设置窗口实现全局主题");
assert.ok(fs.readFileSync("./preferences.css", "utf8").includes(':root[data-up-glass-theme="dark"] .universal-pref-shell'), "设置页应支持全局液态玻璃暗色与浅色同步");
assert.ok(fs.readFileSync("./reader-assistant.js", "utf8").includes('data-role="options-drawer" hidden'), "AI 侧栏高级选项默认应折叠收纳，把空间留给对话区");
assert.ok(cssText.includes("prefers-reduced-motion: reduce"), "应尊重系统减弱动画偏好");
assert.ok(cssText.includes(':root[data-up-glass-idle="true"]'), "窗口失焦时应自动暂停背景动效");
// 确认绝不对虚拟列表行（.row）或 PDF 画布（.canvasWrapper / .page）使用 backdrop-filter
const cssRules = cssText.split("}");
for (const rule of cssRules) {
  const [selector = "", body = ""] = rule.split("{");
  if (/\.row\b|#zotero-items-tree\b|#zotero-collections-tree\b|\.canvasWrapper\b|\.page\b/.test(selector)) {
    assert.equal(/backdrop-filter\s*:/i.test(body), false, `禁止对列表行或 PDF 画布使用 backdrop-filter: ${selector.trim()}`);
  }
}

// 2. 工作量增量统计与历史缓存融合测试（零全库扫描）
const baseDate = new Date();
let stats = glassMod.normalizeStats({});
stats = glassMod.recordReadingTick(stats, { itemKey: "1-PAPER1", deltaSeconds: 600, pageChanged: true, now: baseDate });
stats = glassMod.recordReadingTick(stats, { itemKey: "1-PAPER1", deltaSeconds: 600, pageChanged: true, now: baseDate });
stats = glassMod.recordReadingTick(stats, { itemKey: "1-PAPER2", deltaSeconds: 900, pageChanged: true, now: baseDate });
stats = glassMod.recordAnnotationEvent(stats, { now: baseDate });
stats = glassMod.recordAnnotationEvent(stats, { now: baseDate });
const yesterday = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - 1, 18, 0, 0);
stats = glassMod.recordReadingTick(stats, { itemKey: "1-PAPER0", deltaSeconds: 1800, now: yesterday });

const historyReading = {
  "1-OLD1": { page: 10, data: { 0: 1200, 1: 1800 } },
  "1-PAPER1": { page: 8, data: { 0: 1200 } }
};
const summary = glassMod.summarizeWorkload(stats, historyReading, {
  dailyGoalMinutes: 60,
  now: baseDate,
  activeTitle: "Rural being: Merleau-Ponty, embodied perception"
});
assert.equal(summary.todayPapers, 2, "今日应统计 2 篇去重文献");
assert.equal(summary.todayMinutes, 35, "今日应统计 35 分钟");
assert.equal(summary.todayAnnotations, 2, "今日应统计 2 条批注");
assert.equal(summary.totalPapers, 4, "累计应融合历史 libraryReading 与日常记录（4 篇）");
assert.equal(summary.streakDays, 2, "应识别连续 2 天阅读");
assert.equal(summary.last7Days.length, 7, "应生成 7 天趋势柱数据");
assert.equal(summary.mood, "reading", "打开 PDF 标题时宠物应显示阅读中状态");
assert.equal(summary.level, 2, "累计超过 60 分钟应升至 Lv.2");

const goalSummary = glassMod.summarizeWorkload(
  glassMod.recordReadingTick(stats, { itemKey: "1-PAPER2", deltaSeconds: 2000, now: baseDate }),
  historyReading,
  { dailyGoalMinutes: 60, now: baseDate }
);
assert.equal(goalSummary.mood, "goal", "达成今日目标后应切换至已达标状态");
assert.equal(goalSummary.goalPercent, 100);

// 3. 图 2 红线工具栏控件（开关 + 浅色/暗色双图标）与 Zotero 宠物 DOM 交互测试
const dom = new JSDOM(`<!doctype html><html><head></head><body>
  <div id="zotero-pane">
    <div id="zotero-collections-pane">
      <div id="zotero-collections-toolbar">
        <button id="zotero-tb-collection-add" type="button">新建分类</button>
        <span class="spacer"></span>
        <button id="zotero-tb-collection-search" type="button">搜索</button>
      </div>
      <div id="zotero-collections-tree"></div>
      <div id="zotero-tag-selector-container"></div>
    </div>
  </div>
</body></html>`, { pretendToBeVisual: true });

const win = dom.window;
const doc = win.document;
const cfg = {
  themeEnabled: true,
  themeMode: "dark",
  motionEnabled: true,
  petEnabled: true,
  petSpecies: "owl",
  petCollapsed: false,
  dailyGoalMinutes: 60
};

const runtime = glassMod.create({
  css: cssText,
  getConfig: () => ({ ...cfg }),
  updateConfig: (patch) => Object.assign(cfg, patch),
  getStats: () => stats,
  getLibraryReading: () => historyReading,
  getActiveTitle: () => ""
});

runtime.attach(win);

// 验证挂载位置：紧跟在 #zotero-tb-collection-add 之后（图 2 红线位置）
const addBtn = doc.getElementById("zotero-tb-collection-add");
const controls = doc.getElementById("up-glass-toolbar-controls");
assert.ok(controls, "应在左侧分类栏顶部工具栏挂载主题控制组");
assert.equal(addBtn.nextElementSibling, controls, "主题控制组应紧邻左侧新建分类按钮之后（图 2 红线位置）");
assert.equal(controls.querySelectorAll("button.up-glass-tb-btn").length, 3, "应包含主题开关、浅色、暗色共 3 个矢量图标按钮");
assert.equal(controls.querySelectorAll("svg").length, 3, "所有图标均应为 SVG，不得使用 Emoji");
assert.equal(doc.documentElement.getAttribute("data-up-glass-theme"), "dark");
assert.equal(doc.documentElement.getAttribute("data-up-glass-motion"), "on");

// 点击主题开关 -> 关闭主题，立即还原原生样式属性
controls.querySelector('[data-action="toggle-theme"]').click();
assert.equal(cfg.themeEnabled, false);
assert.equal(doc.documentElement.getAttribute("data-up-glass-theme"), null, "关闭主题后应彻底移除主题属性恢复原生 Zotero");

// 点击浅色图标 -> 自动开启并切换到浅色液态玻璃
controls.querySelector('[data-action="mode-light"]').click();
assert.equal(cfg.themeEnabled, true);
assert.equal(cfg.themeMode, "light");
assert.equal(doc.documentElement.getAttribute("data-up-glass-theme"), "light");
assert.equal(controls.querySelector('[data-action="mode-light"]').getAttribute("aria-pressed"), "true");

// 点击暗色图标 -> 切换到暗色液态玻璃
controls.querySelector('[data-action="mode-dark"]').click();
assert.equal(cfg.themeMode, "dark");
assert.equal(doc.documentElement.getAttribute("data-up-glass-theme"), "dark");

// 窗口失焦 / 聚焦 -> 自动暂停与恢复背景动效
win.dispatchEvent(new win.Event("blur"));
assert.equal(doc.documentElement.getAttribute("data-up-glass-idle"), "true");
win.dispatchEvent(new win.Event("focus"));
assert.equal(doc.documentElement.getAttribute("data-up-glass-idle"), null);

// 宠物卡片挂载与点击展开液态玻璃仪表盘
const petDock = doc.getElementById("up-zotero-pet-dock");
const petPop = doc.getElementById("up-zotero-pet-popover");
assert.ok(petDock, "应在左侧栏底部挂载 Zotero 科研宠物");
assert.ok(petPop && petPop.hidden, "仪表盘默认应折叠隐藏");
petDock.querySelector(".up-pet-row").click();
assert.equal(petPop.hidden, false, "点击宠物应展开液态玻璃工作量仪表盘");
assert.ok(petPop.textContent.includes("2 篇"), "仪表盘应展示今日阅读篇数");
assert.ok(petPop.textContent.includes("4 篇"), "仪表盘应展示累计阅读篇数");
assert.equal(petPop.querySelectorAll(".up-pet-bar").length, 7, "仪表盘应展示 7 日柱状图");

// 切换宠物形象与每日目标
petPop.querySelector('[data-species="cat"]').click();
assert.equal(cfg.petSpecies, "cat");
assert.ok(petPop.textContent.includes("科研橘猫"));
petPop.querySelector(".up-pet-goal-btn").click();
assert.equal(cfg.dailyGoalMinutes, 90);

// Esc 关闭仪表盘，点击折叠按钮切换为单行胶囊
doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape" }));
assert.equal(petPop.hidden, true, "按 Esc 应关闭工作量仪表盘");
petDock.querySelector('[data-pet-action="collapse"]').click();
assert.equal(cfg.petCollapsed, true);
assert.equal(petDock.classList.contains("collapsed"), true);

// 卸载与停用清理对称性
runtime.stop();
assert.equal(doc.getElementById("up-glass-toolbar-controls"), null, "stop 后应彻底移除红线控件");
assert.equal(doc.getElementById("up-zotero-pet-dock"), null, "stop 后应彻底移除宠物卡片");
assert.equal(doc.getElementById("up-zotero-pet-popover"), null, "stop 后应彻底移除宠物仪表盘");
assert.equal(doc.getElementById("up-glass-theme-stylesheet"), null, "stop 后应彻底移除主题样式表");
assert.equal(doc.documentElement.getAttribute("data-up-glass-theme"), null);
win.close();

// 4. 设置页与同步白名单检查
for (const id of [
  "up-sec-theme",
  "universal-theme-enabled",
  "universal-theme-mode",
  "universal-theme-motion",
  "universal-pet-enabled",
  "universal-pet-species",
  "universal-pet-goal"
]) {
  assert.ok(xhtmlText.includes(`id="${id}"`), `preferences.xhtml 应包含控件 #${id}`);
}
assert.ok(bootstrapText.includes("THEME_ENABLED_PREF") && bootstrapText.includes("PET_ENABLED_PREF"), "bootstrap.js 应注册并同步主题与宠物偏好");

// 5. Zotero.Notifier 合法类型回归守卫（防止误传 'annotation' 导致 startup() 中断）
const VALID_NOTIFIER_TYPES = new Set([
  "item", "collection", "collection-item", "item-tag", "tag",
  "search", "share", "tab", "setting", "feed", "feedItem", "group"
]);
for (const m of bootstrapText.matchAll(/Notifier\.registerObserver\([\s\S]*?,\s*\[([^\]]+)\]/g)) {
  const types = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
  assert.ok(types.length > 0, "Notifier.registerObserver 必须声明至少一个合法类型");
  for (const t of types) {
    assert.ok(VALID_NOTIFIER_TYPES.has(t), `Zotero.Notifier 不支持非法类型 '${t}'（会导致启动中断）`);
  }
}

// 6. 无 #zotero-collections-toolbar ID 时仍可通过 #zotero-collections-tree 前置工具栏正确挂载
const fallbackDom = new JSDOM(`<!doctype html><html><body>
  <div id="zotero-collections-pane">
    <div class="toolbar"><button id="btn-new" type="button">+</button><button id="btn-find" type="button">Q</button></div>
    <div id="zotero-collections-tree"></div>
  </div>
</body></html>`);
const fbRuntime = glassMod.create({ css: cssText, getConfig: () => ({ ...cfg }), updateConfig: () => {}, getStats: () => stats, getLibraryReading: () => ({}) });
fbRuntime.attach(fallbackDom.window);
assert.equal(fallbackDom.window.document.getElementById("btn-new").nextElementSibling.id, "up-glass-toolbar-controls", "回退路径也应紧跟新建分类按钮挂载");
fbRuntime.stop();
fallbackDom.window.close();

// 7. 全局多窗口主题同步（设置页 / 弹窗 attachSubWindow 不挂载左侧红线图标与宠物，但实时跟随主窗口切换明暗）
const prefDom = new JSDOM(`<!doctype html><html><head></head><body><div id="zotero-prefs"></div></body></html>`);
const subCfg = { themeEnabled: true, themeMode: "dark", motionEnabled: true, petEnabled: true, petSpecies: "owl", petCollapsed: false, dailyGoalMinutes: 60 };
const globalRt = glassMod.create({ css: cssText, getConfig: () => ({ ...subCfg }), updateConfig: (p) => Object.assign(subCfg, p), getStats: () => stats, getLibraryReading: () => ({}) });
globalRt.attachSubWindow(prefDom.window);
assert.equal(prefDom.window.document.documentElement.getAttribute("data-up-glass-theme"), "dark", "子窗口应自动套用全局暗色液态玻璃");
assert.equal(prefDom.window.document.getElementById("up-glass-toolbar-controls"), null, "子窗口不应挂载主界面红线控件");
assert.equal(prefDom.window.document.getElementById("up-zotero-pet-dock"), null, "子窗口不应挂载主界面宠物");
subCfg.themeMode = "light";
globalRt.refreshAll();
assert.equal(prefDom.window.document.documentElement.getAttribute("data-up-glass-theme"), "light", "主窗口切换浅色时已打开的设置页应实时同步");
globalRt.stop();
assert.equal(prefDom.window.document.documentElement.getAttribute("data-up-glass-theme"), null, "卸载后子窗口应清理全局主题");
prefDom.window.close();

console.log("glass-theme-pet tests passed");
