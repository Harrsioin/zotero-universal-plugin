const assert=require('node:assert/strict');
const layout=require('./reader-layout.js');
const study=require('./reader-study.js');
(async()=>{
 const blocks=[{id:'keywords',index:1,pageNumber:1,kind:'paragraph',text:'Escape travel',translated:'逃离旅行',box:{left:.05,top:.4,width:.2,height:.1}},
  {id:'abstract',index:2,pageNumber:1,kind:'paragraph',text:'A complete abstract.',box:{left:.35,top:.4,width:.6,height:.2},parts:[{pageNumber:1,start:0,end:20,box:{left:.35,top:.4,width:.6,height:.2}}]},
  {id:'formula',index:3,pageNumber:2,kind:'equation',text:'x = 1',box:{left:.2,top:.2,width:.6,height:.1}}];
 const promptDoc=require('node:fs').readFileSync('AI正文排版提示词.md','utf8').replace(/\r\n/g,'\n');assert(promptDoc.includes(layout.reviewPrompt),'交付的提示词必须与插件实际发送的 system 内容一致');
 const before=JSON.stringify(blocks);let calls=0;
 const reviewedResult=await layout.review(blocks,async messages=>{
  calls++;const input=JSON.parse(messages[1].content);
  assert(!messages[1].content.includes('逃离旅行'),'校验只发送原文和位置，不发送译文或批注');
  return JSON.stringify({order:['abstract','keywords','formula'],roles:{abstract:'abstract',keywords:'keywords'}});
 });
 const reviewed=reviewedResult.paragraphs;assert.equal(calls,1,'相邻页必须能在同一次校验中判断跨页接续');assert.deepEqual(reviewed.map(b=>b.id),['abstract','keywords','formula']);
 assert.equal(reviewed[0].role,'abstract');assert.equal(reviewed[1].translated,'逃离旅行');
 assert.deepEqual(reviewed[0].parts,blocks[1].parts,'原文坐标必须逐值保留，重排不得改写旧对象');assert.equal(JSON.stringify(blocks),before,'校验完成前不得改变原解析数据');
 for(const order of [['abstract'],['abstract','abstract'],['abstract','invented']])await assert.rejects(layout.review(blocks.slice(0,2),async()=>JSON.stringify({order})),/缺失或重复/);
 await assert.rejects(layout.review(blocks,async()=>JSON.stringify({order:['abstract','keywords'],roles:{abstract:'delete'}})),/标记无效/);
 let cancelled=false;
 await assert.rejects(layout.review(blocks,async()=>{cancelled=true;return '{}';},()=>{},()=>cancelled),/已停止/);
 const {JSDOM}=await import('jsdom');const dom=new JSDOM('<html><head></head><body><div id="split-view"><div id="pdf"></div></div></body></html>',{pretendToBeVisual:true});
 const doc=dom.window.document,pdf={numPages:1,fingerprints:['review-ui'],getPage:async()=>({getViewport:()=>({width:100,height:100,scale:1,transform:[1,0,0,-1,0,100]}),getTextContent:async()=>({items:[{str:'Body sentence.',width:70,transform:[5,0,0,5,10,75]}]})})};
 const app={pdfDocument:pdf,pdfViewer:{container:doc.querySelector('#pdf'),getPageView:()=>null}};
 const reader={_internalReader:{_primaryView:{_iframeWindow:{PDFViewerApplication:app}}}};let cache,fail=false,uiRequests=0;
 const state=study.create(reader,doc,{css:'',source:async()=>({id:'review-ui',signature:'one'}),config:()=>({target:'中文'}),configured:()=>true,
  readCache:async()=>null,writeCache:async value=>{if(fail)throw Error('模拟保存失败');cache=JSON.parse(JSON.stringify(value));},
  reviewLayout:async messages=>{uiRequests++;return JSON.stringify({order:JSON.parse(messages[1].content).blocks.map(b=>b.id),roles:{}});},annotations:async()=>[],close:()=>{}});
 await state.ready;assert.equal(uiRequests,0,'正常解析不得自动发送全文做排版校验');
 const settle=async()=>{for(let i=0;i<100&&state.data.busy;i++)await new Promise(r=>setTimeout(r,5));assert(!state.data.busy);};
 fail=true;const original=state.data.paragraphs;doc.querySelector('[data-action="review-layout"]').click();await settle();
 assert.equal(state.data.paragraphs,original);assert(!cache.layoutReviewed);assert(doc.querySelector('.uprs-notice').textContent.includes('保存失败'));
 fail=false;doc.querySelector('[data-action="review-layout"]').click();await settle();assert(cache.layoutReviewed);
 state.destroy();
 const legacy=study.create(reader,doc,{css:'',source:async()=>({id:'review-legacy',signature:'old'}),config:()=>({target:'中文'}),configured:()=>true,readCache:async()=>({schema:1,parserVersion:6,identity:JSON.stringify([1,'review-legacy','old',['review-ui'],1,'中文']),pageCount:1,emptyPages:[],paragraphs:[{id:'legacy',index:1,pageNumber:1,kind:'paragraph',text:'Legacy body.',box:{left:.1,top:.2,width:.8,height:.1}}]}),writeCache:async()=>{throw Error('不应覆盖旧缓存');},reviewLayout:async()=>{throw Error('不得将未更新的错乱旧解析发给 AI');},annotations:async()=>[]});await legacy.ready;
 doc.querySelector('[data-action="review-layout"]').click();assert(doc.querySelector('.uprs-notice').textContent.includes('更新匹配'));assert.equal(legacy.data.parserVersion,6);legacy.destroy();
 // 质量检查与异常解析自动 AI 兜底。
 assert.ok(study.parseQualityIssues(Array.from({length:20},(_,i)=>({kind:'heading',text:'Heading '+i,box:{left:.1,top:.05+i*.03,width:.8,height:.02}}))).includes('标题数量异常'));
 assert.ok(study.parseQualityIssues([{kind:'paragraph',pageNumber:2,text:'BACKGROUND AND RATIONALE Our case study begins here.'}]).includes('章节标题疑似并入正文'));
 assert.ok(study.parseQualityIssues([{kind:'table',pageNumber:3,text:'Table 1',cells:[]}]).includes('表格单元格缺失'));
 assert.deepEqual([...study.parseQualityIssues([{kind:'paragraph',pageNumber:2,text:'Ordinary body sentence.'}])],[]);
 const autoParas=Array.from({length:20},(_,i)=>({id:'h'+(i+1),index:i+1,pageNumber:1,kind:'heading',text:'Heading '+(i+1),box:{left:.1,top:.05+i*.03,width:.8,height:.02}}));
 let autoRequests=0,autoCache=null;
 const autoIdentity=JSON.stringify([1,'auto-review','sig',['review-ui'],1,'中文']);
 const autoState=study.create(reader,doc,{css:'',source:async()=>({id:'auto-review',signature:'sig'}),config:()=>({target:'中文'}),configured:()=>true,
  readCache:async()=>({schema:1,parserVersion:study.PARSER_VERSION,identity:autoIdentity,pageCount:1,emptyPages:[],paragraphs:autoParas.map((p)=>JSON.parse(JSON.stringify(p)))}),
  writeCache:async value=>{autoCache=JSON.parse(JSON.stringify(value));},
  reviewLayout:async messages=>{autoRequests++;return JSON.stringify({order:JSON.parse(messages[1].content).blocks.map(b=>b.id),roles:{}});},annotations:async()=>[]});
 await autoState.ready;
 assert.equal(autoRequests,1,'检测到结构异常时应自动使用 AI 解析校验');
 assert(autoCache && autoCache.layoutReviewed===true,'自动 AI 校验结果应保存');
 autoState.destroy();dom.window.close();console.log('reader-review: complete permutations, coordinate preservation, cancellation, explicit requests, quality checks and automatic AI fallback passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
