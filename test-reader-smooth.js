const assert=require('node:assert/strict'),study=require('./reader-study.js');
(async()=>{
 const {JSDOM}=await import('jsdom'),dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true}),doc=dom.window.document;
 let reads=0,alignments=0;
 const block={id:'b1',index:1,pageNumber:1,kind:'paragraph',text:'First. Second.',translated:'第一句。第二句。',box:{left:.05,top:.2,width:.8,height:.15},
  sentences:[{source:'First.',start:0,end:6,target:'第一句。',targetStart:0,targetEnd:4},{source:'Second.',start:7,end:14,target:'第二句。',targetStart:4,targetEnd:8}]};
 const pdf={numPages:1,fingerprints:['smooth'],getPageData:async()=>{reads++;throw Error('回显已有批注不应读取 PDF 全页字符');}};
 const container=doc.querySelector('#pdf');container.getBoundingClientRect=()=>({top:100,height:600});
 const app={pdfDocument:pdf,pdfViewer:{container,getPageView:()=>({div:container,viewport:{viewBox:[0,0,100,100]}})}},reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};
 const identity=JSON.stringify([1,'smooth','local',['smooth'],1,'中文']);
 const state=study.create(reader,doc,{css:'',source:async()=>({id:'smooth',signature:'local'}),config:()=>({target:'中文'}),configured:()=>true,
  readCache:async()=>({schema:1,parserVersion:7,identity,paragraphs:[block],pageCount:1,emptyPages:[]}),writeCache:async()=>{},
  annotations:async()=>[{key:'native',type:'underline',text:'Second.',position:{pageIndex:0,rects:[[24,70,38,80]]}}],align:async()=>{alignments++;throw Error('阅读不应自动请求对齐');}});
 await state.ready;await new Promise(r=>setTimeout(r,50));
 assert.equal(state.syncEnabled,false,'默认独立滚动，须用户主动开启同步');
 assert.equal(reads,0,'已有原文批注回显不能触发全页字符定位');
 assert(doc.querySelector('[data-sentence="1"]').classList.contains('uprs-highlighted'),'原文引用文字应直接关联译句');
 const content=doc.querySelector('.uprs-content'),before=container.scrollTop;
 for(let i=0;i<12;i++){content.scrollTop=i*100;content.dispatchEvent(new dom.window.Event('wheel'));content.dispatchEvent(new dom.window.Event('scroll'));await new Promise(r=>dom.window.requestAnimationFrame(r));}
 assert.equal(container.scrollTop,before);assert.equal(reads,0);assert.equal(alignments,0);
 state.destroy();dom.window.close();console.log('reader-smooth: independent scrolling and native quote readback without PDF character scans passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
