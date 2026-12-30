const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const { JSDOM } = require("jsdom");
const readerInlineAskSource = fs.readFileSync("./reader-inline-ask.js", "utf8");
const noteInlineWriteSource = fs.readFileSync("./note-inline-write.js", "utf8");
const ReaderInlineAsk = require("./reader-inline-ask.js");
const NoteInlineWrite = require("./note-inline-write.js");
const bootstrapSource = fs.readFileSync("./bootstrap.js", "utf8");
const readerAssistantSource = fs.readFileSync("./reader-assistant.js", "utf8");
const preferencesSource = fs.readFileSync("./preferences.js", "utf8");
const preferencesXHTML = fs.readFileSync("./preferences.xhtml", "utf8");

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- static wiring ----
assert.match(bootstrapSource, /const AI_SELECTION_POPUP_PREF = "remarks-column\.ai\.selectionPopup"/);
assert.match(bootstrapSource, /const AI_NOTE_INLINE_PREF = "remarks-column\.ai\.noteInline"/);
assert.match(bootstrapSource, /function registerReaderSelectionAssist\(\)/);
assert.match(bootstrapSource, /registerEventListener\("renderTextSelectionPopup", handler, PLUGIN_ID\)/);
assert.match(bootstrapSource, /function appendReaderSelectionAskButtons\(reader, doc, params, append\)/);
assert.match(bootstrapSource, /function ensureNoteInlineWriter\(win\)/);
assert.match(bootstrapSource, /function removeNoteInlineWriter\(win\)/);
assert.match(bootstrapSource, /function buildReaderSelectionAskApi\(reader/);
assert.match(bootstrapSource, /unregisterReaderSelectionAssist = registerReaderSelectionAssist\(\)/);
assert.match(bootstrapSource, /unregisterNoteInlineWindowWatcher\(\)/);
assert.match(bootstrapSource, /closeAllNoteInlineWriters\(\)/);
assert.match(bootstrapSource, /try \{ ensureNoteInlineWriter\(win\); \} catch \(_\) \{\}/);
assert.match(bootstrapSource, /removeNoteInlineWriter\(win\);/);
assert.match(readerAssistantSource, /function appendQuote\(text\)/);
assert.match(readerAssistantSource, /state\.appendQuote = appendQuote;/);
assert.match(bootstrapSource, /contextMode === "selection" \? "根据选区"/);
assert.match(preferencesSource, /aiSelectionPopup: "remarks-column\.ai\.selectionPopup"/);
assert.match(preferencesSource, /aiNoteInline: "remarks-column\.ai\.noteInline"/);
assert.match(preferencesXHTML, /id="universal-ai-selection-popup"/);
assert.match(preferencesXHTML, /id="universal-ai-note-inline"/);

(async () => {
  // ===================== ReaderInlineAsk：PDF 选区提问面板 =====================
  {
    const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { pretendToBeVisual: true });
    const doc = dom.window.document;
    const view = dom.window;
    let configured = true;
    const chatCalls = [];
    const copied = [];
    const saved = [];
    let settingsOpened = 0;
    const api = {
      css: ".upra-ia-panel { width: 380px; }",
      configured: () => configured,
      config: () => ({ model: "m1", target: "简体中文" }),
      target: () => "简体中文",
      chat: (messages, options) => {
        const call = { messages, options };
        call.promise = new Promise((resolve, reject) => { call.resolve = resolve; call.reject = reject; });
        chatCalls.push(call);
        return call.promise;
      },
      renderMarkdown: (markdown) => `<p><strong>${String(markdown).replace(/\*\*/g, "")}</strong></p>`,
      copy: (text) => copied.push(text),
      saveNote: async (payload) => { saved.push(payload); return { summary: "已保存为条目笔记" }; },
      openSettings: () => { settingsOpened++; }
    };
    const controller = ReaderInlineAsk.openSelectionAsk({ doc, text: "选中文字ABC", pageLabel: "3", rect: [100, 120, 200, 140], api });
    assert.ok(controller && controller.root === doc.querySelector(".upra-ia-panel"));
    const root = controller.root;
    assert.match(root.textContent, /第 3 页/);
    assert.match(root.textContent, /选中文字ABC/);
    assert.ok(doc.getElementById("universal-plugin-inline-assist-style"), "应注入内联辅助样式");

    // 快捷“翻译”
    root.querySelector('[data-ia-quick="translate"]').click();
    await wait(10);
    assert.strictEqual(chatCalls.length, 1);
    assert.match(chatCalls[0].messages[1].content, /翻译成简体中文/);
    assert.match(chatCalls[0].messages[1].content, /选中文字ABC/);
    assert.ok(root.querySelector('[data-role="answer"]').classList.contains("upra-live-caret"));
    assert.strictEqual(root.querySelector('[data-ia-action="send"]').classList.contains("upra-stop"), true);
    chatCalls[0].options.onDelta("译文");
    chatCalls[0].options.onDelta("内容");
    await wait(70);
    assert.match(root.querySelector('[data-role="answer"]').textContent, /译文内容/);
    chatCalls[0].resolve("**译文内容**");
    await wait(20);
    const answerEl = root.querySelector('[data-role="answer"]');
    assert.ok(answerEl.querySelector("strong"), "完成后应按 Markdown 渲染");
    assert.strictEqual(answerEl.classList.contains("upra-live-caret"), false);
    assert.strictEqual(root.querySelector(".upra-ia-actions").hidden, false);
    assert.strictEqual(root.querySelector('[data-ia-action="send"]').classList.contains("upra-stop"), false);

    // 复制与保存为条目笔记
    root.querySelector('[data-ia-action="copy"]').click();
    assert.deepStrictEqual(copied, ["**译文内容**"]);
    assert.match(root.querySelector('[data-role="status"]').textContent, /已复制/);
    root.querySelector('[data-ia-action="save-note"]').click();
    await wait(10);
    assert.strictEqual(saved.length, 1);
    assert.strictEqual(saved[0].contextMode, "selection");
    assert.strictEqual(saved[0].model, "m1");
    assert.strictEqual(saved[0].answer, "**译文内容**");
    assert.match(saved[0].question, /选中文字ABC/);
    assert.match(root.querySelector('[data-role="status"]').textContent, /已保存/);

    // 自定义问题 + 停止生成
    const input = root.querySelector('[data-role="question"]');
    input.value = "这段是什么意思？";
    input.dispatchEvent(new view.Event("input", { bubbles: true }));
    const sendBtn = root.querySelector('[data-ia-action="send"]');
    assert.strictEqual(sendBtn.disabled, false);
    sendBtn.click();
    await wait(10);
    assert.strictEqual(chatCalls.length, 2);
    assert.match(chatCalls[1].messages[1].content, /这段是什么意思？/);
    assert.match(chatCalls[1].messages[1].content, /选中文字ABC/);
    let abortCount = 0;
    chatCalls[1].options.onController(() => {
      abortCount++;
      const error = new Error("已停止生成");
      error.code = "ABORTED";
      error.aborted = true;
      chatCalls[1].reject(error);
    });
    chatCalls[1].options.onDelta("部分答案");
    await wait(70);
    sendBtn.click(); // 生成中点击 → 停止
    await wait(30);
    assert.strictEqual(abortCount, 1);
    assert.match(root.querySelector('[data-role="status"]').textContent, /已停止生成/);
    assert.match(root.querySelector('[data-role="answer"]').textContent, /部分答案/);

    // 关闭后移除面板
    root.querySelector('button[aria-label="关闭 AI 选区提问"]').click();
    assert.strictEqual(doc.querySelector(".upra-ia-panel"), null);

    // 未配置接口：提示并显示“打开设置”
    configured = false;
    const controller2 = ReaderInlineAsk.openSelectionAsk({ doc, text: "未配置选区", api });
    const root2 = controller2.root;
    root2.querySelector('[data-ia-quick="explain"]').click();
    await wait(20);
    assert.strictEqual(chatCalls.length, 2);
    assert.match(root2.querySelector('[data-role="status"]').textContent, /尚未配置 AI 接口/);
    assert.strictEqual(root2.querySelector('[data-ia-action="settings"]').hidden, false);
    root2.querySelector('[data-ia-action="settings"]').click();
    assert.strictEqual(settingsOpened, 1);
    controller2.destroy();
    assert.strictEqual(doc.querySelector(".upra-ia-panel"), null);
    dom.window.close();
  }

  // ===================== NoteInlineWrite：笔记编辑器行内写作 =====================
  {
    const ndom = new JSDOM("<!doctype html><html><head></head><body><p id=\"para\">这是原始选中文本内容</p></body></html>", { pretendToBeVisual: true });
    const ndoc = ndom.window.document;
    const nview = ndom.window;
    const iframe = { contentDocument: ndoc, contentWindow: nview };
    let enabled = true;
    const posted = [];
    const editorEl = { _editorInstance: { _postMessage: (message) => posted.push(message) } };
    const inlineCalls = [];
    const copied = [];
    let settingsOpened = 0;
    const api = {
      css: ".upra-niw-toolbar { position: fixed; }",
      enabled: () => enabled,
      configured: () => true,
      config: () => ({ model: "m2", target: "简体中文" }),
      target: () => "简体中文",
      chat: (messages, options) => {
        const call = { messages, options };
        call.promise = new Promise((resolve, reject) => { call.resolve = resolve; call.reject = reject; });
        inlineCalls.push(call);
        return call.promise;
      },
      copy: (text) => copied.push(text),
      openSettings: () => { settingsOpened++; }
    };
    const controller = NoteInlineWrite.attach({ iframe, editorElement: editorEl, api });
    assert.ok(controller, "应创建行内写作控制器");
    const textNode = ndoc.getElementById("para").firstChild;
    const selectText = () => {
      const range = ndoc.createRange();
      range.selectNodeContents(textNode);
      const selection = nview.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      ndoc.dispatchEvent(new nview.Event("selectionchange", { bubbles: true }));
    };
    const toolbar = () => ndoc.querySelector(".upra-niw-toolbar");
    const panel = () => ndoc.querySelector(".upra-niw-panel");
    assert.ok(toolbar() && panel());
    assert.strictEqual(toolbar().hidden, true);

    // 选中文字 → 出现工具栏
    selectText();
    await wait(70);
    assert.strictEqual(toolbar().hidden, false, "选中笔记文字后应出现行内写作工具栏");
    assert.deepStrictEqual([...toolbar().querySelectorAll("button")].map((b) => b.textContent), ["改写", "扩写", "校对", "提问"]);

    // 改写：流式 → 完成 → 替换选中
    toolbar().querySelector('[data-niw-action="rewrite"]').click();
    await wait(20);
    assert.strictEqual(panel().hidden, false);
    assert.match(panel().querySelector(".upra-niw-title").textContent, /改写/);
    assert.strictEqual(inlineCalls.length, 1);
    assert.match(inlineCalls[0].messages[1].content, /改写下面这段笔记文字/);
    assert.match(inlineCalls[0].messages[1].content, /这是原始选中文本内容/);
    assert.strictEqual(toolbar().hidden, true);
    assert.strictEqual(panel().querySelector('[data-niw-action="stop"]').hidden, false, "生成中应显示停止按钮");
    inlineCalls[0].options.onDelta("改写后");
    inlineCalls[0].options.onDelta("**重点**");
    await wait(70);
    assert.match(panel().querySelector(".upra-niw-answer").textContent, /改写后\*\*重点\*\*/);
    inlineCalls[0].resolve("改写后**重点**");
    await wait(20);
    assert.ok(panel().querySelector(".upra-niw-answer strong"), "完成后预览应按 Markdown 渲染");
    assert.strictEqual(panel().querySelector(".upra-niw-answer").textContent, "改写后重点");
    assert.strictEqual(panel().querySelector('[data-niw-action="replace"]').hidden, false);
    assert.strictEqual(panel().querySelector('[data-niw-action="replace"]').disabled, false);

    panel().querySelector('[data-niw-action="replace"]').click();
    await wait(70);
    assert.strictEqual(posted.length, 1, "点击“替换选中”应向笔记编辑器写入 HTML");
    assert.strictEqual(posted[0].action, "insertHTML");
    assert.strictEqual(posted[0].pos, "selection");
    assert.strictEqual(posted[0].html, "<p>改写后<strong>重点</strong></p>");
    assert.match(panel().querySelector('[data-role="status"]').textContent, /已替换选中文字/);
    assert.strictEqual(panel().querySelector('[data-niw-action="replace"]').hidden, true);

    // 再次生成并“插入到下方”：折叠选区到末尾，只插入新内容，不破坏原选区富文本
    controller.closePanel();
    await wait(20);
    selectText();
    await wait(70);
    toolbar().querySelector('[data-niw-action="proofread"]').click();
    await wait(20);
    assert.strictEqual(inlineCalls.length, 2);
    assert.match(inlineCalls[1].messages[1].content, /校对下面这段笔记文字/);
    inlineCalls[1].resolve("这是原始选中文本内容（已校对）");
    await wait(20);
    panel().querySelector('[data-niw-action="insert"]').click();
    await wait(70);
    assert.strictEqual(posted.length, 2);
    assert.strictEqual(nview.getSelection().isCollapsed, true, "插入到下方前应把选区折叠到末尾");
    assert.strictEqual(posted[1].html, "<p>这是原始选中文本内容（已校对）</p>");
    assert.match(panel().querySelector('[data-role="status"]').textContent, /已插入到选中文字下方/);

    // 复制
    panel().querySelector('[data-niw-action="copy"]').click();
    assert.deepStrictEqual(copied, ["这是原始选中文本内容（已校对）"]);

    // 提问模式：输入问题后发送并可替换
    controller.closePanel();
    await wait(20);
    selectText();
    await wait(70);
    toolbar().querySelector('[data-niw-action="ask"]').click();
    await wait(20);
    assert.strictEqual(panel().querySelector(".upra-niw-ask").hidden, false);
    assert.match(panel().querySelector(".upra-niw-title").textContent, /提问/);
    assert.strictEqual(inlineCalls.length, 2, "提问模式在输入问题前不应请求");
    const askInput = panel().querySelector('[data-role="ask-input"]');
    askInput.value = "这句话的依据是什么？";
    askInput.dispatchEvent(new nview.Event("input", { bubbles: true }));
    panel().querySelector('[data-niw-action="send"]').click();
    await wait(20);
    assert.strictEqual(inlineCalls.length, 3);
    assert.match(inlineCalls[2].messages[1].content, /这句话的依据是什么？/);
    assert.match(inlineCalls[2].messages[1].content, /这是原始选中文本内容/);
    inlineCalls[2].resolve("依据见第二节。");
    await wait(20);
    panel().querySelector('[data-niw-action="replace"]').click();
    await wait(70);
    assert.strictEqual(posted.length, 3);
    assert.strictEqual(posted[2].html, "<p>依据见第二节。</p>");

    // 停止生成
    controller.closePanel();
    await wait(20);
    selectText();
    await wait(70);
    toolbar().querySelector('[data-niw-action="expand"]').click();
    await wait(20);
    assert.strictEqual(inlineCalls.length, 4);
    let aborted = 0;
    inlineCalls[3].options.onController(() => {
      aborted++;
      const error = new Error("已停止生成");
      error.code = "ABORTED";
      error.aborted = true;
      inlineCalls[3].reject(error);
    });
    panel().querySelector('[data-niw-action="stop"]').click();
    await wait(30);
    assert.strictEqual(aborted, 1);
    assert.match(panel().querySelector('[data-role="status"]').textContent, /已停止生成/);

    // 未配置接口：提示并可打开设置
    controller.closePanel();
    await wait(20);
    const originalConfigured = api.configured;
    api.configured = () => false;
    selectText();
    await wait(70);
    toolbar().querySelector('[data-niw-action="rewrite"]').click();
    await wait(20);
    assert.match(panel().querySelector('[data-role="status"]').textContent, /尚未配置 AI 接口/);
    assert.strictEqual(panel().querySelector('[data-niw-action="settings"]').hidden, false);
    panel().querySelector('[data-niw-action="settings"]').click();
    assert.strictEqual(settingsOpened, 1);
    api.configured = originalConfigured;

    // 关闭偏好开关后不再显示工具栏
    controller.closePanel();
    enabled = false;
    selectText();
    await wait(70);
    assert.strictEqual(toolbar().hidden, true, "停用行内写作后选中文字不应出现工具栏");

    // 文本转笔记 HTML 的边界
    assert.strictEqual(NoteInlineWrite.textToNoteHTML(""), "");
    assert.strictEqual(NoteInlineWrite.textToNoteHTML("- 第一项\n- 第二项"), "<ul><li>第一项</li><li>第二项</li></ul>");
    assert.strictEqual(NoteInlineWrite.textToNoteHTML("1. 甲\n2. 乙"), "<ol><li>甲</li><li>乙</li></ol>");
    assert.strictEqual(NoteInlineWrite.textToNoteHTML("第一行\n第二行"), "<p>第一行<br>第二行</p>");
    assert.strictEqual(NoteInlineWrite.textToNoteHTML("<script>alert(1)</script> & `code`"), "<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; <code>code</code></p>");
    assert.strictEqual(NoteInlineWrite.textToNoteHTML("`foo__bar__baz`"), "<p><code>foo__bar__baz</code></p>", "行内代码内下划线不应被粗体正则破坏");

    const destroy = () => NoteInlineWrite.detach(iframe);
    destroy();
    assert.strictEqual(ndoc.querySelector(".upra-niw-root"), null, "销毁后应移除行内写作 UI");
    ndom.window.close();
  }

  // ===================== bootstrap 集成：选区弹窗追加按钮 → 打开内联提问面板 =====================
  {
    const prefs = new Map([
      ["remarks-column.translate.apiUrl", "https://api.example.com/v1"],
      ["remarks-column.translate.apiKey", "k"],
      ["remarks-column.translate.model", "m"],
      ["remarks-column.translate.target", "简体中文"]
    ]);
    const Zotero = {
      Prefs: { get: (key) => prefs.get(key), set: (key, value) => prefs.set(key, value) },
      File: { getContentsFromURL: () => "" },
      Reader: { registerEventListener: () => {}, unregisterEventListener: () => {} },
      Utilities: { Internal: { openPreferences: () => {} } },
      logError: () => {}
    };
    const scripts = { "reader-inline-ask.js": readerInlineAskSource, "note-inline-write.js": noteInlineWriteSource, "reader-assistant.js": readerAssistantSource };
    const context = {
      module: { exports: {} }, Zotero,
      Services: { scriptloader: { loadSubScript: (path, scope) => {
        const name = String(path).split("/").pop();
        if (!scripts[name]) throw new Error("unexpected subscript: " + path);
        vm.runInNewContext(scripts[name], scope);
      } } },
      URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math
    };
    vm.runInNewContext(bootstrapSource, context);
    const runtime = context.module.exports;
    const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { pretendToBeVisual: true });
    const doc = dom.window.document;
    const appended = [];
    const reader = { itemID: 11 };
    runtime.appendReaderSelectionAskButtons(reader, doc, { annotation: { text: "选区内容XYZ", pageLabel: "2" }, rect: [10, 20, 30, 40] }, (node) => appended.push(node));
    assert.strictEqual(appended.length, 1, "选区弹窗应追加一个按钮容器");
    const container = appended[0];
    assert.ok(container.classList.contains("upra-select-actions"));
    const askBtn = container.querySelector('[data-ai-select="ask"]');
    const sideBtn = container.querySelector('[data-ai-select="sidebar"]');
    assert.ok(askBtn && /AI 提问/.test(askBtn.textContent));
    assert.ok(sideBtn && /引用到侧栏/.test(sideBtn.textContent));
    askBtn.click();
    await wait(20);
    const panel = doc.querySelector(".upra-ia-panel");
    assert.ok(panel, "点击“AI 提问”应打开内联提问面板");
    assert.match(panel.textContent, /选区内容XYZ/);
    assert.match(panel.textContent, /第 2 页/);
    panel.querySelector('button[aria-label="关闭 AI 选区提问"]').click();
    assert.strictEqual(doc.querySelector(".upra-ia-panel"), null);
    // 无选区文字时不追加按钮
    const appendedEmpty = [];
    runtime.appendReaderSelectionAskButtons(reader, doc, { annotation: { text: "" } }, (node) => appendedEmpty.push(node));
    assert.strictEqual(appendedEmpty.length, 0);
    dom.window.close();
  }

  console.log("inline-assist: PDF selection quick ask/custom ask/streaming/stop/copy/save-note/unconfigured and note inline rewrite/proofread/ask/replace/insert/copy/stop/conversion passed");
})().catch((error) => { console.error(error); process.exit(1); });
