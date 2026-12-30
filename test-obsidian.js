const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("./bootstrap.js", "utf8");
const prefsJS = fs.readFileSync("./preferences.js", "utf8");
const prefsXHTML = fs.readFileSync("./preferences.xhtml", "utf8");
const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));

assert.strictEqual(manifest.version, "1.0.1");
assert.match(source, /universal-plugin-obsidian-note-button/);
assert.match(source, /OBSIDIAN_NOTE_TAG = "#Obsidian已笔记"/);
assert.match(prefsXHTML, /universal-obsidian-vault/);
assert.match(prefsXHTML, /universal-obsidian-folder/);
assert.match(prefsXHTML, /universal-obsidian-template/);
assert.match(prefsJS, /bindObsidian\(doc\)/);
assert.match(prefsJS, /obsidianVaultPath: "remarks-column\.obsidian\.vaultPath"/);
assert(fs.existsSync("./obsidian.svg"), "Obsidian 工具栏图标必须存在");
assert.match(fs.readFileSync("./obsidian.svg", "utf8"), /M19\.355 18\.538/, "必须使用 Obsidian 官方标志");
assert.doesNotMatch(source, /OSFile\.sys\.mjs|getOSFileModule/, "不得加载 Zotero 不提供的 OSFile 模块");
const obsidianSource = source.slice(source.indexOf("function normalizeObsidianPath("), source.indexOf("function getTranslateConfig("));
assert.doesNotMatch(obsidianSource, /Zotero\.File\.(?:pathToFile|putContentsAsync|createDirectoryIfMissingAsync|copyFile)/, "Obsidian 文件操作不得依赖会吞掉真实异常的 Zotero 封装");
assert.doesNotMatch(source, /NOTE_COMPARE|LiteratureNotes|literature-notes|文献笔记对照/);

const files = new Map();
const directories = new Set(["D:\\Obsidian\\Vault"]);
const copied = [];
const preferences = new Map([
  ["remarks-column.obsidian.vaultPath", "D:/Obsidian/Vault"],
  ["remarks-column.obsidian.folder", "文献笔记\\阅读"],
  ["remarks-column.obsidian.template", ""]
]);
const note = {
  getNoteTitle: () => "核心观点",
  getNote: () => "<p>本文提出 <strong>新框架</strong>。</p><ul><li>方法可靠</li></ul>"
};
const item = {
  key: "ABC12345",
  libraryID: 1,
  library: { libraryType: "user" },
  tags: [],
  isRegularItem: () => true,
  getDisplayTitle: () => "测试：文献/方法?",
  getField: (name) => ({
    title: "测试：文献/方法?",
    date: "2024-05-01",
    publicationTitle: "测试期刊",
    DOI: "10.1234/test",
    url: "https://example.org/test",
    abstractNote: "摘要内容"
  }[name] || ""),
  getCreators: () => [{ lastName: "张三", firstName: "三" }, { name: "李四" }],
  getTags: () => item.tags.map((tag) => ({ tag })),
  getNotes: () => [99],
  addTag(tag) { if (!item.tags.includes(tag)) item.tags.push(tag); },
  async saveTx() {}
};
class LocalFile {
  constructor(path) {
    this.path = path;
    this.leafName = path.replace(/[\\/]+$/, "").split(/[\\/]/).pop();
    this.parent = { path: path.replace(/[\\/]+$/, "").replace(/[\\/][^\\/]+$/, "") };
  }
  exists() { return files.has(this.path) || directories.has(this.path); }
  isDirectory() { return directories.has(this.path); }
  create() { directories.add(this.path); }
  copyTo(_parent, leafName) {
    const destination = `${this.parent.path}/${leafName}`;
    copied.push([this.path, destination]);
    files.set(destination, files.get(this.path));
  }
}
const makeStream = () => ({
  chunks: [],
  init() {},
  writeString(value) { this.chunks.push(value); },
  close() {}
});
const streamFactory = { createInstance: () => makeStream() };
const Components = {
  classes: {
    "@mozilla.org/file/local;1": { createInstance: () => new LocalFile("") },
    "@mozilla.org/network/file-output-stream;1": streamFactory,
    "@mozilla.org/intl/converter-output-stream;1": {
      createInstance: () => {
        const stream = makeStream();
        return {
          init(output) { this.output = output; },
          writeString(value) { outputValue(value, this.output); },
          close() {}
        };
      }
    }
  },
  interfaces: { nsIFile: { DIRECTORY_TYPE: 1 } }
};
let outputStream;
function outputValue(value, output) {
  files.set(output.path, value);
}
// 每次写入绑定当前目标路径。
const originalCreateInstance = Components.classes["@mozilla.org/network/file-output-stream;1"].createInstance;
Components.classes["@mozilla.org/network/file-output-stream;1"].createInstance = () => {
  const stream = originalCreateInstance();
  stream.init = (file) => { stream.path = file.path; outputStream = stream; };
  return stream;
};
Components.classes["@mozilla.org/file/local;1"].createInstance = () => {
  const file = new LocalFile("");
  file.initWithPath = (path) => {
    file.path = path;
    file.leafName = path.replace(/[\\/]+$/, "").split(/[\\/]/).pop();
    file.parent = { path: path.replace(/[\\/]+$/, "").replace(/[\\/][^\\/]+$/, "") };
  };
  return file;
};
const Services = {
  appinfo: { OS: "WINNT" },
  io: { newFileURI: (file) => ({ spec: `file://${file.path}` }) },
  scriptloader: { loadSubScript: (path, scope) => { vm.runInNewContext(fs.readFileSync(path, "utf8"), scope); } }
};
const Zotero = {
  Prefs: {
    get: (key) => preferences.get(key),
    set: (key, value) => preferences.set(key, value)
  },
  Items: { get: (id) => id === 99 ? note : null },
  Libraries: { get: () => ({ libraryType: "user" }) },
  Groups: { getGroupIDFromLibraryID: () => 1 },
  File: {
    getContentsFromURLAsync: async (uri) => files.get(String(uri).slice(7)) || ""
  },
  logError() {}
};
const context = {
  module: { exports: {} }, Zotero, Components, Services, console,
  setTimeout, clearTimeout, Date, JSON, Map, Set
};
vm.runInNewContext(source, context);
const plugin = context.module.exports;

assert.strictEqual(plugin.normalizeObsidianSubdir(" 文献笔记\\阅读 "), "文献笔记/阅读");
assert.strictEqual(plugin.normalizeObsidianPath("E:\\obsidian\\博士科研/02_文献笔记"), "E:\\obsidian\\博士科研\\02_文献笔记");
assert.strictEqual(plugin.joinObsidianPath("E:\\obsidian\\博士科研", "02_文献笔记"), "E:\\obsidian\\博士科研\\02_文献笔记");
assert.throws(() => plugin.normalizeObsidianSubdir("../private"), /不能包含/);
assert.strictEqual(plugin.sanitizeObsidianFilename('a/b:c*d?e"f<g>h|i#j'), "a b c d e f g h i j");
assert.strictEqual(plugin.obsidianHTMLToMarkdown(note.getNote()), "本文提出 **新框架**。\n- 方法可靠");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes(plugin.OBSIDIAN_VAULT_PREF), false, "本机路径不得同步");
assert.strictEqual(plugin.SYNC_CONFIG_PREFS.includes(plugin.OBSIDIAN_TEMPLATE_PREF), false, "本机模板不得同步");

(async () => {
  const data = plugin.getObsidianItemData(item);
  assert.strictEqual(data.title, "测试：文献/方法?");
  assert.strictEqual(data.authors, "张三, 三; 李四");
  assert.strictEqual(data.year, "2024");
  assert.strictEqual(data.zoteroNotes, "### 核心观点\n\n本文提出 **新框架**。\n- 方法可靠");
  assert(data.zoteroLink.includes("zotero://select/library/items/ABC12345"));
  const rendered = plugin.renderObsidianTemplate(plugin.DEFAULT_OBSIDIAN_TEMPLATE, data);
  assert(rendered.includes('zotero_key: "ABC12345"'));
  assert(rendered.includes("# 测试：文献/方法?"));
  assert(!rendered.includes("{{title}}"));

  const first = await plugin.writeObsidianNoteForItem(item);
  assert.strictEqual(first.created, true);
  assert.strictEqual(first.tagged, true);
  const winPath = (value) => value.replace(/\//g, "\\");
  assert.strictEqual(first.path, winPath("D:/Obsidian/Vault/文献笔记/阅读/测试：文献 方法 (ABC12345).md"));
  assert(files.has(first.path));
  assert(item.tags.includes(plugin.OBSIDIAN_NOTE_TAG));
  assert(directories.has(winPath("D:/Obsidian/Vault/文献笔记/阅读")));

  item.getField = (name) => name === "abstractNote" ? "更新后的摘要" : ({
    title: "测试：文献/方法?", date: "2024-05-01", publicationTitle: "测试期刊",
    DOI: "10.1234/test", url: "https://example.org/test"
  }[name] || "");
  const second = await plugin.writeObsidianNoteForItem(item);
  assert.strictEqual(second.created, false);
  assert.strictEqual(second.path, first.path);
  assert(second.backupPath.startsWith(`${first.path}.`));
  assert.strictEqual(copied.length, 1);
  assert(files.get(first.path).includes("更新后的摘要"));

  const foreignPath = winPath("D:/Obsidian/Vault/文献笔记/阅读/测试：文献 方法 (ABC12345)-2.md");
  files.set(foreignPath, "用户手工创建的笔记");
  item.key = "ZZZ99999";
  item.getDisplayTitle = () => "测试：文献/方法?";
  const third = await plugin.writeObsidianNoteForItem(item);
  assert.strictEqual(third.path, winPath("D:/Obsidian/Vault/文献笔记/阅读/测试：文献 方法 (ZZZ99999).md"));

  // 右侧模板笔记：与工具栏按钮读写同一路径、同一模板，可读取已有内容并按需跳过备份。
  item.key = "ABC12345";
  item.getDisplayTitle = () => "测试：文献/方法?";
  const existingNote = await plugin.readObsidianNoteForItem(item);
  assert.strictEqual(existingNote.exists, true);
  assert.strictEqual(existingNote.path, first.path);
  assert.strictEqual(existingNote.relativePath, "文献笔记/阅读/测试：文献 方法 (ABC12345).md");
  assert(existingNote.content.includes('zotero_key: "ABC12345"'));
  const autoSaved = await plugin.writeObsidianContentForItem(item, `${existingNote.content}\n我的思考：自动导入`, { backup: false });
  assert.strictEqual(autoSaved.path, first.path);
  assert.strictEqual(autoSaved.backupPath, "");
  const rereadNote = await plugin.readObsidianNoteForItem(item);
  assert(rereadNote.content.includes("我的思考：自动导入"));
  const manualSaved = await plugin.writeObsidianContentForItem(item, `${rereadNote.content}\n补充`, { backup: true });
  assert(manualSaved.backupPath.startsWith(`${first.path}.`));
  const freshItem = { ...item, key: "NEWKEY99", tags: [], getTags: () => [], addTag(tag) { freshItem.tags.push(tag); }, getNotes: () => [] };
  const freshNote = await plugin.readObsidianNoteForItem(freshItem);
  assert.strictEqual(freshNote.exists, false);
  assert.strictEqual(freshNote.content, plugin.renderObsidianTemplate(plugin.getObsidianConfig().template, plugin.getObsidianItemData(freshItem)));

  // 笔记侧栏字段开关与模板 YAML 字段检测。
  assert.deepStrictEqual([...plugin.getObsidianNoteFields()], ["研究问题", "方法数据", "核心结论", "我的判断", "tags"]);
  const savedFields = plugin.setObsidianNoteFields(["研究问题", "标签", "tags", "方法数据"]);
  assert.deepStrictEqual([...savedFields], ["研究问题", "tags", "方法数据"]);
  assert.deepStrictEqual([...plugin.getObsidianNoteFields()], ["研究问题", "tags", "方法数据"]);
  plugin.setObsidianNoteFields(plugin.DEFAULT_OBSIDIAN_NOTE_FIELDS);
  assert.deepStrictEqual([...plugin.getObsidianTemplateFields("---\ntype: literature-note\n研究问题: \"\"\ntags:\n---\n# T")], ["type", "研究问题", "tags"]);

  // AI 问答写入条目笔记的 HTML：安全转义并包含模式/来源。
  const defaultPrompts = plugin.getAssistantPrompts();
  assert.ok(defaultPrompts.some((item) => item.label === "总结本文内容"));
  assert.ok(defaultPrompts.some((item) => item.label === "总结当前页面"));
  const savedPrompts = plugin.setAssistantPrompts([
    { id: "a", label: "自定义", prompt: "请总结全文" },
    { id: "a", label: "重复 ID", prompt: "另一条" },
    { id: "empty", label: "空", prompt: "   " }
  ]);
  assert.equal(savedPrompts.length, 2);
  assert.notEqual(savedPrompts[0].id, savedPrompts[1].id, "重复提示词 ID 应自动改写");
  assert.deepEqual([...plugin.getAssistantPrompts()].map((item) => item.label), ["自定义", "重复 ID"]);
  plugin.setAssistantPrompts(plugin.DEFAULT_ASSISTANT_PROMPTS);
  const mainDefaultPrompts = plugin.getAssistantPrompts("main");
  assert.ok(mainDefaultPrompts.some((item) => item.label === "对比所选文献"), "主界面应有独立默认提示词");
  assert.ok(mainDefaultPrompts.some((item) => item.label === "提炼研究空白"));
  const savedMainPrompts = plugin.setAssistantPrompts("main", [{ id: "m1", label: "主界面自定义", prompt: "请对比这些论文的方法。" }]);
  assert.equal(savedMainPrompts.length, 1);
  assert.deepEqual([...plugin.getAssistantPrompts("main")].map((item) => item.label), ["主界面自定义"]);
  assert.deepEqual([...plugin.getAssistantPrompts("reader")].map((item) => item.label).slice(0, 4), ["总结本文内容", "总结当前页面", "解释核心概念", "分析研究方法"], "阅读界面与主界面提示词互不覆盖");
  assert.equal(plugin.MAIN_ASSISTANT_PROMPTS_PREF, "remarks-column.assistant.prompts.main");
  plugin.setAssistantPrompts("main", plugin.DEFAULT_MAIN_ASSISTANT_PROMPTS);
  const qaHtml = plugin.renderAssistantQANoteHTML({
    question: "Why <b>?", answer: "## A\n- **point**", contextMode: "annotations", model: "m",
    sources: [{ title: "P&Q" }]
  }, { getDisplayTitle: () => "T" });
  assert.match(qaHtml, /AI 问答：Why &lt;b&gt;\?/);
  assert.match(qaHtml, /<h4>A<\/h4>/);
  assert.match(qaHtml, /根据划线/);
  assert.match(qaHtml, /P&amp;Q/);
  assert.match(qaHtml, /data-universal-ai-qa="1"/);
  assert.match(plugin.AI_TOOLBAR_ICON, /^ai\.svg$/);
  assert(fs.existsSync("./ai.svg"), "主界面 AI 按钮图标必须存在");

  preferences.set(plugin.OBSIDIAN_VAULT_PREF, "relative/path");
  await assert.rejects(() => plugin.writeObsidianNoteForItem(item), /绝对路径/);
  await assert.rejects(() => plugin.readObsidianNoteForItem(item), /绝对路径/);
  console.log("obsidian tests passed");
})().catch((error) => { console.error(error); process.exit(1); });
