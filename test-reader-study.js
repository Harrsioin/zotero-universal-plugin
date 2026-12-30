const assert = require("node:assert/strict");
const fs = require("node:fs");
const study = require("./reader-study.js");

const line = (text, top, left = 40, width = 220, height = 12) => ({ text, top, left, width, height });
const fixture = () => [
  line("A full width title", 35, 40, 520, 20),
  ...Array.from({ length: 5 }, (_, i) => line(`Left column line ${i} words continue`, 100 + i * 16)),
  ...Array.from({ length: 5 }, (_, i) => line(`Right column line ${i} words continue`, 100 + i * 16, 330)),
  line("A section across both columns", 220, 40, 520, 16),
  ...Array.from({ length: 5 }, (_, i) => line(`Bottom left ${i} continues`, 260 + i * 16)),
  ...Array.from({ length: 5 }, (_, i) => line(`Bottom right ${i} continues`, 260 + i * 16, 330))
];
const parsed = study.pageBlocks(fixture(), 600, 800, 1);
assert.deepEqual(parsed.map(b => b.column), [2, 0, 1, 2, 0, 1]);
assert(parsed[1].text.includes("Left column line 4"));
assert(!parsed[1].text.includes("Right column"), "双栏同高度文字不得横向拼接");
assert.equal(parsed[0].kind, "heading");
assert.equal(parsed[3].text, "A section across both columns");
assert(parsed.every(b => b.box.top >= 0 && b.box.top < 1));
const brokenWord = study.pageBlocks([line("This describes an inter-", 100), line("sectional perspective", 116)], 600, 800, 1);
assert.equal(brokenWord.length, 1);
assert.match(brokenWord[0].text, /intersectional/);

const points = [{ pdf: 20, text: 0 }, { pdf: 120, text: 200 }, { pdf: 320, text: 300 }];
assert.equal(study.interpolate(points, 70, "pdf", "text"), 100);
assert.equal(study.interpolate(points, 100, "text", "pdf"), 70);
assert.equal(study.interpolate(points, -30, "text", "pdf"), 20);
assert.equal(study.interpolate([], 10, "pdf", "text"), null);

function pdfFixture() {
  const reads = [];
  const pdf = {
    fingerprints: ["fixture-pdf"], numPages: 3,
    async getPage(number) {
      reads.push(number);
      const items = number === 2 ? [] : [line(`Body of page ${number} with enough words to translate.`, 100),
        line("A distinct second body paragraph.",180),line("Repeated journal header", 20, 40, 300)];
      return {
        getViewport: () => ({ width: 600, height: 800, scale: 1, transform: [1, 0, 0, -1, 0, 800] }),
        getTextContent: async () => ({ items: items.map(x => ({ str: x.text,
          transform: [x.height, 0, 0, x.height, x.left, 800 - x.top - x.height * 0.85],
          width: x.width, height: x.height })) })
      };
    }
  };
  return { pdf, reads };
}
function fakeAPI(store, sourceID = "fixture/1") {
  return {
    config: () => ({ target: "中文", model: "test-model" }), configured: () => true,
    source: async () => ({ id: sourceID, signature: "size:mtime", title: "Fixture" }),
    readCache: async () => store.value ? JSON.parse(JSON.stringify(store.value)) : null,
    writeCache: async data => { store.writes++; store.value = JSON.parse(JSON.stringify(data)); },
    batches: pending => pending.map(p => [p]),
    translate: async batch => batch.map(p => ({ index: p.index, translated: `译文 ${p.index}` }))
  };
}

(async () => {
  const first = pdfFixture(), store = { writes: 0 };
  // Firefox 的异步返回对象重新带上 Xray 包装：原型方法仅在 wrappedJSObject 上。
  // PDF 方法的对象参数还必须属于 PDF 窗口；否则 viewport 会产生 NaN。
  const wrappedPDF = pdfFixture();
  const getPage = wrappedPDF.pdf.getPage;
  wrappedPDF.pdf.getPage = async number => {
    const page = await getPage(number);
    const viewport = page.getViewport;
    page.getViewport = options => {
      assert.equal(options.pdfRealm, true, "viewport 参数必须复制到 PDF 窗口");
      return viewport(options);
    };
    return { wrappedJSObject: page };
  };
  const wrapped = await study.parseDocument(wrappedPDF.pdf, () => {}, () => false,
    options => ({ ...options, pdfRealm: true }));
  assert.deepEqual(wrapped.emptyPages, [2]);
  assert(wrapped.paragraphs.every(b => Number.isFinite(b.box.top)));
  const continuationPDF={numPages:2,getPage:async number=>({
    getViewport:()=>({width:600,height:800,scale:1,transform:[1,0,0,-1,0,800]}),
    getTextContent:async()=>({items:(number===1?[line('A continuing sentence',650),line('https://doi.org/10.1000/fixture',720)]:[line('ends here.',80)]).map(x=>({str:x.text,width:x.width,transform:[x.height,0,0,x.height,x.left,800-x.top-x.height*.85]}))})
  })};
  const continuation=await study.parseDocument(continuationPDF,()=>{});
  assert(continuation.paragraphs.some(b=>b.text==='A continuing sentence ends here.'),'跨页正文不得被 DOI 页脚抢占接续');
  assert(!continuation.paragraphs.some(b=>b.text.includes('doi.org')),'出版信息不进入阅读内容');
  await assert.rejects(study.parseDocument({ numPages: 1, getPage: async () => ({
    getViewport: () => ({ width: NaN, height: NaN }),
    getTextContent: () => { throw Error("尺寸无效时不得继续或保存错误解析"); }
  }) }, () => {}), /尺寸无效/);
  const api = fakeAPI(store);
  const progress = [];
  const data = await study.loadDocument({ pdfDocument: first.pdf }, api, (...args) => progress.push(args));
  assert.deepEqual(first.reads, [1, 2, 3], "整篇解析不得依赖渲染过的页面");
  assert.deepEqual(progress, [[1, 3], [2, 3], [3, 3]]);
  assert(!data.paragraphs.some(b=>b.text.includes("Repeated journal header")),"重复页眉必须过滤，滚动测试只使用真实正文块");
  assert.deepEqual(data.emptyPages, [2], "扫描或无文本页须明确保留状态，不能声称全文完成");
  assert.equal(store.writes, 1, "解析结果立即持久化");
  assert(study.cacheValid(store.value, data.identity));
  assert(!study.cacheValid(store.value, data.identity + "changed"));
  assert(!study.cacheValid({ ...store.value, schema: 100 }, data.identity));
  let cancelled = false;
  await study.translateMissing(data, api, () => { cancelled = true; }, () => cancelled);
  assert.equal(data.paragraphs.filter(p => p.translated).length, 1);
  assert.equal(store.value.paragraphs.filter(p => p.translated).length, 1, "停止后已完成译文必须落盘");
  assert.equal(data.busy, false);
  const calls = [];
  const resumeAPI = { ...api, translate: async batch => { calls.push(...batch.map(p => p.index)); return api.translate(batch); } };
  await study.translateMissing(data, resumeAPI, () => {});
  assert(!calls.includes(1), "续译不能再次请求已有译文");
  assert.equal(data.paragraphs.filter(p => p.translated).length, data.paragraphs.length);
  // 换一个源身份清除会话复用，模拟从磁盘载入；缓存只匹配自己的身份。
  const second = pdfFixture();
  const cachedAPI = fakeAPI(store, "fixture/reopen");
  const reopenedIdentity = JSON.stringify([1, "fixture/reopen", "size:mtime", second.pdf.fingerprints, 3, "中文"]);
  store.value.identity = reopenedIdentity;
  const reopened = await study.loadDocument({ pdfDocument: second.pdf }, cachedAPI, () => {});
  assert.equal(second.reads.length, 0, "重开优先读缓存，不再解析或请求 AI");
  assert.equal(reopened.paragraphs[0].translated, "译文 1");
  const changed = pdfFixture(); changed.pdf.fingerprints = ["changed-pdf"];
  await study.loadDocument({ pdfDocument: changed.pdf }, cachedAPI, () => {});
  assert.equal(changed.reads.length, 3, "替换 PDF 后不得使用旧译文");
  const migrationStore = { writes: 0, value: JSON.parse(JSON.stringify(data)) };
  migrationStore.value.identity = JSON.stringify([1, "fixture/migration", "size:mtime", first.pdf.fingerprints, 3, "中文"]);
  delete migrationStore.value.parserVersion;
  let backedUp = false;
  const migrationAPI = { ...fakeAPI(migrationStore,"fixture/migration"), backupCache: async () => {
    assert(!migrationStore.value.parserVersion, "旧缓存必须在覆盖前备份"); backedUp = true;
  } };
  const migrated = await study.loadDocument({ pdfDocument: pdfFixture().pdf }, migrationAPI, () => {});
  assert.equal(backedUp,false,"仅打开旧解析不得备份或重解析");
  assert.equal(migrated.parserVersion,undefined);
  assert.equal(migrated.parserOutdated,true);
  assert.equal(migrated.paragraphs[0].translated,"译文 1");
  const crossPagePDF = { numPages:2, getPage: async number => ({
    getViewport: () => ({ width:600,height:800,scale:1,transform:[1,0,0,-1,0,800] }),
    getTextContent: async () => ({ items: (number === 1 ? [
      line("Abstract This is an unfinished",650,195,355),line("sentence that",666,195,355),line("Copyright footer.",760,40,520,8)
    ] : [line("continues on the following page.",80,195,355),line("INTRODUCTION",150,40,160,16),line("New body paragraph.",190,40,520)]).map(x=>({
      str:x.text,width:x.width,transform:[x.height,0,0,x.height,x.left,800-x.top-x.height*.85]
    })) })
  }) };
  const crossPage = await study.parseDocument(crossPagePDF,()=>{});
  assert.equal(crossPage.paragraphs[0].parts.length,3,"页脚不应阻止摘要接续");
  assert.equal(crossPage.paragraphs[0].text,"Abstract This is an unfinished sentence that continues on the following page.");

  const failureData = JSON.parse(JSON.stringify(data));
  failureData.paragraphs.forEach(p => delete p.translated);
  let n = 0;
  await assert.rejects(study.translateMissing(failureData, { ...api,
    translate: async batch => { if (++n === 2) throw Error("network interrupted"); return api.translate(batch); }
  }, () => {}), /network interrupted/);
  assert.equal(failureData.busy, false);
  assert.equal(store.value.paragraphs.filter(p => p.translated).length, 1, "后续接口失败不应丢失前批译文");
  await assert.rejects(study.translateMissing(failureData, { ...api, writeCache: async () => { throw Error("disk full"); } }, () => {}), /disk full/);
  assert.equal(failureData.saved, false, "写入失败不能显示已保存");

  const { JSDOM } = await import("jsdom");
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="split-view"><div id="pdf-scroll"><div id="page1"></div><div id="page3"></div></div></div></body></html>', { pretendToBeVisual: true });
  const doc = dom.window.document;
  dom.window.HTMLElement.prototype.scrollIntoView = function () {
    const host = this.closest(".uprs-content");
    if (host) host.scrollTop += this.getBoundingClientRect().top - host.getBoundingClientRect().top;
  };
  const container = doc.querySelector("#pdf-scroll");
  container.getBoundingClientRect = () => ({ top: 112, height: 600 });
  for (const number of [1, 3]) doc.querySelector(`#page${number}`).getBoundingClientRect = () => ({
    top: 112 + (number - 1) * 820 - container.scrollTop, height: 800, width: 600
  });
  const pageView = index => ({ div: doc.querySelector(`#page${index + 1}`),
    viewport: { width: 600, height: 800, convertToPdfPoint: (x, y) => [x, 800 - y] } });
  const app = { pdfDocument: second.pdf, pdfViewer: { container, getPageView: pageView,
    scrollPageIntoView: ({ pageNumber }) => { container.scrollTop = (pageNumber - 1) * 820; } } };
  const reader = { _internalReader: { _primaryView: { _iframeWindow: { PDFViewerApplication: app } } } };
  const uiAPI = { ...cachedAPI, css: fs.readFileSync("reader-study.css", "utf8"), close: () => state.destroy() };
  const state = study.create(reader, doc, uiAPI);
  await state.ready;
  assert(state.data, "PDF.js 应通过 Zotero 内部 primaryView 找到");
  const content = doc.querySelector(".uprs-content");
  content.getBoundingClientRect = () => ({ top: 112, height: 600 });
  const measure = () => {
    [...doc.querySelectorAll(".uprs-block")].forEach((node, i) => {
      node.getBoundingClientRect = () => ({ top: 112 + i * 160 - content.scrollTop, bottom: 260 + i * 160 - content.scrollTop });
    });
  };
  const frame = () => new Promise(resolve => dom.window.requestAnimationFrame(() => resolve()));
  measure();
  for (const mode of ["original", "reflow", "translation", "bilingual"]) {
    doc.querySelector(`[data-mode="${mode}"]`).click();
    assert.equal(doc.body.dataset.universalStudyMode, mode);
    assert.equal(doc.querySelectorAll(".uprs-original").length, mode === "reflow" ? state.data.paragraphs.length : 0);
    measure(); await frame();
  }
  const sourcePositions = state.data.paragraphs.map(b => (b.pageNumber - 1) * 820 + b.box.top * 800);
  doc.querySelector('[data-action="sync"]').click();
  container.scrollTop = sourcePositions[1] - 24;
  container.dispatchEvent(new dom.window.Event("wheel"));
  container.dispatchEvent(new dom.window.Event("scroll"));
  await frame();
  assert(Math.abs(content.scrollTop - 136) < 1, "PDF 滚动应按段落坐标驱动右侧");
  content.scrollTop = 296;
  content.dispatchEvent(new dom.window.Event("wheel"));
  content.dispatchEvent(new dom.window.Event("scroll"));
  await frame();
  assert(Math.abs(container.scrollTop - (sourcePositions[2] - 24)) < 1, "译文滚动应反向驱动 PDF");
  const previous = container.scrollTop;
  container.dispatchEvent(new dom.window.Event("scroll")); await frame();
  assert.equal(container.scrollTop, previous, "程序滚动事件不得反向抖动");
  state.destroy();
  assert(!doc.querySelector("#universal-plugin-reader-translate-panel"));
  assert(!doc.body.classList.contains("universal-plugin-study-open"));
  dom.window.close();
  console.log("reader-study: column order, full parsing, persistent cache, resume, four modes and bidirectional anchors passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
