const assert=require('node:assert/strict');
const study=require('./reader-study.js');
(async()=>{
 const {JSDOM}=await import('jsdom');const dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true});
 const doc=dom.window.document;let observer,blockReads=0,pageReads=0,pageDataReads=0,images=0;
 dom.window.HTMLElement.prototype.scrollIntoView=function(){};
 dom.window.IntersectionObserver=class {constructor(callback){this.callback=callback;observer=this;}observe(){}unobserve(){}disconnect(){}emit(nodes){this.callback(nodes.map(target=>({target,isIntersecting:true})));}};
 const paragraphs=Array.from({length:200},(_,i)=>({id:'b'+i,index:i+1,pageNumber:Math.floor(i/20)+1,kind:'paragraph',text:'Complete sentence.',translated:'完整译句。',
  sentences:[{source:'Complete sentence.',start:0,end:18,target:'完整译句。',targetStart:0,targetEnd:5}],box:{left:.1,top:(i%20)/22,width:.8,height:.04}}));
 paragraphs.at(-1).kind='figure';paragraphs.at(-1).assetLabel='Fig. 1.';paragraphs.at(-1).units=[{start:0,end:18}];paragraphs.at(-1).renderBox=paragraphs.at(-1).box;
 const pdf={numPages:10,fingerprints:['perf'],getPageData:async()=>{pageDataReads++;throw Error('滚动不应触发原句坐标提取');}};
 const container=doc.querySelector('#pdf'),page=doc.createElement('div');container.append(page);
 container.getBoundingClientRect=()=>({top:100,height:600});page.getBoundingClientRect=()=>{pageReads++;return {top:100-container.scrollTop,height:800};};
 const app={pdfDocument:pdf,pdfViewer:{container,getPageView:()=>({div:page})}},reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};
 const identity=JSON.stringify([1,'perf','local',['perf'],10,'中文']);
 const state=study.create(reader,doc,{css:'',config:()=>({target:'中文'}),source:async()=>({id:'perf',signature:'local'}),configured:()=>false,
  readCache:async()=>({schema:1,parserVersion:7,identity,paragraphs,pageCount:10,emptyPages:[]}),writeCache:async()=>{},annotations:async()=>[],renderAsset:async()=>{images++;return 'data:image/png;base64,AA==';}});
 await state.ready;const content=doc.querySelector('.uprs-content');content.getBoundingClientRect=()=>({top:100,bottom:700,height:600});
 for(const [i,node]of [...doc.querySelectorAll('.uprs-block')].entries())node.getBoundingClientRect=()=>{blockReads++;return {top:100+i*160-content.scrollTop,bottom:250+i*160-content.scrollTop};};
 observer.emit([...doc.querySelectorAll('.uprs-block')].slice(0,4));
 const frame=()=>new Promise(r=>dom.window.requestAnimationFrame(r));
 content.dispatchEvent(new dom.window.Event('wheel'));content.dispatchEvent(new dom.window.Event('scroll'));await frame();
 blockReads=0;pageReads=0;const node=doc.querySelector('.uprs-block');
 for(let i=0;i<25;i++){content.scrollTop=i*20;content.dispatchEvent(new dom.window.Event('wheel'));content.dispatchEvent(new dom.window.Event('scroll'));await frame();}
 assert.equal(blockReads,0,'稳定布局连续滚动应复用锚点，不测量全文节点');assert.equal(pageReads,0,'滚动不应反复测量 PDF 页面');
 assert.equal(pageDataReads,0);assert.equal(images,0,'未进入视口的图像不得提前渲染');assert.equal(doc.querySelector('.uprs-block'),node,'滚动不得重建 DOM');
 doc.querySelector('[data-mode="reflow"]').click();blockReads=0;pageReads=0;
 for(let i=0;i<10;i++){content.dispatchEvent(new dom.window.Event('scroll'));await frame();}
 assert.equal(blockReads,0,'重排滚动无需计算 PDF 同步锚点');assert.equal(pageReads,0);
 const figure=doc.querySelector('.uprs-block[data-kind="figure"]');
 observer.emit([figure]);
 for(let i=0;i<15;i++){content.dispatchEvent(new dom.window.Event('scroll'));await frame();}
 assert.equal(images,0,'连续滚动期间可见图像也应等待，避免阻塞阅读');
 await new Promise(r=>setTimeout(r,230));assert.equal(images,1,'停止滚动后应生成可见图像');
 assert.ok(figure.querySelector('.uprs-asset-preview').style.aspectRatio,'图像应预留比例避免阅读位置跳动');
 state.destroy();dom.window.close();console.log('reader-performance: 200 blocks, cached scroll anchors, stable DOM and offscreen assets deferred passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
