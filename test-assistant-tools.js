const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const bootstrapSource = fs.readFileSync("./bootstrap.js", "utf8");
const aiClientSource = fs.readFileSync("./ai-client.js", "utf8");
const assistantAgentSource = fs.readFileSync("./assistant-agent.js", "utf8");
const readerAssistantSource = fs.readFileSync("./reader-assistant.js", "utf8");

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => String(name).toLowerCase() === "content-type" ? "application/json; charset=utf-8" : null },
    body: null,
    text: async () => JSON.stringify(data)
  };
}
function streamResponse(chunks, contentType = "text/event-stream") {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    }
  });
  return {
    ok: true,
    status: 200,
    headers: { get: (name) => String(name).toLowerCase() === "content-type" ? contentType : null },
    body: stream,
    text: async () => chunks.join("")
  };
}

function makeRegularItem(id, fields = {}) {
  const item = {
    id, key: fields.key || `KEY${id}`, libraryID: 1, itemType: "journalArticle", deleted: false,
    fields: { title: `论文 ${id}`, date: "2024", publicationTitle: "测试期刊", ...fields },
    tags: fields.tags ? [...fields.tags] : [],
    collections: fields.collections ? [...fields.collections] : [],
    notes: [],
    annotations: [],
    attachments: [],
    saves: 0,
    isRegularItem: () => true,
    getField(name) { if (!(name in this.fields)) throw new Error(`字段不存在：${name}`); return this.fields[name]; },
    setField(name, value) { if (!(name in this.fields)) throw new Error(`字段不存在：${name}`); this.fields[name] = value; },
    getDisplayTitle() { return this.fields.title; },
    getCreators() { return [{ lastName: "张", firstName: "三" }]; },
    getTags() { return this.tags.map((tag) => ({ tag, type: 0 })); },
    addTag(tag) { if (!this.tags.includes(tag)) this.tags.push(tag); },
    removeTag(tag) { this.tags = this.tags.filter((item) => item !== tag); },
    setTags(list) { this.tags = list.map((entry) => entry.tag); },
    getCollections() { return [...this.collections]; },
    setCollections(ids) { this.collections = [...ids]; },
    getNotes() { return this.notes; },
    getAnnotations() { return this.annotations; },
    getAttachments() { return this.attachments; },
    async saveTx() { this.saves++; }
  };
  return item;
}

function makeContext() {
  const prefs = new Map([
    ["remarks-column.translate.apiUrl", "https://api.example.com/v1"],
    ["remarks-column.translate.apiKey", "k-test"],
    ["remarks-column.translate.model", "test-model"],
    ["remarks-column.translate.target", "简体中文"]
  ]);
  const itemA = makeRegularItem(10, { title: "乡村性论文", key: "AAAA1111", tags: ["旧标签"], collections: [5] });
  const itemB = makeRegularItem(12, { title: "第二篇论文", key: "BBBB2222" });
  itemA.annotations = [{ annotationText: "乡村性 在乡村旅游研究中是核心概念", annotationComment: "乡村性 注释" }];
  itemB.notes = [950];
  const attachment = { id: 11, key: "ATT11111", parentID: 10, isAttachment: () => true, isRegularItem: () => false };
  const store = new Map([[10, itemA], [11, attachment], [12, itemB]]);
  store.set(950, { id: 950, getNote: () => "<p>乡村性 相关笔记记录</p>" });
  const collections = new Map([[5, { id: 5, key: "COL5", name: "02_期刊论文" }]]);
  const notes = [];
  const fetchCalls = [];
  let nextStreamPlan = null;
  let lastSearch = null;

  class FakeSearch {
    constructor() { this.libraryID = 0; this.conditions = []; }
    addCondition(condition, operator, value) { this.conditions.push([condition, operator, value]); }
    async search() { lastSearch = this; return [10, 11, 12]; }
  }
  class FakeNote {
    constructor(type) { this.type = type; this.id = 0; this.deleted = false; this.parentID = null; this.libraryID = 0; }
    setNote(html) { this.html = html; }
    async saveTx() {
      if (!this.id) { this.id = 900 + notes.length; notes.push(this); store.set(this.id, this); }
    }
  }
  function streamFrom(plan) {
    if (plan.type === "tool_call") {
      return streamResponse([
        `data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"${plan.id}","function":{"name":"${plan.name}","arguments":${JSON.stringify(JSON.stringify(plan.args))}}}]}}]}\n\n`,
        "data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"tool_calls\"}]}\n\n",
        "data: [DONE]\n\n"
      ]);
    }
    const textChunks = plan.text.match(/.{1,4}/g) || [""];
    return streamResponse([
      ...textChunks.map((piece) => `data: {"choices":[{"delta":{"content":${JSON.stringify(piece)}}}]}\n\n`),
      "data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"stop\"}]}\n\n",
      "data: [DONE]\n\n"
    ]);
  }
  const fakeWin = {
    fetch: async (url, init) => {
      const body = JSON.parse(init.body || "{}");
      fetchCalls.push({ url, body, headers: init.headers });
      if (nextStreamPlan) {
        const plan = nextStreamPlan.shift();
        if (body.stream) return streamFrom(plan);
        return jsonResponse({ choices: [{ message: { content: plan.text || "" } }] });
      }
      return jsonResponse({ choices: [{ message: { content: "默认回复" } }] });
    },
    ZoteroPane: { getSelectedLibraryID: () => 1, getSelectedItems: () => [] },
    AbortController, TextDecoder, setTimeout, clearTimeout
  };
  const Zotero = {
    Prefs: { get: (key) => prefs.get(key), set: (key, value) => prefs.set(key, value) },
    getMainWindow: () => fakeWin,
    getActiveZoteroPane: () => fakeWin.ZoteroPane,
    HTTP: { request: async () => { throw new Error("本测试不应使用 HTTP"); } },
    Libraries: { getAll: () => [{ libraryID: 1 }], userLibraryID: 1 },
    Items: { get: (id) => store.get(id), getAll: async () => [...store.values()], getByLibraryAndKey: (libraryID, key) => [...store.values()].find((item) => item.key === key) },
    Search: FakeSearch,
    Item: FakeNote,
    Collections: { get: (id) => collections.get(id), getByLibrary: () => [...collections.values()], getByLibraryAndKey: (libraryID, key) => collections.get(5).key === key ? collections.get(5) : null },
    logError: () => {}
  };
  const context = {
    module: { exports: {} }, Zotero, URL, console, setTimeout, clearTimeout, Date, JSON, Map, Set, Promise, Math, TextDecoder,
    Services: {
      scriptloader: {
        loadSubScript: (path, scope) => {
          const name = String(path).split("/").pop();
          if (name === "ai-client.js") vm.runInNewContext(aiClientSource, scope);
          else if (name === "assistant-agent.js") vm.runInNewContext(assistantAgentSource, scope);
          else if (name === "reader-assistant.js") vm.runInNewContext(readerAssistantSource, scope);
          else throw new Error("unexpected loadSubScript: " + path);
        }
      }
    }
  };
  vm.runInNewContext(bootstrapSource, context);
  return {
    runtime: context.module.exports, Zotero, fakeWin, itemA, itemB, attachment, notes, store, collections,
    fetchCalls,
    planStream(plans) { nextStreamPlan = plans; },
    getLastSearch() { return lastSearch; }
  };
}

(async () => {
  // ---- 只读工具：library_search / library_read ----
  {
    const ctx = makeContext();
    const tools = ctx.runtime.buildAssistantAgentTools({ source: "main", win: ctx.fakeWin });
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    const searchResult = await byName.library_search.run({ query: "乡村", limit: 5 }, { source: "main", win: ctx.fakeWin });
    assert.match(searchResult, /10 \| 《乡村性论文》 \| 张 三 \| 2024 \| 测试期刊/);
    assert.match(searchResult, /12 \| 《第二篇论文》/);
    assert.doesNotMatch(searchResult, /11 \|/, "非普通条目（附件）不应出现在搜索结果");
    const search = ctx.getLastSearch();
    assert.strictEqual(search.libraryID, 1);
    assert.deepStrictEqual(search.conditions, [["quicksearch-everything", "contains", "乡村"]]);
    assert.match(searchResult, /↳ 批注：/, "按需检索应为命中条目附带批注片段");
    assert.match(searchResult, /核心概念/);
    assert.match(searchResult, /↳ 笔记：/, "无正文/批注命中时应回退到笔记片段");
    assert.match(searchResult, /相关笔记记录/);
    assert.match(searchResult, /按需命中的正文\/全文\/批注\/笔记片段/);
    const noSnippet = await byName.library_search.run({ query: "乡村", limit: 5, snippets: false }, { source: "main", win: ctx.fakeWin });
    assert.ok(!noSnippet.includes("↳"), "snippets:false 时不应附带片段");
    assert.doesNotMatch(noSnippet, /按需命中的/);

    const readResult = await byName.library_read.run({ item_id: 10 }, {});
    assert.match(readResult, /标题：乡村性论文/);
    assert.match(readResult, /标签：旧标签/);
    assert.match(readResult, /所在分类：02_期刊论文/);
    assert.match(readResult, /key=AAAA1111/);
    await assert.rejects(() => byName.library_read.run({ item_id: 999 }, {}), /未找到条目/);
  }

  // ---- 写入工具：标签/元数据/移动分类/回收站 与撤销 ----
  {
    const ctx = makeContext();
    const tools = ctx.runtime.buildAssistantAgentTools({ source: "main", win: ctx.fakeWin });
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));

    const undos = [];
    const tagOut = await byName.apply_tags.run({ item_ids: [10], add: ["已精读"], remove: ["旧标签"] }, { registerUndo: (fn) => undos.push(fn) });
    assert.match(tagOut, /已更新 1 个条目的标签/);
    assert.deepStrictEqual(ctx.itemA.tags, ["已精读"]);
    await undos.pop()();
    assert.deepStrictEqual(ctx.itemA.tags, ["旧标签"], "撤销标签应恢复原标签");

    const metaUndos = [];
    const metaOut = await byName.update_metadata.run({ item_id: 10, fields: { title: "新标题", date: "2025-01-01", bogusField: "x" } }, { registerUndo: (fn) => metaUndos.push(fn) });
    assert.match(metaOut, /title → 新标题/);
    assert.match(metaOut, /跳过：bogusField/);
    assert.strictEqual(ctx.itemA.fields.title, "新标题");
    await metaUndos.pop()();
    assert.strictEqual(ctx.itemA.fields.title, "乡村性论文", "撤销元数据应恢复原值");
    assert.strictEqual(ctx.itemA.fields.date, "2024");

    const moveUndos = [];
    const moveOut = await byName.move_to_collection.run({ item_ids: [10], collection_name: "02_期刊论文", action: "add" }, { registerUndo: (fn) => moveUndos.push(fn) });
    assert.match(moveOut, /已将 1 个条目加入分类“02_期刊论文”/);
    assert.deepStrictEqual(ctx.itemA.collections, [5]);
    await moveUndos.pop()();
    assert.deepStrictEqual(ctx.itemA.collections, [5]);
    const moveUndos2 = [];
    const addNew = await byName.move_to_collection.run({ item_ids: [12], collection_id: 5, action: "add" }, { registerUndo: (fn) => moveUndos2.push(fn) });
    assert.match(addNew, /已将 1 个条目加入分类/);
    assert.deepStrictEqual(ctx.itemB.collections, [5]);
    await moveUndos2.pop()();
    assert.deepStrictEqual(ctx.itemB.collections, [], "撤销移动分类应恢复原分类");
    await byName.move_to_collection.run({ item_ids: [12], collection_id: 5, action: "add" }, {});
    const removeB = await byName.move_to_collection.run({ item_ids: [12], collection_key: "COL5", action: "remove" }, {});
    assert.match(removeB, /移出分类/);
    assert.deepStrictEqual(ctx.itemB.collections, []);
    await assert.rejects(() => byName.move_to_collection.run({ item_ids: [12], collection_name: "不存在的分类" }, {}), /未找到目标分类/);

    const trashUndos = [];
    const trashOut = await byName.trash_items.run({ item_ids: [12] }, { registerUndo: (fn) => trashUndos.push(fn) });
    assert.match(trashOut, /移入回收站/);
    assert.strictEqual(ctx.itemB.deleted, true);
    await trashUndos.pop()();
    assert.strictEqual(ctx.itemB.deleted, false, "撤销回收站应恢复条目");
  }

  // ---- note_write：Markdown 渲染为 Zotero 子笔记 + 撤销 ----
  {
    const ctx = makeContext();
    const tools = ctx.runtime.buildAssistantAgentTools({ source: "reader", reader: { itemID: 11 }, win: ctx.fakeWin });
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    const undos = [];
    const out = await byName.note_write.run({ title: "阅读笔记", content: "## 要点\n- **核心**：乡村性\n- 方法" }, { registerUndo: (fn) => undos.push(fn), reader: { itemID: 11 }, win: ctx.fakeWin });
    assert.match(out, /新建条目子笔记/);
    assert.strictEqual(ctx.notes.length, 1);
    const note = ctx.notes[0];
    assert.strictEqual(note.parentID, 10, "note_write 应写入当前论文父条目的子笔记");
    assert.match(note.html, /AI 笔记：阅读笔记/);
    assert.match(note.html, /<strong>核心<\/strong>/);
    assert.match(note.html, /<li>方法<\/li>/);
    await undos.pop()();
    assert.strictEqual(note.deleted, true, "撤销 note_write 应将新建笔记移入回收站");
    await assert.rejects(() => byName.note_write.run({ content: "x" }, { source: "reader", reader: null, win: ctx.fakeWin }), /未找到要写入笔记的文献条目/);
  }

  // ---- runAssistantAgent 端到端：流式 tool_call → 执行 library_search → 回填 → 最终回答 ----
  {
    const ctx = makeContext();
    ctx.planStream([
      { type: "tool_call", id: "call_1", name: "library_search", args: { query: "乡村", limit: 3 } },
      { type: "text", text: "找到相关论文，乡村性研究值得关注。" }
    ]);
    const events = [];
    const deltas = [];
    const confirmRequests = [];
    const result = await ctx.runtime.runAssistantAgent(
      { source: "main", win: ctx.fakeWin },
      [{ role: "system", content: "你是学术助手" }, { role: "user", content: "文库里有乡村性论文吗？" }],
      {
        permission: "safe",
        confirm: async (request) => { confirmRequests.push(request); return true; },
        onEvent: (event) => events.push(event),
        onDelta: (text) => deltas.push(text)
      }
    );
    assert.strictEqual(confirmRequests.length, 0, "只读工具不需要确认");
    assert.strictEqual(ctx.fetchCalls.length, 2, "应进行两轮模型请求（工具调用 + 最终回答）");
    const firstBody = ctx.fetchCalls[0].body;
    assert.strictEqual(firstBody.stream, true);
    assert.ok(firstBody.tools.some((tool) => tool.function.name === "library_search"));
    assert.ok(firstBody.tools.some((tool) => tool.function.name === "paper_read"));
    const secondBody = ctx.fetchCalls[1].body;
    const toolMessage = secondBody.messages.find((message) => message.role === "tool");
    assert.ok(toolMessage, "第二轮应回填 tool 角色结果消息");
    assert.strictEqual(toolMessage.tool_call_id, "call_1");
    assert.match(toolMessage.content, /乡村性论文/);
    assert.match(result.text, /找到相关论文，乡村性研究值得关注。/);
    assert.strictEqual(result.steps.length, 1);
    assert.strictEqual(result.steps[0].name, "library_search");
    assert.strictEqual(result.steps[0].status, "ok");
    assert.strictEqual(result.undoAvailable, false);
    assert.deepStrictEqual(events.map((event) => event.type), ["step", "tool-call", "tool-result", "step"]);
    assert.ok(deltas.join("").includes("找到相关论文"));
  }

  // ---- runAssistantAgent：写入工具在 safe 模式下必须确认；拒绝时不写入 ----
  {
    const ctx = makeContext();
    ctx.planStream([
      { type: "tool_call", id: "call_w", name: "note_write", args: { item_id: 10, content: "AI 想写入的笔记" } },
      { type: "text", text: "已取消写入。" }
    ]);
    const events = [];
    const confirmRequests = [];
    const result = await ctx.runtime.runAssistantAgent(
      { source: "main", win: ctx.fakeWin },
      [{ role: "user", content: "写条笔记" }],
      {
        permission: "safe",
        confirm: async (request) => { confirmRequests.push(request); return false; },
        onEvent: (event) => events.push(event)
      }
    );
    assert.strictEqual(confirmRequests.length, 1, "safe 模式下写入工具应请求确认");
    assert.strictEqual(confirmRequests[0].name, "note_write");
    assert.strictEqual(confirmRequests[0].risk, "write");
    assert.strictEqual(ctx.notes.length, 0, "用户拒绝后不应创建笔记");
    assert.strictEqual(result.steps[0].status, "denied");
    assert.strictEqual(result.undoAvailable, false);
    const toolResultEvent = events.find((event) => event.type === "tool-result");
    assert.strictEqual(toolResultEvent.denied, true);
  }

  // ---- runAssistantAgent：yolo 模式写入成功并登记撤销；undoLastAssistantAgentAction 可撤销 ----
  {
    const ctx = makeContext();
    ctx.planStream([
      { type: "tool_call", id: "call_w", name: "note_write", args: { item_id: 10, title: "自动笔记", content: "内容 **加粗**" } },
      { type: "text", text: "笔记已写入。" }
    ]);
    const result = await ctx.runtime.runAssistantAgent(
      { source: "main", win: ctx.fakeWin },
      [{ role: "user", content: "写条笔记" }],
      { permission: "yolo", confirm: async () => false }
    );
    assert.strictEqual(result.undoAvailable, true);
    assert.strictEqual(result.steps[0].status, "ok");
    assert.strictEqual(ctx.notes.length, 1);
    const undone = await ctx.runtime.undoLastAssistantAgentAction(ctx.fakeWin);
    assert.strictEqual(undone.undone, 1);
    assert.strictEqual(ctx.notes[0].deleted, true, "撤销应把 Agent 新建的笔记移入回收站");
    const again = await ctx.runtime.undoLastAssistantAgentAction(ctx.fakeWin);
    assert.strictEqual(again.undone, 0);
  }

  console.log("assistant-tools: read/write tools, undo snapshots, note_write markdown, runAssistantAgent tool loop with streaming and permission confirmation passed");
})().catch((error) => { console.error(error); process.exit(1); });
