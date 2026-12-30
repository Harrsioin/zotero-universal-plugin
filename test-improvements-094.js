const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { JSDOM } = require("jsdom");

const dedupe = require("./dedupe.js");
const style = require("./library-style.js");
const aiClient = require("./ai-client.js");
const readerAssistant = require("./reader-assistant.js");

(async () => {
  // 1. Dead full-translate files removed & manifest cleaned
  for (const dead of ["./full-translate.xhtml", "./full-translate.js", "./full-translate.css"]) {
    assert.equal(fs.existsSync(dead), false, `死代码文件不应存在: ${dead}`);
  }
  const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
  assert.equal(manifest.version, "1.0.1");
  assert.ok(typeof manifest.applications.zotero.update_url === "string" && manifest.applications.zotero.update_url.startsWith("https://"), "Zotero 7+/10 要求 applications.zotero.update_url 必填，否则报不兼容");

  // 2. Dedupe: CJK short title (>=6) + single-field creator + ask pause
  const makeCN = (id, title, creator = { name: "张三" }) => ({
    id, key: `CN${id}`, libraryID: 1, itemTypeID: 22, parentID: null,
    dateAdded: `2026-01-0${id}`, dateModified: `2026-01-0${id}`,
    getField: (k) => ({ title, date: "2026", DOI: "", ISBN: "" }[k] || ""),
    getCreators: () => [creator],
    isRegularItem: () => true, isEditable: () => true,
    toJSON: () => ({ title, date: "2026" })
  });
  assert.equal(dedupe.matches(makeCN(1, "乡村旅游与节庆研究"), makeCN(2, "乡村旅游与节庆研究")), true, "6字以上中文同题应匹配");
  assert.equal(dedupe.matches(makeCN(1, "简短标题"), makeCN(2, "简短标题")), false, "过短中文题名仍应保守不匹配");
  let fakeNow = 1000;
  let mergedPrimary = null;
  const cn1 = makeCN(1, "中国乡村旅游文化资本研究");
  const cn2 = makeCN(2, "中国乡村旅游文化资本研究");
  const book = new Map([[1, cn1], [2, cn2]]);
  const ctrl = dedupe.create({
    now: () => fakeNow,
    config: () => ({ enabled: true, action: "ask", master: "oldest" }),
    get: (id) => book.get(id),
    candidates: async () => [...book.values()],
    schedule: (fn) => { fn(); return 1; },
    cancel: () => {},
    yield: async () => {},
    error: (e) => { throw e; },
    ask: async () => { fakeNow += 180_000; return "new"; },
    merge: async (primary) => { mergedPrimary = primary.id; }
  });
  ctrl.notify("add", "item", [2]);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(mergedPrimary, 2, "询问弹窗停留超过2分钟后仍应保留新导入条目身份");
  ctrl.stop();

  // 3. Library Style: /pinned & /pinned-parent protected in setStatus, IF > 100 no overflow
  const prefs = new Map([[style.prefix + "enabled", true], [style.prefix + "journal.sortBy", "-sciif"]]);
  const registered = new Map();
  let reqCount = 0;
  const pinnedItem = {
    id: 1, key: "P1", libraryID: 1, isRegularItem: () => true,
    tags: ["/pinned", "/pinned-parent", "/unread", "custom"],
    getTags: () => pinnedItem.tags.map((tag) => ({ tag })),
    removeTag: (t) => { pinnedItem.tags = pinnedItem.tags.filter((x) => x !== t); },
    addTag: (t) => { if (!pinnedItem.tags.includes(t)) pinnedItem.tags.push(t); },
    getField: (k) => k === "publicationTitle" ? "CA Cancer J Clin" : "",
    getCreators: () => [], saveTx: async () => {}
  };
  const rt = style.create({
    Zotero: {
      Prefs: { get: (k) => prefs.get(k), set: (k, v) => prefs.set(k, v) },
      Libraries: { get: () => ({ editable: true }) },
      Tags: { getColors: () => new Map([["/reading", { color: "#56a936", position: 0 }]]) },
      getMainWindows: () => [], getMainWindow: () => null,
      ItemTreeManager: { registerColumn: (c) => { registered.set(c.dataKey, c); return c.dataKey; }, unregisterColumn: () => {} },
      Notifier: { registerObserver: () => 1, unregisterObserver: () => {} },
      logError: () => {}
    },
    pluginID: "test",
    readCache: async () => ({ [JSON.stringify(["easyscholar", "CA Cancer J Clin", ""])]: { sciif: "503.1" } }),
    writeCache: async () => {},
    request: async () => { reqCount++; return {}; }
  });
  await rt.start();
  await rt.setStatus(pinnedItem, "/reading");
  assert.ok(pinnedItem.tags.includes("/pinned"), "切换状态不得移除 /pinned");
  assert.ok(pinnedItem.tags.includes("/pinned-parent"), "切换状态不得移除 /pinned-parent");
  assert.ok(!pinnedItem.tags.includes("/unread"));
  assert.ok(pinnedItem.tags.includes("/reading"));
  const highIFKey = registered.get("publicationTags").dataProvider(pinnedItem);
  assert.ok(!highIFKey.includes("-"), `IF > 100 排序键不得出现负号: ${highIFKey}`);
  const uncachedItem = { ...pinnedItem, getField: (k) => k === "publicationTitle" ? "Uncached Journal" : "" };
  registered.get("publicationTags").dataProvider(uncachedItem);
  assert.equal(reqCount, 0, "排序 dataProvider 只能查缓存，不得触发网络请求风暴");
  rt.stop();

  // 4. Batch Cleanup: preserve spaces inside multi-word tags & direct submit from input
  const cleanupHtml = fs.readFileSync("./batch-cleanup.xhtml", "utf8")
    .match(/<html:main[\s\S]*?<\/html:main>/)[0]
    .replace(/html:/g, "").replace(/<main/g, "<div").replace(/<\/main>/g, "</div>");
  const cleanupDom = new JSDOM("<body></body>", { runScripts: "outside-only" });
  const cw = cleanupDom.window;
  let addedTags = null;
  cw.arguments = [{
    data: { scopeLabel: "选中 1 个条目", tags: [], notes: [] },
    addTags: async (tags) => { addedTags = tags; return { added: tags.length, affected: 1 }; },
    deleteTags: async () => ({ removed: 0, affected: 0 }),
    deleteNotes: async () => ({ trashed: 0 }),
    refreshData: async () => ({ scopeLabel: "选中 1 个条目", tags: [], notes: [] })
  }];
  cw.eval(fs.readFileSync("./batch-cleanup.js", "utf8"));
  cw.document.body.innerHTML = cleanupHtml;
  cw.document.dispatchEvent(new cw.Event("DOMContentLoaded", { bubbles: true }));
  cw.document.getElementById("add-tags-input").value = "machine learning; deep learning，rural tourism";
  cw.document.getElementById("add-tags-input").dispatchEvent(new cw.Event("input"));
  assert.equal(cw.document.getElementById("add-tags-submit").disabled, false, "输入文本后应可直接点击提交");
  cw.document.getElementById("add-tags-submit").click();
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(JSON.parse(JSON.stringify(addedTags)), ["machine learning", "deep learning", "rural tourism"]);
  cw.close();

  // 5. AI Client: developer role mapping, OpenAI reasoning params, Gemini thinkingConfig & required toolChoice
  const oaReasoning = aiClient.buildPayload("openai", { apiUrl: "https://api.openai.com/v1", model: "o3-mini", temperature: "0.7", maxTokens: "2048", reasoning: "high" }, [
    { role: "developer", content: "dev rule" },
    { role: "user", content: "hi" }
  ], { stream: false });
  assert.equal(oaReasoning.messages[0].role, "system");
  assert.equal(oaReasoning.temperature, undefined, "OpenAI 推理模型应省略 temperature");
  assert.equal(oaReasoning.max_completion_tokens, 2048);
  const gemPayload = aiClient.buildPayload("gemini", { model: "gemini-2.5-pro", reasoning: "medium" }, [
    { role: "user", content: "test" }
  ], { tools: [{ name: "paper_read", description: "read", parameters: { type: "object", properties: {} } }], toolChoice: "required" });
  assert.equal(gemPayload.toolConfig.functionCallingConfig.mode, "ANY");
  assert.ok(gemPayload.generationConfig.thinkingConfig.thinkingBudget > 0);

  // 6. Reader Assistant: inline Markdown code protection
  const html = readerAssistant.renderMarkdown("调用 `foo_bar_baz` 和 **加粗**");
  assert.ok(html.includes("<code>foo_bar_baz</code>"), "行内代码中的下划线不应被转成斜体");
  assert.ok(html.includes("<strong>加粗</strong>"));

  // 7. Bootstrap: all annotation types + HTML comment stripping + Sync timestamp guard
  const source = fs.readFileSync("./bootstrap.js", "utf8");
  const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');
  const bPrefs = new Map();
  let syncNote = null;
  class MockNote {
    constructor() { this.id = 1; this.tags = []; }
    addTag(tag) { this.tags.push({ tag }); }
    getTags() { return this.tags; }
    isNote() { return true; }
    setNote(n) { this.note = n; }
    getNote() { return this.note; }
    async saveTx() { syncNote = this; }
  }
  const bCtx = {
    Zotero: {
      Prefs: { get: (k) => bPrefs.get(k), set: (k, v) => bPrefs.set(k, v) },
      Libraries: { userLibraryID: 1 },
      Search: class { addCondition() {} async search() { return syncNote ? [1] : []; } },
      Item: MockNote,
      Items: { get: (id) => id === 1 ? syncNote : null },
      getMainWindow: () => null,
      getMainWindows: () => [],
      logError: (e) => { throw e; }
    },
    Services: { appinfo: { OS: "WINNT" } }
  };
  vm.runInNewContext(`${source.slice(0, exportsAt)}applyFeaturePreferences = () => {}; globalThis.__t = { collectAnnotationRecords, SYNC_CONFIG_PREFS, saveSyncedConfig, loadSyncedConfig, renderSyncedConfigNote, SYNC_CONFIG_SCHEMA, SYNC_CONFIG_VERSION };`, bCtx);
  const bt = bCtx.__t;
  const mockAtt = {
    id: 10, isFileAttachment: () => true,
    getAnnotations: () => [
      { id: 1, key: "A1", annotationType: "highlight", annotationText: "hl", annotationComment: "<p>第一行</p><p>第二行</p>", annotationColor: "#FFD400", getTags: () => [] },
      { id: 2, key: "A2", annotationType: "underline", annotationText: "ul", annotationComment: "", annotationColor: "#2EA8E5", getTags: () => [] },
      { id: 3, key: "A3", annotationType: "note", annotationText: "", annotationComment: "便签内容", annotationColor: "#FF6666", getTags: () => [] },
      { id: 4, key: "A4", annotationType: "image", annotationText: "", annotationComment: "图注", annotationColor: "#5FB236", getTags: () => [] }
    ]
  };
  const recs = bt.collectAnnotationRecords([{
    id: 100, key: "P100", isRegularItem: () => true, getDisplayTitle: () => "测试文献", getAttachments: () => [10]
  }], () => [mockAtt]);
  assert.equal(recs.length, 4, "批注总览应收录高亮/下划线/便签/图片等全部类型");
  assert.equal(recs.find((r) => r.key === "A1").comment, "第一行\n第二行", "HTML 评论应清洗为纯文本");

  // Sync guard: stale remote timestamp does not overwrite newer local config unless force:true
  bPrefs.set("remarks-column.sort.enabled", false);
  bPrefs.set("remarks-column.sync.updatedAt", "2026-12-25T10:00:00.000Z");
  syncNote = new MockNote();
  syncNote.setNote(bt.renderSyncedConfigNote({
    schema: bt.SYNC_CONFIG_SCHEMA,
    version: bt.SYNC_CONFIG_VERSION,
    updatedAt: "2026-12-24T10:00:00.000Z",
    preferences: { "remarks-column.sort.enabled": true }
  }));
  assert.equal(await bt.loadSyncedConfig(), false, "远端较旧配置不得自动覆盖本机较新配置");
  assert.equal(bPrefs.get("remarks-column.sort.enabled"), false);
  assert.equal(await bt.loadSyncedConfig({ force: true }), true, "手动 force 恢复应允许覆写");
  assert.equal(bPrefs.get("remarks-column.sort.enabled"), true);
  assert.ok(bt.SYNC_CONFIG_PREFS.includes("remarks-column.toolbar.hidden"));
  assert.ok(bt.SYNC_CONFIG_PREFS.includes("remarks-column.sort.enabled"));
  assert.ok(!bt.SYNC_CONFIG_PREFS.includes("remarks-column.obsidian.template"));
  assert.ok(!bt.SYNC_CONFIG_PREFS.includes("remarks-column.translate.apiKey"));

  // 8. 0.95.0: Parser v10 (T&F cover + Open Access / affiliation footers + footnote rule + cross-page reconnect)
  const study = require("./reader-study.js");
  const records = require("./reader-records.js");
  assert.equal(study.PARSER_VERSION, 12);
  const line = (text, left, top, width, height = 10) => ({ text, left, top, width, height });
  // Simulate T&F page 2 bottom with affiliation + CC license + page 3 continuation
  const p2Blocks = study.pageBlocks([
    line("Festivals, as ICH, are also appreciated as catalysers of change due to their potential to reveal latent", 60, 620, 480, 10),
    line("liverpool John moores university, redmonds building brownlow both authors' affiliation at the time data for this study were collected was the university of Sunderland.", 60, 710, 460, 8),
    line("this is an open access article distributed under the terms of the creative commons attribution license (http://creativecommons.org/licenses/by/4.0/), which permits unrestricted use, distribution, and reproduction.", 60, 740, 460, 8)
  ], 600, 800, 2, [], { hadCoverPage: true, rules: [{ left: 60, right: 200, top: 700, bottom: 701, width: 140, height: 1 }] });
  const p3Blocks = study.pageBlocks([
    line("dimensions of cities (Melis, 2020), and to unlock counter-narratives to the dominant neoliberal order.", 60, 80, 480, 10)
  ], 600, 800, 3, [], { hadCoverPage: true });
  const mergedBody = study.readingContent([...p2Blocks, ...p3Blocks]);
  assert.equal(mergedBody.length, 1, "过滤页脚与版权声明后，跨页未完句应自动合并为完整一段");
  assert.ok(mergedBody[0].text.includes("reveal latent dimensions of cities"), "跨页句子应自然衔接");
  assert.ok(!mergedBody[0].text.toLowerCase().includes("creative commons"), "Open Access 版权声明不得混入正文");
  assert.ok(!mergedBody[0].text.toLowerCase().includes("university of sunderland"), "作者单位脚注不得混入正文");
  assert.ok(study.parseQualityIssues([{ pageNumber: 2, kind: "paragraph", text: "this is an open access article distributed under the terms of the creative commons" }]).length > 0, "旧缓存中泄漏的版权页脚须被质检捕获并自动重解析");

  // 9. 0.95.0: Clean Markdown export & parse roundtrip + AI Markdown table formatting
  const sampleData = {
    title: "Urban Festivals", pageCount: 3, parserVersion: 10,
    paragraphs: [
      { index: 1, pageNumber: 2, kind: "heading", level: 2, text: "Introduction" },
      { index: 2, pageNumber: 2, kind: "paragraph", role: "abstract", text: "This study explores festivals." },
      { index: 3, pageNumber: 2, kind: "table", assetLabel: "Table 1. Summary", text: "Table 1. Summary City Count", cells: [[{ text: "City" }, { text: "Count" }], [{ text: "Milan" }, { text: "12" }]] },
      { index: 4, pageNumber: 3, kind: "footnote", text: "Should be excluded." },
      { index: 5, pageNumber: 3, kind: "reference", text: "Melis 2020." }
    ]
  };
  const md = records.markdown(sampleData, { key: "PDFKEY01" });
  assert.ok(md.includes("## Introduction"));
  assert.ok(md.includes("| City | Count |\n| --- | --- |\n| Milan | 12 |"), "表格应导出为标准 Markdown 表格");
  assert.ok(!md.includes("Should be excluded"), "脚注不得导出到 Markdown");
  assert.ok(!md.includes("Melis 2020"), "参考文献不得导出到 Markdown");
  const parsedMd = records.parseMarkdown(md);
  assert.equal(parsedMd.title, "Urban Festivals");
  assert.ok(parsedMd.paragraphs.some((p) => p.kind === "table" && p.text.includes("| Milan | 12 |")));

  const aiCtx = readerAssistant.buildPaperContext({ title: "Urban Festivals", paragraphs: sampleData.paragraphs }, { question: "Summary City" });
  assert.ok(aiCtx.includes("| City | Count |"), "AI 上下文应以 Markdown 表格形式传递结构化表格");

  // 10. 0.95.0: Untranslated bilingual highlight (block.sentences undefined) + Associate Editor filter
  const edBlocks = study.readingContent([
    { pageNumber: 2, kind: "heading", text: "KEYWORDS", fontSize: 12, box: { left: 0.1, top: 0.3, width: 0.8, height: 0.03 } },
    { pageNumber: 2, kind: "heading", text: "ASSOCIATE EDITOR", fontSize: 11, box: { left: 0.1, top: 0.35, width: 0.8, height: 0.03 } },
    { pageNumber: 2, kind: "paragraph", text: "Alexandra Coghlan", fontSize: 10, box: { left: 0.1, top: 0.39, width: 0.8, height: 0.03 } },
    { pageNumber: 2, kind: "paragraph", text: "First sentence here. Second sentence here.", fontSize: 10, box: { left: 0.1, top: 0.45, width: 0.8, height: 0.05 } }
  ]);
  assert.ok(!edBlocks.some((b) => /associate editor|alexandra coghlan/i.test(b.text)), "ASSOCIATE EDITOR 与副主编姓名应被过滤");
  const uDom = new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>', { pretendToBeVisual: true });
  const uDoc = uDom.window.document;
  const uMarks = [];
  const uText = "First sentence here. Second sentence here.";
  const uChars = [...uText].map((c, i) => ({ c, rect: [10 + i * 2, 70, 12 + i * 2, 75], offset: i }));
  const uApp = {
    pdfDocument: { numPages: 1, fingerprints: ["untrans-hl"], getPageData: async () => ({ viewBox: [0, 0, 100, 100], chars: uChars }) },
    pdfViewer: { container: uDoc.querySelector("#pdf"), getPageView: () => null }
  };
  const uReader = { _internalReader: { _state: { theme: { background: "#cce8cf", foreground: "#1b2a1e" } }, _primaryView: { _iframeWindow: { PDFViewerApplication: uApp } } } };
  const uData = {
    schema: 1, parserVersion: study.PARSER_VERSION,
    identity: JSON.stringify([1, "u1", "sig", ["untrans-hl"], 1, "中文"]),
    pageCount: 1, emptyPages: [], target: "中文",
    paragraphs: [{ id: "p1", index: 1, pageNumber: 1, kind: "paragraph", text: uText, box: { left: 0.05, top: 0.2, width: 0.9, height: 0.2 } }]
  };
  const uState = study.create(uReader, uDoc, {
    css: "", config: () => ({ target: "中文" }), source: async () => ({ id: "u1", signature: "sig" }),
    annotationColors: () => [{ name: "黄色", color: "#FFD400" }, { name: "红色", color: "#FF6666" }],
    readCache: async () => uData, writeCache: async () => {}, annotations: async () => uMarks,
    annotate: async (m) => { uMarks.push({ id: 901, key: "MK1", ...m }); },
    updateAnnotation: async (patch) => {
      const target = uMarks.find((m) => m.key === patch.key);
      if (target) {
        if (patch.color) target.color = patch.color;
        if (patch.comment !== undefined) target.comment = patch.comment;
      }
    },
    deleteAnnotation: async (target) => {
      const idx = uMarks.findIndex((m) => m.key === target.key);
      if (idx >= 0) uMarks.splice(idx, 1);
    }
  });
  await uState.ready;
  assert.equal(uState.panel.dataset.theme, "green", "自动模式应识别 Zotero 内部护眼绿主题");
  const secondSpan = uDoc.querySelectorAll('[data-sentence]')[1];
  const uRange = uDoc.createRange(); uRange.setStart(secondSpan.firstChild, 0); uRange.setEnd(secondSpan.firstChild, 10);
  uDoc.getSelection().removeAllRanges(); uDoc.getSelection().addRange(uRange);
  uDoc.dispatchEvent(new uDoc.defaultView.Event("selectionchange"));
  uDoc.querySelector('.uprs-swatch').click();
  for (let i = 0; i < 40 && !uMarks.length; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(uMarks.length, 1, "未翻译段落在对照模式划选第2句点击色点应正常高亮，不得报 block.sentences is undefined");
  assert.equal(uMarks[0].color, "#ffd400", "传给 Zotero 的批注颜色必须转为小写十六进制，避免 Invalid annotation color");
  assert.equal(uMarks[0].text, "Second sentence here.");
  for (let i = 0; i < 40 && !secondSpan.__uprsMarks; i++) await new Promise((r) => setTimeout(r, 5));
  // Click highlighted sentence -> popover opens -> recolor -> save comment -> delete
  uDoc.getSelection().removeAllRanges();
  secondSpan.click();
  const markPop = uDoc.querySelector(".uprs-mark-popover");
  assert.equal(markPop.hidden, false, "点击已高亮句子应弹出改色/编辑/删除条");
  markPop.querySelectorAll(".uprs-swatch")[1].click();
  for (let i = 0; i < 40 && uMarks[0].color !== "#ff6666"; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(uMarks[0].color, "#ff6666", "点击色点应同步修改 Zotero 高亮颜色");
  secondSpan.click();
  markPop.querySelector("[data-mark-comment]").value = "核心论点";
  markPop.querySelector('[data-action="mark-save"]').click();
  for (let i = 0; i < 40 && uMarks[0].comment !== "核心论点"; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(uMarks[0].comment, "核心论点", "保存批注应同步写入 Zotero 原生批注");
  secondSpan.click();
  markPop.querySelector('[data-action="mark-delete"]').click();
  for (let i = 0; i < 40 && uMarks.length; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(uMarks.length, 0, "点击删除应从 Zotero 彻底移除高亮");
  assert.equal(secondSpan.classList.contains("uprs-highlighted"), false, "删除后页面高亮应立即消失");
  uState.destroy(); uDom.window.close();

  // 11. 0.95.0: T&F left-Abstract / right-Keywords layout keeps Introduction right above its paragraph
  const tfPage = study.pageBlocks([
    line("ABSTRACT", 60, 180, 70, 11),
    line("This paper examines urban festivals in Sardinia as living heritage.", 60, 200, 300, 10),
    line("We show how a cartographic approach informs sustainable policy.", 60, 215, 300, 10),
    line("More abstract details about post-qualitative inquiry follow here.", 60, 230, 300, 10),
    line("Finally we discuss implications for urban planning and futures.", 60, 245, 300, 10),
    line("KEYWORDS", 390, 180, 70, 11),
    line("Cartography; urban festivals;", 390, 200, 150, 9),
    line("sustainable", 390, 214, 80, 9),
    line("ASSOCIATE EDITOR", 390, 240, 110, 9),
    line("Alexandra Coghlan", 390, 254, 100, 9),
    line("Introduction", 60, 340, 80, 13),
    line("It is a truism that festivals have been intrinsic to human existence for centuries and generally reflect", 60, 362, 480, 10),
    line("human cultures (Falassi, 1987). There has been a proliferation of festivals since the Second World War.", 60, 376, 480, 10)
  ], 600, 800, 2, [], { hadCoverPage: true });
  const tfClean = study.readingContent(tfPage);
  const idxAbs = tfClean.findIndex((b) => b.text.includes("urban festivals in Sardinia"));
  const idxKw = tfClean.findIndex((b) => b.text.includes("Cartography"));
  const idxIntro = tfClean.findIndex((b) => b.text === "Introduction");
  const idxBody = tfClean.findIndex((b) => b.text.includes("It is a truism"));
  assert.ok(idxAbs >= 0 && idxKw > idxAbs && idxIntro > idxKw && idxBody === idxIntro + 1,
    `顺序应为 Abstract -> Keywords -> Introduction -> 正文，实际: ${tfClean.map((b) => b.text.slice(0, 20)).join(" | ")}`);
  assert.ok(!tfClean.some((b) => /associate editor|alexandra coghlan/i.test(b.text)), "副主编信息应被过滤");

  // 12. 0.97.0: Wiley multi-line title (>30 chars line 2) + left Correspondence sidebar + Page 2 KERRIGAN running header + seamless cross-page Abstract
  const wileyMeta = { title: "Rural being: Merleau-Ponty, embodied perception and intersectionality", authors: ["Kerrigan"], publication: "Sociologia Ruralis" };
  const wileyP1 = study.pageBlocks([
    line("SPECIAL ISSUE ARTICLE", 40, 20, 120, 9),
    line("Rural being: Merleau-Ponty, embodied", 40, 62, 340, 20),
    line("perception and intersectionality", 40, 88, 300, 20),
    line("Nathan Aaron Kerrigan PhD", 40, 145, 160, 11),
    line("College of Law, Social and Criminal", 40, 210, 115, 8.5),
    line("Justice, Birmingham City University,", 40, 222, 115, 8.5),
    line("Birmingham, West Midlands, UK", 40, 234, 115, 8.5),
    line("Correspondence", 40, 260, 70, 8.5),
    line("Nathan Aaron Kerrigan, Birmingham", 40, 272, 115, 8.5),
    line("City University, Birmingham, UK.", 40, 284, 115, 8.5),
    line("Email: Nathan.Kerrigan@bcu.ac.uk", 40, 296, 115, 8.5),
    line("Abstract", 180, 210, 50, 11),
    line("Discussions of space, place and intersectionality have", 180, 228, 360, 10),
    line("been present in rural studies since the early 2010s. Here, I argue that", 180, 740, 360, 10)
  ], 600, 800, 1, [], { meta: wileyMeta });
  const wileyP2 = study.pageBlocks([
    line("KERRIGAN", 40, 30, 55, 9),
    line("2", 540, 30, 10, 9),
    line("rural is an extension of the body, which is habituated and oriented through pre-reflective bodily habits.", 180, 75, 360, 10),
    line("KEYWORDS", 180, 120, 65, 10),
    line("embodied perception, intersectionality, Merleau-Ponty, rural, body", 180, 138, 340, 9.5),
    line("1 | INTRODUCTION", 40, 185, 115, 12),
    line("Discussions of space, place and intersectionality have been present in rural studies.", 40, 210, 480, 10)
  ], 600, 800, 2, [], { meta: wileyMeta });
  const wileyClean = study.readingContent([...wileyP1, ...wileyP2], wileyMeta);
  assert.equal(wileyClean[0].text, "Rural being: Merleau-Ponty, embodied perception and intersectionality", "超过30字符的双行大标题必须完整合并");
  assert.ok(!wileyClean.some((b) => /correspondence|bcu\.ac\.uk|special issue|kerrigan/i.test(b.text)), "通讯作者栏、Special Issue 与页眉姓氏 KERRIGAN 不得混入正文");
  const wileyAbs = wileyClean.find((b) => b.text.includes("Discussions of space, place"));
  assert.ok(wileyAbs && wileyAbs.text.includes("Here, I argue that rural is an extension of the body"), "跨页摘要在去除页眉 KERRIGAN 后必须无缝合并为完整一段");
  assert.ok(study.parseQualityIssues([
    { pageNumber: 1, kind: "heading", text: "Rural being: Merleau-Ponty, embodied" },
    { pageNumber: 1, kind: "paragraph", text: "Correspondence" },
    { pageNumber: 2, kind: "paragraph", text: "KERRIGAN" }
  ], wileyMeta).length >= 3, "旧缓存的截断标题、Correspondence 与页眉姓氏须被质检捕获并自动重解析");

  // 13. 1.0.1: uprs-more-menu fixed positioning (not clipped by toolbar overflow-x) & accurate column-header right-click detection
  const studyCss = fs.readFileSync("./reader-study.css", "utf8");
  assert.match(studyCss, /\.uprs-more-menu\s*\{[\s\S]*?position:\s*fixed;/, "更多菜单必须使用 fixed 定位，避免被工具栏 overflow-x 裁切");
  const hdrDom = new JSDOM(`<!doctype html><html><head></head><body>
    <div id="zotero-items-toolbar"></div>
    <div id="zotero-items-tree">
      <div class="virtualized-table-header">
        <span class="cell title">标题</span>
        <span class="cell remarks-column-codex-local-rating">评级</span>
        <span class="cell remarks-column-codex-local-paperParagraph">突出作用</span>
        <span class="cell publicationTitle">出版物</span>
      </div>
      <div class="virtualized-table-body">
        <div class="row"><span class="cell title">某篇论文标题</span></div>
      </div>
    </div>
    <div id="zotero-column-picker"></div>
  </body></html>`, { pretendToBeVisual: true });
  const hWin = hdrDom.window, hDoc = hWin.document;
  hDoc.createXULElement = (t) => hDoc.createElement(t);
  const hPrefs = new Map([[style.prefix + "enabled", true]]);
  const hCols = [
    { dataKey: "title", label: "标题", hidden: false, ordinal: 0 },
    { dataKey: "remarks-column@codex.local-rating", label: "评级", hidden: false, ordinal: 1 },
    { dataKey: "remarks-column@codex.local-paperParagraph", label: "突出作用", hidden: false, ordinal: 2 },
    { dataKey: "publicationTitle", label: "出版物", hidden: false, ordinal: 3 }
  ];
  hWin.ZoteroPane = {
    itemsView: {
      tree: { _columns: { getAsArray: () => hCols } },
      _getColumnPrefs: () => ({}),
      _storeColumnPrefs: () => {},
      _renderCell: () => hDoc.createElement("span"),
      refreshAndMaintainSelection: async () => {}
    },
    getSelectedItems: () => []
  };
  const hRuntime = style.create({
    Zotero: {
      Prefs: { get: (k) => hPrefs.get(k), set: (k, v) => hPrefs.set(k, v) },
      Libraries: { get: () => ({ editable: true }) },
      Tags: { getColors: () => new Map() },
      getMainWindow: () => hWin,
      getMainWindows: () => [hWin],
      ItemTreeManager: {
        registerColumn: (c) => `remarks-column@codex.local-${c.dataKey}`,
        unregisterColumn: () => {}
      },
      Notifier: { registerObserver: () => 1, unregisterObserver: () => {} },
      logError: () => {}
    },
    pluginID: "remarks-column@codex.local",
    readCache: async () => ({}),
    writeCache: async () => {}
  });
  await hRuntime.start();
  const hPop = hDoc.getElementById("zotero-column-picker");
  // 先点击正文行里的标题单元格，再右键点击“突出作用”表头 -> 不得误显“列设置 (标题)”
  hDoc.querySelector(".virtualized-table-body .cell.title").dispatchEvent(new hWin.MouseEvent("mousedown", { bubbles: true }));
  hDoc.querySelector(".virtualized-table-header .remarks-column-codex-local-paperParagraph").dispatchEvent(new hWin.MouseEvent("contextmenu", { bubbles: true }));
  hPop.dispatchEvent(new hWin.Event("popupshowing", { bubbles: true }));
  assert.ok(![...hPop.children].some((n) => /列设置/.test(n.getAttribute("label") || "")), "右键非 Style 列（如突出作用）时不得误显示列设置 (标题)");
  // 右键点击“评级”表头（类名中 @ 和 . 被转为 -）-> 必须准确显示“列设置 (评级)”
  hDoc.querySelector(".virtualized-table-header .remarks-column-codex-local-rating").dispatchEvent(new hWin.MouseEvent("contextmenu", { bubbles: true }));
  hPop.dispatchEvent(new hWin.Event("popupshowing", { bubbles: true }));
  assert.ok([...hPop.children].some((n) => n.getAttribute("label") === "列设置 (评级)"), "右键评级列（含转义类名）必须准确显示列设置 (评级)");
  // 右键点击“出版物”表头 -> 必须准确显示“列设置 (出版物)”
  hDoc.querySelector(".virtualized-table-header .publicationTitle").dispatchEvent(new hWin.MouseEvent("contextmenu", { bubbles: true }));
  hPop.dispatchEvent(new hWin.Event("popupshowing", { bubbles: true }));
  assert.ok([...hPop.children].some((n) => n.getAttribute("label") === "列设置 (出版物)"), "右键出版物列必须准确显示列设置 (出版物)");
  hRuntime.stop();
  hdrDom.window.close();

  console.log("improvements-094 regression tests passed");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
