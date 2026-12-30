const assert=require('node:assert/strict');
const layout=require('./reader-layout.js');
const sentences=require('./reader-sentences.js');
const viewport={width:600,height:800,transform:[1,0,0,-1,0,800]};
const item=(text,left,top,width=50,height=8)=>({text,left,top,width,height});
const rules=[75,96,180].map(top=>({left:40,right:280,top,bottom:top+.5}));
const items=[item('Table 1',40,50),item('Study design and sample',40,62,200),
  item('Study',45,80,40),item('Objective',110,80,70),item('Sample',210,80,45),
  item('1',45,100,5),item('To examine',110,100,70),item('the pathway.',110,112,75),item('311',210,100,20),
  item('2',45,140,5),item('To investigate.',110,140,80),item('249',210,140,20),
  item('Participants reported greater control.',330,100,230),item('Their results were significant.',330,114,230)];
const extracted=layout.extract(items,viewport,1,{rules,images:[]});
assert.equal(extracted.blocks.length,1);
const table=extracted.blocks[0];
assert.equal(table.kind,'table');assert.equal(table.cells.length,3);assert.equal(table.cells[0].length,3);
assert.equal(table.cells[1][1].text,'To examine the pathway.');
assert.deepEqual(extracted.items.map(i=>i.text),['Participants reported greater control.','Their results were significant.']);
assert(table.units.every(u=>table.text.slice(u.start,u.end).length));
assert(!table.text.includes('Participants'),'表格不得混入右栏正文');
const graphics=layout.graphics({fnArray:[10,12,85,11,91],argsArray:[[],[120,0,0,60,100,600],['image',1,1],[],[23,[],new Float32Array([40,724.5,280,725])]]},viewport);
assert.deepEqual(graphics.images[0],{left:100,top:140,right:220,bottom:200});
assert.equal(graphics.rules[0].top,75);
const figure=layout.extract([item('Fig. 1.',90,205,30,7),item('Conceptual model.',125,205,90,7),item('Next paragraph.',90,230,100,9)],viewport,1,{rules:[],images:[{left:100,top:100,right:250,bottom:200}]} );
assert.equal(figure.blocks[0].assetLabel,'Fig. 1. Conceptual model.');
assert.deepEqual(figure.items.map(i=>i.text),['Next paragraph.']);
const grouped=layout.extract([
  item('Table 2.',40,30),item('Vegetation parameters',40,42,200),
  item('Vegetation',45,60,55),item('Slope',165,60,30),item('Mean LAI',325,60,50),
  item('ESM1',120,76,30),item('ESM1.5',210,76,40),item('ESM1',290,76,30),item('ESM1.5',390,76,40),
  item('Forest',45,100,40),item('18.2',120,100,25),item('9.0',210,100,20),item('3.4',290,100,20),item('1.7',390,100,20)
],viewport,1,{rules:[{left:40,right:480,top:55,bottom:55.5},{left:40,right:480,top:92,bottom:92.5},{left:40,right:480,top:125,bottom:125.5}],images:[]}).blocks[0];
assert.equal(grouped.cells[0].length,5,'多层表头应采用叶级列数');
assert.equal(grouped.headerGroups.length,3);
assert.equal(grouped.headerGroups[1].span,2);
assert.equal(grouped.cells[1][4].text,'1.7');
(async()=>{
  const result=(await sentences.translate([{...table,index:1}],async units=>units.map(u=>({index:u.index,translated:'译：'+u.text})),{}))[0];
  assert(result.sentences.some(s=>s.source==='311' && s.target==='311'),'数字单元格必须原样保留');
  assert(result.sentences.every(s=>table.units.some(u=>s.start>=u.start && s.end<=u.end)),'句子不可跨越不同单元格');
  assert.throws(()=>sentences.validatePairs({...table,translated:'旧译文'},[{source:table.text,target:'旧译文'}]),/跨越.*单元格/,'旧表格对齐也不得把多个单元格合成一段');
  const {JSDOM}=await import('jsdom'),study=require('./reader-study.js');
  const dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true});
  const doc=dom.window.document;let renders=0;
  const pdf={numPages:1,fingerprints:['asset-ui'],getPage:async()=>({
    getViewport:()=>({...viewport,scale:1}),
    getTextContent:async()=>({items:[{str:'Fig. 1.',width:30,transform:[7,0,0,7,90,800-205-7*.85]}]}),
    getOperatorList:async()=>({fnArray:[10,12,85,11],argsArray:[[],[150,0,0,100,100,600],['image',1,1],[]]})
  })};
  const app={pdfDocument:pdf,pdfViewer:{container:doc.querySelector('#pdf'),getPageView:()=>null}};
  const reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};
  const state=study.create(reader,doc,{css:'',config:()=>({target:'中文'}),configured:()=>false,source:async()=>({id:'asset-ui',signature:'local'}),
    readCache:async()=>null,writeCache:async()=>{},renderAsset:async()=>{renders++;return 'data:image/png;base64,AA==';}});
  await state.ready;
  assert.equal(state.mode,'bilingual','解析完成后应默认展示对照页');
  assert.equal(doc.querySelector('.uprs-shell').dataset.mode,'bilingual');
  for(let i=0;i<30&&!doc.querySelector('.uprs-asset-image');i++)await new Promise(r=>setTimeout(r,5));
  const asset=doc.querySelector('.uprs-asset-image');
  assert(asset,'已打开的图像区域必须主动加载预览');
  assert.equal(asset.title,'点击放大查看');
  asset.click();
  const lightbox=doc.querySelector('.uprs-lightbox');
  assert(lightbox,'点击识别出的图像应打开放大预览');
  assert.equal(lightbox.querySelector('.uprs-lightbox-image').src,'data:image/png;base64,AA==');
  lightbox.querySelector('.uprs-lightbox-image').click();
  assert(lightbox.classList.contains('zoomed'),'放大后可点击切换原始尺寸');
  lightbox.querySelector('.uprs-lightbox-close').click();
  assert.equal(doc.querySelector('.uprs-lightbox'),null,'关闭后移除放大预览');
  doc.querySelector('[data-mode="reflow"]').click();
  for(let i=0;i<30&&!doc.querySelector('.uprs-asset-image');i++)await new Promise(r=>setTimeout(r,5));
  assert(doc.querySelector('.uprs-asset-image'),'切换格式后图像必须继续显示');
  assert.equal(renders,1,'切换格式应复用已渲染图像');
  state.destroy();dom.window.close();
  console.log('reader-layout: bounded tables, wrapped cells, adjacent body exclusion, graphics transforms, captions and numeric integrity passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

const inlineStats=layout.extract([item('significant',40,210,75,10),{...item('(c′ = 0.6976, SE = 0.1147, 95% CI [0.4718, 0.9234]),',120,210,300,10),math:true},item('showing partial mediation.',40,230,210,10)],viewport,2,{rules:[],images:[]});
assert.equal(inlineStats.blocks.filter(b=>b.kind==='equation').length,0,'正文统计报告不能仅因数学字体而抽成公式');

const splitCaption=layout.extract([item('Table',40,30,30,8),item('1',74,30,5,8),item('Evidence',40,42,100,8),item('Group',45,60,40,8),item('Mean',150,60,40,8),item('SD',245,60,25,8),item('A',45,90,10,8),item('1.2',150,90,20,8),item('0.3',245,90,20,8)],viewport,2,{rules:[{left:40,right:280,top:55,bottom:55.5},{left:40,right:280,top:78,bottom:78.5},{left:40,right:280,top:110,bottom:110.5}],images:[]});
assert.equal(splitCaption.blocks.filter(b=>b.kind==='table').length,1,'Table 和编号分成多个 PDF 对象时仍应识别独立表格');
