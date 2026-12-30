const assert=require('node:assert/strict'),study=require('./reader-study.js'),records=require('./reader-records.js');
(async()=>{
 const {JSDOM}=await import('jsdom'),dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true}),doc=dom.window.document;
 let requests=0,parseFail=false;const snapshots=[],stored={};
 const identity=JSON.stringify([1,'rematch','local',['rematch'],1,'中文']);
 const old={schema:1,parserVersion:7,identity,title:'Rematch fixture',target:'中文',pageCount:1,emptyPages:[],paragraphs:[{id:'old',index:1,pageNumber:1,kind:'paragraph',text:'First. Second.',translated:'第一句。第二句。',box:{left:.1,top:.2,width:.8,height:.1},
  sentences:[{source:'First.',target:'第一句。',start:0,end:6,targetStart:0,targetEnd:4},{source:'Second.',target:'第二句。',start:7,end:14,targetStart:4,targetEnd:8}]}]};
 const pdf={numPages:1,fingerprints:['rematch'],getPage:async()=>{
  if(parseFail)throw Error('模拟新解析失败');return {getViewport:()=>({width:100,height:100,scale:1,transform:[1,0,0,-1,0,100]}),getTextContent:async()=>({items:[{str:'Second.',width:50,transform:[5,0,0,5,10,75]}]})};
 }};
 const app={pdfDocument:pdf,pdfViewer:{container:doc.querySelector('#pdf'),getPageView:()=>null}},reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};
 const api={css:'',source:async()=>({id:'rematch',signature:'local'}),config:()=>({target:'中文'}),configured:()=>false,readCache:async()=>old,
  writeCache:async data=>{stored.value=JSON.parse(JSON.stringify(data));},readRecords:async()=>snapshots.map(data=>({data})),saveRecord:async data=>{snapshots.push(records.payload(data));return {reused:false};},
  translate:async()=>{requests++;throw Error('不应重新翻译');},annotations:async()=>[]};
 const state=study.create(reader,doc,api);await state.ready;
 const settle=async()=>{for(let i=0;i<100&&state.data.busy;i++)await new Promise(r=>setTimeout(r,5));assert(!state.data.busy);};
 doc.querySelector('[data-action="rematch"]').click();await settle();
 assert.equal(requests,0);assert.equal(state.data.paragraphs[0].text,'Second.');assert.equal(state.data.paragraphs[0].translated,'第二句。');
 assert.equal(snapshots[0].paragraphs[0].translated,'第一句。第二句。','重新匹配前先存档旧全文');assert.equal(snapshots.at(-1).paragraphs[0].translated,'第二句。');
 const previous=state.data.paragraphs;parseFail=true;doc.querySelector('[data-action="rematch"]').click();await settle();assert.equal(state.data.paragraphs,previous);assert(doc.querySelector('.uprs-notice').textContent.includes('旧译文保留'));
 state.destroy();dom.window.close();
 // 删除/损坏本机缓存后，读取条目存档，无需请求模型或重新解析。
 let backups=0,writes=0;const recoveryPDF={numPages:1,fingerprints:['recover'],getPage:async()=>{throw Error('不应重新解析');}};
 const recoveredIdentity=JSON.stringify([1,'recover','local',['recover'],1,'中文']);
 const recovered=await study.loadDocument({pdfDocument:recoveryPDF},{source:async()=>({id:'recover',signature:'local'}),config:()=>({target:'中文'}),
  readCache:async()=>{throw Error('缓存损坏');},backupCache:async()=>backups++,readRecords:async()=>[{data:{...old,identity:recoveredIdentity}}],writeCache:async()=>writes++},()=>{},()=>false);
 assert.equal(recovered.paragraphs[0].translated,'第一句。第二句。');assert.equal(backups,1);assert.equal(writes,1);
 console.log('reader-rematch: sentence reuse without translation, old history preserved, failed updates atomic and corrupt cache recovered from child record passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
