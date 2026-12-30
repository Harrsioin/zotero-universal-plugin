const assert=require('node:assert/strict'),layout=require('./reader-layout.js'),sentences=require('./reader-sentences.js');
(async()=>{
 const body='service recovery and brand',contact='E-mail addresses: author@example.invalid (A. Author).',tail='experience explains the outcomes.';
 const first={id:'mixed',index:1,pageNumber:1,kind:'paragraph',fontSize:10,text:body+' '+contact,translated:'旧译文与原解析保留',box:{left:.55,top:.55,width:.4,height:.3},parts:[{pageNumber:1,start:0,end:body.length,box:{left:.55,top:.55,width:.4,height:.05}},{pageNumber:1,start:body.length+1,end:body.length+1+contact.length,box:{left:.05,top:.8,width:.9,height:.05}}]};
 const second={id:'next',index:2,pageNumber:2,kind:'paragraph',fontSize:10,text:tail,box:{left:.05,top:.1,width:.4,height:.05}};
 const original=JSON.stringify([first,second]);let called=0;
 const plan=messages=>{const {blocks}=JSON.parse(messages[1].content),metadata=blocks.find(b=>b.text.startsWith('E-mail'));return {paragraphs:[{ids:blocks.filter(b=>b!==metadata).map(b=>b.id),role:'body'}],excluded:[{id:metadata.id,reason:'contact'}]};};
 const result=await layout.review([first,second],async messages=>{called++;assert(messages[0].content.includes('页码不构成段落边界'));assert(messages[0].content.includes('brand + experience'));assert(!messages[1].content.includes('旧译文'));assert.deepEqual(JSON.parse(messages[1].content).pages,[1,2]);return JSON.stringify(plan(messages));});
 assert.equal(called,1);assert.equal(result.paragraphs.length,1);assert.equal(result.paragraphs[0].text,body+' '+tail);assert.equal(result.excluded.length,1);assert.equal(result.excluded[0].reason,'contact');assert.equal(JSON.stringify([first,second]),original,'完整旧解析与译文不可在校验前被覆盖');
 const block=result.paragraphs[0],chars=(text,x,y)=>[...text].map((c,i)=>({c,rect:[x+i,y,x+i+1,y+2]}));
 const pos=sentences.sentencePosition(block,sentences.split(block.text)[0],new Map([[1,{viewBox:[0,0,100,100],chars:chars(body,55,40)}],[2,{viewBox:[0,0,100,100],chars:chars(tail,5,86)}]]));assert.equal(pos.pageIndex,0);assert(pos.nextPageRects?.length,'跨页完整句仍应能定位到原 PDF 两页');
 for(const change of [p=>p.excluded=[],p=>p.excluded[0].id='invented',p=>p.paragraphs[0].ids.push(p.paragraphs[0].ids[0]),p=>p.excluded[0].reason='delete-body'])await assert.rejects(layout.review([first,second],async messages=>{const p=plan(messages);change(p);return JSON.stringify(p);}),/缺失|重复|标记无效/);
 const table={id:'table',kind:'table',pageNumber:1,text:'Table 1. Data',box:{left:.1,top:.2,width:.8,height:.2},cells:[]};
 await assert.rejects(layout.review([table],async()=>JSON.stringify({paragraphs:[],excluded:[{id:'table',reason:'running-footer'}]})),/排除标记无效/);
 const range=layout.sliceBlock(first,0,body.length);assert.equal(range.text,body);assert.equal(range.parts.length,1);assert.equal(range.translated,undefined,'裁切后不得把受污染整段旧译文套在正文片段上');
 const longText='A'.repeat(9000)+' '+'B'.repeat(9000),long={id:'long',kind:'paragraph',pageNumber:1,text:longText,box:{left:.1,top:.2,width:.8,height:.5},parts:[{pageNumber:1,start:0,end:9000,box:{left:.1,top:.2,width:.8,height:.3}},{pageNumber:2,start:9001,end:longText.length,box:{left:.1,top:.1,width:.8,height:.3}}]};
 const acrossBatch=await layout.review([long],async messages=>JSON.stringify({paragraphs:JSON.parse(messages[1].content).blocks.map(b=>({ids:[b.id],role:'body'})),excluded:[]}));assert.equal(acrossBatch.paragraphs.length,1,'请求长度分批也不能机械截断同一个已有段落');assert.equal(acrossBatch.paragraphs[0].text,longText);
 console.log('reader-content-review: cross-page semantic grouping, mixed contact exclusion, complete ID accounting, native coordinates, old history and asset protection passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
