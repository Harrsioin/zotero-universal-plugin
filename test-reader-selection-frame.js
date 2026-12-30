const assert=require('node:assert/strict'),fs=require('node:fs'),study=require('./reader-study.js');
(async()=>{
 const {JSDOM}=await import('jsdom'),dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true}),doc=dom.window.document,marks=[],navigations=[];
 doc.addEventListener('selectionchange',()=>doc.getSelection().removeAllRanges());
 const text='Original sentence.',target='完整的中文译句。',identity=JSON.stringify([1,'frame','local',['frame'],1,'中文']);
 const pdf={numPages:1,fingerprints:['frame'],getPageData:async()=>({viewBox:[0,0,100,100],chars:[...text].map((c,i)=>({c,rect:[10+i*2,75,12+i*2,80],offset:i}))})};
 const app={pdfDocument:pdf,pdfViewer:{container:doc.querySelector('#pdf'),getPageView:()=>null,scrollPageIntoView:value=>navigations.push(value)}};
 const reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};
 const data={schema:1,parserVersion:7,identity,pageCount:1,emptyPages:[],target:'中文',paragraphs:[{id:'b1',index:1,pageNumber:1,kind:'paragraph',text,translated:target,
  box:{left:.1,top:.2,width:.8,height:.1},sentences:[{source:text,start:0,end:text.length,target,targetStart:0,targetEnd:target.length}]}]};
 const state=study.create(reader,doc,{isolateSelection:true,css:fs.readFileSync('reader-study.css','utf8'),config:()=>({target:'中文'}),configured:()=>false,
  source:async()=>({id:'frame',signature:'local'}),readCache:async()=>data,writeCache:async()=>{},annotations:async()=>marks,annotate:async mark=>{marks.push({...mark,key:'test'});}});
 await Promise.race([state.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('阅读层未完成初始化')),2000))]);assert.notEqual(state.readingDoc,doc);assert.equal(doc.querySelectorAll('[data-sentence]').length,0);
 doc.querySelector('[data-action="tool-highlight"]').click();const child=state.readingDoc,span=child.querySelector('[data-sentence]'),range=child.createRange();
 range.setStart(span.firstChild,1);range.setEnd(span.firstChild,4);child.getSelection().addRange(range);
 doc.dispatchEvent(new dom.window.Event('selectionchange'));assert.equal(child.getSelection().toString(),target.slice(1,4),'宿主清理 PDF 选区不能清除译文选区');
 span.dispatchEvent(new child.defaultView.MouseEvent('mouseup',{bubbles:true}));
 for(let i=0;i<60&&(!marks.length||state.marking);i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(marks.length,1);assert.equal(marks[0].text,text);assert(child.querySelector('.uprs-highlighted'));assert.equal(navigations.length,0);
 child.getSelection().removeAllRanges();child.querySelector('[data-action="locate"]').click();
 for(let i=0;i<30&&!navigations.length;i++)await new Promise(r=>setTimeout(r,5));assert.equal(navigations.length,1,'内层定位按钮应正确连接宿主阅读器');
 doc.querySelector('[data-action="larger"]').click();assert.equal(child.documentElement.style.getPropertyValue('--uprs-font-size'),'17px');
 state.destroy();dom.window.close();console.log('reader-selection-frame: independent selection, native quote save, readback, explicit navigation and font control passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
