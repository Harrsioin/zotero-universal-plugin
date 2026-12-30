/* PDF 选区提问面板：由 Zotero.Reader 的 renderTextSelectionPopup 按钮打开，在阅读器 iframe 内显示流式回答。 */
var ReaderInlineAsk = (() => {
  "use strict";

  const PANELS = new WeakMap();
  const STYLE_ID = "universal-plugin-inline-assist-style";

  function ensureStyle(doc, css) {
    if (!doc?.head || !css) return;
    let style = doc.getElementById(STYLE_ID);
    if (!style) {
      style = doc.createElement("style");
      style.id = STYLE_ID;
      doc.head.append(style);
    }
    if (!style.dataset.universalInlineAssist) {
      style.dataset.universalInlineAssist = "1";
      style.textContent = css;
    }
  }

  function truncate(text, max) {
    const value = String(text ?? "");
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
  }

  function buildQuickPrompt(action, text, target) {
    const value = String(text ?? "").trim();
    if (action === "explain") {
      return `请解释下面这段从 PDF 中选中的文字的含义、关键概念与它在原文中的作用；只依据文字本身，信息不足时明确说明。\n\n【选中文字】\n${value}`;
    }
    if (action === "translate") {
      return `请把下面这段文字准确翻译成${target || "简体中文"}，保留术语、数字与引用标记；只输出译文。\n\n【选中文字】\n${value}`;
    }
    if (action === "summarize") {
      return `请用 2-3 条要点总结下面这段文字的核心内容；只输出要点。\n\n【选中文字】\n${value}`;
    }
    return value;
  }

  function buildMessages(action, text, question, target, extra = {}) {
    let system = `你是一位严谨、清晰的学术阅读助手，正在帮助用户阅读 PDF。请使用${target || "简体中文"}回答（除非用户明确要求其他语言）；可以使用 Markdown 小标题、列表与公式；引用时明确来自选中文字还是补充解释，不要编造未出现的内容。`;
    const paperTitle = String(extra?.paperContext?.title || "").trim();
    const paperAbstract = truncate(String(extra?.paperContext?.abstract || "").trim(), 600);
    if (paperTitle || paperAbstract) {
      system += `\n\n【当前文献背景】${paperTitle ? `\n标题：${paperTitle}` : ""}${paperAbstract ? `\n摘要：${paperAbstract}` : ""}`;
    }
    const memory = String(extra?.memory || "").trim();
    if (memory) system += `\n\n${memory}`;
    let user;
    if (action === "ask") {
      user = `关于下面这段从 PDF 中选中的文字，请回答用户的问题。\n\n【选中文字】\n${String(text ?? "").trim()}\n\n【问题】\n${String(question ?? "").trim()}`;
    } else {
      user = buildQuickPrompt(action, text, target);
    }
    return [{ role: "system", content: system }, { role: "user", content: user }];
  }

  /**
   * 打开（或替换）某阅读器文档的选区提问面板。
   * options: { doc, text, pageLabel, rect, api }
   * api: { css, configured(), config(), target(), chat(messages, options)->Promise<string>,
   *        renderMarkdown(text), copy(text), saveNote(payload)->Promise<{summary}>, openSettings() }
   */
  function openSelectionAsk(options = {}) {
    const { doc, text, pageLabel, rect, api } = options;
    if (!doc?.body || typeof api?.chat !== "function") return null;
    const selectionText = String(text ?? "").trim();
    if (!selectionText) return null;
    const previous = PANELS.get(doc);
    if (previous) { try { previous.destroy(); } catch (_) {} }
    ensureStyle(doc, api.css || "");
    const view = doc.defaultView;

    const root = doc.createElement("div");
    root.className = "upra-ia-panel";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "AI 选区提问");

    const head = doc.createElement("div");
    head.className = "upra-ia-head";
    const title = doc.createElement("span");
    title.className = "upra-ia-title";
    title.textContent = `✦ AI 选区提问${pageLabel ? ` · 第 ${pageLabel} 页` : ""}`;
    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.title = "关闭";
    closeBtn.setAttribute("aria-label", "关闭 AI 选区提问");
    closeBtn.textContent = "×";
    head.append(title, closeBtn);

    const quote = doc.createElement("div");
    quote.className = "upra-ia-quote";
    quote.textContent = truncate(selectionText, 400);

    const quick = doc.createElement("div");
    quick.className = "upra-ia-quick";
    const quickDefs = [["explain", "解释"], ["translate", "翻译"], ["summarize", "总结"]];
    for (const [action, label] of quickDefs) {
      const button = doc.createElement("button");
      button.type = "button";
      button.dataset.iaQuick = action;
      button.textContent = label;
      button.title = action === "translate" ? `翻译成${api.target?.() || "简体中文"}` : `${label}选中文字`;
      quick.append(button);
    }

    const inputRow = doc.createElement("div");
    inputRow.className = "upra-ia-input-row";
    const input = doc.createElement("textarea");
    input.className = "upra-ia-input";
    input.setAttribute("data-role", "question");
    input.placeholder = "针对这段文字提问…（Ctrl+Enter 发送）";
    input.setAttribute("aria-label", "针对选中文字提问");
    const sendBtn = doc.createElement("button");
    sendBtn.type = "button";
    sendBtn.className = "upra-ia-send";
    sendBtn.setAttribute("data-ia-action", "send");
    sendBtn.textContent = "➤";
    sendBtn.title = "发送";
    sendBtn.setAttribute("aria-label", "发送问题");
    inputRow.append(input, sendBtn);

    const status = doc.createElement("div");
    status.className = "upra-ia-status";
    status.setAttribute("data-role", "status");
    status.setAttribute("role", "status");

    const answer = doc.createElement("div");
    answer.className = "upra-ia-answer";
    answer.setAttribute("data-role", "answer");
    answer.hidden = true;

    const actions = doc.createElement("div");
    actions.className = "upra-ia-actions";
    actions.hidden = true;
    const copyBtn = doc.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "upra-ia-btn";
    copyBtn.dataset.iaAction = "copy";
    copyBtn.textContent = "复制";
    const saveBtn = doc.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "upra-ia-btn upra-primary";
    saveBtn.dataset.iaAction = "save-note";
    saveBtn.textContent = "保存为条目笔记";
    const sidebarBtn = doc.createElement("button");
    sidebarBtn.type = "button";
    sidebarBtn.className = "upra-ia-btn";
    sidebarBtn.dataset.iaAction = "to-sidebar";
    sidebarBtn.textContent = "转入侧栏继续聊";
    sidebarBtn.hidden = typeof api.continueInSidebar !== "function";
    const settingsBtn = doc.createElement("button");
    settingsBtn.type = "button";
    settingsBtn.className = "upra-ia-btn";
    settingsBtn.dataset.iaAction = "settings";
    settingsBtn.textContent = "打开设置";
    settingsBtn.hidden = true;
    actions.append(copyBtn, saveBtn, sidebarBtn, settingsBtn);

    root.append(head, quote, quick, inputRow, status, answer, actions);
    doc.body.append(root);

    let closed = false;
    let busy = false;
    let abortFn = null;
    let cancelled = false;
    let sequence = 0;
    let lastAnswer = "";
    let lastReasoningChars = 0;
    let lastQuestion = "";
    let lastAction = "";
    let flushTimer = null;

    const clampIntoViewport = () => {
      try {
        const box = root.getBoundingClientRect?.();
        if (!box) return;
        const iw = Number(view?.innerWidth) || 1024;
        const ih = Number(view?.innerHeight) || 768;
        const curLeft = parseFloat(root.style.left) || box.left || 8;
        const curTop = parseFloat(root.style.top) || box.top || 8;
        const width = box.width || 380;
        const height = box.height || 260;
        const left = Math.max(8, Math.min(curLeft, Math.max(8, iw - width - 8)));
        const top = Math.max(8, Math.min(curTop, Math.max(8, ih - height - 8)));
        root.style.left = `${Math.round(left)}px`;
        root.style.top = `${Math.round(top)}px`;
      } catch (_) {}
    };
    const setStatus = (message, kind = "") => {
      status.textContent = message || "";
      if (kind) status.dataset.kind = kind; else delete status.dataset.kind;
    };
    const clearFlush = () => {
      if (flushTimer !== null) { try { (view?.clearTimeout || clearTimeout)(flushTimer); } catch (_) {} flushTimer = null; }
    };
    const flushAnswer = (streaming = false) => {
      flushTimer = null;
      if (closed) return;
      answer.textContent = lastAnswer || "正在思考…";
      answer.classList.toggle("upra-live-caret", streaming);
      try { answer.scrollTop = answer.scrollHeight; } catch (_) {}
      clampIntoViewport();
    };
    const scheduleFlush = () => {
      if (flushTimer !== null) return;
      try { flushTimer = (view?.setTimeout || setTimeout)(() => flushAnswer(true), 40); } catch (_) { flushAnswer(true); }
    };
    const renderFinalAnswer = () => {
      clearFlush();
      answer.classList.remove("upra-live-caret");
      let rendered = false;
      if (typeof api.renderMarkdown === "function") {
        try { answer.innerHTML = api.renderMarkdown(lastAnswer); rendered = true; } catch (_) { rendered = false; }
      }
      if (!rendered) answer.textContent = lastAnswer;
      answer.hidden = false;
      clampIntoViewport();
    };
    const updateButtons = () => {
      sendBtn.textContent = busy ? "■" : "➤";
      sendBtn.classList.toggle("upra-stop", busy);
      sendBtn.title = busy ? "停止生成" : "发送";
      sendBtn.setAttribute("aria-label", busy ? "停止生成" : "发送问题");
      sendBtn.disabled = !busy && !String(input.value || "").trim();
    };

    async function run(question, action) {
      if (closed || busy) return;
      const config = (() => { try { return api.config?.() || {}; } catch (_) { return {}; } })();
      const target = config.target || api.target?.() || "简体中文";
      const cleanQuestion = String(question ?? "").trim();
      if (action === "ask" && !cleanQuestion) { input.focus?.(); return; }
      if (!api.configured?.()) {
        setStatus("尚未配置 AI 接口：请先在“设置 → 万能插件 → AI 接口与翻译”填写 API 地址、密钥和模型。", "error");
        settingsBtn.hidden = false;
        actions.hidden = false;
        return;
      }
      busy = true;
      cancelled = false;
      lastQuestion = cleanQuestion;
      lastAction = action;
      lastAnswer = "";
      lastReasoningChars = 0;
      const seq = ++sequence;
      settingsBtn.hidden = true;
      copyBtn.hidden = false;
      saveBtn.hidden = typeof api.saveNote !== "function";
      sidebarBtn.hidden = typeof api.continueInSidebar !== "function";
      actions.hidden = true;
      answer.hidden = false;
      answer.textContent = "正在思考…";
      answer.classList.add("upra-live-caret");
      setStatus("正在生成…");
      updateButtons();
      const paperContext = (() => { try { return api.paperContext?.() || null; } catch (_) { return null; } })();
      const memory = (() => { try { return String(api.memory?.() || ""); } catch (_) { return ""; } })();
      const messages = buildMessages(action, selectionText, cleanQuestion, target, { paperContext, memory });
      try {
        const result = await api.chat(messages, {
          stream: true,
          onDelta: (piece) => {
            if (closed || seq !== sequence) return;
            const text = String(piece ?? "");
            if (!text) return;
            if (!lastAnswer) setStatus("正在输出…");
            lastAnswer += text;
            scheduleFlush();
          },
          onReasoning: (piece) => {
            if (closed || seq !== sequence) return;
            const len = String(piece ?? "").length;
            if (!len) return;
            lastReasoningChars += len;
            if (!lastAnswer) setStatus(`模型思考中（${lastReasoningChars} 字）…`);
          },
          onController: (fn) => {
            abortFn = fn;
            if (cancelled || closed || seq !== sequence) { try { fn(); } catch (_) {} }
          }
        });
        if (closed || seq !== sequence) return;
        lastAnswer = String(result ?? lastAnswer).trim() || lastAnswer;
        renderFinalAnswer();
        setStatus("");
        actions.hidden = false;
        clampIntoViewport();
      } catch (error) {
        if (closed || seq !== sequence) return;
        clearFlush();
        answer.classList.remove("upra-live-caret");
        if (cancelled || error?.aborted || error?.code === "ABORTED") {
          setStatus("已停止生成");
          if (lastAnswer) { answer.textContent = lastAnswer; actions.hidden = false; copyBtn.hidden = false; saveBtn.hidden = true; }
          else answer.hidden = true;
        } else {
          setStatus(`请求失败：${error?.message || String(error)}`, "error");
          if (lastAnswer) { answer.textContent = lastAnswer; actions.hidden = false; copyBtn.hidden = false; saveBtn.hidden = true; }
          else answer.hidden = true;
        }
      } finally {
        if (!closed && seq === sequence) {
          busy = false;
          abortFn = null;
          updateButtons();
        }
      }
    }

    function stop() {
      if (!busy) return;
      cancelled = true;
      try { abortFn?.(); } catch (_) {}
    }

    const onDocKeyDown = (event) => {
      if (event.key === "Escape") { try { event.preventDefault?.(); event.stopPropagation?.(); } catch (_) {} close(); }
    };
    let dragState = null;
    const onPointerMove = (event) => {
      if (!dragState || closed) return;
      const dx = (event.clientX || 0) - dragState.startX;
      const dy = (event.clientY || 0) - dragState.startY;
      root.style.left = `${Math.round(dragState.left + dx)}px`;
      root.style.top = `${Math.round(dragState.top + dy)}px`;
      clampIntoViewport();
    };
    const onPointerUp = () => {
      if (!dragState) return;
      dragState = null;
      try { doc.removeEventListener("mousemove", onPointerMove, true); doc.removeEventListener("mouseup", onPointerUp, true); } catch (_) {}
    };
    head.style.cursor = "move";
    head.addEventListener("mousedown", (event) => {
      if (event.target === closeBtn) return;
      dragState = { startX: event.clientX || 0, startY: event.clientY || 0, left: parseFloat(root.style.left) || 8, top: parseFloat(root.style.top) || 8 };
      try { doc.addEventListener("mousemove", onPointerMove, true); doc.addEventListener("mouseup", onPointerUp, true); } catch (_) {}
    });

    function close() { destroy(); }
    function destroy() {
      if (closed) return;
      closed = true;
      sequence++;
      clearFlush();
      onPointerUp();
      try { doc.removeEventListener("keydown", onDocKeyDown, true); } catch (_) {}
      try { abortFn?.(); } catch (_) {}
      abortFn = null;
      try { root.remove(); } catch (_) {}
      if (PANELS.get(doc) === controller) PANELS.delete(doc);
    }

    const controller = { root, destroy, close, setStatus };
    PANELS.set(doc, controller);

    closeBtn.addEventListener("click", close);
    for (const button of quick.querySelectorAll("[data-ia-quick]")) {
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => { run("", button.dataset.iaQuick).catch(() => {}); });
    }
    input.addEventListener("input", updateButtons);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        run(input.value, "ask").catch(() => {});
      }
    });
    sendBtn.addEventListener("click", () => {
      if (busy) stop();
      else run(input.value, "ask").catch(() => {});
    });
    copyBtn.addEventListener("click", () => {
      if (!lastAnswer) return;
      try { api.copy?.(lastAnswer); setStatus("已复制到剪贴板"); } catch (_) { setStatus("复制失败", "error"); }
    });
    saveBtn.addEventListener("click", async () => {
      if (!lastAnswer || typeof api.saveNote !== "function") return;
      saveBtn.disabled = true;
      setStatus("正在保存为条目笔记…");
      try {
        const config = (() => { try { return api.config?.() || {}; } catch (_) { return {}; } })();
        const saved = await api.saveNote({
          question: lastAction === "ask" && lastQuestion ? lastQuestion : truncate(selectionText, 80),
          answer: lastAnswer, action: `selection-${lastAction || "ask"}`, contextMode: "selection",
          model: config.model || "", target: config.target || "简体中文", sources: []
        });
        setStatus(String(saved?.summary || "已保存为条目笔记"));
      } catch (error) {
        setStatus(`保存失败：${error?.message || String(error)}`, "error");
      } finally {
        saveBtn.disabled = false;
      }
    });
    sidebarBtn.addEventListener("click", () => {
      if (typeof api.continueInSidebar !== "function") return;
      try {
        api.continueInSidebar({
          text: selectionText,
          pageLabel,
          question: lastAction === "ask" ? lastQuestion : "",
          answer: lastAnswer
        });
        close();
      } catch (error) {
        setStatus(`转入侧栏失败：${error?.message || String(error)}`, "error");
      }
    });
    settingsBtn.addEventListener("click", () => { try { api.openSettings?.(); } catch (_) {} });
    doc.addEventListener("keydown", onDocKeyDown, true);

    // 定位到选区附近（视口内 fixed，兼容 Array[l,t,r,b] 与 DOMRect）。
    try {
      const box = root.getBoundingClientRect?.() || { width: 380, height: 260 };
      const width = box.width || 380;
      const height = box.height || 260;
      const iw = Number(view?.innerWidth) || 1024;
      const ih = Number(view?.innerHeight) || 768;
      const r = Array.isArray(rect)
        ? { left: Number(rect[0]) || 8, top: Number(rect[1]) || 0, bottom: Number(rect[3]) || 0 }
        : (rect && typeof rect === "object" ? { left: Number(rect.left) || 8, top: Number(rect.top) || 0, bottom: Number(rect.bottom) || 0 } : null);
      let left = r ? r.left : 24;
      let top = r ? r.bottom + 8 : 24;
      left = Math.max(8, Math.min(left, iw - width - 8));
      if (top + height > ih - 8) top = r ? Math.max(8, r.top - height - 8) : Math.max(8, ih - height - 8);
      root.style.left = `${Math.round(left)}px`;
      root.style.top = `${Math.round(Math.max(8, top))}px`;
    } catch (_) {}

    updateButtons();
    try { input.focus?.(); } catch (_) {}
    return controller;
  }

  return { openSelectionAsk, buildQuickPrompt, buildMessages, ensureStyle, PANELS };
})();
if (typeof module !== "undefined" && module.exports) module.exports = ReaderInlineAsk;
