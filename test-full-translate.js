const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));

assert.strictEqual(manifest.version, "1.0.1");
assert.match(source, /universal-plugin-translate-button/);
assert(fs.existsSync("./translate.svg"), "阅读器翻译工具栏图标必须存在");
assert.strictEqual(fs.existsSync("./full-translate.xhtml"), false, "废弃的旧版弹窗文件应已清理");
assert.strictEqual(fs.existsSync("./full-translate.js"), false, "废弃的旧版弹窗脚本应已清理");
assert.strictEqual(fs.existsSync("./full-translate.css"), false, "废弃的旧版弹窗样式应已清理");
assert.match(source, /Zotero\.FullText\.getItemCacheFile/, "须复用 Zotero 全文缓存");
assert.match(source, /normalizeTranslateApiUrl/, "须兼容只填 base URL 的情况");
assert.match(source, /reader-study.js/, "须加载全文阅读模块");
assert.match(source, /universal-plugin-reading/, "须使用独立持久缓存");
assert.match(source, /putContentsAsync/, "须原子写入缓存");
assert.match(prefsJS, /translateApiUrl: "remarks-column\.translate\.apiUrl"/);
assert.match(prefsJS, /bindTranslate\(doc\)/);
assert.match(prefsXHTML, /universal-translate-api-key/);
assert.match(prefsXHTML, /全文翻译/);
assert.match(source, /Zotero\.Reader\.registerEventListener\("renderToolbar"/, "须在阅读器工具栏注册入口");
assert.match(fs.readFileSync("./reader-study.js", "utf8"), /universal-plugin-reader-translate-panel/, "须生成阅读器全文阅读面板");

// ---- 构造运行环境 ----
const preferences = new Map([
  ["remarks-column.translate.apiUrl", "https://api.example.com/v1/chat/completions"],
  ["remarks-column.translate.apiKey", "test-key"],
  ["remarks-column.translate.model", "test-model"],
  ["remarks-column.translate.target", "简体中文"]
]);
const cacheExists = { value: true };
const cacheFile = { exists: () => cacheExists.value };
let httpCalls = [];
let httpResponder = () => ({ response: { choices: [{ message: { content: "" } }] } });

const Zotero = {
  Prefs: {
    get: (key) => preferences.get(key),
    set: (key, value) => preferences.set(key, value)
  },
  HTTP: {
    request: async (method, url, options) => {
      httpCalls.push({ method, url, options });
      return httpResponder();
    }
  },
  FullText: {
    getItemCacheFile: () => cacheFile,
    indexItems: async () => {}
  },
  File: {
    getContentsFromURLAsync: async () => "第 1 段正文，内容足够长用于段落切分测试。"
      + "\n\n第 2 段正文，同样足够长用于段落切分测试。"
  },
  Libraries: { userLibraryID: 1, get: () => ({ libraryType: "user" }) },
  logError() {}
};
const Services = { io: { newFileURI: (file) => ({ spec: "file:///cache.txt" }) } };
const context = {
  module: { exports: {} }, Zotero, Services, console,
  setTimeout, clearTimeout, Date, JSON, Map, Set, Promise
};
vm.runInNewContext(source, context);
const runtime = context.module.exports;

// ---- 纯函数测试 ----
const text = "标题头\n\nThis is the first paragraph which continues across a wrapped line because PDF extraction breaks lines.\n1\n\nThis is the second paragraph with enough text to be kept as an independent block.\n";
const paragraphs = runtime.splitTranslateParagraphsByPage(text);
assert.strictEqual(paragraphs.length, 2);
assert.deepStrictEqual(JSON.parse(JSON.stringify(paragraphs.map((p) => p.index))), [1, 2]);
assert(!paragraphs[0].text.includes("标题头"));
assert(!paragraphs[0].text.includes("\n1"));
assert(paragraphs[0].text.includes("wrapped line"));

const paged = runtime.splitTranslateParagraphsByPage(
  "First page paragraph is long enough for splitting.\n\fSecond page paragraph is also long enough for splitting."
);
assert.deepStrictEqual(JSON.parse(JSON.stringify(paged.map((p) => p.page))), [0, 1]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(paged.map((p) => p.index))), [1, 2]);

const batches = runtime.buildTranslateBatches(paragraphs, 100, 1);
assert.strictEqual(batches.length, 2, "按数量切批");
assert.strictEqual(runtime.buildTranslateBatches(paragraphs, 40, 10).length, 2, "按字符切批");

const batch = paragraphs;
const messages = runtime.buildTranslatePrompt(batch, { title: "A Paper" }, "简体中文");
assert.strictEqual(messages.length, 2);
assert(messages[0].content.includes("简体中文"));
assert(messages[0].content.includes("A Paper"));
assert(messages[1].content.includes("[1]"));
assert(messages[1].content.includes("[2]"));

const parsed = runtime.parseTranslateResponse("[1] 第一段译文\n[2] 第二段译文\n", batch);
assert.deepStrictEqual(JSON.parse(JSON.stringify(parsed)), ["第一段译文", "第二段译文"]);
assert.throws(() => runtime.parseTranslateResponse("第一段译文\n第二段译文", batch), /未返回段落编号/);
const partial = runtime.parseTranslateResponse("[2] 第二段译文\n", batch);
assert.strictEqual(partial[0], "", "缺失编号必须留空，禁止错配后续译文");
assert.strictEqual(partial[1], "第二段译文");
assert.deepStrictEqual(JSON.parse(JSON.stringify(runtime.parseTranslateResponse("[1] 第一段第一行\n后续行\n[2] 第二段", batch))), ["第一段第一行\n后续行", "第二段"]);
assert.throws(() => runtime.parseTranslateResponse("[1] A\n[1] B", batch), /重复段落编号/);

// ---- 配置测试 ----
const config = runtime.getTranslateConfig();
assert.strictEqual(config.apiUrl, "https://api.example.com/v1/chat/completions");
assert.strictEqual(config.apiKey, "test-key");
assert.strictEqual(runtime.isTranslateConfigured(config), true);
preferences.set("remarks-column.translate.apiKey", "");
assert.strictEqual(runtime.isTranslateConfigured(runtime.getTranslateConfig()), false);
preferences.set("remarks-column.translate.apiKey", "test-key");

// ---- 接口地址规范化与响应解析 ----
assert.strictEqual(
  runtime.normalizeTranslateApiUrl("https://api.deepseek.com"),
  "https://api.deepseek.com/chat/completions"
);
assert.strictEqual(
  runtime.normalizeTranslateApiUrl("https://api.deepseek.com/  "),
  "https://api.deepseek.com/chat/completions"
);
assert.strictEqual(
  runtime.normalizeTranslateApiUrl("https://api.openai.com/v1/chat/completions"),
  "https://api.openai.com/v1/chat/completions"
);
assert.deepStrictEqual(
  JSON.parse(JSON.stringify(runtime.parseTranslateApiResponse({ responseText: '{"choices":[{"message":{"content":"译文"}}]}' }))),
  { choices: [{ message: { content: "译文" } }] }
);
assert.throws(() => runtime.parseTranslateApiResponse({ responseText: "<html>not json</html>" }), /不是 JSON/);

(async () => {
  const item = {
    id: 1,
    key: "ABC12345",
    libraryID: 1,
    isRegularItem: () => true,
    getDisplayTitle: () => "测试文献",
    getNotes: () => [],
    getBestAttachment: async () => ({ id: 42, isAttachment: () => true, attachmentContentType: "application/pdf" }),
    getAttachments: () => []
  };
  const full = await runtime.getFullTextForItem(item);
  assert.strictEqual(full.attachmentID, 42);
  const extracted = runtime.splitTranslateParagraphsByPage(full.text);
  assert.strictEqual(extracted.length, 2);

  httpCalls = [];
  httpResponder = () => ({
    response: { choices: [{ message: { content: "[1] 第一段中文译文\n[2] 第二段中文译文" } }] }
  });
  const translated = await runtime.translateParagraphs(extracted, { title: "测试文献", target: "简体中文" }, ({ done, total }) => {
    assert.strictEqual(total, 2);
  });
  assert.strictEqual(httpCalls.length, 1);
  assert.strictEqual(httpCalls[0].method, "POST");
  assert.strictEqual(httpCalls[0].options.headers.Authorization, "Bearer test-key");
  const body = JSON.parse(httpCalls[0].options.body);
  assert.strictEqual(body.model, "test-model");
  assert.strictEqual(body.stream, false);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(translated.map((p) => p.translated))), ["第一段中文译文", "第二段中文译文"]);

  preferences.set("remarks-column.translate.apiUrl", "https://api.deepseek.com");
  httpCalls = [];
  await runtime.translateParagraphs(extracted, { title: "测试文献", target: "简体中文" });
  assert.strictEqual(httpCalls[0].url, "https://api.deepseek.com/chat/completions");
  assert.deepStrictEqual(JSON.parse(httpCalls[0].options.body).thinking, { type: "disabled" });
  preferences.set("remarks-column.translate.apiUrl", "https://api.example.com/v1/chat/completions");

  httpResponder = () => ({ responseText: '{"error":{"message":"模型不存在"}}' });
  await assert.rejects(() => runtime.translateParagraphs(extracted, {}, () => {}), /模型不存在/);

  cacheExists.value = false;
  await assert.rejects(() => runtime.getFullTextForItem(item), /扫描件|全文索引/);
  cacheExists.value = true;

  console.log("full-translate tests passed");
})().catch((error) => { console.error(error); process.exit(1); });
