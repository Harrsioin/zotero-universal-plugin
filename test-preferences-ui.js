const assert = require("assert");
const fs = require("fs");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const prefsCSS = fs.readFileSync("./preferences.css", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const settingsXHTML = fs.readFileSync("./library-style-settings.xhtml", "utf8");
const settingsCSS = fs.readFileSync("./library-style-settings.css", "utf8");
const settingsJS = fs.readFileSync("./library-style-settings.js", "utf8");

// ---- 所有原控件 ID 必须保留，避免偏好绑定失效 ----
const requiredIds = [
  "universal-style-enabled", "universal-style-title-shortcut", "universal-style-features", "universal-style-rating-storage",
  "universal-style-import", "universal-style-status",
  "universal-annotation-auto-tags", "universal-annotation-auto-tags-highlight", "universal-annotation-auto-tags-underline",
  "universal-annotation-auto-tags-note", "universal-annotation-format-text", "universal-annotation-color-hints",
  "universal-color-tag-editor", "universal-reset-colors",
  "universal-pdf-reader-1-name", "universal-pdf-reader-1-command", "universal-pdf-reader-1-args", "universal-pdf-reader-1-browse", "universal-pdf-reader-1-summary",
  "universal-pdf-reader-2-name", "universal-pdf-reader-2-command", "universal-pdf-reader-2-args", "universal-pdf-reader-2-browse", "universal-pdf-reader-2-summary",
  "universal-pdf-reader-3-name", "universal-pdf-reader-3-command", "universal-pdf-reader-3-args", "universal-pdf-reader-3-browse", "universal-pdf-reader-3-summary",
  "universal-pdf-reader-status",
  "universal-obsidian-vault", "universal-obsidian-folder", "universal-obsidian-template", "universal-obsidian-vault-browse",
  "universal-obsidian-template-reset", "universal-obsidian-status",
  "universal-obsidian-note-fields", "universal-obsidian-note-field-custom", "universal-obsidian-note-field-add", "universal-obsidian-note-fields-reset",
  "universal-translate-api-url", "universal-translate-api-key", "universal-translate-model", "universal-translate-target",
  "universal-translate-test", "universal-translate-status", "universal-translate-key-toggle",
  "universal-ai-profile", "universal-ai-profile-add", "universal-ai-profile-remove", "universal-ai-profile-name",
  "universal-ai-provider", "universal-translate-temperature", "universal-translate-max-tokens", "universal-translate-reasoning",
  "universal-ai-protocol-hint", "universal-ai-web-search-key",
  "universal-ai-memory-enabled", "universal-ai-memory-user", "universal-ai-memory-agents", "universal-ai-memory-library",
  "universal-ai-memory-save", "universal-ai-memory-clear", "universal-ai-memory-status",
  "universal-ai-selection-popup", "universal-ai-note-inline",
  "universal-assistant-prompts", "universal-assistant-prompt-add", "universal-assistant-prompts-reset", "universal-assistant-prompts-status",
  "universal-assistant-prompt-scope-reader", "universal-assistant-prompt-scope-main",
  "universal-prompt-modal", "universal-prompt-modal-title", "universal-prompt-modal-label", "universal-prompt-modal-text",
  "universal-prompt-modal-save", "universal-prompt-modal-cancel", "universal-prompt-modal-close", "universal-assistant-prompt-modal-status",
  "universal-dedupe-enabled", "universal-dedupe-action", "universal-dedupe-master",
  "universal-enable-remarks", "universal-enable-paragraph", "universal-enable-tags", "universal-enable-workflow-tags",
  "universal-enable-archive", "universal-archive-collection", "universal-archive-collection-refresh",
  "universal-sort-rules", "universal-coding-projects", "universal-add-coding-project",
  "universal-enable-annotations", "universal-context-menu-manager", "universal-enable-context-menus", "universal-context-menu-open",
  "universal-sync-save", "universal-sync-load", "universal-sync-status"
];
for (const id of requiredIds) assert.ok(prefsXHTML.includes(`id="${id}"`), "缺少设置控件 " + id);

// ---- 每个偏好绑定引用的 ID 都存在 ----
const boundIds = [...prefsJS.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map((m) => m[1]);
for (const id of new Set(boundIds)) {
  if (["zotero-prefpane-universal-plugin", "universal-translate-key-toggle"].includes(id)) continue;
  assert.ok(prefsXHTML.includes(`id="${id}"`) || settingsXHTML.includes(`id="${id}"`), "preferences.js 引用了不存在的控件 " + id);
}

// ---- 美化样式与交互 ----
assert.match(prefsCSS, /\.up-hero\s*\{/);
assert.match(prefsCSS, /\.up-group\s*\{/);
assert.match(prefsCSS, /\.up-grid\s*\{/);
assert.match(prefsXHTML, /class="up-group"/);
assert.match(prefsXHTML, /class="up-grid"/);
assert.match(prefsXHTML, /class="up-reader-cards"/);
assert.match(prefsXHTML, /class="up-layout"/);
assert.match(prefsXHTML, /class="up-content"/);
assert.match(prefsXHTML, /class="up-nav-group"/);
assert.match(prefsCSS, /\.up-layout\s*\{/);
assert.match(prefsCSS, /\.up-nav-group\s*\{/);
assert.match(prefsCSS, /\.up-quicknav a\.active\s*\{/);
assert.match(prefsJS, /function bindSettingsNav\(doc\)/);
assert.match(prefsXHTML, /class="up-obsidian-grid"/);
assert.equal((prefsXHTML.match(/class="up-group"/g) || []).length, 4, "设置页应分为四个功能组");
assert.doesNotMatch(prefsXHTML, /所有修改都会立即保存并应用/, "移除大段/冗余介绍文字");
assert.doesNotMatch(prefsXHTML, /up-hint-panel/, "移除大段功能说明面板");
assert.match(prefsCSS, /\.up-card-head\s*\{/);
assert.match(prefsXHTML, /class="up-card up-card-ai"/);
assert.match(prefsCSS, /border-radius:\s*var\(--up-radius\)/);
assert.match(prefsCSS, /\.up-toggle input\[type="checkbox"\]:checked/);
assert.match(prefsCSS, /@media \(prefers-color-scheme: dark\)/);
assert.match(prefsJS, /up-feature-row/);
assert.match(prefsJS, /STYLE_FEATURE_DESCRIPTIONS/);
assert.match(prefsJS, /keyInput\.type = revealed \? "password" : "text"/);
assert.match(prefsJS, /up-note-field-option/);
assert.match(prefsJS, /DEFAULT_OBSIDIAN_NOTE_FIELDS = Object\.freeze\(\["研究问题", "方法数据", "核心结论", "我的判断", "tags"\]\)/);
assert.match(prefsXHTML, /id="universal-obsidian-note-fields"/);
assert.match(prefsXHTML, /id="universal-assistant-prompts"/);
assert.match(prefsJS, /assistantPrompts: "remarks-column\.assistant\.prompts"/);
assert.match(prefsJS, /function bindAssistantPrompts\(doc\)/);
assert.match(prefsJS, /universal-prompt-row/);
assert.match(prefsJS, /bindAssistantPrompts\(doc\)/);
assert.match(prefsJS, /assistantPromptsMain: "remarks-column\.assistant\.prompts\.main"/);
assert.match(prefsJS, /DEFAULT_MAIN_ASSISTANT_PROMPTS/);
assert.match(prefsJS, /PROMPT_SCOPES = Object\.freeze/);
assert.match(prefsJS, /universal-prompt-modal/);
assert.match(prefsJS, /openModal\("edit", item\)/);
assert.match(prefsCSS, /\.up-prompt-modal\s*\{/);
assert.match(prefsCSS, /\.up-prompt-tab\.active/);
assert.equal((prefsXHTML.match(/data-prompt-scope=/g) || []).length, 2, "设置页应有阅读界面/主界面两个提示词标签");
assert.match(prefsXHTML, /AI 提示词库/);
assert.match(prefsXHTML, /AI 多文献分析/);
assert.match(settingsCSS, /\.up-dialog-head\s*\{/);
assert.match(settingsJS, /显示标题译文/);
assert.match(settingsJS, /up-range-value/);
assert.match(settingsXHTML, /id="title"/);
assert.match(settingsXHTML, /id="fields"/);
assert.match(settingsXHTML, /id="set"/);
assert.match(settingsXHTML, /id="cancel"/);
assert.match(settingsXHTML, /id="error"/);

assert.match(prefsJS, /function bindTranslate\(doc\)/);
assert.match(prefsJS, /getAIProfiles/);
assert.match(prefsJS, /saveAIProfiles/);
assert.match(prefsJS, /getAIProviders/);
assert.match(prefsJS, /universal-ai-profile-add/);
assert.match(prefsJS, /universal-translate-reasoning/);
assert.match(prefsXHTML, /模型配置/);
assert.match(prefsXHTML, /id="universal-translate-temperature"/);
assert.match(prefsXHTML, /id="universal-translate-max-tokens"/);
assert.match(prefsXHTML, /id="universal-translate-reasoning"/);
assert.match(prefsCSS, /\.up-ai-profile-bar/);
assert.match(prefsJS, /function bindMemory\(doc\)/);
assert.match(prefsJS, /bindTranslate\(doc\); bindMemory\(doc\)/);
assert.match(prefsJS, /aiMemoryEnabled: "remarks-column\.ai\.memoryEnabled"/);
assert.match(prefsXHTML, /id="up-sec-memory"/);
assert.match(prefsXHTML, /up-card-memory/);
assert.match(prefsCSS, /\.up-memory-grid/);
assert.match(prefsXHTML, /href="#up-sec-memory"/);
assert.match(prefsJS, /aiSelectionPopup: "remarks-column\.ai\.selectionPopup"/);
assert.match(prefsJS, /aiNoteInline: "remarks-column\.ai\.noteInline"/);
assert.match(prefsXHTML, /id="universal-ai-selection-popup"/);
assert.match(prefsXHTML, /id="universal-ai-note-inline"/);
assert.match(prefsCSS, /\.up-ai-extra-row/);
assert.match(prefsJS, /aiWebSearchKey: "remarks-column\.ai\.webSearchKey"/);
assert.match(prefsXHTML, /id="universal-ai-web-search-key"/);
assert.match(prefsXHTML, /id="universal-translate-reasoning"><html:option/, "推理强度下拉必须使用 html:option，避免 XUL 命名空间下选项为空");
assert.match(prefsCSS, /input\[type="number"\]/, "数字输入框必须与文本输入框保持统一样式");
assert.match(prefsCSS, /\.universal-prompt-open\s*\{[\s\S]*?height:\s*auto;/, "提示词条目按钮不得固定高度导致文字竖向裁切");

console.log("preferences-ui: all preference controls retained, beautified cards/toggles/dark theme structure passed");
