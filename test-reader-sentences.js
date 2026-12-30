const assert = require('node:assert/strict');
const s = require('./reader-sentences.js');
const study = require('./reader-study.js');

(async () => {
  const text = 'Dr. Smith studies perception. A second finding follows.';
  const sentences = s.split(text);
  assert.equal(sentences.length, 2);
  assert(sentences.every(p => text.slice(p.start, p.end) === p.source));
  const block = { text: 'First sentence. Second sentence.', translated: '第一句。第二句。' };
  const pairs = s.validatePairs(block, [{ source: 'First sentence.', target: '第一句。' }, { source: 'Second sentence.', target: '第二句。' }]);
  assert.equal(pairs[1].start, 16);
  assert.throws(() => s.validatePairs(block, [{ source: block.text, target: block.translated }]), /整段/);
  assert.throws(() => s.validatePairs(block, [{ source: 'First sentence.', target: '改写。' }]), /修改或遗漏/);
  assert.throws(() => s.validatePairs(block, pairs.slice(0, 1)), /完整段落/);
  const translated = await s.translate([{ ...block, index: 7 }], async units => units.map(p => ({ index: p.index, translated: '译句' + p.index + '。' })), {});
  assert.equal(translated[0].sentences.length, 2);
  const missing = await s.translate([{ ...block, index: 7 }], async () => [{ index: 1, translated: '一句' }], {});
  assert.equal(missing[0].translated, '', '漏句时不得保存不完整段落');
  const merged = [{ text: 'One. Two.' }];
  s.migrateTranslations(merged, [{ text: 'One.', translated: '一。' }, { text: 'Two.', translated: '二。' }]);
  assert.equal(merged[0].translated, '一。二。');
  const chars = (value, y = 70) => [...value].map((c, i) => ({ c, rect: [10 + i * 2, y, 12 + i * 2, y + 5], offset: i }));
  const original = { text: 'First. Second.', pageNumber: 1, box: { left: .05, top: .2, width: .8, height: .2 } };
  const data = new Map([[1, { viewBox: [0, 0, 100, 100], chars: chars(original.text) }]]);
  const position = s.sentencePosition(original, s.split(original.text)[1], data);
  assert.equal(position.offset, 7);
  assert.equal(position.rects[0][0], 24);
  const imperfect={...original,text:'First. A later extraction error.'};
  assert(s.sentencePosition(imperfect,s.split(imperfect.text)[0],data).rects.length,'后续段落提取瑕疵不得阻止当前准确原句的定位');
  assert.throws(()=>s.sentencePosition(imperfect,s.split(imperfect.text)[1],data),/唯一核对/,'仍须拒绝原文中不存在的句子');
  assert.throws(()=>s.sentencePosition(imperfect,s.split(imperfect.text)[0],new Map([[1,{viewBox:[0,0,100,100],chars:chars('First. First.')}]])),/唯一核对/,'不得猜测重复原句位置');
  assert(s.intersects(position, position));
  assert(!s.intersects(position, { pageIndex: 2, rects: position.rects }));
  const ligature = { ...original, text: 'office.' };
  assert(s.sentencePosition(ligature, s.split(ligature.text)[0], new Map([[1, { viewBox: [0,0,100,100], chars: chars('oﬃce.') }]])).rects.length);
  assert.throws(() => s.sentencePosition(original, s.split(original.text)[0], new Map([[1, { viewBox: [0,0,100,100], chars: chars('Something else.') }]])), /唯一核对/);
  const spanning = { text: 'First second.', parts: [
    { pageNumber: 1, box: original.box, start: 0, end: 5 },
    { pageNumber: 2, box: original.box, start: 6, end: 13 }
  ] };
  data.set(1, { viewBox: [0,0,100,100], chars: chars('First') });
  data.set(2, { viewBox: [0,0,100,100], chars: chars('second.') });
  assert(s.sentencePosition(spanning, { start: 0, end: 13 }, data).nextPageRects);

  const line = (text, left, top, width, height = 12) => ({ text, left, top, width, height });
  const unequal = study.pageBlocks([
    line('Paper title first line', 40, 30, 510, 20), line('and its second line', 40, 54, 500, 20),
    ...Array.from({ length: 6 }, (_, i) => line('Author information ' + i, 40, 120 + i * 16, 115)),
    ...Array.from({ length: 6 }, (_, i) => line('Abstract continues ' + i, 195, 120 + i * 16, 355))
  ], 600, 800, 1);
  assert.equal(unequal[0].text, 'Paper title first line and its second line');
  assert(unequal.some(p => p.text.includes('Abstract continues 5') && !p.text.includes('Author')), '不等宽摘要栏不得与作者信息交织');
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"><div id="page"></div></div></div></body></html>', { pretendToBeVisual: true });
  const doc = dom.window.document, marks = [], stored = { value: null };
  let annotationChanged, removedObservers = 0;
  const sourceText = 'First. Second.';
  const pdf = { numPages: 1, fingerprints: ['sentence-ui'], getPage: async () => ({
    getViewport: () => ({ width: 100, height: 100, scale: 1, transform: [1,0,0,-1,0,100] }),
    getTextContent: async () => ({ items: [{ str: sourceText, width: 70, transform: [5,0,0,5,10,75] }] })
  }), getPageData: async () => ({ viewBox: [0,0,100,100], chars: chars(sourceText,75) }) };
  const app = { pdfDocument: pdf, pdfViewer: { container: doc.querySelector('#pdf'), getPageView: () => ({ div: doc.querySelector('#page') }) } };
  const reader = { _internalReader: { _primaryView: { _iframeWindow: { PDFViewerApplication: app } } } };
  const api = { css: '', config: () => ({ target: '中文', model: 'fixture' }), configured: () => true,
    source: async () => ({ id: 'sentence-ui', signature: 'fixture' }), readCache: async () => stored.value,
    writeCache: async data => { stored.value = JSON.parse(JSON.stringify(data)); }, batches: p => [p],
    translate: p => s.translate(p, async units => units.map(u => ({ index: u.index, translated: u.index === 1 ? '第一句。' : '第二句。' })), {}),
    annotations: async () => marks, annotate: async mark => marks.push(mark), close: () => {},
    observeAnnotations: callback => { annotationChanged = callback; return () => removedObservers++; } };
  const state = study.create(reader, doc, api);
  await state.ready;
  const settle = async predicate => { for (let i=0; i<40 && !predicate(); i++) await new Promise(r => setTimeout(r,5)); assert(predicate()); };
  doc.querySelector('[data-action="translate"]').click();
  await settle(() => !state.data.busy && doc.querySelectorAll('[data-sentence]').length === 2);
  marks.push({key:'source-annotation',type:'underline',text:'Second.',comment:'原文已有批注',position:{pageIndex:0,rects:[[24,75,38,80]]}});
  annotationChanged();
  await settle(()=>!!doc.querySelector('[data-sentence="1"].uprs-highlighted'));
  assert(doc.querySelector('[data-sentence="1"].uprs-highlighted').textContent.includes('第二句'),'原文批注应映射到真实中文译句');
  marks.length=0;annotationChanged();await settle(()=>!doc.querySelector('.uprs-highlighted'));
  const target = doc.querySelectorAll('[data-sentence]')[1];
  const range = doc.createRange(); range.setStart(target.firstChild,1); range.setEnd(target.firstChild,3);
  doc.getSelection().addRange(range); target.dispatchEvent(new dom.window.MouseEvent('mouseup',{bubbles:true}));
  assert.equal(state.selected.length,1,'译文部分选区应匹配一个完整原句');
  assert.equal(state.selected[0].index,1,'不得错误选择相邻句子');
  doc.querySelector('[data-action="highlight"]').click();
  await settle(() => !state.marking && marks.length === 1);
  assert.equal(marks[0].text,'Second.');
  assert.equal(marks[0].position.offset,7);
  assert(target.classList.contains('uprs-highlighted'));
  assert.equal(stored.value.paragraphs[0].sentences.length,2,'句子对应须随缓存保存');
  const size = state.fontSize; doc.querySelector('[data-action="larger"]').click(); assert.equal(state.fontSize,size+1);
  doc.querySelector('.uprs-divider').dispatchEvent(new dom.window.KeyboardEvent('keydown',{ key:'ArrowRight' }));
  assert.equal(state.split,52);
  state.destroy();
  const reopened = study.create(reader, doc, api); await reopened.ready;
  await settle(() => !!doc.querySelector('[data-sentence="1"].uprs-highlighted'));
  marks.length = 0; annotationChanged();
  await settle(() => !doc.querySelector('.uprs-highlighted'));
  reopened.destroy();
  delete stored.value.paragraphs[0].sentences;
  let finishAlignment,alignmentCalls=0;
  api.align=async block=>{alignmentCalls++;await new Promise(resolve=>{finishAlignment=resolve;});return s.validatePairs(block,[{source:'First.',target:'第一句。'},{source:'Second.',target:'第二句。'}]);};
  const navigations=[];app.pdfViewer.scrollPageIntoView=options=>navigations.push(options);
  const legacy=study.create(reader,doc,api);await legacy.ready;
  assert.equal(alignmentCalls,0,'阅读时不得自动发起旧译文对齐');
  const raw=doc.querySelector('.uprs-translation');
  const pendingRange=doc.createRange();pendingRange.setStart(raw.firstChild,5);pendingRange.setEnd(raw.firstChild,7);
  doc.getSelection().removeAllRanges();doc.getSelection().addRange(pendingRange);doc.dispatchEvent(new dom.window.Event('selectionchange'));
  assert.equal(legacy.pendingSelection.length,1,'后台对齐期间也必须能选中译文进行批注');
  const input=doc.querySelector('[data-comment]');input.focus();input.value='这是我的批注';
  doc.dispatchEvent(new dom.window.Event('selectionchange'));
  assert(!doc.querySelector('.uprs-selection').hidden,'输入批注不得使工具条消失');
  doc.querySelector('[data-action="comment"]').click();finishAlignment();
  await settle(()=>!legacy.marking && marks.length===1);
  assert.equal(alignmentCalls,1,'保存批注应复用正在进行的对齐请求');
  assert.equal(marks[0].comment,'这是我的批注');assert.equal(marks[0].text,'Second.');
  await settle(()=>!!doc.querySelector('[data-sentence="1"].uprs-highlighted'));
  assert.equal(doc.querySelector('.uprs-note'),null,'批注只在原生批注侧栏显示，不在重排末尾追加卡片');
  assert.equal(navigations.length,0,'独立滚动保存批注时不应强制滚动原文');
  const nativeTools=[];api.setAnnotationTool=tool=>nativeTools.push(tool);
  marks.length=0;const toolButton=doc.querySelector('[data-action="tool-highlight"]');toolButton.focus();toolButton.click();
  const automaticTarget=doc.querySelector('.uprs-translation [data-sentence="0"]'),automaticRange=doc.createRange();
  automaticRange.setStart(automaticTarget.firstChild,1);automaticRange.setEnd(automaticTarget.firstChild,3);
  doc.getSelection().removeAllRanges();doc.getSelection().addRange(automaticRange);
  automaticTarget.dispatchEvent(new dom.window.MouseEvent('mouseup',{bubbles:true}));
  await settle(()=>!legacy.marking&&marks.length===1);
  assert.equal(marks[0].text,'First.','启用固定划线工具后，中文选区应直接生成对应原句批注');
  assert.equal(nativeTools.length,0,'HTML 划线不应改变原 PDF 的选区工具');toolButton.click();
  doc.querySelector('[data-mode="original"]').click();
  await settle(()=>navigations.length>=1);
  legacy.destroy();dom.window.close();
  assert.equal(removedObservers,3,'关闭阅读器应注销批注监听');
  console.log('reader-sentences: alignment, missing units, cache migration, exact native coordinates, cross-page and abstract columns passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
