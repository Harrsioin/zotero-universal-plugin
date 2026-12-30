const assert=require('node:assert/strict'),study=require('./reader-study.js');
(async()=>{
 const {JSDOM}=await import('jsdom'),dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true}),doc=dom.window.document;
 dom.window.HTMLElement.prototype.scrollIntoView=function(){};
 const text='A complete source sentence.',target='完整的译句。',marks=[];
 const paragraphs=[{id:'body',index:1,pageNumber:1,kind:'paragraph',text,translated:target,fontSize:10,box:{left:.1,top:.2,width:.8,height:.1},sentences:[{source:text,start:0,end:text.length,target,targetStart:0,targetEnd:target.length}]},
 {id:'table',index:2,pageNumber:2,kind:'table',text:'Table 1. Data 42',translated:'表1 数据 42',assetLabel:'Table 1.',box:{left:.1,top:.2,width:.8,height:.1},units:[{start:0,end:8},{start:9,end:13},{start:14,end:16}],cells:[[{text:'Data',unit:1},{text:'42',unit:2}]]}];
 const pdf={numPages:2,fingerprints:['clean-reflow'],getPageData:async()=>({viewBox:[0,0,100,100],chars:[...text].map((c,i)=>({c,rect:[10+i,75,11+i,80],offset:i}))})};
 const app={pdfDocument:pdf,pdfViewer:{container:doc.querySelector('#pdf'),getPageView:()=>null}},reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};
 const data={schema:1,parserVersion:7,identity:JSON.stringify([1,'reflow','local',['clean-reflow'],2,'中文']),pageCount:2,emptyPages:[],target:'中文',paragraphs};
 const state=study.create(reader,doc,{css:'',config:()=>({target:'中文'}),source:async()=>({id:'reflow',signature:'local'}),readCache:async()=>data,writeCache:async()=>{},annotations:async()=>marks,annotate:async mark=>marks.push({...mark,key:'saved',comment:'译文：不应在页面追加的文字。'})});await state.ready;
 assert.equal(doc.querySelector('[data-action="underline"]'),null);assert.equal(doc.querySelector('[data-action="tool-underline"]'),null);
 doc.querySelector('[data-mode="bilingual"]').click();assert.equal(doc.querySelector('.uprs-page-label'),null,'对照阅读也不能插入页码分隔');
 doc.querySelector('[data-mode="reflow"]').click();
 assert.equal(doc.querySelector('.uprs-page-label'),null,'重排不按原文页码划分');assert.equal(doc.querySelector('.uprs-translation'),null,'重排仅呈现连续原文，译文在译文视图');
 assert.equal(doc.querySelector('.uprs-edit'),null,'重排页不在每段后添加翻译按钮');assert.equal(doc.querySelector('th:last-child .uprs-original').textContent,'42');assert.equal(doc.querySelectorAll('.uprs-table .uprs-original').length,2,'表格单元不重复');
 doc.querySelector('[data-action="tool-highlight"]').click();const span=doc.querySelector('[data-index="1"] [data-sentence]'),range=doc.createRange();range.setStart(span.firstChild,2);range.setEnd(span.firstChild,8);doc.getSelection().addRange(range);span.dispatchEvent(new dom.window.MouseEvent('mouseup',{bubbles:true}));
 for(let i=0;i<60&&(!marks.length||state.marking);i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(marks.length,1);assert.equal(marks[0].type,'highlight');assert.equal(marks[0].text,text);assert(doc.querySelector('.uprs-highlighted'));assert.equal(doc.querySelector('.uprs-note'),null);assert(!doc.querySelector('.uprs-document').textContent.includes('不应在页面追加'));
 delete state.data.paragraphs[0].sentences;doc.getSelection().removeAllRanges();doc.querySelector('[data-mode="translation"]').click();doc.querySelector('[data-mode="reflow"]').click();
 const localSpan=doc.querySelector('[data-index="1"] [data-sentence]'),localRange=doc.createRange();localRange.setStart(localSpan.firstChild,2);localRange.setEnd(localSpan.firstChild,8);doc.getSelection().addRange(localRange);localSpan.dispatchEvent(new dom.window.MouseEvent('mouseup',{bubbles:true}));
 for(let i=0;i<60&&(marks.length<2||state.marking);i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(marks.length,2,'旧译文没有句子对应时，原文重排高亮仍应直接可用，无需请求 AI');assert.equal(marks[1].translation,'');assert.equal(state.data.paragraphs[0].sentences,undefined,'本地原句范围不得冒充原译文对应写入缓存');
 state.destroy();dom.window.close();console.log('reader-reflow: continuous original-only layout, no page dividers/comment cards, single table cells and native highlight passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
