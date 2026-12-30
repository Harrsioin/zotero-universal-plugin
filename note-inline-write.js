/* 笔记编辑器行内写作：在 Zotero 笔记 iframe 内监听选区，提供改写/扩写/校对/提问并可替换或插入到下方。 */
var NoteInlineWrite = (() => {
  "use strict";

  const ATTACHED = new WeakMap();
  const STYLE_ID = "universal-plugin-inline-assist-style";
  const MODE_LABELS = Object.freeze({ rewrite: "改写", expand: "扩写", proofread: "校对", ask: "提问" });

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

  function escapeHTMLText(value) {
    return String(value ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  }
  function inlineTextToHTML(text) {
    const codeSpans = [];
    let html = escapeHTMLText(text).replace(/`([^`\n]+)`/g, (_, code) => {
      const token = `\u0000CODE${codeSpans.length}\u0000`;
      codeSpans.push(`<code>${code}</code>`);
      return token;
    });
    html = html.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/__([^_\n]+)__/g, "<strong>$1</strong>");
    html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    return html.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)] || "");
  }
  /** 把 AI 返回的 Markdown/纯文本转成笔记编辑器可接受的简洁 HTML（段落、换行、列表、粗体/斜体/代码）。 */
  function textToNoteHTML(text) {
    const value = String(text ?? "").replace(/\r\n?/g, "\n").trim();
    if (!value) return "";
    const lines = value.split("\n");
    const blocks = [];
    let paragraph = [];
    let list = null;
    const flushParagraph = () => {
      if (!paragraph.length) return;
      blocks.push(`<p>${paragraph.map((line) => inlineTextToHTML(line)).join("<br>")}</p>`);
      paragraph = [];
    };
    const flushList = () => {
      if (!list) return;
      blocks.push(`<${list.tag}>${list.items.map((item) => `<li>${inlineTextToHTML(item)}</li>`).join("")}</${list.tag}>`);
      list = null;
    };
    for (const line of lines) {
      if (!line.trim()) { flushParagraph(); flushList(); continue; }
      const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
      const ordered = line.match(/^\s*\d+[.)、]\s+(.+)$/);
      if (bullet || ordered) {
        flushParagraph();
        const tag = bullet ? "ul" : "ol";
        if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
        list.items.push(bullet ? bullet[1] : ordered[1]);
        continue;
      }
      flushList();
      paragraph.push(line);
    }
    flushParagraph();
    flushList();
    return blocks.join("");
  }

  function buildMessages(mode, text, question, target, memory = "") {
    const selected = String(text ?? "").trim();
    let system = `你是一位严谨的学术写作助手，正在直接修改用户的 Zotero 笔记。请使用${target || "简体中文"}输出可直接放入笔记的正文；只输出正文内容，不要解释、不要加引号、标题、代码块或前后缀。回答用户提问时请简洁回答，便于直接插入笔记。`;
    const cleanMemory = String(memory || "").trim();
    if (cleanMemory) system += `\n\n${cleanMemory}`;
    let user;
    if (mode === "rewrite") {
      user = `请改写下面这段笔记文字，使表达更清晰、准确、学术化且简洁，保持原意与事实不变；只输出改写后的正文。\n\n${selected}`;
    } else if (mode === "expand") {
      user = `请扩写下面这段笔记文字，补充必要的解释、过渡或论证，使内容更完整；不要编造没有依据的事实；只输出扩写后的正文。\n\n${selected}`;
    } else if (mode === "proofread") {
      user = `请校对下面这段笔记文字，修正错别字、语法、标点和不顺畅的表达，保持原意与原有信息；只输出校对后的正文。\n\n${selected}`;
    } else {
      user = `下面是笔记中选中的文字：\n"""\n${selected}\n"""\n\n用户的问题：${String(question ?? "").trim()}\n请直接给出简洁、可插入笔记的答案。`;
    }
    return [{ role: "system", content: system }, { role: "user", content: user }];
  }

  function truncate(text, max) {
    const value = String(text ?? "");
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
  }
  function clamp(value, min, max) {
    if (max < min) return min;
    return Math.max(min, Math.min(max, value));
  }

  function create({ iframe, editorElement, api } = {}) {
    const doc = iframe?.contentDocument;
    const view = iframe?.contentWindow;
    if (!doc?.body || !view) return null;
    ensureStyle(doc, api?.css || "");

    const uiRoot = doc.createElement("div");
    uiRoot.className = "upra-niw-root";

    const toolbar = doc.createElement("div");
    toolbar.className = "upra-niw-toolbar";
    toolbar.setAttribute("role", "toolbar");
    toolbar.setAttribute("aria-label", "AI 行内写作");
    toolbar.hidden = true;
    const toolbarDefs = [["rewrite", "改写"], ["expand", "扩写"], ["proofread", "校对"], ["ask", "提问"]];
    for (const [mode, label] of toolbarDefs) {
      const button = doc.createElement("button");
      button.type = "button";
      button.dataset.niwAction = mode;
      button.title = `${label}选中文字`;
      button.textContent = label;
      button.addEventListener("mousedown", (event) => { try { event.preventDefault(); event.stopPropagation(); } catch (_) {} });
      button.addEventListener("click", (event) => { try { event.preventDefault(); event.stopPropagation(); } catch (_) {} startAction(mode); });
      toolbar.append(button);
    }

    const panel = doc.createElement("div");
    panel.className = "upra-niw-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "AI 行内写作");
    panel.hidden = true;
    const head = doc.createElement("div");
    head.className = "upra-niw-head";
    const title = doc.createElement("span");
    title.className = "upra-niw-title";
    title.textContent = "✦ AI 行内写作";
    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.title = "关闭";
    closeBtn.setAttribute("aria-label", "关闭 AI 行内写作");
    closeBtn.textContent = "×";
    head.append(title, closeBtn);
    const quote = doc.createElement("div");
    quote.className = "upra-niw-quote";
    const askRow = doc.createElement("div");
    askRow.className = "upra-niw-ask";
    askRow.hidden = true;
    const askInput = doc.createElement("textarea");
    askInput.className = "upra-niw-input";
    askInput.setAttribute("data-role", "ask-input");
    askInput.placeholder = "对选中的文字提问…（Ctrl+Enter 发送）";
    askInput.setAttribute("aria-label", "对选中的文字提问");
    const askSend = doc.createElement("button");
    askSend.type = "button";
    askSend.className = "upra-ia-send";
    askSend.dataset.niwAction = "send";
    askSend.title = "发送";
    askSend.setAttribute("aria-label", "发送问题");
    askSend.textContent = "➤";
    askRow.append(askInput, askSend);
    const status = doc.createElement("div");
    status.className = "upra-ia-status";
    status.setAttribute("data-role", "status");
    status.setAttribute("role", "status");
    const answer = doc.createElement("div");
    answer.className = "upra-niw-answer";
    answer.setAttribute("data-role", "answer");
    answer.hidden = true;
    const actions = doc.createElement("div");
    actions.className = "upra-niw-actions";
    actions.hidden = true;
    const makeAction = (action, label, extraClass = "") => {
      const button = doc.createElement("button");
      button.type = "button";
      button.dataset.niwAction = action;
      button.className = `upra-niw-btn${extraClass ? ` ${extraClass}` : ""}`;
      button.textContent = label;
      actions.append(button);
      return button;
    };
    const stopBtn = makeAction("stop", "停止生成");
    const replaceBtn = makeAction("replace", "替换选中", "upra-primary");
    const insertBtn = makeAction("insert", "插入到下方");
    const retryBtn = makeAction("retry", "重试");
    const copyBtn = makeAction("copy", "复制");
    const settingsBtn = makeAction("settings", "打开设置");
    stopBtn.hidden = true;
    replaceBtn.hidden = true;
    insertBtn.hidden = true;
    retryBtn.hidden = true;
    copyBtn.hidden = true;
    settingsBtn.hidden = true;
    panel.append(head, quote, askRow, status, answer, actions);
    uiRoot.append(toolbar, panel);
    doc.body.append(uiRoot);

    let closed = false;
    let panelOpen = false;
    let busy = false;
    let abortFn = null;
    let cancelled = false;
    let sequence = 0;
    let mode = "rewrite";
    let lastQuestion = "";
    let lastReasoningChars = 0;
    let current = null;        // { text, range, rect }
    let saved = null;          // { text, range, rect } 本次面板对应的选区
    let lastResult = "";
    let flushTimer = null;
    let updateTimer = null;
    let applyTimer = null;

    const setStatus = (message, kind = "") => {
      status.textContent = message || "";
      if (kind) status.dataset.kind = kind; else delete status.dataset.kind;
    };
    const clearTimer = (key) => {
      if (key === "flush" && flushTimer !== null) { try { (view.clearTimeout || clearTimeout)(flushTimer); } catch (_) {} flushTimer = null; }
      if (key === "update" && updateTimer !== null) { try { (view.clearTimeout || clearTimeout)(updateTimer); } catch (_) {} updateTimer = null; }
      if (key === "apply" && applyTimer !== null) { try { (view.clearTimeout || clearTimeout)(applyTimer); } catch (_) {} applyTimer = null; }
    };
    const hideToolbar = () => { toolbar.hidden = true; };
    const positionPanel = (rect) => {
      try {
        const box = panel.getBoundingClientRect?.() || { width: 340, height: 220 };
        const width = box.width || 340;
        const height = box.height || 220;
        const iw = Number(view.innerWidth) || 1024;
        const ih = Number(view.innerHeight) || 768;
        const r = rect || { left: 24, top: 24, bottom: 24 };
        const left = clamp(Number(r.left) || 8, 8, iw - width - 8);
        let top = (Number(r.bottom) || 24) + 8;
        if (top + height > ih - 8) top = Math.max(8, (Number(r.top) || 24) - height - 8);
        panel.style.left = `${Math.round(left)}px`;
        panel.style.top = `${Math.round(top)}px`;
      } catch (_) {}
    };
    const positionToolbar = (rect) => {
      try {
        const box = toolbar.getBoundingClientRect?.() || { width: 190, height: 30 };
        const width = box.width || 190;
        const height = box.height || 30;
        const iw = Number(view.innerWidth) || 1024;
        const ih = Number(view.innerHeight) || 768;
        const r = rect || { left: 8, top: 8, bottom: 20 };
        const left = clamp(Number(r.left) || 8, 4, iw - width - 4);
        let top = (Number(r.bottom) || 20) + 6;
        if (top + height > ih - 4) top = Math.max(4, (Number(r.top) || 20) - height - 6);
        toolbar.style.left = `${Math.round(left)}px`;
        toolbar.style.top = `${Math.round(top)}px`;
      } catch (_) {}
    };

    const getSelectionSafe = () => {
      try { return view.getSelection?.() || null; } catch (_) { return null; }
    };
    const clearFlush = () => clearTimer("flush");
    const flushAnswer = (streaming = true) => {
      flushTimer = null;
      if (closed) return;
      answer.textContent = lastResult || "正在思考…";
      answer.classList.toggle("upra-live-caret", streaming);
      try { answer.scrollTop = answer.scrollHeight; } catch (_) {}
    };
    const scheduleFlush = () => {
      if (flushTimer !== null) return;
      try { flushTimer = (view.setTimeout || setTimeout)(() => flushAnswer(true), 40); } catch (_) { flushAnswer(true); }
    };
    const buttonsFor = (state) => {
      // state: "idle" | "busy" | "done" | "partial" | "unconfigured"
      actions.hidden = state === "idle";
      stopBtn.hidden = state !== "busy";
      const showResult = state === "done" || state === "partial";
      replaceBtn.hidden = !showResult;
      insertBtn.hidden = !showResult;
      retryBtn.hidden = !showResult;
      copyBtn.hidden = !showResult;
      settingsBtn.hidden = state !== "unconfigured";
      if (state === "unconfigured") actions.hidden = false;
    };
    const updateAskSend = () => {
      const label = busy ? "■" : "➤";
      askSend.textContent = label;
      askSend.classList.toggle("upra-stop", busy);
      askSend.title = busy ? "停止生成" : "发送";
      askSend.disabled = !busy && !String(askInput.value || "").trim();
    };

    function hideAll() {
      hideToolbar();
      if (panelOpen) {
        // 保留面板；仅清理选区状态。
        return;
      }
      current = null;
    }

    function handleSelectionChange() {
      if (closed) return;
      if (!api?.enabled?.()) { hideToolbar(); return; }
      if (panelOpen || busy) { hideToolbar(); return; }
      const selection = getSelectionSafe();
      if (!selection || selection.isCollapsed || !selection.rangeCount) { hideToolbar(); current = null; return; }
      const text = String(selection.toString?.() || "").trim();
      if (!text) { hideToolbar(); current = null; return; }
      let range = null;
      try { range = selection.getRangeAt(0); } catch (_) { range = null; }
      if (!range) { hideToolbar(); current = null; return; }
      try {
        const anchor = range.startContainer?.parentElement || range.startContainer;
        if (anchor && uiRoot.contains(anchor)) { hideToolbar(); return; }
      } catch (_) {}
      const rect = (() => { try { return range.getBoundingClientRect(); } catch (_) { return null; } })();
      current = { text, range: range.cloneRange(), rect };
      toolbar.hidden = false;
      positionToolbar(rect);
    }

    function scheduleSelectionUpdate() {
      if (closed) return;
      if (updateTimer !== null) return;
      try { updateTimer = (view.setTimeout || setTimeout)(() => { updateTimer = null; handleSelectionChange(); }, 30); } catch (_) { handleSelectionChange(); }
    }

    function startAction(nextMode) {
      if (closed) return;
      if (!current?.text) return;
      saved = { text: current.text, range: current.range?.cloneRange?.() || null, rect: current.rect };
      hideToolbar();
      panelOpen = true;
      panel.hidden = false;
      mode = MODE_LABELS[nextMode] ? nextMode : "rewrite";
      cancelled = false;
      busy = false;
      lastResult = "";
      sequence++;
      clearTimer("flush");
      clearTimer("apply");
      title.textContent = `✦ AI 行内写作 · ${MODE_LABELS[mode]}`;
      quote.textContent = truncate(saved.text, 200);
      askRow.hidden = mode !== "ask";
      answer.hidden = true;
      answer.classList.remove("upra-live-caret");
      answer.textContent = "";
      setStatus("");
      buttonsFor("idle");
      updateAskSend();
      positionPanel(saved.rect);
      if (mode === "ask") {
        askInput.value = "";
        updateAskSend();
        try { askInput.focus?.(); } catch (_) {}
      } else {
        run(mode, "");
      }
    }

    async function run(actionMode, question) {
      if (closed || busy) return;
      if (!saved?.text) return;
      const cleanQuestion = String(question ?? "").trim();
      if (actionMode === "ask" && !cleanQuestion) { try { askInput.focus?.(); } catch (_) {} return; }
      const config = (() => { try { return api.config?.() || {}; } catch (_) { return {}; } })();
      const target = config.target || api.target?.() || "简体中文";
      if (!api.configured?.()) {
        setStatus("尚未配置 AI 接口：请先在“设置 → 万能插件 → AI 接口与翻译”填写 API 地址、密钥和模型。", "error");
        busy = false;
        buttonsFor("unconfigured");
        updateAskSend();
        return;
      }
      busy = true;
      cancelled = false;
      lastQuestion = cleanQuestion;
      lastReasoningChars = 0;
      lastResult = "";
      const seq = ++sequence;
      answer.hidden = false;
      answer.textContent = "正在思考…";
      answer.classList.add("upra-live-caret");
      setStatus("正在生成…");
      buttonsFor("busy");
      updateAskSend();
      const memory = (() => { try { return String(api.memory?.() || ""); } catch (_) { return ""; } })();
      const messages = buildMessages(actionMode, saved.text, cleanQuestion, target, memory);
      try {
        const result = await api.chat(messages, {
          stream: true,
          onDelta: (piece) => {
            if (closed || seq !== sequence) return;
            const text = String(piece ?? "");
            if (!text) return;
            if (!lastResult) setStatus("正在输出…");
            lastResult += text;
            scheduleFlush();
          },
          onReasoning: (piece) => {
            if (closed || seq !== sequence) return;
            const len = String(piece ?? "").length;
            if (!len) return;
            lastReasoningChars += len;
            if (!lastResult) setStatus(`模型思考中（${lastReasoningChars} 字）…`);
          },
          onController: (fn) => {
            abortFn = fn;
            if (cancelled || closed || seq !== sequence) { try { fn(); } catch (_) {} }
          }
        });
        if (closed || seq !== sequence) return;
        clearFlush();
        lastResult = String(result ?? lastResult).trim() || lastResult.trim();
        answer.classList.remove("upra-live-caret");
        const renderedHTML = textToNoteHTML(lastResult);
        if (renderedHTML) {
          try { answer.innerHTML = renderedHTML; } catch (_) { answer.textContent = lastResult; }
        } else {
          answer.textContent = lastResult;
        }
        setStatus(lastResult ? "生成完成：可替换选中文字或插入到下方" : "AI 未返回内容", lastResult ? "" : "error");
        buttonsFor(lastResult ? "done" : "idle");
        positionPanel(saved?.rect);
      } catch (error) {
        if (closed || seq !== sequence) return;
        clearFlush();
        answer.classList.remove("upra-live-caret");
        if (cancelled || error?.aborted || error?.code === "ABORTED") {
          setStatus("已停止生成");
          if (lastResult) { answer.textContent = lastResult; buttonsFor("partial"); } else { answer.hidden = true; buttonsFor("idle"); }
        } else {
          setStatus(`请求失败：${error?.message || String(error)}`, "error");
          if (lastResult) { answer.textContent = lastResult; buttonsFor("partial"); } else { answer.hidden = true; buttonsFor("idle"); }
        }
      } finally {
        if (!closed && seq === sequence) {
          busy = false;
          abortFn = null;
          updateAskSend();
        }
      }
    }

    function stopGeneration() {
      if (!busy) return;
      cancelled = true;
      try { abortFn?.(); } catch (_) {}
    }

    function restoreSelection(range) {
      try {
        view.focus?.();
        const selection = getSelectionSafe();
        if (!selection || !range) return false;
        selection.removeAllRanges();
        selection.addRange(range);
        return true;
      } catch (_) { return false; }
    }

    function postEditorHTML(html) {
      const instance = editorElement?._editorInstance || editorElement?.getCurrentInstance?.() || null;
      if (instance && typeof instance._postMessage === "function") {
        try { instance._postMessage({ action: "insertHTML", pos: "selection", html }); return true; } catch (_) {}
      }
      try {
        view.focus?.();
        return Boolean(view.document?.execCommand?.("insertHTML", false, html));
      } catch (_) { return false; }
    }

    function applyResult(kind) {
      if (closed || !lastResult || !saved?.text) return;
      const range = saved.range;
      if (!range || !range.startContainer?.isConnected) {
        setStatus("原选区已失效，请重新选中文字后再试。", "error");
        return;
      }
      const html = textToNoteHTML(lastResult);
      if (!html) { setStatus("生成内容为空，无法写入。", "error"); return; }
      const targetRange = kind === "insert" && typeof range.cloneRange === "function"
        ? (() => { const collapsed = range.cloneRange(); collapsed.collapse(false); return collapsed; })()
        : range;
      restoreSelection(targetRange);
      clearTimer("apply");
      const seq = sequence;
      try {
        applyTimer = (view.setTimeout || setTimeout)(() => {
          applyTimer = null;
          if (closed || seq !== sequence) return;
          const ok = postEditorHTML(html);
          if (ok) {
            setStatus(kind === "insert" ? "已插入到选中文字下方（保留原格式，可按 Ctrl+Z 撤销）" : "已替换选中文字（可在笔记中按 Ctrl+Z 撤销）");
            replaceBtn.hidden = true;
            insertBtn.hidden = true;
          } else {
            setStatus("无法写入笔记编辑器：请确认笔记处于编辑状态，或点击“复制”手动粘贴。", "error");
            buttonsFor("partial");
          }
        }, 30);
      } catch (_) {
        const ok = postEditorHTML(html);
        setStatus(ok ? "已写入笔记" : "无法写入笔记编辑器", ok ? "" : "error");
      }
    }

    function closePanel() {
      if (!panelOpen && panel.hidden) return;
      panelOpen = false;
      panel.hidden = true;
      sequence++;
      clearTimer("flush");
      clearTimer("apply");
      try { abortFn?.(); } catch (_) {}
      abortFn = null;
      busy = false;
      cancelled = true;
      current = null;
      saved = null;
      lastResult = "";
      hideToolbar();
      buttonsFor("idle");
    }

    closeBtn.addEventListener("click", closePanel);
    askInput.addEventListener("input", updateAskSend);
    askInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        run("ask", askInput.value).catch(() => {});
      }
    });
    askSend.addEventListener("click", () => {
      if (busy) { stopGeneration(); return; }
      run("ask", askInput.value).catch(() => {});
    });
    stopBtn.addEventListener("click", stopGeneration);
    replaceBtn.addEventListener("click", () => applyResult("replace"));
    insertBtn.addEventListener("click", () => applyResult("insert"));
    retryBtn.addEventListener("click", () => { if (!busy) run(mode, lastQuestion).catch(() => {}); });
    copyBtn.addEventListener("click", () => {
      if (!lastResult) return;
      try { api.copy?.(lastResult); setStatus("已复制到剪贴板"); } catch (_) { setStatus("复制失败", "error"); }
    });
    settingsBtn.addEventListener("click", () => { try { api.openSettings?.(); } catch (_) {} });
    panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { try { event.preventDefault?.(); event.stopPropagation?.(); } catch (_) {} closePanel(); }
    });

    doc.addEventListener("selectionchange", scheduleSelectionUpdate);
    doc.addEventListener("mouseup", scheduleSelectionUpdate, true);
    doc.addEventListener("keyup", scheduleSelectionUpdate, true);
    const onScroll = () => { if (!panelOpen) hideToolbar(); };
    doc.addEventListener("scroll", onScroll, true);
    const onKeyDown = (event) => {
      if (event.key === "Escape" && panelOpen) { try { event.preventDefault?.(); event.stopPropagation?.(); } catch (_) {} closePanel(); }
    };
    doc.addEventListener("keydown", onKeyDown, true);

    function destroy() {
      if (closed) return;
      closed = true;
      sequence++;
      clearTimer("flush");
      clearTimer("update");
      clearTimer("apply");
      try { abortFn?.(); } catch (_) {}
      abortFn = null;
      try { doc.removeEventListener("selectionchange", scheduleSelectionUpdate); } catch (_) {}
      try { doc.removeEventListener("mouseup", scheduleSelectionUpdate, true); } catch (_) {}
      try { doc.removeEventListener("keyup", scheduleSelectionUpdate, true); } catch (_) {}
      try { doc.removeEventListener("scroll", onScroll, true); } catch (_) {}
      try { doc.removeEventListener("keydown", onKeyDown, true); } catch (_) {}
      try { uiRoot.remove(); } catch (_) {}
    }

    return { destroy, hideToolbar, closePanel, doc, view, uiRoot };
  }

  /** 每个编辑器 iframe 只附加一次；重复调用返回已有控制器。 */
  function attach(options = {}) {
    const iframe = options.iframe;
    if (!iframe) return null;
    const existing = ATTACHED.get(iframe);
    if (existing) return existing;
    const controller = create(options);
    if (controller) ATTACHED.set(iframe, controller);
    return controller;
  }
  function detach(iframe) {
    const existing = iframe ? ATTACHED.get(iframe) : null;
    if (!existing) return;
    try { existing.destroy(); } catch (_) {}
    ATTACHED.delete(iframe);
  }

  return { attach, detach, create, textToNoteHTML, buildMessages, ensureStyle, ATTACHED, MODE_LABELS };
})();
if (typeof module !== "undefined" && module.exports) module.exports = NoteInlineWrite;
