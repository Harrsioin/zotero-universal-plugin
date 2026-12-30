/* 本地工具 Agent：多步对话循环、工具调用分发、权限确认与事件回调（不直接依赖 Zotero，便于测试）。 */
var AssistantAgent = (() => {
  "use strict";

  const PERMISSION_MODES = Object.freeze(["safe", "auto", "yolo"]);
  const DEFAULT_MAX_STEPS = 6;
  const MAX_STEPS_LIMIT = 12;

  function normalizePermission(value) {
    const mode = String(value || "").trim().toLowerCase();
    return PERMISSION_MODES.includes(mode) ? mode : "safe";
  }

  function normalizeArgs(value) {
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
    if (typeof value === "string" && value.trim()) {
      try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      } catch (_) { return {}; }
    }
    return {};
  }

  /** 决定某风险级别的工具在当前权限模式下是否需要用户确认。 */
  function needsConfirmation(risk, permission) {
    const mode = normalizePermission(permission);
    const level = risk === "destructive" || risk === "write" ? risk : "read";
    if (level === "read") return false;
    if (mode === "yolo") return false;
    if (mode === "auto") return level === "destructive";
    return true; // safe：所有写入/破坏性操作均需确认
  }

  function summarizeArgs(args) {
    const normalized = normalizeArgs(args);
    const keys = Object.keys(normalized);
    if (!keys.length) return "（无参数）";
    let text = "";
    try { text = JSON.stringify(normalized); } catch (_) { text = String(normalized); }
    return text.length > 140 ? `${text.slice(0, 137)}…` : text;
  }

  function previewText(value, max = 180) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function safeCall(fn, value) {
    if (typeof fn !== "function") return;
    try { fn(value); } catch (_) { /* 回调异常不影响 Agent 主流程。 */ }
  }

  /**
   * 运行一次本地工具 Agent。
   * 参数：
   *  - messages: 初始消息数组（system/user/assistant，可含历史）
   *  - chat: async (messages, options) => { text, reasoning, usage, finishReason, toolCalls:[{id,name,arguments}] }
   *  - tools: [{ name, description, parameters, risk: "read"|"write"|"destructive", title?, summary?(args), run(args, context) }]
   *  - permission: "safe" | "auto" | "yolo"
   *  - confirm: async ({name, title, risk, summary, args, description}) => boolean（需要确认时调用）
   *  - onEvent(event): tool-call / tool-result / step 事件
   *  - onDelta(text) / onReasoning(text): 文本与思考流
   *  - onController(abortFn): 暴露中止整个 Agent 循环的函数
   *  - context: 传给工具 run 的上下文对象（可含 registerUndo(fn)）
   *  - maxSteps: 最大工具调用轮数（默认 6，上限 12）
   * 返回 { text, reasoning, steps, stopped, exhausted }
   */
  async function run(config = {}) {
    const chat = config.chat;
    if (typeof chat !== "function") throw new Error("Agent 缺少对话调用函数");
    const messages = Array.isArray(config.messages) ? config.messages.slice() : [];
    const toolList = Array.isArray(config.tools) ? config.tools : [];
    const toolMap = new Map(toolList.map((tool) => [tool.name, tool]));
    const toolSpecs = toolList
      .filter((tool) => tool && tool.name)
      .map((tool) => ({ name: tool.name, description: String(tool.description || ""), parameters: tool.parameters || { type: "object", properties: {} } }));
    const permission = normalizePermission(config.permission);
    const maxSteps = Math.max(1, Math.min(MAX_STEPS_LIMIT, Math.round(Number(config.maxSteps) || DEFAULT_MAX_STEPS)));
    const emit = (event) => safeCall(config.onEvent, event);
    const steps = [];
    let allText = "";
    let allReasoning = "";
    let totalUsage = null;
    const addUsage = (usage) => {
      if (!usage || typeof usage !== "object") return;
      const input = Number(usage.input || 0) || 0;
      const output = Number(usage.output || 0) || 0;
      const total = Number(usage.total || (input + output)) || 0;
      if (!input && !output && !total) return;
      if (!totalUsage) totalUsage = { input: 0, output: 0, total: 0 };
      totalUsage.input += input;
      totalUsage.output += output;
      totalUsage.total += total;
    };
    const appendStepChunk = (piece, needsBreakRef) => {
      const text = String(piece ?? "");
      if (!text) return;
      if (needsBreakRef.value && allText && !allText.endsWith("\n")) {
        const sep = "\n\n";
        allText += sep;
        safeCall(config.onDelta, sep);
      }
      needsBreakRef.value = false;
      allText += text;
      safeCall(config.onDelta, text);
    };
    let stopRequested = false;
    let abortCurrent = null;
    const context = {
      ...(config.context && typeof config.context === "object" ? config.context : {}),
      registerUndo: (fn) => {
        if (typeof fn !== "function") return;
        if (typeof config.context?.registerUndo === "function") { try { config.context.registerUndo(fn); return; } catch (_) {} }
        if (!Array.isArray(context.undoStack)) context.undoStack = [];
        context.undoStack.push(fn);
      }
    };
    const requestStop = () => {
      stopRequested = true;
      try { abortCurrent?.(); } catch (_) {}
    };
    safeCall(config.onController, requestStop);

    for (let stepIndex = 0; stepIndex < maxSteps; stepIndex++) {
      if (stopRequested) return { text: allText.trim(), reasoning: allReasoning, usage: totalUsage, steps, stopped: true, exhausted: false };
      emit({ type: "step", index: stepIndex });
      let stepStreamed = "";
      const needsBreak = { value: stepIndex > 0 && Boolean(allText) };
      const result = await chat(messages, {
        tools: toolSpecs,
        toolChoice: toolSpecs.length ? "auto" : "none",
        stream: true,
        onDelta: (piece) => {
          const text = String(piece ?? "");
          if (!text) return;
          stepStreamed += text;
          appendStepChunk(text, needsBreak);
        },
        onReasoning: (piece) => {
          const text = String(piece ?? "");
          if (!text) return;
          allReasoning += text;
          safeCall(config.onReasoning, text);
        },
        onController: (fn) => {
          abortCurrent = fn;
          if (stopRequested) { try { fn(); } catch (_) {} }
        }
      });
      abortCurrent = null;
      addUsage(result?.usage);
      if (stopRequested) return { text: allText.trim(), reasoning: allReasoning, usage: totalUsage, steps, stopped: true, exhausted: false };
      const toolCalls = Array.isArray(result?.toolCalls) ? result.toolCalls : [];
      const stepText = String(result?.text ?? "");
      if (!stepStreamed && stepText) {
        // 非流式回退或服务端整段返回时没有逐字回调，补一次文本事件并计入总文本。
        appendStepChunk(stepText, needsBreak);
      }
      if (!toolCalls.length) {
        return { text: allText.trim() || stepText.trim(), reasoning: allReasoning, usage: totalUsage, steps, stopped: false, exhausted: false };
      }
      messages.push({ role: "assistant", content: stepText || "", toolCalls });
      for (const call of toolCalls) {
        if (stopRequested) return { text: allText.trim(), reasoning: allReasoning, usage: totalUsage, steps, stopped: true, exhausted: false };
        const name = String(call?.name || "");
        const args = normalizeArgs(call?.arguments);
        const tool = toolMap.get(name);
        const risk = tool?.risk === "write" || tool?.risk === "destructive" ? tool.risk : "read";
        let summary = "";
        try { summary = typeof tool?.summary === "function" ? String(tool.summary(args) ?? "") : summarizeArgs(args); } catch (_) { summary = summarizeArgs(args); }
        if (!summary) summary = summarizeArgs(args);
        const record = { id: call?.id || `call_${stepIndex}_${steps.length}`, name: name || "unknown", args, risk, summary, status: "running", ok: false, preview: "" };
        steps.push(record);
        emit({ type: "tool-call", id: record.id, name: record.name, risk, summary, args });
        let content = "";
        if (!tool) {
          record.status = "error";
          content = `未知工具：${name || "（空）"}。可用工具：${[...toolMap.keys()].join("、") || "（无）"}`;
        } else if (needsConfirmation(risk, permission)) {
          let confirmed = false;
          try {
            confirmed = typeof config.confirm === "function"
              ? Boolean(await config.confirm({ name: tool.name, title: tool.title || tool.name, risk, summary, args, description: tool.description || "" }))
              : false;
          } catch (_) { confirmed = false; }
          if (!confirmed) {
            record.status = "denied";
            record.denied = true;
            content = "用户拒绝了该操作，未执行。请尊重用户决定，不要再次请求同一操作。";
          } else {
            try {
              const output = await tool.run(args, context);
              record.ok = true;
              record.status = "ok";
              content = typeof output === "string" ? output : (output === undefined || output === null ? "" : JSON.stringify(output));
            } catch (error) {
              record.status = "error";
              content = `工具执行失败：${error?.message || String(error) || "未知错误"}`;
            }
          }
        } else {
          try {
            const output = await tool.run(args, context);
            record.ok = true;
            record.status = "ok";
            content = typeof output === "string" ? output : (output === undefined || output === null ? "" : JSON.stringify(output));
          } catch (error) {
            record.status = "error";
            content = `工具执行失败：${error?.message || String(error) || "未知错误"}`;
          }
        }
        record.preview = previewText(content);
        emit({ type: "tool-result", id: record.id, name: record.name, ok: record.ok, status: record.status, denied: record.status === "denied", preview: record.preview });
        messages.push({ role: "tool", tool_call_id: record.id, name: record.name, content: content.slice(0, 24000) });
      }
    }
    if (!stopRequested) {
      // 达到最大工具轮数后，补发一次不带工具的收尾总结，避免最后一步工具结果被静默丢弃。
      try {
        let finalStreamed = "";
        const needsBreak = { value: Boolean(allText) };
        const finalResult = await chat([
          ...messages,
          { role: "user", content: "工具调用已达本轮上限。请直接根据已有工具结果，给出清晰、完整的最终回答（不要再调用工具）。" }
        ], {
          tools: [],
          toolChoice: "none",
          stream: true,
          onDelta: (piece) => {
            const text = String(piece ?? "");
            if (!text) return;
            finalStreamed += text;
            appendStepChunk(text, needsBreak);
          },
          onReasoning: (piece) => {
            const text = String(piece ?? "");
            if (!text) return;
            allReasoning += text;
            safeCall(config.onReasoning, text);
          },
          onController: (fn) => {
            abortCurrent = fn;
            if (stopRequested) { try { fn(); } catch (_) {} }
          }
        });
        abortCurrent = null;
        addUsage(finalResult?.usage);
        const finalText = String(finalResult?.text ?? "");
        if (!finalStreamed && finalText) appendStepChunk(finalText, needsBreak);
      } catch (_) { /* 收尾总结失败时返回已收集文本。 */ }
    }
    return { text: allText.trim(), reasoning: allReasoning, usage: totalUsage, steps, stopped: stopRequested, exhausted: true };
  }

  return { run, needsConfirmation, normalizePermission, normalizeArgs, summarizeArgs, previewText, PERMISSION_MODES, DEFAULT_MAX_STEPS, MAX_STEPS_LIMIT };
})();
if (typeof module !== "undefined" && module.exports) module.exports = AssistantAgent;
