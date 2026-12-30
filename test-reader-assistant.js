const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const assistantSource = fs.readFileSync("./reader-assistant.js", "utf8");
const assistantCSS = fs.readFileSync("./reader-assistant.css", "utf8");
const studySource = fs.readFileSync("./reader-study.js", "utf8");
const studyCSS = fs.readFileSync("./reader-study.css", "utf8");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const Assistant = require("./reader-assistant.js");

// ---- static wiring checks ----
assert.match(source, /READER_AI_BUTTON_ID = "universal-plugin-reader-ai-button"/);
assert.match(source, /READER_NOTES_BUTTON_ID = "universal-plugin-reader-notes-button"/);
assert.match(source, /MAIN_AI_BUTTON_ID = "universal-plugin-main-ai-button"/);
assert.match(source, /toggleReaderAssistant\(targetReader, targetDoc, "ai"\)/);
assert.match(source, /function ensureMainAssistantDock\(win\)/);
assert.match(source, /embedded: true,\s*container: itemPane/);
assert.match(source, /getPrompts: \(\) => getAssistantPrompts\("main"\)/);
assert.match(source, /toggleReaderAssistant\(targetReader, targetDoc, "notes"\)/);
assert.match(source, /ensureReaderToolbarButtons\(reader, doc, append\)/);
assert.match(source, /watchReaderToolbar\(reader, doc\)/);
assert.match(source, /MutationObserver/);
assert.match(source, /OBSIDIAN_NOTE_FIELDS_PREF = "remarks-column\.obsidian\.noteFields"/);
assert.match(source, /DEFAULT_OBSIDIAN_NOTE_FIELDS = Object\.freeze\(\["研究问题", "方法数据", "核心结论", "我的判断", "tags"\]\)/);
assert.match(source, /function getObsidianNoteFields\(/);
assert.match(source, /saveQANote: \(payload\) => saveReaderAssistantQANote/);
assert.match(source, /saveQANote: \(payload\) => saveAssistantQANoteForSources/);
assert.match(source, /function renderAssistantQANoteHTML/);
assert.match(source, /note\.parentID = item\.id;/);
assert.match(source, /addMainAiToolbarButton\(win\)/);
assert.match(source, /queueReaderOutlineFromCache\(reader\)/);
assert.match(source, /internal\._updateState\(update\)/);
assert.match(source, /tableofcontents/);
assert.match(studySource, /data-action="outline"/);
assert.match(studySource, /applyOutline\(false\)/);
assert.match(studyCSS, /--uprs-assistant/);
assert.match(assistantCSS, /body\[data-uprs-assistant-open="true"\] #split-view/);
assert.match(assistantCSS, /\.upra-prompt-library/);
assert.match(assistantCSS, /\.upra-table-wrap/);
assert.match(assistantCSS, /\.upra-main-shell/);
assert.match(assistantCSS, /\.upra-main-dock/);
assert.match(assistantCSS, /#zotero-item-pane\.upra-ai-active:not\(\[collapsed="true"\]\) > #zotero-item-pane-content\s*\{\s*visibility:hidden !important;/);
assert.match(assistantCSS, /#zotero-item-pane\[collapsed="true"\] \.upra-shell\.upra-main-dock\s*\{\s*display:none !important;/);
assert.match(assistantCSS, /\.upra-ai-tab/);
assert.match(source, /MAIN_AI_TAB_ID = "universal-plugin-main-ai-tab"/);
assert.match(source, /AI_PANE_ICON = "ai-pane\.svg"/);
assert.match(source, /function ensureMainAssistantTab\(win\)/);
assert.match(source, /function activateMainAssistantTab\(win\)/);
assert.match(source, /addMainAiToolbarButton\(win\);\s*ensureMainAssistantTab\(win\);/);
assert.match(source, /deactivateMainAssistant\(win\)/);
assert.match(assistantSource, /classList\.toggle\("upra-ai-active"/);
assert.match(assistantSource, /function createTemplateDocument\(doc\)/);
assert.match(assistantSource, /const htmlDoc = createTemplateDocument\(doc\);/);
assert.match(assistantSource, /new Parser\(\)\.parseFromString\("<!doctype html><html><head><\/head><body><\/body><\/html>", "text\/html"\)/);
assert.match(assistantSource, /function setRichHTML\(doc, element, html\)/);
assert.match(assistantSource, /setRichHTML\(doc, contentEl, renderMarkdown\(message\.content\)\)/);
assert.match(assistantSource, /while \(stale\) \{ stale\.remove\(\); stale = doc\.getElementById\(panelId\); \}/);
assert.match(assistantSource, /function stopRequest\(\)/);
assert.match(assistantSource, /function attachStreamingView\(\)/);
assert.match(assistantSource, /function ensureStreamingReasoning\(view, message\)/);
assert.match(assistantSource, /const registerController = \(fn\) => \{/);
assert.match(assistantSource, /onController: registerController/);
assert.match(assistantSource, /const onDelta = \(piece\) => \{/);
assert.match(assistantSource, /const onReasoning = \(piece\) => \{/);
assert.match(assistantSource, /state\.streamAbort = \(\) => \{/);
assert.match(assistantSource, /upra-streaming/);
assert.match(assistantSource, /upra-reasoning-body/);
assert.match(assistantSource, /function toolDetailsNode\(message, open = false\)/);
assert.match(assistantSource, /function upsertStreamingTools\(view, message\)/);
assert.match(assistantSource, /data-role="agent-enabled"/);
assert.match(assistantSource, /button\.dataset\.action = "undo-agent"/);
assert.match(assistantSource, /action === "undo-agent"/);
assert.match(assistantSource, /api\.runAgent\(messages, \{/);
assert.match(assistantSource, /normalizeAgentPermission/);
assert.match(assistantCSS, /\.upra-tools\b/);
assert.match(assistantCSS, /\.upra-agent-row/);
assert.match(assistantCSS, /\.upra-tool-undo/);
assert.match(source, /runAgent: \(messages, options = \{\}\) => runAssistantAgent\(\{ source: "reader"/);
assert.match(source, /runAgent: \(messages, options = \{\}\) => runAssistantAgent\(\{ source: "main", win \}/);
assert.match(source, /function buildAssistantAgentTools\(context = \{\}\)/);
assert.match(source, /function undoLastAssistantAgentAction\(win = null/);
assert.match(source, /function toolLibrarySearch\(args = \{\}, context = \{\}\)/);
assert.match(source, /function toolNoteWrite\(args = \{\}, context = \{\}\)/);
assert.match(assistantCSS, /\.upra-stream-text/);
assert.match(assistantCSS, /\.upra-reasoning\b/);
assert.match(assistantCSS, /\.upra-bubble\.upra-streaming/);
assert.match(assistantCSS, /\.upra-msg-stopped/);
assert.match(source, /function callAIChat\(config, messages, options = \{\}\)/);
assert.match(source, /function getAIClientTools\(\)/);
assert.match(source, /function getAIProfiles\(\)/);
assert.match(assistantCSS, /\.upra-note-field-input/);
assert.match(assistantCSS, /\.upra-input-resizer/);
assert.match(assistantCSS, /prefers-color-scheme:\s*dark/);
assert.match(prefsXHTML, /id="universal-obsidian-note-fields"/);
assert.match(prefsXHTML, /id="universal-obsidian-note-field-custom"/);
assert.match(prefsXHTML, /id="universal-obsidian-note-field-add"/);
assert.match(prefsXHTML, /id="universal-obsidian-note-fields-reset"/);
assert.match(prefsJS, /obsidianNoteFields: "remarks-column\.obsidian\.noteFields"/);
assert.match(assistantSource, /\["pdf", "annotations", "none"\]/);
assert.match(assistantSource, /upra-prompt-select/);
assert.match(assistantSource, /upra-table-wrap/);
assert.match(assistantSource, /action === "send-prompt"/);
assert.match(assistantSource, /action === "new-prompt"/);
assert.match(assistantSource, /action === "edit-prompt"/);
assert.match(assistantSource, /action === "delete-prompt"/);
assert.doesNotMatch(assistantSource, /data-action="quick"/, "快捷总结卡片应改为提示词下拉");
assert.match(source, /ASSISTANT_PROMPTS_PREF = "remarks-column\.assistant\.prompts"/);
assert.match(source, /function getAssistantPrompts\(/);
assert.match(source, /savePrompts: \(prompts\) => setAssistantPrompts\("reader", prompts\)/);
assert.match(prefsXHTML, /id="universal-assistant-prompts"/);
assert.match(prefsXHTML, /id="universal-assistant-prompt-add"/);
assert.match(prefsJS, /assistantPrompts: "remarks-column\.assistant\.prompts"/);
assert.match(prefsJS, /function bindAssistantPrompts\(doc\)/);
assert.match(assistantSource, /用户内嵌提示词/);

// ---- bootstrap 纯函数：目录识别与条目右键 ----
const context = { module: { exports: {} }, Zotero: {}, Services: {}, URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math };
vm.runInNewContext(source, context);
const runtime = context.module.exports;

const menuEntry = runtime.OWN_CONTEXT_MENU_DEFINITIONS.find((entry) => entry.id === runtime.TRANSLATE_TITLE_MENU_ID);
assert.ok(menuEntry, "条目右键菜单应包含 AI 翻译标题入口");
assert.strictEqual(menuEntry.menu, "zotero-itemmenu");
assert.match(menuEntry.label, /翻译标题/);
assert.match(source, /TRANSLATE_TITLE_MENU_ID, label: "翻译标题（AI）"/);
assert.deepStrictEqual([...runtime.getObsidianNoteFields()], ["研究问题", "方法数据", "核心结论", "我的判断", "tags"]);

const box = (top) => ({ left: 0.1, top, width: 0.8, height: 0.03 });
const data = {
  title: "A Study of X",
  paragraphs: [
    { index: 1, kind: "heading", text: "A Study of X", pageNumber: 1, box: box(0.1), level: 1 },
    { index: 2, kind: "heading", text: "A B S T R A C T", pageNumber: 1, box: box(0.2), level: 2, role: "abstract" },
    { index: 3, kind: "heading", text: "Keywords:", pageNumber: 1, box: box(0.25), level: 2, role: "keywords" },
    { index: 4, kind: "heading", text: "Nathan Aaron Kerrigan PhD", pageNumber: 1, box: box(0.15), level: 2 },
    { index: 5, kind: "heading", text: "1. Introduction", pageNumber: 1, box: box(0.5), level: 2 },
    { index: 6, kind: "paragraph", text: "Body text.", pageNumber: 1, box: box(0.6) },
    { index: 7, kind: "heading", text: "2. Literature review and hypotheses", pageNumber: 2, box: box(0.1), level: 2 },
    { index: 8, kind: "heading", text: "2.1. Burnout and resources", pageNumber: 2, box: box(0.3), level: 3 },
    { index: 9, kind: "heading", text: "2.1.1. Measurement", pageNumber: 3, box: box(0.2), level: 4 },
    { index: 10, kind: "heading", text: "3. Methods", pageNumber: 4, box: box(0.1), level: 2 },
    { index: 11, kind: "heading", text: "This sentence was misclassified as a heading.", pageNumber: 4, box: box(0.4), level: 2 },
    { index: 12, kind: "heading", text: "Figure 2 The model", pageNumber: 4, box: box(0.5), level: 2 },
    { index: 13, kind: "heading", text: "采用 Cronbach's α 系数方法对样本数据的信度展", pageNumber: 5, box: box(0.4), level: 2 },
    { index: 14, kind: "heading", text: "4. Critical review", pageNumber: 5, box: box(0.1), level: 2 },
    { index: 15, kind: "heading", text: "4.5. The next stage of development in tourism and", pageNumber: 5, box: box(0.2), level: 3 },
    { index: 16, kind: "heading", text: "hospitality", pageNumber: 5, box: box(0.23), level: 3 },
    { index: 17, kind: "heading", text: "5. Results", pageNumber: 6, box: box(0.1), level: 2 }
  ]
};
const outline = runtime.buildReaderOutline(data);
assert.strictEqual(outline.length, 1, "目录顶层为文献题名");
assert.strictEqual(outline[0].title, "A Study of X");
assert.strictEqual(outline[0].pageNumber, 1);
assert.strictEqual(outline[0].expanded, true);
const topTitles = [...outline[0].items].map((item) => String(item.title));
assert.deepStrictEqual(topTitles, [
  "1. Introduction",
  "2. Literature review and hypotheses",
  "3. Methods",
  "4. Critical review",
  "5. Results"
], "题名/摘要/关键词/作者、正文句子、图表题注与旧解析误判的中文正文应被过滤");
const review = outline[0].items[1];
assert.strictEqual(review.items.length, 1);
assert.strictEqual(review.items[0].title, "2.1. Burnout and resources");
assert.strictEqual(review.items[0].items[0].title, "2.1.1. Measurement");
const critical = outline[0].items[3];
assert.strictEqual(critical.items.length, 1, "4.5 应挂到第 4 章下");
assert.strictEqual(critical.items[0].title, "4.5. The next stage of development in tourism and hospitality", "跨行标题应合并");
assert.strictEqual(runtime.countOutlineItems(outline), 9);
const noTitle = runtime.buildReaderOutline({ title: "", paragraphs: data.paragraphs });
assert.strictEqual(noTitle[0].title, "1. Introduction");
assert.strictEqual(runtime.countOutlineItems(noTitle), 8);
assert.strictEqual(runtime.buildReaderOutline({ paragraphs: [] }).length, 0);

// ---- 纯函数：Markdown 转义与论文上下文 ----
const md = Assistant.renderMarkdown("# 标题\n\n**要点**：`code`\n\n- 第一项\n- 第二项\n\n<script>alert(1)</script>");
assert.match(md, /<h3>标题<\/h3>/);
assert.match(md, /<strong>要点<\/strong>/);
assert.match(md, /<code>code<\/code>/);
assert.match(md, /<ul><li>第一项<\/li><li>第二项<\/li><\/ul>/);
assert.doesNotMatch(md, /<script>/);
assert.match(md, /&lt;script&gt;/);
const tableMd = Assistant.renderMarkdown("| 报酬类型 | 核心内容 |\n|---|---|\n| 外在报酬 | **薪酬和权力** |\n| 人情报酬 | 人情和面子 |");
assert.match(tableMd, /<div class="upra-table-wrap"><table>/);
assert.match(tableMd, /<th>报酬类型<\/th><th>核心内容<\/th>/);
assert.match(tableMd, /<td>外在报酬<\/td><td><strong>薪酬和权力<\/strong><\/td>/);
assert.match(tableMd, /<td>人情报酬<\/td><td>人情和面子<\/td>/);
assert.doesNotMatch(tableMd, /\| 报酬类型/);

const paper = {
  itemID: 10, itemKey: "ABC", title: "Escape to recharge", authors: "Zhang; Li", year: "2025", publication: "Tourism Management",
  abstract: "", parsed: true,
  paragraphs: [
    { index: 1, kind: "heading", text: "1. Introduction", pageNumber: 1 },
    { index: 2, kind: "paragraph", text: "Page one introduces escape-driven travel and personal resource restoration.", pageNumber: 1 },
    { index: 3, kind: "paragraph", text: "Perceived control and perceived meaning mediate the restoration process.", pageNumber: 2 },
    { index: 4, kind: "paragraph", text: "References and unrelated appendix material.", pageNumber: 8, kind: "reference" }
  ],
  annotations: [
    { type: "highlight", text: "Highlighted claim about perceived control", comment: "important note", pageNumber: 2 }
  ]
};
const pageMessages = Assistant.buildChatMessages({ paper, action: "page", pageIndex: 1, selection: "quoted text", target: "简体中文", history: [] });
assert.strictEqual(pageMessages[0].role, "system");
assert.match(pageMessages[0].content, /总结当前页面/);
assert.match(pageMessages[0].content, /Perceived control and perceived meaning/);
assert.doesNotMatch(pageMessages[0].content, /escape-driven travel/);
assert.match(pageMessages[0].content, /quoted text/);
const askMessages = Assistant.buildChatMessages({
  paper, action: "ask", question: "What mediates resource restoration?", pageIndex: 0, target: "简体中文",
  history: [{ role: "user", content: "earlier question" }, { role: "assistant", content: "earlier answer" }, { role: "assistant", content: "请求失败", error: true }]
});
const systemText = askMessages[0].content;
assert.match(systemText, /Perceived control and perceived meaning/);
assert.ok(askMessages.some((m) => m.role === "assistant" && m.content === "earlier answer"));
assert.ok(!askMessages.some((m) => m.content === "请求失败"), "错误消息不进入模型历史");
assert.strictEqual(askMessages.at(-1).content, "What mediates resource restoration?");
const concepts = Assistant.buildPaperContext(paper, { action: "concepts" });
assert.match(concepts, /章节标题：1\. Introduction/);
assert.match(concepts, /第2页/);

// ---- 上下文模式：根据 PDF / 根据划线 / 不依据文献 + 内嵌提示词 ----
const noneMessages = Assistant.buildChatMessages({ paper, question: "随便聊聊", contextMode: "none", customPrompt: "请用批判性视角", target: "简体中文" });
assert.doesNotMatch(noneMessages[0].content, /Escape to recharge/);
assert.doesNotMatch(noneMessages[0].content, /Perceived control/);
assert.match(noneMessages[0].content, /批判性视角/);
const annotationMessages = Assistant.buildChatMessages({ paper, question: "这些划线说明了什么？", contextMode: "annotations", target: "简体中文" });
assert.match(annotationMessages[0].content, /Highlighted claim about perceived control/);
assert.match(annotationMessages[0].content, /important note/);
assert.doesNotMatch(annotationMessages[0].content, /escape-driven travel/, "根据划线模式不应注入全文正文");
assert.match(Assistant.buildChatMessages({ paper, question: "Q", customPrompt: "嵌入要求" })[0].content, /嵌入要求/);
assert.strictEqual(Assistant.buildPaperContext(paper, { contextMode: "none" }), "");

const paper2 = {
  itemID: 11, itemKey: "DEF", title: "Second paper", authors: "Wang", year: "2024", parsed: true,
  paragraphs: [{ index: 1, kind: "paragraph", text: "Comparative evidence about restoration and mental health in rural tourism.", pageNumber: 4 }],
  annotations: []
};
const multi = Assistant.buildMultiPaperMessages({ papers: [paper, paper2], question: "restoration methods", contextMode: "pdf", target: "简体中文" });
assert.match(multi[0].content, /【文献 1】Escape to recharge/);
assert.match(multi[0].content, /【文献 2】Second paper/);
assert.match(multi[0].content, /Comparative evidence about restoration/);
assert.match(multi[0].content, /【文献 1】/);
const multiNone = Assistant.buildMultiPaperMessages({ papers: [paper, paper2], question: "general", contextMode: "none" });
assert.doesNotMatch(multiNone[0].content, /Escape to recharge/);
assert.match(multiNone[0].content, /不依据任何文献内容/);

// ---- YAML frontmatter 字段读取/更新：只改选中的字段，保留模板其他内容 ----
const noteTemplate = "---\ntype: literature-note\nyear: \"2025\"\n研究问题: \"\"\n方法数据: \"\"\n核心结论: \"\"\n我的判断: \"\"\n来源: >-\n  [Rural](zotero://select/library/items/W)\nzotero_key: \"W\"\ntags:\n---\n# Rural\n\n## 摘要\n保留正文\n";
assert.deepStrictEqual([...Assistant.frontmatterKeys(noteTemplate)], ["type", "year", "研究问题", "方法数据", "核心结论", "我的判断", "来源", "zotero_key", "tags"]);
assert.deepStrictEqual({ ...Assistant.readNoteFieldValues(noteTemplate) }, {
  "研究问题": "", "方法数据": "", "核心结论": "", "我的判断": "", tags: ""
});
const updatedNote = Assistant.updateNoteFieldValues(noteTemplate, {
  "研究问题": "第一行\n第二行",
  "方法数据": "访谈 20 人",
  "核心结论": "资源恢复",
  "我的判断": "可信",
  tags: "obsidian, 精读"
});
assert.match(updatedNote, /研究问题: \|-\n  第一行\n  第二行/);
assert.match(updatedNote, /方法数据: "访谈 20 人"/);
assert.match(updatedNote, /tags: \[obsidian, 精读\]/);
assert.match(updatedNote, /来源: >-\n  \[Rural\]\(zotero:\/\/select\/library\/items\/W\)/, "未修改的 YAML 多行字段应原样保留");
assert.match(updatedNote, /## 摘要\n保留正文/);
assert.deepStrictEqual({ ...Assistant.readNoteFieldValues(updatedNote) }, {
  "研究问题": "第一行\n第二行", "方法数据": "访谈 20 人", "核心结论": "资源恢复", "我的判断": "可信", tags: "obsidian, 精读"
});
assert.strictEqual(Assistant.updateNoteFieldValues(updatedNote, Assistant.readNoteFieldValues(updatedNote)), updatedNote, "未改动字段时不应重写笔记");
const oldStyleTags = "---\ntags: [obsidian, literature]\ntype: x\n---\n# H\n";
assert.strictEqual(Assistant.readNoteFieldValues(oldStyleTags).tags, "obsidian, literature");
assert.match(Assistant.updateNoteFieldValues(oldStyleTags, { tags: "obsidian, unread" }), /tags: \[obsidian, unread\]/);
const inserted = Assistant.updateNoteFieldValues("---\ntype: x\n---\n# H\n", { "研究问题": "新字段" });
assert.match(inserted, /type: x\n研究问题: "新字段"\n---\n# H/);
const noFrontmatter = Assistant.updateNoteFieldValues("# H\nbody\n", { "研究问题": "Q" });
assert.match(noFrontmatter, /^---\n研究问题: "Q"\n---\n# H/);
assert.strictEqual(Assistant.canonicalNoteFieldKey("标签"), "tags");
assert.strictEqual(Assistant.noteFieldLabel("tags"), "标签");

(async () => {
  // ---- jsdom：右侧 AI 与笔记面板 ----
  const { JSDOM } = await import("jsdom");
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"split-view\"></div></body></html>", { pretendToBeVisual: true });
  const win = dom.window, doc = win.document;
  const chatCalls = [];
  const noteSaves = [];
  const qaNotes = [];
  let savedState = null;
  let promptLibrary = [
    { id: "summarize-paper", label: "总结本文内容", prompt: "请总结本文的主要内容与结论。" },
    { id: "explain-concepts", label: "解释核心概念", prompt: "请解释本文的核心概念。" }
  ];
  let savedPrompts = null;
  const templateContent = "---\ntype: literature-note\nzotero_key: \"ABC\"\n研究问题: \"\"\n方法数据: \"\"\n核心结论: \"\"\n我的判断: \"\"\ntags: [obsidian, literature]\n---\n# Paper\n\n## 我的思考\n\n";
  const api = {
    css: assistantCSS,
    config: () => ({ apiUrl: "https://api.example.com/v1", apiKey: "k", model: "test-model", target: "简体中文" }),
    configured: () => true,
    chat: async (messages, options) => {
      chatCalls.push({ messages, options });
      return "## 总结\n- **要点**：页面讨论感知控制。";
    },
    loadPaper: async () => paper,
    getView: () => ({ pageIndex: 1, selection: "selected sentence from PDF" }),
    getPageText: async () => "",
    readState: async () => null,
    writeState: (value) => { savedState = value; },
    saveQANote: async (payload) => { qaNotes.push(payload); return { count: 1, summary: "已保存为条目笔记" }; },
    getPrompts: () => promptLibrary,
    savePrompts: (prompts) => { savedPrompts = prompts; promptLibrary = prompts; },
    obsidian: {
      fields: () => ["研究问题", "方法数据", "核心结论", "我的判断", "tags"],
      load: async () => ({ path: "D:\\Vault\\notes\\Paper (ABC).md", relativePath: "notes/Paper (ABC).md", exists: false, content: templateContent }),
      save: async (content, options) => { noteSaves.push({ content, options }); return { path: "D:\\Vault\\notes\\Paper (ABC).md", created: true, tagged: true }; },
      template: async () => templateContent
    },
    openSettings: () => {},
    onClose: () => {}
  };
  const reader = { itemID: 1 };
  const assistant = Assistant.create(reader, doc, api);
  assistant.show("ai");
  assert.strictEqual(doc.body.dataset.uprsAssistantOpen, "true");
  assert.strictEqual(doc.body.style.getPropertyValue("--uprs-assistant-width"), "352px");
  assert.strictEqual(doc.body.style.getPropertyValue("--uprs-assistant"), "352px");
  const panel = doc.getElementById("universal-plugin-reader-assistant");
  assert.ok(panel);
  assert.strictEqual(panel.querySelector('[data-role="model"]').textContent, "模型 test-model");
  assert.strictEqual(panel.querySelector('[data-role="conversation"]').options.length, 1);
  assert.strictEqual(panel.querySelector('[data-role="context-mode"]').value, "pdf");
  assert.strictEqual(panel.querySelector('[data-role="quick"]'), null, "旧的快捷总结卡片已删除");
  const promptSelect = panel.querySelector('[data-role="prompt-select"]');
  assert.strictEqual(promptSelect.options.length, 3);
  assert.strictEqual(promptSelect.options[1].textContent, "总结本文内容");

  // 输入框高度：键盘调整并持久化。
  const resizer = panel.querySelector('[data-role="input-resizer"]');
  resizer.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
  const input = panel.querySelector('[data-role="input"]');
  assert.strictEqual(input.style.height, "74px");
  resizer.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  assert.strictEqual(input.style.height, "58px");

  // 内嵌提示词。
  panel.querySelector('[data-action="toggle-prompt"]').click();
  assert.strictEqual(panel.querySelector('[data-role="prompt-panel"]').hidden, false);
  const promptInput = panel.querySelector('[data-role="custom-prompt"]');
  promptInput.value = "请用批判性视角回答";
  promptInput.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.ok(panel.querySelector('[data-action="toggle-prompt"]').classList.contains("has-prompt"));

  input.value = "What is the main idea?";
  panel.querySelector('[data-action="send"]').click();
  await new Promise((r) => setTimeout(r, 320));
  assert.strictEqual(chatCalls.length, 1);
  assert.match(chatCalls[0].messages[0].content, /Perceived control and perceived meaning/);
  assert.match(chatCalls[0].messages[0].content, /请用批判性视角回答/);
  assert.strictEqual(chatCalls[0].messages.at(-1).content, "What is the main idea?");
  assert.match(chatCalls[0].options.sessionKey, /^assistant:ABC:/);
  assert.strictEqual(input.value, "");
  const messagesEl = panel.querySelector('[data-role="messages"]');
  assert.strictEqual(messagesEl.querySelectorAll(".upra-msg").length, 2);
  assert.ok(messagesEl.querySelector(".upra-msg-assistant .upra-bubble strong"), "AI 回答以 Markdown 渲染");
  assert.match(messagesEl.textContent, /页面讨论感知控制/);
  assert.match(messagesEl.textContent, /已保存为条目笔记/);
  assert.strictEqual(qaNotes.length, 1);
  assert.strictEqual(qaNotes[0].question, "What is the main idea?");
  assert.match(qaNotes[0].answer, /页面讨论感知控制/);
  assert.strictEqual(qaNotes[0].contextMode, "pdf");
  assert.ok(savedState && savedState.items[0].title === "What is the main idea?");
  assert.strictEqual(savedState.prefs.customPrompt, "请用批判性视角回答");

  // 提示词下拉：选择后发送、新建、修改、删除。
  promptSelect.value = "summarize-paper";
  promptSelect.dispatchEvent(new win.Event("change", { bubbles: true }));
  panel.querySelector('[data-action="send-prompt"]').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.strictEqual(chatCalls.length, 2);
  assert.match(chatCalls[1].messages.at(-1).content, /请总结本文的主要内容与结论/);
  assert.strictEqual(chatCalls[1].messages[0].content.includes("Perceived control"), true);
  assert.strictEqual(qaNotes[1].question, "请总结本文的主要内容与结论。");
  panel.querySelector('[data-action="new-prompt"]').click();
  assert.strictEqual(panel.querySelector('[data-role="prompt-editor"]').hidden, false);
  panel.querySelector('[data-role="prompt-label"]').value = "批判性评价";
  panel.querySelector('[data-role="prompt-text"]').value = "请从方法论角度评价本文局限。";
  panel.querySelector('[data-action="prompt-save"]').click();
  assert.ok(savedPrompts && savedPrompts.some((item) => item.label === "批判性评价" && item.prompt.includes("方法论")));
  assert.strictEqual(promptSelect.querySelectorAll("option").length, 4);
  const createdId = promptSelect.value;
  assert.ok(createdId && createdId !== "summarize-paper");
  panel.querySelector('[data-action="edit-prompt"]').click();
  panel.querySelector('[data-role="prompt-text"]').value = "请修改后的提示词内容。";
  panel.querySelector('[data-action="prompt-save"]').click();
  assert.ok(savedPrompts.find((item) => item.id === createdId).prompt.includes("修改后的提示词"));
  win.confirm = () => true;
  panel.querySelector('[data-action="delete-prompt"]').click();
  assert.equal(savedPrompts.some((item) => item.id === createdId), false);
  assert.strictEqual(promptSelect.querySelectorAll("option").length, 3);

  // 上下文模式：根据划线。
  const modeSelect = panel.querySelector('[data-role="context-mode"]');
  modeSelect.value = "annotations";
  modeSelect.dispatchEvent(new win.Event("change", { bubbles: true }));
  const countBefore = chatCalls.length;
  input.value = "这些划线说明了什么？";
  panel.querySelector('[data-action="send"]').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.strictEqual(chatCalls.length, countBefore + 1);
  assert.match(chatCalls.at(-1).messages[0].content, /Highlighted claim about perceived control/);
  assert.doesNotMatch(chatCalls.at(-1).messages[0].content, /escape-driven travel/);
  assert.strictEqual(qaNotes.at(-1).contextMode, "annotations");

  // 上下文模式：不依据文献，不加载论文上下文。
  modeSelect.value = "none";
  modeSelect.dispatchEvent(new win.Event("change", { bubbles: true }));
  input.value = "给我一个研究选题建议";
  panel.querySelector('[data-action="send"]').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.strictEqual(chatCalls.length, countBefore + 2);
  const noneCall = chatCalls.at(-1);
  assert.doesNotMatch(noneCall.messages[0].content, /Escape to recharge/);
  assert.doesNotMatch(noneCall.messages[0].content, /Perceived control/);
  assert.match(noneCall.messages[0].content, /请用批判性视角回答/);
  assert.strictEqual(qaNotes.at(-1).contextMode, "none");
  modeSelect.value = "pdf";
  modeSelect.dispatchEvent(new win.Event("change", { bubbles: true }));

  panel.querySelector('[data-action="quote"]').click();
  assert.match(input.value, /^> selected sentence from PDF/);

  // 笔记页：只显示所选 YAML 字段输入框 → 修改字段自动写回模板其他内容不动。
  panel.querySelector('[data-tab="notes"]').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(panel.querySelector('[data-pane="ai"]').hidden, true);
  assert.strictEqual(panel.querySelector('[data-pane="notes"]').hidden, false);
  assert.strictEqual(panel.querySelector('[data-role="note-editor"]'), null, "笔记侧栏不再显示整篇 Markdown 编辑器");
  const fieldInputs = [...panel.querySelectorAll('[data-role="note-fields"] .upra-note-field-input')];
  assert.deepStrictEqual(fieldInputs.map((el) => el.dataset.field), ["研究问题", "方法数据", "核心结论", "我的判断", "tags"]);
  assert.deepStrictEqual([...panel.querySelectorAll(".upra-note-field-label")].map((el) => el.textContent), ["研究问题", "方法数据", "核心结论", "我的判断", "标签"]);
  const questionField = panel.querySelector('[data-field="研究问题"]');
  const tagsField = panel.querySelector('[data-field="tags"]');
  assert.strictEqual(questionField.value, "");
  assert.strictEqual(tagsField.value, "obsidian, literature");
  assert.match(panel.querySelector('[data-role="note-path"]').textContent, /notes\/Paper \(ABC\)\.md/);
  questionField.value = "研究问题 A\n第二行";
  questionField.dispatchEvent(new win.Event("input", { bubbles: true }));
  tagsField.value = "obsidian, 精读";
  tagsField.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.strictEqual(panel.querySelector('[data-role="note-status"]').dataset.kind, "dirty");
  await new Promise((r) => setTimeout(r, 1750));
  assert.strictEqual(noteSaves.length, 1, "停止输入后应自动导入 Obsidian");
  assert.match(noteSaves[0].content, /研究问题: \|-\n  研究问题 A\n  第二行/);
  assert.match(noteSaves[0].content, /tags: \[obsidian, 精读\]/);
  assert.match(noteSaves[0].content, /# Paper\n\n## 我的思考/, "模板正文应保持不变");
  assert.match(noteSaves[0].content, /type: literature-note/);
  assert.strictEqual(panel.querySelector('[data-role="note-status"]').dataset.kind, "saved");
  assert.match(panel.querySelector('[data-role="note-status"]').textContent, /已新建 Obsidian 笔记/);
  panel.querySelector('[data-action="note-save"]').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(noteSaves.length, 2);
  assert.strictEqual(noteSaves[1].options.backup, true);
  assert.strictEqual(noteSaves[1].content, noteSaves[0].content);

  // 恢复模板：清空字段并重新按模板生成。
  win.confirm = () => true;
  panel.querySelector('[data-action="note-template"]').click();
  await new Promise((r) => setTimeout(r, 500));
  assert.strictEqual(questionField.value, "");
  assert.strictEqual(tagsField.value, "obsidian, literature");
  assert.ok(noteSaves.length >= 3, "恢复模板后应自动导入");
  assert.match(noteSaves.at(-1).content, /研究问题: ""/);

  // 关闭后重新打开保留会话；销毁时恢复阅读区布局变量。
  assistant.close();
  assert.notStrictEqual(doc.body.dataset.uprsAssistantOpen, "true");
  assert.strictEqual(panel.hidden, true);
  assistant.show("notes");
  assert.strictEqual(doc.body.dataset.uprsAssistantOpen, "true");
  assistant.destroy();
  assert.strictEqual(doc.getElementById("universal-plugin-reader-assistant"), null);
  assert.strictEqual(doc.body.dataset.uprsAssistantOpen, undefined);
  assert.strictEqual(doc.body.style.getPropertyValue("--uprs-assistant"), "");

  // 未配置 AI 时显示提示并禁用发送，不发起请求。
  const dom2 = new JSDOM("<!doctype html><html><head></head><body></body></html>", { pretendToBeVisual: true });
  const api2 = { ...api, configured: () => false, chat: async () => { throw new Error("不应请求"); }, readState: async () => null };
  const assistant2 = Assistant.create({ itemID: 2 }, dom2.window.document, api2);
  assistant2.show("ai");
  const panel2 = dom2.window.document.getElementById("universal-plugin-reader-assistant");
  assert.strictEqual(panel2.querySelector('[data-role="config-hint"]').hidden, false);
  assert.strictEqual(panel2.querySelector('[data-action="send"]').disabled, true);
  assert.strictEqual(panel2.querySelector('[data-action="send-prompt"]').disabled, true);
  assistant2.destroy();
  dom.window.close();
  dom2.window.close();

  // ---- jsdom：主界面多文献 AI 侧栏（附件形式，不占输入框） ----
  const dom3 = new JSDOM("<!doctype html><html><head></head><body><div id=\"zotero-title-bar\"></div><div id=\"zotero-item-pane\"></div></body></html>", { pretendToBeVisual: true });
  const win3 = dom3.window, doc3 = win3.document;
  const mainChatCalls = [];
  const mainNotes = [];
  let mainState = null;
  let mainRequestClose = 0;
  const mainPane = doc3.getElementById("zotero-item-pane");
  const mainPromptSaves = [];
  const selectedPapers = [
    { id: 101, key: "AAA", title: "First paper" },
    { id: 102, key: "BBB", title: "Second paper" }
  ];
  const apiMain = {
    variant: "main",
    css: assistantCSS,
    config: () => ({ apiUrl: "https://api.example.com/v1", apiKey: "k", model: "test-model", target: "简体中文" }),
    configured: () => true,
    chat: async (messages, options) => { mainChatCalls.push({ messages, options }); return "综合两篇文献：结论一致。"; },
    readState: async () => null,
    writeState: (value) => { mainState = value; },
    getSelectedPapers: async () => selectedPapers,
    loadPapers: async (attachments) => attachments.map((entry, index) => ({
      ...(index === 0 ? paper : paper2), title: entry.title, itemKey: entry.key, itemID: entry.id
    })),
    saveQANote: async (payload) => { mainNotes.push(payload); return { count: payload.sources.length, summary: `已保存为 ${payload.sources.length} 个条目的笔记` }; },
    embedded: true,
    container: mainPane,
    getPrompts: () => [{ id: "main-a", label: "主界面提示", prompt: "主界面测试提示词" }],
    savePrompts: (prompts) => { mainPromptSaves.push(prompts); },
    openSettings: () => {},
    onOpenChange: () => {},
    onRequestClose: () => { mainRequestClose++; mainAssistant.close(); },
    onClose: () => {}
  };
  const mainAssistant = Assistant.create({ main: true }, doc3, apiMain);
  mainAssistant.show("ai");
  const mainPanel = doc3.getElementById("universal-plugin-main-assistant");
  assert.ok(mainPanel && mainPanel.classList.contains("upra-main-shell"));
  assert.ok(mainPanel.classList.contains("upra-main-dock"), "主界面 AI 面板应以内嵌停靠形式显示");
  assert.strictEqual(mainPanel.parentNode, mainPane, "主界面 AI 面板应挂载到右侧信息面板 #zotero-item-pane");
  assert.strictEqual(doc3.body.style.getPropertyValue("--upra-main-top"), "", "内嵌停靠不应写浮动窗口顶部变量");
  assert.strictEqual(mainPanel.querySelector('[data-pane="notes"]'), null, "主界面侧栏不需要 Obsidian 笔记页");
  assert.strictEqual(mainPanel.querySelector('[data-role="prompt-select"]').options[1].textContent, "主界面提示", "主界面使用独立的主界面提示词库");
  assert.ok(mainPanel.querySelector('[data-action="close"]'), "内嵌侧栏应保留关闭按钮");
  assert.ok(mainPane.classList.contains("upra-ai-active"), "AI 页签打开时应在信息面板上标记 AI 视图以隐藏原生内容");
  mainPanel.querySelector('[data-action="close"]').click();
  assert.strictEqual(mainRequestClose, 1);
  assert.strictEqual(mainPanel.hidden, true);
  assert.ok(!mainPane.classList.contains("upra-ai-active"), "关闭 AI 页签后应取消信息面板 AI 视图标记，恢复原生内容");
  mainAssistant.show("ai");
  assert.strictEqual(mainPanel.hidden, false);
  assert.ok(mainPane.classList.contains("upra-ai-active"));
  const mainInput = mainPanel.querySelector('[data-role="input"]');
  mainInput.value = "输入框中原有内容";
  mainPanel.querySelector('[data-action="add-selected"]').click();
  await new Promise((r) => setTimeout(r, 30));
  const chips = [...mainPanel.querySelectorAll(".upra-chip-title")];
  assert.deepStrictEqual(chips.map((el) => el.textContent), ["First paper", "Second paper"], "添加文献应显示为附件标签");
  assert.strictEqual(mainInput.value, "输入框中原有内容", "添加文献不应改写输入框内容");
  assert.match(mainPanel.querySelector('[data-role="attachment-status"]').textContent, /已添加 2 篇/);
  mainInput.value = "Compare the methods of these papers.";
  mainPanel.querySelector('[data-action="send"]').click();
  await new Promise((r) => setTimeout(r, 320));
  assert.strictEqual(mainChatCalls.length, 1);
  assert.match(mainChatCalls[0].messages[0].content, /【文献 1】First paper/);
  assert.match(mainChatCalls[0].messages[0].content, /【文献 2】Second paper/);
  assert.strictEqual(mainNotes.length, 1);
  assert.strictEqual(mainNotes[0].sources.length, 2);
  assert.match(mainPanel.querySelector(".upra-msg-note").textContent, /已保存为 2 个条目的笔记/);
  assert.ok(mainState && mainState.attachments.length === 2, "主界面附件列表应持久化");
  mainPanel.querySelector('[data-action="remove-attachment"]').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(mainPanel.querySelectorAll(".upra-chip").length, 1);
  mainAssistant.destroy();
  assert.ok(!mainPane.classList.contains("upra-ai-active"), "销毁面板应移除信息面板 AI 视图标记");
  assert.strictEqual(doc3.getElementById("universal-plugin-main-assistant"), null);
  dom3.window.close();

  // 主窗口是 XUL/XML 文档且没有 <body>：面板模板须在真正的 HTML 文档中解析后导入，保留全部表单控件，停靠到右侧信息面板容器。
  const dom4 = new JSDOM('<window xmlns="http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul" xmlns:html="http://www.w3.org/1999/xhtml"><html:div id="zotero-item-pane"></html:div></window>', { contentType: "application/xml", pretendToBeVisual: true });
  const doc4 = dom4.window.document;
  assert.strictEqual(doc4.body, null, "XUL 主窗口没有 body");
  assert.strictEqual(doc4.contentType, "application/xml");
  let templateParses4 = 0;
  let CountingParser4 = null;
  const RealParser4 = dom4.window.DOMParser;
  if (RealParser4) {
    CountingParser4 = class extends RealParser4 {
      parseFromString(source, type) {
        if (type === "text/html") templateParses4++;
        return super.parseFromString(source, type);
      }
    };
    try { dom4.window.DOMParser = CountingParser4; } catch (_) { CountingParser4 = null; /* 不可覆写时跳过计数断言 */ }
  }
  const pane4 = doc4.getElementById("zotero-item-pane");
  const mainAssistant4 = Assistant.create({ main: true }, doc4, { ...apiMain, container: pane4 });
  mainAssistant4.show("ai");
  const mainPanel4 = doc4.getElementById("universal-plugin-main-assistant");
  assert.ok(mainPanel4 && pane4.contains(mainPanel4), "主界面 AI 面板应停靠在右侧信息面板容器");
  assert.ok(mainPanel4.classList.contains("upra-main-dock"));
  assert.strictEqual(mainPanel4.namespaceURI, "http://www.w3.org/1999/xhtml");
  assert.ok(doc4.getElementById("universal-plugin-main-assistant-style"), "XUL 文档应导入面板样式");
  assert.strictEqual(doc4.documentElement.getAttribute("data-uprs-assistant-open"), null, "内嵌停靠不设置浮动窗口标记");
  assert.ok(mainPanel4.querySelector('[data-role="prompt-select"]'), "导入后的面板控件可查询");
  if (dom4.window.DOMParser === CountingParser4) {
    assert.ok(templateParses4 >= 1, "非 HTML 文档的面板模板应通过 DOMParser 解析为真正的 HTML 文档（避免 chrome createHTMLDocument 丢弃表单控件）");
  }
  for (const selector of [
    'select[data-role="conversation"]', 'select[data-role="prompt-select"]', 'select[data-role="context-mode"]',
    'button[data-action="close"]', 'button[data-action="add-selected"]', 'button[data-action="new-chat"]',
    'button[data-action="send"]', 'button[data-action="send-prompt"]', 'button[data-action="new-prompt"]',
    'button[data-action="toggle-prompt"]', 'button[data-role="resizer"]',
    'textarea[data-role="input"]', 'textarea[data-role="custom-prompt"]',
    'input[data-role="agent-enabled"]', 'select[data-role="agent-permission"]'
  ]) {
    assert.ok(mainPanel4.querySelector(selector), `XUL/XML 主窗口导入后的面板应保留控件 ${selector}`);
  }
  assert.strictEqual(mainPanel4.querySelectorAll("select").length, 5, "下拉框（会话/提示词/上下文/工具权限/模型切换）均应保留");
  assert.ok(mainPanel4.querySelectorAll("button").length >= 12, "按钮控件应完整保留");
  assert.strictEqual(mainAssistant4.doc, doc4);
  mainAssistant4.close();
  assert.strictEqual(mainPanel4.hidden, true);
  mainAssistant4.destroy();
  assert.strictEqual(doc4.getElementById("universal-plugin-main-assistant"), null);
  dom4.window.close();

  // XUL/XML 主窗口中 AI 回答的 Markdown（<br>/<hr>/表格）须通过 DOMParser 解析导入，不能直接用 XHTML 文档的 innerHTML。
  const dom4b = new JSDOM('<window xmlns="http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul" xmlns:html="http://www.w3.org/1999/xhtml"><html:div id="zotero-item-pane"></html:div></window>', { contentType: "application/xml", pretendToBeVisual: true });
  const doc4b = dom4b.window.document;
  const pane4b = doc4b.getElementById("zotero-item-pane");
  const markdownReply4b = "结论如下\n\n---\n\n| 指标 | 值 |\n|---|---|\n| A | 1 |\n\n第一行\n第二行";
  const assistant4b = Assistant.create({ main: true }, doc4b, {
    ...apiMain,
    container: pane4b,
    onRequestClose: () => assistant4b.close(),
    readState: async () => ({
      activeId: "md-chat",
      items: [{ id: "md-chat", title: "会话", messages: [{ role: "user", content: "问题" }, { role: "assistant", content: markdownReply4b }] }]
    })
  });
  assistant4b.show("ai");
  await new Promise((r) => setTimeout(r, 30));
  const panel4b = doc4b.getElementById("universal-plugin-main-assistant");
  assert.ok(panel4b.querySelector(".upra-msg-assistant .upra-table-wrap table"), "XHTML 文档 AI 回答应渲染 Markdown 表格");
  assert.ok(panel4b.querySelector(".upra-msg-assistant hr"), "XHTML 文档 AI 回答应正常渲染 Markdown 分隔线 <hr>");
  assert.ok(panel4b.querySelector(".upra-msg-assistant br"), "XHTML 文档 AI 回答应正常渲染 Markdown 换行 <br>");
  assistant4b.destroy();
  dom4b.window.close();

  // bootstrap 主界面停靠：挂载到 #zotero-item-pane，内嵌模式关闭只隐藏、再次切换复用同一面板。
  const dom5 = new JSDOM("<!doctype html><html><head></head><body><div id=\"zotero-item-pane\"></div></body></html>", { pretendToBeVisual: true });
  const win5 = dom5.window;
  const bootContext = {
    module: { exports: {} },
    Zotero: { Prefs: { get: () => undefined, set: () => {} }, File: { getContentsFromURL: () => assistantCSS }, logError: () => {} },
    Services: { scriptloader: { loadSubScript: (path, scope) => { vm.runInNewContext(assistantSource, scope); } } },
    Components: { interfaces: {} }, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math, URL
  };
  vm.runInNewContext(source, bootContext);
  const boot = bootContext.module.exports;
  const dockState = boot.toggleMainAssistant(win5);
  assert.ok(dockState && dockState.panel, "主界面 AI 切换应创建内嵌停靠状态");
  const dockPanel = win5.document.getElementById("universal-plugin-main-assistant");
  assert.ok(dockPanel && win5.document.getElementById("zotero-item-pane").contains(dockPanel), "bootstrap 应把 AI 面板停靠到右侧信息面板");
  assert.ok(dockPanel.classList.contains("upra-main-dock"));
  assert.strictEqual(dockPanel.hidden, false);
  boot.toggleMainAssistant(win5);
  assert.strictEqual(dockPanel.hidden, true, "再次切换应隐藏内嵌面板");
  const reopened = boot.toggleMainAssistant(win5);
  assert.strictEqual(reopened, dockState, "再次打开应复用同一会话面板");
  assert.strictEqual(dockPanel.hidden, false);
  boot.closeMainAssistant(win5);
  assert.strictEqual(win5.document.getElementById("universal-plugin-main-assistant"), null);
  dom5.window.close();

  // bootstrap 主界面 AI 页签：信息面板 sidenav 内的 AI 图标按钮 + 内容区面板；点原生页签恢复原生内容、折叠时先展开、重建补回。
  const dom6 = new JSDOM(`<!doctype html><html><head></head><body>
    <item-pane id="zotero-item-pane">
      <div id="zotero-item-pane-content"><div data-pane="info">原生信息内容</div></div>
      <item-pane-sidenav id="zotero-view-item-sidenav">
        <div class="divider"></div>
        <div class="inherit-flex highlight-notes-inactive">
          <div class="pin-wrapper"><div class="btn" data-pane="info" role="tab"></div></div>
          <div class="pin-wrapper"><div class="btn" data-pane="notes" role="tab"></div></div>
        </div>
      </item-pane-sidenav>
    </item-pane></body></html>`, { pretendToBeVisual: true });
  const win6 = dom6.window, doc6 = win6.document;
  const bootContext6 = {
    module: { exports: {} },
    Zotero: { Prefs: { get: () => undefined, set: () => {} }, File: { getContentsFromURL: () => assistantCSS }, logError: () => {} },
    Services: { scriptloader: { loadSubScript: (path, scope) => { vm.runInNewContext(assistantSource, scope); } } },
    Components: { interfaces: {} }, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math, URL
  };
  vm.runInNewContext(source, bootContext6);
  const boot6 = bootContext6.module.exports;
  const itemPane6 = doc6.getElementById("zotero-item-pane");
  const sidenavContainer6 = doc6.querySelector("#zotero-view-item-sidenav .inherit-flex");
  const tab6 = boot6.ensureMainAssistantTab(win6);
  assert.ok(tab6 && tab6.id === "universal-plugin-main-ai-tab", "信息面板 sidenav 应出现 AI 页签按钮");
  assert.ok(tab6.classList.contains("upra-ai-tab") && tab6.classList.contains("btn"));
  assert.ok(tab6.hasAttribute("custom"), "AI 页签沿用原生自定义 sidenav 图标样式");
  assert.strictEqual(tab6.parentNode.parentNode, sidenavContainer6, "AI 页签应插入信息面板图标列按钮组");
  assert.match(tab6.style.getPropertyValue("--custom-sidenav-icon-light"), /ai-pane\.svg/, "AI 页签应使用 20px 面板图标");
  assert.match(tab6.style.getPropertyValue("--custom-sidenav-icon-dark"), /ai-pane\.svg/);
  assert.strictEqual(boot6.ensureMainAssistantTab(win6), tab6, "重复确保页签应复用同一按钮");
  assert.strictEqual(doc6.querySelectorAll("#universal-plugin-main-ai-tab").length, 1);
  // 点击 AI 页签 → 创建并显示停靠面板，信息面板进入 AI 视图
  tab6.dispatchEvent(new win6.MouseEvent("click", { bubbles: true, cancelable: true }));
  const dock6 = boot6.ensureMainAssistantDock(win6);
  assert.ok(dock6?.panel, "点击 AI 页签应打开主界面 AI 面板");
  const panel6 = dock6.panel;
  assert.strictEqual(panel6.hidden, false);
  assert.ok(itemPane6.classList.contains("upra-ai-active"));
  assert.strictEqual(tab6.getAttribute("aria-selected"), "true");
  assert.ok(tab6.classList.contains("active"));
  // 点击原生“信息”页签 → 退出 AI 视图，恢复原生信息面板内容
  const nativeTab6 = doc6.querySelector('#zotero-view-item-sidenav .btn[data-pane="info"]');
  nativeTab6.dispatchEvent(new win6.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.strictEqual(panel6.hidden, true, "点击原生页签应隐藏 AI 面板");
  assert.ok(!itemPane6.classList.contains("upra-ai-active"), "点击原生页签应恢复原生信息面板内容");
  assert.strictEqual(tab6.getAttribute("aria-selected"), "false");
  // 信息面板折叠时点击 AI 页签：先展开信息面板，再激活 AI 面板
  itemPane6.setAttribute("collapsed", "true");
  tab6.dispatchEvent(new win6.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.strictEqual(itemPane6.getAttribute("collapsed"), "false", "折叠状态下点击 AI 页签应展开信息面板");
  assert.strictEqual(panel6.hidden, false);
  // 再次点击 AI 页签保持 AI 视图；主工具栏按钮切换关闭后复用同一面板
  assert.strictEqual(boot6.openMainAssistant(win6), dock6);
  assert.strictEqual(boot6.toggleMainAssistant(win6), dock6);
  assert.strictEqual(panel6.hidden, true);
  assert.ok(!itemPane6.classList.contains("upra-ai-active"));
  assert.strictEqual(boot6.toggleMainAssistant(win6), dock6);
  assert.strictEqual(panel6.hidden, false);
  // 模拟 Zotero 清空/重建 sidenav 按钮：AI 页签自动补回且不重复
  sidenavContainer6.innerHTML = '<div class="pin-wrapper"><div class="btn" data-pane="info" role="tab"></div></div>';
  await new Promise((r) => setTimeout(r, 140));
  const rebuiltTab6 = doc6.getElementById("universal-plugin-main-ai-tab");
  assert.ok(rebuiltTab6?.isConnected, "sidenav 重渲染后 AI 页签应自动补回");
  assert.strictEqual(rebuiltTab6.getAttribute("aria-selected"), "true", "重建后的 AI 页签应保持激活状态");
  assert.strictEqual(doc6.querySelectorAll("#universal-plugin-main-ai-tab").length, 1);
  // 键盘 Enter 激活（先由原生页签退出）
  doc6.querySelector('#zotero-view-item-sidenav .btn[data-pane="info"]').dispatchEvent(new win6.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.strictEqual(panel6.hidden, true);
  rebuiltTab6.dispatchEvent(new win6.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  assert.strictEqual(panel6.hidden, false, "键盘 Enter 应可激活 AI 页签");
  // 卸载清理：移除面板、页签与监听
  boot6.removeMainAiToolbarButton(win6);
  assert.strictEqual(doc6.getElementById("universal-plugin-main-assistant"), null);
  assert.strictEqual(doc6.getElementById("universal-plugin-main-ai-tab"), null, "窗口卸载应移除 AI 页签");
  assert.ok(!itemPane6.classList.contains("upra-ai-active"));
  dom6.window.close();
  // ---- 流式回答：占位气泡、增量更新、思考过程、完成后 Markdown 渲染、停止生成 ----
  const domStream = new JSDOM("<!doctype html><html><head></head><body></body></html>", { pretendToBeVisual: true });
  const sdoc = domStream.window.document;
  const streamCalls = [];
  const streamNotes = [];
  const streamApi = {
    css: assistantCSS,
    config: () => ({ apiUrl: "https://api.example.com/v1", apiKey: "k", model: "stream-model", target: "简体中文", profileName: "测试配置" }),
    configured: () => true,
    chat: (messages, options) => {
      const call = { messages, options };
      call.promise = new Promise((resolve, reject) => { call.resolve = resolve; call.reject = reject; });
      streamCalls.push(call);
      return call.promise;
    },
    loadPaper: async () => paper,
    getView: () => ({ pageIndex: 0, selection: "" }),
    getPageText: async () => "",
    readState: async () => null,
    writeState: () => {},
    saveQANote: async (payload) => { streamNotes.push(payload); return { count: 1, summary: "已保存" }; },
    getPrompts: () => [],
    savePrompts: () => {},
    openSettings: () => {},
    onClose: () => {}
  };
  const streamAssistant = Assistant.create({ itemID: 9 }, sdoc, streamApi);
  streamAssistant.show("ai");
  const sPanel = sdoc.getElementById("universal-plugin-reader-assistant");
  assert.match(sPanel.querySelector('[data-role="model"]').title, /模型配置：测试配置/);
  const sInput = sPanel.querySelector('[data-role="input"]');
  const sSendBtn = sPanel.querySelector('[data-action="send"]');
  sInput.value = "请流式回答";
  sSendBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(streamCalls.length, 1, "发送后应调用 api.chat");
  const firstCall = streamCalls[0];
  assert.strictEqual(typeof firstCall.options.onDelta, "function", "对话请求应提供 onDelta 流式回调");
  assert.strictEqual(typeof firstCall.options.onReasoning, "function", "对话请求应提供 onReasoning 回调");
  assert.strictEqual(typeof firstCall.options.onController, "function", "对话请求应提供 onController 中止注册");
  assert.ok(sSendBtn.classList.contains("upra-stop"), "生成中发送按钮应变为停止");
  assert.ok(sPanel.querySelector(".upra-msg-assistant .upra-bubble.upra-streaming"), "生成中应显示流式占位气泡");
  assert.match(sPanel.querySelector(".upra-bubble.upra-streaming").textContent, /正在思考/);
  firstCall.options.onDelta("第一段");
  firstCall.options.onReasoning("先分析问题");
  firstCall.options.onDelta("，第二段");
  await new Promise((r) => setTimeout(r, 90));
  const streamingMsg = sPanel.querySelector(".upra-msg-assistant .upra-bubble.upra-streaming");
  assert.ok(streamingMsg, "增量到达后仍保持流式气泡");
  assert.match(streamingMsg.querySelector(".upra-stream-text").textContent, /第一段，第二段/);
  assert.match(streamingMsg.querySelector(".upra-reasoning-body").textContent, /先分析问题/, "流式阶段应显示思考过程");
  firstCall.resolve("第一段，**第二段**");
  await new Promise((r) => setTimeout(r, 40));
  const finalMsg = [...sPanel.querySelectorAll(".upra-msg-assistant")].pop();
  assert.strictEqual(finalMsg.querySelector(".upra-bubble").classList.contains("upra-streaming"), false, "完成后应退出流式状态");
  assert.strictEqual(finalMsg.querySelector(".upra-stream-text"), null);
  assert.strictEqual(finalMsg.querySelector(".upra-content strong")?.textContent, "第二段", "完成后应按 Markdown 渲染");
  assert.ok(finalMsg.querySelector(".upra-reasoning"), "完成后保留思考过程折叠块");
  assert.strictEqual(streamNotes.length, 1, "完成后应保存问答笔记");
  assert.match(streamNotes[0].answer, /\*\*第二段\*\*/);
  assert.strictEqual(sSendBtn.classList.contains("upra-stop"), false, "完成后恢复发送按钮");

  // 停止生成：通过 onController 中止、保留已生成内容、迟到错误不覆盖
  sInput.value = "第二问";
  sSendBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(streamCalls.length, 2);
  const secondCall = streamCalls[1];
  let abortCount = 0;
  secondCall.options.onController(() => { abortCount++; });
  secondCall.options.onDelta("已生成一半");
  await new Promise((r) => setTimeout(r, 90));
  sSendBtn.click(); // 生成中点击发送按钮 → 停止生成
  assert.strictEqual(abortCount, 1, "点击停止应调用模型层中止函数");
  assert.strictEqual(sSendBtn.classList.contains("upra-stop"), false);
  const stoppedMsg = [...sPanel.querySelectorAll(".upra-msg-assistant")].pop();
  assert.ok(stoppedMsg.classList.contains("upra-msg-stopped"), "停止后消息应带停止样式");
  assert.match(stoppedMsg.textContent, /已生成一半/, "停止后应保留已生成的部分内容");
  const lateError = new Error("已停止生成");
  lateError.code = "ABORTED";
  lateError.aborted = true;
  secondCall.reject(lateError);
  await new Promise((r) => setTimeout(r, 30));
  const afterStopMsg = [...sPanel.querySelectorAll(".upra-msg-assistant")].pop();
  assert.strictEqual(afterStopMsg.textContent.includes("请求失败"), false, "停止后的迟到异常不应追加错误消息");
  assert.strictEqual(streamNotes.length, 1, "停止生成不应保存问答笔记");
  streamAssistant.destroy();
  domStream.window.close();

  // ---- 工具 Agent 模式：开关持久化、工具卡片实时/最终渲染、撤销按钮 ----
  const domAgent = new JSDOM("<!doctype html><html><head></head><body></body></html>", { pretendToBeVisual: true });
  const adoc = domAgent.window.document;
  const agentCalls = [];
  const agentNotes = [];
  let agentSaved = null;
  let undoCount = 0;
  const agentApi = {
    css: assistantCSS,
    config: () => ({ apiUrl: "https://api.example.com/v1", apiKey: "k", model: "agent-model", target: "简体中文" }),
    configured: () => true,
    chat: async () => { throw new Error("Agent 模式下不应直接调用 chat"); },
    runAgent: (messages, options) => {
      const call = { messages, options };
      call.promise = new Promise((resolve, reject) => { call.resolve = resolve; call.reject = reject; });
      agentCalls.push(call);
      return call.promise;
    },
    undoAgentAction: async () => { undoCount++; return { undone: 1, summary: "已撤销最近一次 AI 的 1 项操作" }; },
    loadPaper: async () => paper,
    getView: () => ({ pageIndex: 0, selection: "" }),
    getPageText: async () => "",
    readState: async () => null,
    writeState: (value) => { agentSaved = value; },
    saveQANote: async (payload) => { agentNotes.push(payload); return { count: 1, summary: "已保存" }; },
    getPrompts: () => [],
    savePrompts: () => {},
    openSettings: () => {},
    onClose: () => {}
  };
  const agentAssistant = Assistant.create({ itemID: 11 }, adoc, agentApi);
  agentAssistant.show("ai");
  const aPanel = adoc.getElementById("universal-plugin-reader-assistant");
  const agentToggle = aPanel.querySelector('[data-role="agent-enabled"]');
  const agentPermission = aPanel.querySelector('[data-role="agent-permission"]');
  assert.ok(agentToggle && agentPermission, "应提供工具 Agent 开关与权限下拉");
  assert.strictEqual(agentToggle.checked, false);
  agentToggle.checked = true;
  agentToggle.dispatchEvent(new domAgent.window.Event("change", { bubbles: true }));
  agentPermission.value = "auto";
  agentPermission.dispatchEvent(new domAgent.window.Event("change", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 320));
  assert.ok(agentSaved?.prefs?.agentEnabled === true, "工具 Agent 开关应写入会话状态");
  assert.strictEqual(agentSaved?.prefs?.agentPermission, "auto");
  const aInput = aPanel.querySelector('[data-role="input"]');
  aInput.value = "请基于论文写一条笔记";
  aPanel.querySelector('[data-action="send"]').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(agentCalls.length, 1, "开启工具 Agent 后应调用 runAgent");
  const agentCall = agentCalls[0];
  assert.strictEqual(agentCall.options.permission, "auto");
  assert.strictEqual(typeof agentCall.options.onEvent, "function", "Agent 调用应带 onEvent 事件回调");
  agentCall.options.onDelta("我先查一下。");
  agentCall.options.onEvent({ type: "tool-call", id: "c1", name: "library_search", risk: "read", summary: "乡村性" });
  await new Promise((r) => setTimeout(r, 90));
  let streamingTools = aPanel.querySelector(".upra-msg-assistant .upra-tools");
  assert.ok(streamingTools, "工具调用开始时应显示工具卡片");
  assert.match(streamingTools.textContent, /搜索文献库/);
  assert.match(streamingTools.textContent, /进行中/);
  assert.ok(streamingTools.querySelector('.upra-tool-item[data-status="running"]'));
  agentCall.options.onEvent({ type: "tool-result", id: "c1", name: "library_search", ok: true, status: "ok", preview: "1 | 《乡村性论文》" });
  agentCall.options.onEvent({ type: "tool-call", id: "c2", name: "note_write", risk: "write", summary: "《笔记》" });
  agentCall.options.onEvent({ type: "tool-result", id: "c2", name: "note_write", ok: true, status: "ok", preview: "已新建子笔记" });
  await new Promise((r) => setTimeout(r, 90));
  streamingTools = aPanel.querySelector(".upra-msg-assistant .upra-tools");
  assert.strictEqual(streamingTools.querySelectorAll(".upra-tool-item").length, 2);
  assert.match(streamingTools.textContent, /写入笔记（写入）/);
  assert.match(streamingTools.textContent, /2\/2 成功/);
  agentCall.resolve({ text: "已经写好笔记：**核心结论**。", steps: [], undoAvailable: true });
  await new Promise((r) => setTimeout(r, 40));
  const agentFinal = [...aPanel.querySelectorAll(".upra-msg-assistant")].pop();
  assert.strictEqual(agentFinal.querySelector(".upra-bubble").classList.contains("upra-streaming"), false);
  assert.strictEqual(agentFinal.querySelector(".upra-content strong")?.textContent, "核心结论");
  assert.strictEqual(agentFinal.querySelectorAll(".upra-tool-item").length, 2);
  const undoBtn = agentFinal.querySelector('[data-action="undo-agent"]');
  assert.ok(undoBtn, "有写入操作时应提供撤销按钮");
  assert.strictEqual(agentNotes.length, 1, "Agent 回答同样保存问答笔记");
  undoBtn.click();
  await new Promise((r) => setTimeout(r, 40));
  assert.strictEqual(undoCount, 1, "点击撤销应调用 undoAgentAction");
  const afterUndo = [...aPanel.querySelectorAll(".upra-msg-assistant")].pop();
  assert.strictEqual(afterUndo.querySelector('[data-action="undo-agent"]'), null);
  assert.match(afterUndo.querySelector(".upra-tool-undo-result")?.textContent || "", /已撤销/);
  // 关闭工具 Agent 后恢复普通 chat 路径（stub 的 chat 抛错 → 验证错误消息正常呈现）
  agentToggle.checked = false;
  agentToggle.dispatchEvent(new domAgent.window.Event("change", { bubbles: true }));
  aInput.value = "普通提问";
  aPanel.querySelector('[data-action="send"]').click();
  await new Promise((r) => setTimeout(r, 30));
  assert.strictEqual(agentCalls.length, 1, "关闭工具 Agent 后不应再调用 runAgent");
  const lastMsg = [...aPanel.querySelectorAll(".upra-msg-assistant")].pop();
  assert.match(lastMsg.textContent, /请求失败/);
  agentAssistant.destroy();
  domAgent.window.close();

  console.log("reader-assistant: persistent toolbar, YAML note fields, AI context modes/prompt/height, multi-paper main sidebar, bodyless XUL window, dock toggle, item-pane AI tab, streaming replies/stop and Q&A notes passed");
})().catch((error) => { console.error(error); process.exit(1); });
