const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const bootstrapSource = fs.readFileSync("./bootstrap.js", "utf8");
const readerAssistantSource = fs.readFileSync("./reader-assistant.js", "utf8");
const preferencesSource = fs.readFileSync("./preferences.js", "utf8");
const preferencesXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const Assistant = require("./reader-assistant.js");

async function run() {
  // ---- static wiring ----
  assert.match(bootstrapSource, /const AI_MEMORY_ENABLED_PREF = "remarks-column\.ai\.memoryEnabled"/);
  assert.match(bootstrapSource, /async function readAIMemory\(\)/);
  assert.match(bootstrapSource, /async function saveAIMemory\(payload = \{\}\)/);
  assert.match(bootstrapSource, /function composeAssistantMemoryText\(memory = \{\}\)/);
  assert.match(bootstrapSource, /async function getAssistantMemoryText\(\)/);
  assert.ok((bootstrapSource.match(/memory: \(\) => getAssistantMemoryText\(\),/g) || []).length >= 4, "阅读器、主界面与行内助手都应接入长期记忆");
  assert.match(bootstrapSource, /getAIMemory: readAIMemory,\s*saveAIMemory,/);
  assert.match(bootstrapSource, /AI_MEMORY_LIMIT_TOTAL = 10000/);
  assert.match(readerAssistantSource, /memoryText = String\(await api\.memory\?\.\(\) \|\| ""\)/);
  assert.match(readerAssistantSource, /customPrompt: state\.prefs\.customPrompt, target: config\.target, memory: memoryText/);
  assert.match(readerAssistantSource, /const memory = normalizeText\(input\.memory \|\| ""\);/);
  assert.strictEqual((readerAssistantSource.match(/const memory = normalizeText\(input\.memory \|\| ""\);/g) || []).length, 2, "单篇与多文献消息构造都应注入记忆");
  assert.match(preferencesSource, /function bindMemory\(doc\)/);
  assert.match(preferencesSource, /bindTranslate\(doc\); bindMemory\(doc\)/);
  assert.match(preferencesXHTML, /id="up-sec-memory"/);
  assert.match(preferencesXHTML, /id="universal-ai-memory-enabled"/);
  assert.match(preferencesXHTML, /id="universal-ai-memory-user"/);
  assert.match(preferencesXHTML, /id="universal-ai-memory-agents"/);
  assert.match(preferencesXHTML, /id="universal-ai-memory-library"/);

  // ---- bootstrap 记忆存储 VM ----
  const files = new Map();
  class FakeFile {
    constructor(path) { this.path = path; }
    append(name) { this.path = `${String(this.path).replace(/\/+$/, "")}/${name}`; }
    clone() { return new FakeFile(this.path); }
    exists() {
      if (files.has(this.path)) return true;
      const prefix = `${this.path}/`;
      for (const key of files.keys()) if (key.startsWith(prefix)) return true;
      return false;
    }
    create() { files.set(this.path, null); }
  }
  const prefs = new Map();
  const Zotero = {
    Prefs: { get: (key) => prefs.get(key), set: (key, value) => prefs.set(key, value) },
    File: {
      getContentsFromURLAsync: async (spec) => {
        const path = String(spec).replace(/^fake:\/\//, "");
        if (!files.has(path) || files.get(path) === null) throw new Error("file not found: " + path);
        return files.get(path);
      },
      putContentsAsync: async (file, content) => { files.set(file.path, String(content)); }
    },
    logError: () => {}
  };
  const context = {
    module: { exports: {} }, Zotero,
    Services: {
      dirsvc: { get: () => new FakeFile("ProfD") },
      io: { newFileURI: (file) => ({ spec: `fake://${file.path}` }) }
    },
    Components: { interfaces: { nsIFile: { DIRECTORY_TYPE: 1 } } },
    URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math
  };
  vm.runInNewContext(bootstrapSource, context);
  const runtime = context.module.exports;

  // 初始为空、启用
  const initial = await runtime.getAIMemory();
  assert.strictEqual(initial.enabled, true);
  assert.strictEqual(initial.user, "");
  assert.strictEqual(initial.agents, "");
  assert.strictEqual(initial.library, "");
  assert.strictEqual(await runtime.getAssistantMemoryText(), "", "记忆为空时不应注入任何内容");

  // 保存、截断、落盘与读取
  const longUser = "偏好".repeat(3000); // 6000 字 > 4000 上限
  const saved = await runtime.saveAIMemory({
    enabled: true,
    user: longUser,
    agents: "调用写入工具前先说明\n不要编造参考文献",
    library: "研究方向：乡村旅游与节庆活动"
  });
  assert.strictEqual(saved.user.length, 4000, "用户偏好超过 4000 字应截断");
  assert.strictEqual(saved.agents, "调用写入工具前先说明\n不要编造参考文献");
  assert.ok(files.get("ProfD/universal-plugin-reading/memory/user.md").length === 4000);
  assert.match(files.get("ProfD/universal-plugin-reading/memory/AGENTS.md"), /不要编造参考文献/);
  assert.match(files.get("ProfD/universal-plugin-reading/memory/library.md"), /乡村旅游与节庆活动/);
  const roundtrip = await runtime.getAIMemory();
  assert.strictEqual(roundtrip.agents, saved.agents);
  assert.strictEqual(roundtrip.enabled, true);

  // 组合文本：只含非空段、带标签与冲突说明
  const composed = runtime.composeAssistantMemoryText({ enabled: true, user: "答中文", agents: "", library: "术语A" });
  assert.match(composed, /^【长期记忆】/);
  assert.match(composed, /以本轮指令为准/);
  assert.match(composed, /### 用户偏好\n答中文/);
  assert.match(composed, /### 领域背景\n术语A/);
  assert.doesNotMatch(composed, /### 助手工作规则/, "空字段不应出现");
  assert.strictEqual(runtime.composeAssistantMemoryText({ enabled: false, user: "答中文" }), "", "停用时返回空");
  assert.strictEqual(runtime.composeAssistantMemoryText({ enabled: true, user: "  ", agents: "", library: "" }), "");
  const memoryText = await runtime.getAssistantMemoryText();
  assert.match(memoryText, /用户偏好/);
  assert.match(memoryText, /不要编造参考文献/);

  // 停用后不注入，内容保留
  await runtime.saveAIMemory({ enabled: false, user: "答中文", agents: "", library: "" });
  assert.strictEqual(await runtime.getAssistantMemoryText(), "");
  assert.strictEqual(prefs.get("remarks-column.ai.memoryEnabled"), false);
  assert.strictEqual((await runtime.getAIMemory()).user, "答中文", "停用不应清空内容");
  await runtime.saveAIMemory({ enabled: true, user: "答中文", agents: "", library: "" });
  assert.match(await runtime.getAssistantMemoryText(), /答中文/);

  // 片段截取工具
  assert.strictEqual(runtime.pickAgentSnippet("没有任何匹配", ["关键词"]), "");
  const snippet = runtime.pickAgentSnippet("前面是背景铺垫内容，关键词出现在中间位置，后面还有更多补充说明文字。", ["关键词"], 20);
  assert.ok(snippet.includes("关键词"));
  assert.ok(snippet.length <= 22, `片段长度应受 maxLen 限制，实际 ${snippet.length}`);
  assert.match(runtime.pickAgentSnippet("乡村性 研究", ["乡村性"], 180), /^乡村性/);

  // ---- 消息构造注入长期记忆（单篇 + 多文献） ----
  const singleMessages = Assistant.buildChatMessages({
    paper: { title: "测试论文", paragraphs: [{ index: 1, text: "正文段落", pageNumber: 1, kind: "paragraph" }], annotations: [] },
    question: "这篇论文讲了什么？",
    contextMode: "pdf",
    memory: composed
  });
  assert.strictEqual(singleMessages[0].role, "system");
  assert.ok(singleMessages[0].content.includes("【长期记忆】"), "单篇对话系统提示应包含长期记忆");
  assert.ok(singleMessages[0].content.includes("术语A"));
  const singleNoMemory = Assistant.buildChatMessages({
    paper: { title: "测试论文", paragraphs: [{ index: 1, text: "正文段落", pageNumber: 1, kind: "paragraph" }], annotations: [] },
    question: "这篇论文讲了什么？",
    contextMode: "pdf"
  });
  assert.ok(!singleNoMemory[0].content.includes("【长期记忆】"), "未提供记忆时不应注入");

  const multiMessages = Assistant.buildMultiPaperMessages({
    papers: [{ title: "文献一", paragraphs: [{ index: 1, text: "正文", pageNumber: 1, kind: "paragraph" }], annotations: [] }],
    question: "对比一下",
    contextMode: "pdf",
    memory: composed
  });
  assert.ok(multiMessages[0].content.includes("【长期记忆】"), "多文献对话系统提示应包含长期记忆");
  assert.ok(multiMessages[0].content.includes("答中文"));
  const multiNoMemory = Assistant.buildMultiPaperMessages({
    papers: [{ title: "文献一", paragraphs: [{ index: 1, text: "正文", pageNumber: 1, kind: "paragraph" }], annotations: [] }],
    question: "对比一下",
    contextMode: "none"
  });
  assert.ok(!multiNoMemory[0].content.includes("【长期记忆】"));

  console.log("ai-memory: read/save/truncate/disable files, compose injection text, snippet picker and single/multi message injection passed");
}
run().catch((error) => { console.error(error); process.exit(1); });
