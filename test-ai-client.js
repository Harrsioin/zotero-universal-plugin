const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const AIClient = require("./ai-client.js");
const bootstrapSource = fs.readFileSync("./bootstrap.js", "utf8");
const aiClientSource = fs.readFileSync("./ai-client.js", "utf8");
const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));

// ---- static wiring checks ----
assert.match(aiClientSource, /var AIClient = \(\(\) => \{/);
assert.match(bootstrapSource, /function getAIClientTools\(\)/);
assert.match(bootstrapSource, /function callAIChat\(config, messages, options = \{\}\)/);
assert.match(bootstrapSource, /async function callAIChat/);
assert.match(bootstrapSource, /tools\.setRuntime\(\{/);
assert.match(bootstrapSource, /resolveOpenAIUrl: normalizeTranslateApiUrl/);
assert.match(bootstrapSource, /buildOpenAIHeaders: buildTranslateRequestHeaders/);
assert.match(bootstrapSource, /function getAIProfiles\(\)/);
assert.match(bootstrapSource, /function saveAIProfiles\(payload\)/);
assert.match(bootstrapSource, /function getAIProviders\(\)/);
assert.match(bootstrapSource, /if \(configProtocol !== "openai"\)/);
assert.match(bootstrapSource, /getAIClientTools\(\)\.chat\(config, messages, \{ \.\.\.options, stream: false \}\)/);
assert.match(bootstrapSource, /chat: \(messages, options\) => callAIChat\(getTranslateConfig\(\), messages, options\)/);
assert.match(manifest.description, /流式/);

// ---- helpers ----
function makePrefs(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get: (key) => map.get(key),
    set: (key, value) => map.set(key, value)
  };
}
function setup(Zotero, fetchImpl) {
  const win = fetchImpl ? { fetch: fetchImpl, AbortController, TextDecoder, setTimeout, clearTimeout } : null;
  AIClient.setRuntime({ Zotero, getWindow: () => win });
  return win;
}
function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => String(name).toLowerCase() === "content-type" ? "application/json; charset=utf-8" : null },
    body: null,
    text: async () => JSON.stringify(data)
  };
}
function streamResponse(chunks, contentType = "text/event-stream", status = 200) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    }
  });
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => String(name).toLowerCase() === "content-type" ? contentType : null },
    body: stream,
    text: async () => chunks.join("")
  };
}

(async () => {
  // ---- 模型档案：旧版单配置迁移、保存、镜像旧偏好与激活元数据 ----
  {
    const prefs = makePrefs({
      "remarks-column.translate.apiUrl": "https://opencode.ai/zen/go/v1",
      "remarks-column.translate.apiKey": "oc_key",
      "remarks-column.translate.model": "deepseek-v4.1-flash",
      "remarks-column.translate.target": "繁体中文"
    });
    setup({ Prefs: { get: prefs.get, set: prefs.set } });
    let store = AIClient.getStore();
    assert.strictEqual(store.profiles.length, 1);
    assert.strictEqual(store.activeId, "default");
    assert.strictEqual(store.profiles[0].provider, "opencode_go");
    assert.strictEqual(store.profiles[0].protocol, "openai");
    assert.strictEqual(store.profiles[0].apiKey, "oc_key");
    assert.strictEqual(AIClient.getActiveConfig().target, "繁体中文");

    const saved = AIClient.saveStore({
      activeId: "claude",
      profiles: [
        { id: "claude", name: "Claude 主力", provider: "anthropic", apiUrl: "https://api.anthropic.com/v1", apiKey: "sk-ant", model: "claude-sonnet-4-5", temperature: "0.6", maxTokens: "8192", reasoning: "medium" },
        { id: "local", name: "本地 Ollama", provider: "ollama", apiUrl: "http://localhost:11434", apiKey: "", model: "qwen3", temperature: "3", maxTokens: "-5", reasoning: "bogus" }
      ]
    });
    assert.strictEqual(saved.activeId, "claude");
    assert.strictEqual(saved.profiles.length, 2);
    // 温度/Token/推理强度规范化
    assert.strictEqual(saved.profiles[1].temperature, "2");
    assert.strictEqual(saved.profiles[1].maxTokens, "");
    assert.strictEqual(saved.profiles[1].reasoning, "");
    // 激活档案镜像到旧偏好与激活元数据
    assert.strictEqual(prefs.get("remarks-column.translate.apiUrl"), "https://api.anthropic.com/v1");
    assert.strictEqual(prefs.get("remarks-column.translate.apiKey"), "sk-ant");
    assert.strictEqual(prefs.get("remarks-column.translate.model"), "claude-sonnet-4-5");
    const meta = JSON.parse(prefs.get("remarks-column.ai.active"));
    assert.strictEqual(meta.id, "claude");
    assert.strictEqual(meta.protocol, "anthropic");
    assert.strictEqual(meta.reasoning, "medium");
    assert.strictEqual(AIClient.getStore().activeId, "claude");
    assert.strictEqual(AIClient.getActiveConfig().provider, "anthropic");
    // 重复 ID 自动纠正
    const deduped = AIClient.saveStore({ activeId: "nope", profiles: [{ id: "x", provider: "openai" }, { id: "x", provider: "gemini" }] });
    assert.notStrictEqual(deduped.profiles[0].id, deduped.profiles[1].id);
    assert.strictEqual(deduped.activeId, deduped.profiles[0].id);
  }

  // ---- 服务商预设与协议识别 ----
  {
    assert.ok(AIClient.getProviders().length >= 8);
    assert.strictEqual(AIClient.getProviders().find((p) => p.id === "openai").protocol, "openai");
    assert.strictEqual(AIClient.getProviders().find((p) => p.id === "anthropic").protocol, "anthropic");
    assert.strictEqual(AIClient.getProviders().find((p) => p.id === "gemini").protocol, "gemini");
    assert.strictEqual(AIClient.getProviders().find((p) => p.id === "ollama").protocol, "ollama");
    assert.strictEqual(AIClient.detectProvider("https://opencode.ai/zen/go/v1"), "opencode_go");
    assert.strictEqual(AIClient.detectProvider("https://api.anthropic.com/v1"), "anthropic");
    assert.strictEqual(AIClient.detectProvider("https://generativelanguage.googleapis.com/v1beta"), "gemini");
    assert.strictEqual(AIClient.detectProvider("http://localhost:11434"), "ollama");
    assert.strictEqual(AIClient.detectProvider("https://api.deepseek.com"), "deepseek");
    assert.strictEqual(AIClient.detectProvider("https://example.org/v1"), "custom");
    assert.strictEqual(AIClient.normalizeProvider("unknown-provider"), "custom");
  }

  // ---- 端点解析与请求体构造 ----
  {
    const prefs = makePrefs();
    setup({ Prefs: { get: prefs.get, set: prefs.set } });
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "custom", protocol: "openai", apiUrl: "https://api.example.com/v1" }), "https://api.example.com/v1/chat/completions");
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "custom", protocol: "openai", apiUrl: "https://api.example.com/v1/chat/completions" }), "https://api.example.com/v1/chat/completions");
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "anthropic", protocol: "anthropic", apiUrl: "https://api.anthropic.com/v1" }), "https://api.anthropic.com/v1/messages");
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "anthropic", protocol: "anthropic", apiUrl: "https://proxy.example.com/v1/messages" }), "https://proxy.example.com/v1/messages");
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "anthropic", protocol: "anthropic", apiUrl: "https://api.anthropic.com" }), "https://api.anthropic.com/v1/messages");
    assert.strictEqual(
      AIClient.resolveEndpoint({ provider: "gemini", protocol: "gemini", apiUrl: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-flash" }),
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
    );
    assert.strictEqual(
      AIClient.resolveEndpoint({ provider: "gemini", protocol: "gemini", apiUrl: "https://generativelanguage.googleapis.com", model: "gemini-2.5-flash" }, { stream: true }),
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse"
    );
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "ollama", protocol: "ollama", apiUrl: "http://localhost:11434" }), "http://localhost:11434/api/chat");
    assert.strictEqual(AIClient.resolveEndpoint({ provider: "ollama", protocol: "ollama", apiUrl: "http://localhost:11434/api/chat" }), "http://localhost:11434/api/chat");

    const messages = [
      { role: "system", content: "系统提示" },
      { role: "user", content: "问题一" },
      { role: "user", content: "问题二" },
      { role: "assistant", content: "回答" }
    ];
    const anthropicBody = AIClient.buildPayload("anthropic", { model: "claude-x", maxTokens: "8000", reasoning: "medium" }, messages, { stream: true });
    assert.strictEqual(anthropicBody.model, "claude-x");
    assert.strictEqual(anthropicBody.system, "系统提示");
    assert.strictEqual(anthropicBody.max_tokens, 8000);
    assert.strictEqual(anthropicBody.stream, true);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(anthropicBody.messages)), [
      { role: "user", content: "问题一\n\n问题二" },
      { role: "assistant", content: "回答" }
    ]);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(anthropicBody.thinking)), { type: "enabled", budget_tokens: 4096 });
    const anthropicDefault = AIClient.buildPayload("anthropic", { model: "claude-x", temperature: "0.9" }, messages, {});
    assert.strictEqual(anthropicDefault.max_tokens, 4096);
    assert.strictEqual(anthropicDefault.temperature, 0.9);
    const anthropicThinkDefault = AIClient.buildPayload("anthropic", { model: "claude-x", reasoning: "high", temperature: "0.9" }, messages, {});
    assert.strictEqual(anthropicThinkDefault.max_tokens, 8192 + 1024);
    assert.strictEqual(anthropicThinkDefault.thinking.budget_tokens, 8192);
    assert.strictEqual(anthropicThinkDefault.temperature, undefined, "开启思考时不发送 temperature");

    const geminiBody = AIClient.buildPayload("gemini", { model: "gemini-x", temperature: "0.4", maxTokens: "2048" }, messages, {});
    assert.deepStrictEqual(JSON.parse(JSON.stringify(geminiBody.systemInstruction)), { parts: [{ text: "系统提示" }] });
    assert.deepStrictEqual(JSON.parse(JSON.stringify(geminiBody.contents)), [
      { role: "user", parts: [{ text: "问题一\n\n问题二" }] },
      { role: "model", parts: [{ text: "回答" }] }
    ]);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(geminiBody.generationConfig)), { temperature: 0.4, maxOutputTokens: 2048 });

    const ollamaBody = AIClient.buildPayload("ollama", { model: "llama3", temperature: "0.2", maxTokens: "512" }, messages, { stream: true });
    assert.strictEqual(ollamaBody.model, "llama3");
    assert.strictEqual(ollamaBody.stream, true);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(ollamaBody.options)), { temperature: 0.2, num_predict: 512 });

    const openaiBody = AIClient.buildPayload("openai", { model: "gpt-x", organization: "x", reasoning: "high" }, messages, { stream: true });
    assert.strictEqual(openaiBody.reasoning_effort, "high");
    assert.strictEqual(openaiBody.stream, true);
    const deepseekBody = AIClient.buildPayload("openai", { model: "deepseek-x", apiUrl: "https://api.deepseek.com", reasoning: "low" }, messages, {});
    assert.deepStrictEqual(JSON.parse(JSON.stringify(deepseekBody.thinking)), { type: "enabled" });
    assert.strictEqual(deepseekBody.reasoning_effort, undefined);
  }

  // ---- OpenAI 兼容：非流式 + 流式（含 hook 端点/请求头） ----
  {
    const prefs = makePrefs();
    const calls = [];
    const fakeFetch = async (url, init) => {
      calls.push({ url, init });
      if (init.body.includes("\"stream\":true")) {
        return streamResponse([
          "data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"先想\"}}]}\n\n",
          "data: {\"choices\":[{\"delta\":{\"content\":\"你好\"}}]}\n\ndata: {\"choices\":[{\"del",
          "ta\":{\"content\":\"，世界\"}}]}\n\n",
          "data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"stop\"}],\"usage\":{\"prompt_tokens\":10,\"completion_tokens\":4}}\n\n",
          "data: [DONE]\n\n"
        ]);
      }
      return jsonResponse({
        choices: [{ message: { content: "非流式回答", reasoning_content: "推理内容" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 3, completion_tokens: 2 }
      });
    };
    let hookHeadersCalled = 0;
    let hookResolveCalled = 0;
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({ fetch: fakeFetch, AbortController, TextDecoder, setTimeout, clearTimeout }),
      hooks: {
        resolveOpenAIUrl: (base) => { hookResolveCalled++; return `${base.replace(/\/+$/, "")}/chat/completions`; },
        buildOpenAIHeaders: (config, url, options) => { hookHeadersCalled++; return { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}`, "x-opencode-session": "ses_test", "x-session-key": String(options.sessionKey || "") }; }
      }
    });
    const config = { provider: "custom", protocol: "openai", apiUrl: "https://api.example.com/v1", apiKey: "k1", model: "m1" };
    const nonStream = await AIClient.chat(config, [{ role: "user", content: "hi" }], { temperature: "0.5", maxTokens: "256" });
    assert.strictEqual(nonStream.text, "非流式回答");
    assert.strictEqual(nonStream.reasoning, "推理内容");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(nonStream.usage)), { input: 3, output: 2, total: 5 });
    assert.strictEqual(calls[0].url, "https://api.example.com/v1/chat/completions");
    assert.strictEqual(calls[0].init.headers.Authorization, "Bearer k1");
    assert.strictEqual(hookResolveCalled, 1);
    assert.strictEqual(hookHeadersCalled, 1);
    const sentBody = JSON.parse(calls[0].init.body);
    assert.strictEqual(sentBody.temperature, 0.5);
    assert.strictEqual(sentBody.max_tokens, 256);
    assert.strictEqual(sentBody.stream, false);

    const deltas = [];
    const reasonings = [];
    const streamed = await AIClient.chat(config, [{ role: "user", content: "hi" }], {
      stream: true, sessionKey: "paper-1",
      onDelta: (piece) => deltas.push(piece),
      onReasoning: (piece) => reasonings.push(piece)
    });
    assert.strictEqual(streamed.text, "你好，世界");
    assert.strictEqual(streamed.reasoning, "先想");
    assert.strictEqual(streamed.finishReason, "stop");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(streamed.usage)), { input: 10, output: 4, total: 14 });
    assert.deepStrictEqual(deltas, ["你好", "，世界"]);
    assert.deepStrictEqual(reasonings, ["先想"]);
    assert.strictEqual(calls[1].init.headers["x-session-key"], "paper-1");
    assert.strictEqual(JSON.parse(calls[1].init.body).stream, true);

    // 服务器忽略流式请求、直接返回 JSON 时也能取到文本
    const jsonFetch = async () => jsonResponse({ choices: [{ message: { content: "整段返回" } }] });
    AIClient.setRuntime({ Zotero: { Prefs: { get: prefs.get, set: prefs.set } }, getWindow: () => ({ fetch: jsonFetch, AbortController, TextDecoder, setTimeout, clearTimeout }) });
    const fallback = await AIClient.chat(config, [{ role: "user", content: "hi" }], { stream: true, onDelta: () => {} });
    assert.strictEqual(fallback.text, "整段返回");
  }

  // ---- Anthropic 流式 ----
  {
    const prefs = makePrefs();
    const calls = [];
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async (url, init) => {
          calls.push({ url, init });
          return streamResponse([
            "event: message_start\ndata: {\"type\":\"message_start\",\"message\":{\"usage\":{\"input_tokens\":12,\"output_tokens\":0}}}\n\n",
            "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"thinking_delta\",\"thinking\":\"思考A\"}}\n\n",
            "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"回答\"}}\n\n",
            "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"内容\"}}\n\n",
            "event: message_delta\ndata: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"end_turn\"},\"usage\":{\"output_tokens\":6}}\n\n",
            "event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n"
          ]);
        },
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const config = { provider: "anthropic", protocol: "anthropic", apiUrl: "https://api.anthropic.com/v1", apiKey: "sk-ant", model: "claude-sonnet-4-5", maxTokens: "4096" };
    const deltas = [];
    const reasonings = [];
    const result = await AIClient.chat(config, [{ role: "system", content: "系统" }, { role: "user", content: "问" }], {
      stream: true, onDelta: (p) => deltas.push(p), onReasoning: (p) => reasonings.push(p)
    });
    assert.strictEqual(calls[0].url, "https://api.anthropic.com/v1/messages");
    assert.strictEqual(calls[0].init.headers["x-api-key"], "sk-ant");
    assert.strictEqual(calls[0].init.headers["anthropic-version"], "2023-06-01");
    const body = JSON.parse(calls[0].init.body);
    assert.strictEqual(body.system, "系统");
    assert.strictEqual(body.stream, true);
    assert.strictEqual(result.text, "回答内容");
    assert.strictEqual(result.reasoning, "思考A");
    assert.strictEqual(result.finishReason, "end_turn");
    assert.deepStrictEqual(deltas, ["回答", "内容"]);
    assert.deepStrictEqual(reasonings, ["思考A"]);
    assert.strictEqual(result.usage.input, 12);
    assert.strictEqual(result.usage.output, 6);

    // Anthropic 非流式
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async () => jsonResponse({ content: [{ type: "thinking", thinking: "推理" }, { type: "text", text: "完整回答" }], stop_reason: "end_turn", usage: { input_tokens: 5, output_tokens: 2 } }),
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const plain = await AIClient.chat(config, [{ role: "user", content: "问" }], {});
    assert.strictEqual(plain.text, "完整回答");
    assert.strictEqual(plain.reasoning, "推理");
    assert.strictEqual(plain.usage.input, 5);
  }

  // ---- Gemini 流式 + 非流式 ----
  {
    const prefs = makePrefs();
    const calls = [];
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async (url, init) => {
          calls.push({ url, init });
          return streamResponse([
            "data: {\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"思考\",\"thought\":true}]}}]}\n\n",
            "data: {\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"Gem\"}]}}]}\n\n",
            "data: {\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"ini\"}]},\"finishReason\":\"STOP\"}],\"usageMetadata\":{\"promptTokenCount\":7,\"candidatesTokenCount\":3}}\n\n"
          ]);
        },
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const config = { provider: "gemini", protocol: "gemini", apiUrl: "https://generativelanguage.googleapis.com/v1beta", apiKey: "g-key", model: "gemini-2.5-flash" };
    const deltas = [];
    const reasonings = [];
    const result = await AIClient.chat(config, [{ role: "system", content: "系统" }, { role: "user", content: "问" }], {
      stream: true, onDelta: (p) => deltas.push(p), onReasoning: (p) => reasonings.push(p)
    });
    assert.strictEqual(calls[0].url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse");
    assert.strictEqual(calls[0].init.headers["x-goog-api-key"], "g-key");
    assert.strictEqual(result.text, "Gemini");
    assert.deepStrictEqual(deltas, ["Gem", "ini"]);
    assert.deepStrictEqual(reasonings, ["思考"]);
    assert.strictEqual(result.finishReason, "STOP");
    assert.strictEqual(result.usage.total, 10);

    // Gemini 非流式
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async (url, init) => {
          calls.push({ url, init });
          return jsonResponse({ candidates: [{ content: { parts: [{ text: "完整 Gemini" }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 4 } });
        },
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const plain = await AIClient.chat(config, [{ role: "user", content: "问" }], {});
    assert.strictEqual(plain.text, "完整 Gemini");
    assert.ok(calls[calls.length - 1].url.endsWith("/models/gemini-2.5-flash:generateContent"));
  }

  // ---- Ollama 流式 NDJSON + 无密钥可用 ----
  {
    const prefs = makePrefs();
    const calls = [];
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async (url, init) => {
          calls.push({ url, init });
          return streamResponse([
            "{\"message\":{\"role\":\"assistant\",\"content\":\"本地\",\"thinking\":\"想一想\"},\"done\":false}\n",
            "{\"message\":{\"role\":\"assistant\",\"content\":\"回答\"},\"done\":true,\"done_reason\":\"stop\",\"prompt_eval_count\":9,\"eval_count\":4}\n"
          ], "application/x-ndjson");
        },
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const config = { provider: "ollama", protocol: "ollama", apiUrl: "http://localhost:11434", apiKey: "", model: "llama3.1" };
    const deltas = [];
    const reasonings = [];
    const result = await AIClient.chat(config, [{ role: "system", content: "s" }, { role: "user", content: "q" }], {
      stream: true, onDelta: (p) => deltas.push(p), onReasoning: (p) => reasonings.push(p)
    });
    assert.strictEqual(calls[0].url, "http://localhost:11434/api/chat");
    assert.strictEqual(calls[0].init.headers.Authorization, undefined, "本地 Ollama 无密钥不应附带鉴权头");
    assert.strictEqual(result.text, "本地回答");
    assert.strictEqual(result.reasoning, "想一想");
    assert.strictEqual(result.finishReason, "stop");
    assert.deepStrictEqual(deltas, ["本地", "回答"]);
    assert.strictEqual(result.usage.input, 9);
    assert.strictEqual(result.usage.output, 4);
    const body = JSON.parse(calls[0].init.body);
    assert.strictEqual(body.stream, true);
    assert.strictEqual(body.model, "llama3.1");
  }

  // ---- 错误处理与中止 ----
  {
    const prefs = makePrefs();
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async () => ({ ok: false, status: 401, headers: { get: () => "application/json" }, text: async () => JSON.stringify({ error: { message: "Invalid API key" } }) }),
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const config = { provider: "openai", protocol: "openai", apiUrl: "https://api.openai.com/v1", apiKey: "bad", model: "gpt-4o-mini" };
    await assert.rejects(() => AIClient.chat(config, [{ role: "user", content: "hi" }], {}), /AI 接口返回 401：Invalid API key/);
    try { await AIClient.chat(config, [{ role: "user", content: "hi" }], {}); } catch (error) { assert.strictEqual(error.status, 401); }

    let abortCb = null;
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: (url, init) => new Promise((resolve, reject) => {
          init.signal?.addEventListener("abort", () => {
            const error = new Error("The operation was aborted");
            error.name = "AbortError";
            reject(error);
          });
        }),
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const pending = AIClient.chat(config, [{ role: "user", content: "hi" }], { stream: true, onDelta: () => {}, onController: (fn) => { abortCb = fn; } });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.strictEqual(typeof abortCb, "function", "应通过 onController 暴露中止函数");
    abortCb();
    await assert.rejects(() => pending, (error) => error.code === "ABORTED" && error.aborted === true);

    // 缺少模型/密钥时的明确提示
    await assert.rejects(() => AIClient.chat({ ...config, model: "" }, [{ role: "user", content: "hi" }], {}), /模型名称/);
    await assert.rejects(() => AIClient.chat({ ...config, apiKey: "" }, [{ role: "user", content: "hi" }], {}), /API 密钥/);
  }

  // ---- bootstrap.js 集成：模型档案运行时 + callAIChat 流式/非流式/无 fetch 回退 ----
  {
    const prefs = makePrefs();
    let httpCalls = [];
    let currentWin = null;
    const fetchCalls = [];
    const fakeWin = {
      fetch: async (url, init) => {
        fetchCalls.push({ url, init });
        const body = JSON.parse(init.body || "{}");
        if (url.includes("/messages")) {
          return jsonResponse({ content: [{ type: "text", text: "Anthropic 回答" }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 2 } });
        }
        if (Array.isArray(body.tools) && body.tools.length) {
          return jsonResponse({ choices: [{ message: { content: "", tool_calls: [{ id: "call_x", type: "function", function: { name: "paper_read", arguments: "{\"mode\":\"outline\"}" } }] }, finish_reason: "tool_calls" }] });
        }
        if (body.stream) {
          return streamResponse([
            "data: {\"choices\":[{\"delta\":{\"content\":\"流\"}}]}\n\n",
            "data: {\"choices\":[{\"delta\":{\"content\":\"式\"}}]}\n\n",
            "data: [DONE]\n\n"
          ]);
        }
        return jsonResponse({ choices: [{ message: { content: "非流式" } }] });
      },
      AbortController, TextDecoder, setTimeout, clearTimeout
    };
    currentWin = fakeWin;
    const Zotero = {
      Prefs: { get: prefs.get, set: prefs.set },
      getMainWindow: () => currentWin,
      HTTP: {
        request: async (method, url, options) => {
          httpCalls.push({ method, url, options, body: JSON.parse(options.body || "{}") });
          return { status: 200, responseText: JSON.stringify({ choices: [{ message: { content: "HTTP 回退回答" } }] }) };
        }
      },
      logError: () => {}
    };
    const context = {
      module: { exports: {} }, Zotero,
      Services: { scriptloader: { loadSubScript: (path, scope) => { if (String(path).endsWith("ai-client.js")) vm.runInNewContext(aiClientSource, scope); else throw new Error("unexpected subscript " + path); } } },
      URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math
    };
    vm.runInNewContext(bootstrapSource, context);
    const runtime = context.module.exports;

    assert.strictEqual(runtime.detectAIProviderFromUrl("https://api.anthropic.com/v1"), "anthropic");
    assert.ok(Array.isArray(runtime.getAIProviders()));
    // 初始为旧版单配置
    let profiles = runtime.getAIProfiles();
    assert.strictEqual(profiles.profiles.length, 1);
    // 保存两个档案并激活 Anthropic
    const saved = runtime.saveAIProfiles({
      activeId: "a1",
      profiles: [
        { id: "a1", name: "Claude", provider: "anthropic", protocol: "anthropic", apiUrl: "https://api.anthropic.com/v1", apiKey: "sk-ant", model: "claude-sonnet-4-5", reasoning: "low" },
        { id: "o1", name: "OpenAI", provider: "openai", protocol: "openai", apiUrl: "https://api.openai.com/v1", apiKey: "sk-o", model: "gpt-4o-mini" }
      ]
    });
    assert.strictEqual(saved.activeId, "a1");
    const cfg = runtime.getTranslateConfig();
    assert.strictEqual(cfg.provider, "anthropic");
    assert.strictEqual(cfg.protocol, "anthropic");
    assert.strictEqual(cfg.apiKey, "sk-ant");
    assert.strictEqual(cfg.reasoning, "low");
    assert.strictEqual(cfg.profileName, "Claude");
    assert.strictEqual(runtime.isTranslateConfigured(cfg), true);
    // 非 OpenAI 协议：callAIChat 流式（服务端返回 JSON，验证走模型层 fetch）
    const anthropicDeltas = [];
    const anthropicAnswer = await runtime.callAIChat(cfg, [{ role: "user", content: "你好" }], { stream: true, onDelta: (p) => anthropicDeltas.push(p) });
    assert.strictEqual(anthropicAnswer, "Anthropic 回答");
    assert.strictEqual(fetchCalls[fetchCalls.length - 1].url, "https://api.anthropic.com/v1/messages");
    // 非 OpenAI 协议：callTranslateAPI 也走模型层
    const translated = await runtime.callTranslateAPI(cfg, [{ role: "user", content: "translate" }]);
    assert.strictEqual(translated, "Anthropic 回答");
    // 切回 OpenAI 档案：流式 callAIChat 走 fetch 流，非流式 callTranslateAPI 仍走旧 Zotero.HTTP 路径
    runtime.saveAIProfiles({ activeId: "o1", profiles: saved.profiles });
    const openaiCfg = runtime.getTranslateConfig();
    assert.strictEqual(openaiCfg.protocol, "openai");
    const deltas = [];
    const streamed = await runtime.callAIChat(openaiCfg, [{ role: "user", content: "hi" }], { stream: true, onDelta: (p) => deltas.push(p) });
    assert.strictEqual(streamed, "流式");
    assert.deepStrictEqual(deltas, ["流", "式"]);
    assert.strictEqual(fetchCalls[fetchCalls.length - 1].url, "https://api.openai.com/v1/chat/completions");
    httpCalls = [];
    const legacy = await runtime.callTranslateAPI(openaiCfg, [{ role: "user", content: "hi" }]);
    assert.strictEqual(legacy, "HTTP 回退回答");
    assert.strictEqual(httpCalls.length, 1, "OpenAI 兼容非流式仍使用 Zotero.HTTP.request 旧路径");
    assert.strictEqual(httpCalls[0].url, "https://api.openai.com/v1/chat/completions");
    // 无 fetch 时 OpenAI 流式自动回退为旧路径整段返回
    currentWin = {};
    const fallbackDeltas = [];
    const fallbackText = await runtime.callAIChat(openaiCfg, [{ role: "user", content: "hi" }], { stream: true, onDelta: (p) => fallbackDeltas.push(p) });
    assert.strictEqual(fallbackText, "HTTP 回退回答");
    assert.deepStrictEqual(fallbackDeltas, ["HTTP 回退回答"]);
    assert.strictEqual(httpCalls.length, 2);

    // 工具定义与带工具调用结果的 callAIResult（OpenAI 兼容带 tools 时走模型层 fetch）
    const toolDefsNoWeb = runtime.buildAssistantAgentTools({});
    assert.ok(!toolDefsNoWeb.some((tool) => tool.name === "web_search"), "未配置网页搜索 Key 时应隐藏 web_search");
    assert.ok(!toolDefsNoWeb.some((tool) => tool.name === "web_read"), "未配置网页搜索 Key 时应隐藏 web_read");
    for (const name of ["list_collections", "obsidian_read", "obsidian_write"]) {
      assert.ok(toolDefsNoWeb.some((tool) => tool.name === name), "缺少新增工具 " + name);
    }
    prefs.set("remarks-column.ai.webSearchKey", "tvly-test-key");
    const toolDefs = runtime.buildAssistantAgentTools({});
    for (const name of ["paper_read", "library_search", "library_read", "list_collections", "reader_open", "obsidian_read", "obsidian_write", "web_search", "web_read", "note_write", "apply_tags", "update_metadata", "move_to_collection", "trash_items"]) {
      assert.ok(toolDefs.some((tool) => tool.name === name), "缺少工具 " + name);
    }
    prefs.set("remarks-column.ai.webSearchKey", "");
    assert.strictEqual(toolDefs.find((tool) => tool.name === "paper_read").risk, "read");
    assert.strictEqual(toolDefs.find((tool) => tool.name === "note_write").risk, "write");
    assert.strictEqual(toolDefs.find((tool) => tool.name === "trash_items").risk, "destructive");
    currentWin = fakeWin;
    const toolResult = await runtime.callAIResult(openaiCfg, [{ role: "user", content: "总结" }], {
      stream: false,
      tools: toolDefs.map((tool) => ({ name: tool.name, description: tool.description, parameters: tool.parameters }))
    });
    assert.strictEqual(toolResult.toolCalls.length, 1);
    assert.strictEqual(toolResult.toolCalls[0].name, "paper_read");
    assert.strictEqual(toolResult.toolCalls[0].arguments.mode, "outline");
    const sentToolBody = JSON.parse(fetchCalls[fetchCalls.length - 1].init.body);
    assert.strictEqual(sentToolBody.tools.length, toolDefs.length);
    assert.strictEqual(sentToolBody.stream, false);
  }

  // ---- 工具调用：四协议请求体转换、流式/非流式 tool_calls 解析 ----
  {
    const prefs = makePrefs();
    const TOOLS = [
      { name: "library_search", description: "搜索文献库", parameters: { type: "object", properties: { query: { type: "string", description: "关键词" }, limit: { type: "integer" } }, required: ["query"], additionalProperties: false } },
      { name: "paper_read", description: "读取论文", parameters: { type: "object", properties: { mode: { type: "string", enum: ["outline", "section"] } } } }
    ];
    const toolMessages = [
      { role: "system", content: "系统" },
      { role: "user", content: "帮我找文献" },
      { role: "assistant", content: "", toolCalls: [{ id: "call_1", name: "library_search", arguments: { query: "乡村性" } }] },
      { role: "tool", tool_call_id: "call_1", name: "library_search", content: "[{\"title\":\"论文A\"}]" }
    ];
    // OpenAI 兼容：tools 定义 + tool_calls / tool 消息
    const oaBody = AIClient.buildPayload("openai", { model: "m" }, toolMessages, { tools: TOOLS, toolChoice: "auto", stream: true });
    assert.strictEqual(oaBody.tools.length, 2);
    assert.strictEqual(oaBody.tools[0].type, "function");
    assert.strictEqual(oaBody.tools[0].function.name, "library_search");
    assert.strictEqual(oaBody.tools[0].function.parameters.required[0], "query");
    assert.strictEqual(oaBody.messages[1].role, "user");
    assert.strictEqual(oaBody.messages[2].role, "assistant");
    assert.strictEqual(oaBody.messages[2].tool_calls[0].id, "call_1");
    assert.strictEqual(oaBody.messages[2].tool_calls[0].function.name, "library_search");
    assert.deepStrictEqual(JSON.parse(oaBody.messages[2].tool_calls[0].function.arguments), { query: "乡村性" });
    assert.strictEqual(oaBody.messages[3].role, "tool");
    assert.strictEqual(oaBody.messages[3].tool_call_id, "call_1");
    assert.match(oaBody.messages[3].content, /论文A/);
    const oaNone = AIClient.buildPayload("openai", { model: "m" }, toolMessages, { tools: TOOLS, toolChoice: "none" });
    assert.strictEqual(oaNone.tools, undefined, "toolChoice=none 时不发送工具");
    assert.strictEqual(oaNone.tool_choice, undefined);
    const oaRequired = AIClient.buildPayload("openai", { model: "m" }, toolMessages, { tools: TOOLS, toolChoice: "required" });
    assert.strictEqual(oaRequired.tool_choice, "required");

    // Anthropic：tools → input_schema；tool_use / tool_result 块
    const anBody = AIClient.buildPayload("anthropic", { model: "claude" }, toolMessages, { tools: TOOLS, stream: true });
    assert.strictEqual(anBody.tools[0].name, "library_search");
    assert.ok(anBody.tools[0].input_schema.properties.query);
    assert.strictEqual(anBody.system, "系统");
    assert.strictEqual(anBody.messages[1].role, "assistant");
    assert.ok(Array.isArray(anBody.messages[1].content));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(anBody.messages[1].content)), [{ type: "tool_use", id: "call_1", name: "library_search", input: { query: "乡村性" } }]);
    assert.strictEqual(anBody.messages[2].role, "user");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(anBody.messages[2].content)), [{ type: "tool_result", tool_use_id: "call_1", content: "[{\"title\":\"论文A\"}]" }]);

    // Gemini：functionDeclarations（剥离 additionalProperties）；functionCall / functionResponse
    const gmBody = AIClient.buildPayload("gemini", { model: "gemini" }, toolMessages, { tools: TOOLS });
    assert.strictEqual(gmBody.tools[0].functionDeclarations[0].name, "library_search");
    assert.strictEqual(gmBody.tools[0].functionDeclarations[0].parameters.additionalProperties, undefined, "Gemini schema 不支持 additionalProperties");
    assert.strictEqual(gmBody.tools[0].functionDeclarations[0].parameters.properties.query.type, "string");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(gmBody.contents[1])), { role: "model", parts: [{ functionCall: { name: "library_search", args: { query: "乡村性" } } }] });
    assert.deepStrictEqual(JSON.parse(JSON.stringify(gmBody.contents[2])), { role: "user", parts: [{ functionResponse: { name: "library_search", response: { result: "[{\"title\":\"论文A\"}]" } } }] });

    // Ollama：tools + tool_calls / tool_name
    const olBody = AIClient.buildPayload("ollama", { model: "llama" }, toolMessages, { tools: TOOLS, stream: true });
    assert.strictEqual(olBody.tools[0].type, "function");
    assert.strictEqual(olBody.messages[2].tool_calls[0].function.name, "library_search");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(olBody.messages[2].tool_calls[0].function.arguments)), { query: "乡村性" });
    assert.strictEqual(olBody.messages[3].role, "tool");
    assert.strictEqual(olBody.messages[3].tool_name, "library_search");

    // OpenAI 流式 tool_calls 分片累积
    const streamCalls = [];
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async (url, init) => {
          streamCalls.push({ url, init });
          return streamResponse([
            "data: {\"choices\":[{\"delta\":{\"content\":\"先查一下。\"}}]}\n\n",
            "data: {\"choices\":[{\"delta\":{\"tool_calls\":[{\"index\":0,\"id\":\"call_a\",\"function\":{\"name\":\"library_search\",\"arguments\":\"{\\\"query\\\":\\\"乡\"}}]}}]}\n\n",
            "data: {\"choices\":[{\"delta\":{\"tool_calls\":[{\"index\":0,\"function\":{\"arguments\":\"村性\\\",\\\"limit\\\":3}\"}}]}}]}\n\n",
            "data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"tool_calls\"}]}\n\n",
            "data: [DONE]\n\n"
          ]);
        },
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const oaResult = await AIClient.chat({ provider: "openai", protocol: "openai", apiUrl: "https://api.example.com/v1", apiKey: "k", model: "m" }, toolMessages, { stream: true, tools: TOOLS, onDelta: () => {} });
    assert.strictEqual(oaResult.text, "先查一下。");
    assert.strictEqual(oaResult.finishReason, "tool_calls");
    assert.strictEqual(oaResult.toolCalls.length, 1);
    assert.strictEqual(oaResult.toolCalls[0].id, "call_a");
    assert.strictEqual(oaResult.toolCalls[0].name, "library_search");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(oaResult.toolCalls[0].arguments)), { query: "乡村性", limit: 3 });
    assert.strictEqual(JSON.parse(streamCalls[0].init.body).tools.length, 2);

    // Anthropic 流式 tool_use 解析
    const anStreamCalls = [];
    AIClient.setRuntime({
      Zotero: { Prefs: { get: prefs.get, set: prefs.set } },
      getWindow: () => ({
        fetch: async (url, init) => {
          anStreamCalls.push({ url, init });
          return streamResponse([
            "event: message_start\ndata: {\"type\":\"message_start\",\"message\":{\"usage\":{\"input_tokens\":20,\"output_tokens\":0}}}\n\n",
            "event: content_block_start\ndata: {\"type\":\"content_block_start\",\"index\":0,\"content_block\":{\"type\":\"tool_use\",\"id\":\"toolu_1\",\"name\":\"library_search\",\"input\":{}}}\n\n",
            "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"input_json_delta\",\"partial_json\":\"{\\\"query\\\":\"}}\n\n",
            "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"input_json_delta\",\"partial_json\":\"\\\"乡村性\\\"}\"}}\n\n",
            "event: content_block_stop\ndata: {\"type\":\"content_block_stop\",\"index\":0}\n\n",
            "event: message_delta\ndata: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"tool_use\"},\"usage\":{\"output_tokens\":12}}\n\n",
            "event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n"
          ]);
        },
        AbortController, TextDecoder, setTimeout, clearTimeout
      })
    });
    const anResult = await AIClient.chat({ provider: "anthropic", protocol: "anthropic", apiUrl: "https://api.anthropic.com/v1", apiKey: "sk-ant", model: "claude" }, toolMessages, { stream: true, tools: TOOLS });
    assert.strictEqual(anResult.finishReason, "tool_use");
    assert.strictEqual(anResult.toolCalls.length, 1);
    assert.strictEqual(anResult.toolCalls[0].id, "toolu_1");
    assert.strictEqual(anResult.toolCalls[0].name, "library_search");
    assert.deepStrictEqual(JSON.parse(JSON.stringify(anResult.toolCalls[0].arguments)), { query: "乡村性" });
    assert.strictEqual(anResult.usage.input, 20);
    assert.strictEqual(JSON.parse(anStreamCalls[0].init.body).tools.length, 2);

    // 非流式 tool_calls（OpenAI / Anthropic / Gemini / Ollama）
    const nonStreamCases = [
      {
        protocol: "openai", provider: "openai", response: { choices: [{ message: { content: "", tool_calls: [{ id: "c1", type: "function", function: { name: "library_search", arguments: "{\"query\":\"X\"}" } }] }, finish_reason: "tool_calls" }] },
        expect: (r) => { assert.strictEqual(r.toolCalls[0].id, "c1"); assert.strictEqual(r.toolCalls[0].arguments.query, "X"); }
      },
      {
        protocol: "anthropic", provider: "anthropic", response: { content: [{ type: "tool_use", id: "t1", name: "paper_read", input: { mode: "section", section: 2 } }], stop_reason: "tool_use" },
        expect: (r) => { assert.strictEqual(r.toolCalls[0].name, "paper_read"); assert.strictEqual(r.toolCalls[0].arguments.section, 2); }
      },
      {
        protocol: "gemini", provider: "gemini", response: { candidates: [{ content: { parts: [{ functionCall: { name: "library_search", args: { query: "Y" } } }] }, finishReason: "STOP" }] },
        expect: (r) => { assert.strictEqual(r.toolCalls[0].name, "library_search"); assert.strictEqual(r.toolCalls[0].arguments.query, "Y"); }
      },
      {
        protocol: "ollama", provider: "ollama", response: { message: { role: "assistant", content: "", tool_calls: [{ function: { name: "library_search", arguments: { query: "Z" } } }] }, done: true },
        expect: (r) => { assert.strictEqual(r.toolCalls[0].name, "library_search"); assert.strictEqual(r.toolCalls[0].arguments.query, "Z"); }
      }
    ];
    for (const testCase of nonStreamCases) {
      AIClient.setRuntime({ Zotero: { Prefs: { get: prefs.get, set: prefs.set } }, getWindow: () => ({ fetch: async () => jsonResponse(testCase.response), AbortController, TextDecoder, setTimeout, clearTimeout }) });
      const result = await AIClient.chat({ provider: testCase.provider, protocol: testCase.protocol, apiUrl: "https://api.example.com/v1", apiKey: "k", model: "m" }, toolMessages, { tools: TOOLS });
      assert.strictEqual(result.toolCalls.length, 1, `${testCase.protocol} 非流式应解析出 toolCalls`);
      testCase.expect(result);
    }
  }

  console.log("ai-client: profiles migration/mirroring, provider presets, protocol payloads/endpoints, OpenAI/Anthropic/Gemini/Ollama streaming, errors/abort and bootstrap callAIChat integration passed");
})().catch((error) => { console.error(error); process.exit(1); });
