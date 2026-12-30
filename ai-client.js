/* 万能插件 AI 模型层：多模型配置（模型档案）、多协议适配（OpenAI 兼容 / Anthropic / Gemini / Ollama）与流式输出。 */
var AIClient = (() => {
  "use strict";

  const PROFILES_PREF = "remarks-column.ai.profiles";
  const ACTIVE_PREF = "remarks-column.ai.active";
  const LEGACY_URL_PREF = "remarks-column.translate.apiUrl";
  const LEGACY_KEY_PREF = "remarks-column.translate.apiKey";
  const LEGACY_MODEL_PREF = "remarks-column.translate.model";
  const LEGACY_TARGET_PREF = "remarks-column.translate.target";
  const DEFAULT_API_URL = "https://api.openai.com/v1/chat/completions";
  const DEFAULT_MODEL = "gpt-4o-mini";
  const DEFAULT_TARGET = "简体中文";
  const SUPPORTED_PROTOCOLS = Object.freeze(["openai", "anthropic", "gemini", "ollama"]);
  const REASONING_LEVELS = Object.freeze(["", "low", "medium", "high"]);

  const PROVIDER_LIST = Object.freeze([
    Object.freeze({ id: "openai", label: "OpenAI", protocol: "openai", apiUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", hint: "OpenAI Chat Completions 兼容协议" }),
    Object.freeze({ id: "deepseek", label: "DeepSeek", protocol: "openai", apiUrl: "https://api.deepseek.com", model: "deepseek-chat", hint: "DeepSeek OpenAI 兼容接口；设置推理强度可开启思考" }),
    Object.freeze({ id: "opencode_go", label: "OpenCode Go", protocol: "openai", apiUrl: "https://opencode.ai/zen/go/v1", model: "deepseek-v4.1-flash", hint: "自动附带 OpenCode 会话头与专用 User-Agent" }),
    Object.freeze({ id: "anthropic", label: "Anthropic（Claude）", protocol: "anthropic", apiUrl: "https://api.anthropic.com/v1", model: "claude-sonnet-4-5", hint: "Anthropic Messages 协议，支持思考预算" }),
    Object.freeze({ id: "gemini", label: "Google Gemini", protocol: "gemini", apiUrl: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-flash", hint: "Gemini generateContent / 流式 SSE 接口" }),
    Object.freeze({ id: "qwen", label: "通义千问（DashScope 兼容）", protocol: "openai", apiUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus", hint: "OpenAI 兼容协议" }),
    Object.freeze({ id: "glm", label: "智谱 GLM（OpenAI 兼容）", protocol: "openai", apiUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4.5", hint: "OpenAI 兼容协议" }),
    Object.freeze({ id: "kimi", label: "Kimi / Moonshot（OpenAI 兼容）", protocol: "openai", apiUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k", hint: "OpenAI 兼容协议" }),
    Object.freeze({ id: "siliconflow", label: "SiliconFlow（OpenAI 兼容）", protocol: "openai", apiUrl: "https://api.siliconflow.cn/v1", model: "", hint: "填写 SiliconFlow 模型 ID" }),
    Object.freeze({ id: "ollama", label: "Ollama（本地）", protocol: "ollama", apiUrl: "http://localhost:11434", model: "llama3.1", hint: "本地 Ollama /api/chat，可留空 API 密钥" }),
    Object.freeze({ id: "custom", label: "自定义 OpenAI 兼容", protocol: "openai", apiUrl: "", model: "", hint: "填写完整的 API 地址（Base URL 或 /chat/completions）" })
  ]);

  let runtime = null;

  function setRuntime(value) { runtime = value || {}; }
  function zotero() { return runtime?.Zotero || null; }

  function prefGet(name, fallback) {
    try {
      const value = zotero()?.Prefs?.get?.(name);
      return value === undefined || value === null ? fallback : value;
    } catch (_) { return fallback; }
  }
  function prefSet(name, value) {
    try { zotero()?.Prefs?.set?.(name, value); } catch (_) { /* 偏好不可写时忽略。 */ }
  }

  function singleLine(value) {
    return String(value ?? "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function trimSlash(value) { return String(value ?? "").trim().replace(/\/+$/, ""); }

  function normalizeNumberText(value, min, max) {
    if (value === undefined || value === null || String(value).trim() === "") return "";
    const num = Number(value);
    if (!Number.isFinite(num)) return "";
    return String(Math.min(max, Math.max(min, num)));
  }
  function normalizeIntText(value, max) {
    if (value === undefined || value === null || String(value).trim() === "") return "";
    const num = Math.round(Number(value));
    if (!Number.isFinite(num) || num <= 0) return "";
    return String(Math.min(max, num));
  }
  function numberOrNull(value) {
    if (value === undefined || value === null || String(value).trim() === "") return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  }
  function intOrNull(value) {
    if (value === undefined || value === null || String(value).trim() === "") return null;
    const num = Math.round(Number(value));
    return Number.isFinite(num) && num > 0 ? num : null;
  }

  function getProviders() {
    return PROVIDER_LIST.map((provider) => ({ ...provider }));
  }
  function getProvider(id) {
    const key = singleLine(id);
    return PROVIDER_LIST.find((provider) => provider.id === key) || PROVIDER_LIST[PROVIDER_LIST.length - 1];
  }
  function normalizeProvider(id) {
    const key = singleLine(id);
    return PROVIDER_LIST.some((provider) => provider.id === key) ? key : "custom";
  }
  function protocolForProvider(id) {
    return getProvider(id).protocol;
  }
  function detectProvider(url) {
    let host = "";
    try { host = new URL(String(url || "").trim()).hostname.toLowerCase(); } catch (_) { return "custom"; }
    if (!host) return "custom";
    if (host === "opencode.ai" || host.endsWith(".opencode.ai")) return "opencode_go";
    if (host.includes("anthropic.com")) return "anthropic";
    if (host.includes("generativelanguage.googleapis.com")) return "gemini";
    if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return "ollama";
    if (host.includes("deepseek.com")) return "deepseek";
    if (host.includes("dashscope") || host.includes("aliyuncs.com")) return "qwen";
    if (host.includes("bigmodel.cn")) return "glm";
    if (host.includes("moonshot")) return "kimi";
    if (host.includes("siliconflow")) return "siliconflow";
    if (host.includes("openai.com")) return "openai";
    return "custom";
  }
  function protocolOf(config) {
    const explicit = singleLine(config?.protocol);
    if (SUPPORTED_PROTOCOLS.includes(explicit)) return explicit;
    const provider = singleLine(config?.provider);
    if (provider) {
      const protocol = protocolForProvider(provider);
      if (SUPPORTED_PROTOCOLS.includes(protocol)) return protocol;
    }
    return protocolForProvider(detectProvider(config?.apiUrl));
  }

  function normalizeProfile(input = {}, index = 0) {
    const providerId = normalizeProvider(input.provider || detectProvider(input.apiUrl));
    const preset = getProvider(providerId);
    const protocol = SUPPORTED_PROTOCOLS.includes(singleLine(input.protocol)) ? singleLine(input.protocol) : preset.protocol;
    const reasoning = singleLine(input.reasoning);
    return {
      id: singleLine(input.id) || `profile-${index + 1}`,
      name: singleLine(input.name).slice(0, 60) || preset.label || `配置 ${index + 1}`,
      provider: providerId,
      protocol,
      apiUrl: trimSlash(input.apiUrl) || preset.apiUrl || "",
      apiKey: String(input.apiKey ?? "").trim(),
      model: singleLine(input.model) || preset.model || "",
      temperature: normalizeNumberText(input.temperature, 0, 2),
      maxTokens: normalizeIntText(input.maxTokens, 200000),
      reasoning: REASONING_LEVELS.includes(reasoning) ? reasoning : ""
    };
  }
  function cloneProfile(profile) { return { ...profile }; }
  function cloneStore(store) {
    return { activeId: store.activeId, profiles: store.profiles.map(cloneProfile) };
  }

  function readStoredProfiles() {
    const raw = prefGet(PROFILES_PREF, "");
    if (!raw) return null;
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      const list = Array.isArray(parsed) ? parsed : parsed?.profiles;
      if (Array.isArray(list) && list.length) return list.map((item, index) => normalizeProfile(item, index));
    } catch (_) { /* 配置损坏时回退到旧版单配置。 */ }
    return null;
  }
  function readActiveMeta() {
    const raw = prefGet(ACTIVE_PREF, "");
    if (!raw) return {};
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) { return {}; }
  }
  function legacyProfile() {
    const apiUrl = trimSlash(prefGet(LEGACY_URL_PREF, DEFAULT_API_URL)) || DEFAULT_API_URL;
    const provider = detectProvider(apiUrl);
    const preset = getProvider(provider);
    return normalizeProfile({
      id: "default",
      name: "默认配置",
      provider,
      protocol: preset.protocol,
      apiUrl,
      apiKey: String(prefGet(LEGACY_KEY_PREF, "") || ""),
      model: singleLine(prefGet(LEGACY_MODEL_PREF, DEFAULT_MODEL)) || DEFAULT_MODEL
    }, 0);
  }

  /** 读取全部模型配置（模型档案）。旧版单一 translate.* 偏好自动迁移为“默认配置”。 */
  function getStore() {
    let profiles = readStoredProfiles();
    const meta = readActiveMeta();
    if (!profiles) {
      const legacy = legacyProfile();
      return { activeId: legacy.id, profiles: [legacy] };
    }
    let activeId = singleLine(meta.id);
    if (!profiles.some((profile) => profile.id === activeId)) activeId = profiles[0].id;
    return cloneStore({ activeId, profiles });
  }

  /** 保存模型配置，并把当前激活配置同步回旧版 translate.* 偏好与激活元数据。 */
  function saveStore(input = {}) {
    const source = Array.isArray(input.profiles) ? input.profiles : [];
    const profiles = source.length ? source.map((item, index) => normalizeProfile(item, index)) : [legacyProfile()];
    const usedIds = new Set();
    profiles.forEach((profile, index) => {
      let id = profile.id;
      if (!id || usedIds.has(id)) {
        let suffix = 2;
        id = `profile-${index + 1}`;
        while (usedIds.has(id)) id = `profile-${index + 1}-${suffix++}`;
        profile.id = id;
      }
      usedIds.add(id);
    });
    let activeId = singleLine(input.activeId);
    if (!profiles.some((profile) => profile.id === activeId)) activeId = profiles[0].id;
    const active = profiles.find((profile) => profile.id === activeId) || profiles[0];
    prefSet(PROFILES_PREF, JSON.stringify(profiles));
    prefSet(LEGACY_URL_PREF, active.apiUrl || DEFAULT_API_URL);
    prefSet(LEGACY_KEY_PREF, active.apiKey || "");
    prefSet(LEGACY_MODEL_PREF, active.model || DEFAULT_MODEL);
    prefSet(ACTIVE_PREF, JSON.stringify({
      id: active.id, name: active.name, provider: active.provider, protocol: active.protocol,
      reasoning: active.reasoning, temperature: active.temperature, maxTokens: active.maxTokens
    }));
    return cloneStore({ activeId, profiles });
  }

  function getActiveConfig() {
    const store = getStore();
    const active = store.profiles.find((profile) => profile.id === store.activeId) || store.profiles[0];
    return { ...active, target: singleLine(prefGet(LEGACY_TARGET_PREF, DEFAULT_TARGET)) || DEFAULT_TARGET };
  }

  function defaultOpenAIUrl(base) {
    const value = trimSlash(base);
    if (!value) return DEFAULT_API_URL;
    if (/\/chat\/completions$/i.test(value)) return value;
    return `${value}/chat/completions`;
  }
  function resolveEndpoint(config, options = {}) {
    const protocol = protocolOf(config);
    const model = singleLine(config?.model);
    const raw = trimSlash(config?.apiUrl);
    if (protocol === "openai") {
      let base = raw || DEFAULT_API_URL;
      if (typeof runtime?.hooks?.resolveOpenAIUrl === "function") {
        try { return runtime.hooks.resolveOpenAIUrl(base); } catch (_) { /* 回退默认补全。 */ }
      }
      return defaultOpenAIUrl(base);
    }
    if (protocol === "anthropic") {
      const base = raw || "https://api.anthropic.com/v1";
      if (/\/messages$/i.test(base)) return base;
      if (/\/v\d+(?:\.\d+)?$/i.test(base)) return `${base}/messages`;
      return `${base}/v1/messages`;
    }
    if (protocol === "gemini") {
      let base = raw || "https://generativelanguage.googleapis.com/v1beta";
      if (!/\/v\d+(?:beta|alpha)?$/i.test(base)) base = `${base}/v1beta`;
      return `${base}/models/${encodeURIComponent(model)}:${options.stream ? "streamGenerateContent?alt=sse" : "generateContent"}`;
    }
    if (protocol === "ollama") {
      const base = raw || "http://localhost:11434";
      return /\/api\/chat$/i.test(base) ? base : `${base}/api/chat`;
    }
    return defaultOpenAIUrl(raw || DEFAULT_API_URL);
  }

  function buildHeaders(config, url, options = {}) {
    const protocol = protocolOf(config);
    const key = String(config?.apiKey || "").trim();
    if (protocol === "openai") {
      if (typeof runtime?.hooks?.buildOpenAIHeaders === "function") {
        try { return runtime.hooks.buildOpenAIHeaders({ ...config, apiKey: key }, url, options); } catch (_) { /* 回退通用头。 */ }
      }
      const headers = { "Content-Type": "application/json" };
      if (key) headers.Authorization = `Bearer ${key}`;
      return headers;
    }
    if (protocol === "anthropic") {
      return { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" };
    }
    if (protocol === "gemini") {
      const headers = { "Content-Type": "application/json" };
      if (key) headers["x-goog-api-key"] = key;
      return headers;
    }
    if (protocol === "ollama") {
      const headers = { "Content-Type": "application/json" };
      if (key) headers.Authorization = `Bearer ${key}`;
      return headers;
    }
    return { "Content-Type": "application/json" };
  }

  function contentToText(value) {
    if (typeof value === "string") return value;
    if (Array.isArray(value)) {
      return value.map((part) => {
        if (typeof part === "string") return part;
        if (typeof part?.text === "string") return part.text;
        if (typeof part?.content === "string") return part.content;
        return "";
      }).join("");
    }
    return value === undefined || value === null ? "" : String(value);
  }

  function normalizeUsage(usage) {
    if (!usage || typeof usage !== "object") return null;
    const input = Number(usage.prompt_tokens ?? usage.input_tokens ?? usage.promptTokenCount ?? usage.prompt_eval_count ?? 0) || 0;
    const output = Number(usage.completion_tokens ?? usage.output_tokens ?? usage.candidatesTokenCount ?? usage.eval_count ?? 0) || 0;
    if (!input && !output) return null;
    return { input, output, total: input + output };
  }

  function safeCall(fn, value) {
    if (typeof fn !== "function") return;
    try { fn(value); } catch (_) { /* 回调异常不影响流读取。 */ }
  }

  function extractErrorDetail(parsed, rawText) {
    if (parsed && typeof parsed === "object") {
      const err = parsed.error;
      if (typeof err === "string" && err.trim()) return singleLine(err);
      if (err && typeof err === "object") {
        const message = singleLine(err.message || err.msg || err.detail || "");
        if (message) return message;
      }
      const message = singleLine(parsed.message || parsed.msg || parsed.detail || "");
      if (message) return message;
    }
    return singleLine(String(rawText || "")).slice(0, 200);
  }
  function makeApiError(protocol, detail, status) {
    const message = typeof detail === "string" ? singleLine(detail) : extractErrorDetail(detail, "");
    const label = protocol === "anthropic" ? "Anthropic" : protocol === "gemini" ? "Gemini" : protocol === "ollama" ? "Ollama" : "AI";
    const error = new Error(`${label} 接口返回错误${status ? ` ${status}` : ""}：${message || "请检查 API 地址、密钥和模型"}`);
    error.status = status || 0;
    return error;
  }
  function makeHttpError(protocol, status, rawText) {
    let parsed = null;
    try { parsed = rawText ? JSON.parse(rawText) : null; } catch (_) { parsed = null; }
    const detail = extractErrorDetail(parsed, rawText);
    const error = new Error(`AI 接口返回 ${status || "错误"}：${detail || "请检查 API 地址、密钥和模型"}`);
    error.status = status || 0;
    error.responseText = rawText;
    return error;
  }

  function isAbortError(error) {
    if (!error) return false;
    if (error.name === "AbortError" || error.code === 20) return true;
    return /aborted|abort|cancelled|canceled|NS_BINDING_ABORTED|已停止生成/i.test(String(error.message || error));
  }
  function abortedError() {
    const error = new Error("已停止生成");
    error.aborted = true;
    error.code = "ABORTED";
    return error;
  }

  function getHost() {
    let win = null;
    try { win = typeof runtime?.getWindow === "function" ? runtime.getWindow() : null; } catch (_) { win = null; }
    const root = typeof globalThis !== "undefined" ? globalThis : null;
    const fetchImpl = (win && typeof win.fetch === "function")
      ? win.fetch.bind(win)
      : (root && typeof root.fetch === "function" ? root.fetch.bind(root) : (typeof fetch === "function" ? fetch : null));
    const AbortControllerCtor = (win && typeof win.AbortController === "function")
      ? win.AbortController
      : (typeof AbortController !== "undefined" ? AbortController : null);
    const TextDecoderCtor = (win && typeof win.TextDecoder === "function")
      ? win.TextDecoder
      : (typeof TextDecoder !== "undefined" ? TextDecoder : null);
    const setTimeoutFn = win && typeof win.setTimeout === "function"
      ? win.setTimeout.bind(win)
      : (typeof setTimeout === "function" ? setTimeout : null);
    const clearTimeoutFn = win && typeof win.clearTimeout === "function"
      ? win.clearTimeout.bind(win)
      : (typeof clearTimeout === "function" ? clearTimeout : null);
    return { fetch: fetchImpl, AbortController: AbortControllerCtor, TextDecoder: TextDecoderCtor, setTimeout: setTimeoutFn, clearTimeout: clearTimeoutFn };
  }

  function normalizeTools(options) {
    if (options?.toolChoice === "none") return [];
    const tools = Array.isArray(options?.tools) ? options.tools : [];
    return tools.map((tool) => ({
      name: singleLine(tool?.name || tool?.function?.name),
      description: String(tool?.description ?? tool?.function?.description ?? ""),
      parameters: tool?.parameters || tool?.function?.parameters || { type: "object", properties: {} }
    })).filter((tool) => tool.name);
  }
  function parseArgsObject(raw) {
    if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
    if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : { value: parsed };
      } catch (_) { return { _raw: raw }; }
    }
    return {};
  }
  function makeToolCallId() { return `call_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`; }
  function toolCallsOf(message) {
    const source = Array.isArray(message) ? message : (message?.toolCalls || message?.tool_calls);
    if (!Array.isArray(source)) return [];
    return source.map((call, index) => {
      const fn = call?.function || call || {};
      return {
        id: singleLine(call?.id) || makeToolCallId(),
        name: singleLine(fn.name || call?.name),
        arguments: parseArgsObject(call?.arguments ?? fn.arguments ?? {})
      };
    }).filter((call) => call.name);
  }
  function sanitizeGeminiSchema(schema) {
    if (!schema || typeof schema !== "object") return { type: "object", properties: {} };
    if (Array.isArray(schema)) return schema.map(sanitizeGeminiSchema);
    const output = {};
    for (const key of ["type", "description", "enum", "nullable", "format"]) {
      if (schema[key] !== undefined) output[key] = schema[key];
    }
    if (schema.items) output.items = sanitizeGeminiSchema(schema.items);
    if (schema.properties && typeof schema.properties === "object") {
      output.properties = {};
      for (const [name, value] of Object.entries(schema.properties)) output.properties[name] = sanitizeGeminiSchema(value);
    }
    if (Array.isArray(schema.required)) output.required = schema.required;
    if (!output.type && output.properties) output.type = "object";
    if (output.type === "array" && !output.items) output.items = { type: "string" };
    return output;
  }
  function buildOpenAIMessages(messages) {
    return (Array.isArray(messages) ? messages : []).map((message) => {
      const role = singleLine(message?.role).toLowerCase();
      if (role === "tool") {
        return { role: "tool", tool_call_id: singleLine(message?.tool_call_id || message?.toolCallId || message?.id), content: contentToText(message?.content) };
      }
      const toolCalls = toolCallsOf(message);
      if ((role === "assistant" || role === "model") && toolCalls.length) {
        return {
          role: "assistant",
          content: contentToText(message?.content) || "",
          tool_calls: toolCalls.map((call) => ({ id: call.id, type: "function", function: { name: call.name, arguments: JSON.stringify(call.arguments || {}) } }))
        };
      }
      const outRole = (role === "system" || role === "developer") ? "system" : (role === "assistant" || role === "model") ? "assistant" : "user";
      return { role: outRole, content: contentToText(message?.content) };
    });
  }
  function buildAnthropicMessages(messages) {
    const systemParts = [];
    const turns = [];
    const pushBlocks = (role, blocks) => {
      if (!blocks.length) return;
      if (turns.length && turns[turns.length - 1].role === role) turns[turns.length - 1].content.push(...blocks);
      else turns.push({ role, content: [...blocks] });
    };
    for (const message of Array.isArray(messages) ? messages : []) {
      const role = singleLine(message?.role).toLowerCase();
      const content = contentToText(message?.content);
      if (role === "system" || role === "developer") { if (content.trim()) systemParts.push(content); continue; }
      if (role === "tool") {
        pushBlocks("user", [{ type: "tool_result", tool_use_id: singleLine(message?.tool_call_id || message?.toolCallId || message?.id), content: content || "（空）" }]);
        continue;
      }
      const toolCalls = toolCallsOf(message);
      if ((role === "assistant" || role === "model") && toolCalls.length) {
        const blocks = [];
        if (content.trim()) blocks.push({ type: "text", text: content });
        for (const call of toolCalls) blocks.push({ type: "tool_use", id: call.id, name: call.name, input: call.arguments || {} });
        pushBlocks("assistant", blocks);
        continue;
      }
      pushBlocks(role === "assistant" || role === "model" ? "assistant" : "user", [{ type: "text", text: content }]);
    }
    const normalized = turns.map((turn) => {
      const onlyText = turn.content.every((block) => block.type === "text");
      return { role: turn.role, content: onlyText ? turn.content.map((block) => block.text).join("\n\n") : turn.content };
    });
    return { systemParts, turns: normalized };
  }
  function buildGeminiContents(messages) {
    const systemParts = [];
    const contents = [];
    const pushParts = (role, parts) => {
      if (!parts.length) return;
      if (contents.length && contents[contents.length - 1].role === role) {
        const prev = contents[contents.length - 1].parts;
        const last = prev[prev.length - 1];
        if (parts.length === 1 && parts[0].text !== undefined && last && last.text !== undefined && !last.functionCall && !last.functionResponse) {
          last.text += `\n\n${parts[0].text}`;
          return;
        }
        prev.push(...parts);
        return;
      }
      contents.push({ role, parts: [...parts] });
    };
    for (const message of Array.isArray(messages) ? messages : []) {
      const role = singleLine(message?.role).toLowerCase();
      const content = contentToText(message?.content);
      if (role === "system" || role === "developer") { if (content.trim()) systemParts.push(content); continue; }
      if (role === "tool") {
        const name = singleLine(message?.name || message?.toolName || "tool");
        pushParts("user", [{ functionResponse: { name, response: { result: content } } }]);
        continue;
      }
      const toolCalls = toolCallsOf(message);
      if ((role === "assistant" || role === "model") && toolCalls.length) {
        const parts = [];
        if (content.trim()) parts.push({ text: content });
        for (const call of toolCalls) parts.push({ functionCall: { name: call.name, args: call.arguments || {} } });
        pushParts("model", parts);
        continue;
      }
      pushParts(role === "assistant" || role === "model" ? "model" : "user", [{ text: content }]);
    }
    return { systemParts, contents };
  }
  function buildOllamaMessages(messages) {
    return (Array.isArray(messages) ? messages : []).map((message) => {
      const role = singleLine(message?.role).toLowerCase();
      if (role === "tool") return { role: "tool", content: contentToText(message?.content), tool_name: singleLine(message?.name || message?.toolName) };
      const toolCalls = toolCallsOf(message);
      if ((role === "assistant" || role === "model") && toolCalls.length) {
        return {
          role: "assistant",
          content: contentToText(message?.content) || "",
          tool_calls: toolCalls.map((call) => ({ function: { name: call.name, arguments: call.arguments || {} } }))
        };
      }
      const outRole = (role === "system" || role === "developer") ? "system" : (role === "assistant" || role === "model") ? "assistant" : "user";
      return { role: outRole, content: contentToText(message?.content) };
    });
  }

  function buildPayload(protocol, config, messages, options) {
    const stream = Boolean(options.stream);
    const temperature = numberOrNull(options.temperature ?? config?.temperature);
    const maxTokens = intOrNull(options.maxTokens ?? config?.maxTokens);
    const reasoning = singleLine(options.reasoning ?? config?.reasoning);
    const tools = normalizeTools(options);
    if (protocol === "anthropic") {
      const { systemParts, turns } = buildAnthropicMessages(messages);
      if (!turns.length) turns.push({ role: "user", content: "" });
      if (turns[0].role !== "user") turns.unshift({ role: "user", content: "（继续）" });
      let maxOut = maxTokens || 4096;
      const body = { model: singleLine(config?.model), max_tokens: maxOut, messages: turns, stream };
      if (systemParts.length) body.system = systemParts.join("\n\n");
      if (tools.length) {
        body.tools = tools.map((tool) => ({ name: tool.name, description: tool.description, input_schema: tool.parameters }));
        if (options?.toolChoice === "required") body.tool_choice = { type: "any" };
      }
      if (reasoning) {
        const budget = { low: 1024, medium: 4096, high: 8192 }[reasoning];
        if (budget) {
          if (maxOut <= budget) { maxOut = budget + 1024; body.max_tokens = maxOut; }
          body.thinking = { type: "enabled", budget_tokens: budget };
        }
      } else if (temperature !== null) {
        body.temperature = Math.min(1, Math.max(0, temperature));
      }
      return body;
    }
    if (protocol === "gemini") {
      const { systemParts, contents } = buildGeminiContents(messages);
      const body = {
        contents: contents.length ? contents : [{ role: "user", parts: [{ text: "" }] }]
      };
      if (systemParts.length) body.systemInstruction = { parts: systemParts.map((text) => ({ text })) };
      if (tools.length) {
        body.tools = [{ functionDeclarations: tools.map((tool) => ({ name: tool.name, description: tool.description, parameters: sanitizeGeminiSchema(tool.parameters) })) }];
        if (options?.toolChoice === "required") body.toolConfig = { functionCallingConfig: { mode: "ANY" } };
      }
      const generationConfig = {};
      if (temperature !== null) generationConfig.temperature = temperature;
      if (maxTokens) generationConfig.maxOutputTokens = maxTokens;
      if (reasoning) {
        const budget = { low: 1024, medium: 4096, high: 8192 }[reasoning];
        if (budget) generationConfig.thinkingConfig = { thinkingBudget: budget };
      }
      if (Object.keys(generationConfig).length) body.generationConfig = generationConfig;
      return body;
    }
    if (protocol === "ollama") {
      const body = { model: singleLine(config?.model), messages: buildOllamaMessages(messages), stream };
      if (tools.length) body.tools = tools.map((tool) => ({ type: "function", function: { name: tool.name, description: tool.description, parameters: tool.parameters } }));
      if (reasoning) body.think = true;
      const optionsObj = {};
      if (temperature !== null) optionsObj.temperature = temperature;
      if (maxTokens) optionsObj.num_predict = maxTokens;
      if (Object.keys(optionsObj).length) body.options = optionsObj;
      return body;
    }
    // OpenAI Chat Completions 兼容
    const modelName = singleLine(config?.model);
    const body = { model: modelName, messages: buildOpenAIMessages(messages), stream };
    if (tools.length) {
      body.tools = tools.map((tool) => ({ type: "function", function: { name: tool.name, description: tool.description, parameters: tool.parameters } }));
      if (options?.toolChoice === "required") body.tool_choice = "required";
    }
    const host = (() => { try { return new URL(String(config?.apiUrl || "")).hostname.toLowerCase(); } catch (_) { return ""; } })();
    const isOpenAIReasoning = Boolean(reasoning) && !host.includes("deepseek.com")
      && (host === "api.openai.com" || /^(?:o1|o3|o4|gpt-5)(?:[-_.]|$)/i.test(modelName));
    if (temperature !== null && !isOpenAIReasoning) body.temperature = temperature;
    if (maxTokens) {
      if (isOpenAIReasoning) body.max_completion_tokens = maxTokens;
      else body.max_tokens = maxTokens;
    }
    if (reasoning) {
      if (host.includes("deepseek.com")) body.thinking = { type: "enabled" };
      else body.reasoning_effort = reasoning;
    }
    return body;
  }

  function extractNonStream(protocol, data, options = {}) {
    let text = "";
    let reasoning = "";
    let usage = normalizeUsage(data?.usage);
    let finishReason = "";
    let toolCalls = [];
    if (protocol === "anthropic") {
      for (const block of Array.isArray(data?.content) ? data.content : []) {
        if (block?.type === "text") text += String(block.text || "");
        else if (block?.type === "thinking") reasoning += String(block.thinking || "");
        else if (block?.type === "tool_use") toolCalls.push({ id: singleLine(block.id) || makeToolCallId(), name: singleLine(block.name), arguments: parseArgsObject(block.input) });
      }
      toolCalls = toolCalls.filter((call) => call.name);
      finishReason = singleLine(data?.stop_reason);
    } else if (protocol === "gemini") {
      const candidate = data?.candidates?.[0];
      for (const part of Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []) {
        if (part?.functionCall) {
          const call = part.functionCall;
          if (singleLine(call.name)) toolCalls.push({ id: singleLine(call.id) || makeToolCallId(), name: singleLine(call.name), arguments: parseArgsObject(call.args) });
        } else if (part?.thought === true) reasoning += String(part.text || "");
        else if (part?.text !== undefined) text += String(part.text || "");
      }
      finishReason = singleLine(candidate?.finishReason);
      usage = normalizeUsage(data?.usageMetadata);
      if (!candidate && (data?.promptFeedback?.blockReason || data?.error)) {
        throw makeApiError("gemini", data?.error || `请求被拦截（${data.promptFeedback.blockReason}）`, 0);
      }
    } else if (protocol === "ollama") {
      text = String(data?.message?.content || data?.response || "");
      reasoning = String(data?.message?.thinking || "");
      finishReason = singleLine(data?.done_reason);
      usage = normalizeUsage({ prompt_eval_count: data?.prompt_eval_count, eval_count: data?.eval_count });
      toolCalls = toolCallsOf(data?.message?.tool_calls || []);
    } else {
      const choice = data?.choices?.[0];
      text = contentToText(choice?.message?.content ?? choice?.text);
      const message = choice?.message || {};
      reasoning = contentToText(message.reasoning_content ?? message.reasoning ?? message.thinking);
      finishReason = singleLine(choice?.finish_reason);
      toolCalls = toolCallsOf(message.tool_calls || []);
    }
    if (reasoning) safeCall(options.onReasoning, reasoning);
    return { text, reasoning, usage, finishReason, toolCalls, raw: data };
  }

  function parseSSEBlock(block) {
    let event = "";
    const dataLines = [];
    for (const line of String(block || "").split("\n")) {
      if (!line || line.startsWith(":")) continue;
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
    }
    if (!event && !dataLines.length) return null;
    return { event, data: dataLines.join("\n") };
  }

  async function readEvents(body, host, separatorMode, onEvent, onActivity) {
    const reader = body.getReader();
    const Decoder = host.TextDecoder;
    const decoder = Decoder ? new Decoder("utf-8") : null;
    let buffer = "";
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (typeof onActivity === "function") onActivity();
        buffer += decoder ? decoder.decode(value, { stream: true }) : String(value);
        if (separatorMode === "sse") {
          buffer = buffer.replace(/\r\n/g, "\n");
          let index;
          while ((index = buffer.indexOf("\n\n")) >= 0) {
            const block = buffer.slice(0, index);
            buffer = buffer.slice(index + 2);
            const parsed = parseSSEBlock(block);
            if (parsed) { const keepGoing = onEvent(parsed.event, parsed.data); if (keepGoing === false) return; }
          }
        } else {
          let index;
          while ((index = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, index).replace(/\r$/, "");
            buffer = buffer.slice(index + 1);
            if (line.trim()) { const keepGoing = onEvent("message", line); if (keepGoing === false) return; }
          }
        }
      }
      if (decoder) buffer += decoder.decode();
      if (separatorMode === "sse") {
        if (buffer.trim()) { const parsed = parseSSEBlock(buffer.replace(/\r\n/g, "\n")); if (parsed) onEvent(parsed.event, parsed.data); }
      } else if (buffer.trim()) {
        onEvent("message", buffer.trim());
      }
    } finally {
      try { reader.releaseLock?.(); } catch (_) { /* 忽略。 */ }
    }
  }

  async function consumeStream(protocol, body, config, options, host, onActivity) {
    let text = "";
    let reasoning = "";
    let usage = null;
    let finishReason = "";
    const appendText = (piece) => {
      if (!piece) return;
      text += piece;
      safeCall(options.onDelta, piece);
    };
    const appendReasoning = (piece) => {
      if (!piece) return;
      reasoning += piece;
      safeCall(options.onReasoning, piece);
    };
    if (protocol === "ollama") {
      const toolCalls = [];
      await readEvents(body, host, "ndjson", (event, line) => {
        let json;
        try { json = JSON.parse(line); } catch (_) { return; }
        if (json.error) throw makeApiError("ollama", json.error, 0);
        appendReasoning(String(json?.message?.thinking || ""));
        appendText(String(json?.message?.content || json?.response || ""));
        if (Array.isArray(json?.message?.tool_calls)) toolCalls.push(...toolCallsOf(json.message.tool_calls));
        if (json.done) {
          finishReason = singleLine(json.done_reason);
          usage = normalizeUsage({ prompt_eval_count: json.prompt_eval_count, eval_count: json.eval_count });
        }
      }, onActivity);
      return { text, reasoning, usage, finishReason, toolCalls };
    }
    const openaiToolAcc = new Map();
    const anthropicToolBlocks = new Map();
    const geminiToolCalls = [];
    await readEvents(body, host, "sse", (event, data) => {
      if (!data) return;
      if (data.trim() === "[DONE]") return false;
      let json;
      try { json = JSON.parse(data); } catch (_) {
        // Gemini SSE 可能一条 data 里出现多行 JSON，逐行解析。
        for (const line of data.split("\n")) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === "[DONE]") continue;
          try { const part = JSON.parse(trimmed); const keep = handleParsed(part, event); if (keep === false) return false; } catch (_) { /* 忽略非 JSON 行。 */ }
        }
        return;
      }
      return handleParsed(json, event);
    }, onActivity);
    function handleParsed(json, event) {
      if (!json || typeof json !== "object") return;
      if (protocol === "anthropic") {
        const type = json.type || event;
        if (type === "error") throw makeApiError("anthropic", json.error || json, 0);
        if (type === "message_start") {
          const u = normalizeUsage(json.message?.usage);
          if (u) usage = { ...(usage || {}), ...u };
          return;
        }
        if (type === "content_block_start") {
          const block = json.content_block || {};
          if (block.type === "tool_use") {
            const index = Number.isInteger(json.index) ? json.index : anthropicToolBlocks.size;
            anthropicToolBlocks.set(index, { id: singleLine(block.id) || makeToolCallId(), name: singleLine(block.name), jsonText: "" });
          }
          return;
        }
        if (type === "content_block_delta") {
          const delta = json.delta || {};
          if (delta.type === "text_delta") appendText(String(delta.text || ""));
          else if (delta.type === "thinking_delta") appendReasoning(String(delta.thinking || ""));
          else if (delta.type === "input_json_delta") {
            const index = Number.isInteger(json.index) ? json.index : 0;
            const block = anthropicToolBlocks.get(index);
            if (block) block.jsonText += String(delta.partial_json || "");
          }
          return;
        }
        if (type === "message_delta") {
          if (json.delta?.stop_reason) finishReason = singleLine(json.delta.stop_reason);
          const rawUsage = json.usage || {};
          const inputTokens = Number(rawUsage.input_tokens ?? usage?.input ?? 0) || 0;
          const outputTokens = Number(rawUsage.output_tokens ?? 0) || 0;
          if (inputTokens || outputTokens) usage = { input: inputTokens, output: outputTokens, total: inputTokens + outputTokens };
          return;
        }
        if (type === "message_stop") return false;
        return;
      }
      if (protocol === "gemini") {
        if (json.error) throw makeApiError("gemini", json.error, 0);
        const candidate = json.candidates?.[0];
        if (candidate) {
          for (const part of Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []) {
            if (part?.functionCall) {
              const call = part.functionCall;
              if (singleLine(call.name)) geminiToolCalls.push({ id: singleLine(call.id) || makeToolCallId(), name: singleLine(call.name), arguments: parseArgsObject(call.args) });
            } else if (part?.thought === true) appendReasoning(String(part.text || ""));
            else if (part?.text !== undefined) appendText(String(part.text || ""));
          }
          if (candidate.finishReason) finishReason = singleLine(candidate.finishReason);
        }
        if (json.usageMetadata) usage = normalizeUsage(json.usageMetadata);
        return;
      }
      // OpenAI Chat Completions 流
      if (json.error) throw makeApiError("openai", json.error, 0);
      if (json.usage) usage = normalizeUsage(json.usage);
      const choice = json.choices?.[0];
      if (!choice) return;
      const delta = choice.delta || choice.message || {};
      appendText(contentToText(delta.content));
      appendReasoning(contentToText(delta.reasoning_content ?? delta.reasoning ?? delta.thinking));
      if (Array.isArray(delta.tool_calls)) {
        for (const [position, item] of delta.tool_calls.entries()) {
          const index = Number.isInteger(item?.index) ? item.index : position;
          if (!openaiToolAcc.has(index)) openaiToolAcc.set(index, { id: "", name: "", argsText: "" });
          const acc = openaiToolAcc.get(index);
          if (item?.id) acc.id = singleLine(item.id);
          if (item?.function?.name) { if (!acc.name) acc.name = singleLine(item.function.name); }
          if (typeof item?.function?.arguments === "string") acc.argsText += item.function.arguments;
        }
      }
      if (choice.finish_reason) finishReason = singleLine(choice.finish_reason);
    }
    const toolCalls = [];
    for (const [, acc] of [...openaiToolAcc.entries()].sort((a, b) => a[0] - b[0])) {
      if (acc.name) toolCalls.push({ id: acc.id || makeToolCallId(), name: acc.name, arguments: parseArgsObject(acc.argsText) });
    }
    for (const [, block] of [...anthropicToolBlocks.entries()].sort((a, b) => a[0] - b[0])) {
      if (block.name) toolCalls.push({ id: block.id || makeToolCallId(), name: block.name, arguments: parseArgsObject(block.jsonText) });
    }
    toolCalls.push(...geminiToolCalls);
    return { text, reasoning, usage, finishReason, toolCalls };
  }

  /**
   * 发起一次对话补全。options:
   *  - stream: 是否流式（默认 false）
   *  - onDelta(text) / onReasoning(text): 流式回调
   *  - onController(abortFn): 暴露中止函数（跨 realm 安全）
   *  - signal: 可选的 AbortSignal
   *  - sessionKey: OpenCode 等会话路由用
   *  - temperature / maxTokens / reasoning: 覆盖档案设置
   *  - tools / toolChoice: 可选工具定义（[{name, description, parameters}]）与 "auto"|"none"|"required"
   * 返回 { text, reasoning, usage, finishReason, toolCalls:[{id,name,arguments}], raw? }
   */
  async function chat(config, messages, options = {}) {
    const protocol = protocolOf(config);
    const model = singleLine(config?.model);
    if (!model) throw new Error("请先在“设置 → 万能插件 → AI 接口与翻译”填写模型名称");
    const apiUrl = trimSlash(config?.apiUrl);
    if (!apiUrl && !["anthropic", "gemini", "ollama"].includes(protocol)) {
      throw new Error("请先在“设置 → 万能插件 → AI 接口与翻译”填写 API 地址");
    }
    const key = String(config?.apiKey || "").trim();
    if (!key && protocol !== "ollama" && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test((() => { try { return new URL(apiUrl).host; } catch (_) { return ""; } })())) {
      throw new Error("请先在“设置 → 万能插件 → AI 接口与翻译”填写 API 密钥");
    }
    const stream = Boolean(options.stream);
    const host = getHost();
    if (typeof host.fetch !== "function") {
      const error = new Error("当前环境不支持流式请求（缺少 fetch）");
      error.code = "NO_FETCH";
      throw error;
    }
    const url = resolveEndpoint(config, { stream });
    const headers = buildHeaders(config, url, options);
    const payload = buildPayload(protocol, config, messages, options);
    let controller = null;
    let timer = null;
    let timedOut = false;
    if (!options.signal && typeof host.AbortController === "function") {
      try { controller = new host.AbortController(); } catch (_) { controller = null; }
    }
    if (controller && typeof options.onController === "function") {
      try { options.onController(() => { try { controller.abort(); } catch (_) {} }); } catch (_) {}
    }
    const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 180000;
    const armTimer = () => {
      if (timer !== null && host.clearTimeout) { try { host.clearTimeout(timer); } catch (_) {} timer = null; }
      if (controller && timeoutMs && typeof host.setTimeout === "function") {
        timer = host.setTimeout(() => { timedOut = true; try { controller.abort(); } catch (_) {} }, timeoutMs);
      }
    };
    armTimer();
    let response;
    try {
      response = await host.fetch(url, { method: "POST", headers, body: JSON.stringify(payload), signal: options.signal || controller?.signal });
    } catch (error) {
      if (timer !== null && host.clearTimeout) { try { host.clearTimeout(timer); } catch (_) {} }
      if (timedOut) throw new Error("AI 接口请求超时，请稍后重试");
      if (options.signal?.aborted || isAbortError(error)) throw abortedError();
      throw new Error(`请求 AI 接口失败：${singleLine(error?.message || error) || "网络错误"}`);
    }
    try {
      const status = Number(response?.status || 0);
      if (!response || response.ok === false || status >= 400) {
        let rawText = "";
        try { rawText = await response.text(); } catch (_) { rawText = ""; }
        throw makeHttpError(protocol, status, rawText);
      }
      const contentType = String(response.headers?.get?.("content-type") || "").toLowerCase();
      const canStream = stream && response.body && typeof response.body.getReader === "function" && !contentType.includes("application/json");
      if (canStream) {
        armTimer();
        return await consumeStream(protocol, response.body, config, options, host, armTimer);
      }
      const rawText = await response.text();
      let data = null;
      try { data = rawText ? JSON.parse(rawText) : {}; } catch (_) {
        throw new Error(`AI 接口返回的不是 JSON：${singleLine(rawText).slice(0, 160)}`);
      }
      if (data?.error && !(protocol === "anthropic" && Array.isArray(data?.content)) && !(protocol === "gemini" && Array.isArray(data?.candidates))) {
        throw makeApiError(protocol, data.error, status);
      }
      return extractNonStream(protocol, data || {}, options);
    } catch (error) {
      if (timedOut) throw new Error("AI 接口响应超时，请稍后重试");
      if (error?.aborted || error?.code === "ABORTED") throw error;
      if (options.signal?.aborted || isAbortError(error)) throw abortedError();
      throw error;
    } finally {
      if (timer !== null && host.clearTimeout) { try { host.clearTimeout(timer); } catch (_) {} }
    }
  }

  return {
    setRuntime,
    getProviders, getProvider, normalizeProvider, protocolForProvider, detectProvider, protocolOf,
    normalizeProfile, getStore, saveStore, getActiveConfig,
    resolveEndpoint, buildHeaders, buildPayload, chat, normalizeTools, parseArgsObject, sanitizeGeminiSchema,
    getDefaultAPIUrl: () => DEFAULT_API_URL,
    getDefaultModel: () => DEFAULT_MODEL,
    PROFILES_PREF, ACTIVE_PREF, LEGACY_URL_PREF, LEGACY_KEY_PREF, LEGACY_MODEL_PREF, LEGACY_TARGET_PREF,
    DEFAULT_API_URL, DEFAULT_MODEL, DEFAULT_TARGET, SUPPORTED_PROTOCOLS, REASONING_LEVELS
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = AIClient;
