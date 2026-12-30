const assert = require("assert");
const fs = require("fs");
const Agent = require("./assistant-agent.js");
const source = fs.readFileSync("./assistant-agent.js", "utf8");
const bootstrapSource = fs.readFileSync("./bootstrap.js", "utf8");

// ---- static checks ----
assert.match(source, /async function run\(config = \{\}\)/);
assert.match(source, /needsConfirmation/);
assert.match(bootstrapSource, /function getAssistantAgentTools\(\)/);
assert.match(bootstrapSource, /function buildAssistantAgentTools\(context = \{\}\)/);
assert.match(bootstrapSource, /async function runAssistantAgent\(context = \{\}, messages, options = \{\}\)/);
assert.match(bootstrapSource, /async function undoLastAssistantAgentAction\(win = null/);
assert.match(bootstrapSource, /function toolPaperRead\(args = \{\}, context = \{\}\)/);
assert.match(bootstrapSource, /function toolLibrarySearch\(args = \{\}, context = \{\}\)/);
assert.match(bootstrapSource, /function toolNoteWrite\(args = \{\}, context = \{\}\)/);
assert.match(bootstrapSource, /name: "trash_items", title: "移入回收站", risk: "destructive"/);
assert.match(bootstrapSource, /AI_WEB_SEARCH_KEY_PREF = "remarks-column\.ai\.webSearchKey"/);
assert.match(bootstrapSource, /runAgent: \(messages, options = \{\}\) => runAssistantAgent\(\{ source: "reader"/);
assert.match(bootstrapSource, /runAgent: \(messages, options = \{\}\) => runAssistantAgent\(\{ source: "main", win \}/);

// ---- 权限判定 ----
assert.strictEqual(Agent.normalizePermission("AUTO"), "auto");
assert.strictEqual(Agent.normalizePermission("bogus"), "safe");
assert.deepStrictEqual(JSON.parse(JSON.stringify(Agent.PERMISSION_MODES)), ["safe", "auto", "yolo"]);
assert.strictEqual(Agent.needsConfirmation("read", "safe"), false);
assert.strictEqual(Agent.needsConfirmation("write", "safe"), true);
assert.strictEqual(Agent.needsConfirmation("destructive", "safe"), true);
assert.strictEqual(Agent.needsConfirmation("write", "auto"), false);
assert.strictEqual(Agent.needsConfirmation("destructive", "auto"), true);
assert.strictEqual(Agent.needsConfirmation("write", "yolo"), false);
assert.strictEqual(Agent.needsConfirmation("destructive", "yolo"), false);
assert.strictEqual(Agent.needsConfirmation("write", "unknown"), true, "未知权限模式按 safe 处理");

function makeTool(overrides = {}) {
  return {
    name: overrides.name || "paper_read",
    title: overrides.title || "读取论文",
    description: overrides.description || "读取论文内容",
    risk: overrides.risk || "read",
    parameters: overrides.parameters || { type: "object", properties: { mode: { type: "string" } } },
    summary: overrides.summary,
    run: overrides.run || (async () => "tool-output")
  };
}

(async () => {
  // ---- 单步无工具调用 ----
  {
    const calls = [];
    const events = [];
    const deltas = [];
    const result = await Agent.run({
      messages: [{ role: "user", content: "你好" }],
      tools: [makeTool()],
      chat: async (messages, options) => {
        calls.push({ messages, options });
        options.onDelta?.("最终");
        options.onDelta?.("回答");
        options.onReasoning?.("思考");
        return { text: "最终回答", toolCalls: [] };
      },
      onEvent: (event) => events.push(event),
      onDelta: (text) => deltas.push(text)
    });
    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0].options.tools.length, 1);
    assert.strictEqual(calls[0].options.tools[0].name, "paper_read");
    assert.strictEqual(calls[0].options.toolChoice, "auto");
    assert.strictEqual(result.text, "最终回答");
    assert.strictEqual(result.exhausted, false);
    assert.strictEqual(result.stopped, false);
    assert.strictEqual(result.steps.length, 0);
    assert.deepStrictEqual(deltas, ["最终", "回答"]);
    assert.strictEqual(result.reasoning, "思考");
    assert.deepStrictEqual(events.map((event) => event.type), ["step"]);
  }

  // ---- 多步工具调用：tool_calls → 执行 → tool 结果回填 → 最终回答 ----
  {
    const executed = [];
    const events = [];
    let callIndex = 0;
    const firstMessages = [];
    const result = await Agent.run({
      messages: [{ role: "user", content: "总结当前论文" }],
      tools: [makeTool({ run: async (args) => { executed.push(args); return "OUTLINE: 引言 / 方法 / 结论"; } })],
      chat: async (messages, options) => {
        callIndex++;
        firstMessages.push(JSON.parse(JSON.stringify(messages)));
        if (callIndex === 1) {
          options.onDelta?.("先读取论文大纲。");
          return { text: "先读取论文大纲。", toolCalls: [{ id: "call_1", name: "paper_read", arguments: { mode: "outline" } }] };
        }
        return { text: "根据大纲，论文分为三部分。", toolCalls: [] };
      },
      onEvent: (event) => events.push(event)
    });
    assert.strictEqual(callIndex, 2, "带工具调用时应继续下一轮对话");
    assert.deepStrictEqual(executed, [{ mode: "outline" }]);
    const secondRound = firstMessages[1];
    assert.strictEqual(secondRound.length, 3, "第二轮应包含原消息 + assistant(toolCalls) + tool 结果");
    assert.strictEqual(secondRound[1].role, "assistant");
    assert.strictEqual(secondRound[1].toolCalls[0].name, "paper_read");
    assert.strictEqual(secondRound[2].role, "tool");
    assert.strictEqual(secondRound[2].tool_call_id, "call_1");
    assert.strictEqual(secondRound[2].name, "paper_read");
    assert.match(secondRound[2].content, /OUTLINE/);
    assert.strictEqual(result.text, "先读取论文大纲。\n\n根据大纲，论文分为三部分。");
    assert.strictEqual(result.steps.length, 1);
    assert.strictEqual(result.steps[0].status, "ok");
    assert.strictEqual(result.steps[0].ok, true);
    assert.match(result.steps[0].preview, /OUTLINE/);
    assert.deepStrictEqual(events.map((event) => event.type), ["step", "tool-call", "tool-result", "step"]);
    assert.strictEqual(events[1].name, "paper_read");
    assert.strictEqual(events[2].ok, true);
  }

  // ---- 写入权限：safe 需确认；拒绝不执行；auto 写入免确认但危险操作需确认；yolo 全部免确认 ----
  {
    const runLog = [];
    const confirmations = [];
    const writeTool = makeTool({ name: "note_write", title: "写入条目笔记", risk: "write", summary: () => "《测试笔记》", run: async () => { runLog.push("write"); return "written"; } });
    const destructiveTool = makeTool({ name: "trash_items", title: "移入回收站", risk: "destructive", run: async () => { runLog.push("trash"); return "trashed"; } });
    let callIndex = 0;
    const safeDenied = await Agent.run({
      messages: [{ role: "user", content: "写笔记并删除" }],
      tools: [writeTool, destructiveTool],
      permission: "safe",
      confirm: async (request) => { confirmations.push(request); return false; },
      chat: async () => {
        callIndex++;
        if (callIndex === 1) return { text: "", toolCalls: [{ id: "w1", name: "note_write", arguments: { content: "x" } }, { id: "d1", name: "trash_items", arguments: { item_ids: [1] } }] };
        return { text: "已取消", toolCalls: [] };
      }
    });
    assert.strictEqual(runLog.length, 0, "用户拒绝时不应执行任何写入");
    assert.strictEqual(confirmations.length, 2, "safe 模式下写入与危险操作都需要确认");
    assert.strictEqual(confirmations[0].risk, "write");
    assert.strictEqual(confirmations[0].summary, "《测试笔记》");
    assert.strictEqual(confirmations[1].risk, "destructive");
    assert.strictEqual(safeDenied.steps[0].status, "denied");
    assert.strictEqual(safeDenied.steps[1].status, "denied");
    assert.strictEqual(safeDenied.steps[0].denied, true);
    assert.match(safeDenied.steps[0].preview, /用户拒绝/);

    runLog.length = 0; confirmations.length = 0; callIndex = 0;
    await Agent.run({
      messages: [{ role: "user", content: "写笔记并删除" }],
      tools: [writeTool, destructiveTool],
      permission: "auto",
      confirm: async (request) => { confirmations.push(request); return true; },
      chat: async () => {
        callIndex++;
        if (callIndex === 1) return { text: "", toolCalls: [{ id: "w1", name: "note_write", arguments: { content: "x" } }, { id: "d1", name: "trash_items", arguments: { item_ids: [1] } }] };
        return { text: "完成", toolCalls: [] };
      }
    });
    assert.deepStrictEqual(runLog, ["write", "trash"]);
    assert.strictEqual(confirmations.length, 1, "auto 模式只对危险操作确认");
    assert.strictEqual(confirmations[0].name, "trash_items");

    runLog.length = 0; confirmations.length = 0; callIndex = 0;
    await Agent.run({
      messages: [{ role: "user", content: "写笔记并删除" }],
      tools: [writeTool, destructiveTool],
      permission: "yolo",
      confirm: async (request) => { confirmations.push(request); return false; },
      chat: async () => {
        callIndex++;
        if (callIndex === 1) return { text: "", toolCalls: [{ id: "w1", name: "note_write", arguments: { content: "x" } }, { id: "d1", name: "trash_items", arguments: { item_ids: [1] } }] };
        return { text: "完成", toolCalls: [] };
      }
    });
    assert.deepStrictEqual(runLog, ["write", "trash"]);
    assert.strictEqual(confirmations.length, 0, "yolo 模式不再确认");
  }

  // ---- 未知工具、工具异常、参数规范化与撤销登记 ----
  {
    const undoFns = [];
    let callIndex = 0;
    let secondRoundMessages = [];
    const result = await Agent.run({
      messages: [{ role: "user", content: "测试" }],
      tools: [makeTool({ run: async (args, ctx) => { ctx.registerUndo(() => undoFns.push("undo")); if (args.fail) throw new Error("boom"); return "ok"; } })],
      context: { registerUndo: (fn) => undoFns.push(fn) },
      chat: async (messages) => {
        callIndex++;
        if (callIndex === 1) return { text: "", toolCalls: [{ id: "a", name: "no_such_tool", arguments: {} }, { id: "b", name: "paper_read", arguments: "{\"fail\":true}" }] };
        secondRoundMessages = JSON.parse(JSON.stringify(messages));
        return { text: "结束", toolCalls: [] };
      }
    });
    assert.strictEqual(result.steps.length, 2);
    assert.strictEqual(result.steps[0].status, "error");
    assert.match(result.steps[0].preview, /未知工具/);
    assert.strictEqual(result.steps[1].status, "error");
    assert.match(result.steps[1].preview, /工具执行失败：boom/);
    assert.strictEqual(result.steps[1].args.fail, true, "字符串参数应解析为对象");
    assert.strictEqual(secondRoundMessages[2].role, "tool");
    assert.match(secondRoundMessages[2].content, /未知工具/);
    assert.match(secondRoundMessages[3].content, /工具执行失败/);
  }

  // ---- 达到最大步数：执行 maxSteps 轮工具调用后再补发一次 toolChoice:"none" 收尾总结 ----
  {
    let calls = 0;
    const choices = [];
    const result = await Agent.run({
      messages: [{ role: "user", content: "循环" }],
      tools: [makeTool()],
      maxSteps: 2,
      chat: async (msgs, opts) => {
        calls++;
        choices.push(opts?.toolChoice);
        if (opts?.toolChoice === "none") return { text: "根据已有工具结果的最终总结", toolCalls: [] };
        return { text: "", toolCalls: [{ id: `c${calls}`, name: "paper_read", arguments: {} }] };
      }
    });
    assert.strictEqual(calls, 3);
    assert.deepStrictEqual(choices, ["auto", "auto", "none"]);
    assert.strictEqual(result.exhausted, true);
    assert.strictEqual(result.text, "根据已有工具结果的最终总结");
    assert.strictEqual(result.steps.length, 2);
    assert.strictEqual(result.stopped, false);
  }

  // ---- 中止：onController → chat onController 中止 → 错误向上抛出 ----
  {
    let abortAgent = null;
    let abortRegistered = false;
    let rejectChat = null;
    const runPromise = Agent.run({
      messages: [{ role: "user", content: "慢慢来" }],
      tools: [makeTool()],
      onController: (fn) => { abortAgent = fn; },
      chat: (messages, options) => new Promise((resolve, reject) => {
        rejectChat = reject;
        options.onController(() => {
          abortRegistered = true;
          const error = new Error("已停止生成");
          error.code = "ABORTED";
          error.aborted = true;
          reject(error);
        });
      })
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.strictEqual(typeof abortAgent, "function");
    abortAgent();
    await assert.rejects(() => runPromise, (error) => error.code === "ABORTED");
    assert.strictEqual(abortRegistered, true, "中止应传递到当前对话请求");
    void rejectChat;
  }

  console.log("assistant-agent: permission modes, multi-step tool loop, confirmation, tool errors, max steps and abort passed");
})().catch((error) => { console.error(error); process.exit(1); });
