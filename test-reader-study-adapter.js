const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { fileURLToPath, pathToFileURL } = require("node:url");

(async () => {
  const { JSDOM } = await import("jsdom");
  const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zotero-study-adapter-"));
  const paperPath = path.join(testRoot, "论文.pdf");
  fs.writeFileSync(paperPath, "test-only attachment");
  class LocalFile {
    constructor(value) { this.path = value; }
    initWithPath(value) { this.path = value; }
    append(value) { this.path = path.join(this.path, value); }
    clone() { return new LocalFile(this.path); }
    exists() { return fs.existsSync(this.path); }
    create() { fs.mkdirSync(this.path); }
    get fileSize() { return fs.statSync(this.path).size; }
    get lastModifiedTime() { return fs.statSync(this.path).mtimeMs; }
  }
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="split-view"><div id="viewerContainer"><div class="page"></div></div></div></body></html>', { pretendToBeVisual: true });
  let parsedPages = 0, requests = 0, scripts = 0, writes = 0;
  const timerOwner = { setTimeout(callback, delay) {
    assert.equal(this,timerOwner,"跨作用域定时器必须保留 Window 接收对象"); return setTimeout(callback,delay);
  }, clearTimeout(id) { assert.equal(this,timerOwner); clearTimeout(id); } };
  const attachment = { id: 2, key: "TESTKEY1", libraryID: 1, parentID: 1, getFilePathAsync: async () => paperPath };
  const parent = { getDisplayTitle: () => "Adapter fixture", getAttachments:()=>[] };
  const readURL = url => fs.readFileSync(url.startsWith("file:") ? fileURLToPath(url) : url, "utf8");
  const preferences = new Map([
    ["remarks-column.translate.apiUrl", "https://fixture.invalid/v1/chat/completions"],
    ["remarks-column.translate.apiKey", "fixture-only"],
    ["remarks-column.translate.model", "fixture-model"],
    ["remarks-column.translate.target", "简体中文"]
  ]);
  const context = { module: { exports: {} }, setTimeout, clearTimeout, console,
    Components: { utils: { cloneInto: (value, pdfWindow) => {
      assert(pdfWindow?.PDFViewerApplication, "参数须复制到解析器所在窗口");
      return { ...value, pdfRealm: true };
    } },
      interfaces: { nsIFile: { DIRECTORY_TYPE: 1 } },
      classes: { "@mozilla.org/file/local;1": { createInstance: () => new LocalFile() } } },
    Services: { appinfo: { OS: "WINNT" }, dirsvc: { get: () => new LocalFile(testRoot) },
      io: { newFileURI: file => ({ spec: pathToFileURL(file.path).href }) },
      scriptloader: { loadSubScript: (url, scope) => { scripts++; vm.runInNewContext(readURL(url), scope); } } },
    Zotero: { getMainWindows:()=>[], getMainWindow: () => timerOwner, Items: { get: id => id === 2 ? attachment : parent },
      Prefs: { get: key => preferences.get(key) },
      File: { getContentsFromURL: readURL, getContentsFromURLAsync: async url => readURL(url),
        putContentsAsync: async (file, value) => {
          writes++; fs.writeFileSync(file.path + ".tmp", value); fs.renameSync(file.path + ".tmp", file.path);
        } },
      Notifier: { registerObserver: () => 1, unregisterObserver: () => {} },
      HTTP: { request: async () => { requests++; return { response: { choices: [{ message: { content: "[1] 适配层保存验证译文" } }] } }; } }
    }
  };
  vm.runInNewContext(fs.readFileSync("bootstrap.js", "utf8"), context);
  const runtime = context.module.exports;
  const doc = dom.window.document;
  const pdf = { numPages: 1, fingerprints: ["adapter-fixture"], getPage: async () => {
    parsedPages++;
    return { wrappedJSObject: { getViewport: options => {
      assert.equal(options.pdfRealm, true);
      return { width: 600, height: 800, scale: 1, transform: [1, 0, 0, -1, 0, 800] };
    }, getTextContent: async () => ({ items: [{ str: "A paragraph for testing persistent translation.", transform: [12, 0, 0, 12, 40, 700], width: 450, height: 12 }] }) } };
  } };
  const app = { pdfDocument: pdf, pdfViewer: { container: doc.querySelector("#viewerContainer"),
    getPageView: () => ({ div: doc.querySelector(".page") }) } };
  const reader = { itemID: 2, _internalReader: { _primaryView: { _iframeWindow: { PDFViewerApplication: app } } } };
  try {
    let state = runtime.showReaderTranslatePanel(reader, doc);
    await state.ready;
    assert(state.data);
    assert.equal(scripts, 5, "bootstrap 必须加载句子、版面、存档、阅读器和隐藏文库绘制脚本");
    const cacheDir = path.join(testRoot, "universal-plugin-reading");
    const cachePath = path.join(cacheDir, fs.readdirSync(cacheDir)[0]);
    assert.equal(JSON.parse(fs.readFileSync(cachePath, "utf8")).paragraphs.length, 1);
    doc.querySelector('[data-action="translate"]').click();
    for (let i = 0; i < 30 && !state.data.paragraphs[0].translated; i++) await new Promise(r => setTimeout(r, 5));
    for (let i = 0; i < 30 && state.data.busy; i++) await new Promise(r => setTimeout(r, 5));
    assert.equal(requests, 1);
    assert.equal(state.data.saved, true);
    assert.equal(JSON.parse(fs.readFileSync(cachePath, "utf8")).paragraphs[0].translated, "适配层保存验证译文");
    runtime.closeReaderTranslatePanel(reader);
    state = runtime.showReaderTranslatePanel(reader, doc);
    await state.ready;
    assert.equal(state.data.paragraphs[0].translated, "适配层保存验证译文");
    assert.equal(parsedPages, 1, "关闭后从实际缓存文件恢复，不重复解析");
    assert.equal(requests, 1, "恢复缓存不产生网络请求");
    assert.equal(writes, 2, "一次解析保存和一次翻译批次保存");
    runtime.closeReaderTranslatePanel(reader);
    const oldCache = JSON.parse(fs.readFileSync(cachePath,'utf8')); delete oldCache.parserVersion;
    fs.writeFileSync(cachePath,JSON.stringify(oldCache));
    state = runtime.showReaderTranslatePanel(reader,doc); await state.ready;
    assert.equal(state.data.parserVersion,undefined);
    assert.equal(parsedPages,1,"插件升级后也不得自动重解析");
    assert.equal(state.data.paragraphs[0].translated,"适配层保存验证译文");
    assert.equal(requests,1,"升级版面复用已有译文不调用 AI");
    assert.equal(fs.readFileSync(cachePath,'utf8'),JSON.stringify(oldCache),"仅打开旧解析不得覆盖原缓存");
    runtime.closeReaderTranslatePanel(reader);
    const annotationItems = [];
    attachment.getAnnotations = () => annotationItems;
    let editable = true, nativeWrites = 0, updatedReader = 0,commentWrites=0;
    context.Zotero.Items.get=id=>id===2?attachment:id===1?parent:annotationItems.find(item=>item.id===id);
    context.Zotero.Libraries = { get: () => ({ editable }) };
    context.Zotero.DataObjectUtilities = { generateKey: () => 'TESTMARK' };
    context.Zotero.Annotations = { saveFromJSON: async (parent, json) => {
      assert.equal(parent, attachment);
      assert.equal(json.type, 'underline');
      assert.equal(json.text, 'Exact source sentence.');
      assert.equal(json.comment, '译文：准确对应的译句。');
      assert.equal(json.sortIndex, '00000|000007|00000');
      assert(!('offset' in json.position));
      nativeWrites++;
      const item = { id:99,key: json.key, annotationType: json.type, annotationColor: json.color, annotationComment:json.comment, annotationPosition: JSON.stringify(json.position),saveTx:async()=>{commentWrites++;} };
      annotationItems.push(item); return item;
    } };
    reader.setAnnotations = async items => { assert.equal(items[0], annotationItems[0]); updatedReader++; };
    const annotation = { type: 'underline', text: 'Exact source sentence.', translation: '准确对应的译句。',
      color: '#2ea8e5', position: { pageIndex: 0, rects: [[10,20,80,30]], offset: 7 } };
    await runtime.saveStudyAnnotation(reader, attachment, annotation);
    await runtime.saveStudyAnnotation(reader, attachment, annotation);
    assert.equal(nativeWrites,1,'同一句同类型不应重复建立批注'); assert.equal(updatedReader,2,'已有批注也须刷新到原文阅读器');
    await runtime.saveStudyAnnotation(reader,attachment,{...annotation,comment:'我的解释'});
    assert.equal(commentWrites,1);assert.equal(nativeWrites,1);
    assert(annotationItems[0].annotationComment.includes('批注：我的解释'));
    assert.equal((await runtime.readStudyAnnotations(attachment))[0].comment,annotationItems[0].annotationComment);
    editable = false;
    await assert.rejects(runtime.saveStudyAnnotation(reader, attachment, annotation), /只读/);
    editable = true;
    await assert.rejects(runtime.saveStudyAnnotation(reader, attachment, { ...annotation, position: { pageIndex:0, rects:[[0,0,NaN,10]] } }), /坐标无效/);
    let toolbarHandler;
    context.Zotero.Reader = { registerEventListener: (type, handler) => { toolbarHandler = handler; }, unregisterEventListener: () => {} };
    const toolbar = doc.createElement('div'); toolbar.className = 'toolbar'; toolbar.innerHTML = '<div class="center tools"></div><div class="end"><div class="custom-sections"></div></div>'; doc.body.append(toolbar);
    const unregister = runtime.registerReaderTranslateToolbar();
    const appendToCustomSections = button => { const section = doc.createElement('div'); section.className = 'section'; section.append(button); toolbar.querySelector('.custom-sections').append(section); };
    toolbarHandler({ reader, doc, append: appendToCustomSections });
    const buttons = [...toolbar.querySelectorAll('.custom-sections button')];
    assert.equal(buttons.length, 3, '翻译、AI、笔记三个阅读器图标都应挂到原生自定义区域');
    assert(buttons.every(icon => icon.querySelector('svg') && !icon.querySelector('span')), '三个按钮都应为纯图标');
    assert.equal(toolbar.querySelector('.center button'), null, '不应再移动 React 中间工具区的节点');
    // 模拟 React 重渲染清空自定义区域后，重新派发 renderToolbar 能补回按钮。
    toolbar.querySelector('.custom-sections').replaceChildren();
    toolbarHandler({ reader, doc, append: appendToCustomSections });
    assert.equal(toolbar.querySelectorAll('.custom-sections button').length, 3, '工具栏重渲染后应重新补回图标');
    // 直接补丁路径（MutationObserver 回调使用）：缺少按钮时也能补回。
    toolbar.querySelector('.custom-sections').replaceChildren();
    runtime.ensureReaderToolbarButtons(reader, doc, null);
    assert.equal(toolbar.querySelectorAll('.custom-sections button').length, 3, 'ensureReaderToolbarButtons 应补回全部图标');
    // 事件触发时即便 DOM 查询不到 .toolbar，也必须优先通过 Zotero append() 注入，保证阅读器功能可见。
    const bareDoc = doc.implementation.createHTMLDocument('bare');
    const appendedButtons = [];
    assert.equal(runtime.ensureReaderToolbarButtons(reader, bareDoc, (button) => appendedButtons.push(button)), true);
    assert.equal(appendedButtons.length, 3, '无 .toolbar 时也应把三个按钮交给 append()');
    // MutationObserver 路径：哪怕没有新的 renderToolbar 事件，DOM 被清空后也会自动补回。
    toolbar.querySelector('.custom-sections').replaceChildren();
    await new Promise((resolve) => setTimeout(resolve, 220));
    assert.equal(toolbar.querySelectorAll('.custom-sections button').length, 3, 'MutationObserver 应自动补回消失的图标');
    unregister();
    console.log("reader-study adapter: script loading, atomic file round trip, close/reopen without AI passed");
  } finally {
    dom.window.close();
    // 仅清理由本测试创建的唯一临时目录。
    fs.rmSync(testRoot, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
