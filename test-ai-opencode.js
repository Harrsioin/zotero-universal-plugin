const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const styleSource = fs.readFileSync("./library-style.js", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const settingsJS = fs.readFileSync("./library-style-settings.js", "utf8");
const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));

assert.strictEqual(manifest.version, "1.0.1");
assert.match(source, /x-opencode-session/);
assert.match(source, /zotero-universal-plugin\/\$\{PLUGIN_VERSION\}/);
assert.match(source, /translateTitles/);
assert.match(source, /titleTranslation/);
assert.match(styleSource, /翻译选中条目标题（AI）/);
assert.match(prefsXHTML, /OpenCode Go/);
assert.match(prefsXHTML, /universal-translate-key-toggle/);
assert.match(prefsJS, /universal-translate-key-toggle/);
assert.match(settingsJS, /显示标题译文/);

const prefs = new Map([
  ["remarks-column.translate.apiUrl", "https://opencode.ai/zen/go/v1"],
  ["remarks-column.translate.apiKey", "oc_test_key"],
  ["remarks-column.translate.model", "deepseek-v4.1-flash"],
  ["remarks-column.translate.target", "简体中文"]
]);
let httpCalls = [];
let responder = () => ({ response: { choices: [{ message: { content: "OK" } }] } });

function makeItem(id, title, extra, editable = true) {
  return {
    id, key: "KEY" + id, libraryID: 1, extra,
    fields: { title, extra },
    isRegularItem: () => true,
    getField(k) { return this.fields[k] || ""; },
    setField(k, v) { this.fields[k] = v; },
    getDisplayTitle() { return this.fields.title; },
    saves: 0,
    async saveTx() { this.saves++; }
  };
}

const Zotero = {
  Prefs: { get: (key) => prefs.get(key), set: (key, value) => prefs.set(key, value) },
  HTTP: {
    request: async (method, url, options) => {
      httpCalls.push({ method, url, options, headers: options.headers || {}, body: JSON.parse(options.body || "{}") });
      return responder(httpCalls.length, url, options);
    }
  },
  Libraries: { get: () => ({ editable: true }) },
  logError() {}
};
const context = { module: { exports: {} }, Zotero, Services: {}, URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math };
vm.runInNewContext(source, context);
const runtime = context.module.exports;

// ---- OpenCode Go URL 规范化 ----
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/zen/go/v1"), "https://opencode.ai/zen/go/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/zen/go/v1/"), "https://opencode.ai/zen/go/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/zen/go/v1/chat/completions"), "https://opencode.ai/zen/go/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/inference/go"), "https://opencode.ai/inference/go/openai/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/inference/go/openai/v1"), "https://opencode.ai/inference/go/openai/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/zen/go"), "https://opencode.ai/zen/go/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://opencode.ai/inference"), "https://opencode.ai/inference/openai/v1/chat/completions");
assert.strictEqual(runtime.normalizeTranslateApiUrl("https://api.deepseek.com"), "https://api.deepseek.com/chat/completions");
assert.strictEqual(runtime.isOpenCodeApiUrl("https://opencode.ai/zen/go/v1/chat/completions"), true);
assert.strictEqual(runtime.isOpenCodeApiUrl("https://api.openai.com/v1/chat/completions"), false);

// 会话 ID 稳定且可区分
const sessionA = runtime.getOpenCodeSessionId("item-1");
assert.match(sessionA, /^ses_[0-9a-f]{24}$/);
assert.strictEqual(runtime.getOpenCodeSessionId("item-1"), sessionA, "同一对话须复用稳定会话 ID");
assert.notStrictEqual(runtime.getOpenCodeSessionId("item-2"), sessionA);

(async () => {
  // ---- OpenCode Go 请求头 ----
  httpCalls = [];
  responder = () => ({ responseText: JSON.stringify({ choices: [{ message: { content: "译文" } }] }), status: 200 });
  const config = runtime.getTranslateConfig();
  await runtime.callTranslateAPI(config, [{ role: "user", content: "hi" }], { sessionKey: "paper-1" });
  assert.strictEqual(httpCalls.length, 1);
  assert.strictEqual(httpCalls[0].url, "https://opencode.ai/zen/go/v1/chat/completions");
  assert.strictEqual(httpCalls[0].headers.Authorization, "Bearer oc_test_key");
  assert.strictEqual(httpCalls[0].headers["User-Agent"], "zotero-universal-plugin/1.0.1");
  assert.strictEqual(httpCalls[0].headers["x-opencode-session"], runtime.getOpenCodeSessionId("paper-1"));

  // 非 OpenCode 地址不附带专用头
  httpCalls = [];
  prefs.set("remarks-column.translate.apiUrl", "https://api.example.com/v1");
  await runtime.callTranslateAPI(runtime.getTranslateConfig(), [{ role: "user", content: "hi" }]);
  assert.strictEqual(httpCalls[0].url, "https://api.example.com/v1/chat/completions");
  assert.strictEqual(httpCalls[0].headers["x-opencode-session"], undefined);
  assert.strictEqual(httpCalls[0].headers["User-Agent"], undefined);
  prefs.set("remarks-column.translate.apiUrl", "https://opencode.ai/zen/go/v1");

  // 兼容返回数组 content
  const arrayResponse = { status: 200, responseText: JSON.stringify({ choices: [{ message: { content: [{ type: "text", text: "合并" }, { type: "text", text: "译文" }] } }] }) };
  assert.strictEqual(runtime.extractTranslateContent(JSON.parse(arrayResponse.responseText)), "合并译文");
  assert.strictEqual(runtime.extractTranslateContent({ choices: [{ text: "纯文本" }] }), "纯文本");

  // 401 错误详情（StatusError 形态）
  responder = () => { const error = new Error("HTTP request to x rejected with status 401"); error.status = 401; error.responseText = JSON.stringify({ error: { type: "authentication_error", message: "Invalid credential" } }); throw error; };
  await assert.rejects(() => runtime.callTranslateAPI(runtime.getTranslateConfig(), [{ role: "user", content: "hi" }]), /翻译接口返回 401：Invalid credential/);

  // 代理/镜像地址提示缺少会话头时自动补发一次
  httpCalls = [];
  prefs.set("remarks-column.translate.apiUrl", "https://proxy.example.com/opencode/v1");
  responder = (count, url, options) => {
    if (count === 1) {
      const error = new Error("HTTP request rejected with status 400");
      error.status = 400;
      error.responseText = JSON.stringify({ type: "error", error: { type: "MissingSessionID", message: "Request is missing x-opencode-session and cannot be routed efficiently." } });
      throw error;
    }
    return { status: 200, responseText: JSON.stringify({ choices: [{ message: { content: "重试成功" } }] }) };
  };
  const retried = await runtime.callTranslateAPI(runtime.getTranslateConfig(), [{ role: "user", content: "hi" }], { sessionKey: "proxy-1" });
  assert.strictEqual(retried, "重试成功");
  assert.strictEqual(httpCalls.length, 2);
  assert.strictEqual(httpCalls[0].headers["x-opencode-session"], undefined);
  assert.match(httpCalls[1].headers["x-opencode-session"], /^ses_/);
  prefs.set("remarks-column.translate.apiUrl", "https://opencode.ai/zen/go/v1");

  // ---- 标题翻译写入 Extra titleTranslation ----
  httpCalls = [];
  responder = () => ({ status: 200, responseText: JSON.stringify({ choices: [{ message: { content: "[1] 中文题名一\n[2] 中文题名二" } }] }) });
  const item1 = makeItem(1, "English Title One", "DOI: 10/abc\nrate: 3");
  const item2 = makeItem(2, "English Title Two", "titleTranslation: 已有译文\nother: keep");
  const item3 = makeItem(3, "English Title Three", "DOI: 10/xyz");
  const progress = [];
  const result = await runtime.translateTitles([item1, item2, item3], { onProgress: (info) => progress.push(info) });
  assert.strictEqual(result.translated, 2);
  assert.strictEqual(result.skipped, 1);
  assert.strictEqual(result.failed.length, 0);
  assert.strictEqual(httpCalls.length, 1);
  assert.strictEqual(httpCalls[0].headers["x-opencode-session"], runtime.getOpenCodeSessionId(`title:1-KEY1,1-KEY3:简体中文`));
  assert.strictEqual(item1.getField("extra"), "DOI: 10/abc\nrate: 3\ntitleTranslation: 中文题名一");
  assert.strictEqual(item2.getField("extra"), "titleTranslation: 已有译文\nother: keep", "已有译文不覆盖");
  assert.strictEqual(item3.getField("extra"), "DOI: 10/xyz\ntitleTranslation: 中文题名二");
  assert.strictEqual(item1.saves, 1);
  assert.strictEqual(item2.saves, 0);
  assert.strictEqual(item3.saves, 1);
  assert.strictEqual(progress.length, 2);
  assert.strictEqual(runtime.getTitleTranslation(item1), "中文题名一");
  assert.strictEqual(runtime.extractExtraField("TitleTranslation: 大小写兼容\nDOI: 1", "titleTranslation"), "大小写兼容");
  assert.strictEqual(runtime.setExtraField("titleTranslation: 旧\nDOI: 1", "titleTranslation", "新"), "DOI: 1\ntitleTranslation: 新");

  // force 重新翻译已有 titleTranslation 并替换同一键
  httpCalls = [];
  responder = () => ({ status: 200, responseText: JSON.stringify({ choices: [{ message: { content: "[1] 强制新译" } }] }) });
  const forced = await runtime.translateTitles([item2], { force: true });
  assert.strictEqual(forced.translated, 1);
  assert.strictEqual(item2.getField("extra"), "other: keep\ntitleTranslation: 强制新译");

  // 解析失败不写入、保留原文
  responder = () => ({ status: 200, responseText: JSON.stringify({ choices: [{ message: { content: "没有编号的译文" } }] }) });
  const item4 = makeItem(4, "Fourth Title", "DOI: 4");
  const item5 = makeItem(5, "Fifth Title", "DOI: 5");
  const failed = await runtime.translateTitles([item4, item5]);
  assert.strictEqual(failed.translated, 0);
  assert.ok(failed.failed.length >= 1);
  assert.strictEqual(item4.getField("extra"), "DOI: 4");
  assert.strictEqual(item4.saves, 0);

  // 共享配置 API（供后续 AI 功能调用）
  responder = () => ({ status: 200, responseText: JSON.stringify({ choices: [{ message: { content: "共享译文" } }] }) });
  prefs.set("remarks-column.translate.apiUrl", "https://api.example.com/v1");
  const aiText = await context.module.exports.callTranslateAPI(runtime.getTranslateConfig(), [{ role: "user", content: "hello" }]);
  assert.strictEqual(aiText, "共享译文");
  assert.strictEqual(runtime.getTranslateConfig().model, "deepseek-v4.1-flash");
  assert.strictEqual(runtime.buildTitleBatches([{ title: "a" }, { title: "b" }, { title: "c" }], 100, 2).length, 2);
  assert.match(runtime.buildTitleTranslatePrompt([{ title: "A Paper" }], "简体中文")[1].content, /\[1\] A Paper/);

  console.log("ai-opencode: OpenCode Go URL paths, session/User-Agent headers, retry, error detail, shared AI config and titleTranslation writes passed");
})().catch((error) => { console.error(error); process.exit(1); });
