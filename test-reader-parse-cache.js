const assert=require('node:assert/strict'),study=require('./reader-study.js');
(async()=>{
 let parsed=0,written=0,backups=0;
 const identity=JSON.stringify([1,'persist-only','same',['pdf'],1,'中文']);
 const data={schema:1,parserVersion:1,identity,target:'中文',pageCount:1,emptyPages:[],paragraphs:[{index:1,id:'p1',kind:'paragraph',pageNumber:1,text:'Previously parsed complete paragraph.',box:{left:.1,top:.2,width:.8,height:.1}}]};
 const pdf={numPages:1,fingerprints:['pdf'],getPage:async()=>{parsed++;throw Error('不应重新读取 PDF');}};
 const result=await study.loadDocument({pdfDocument:pdf},{source:async()=>({id:'persist-only',signature:'same'}),config:()=>({target:'中文'}),readCache:async()=>data,writeCache:async()=>written++,backupCache:async()=>backups++},()=>{});
 assert.equal(result.paragraphs[0].text,data.paragraphs[0].text);assert.equal(result.parserVersion,1);assert.equal(result.parserOutdated,true);assert.equal(result.reusedParse,true);assert.equal(parsed,0);assert.equal(written,0);assert.equal(backups,0);
 const restored=await study.loadDocument({pdfDocument:pdf},{source:async()=>({id:'persist-record','signature':'same'}),config:()=>({target:'中文'}),readCache:async()=>null,readRecords:async()=>[{data:{...data,identity:JSON.stringify([1,'persist-record','same',['pdf'],1,'中文'])}}],writeCache:async()=>written++},()=>{});
 assert.equal(restored.paragraphs[0].text,data.paragraphs[0].text);assert.equal(parsed,0);assert.equal(written,1,'未翻译的解析存档也可恢复本机缓存');
 // 中文旧解析（parserVersion 旧且含中文正文）升级后自动备份并重解析；英文旧解析仍保持复用。
 let cnParses=0,cnBackups=0,cnWritten=null;
 const cnIdentity=JSON.stringify([1,'cn-reparse','same',['pdf-cn'],1,'中文']);
 const cnCache={schema:1,parserVersion:7,identity:cnIdentity,target:'中文',pageCount:1,emptyPages:[],paragraphs:[{index:1,id:'old',kind:'paragraph',pageNumber:1,text:'旧中文解析内容。',box:{left:.1,top:.2,width:.8,height:.1}}]};
 const cnPdf={numPages:1,fingerprints:['pdf-cn'],getPage:async()=>{cnParses++;return {
   getViewport:()=>({width:600,height:800,scale:1,transform:[1,0,0,-1,0,800]}),
   getTextContent:async()=>({items:[{str:'1 文献回顾与分析框架',width:150,height:12,transform:[12,0,0,12,40,700]}]}),
   getOperatorList:async()=>({fnArray:[],argsArray:[]})
 };}};
 const cnResult=await study.loadDocument({pdfDocument:cnPdf},{source:async()=>({id:'cn-reparse',signature:'same'}),config:()=>({target:'中文'}),readCache:async()=>JSON.parse(JSON.stringify(cnCache)),writeCache:async data=>{cnWritten=data;},backupCache:async()=>{cnBackups++;}},()=>{});
 assert.equal(cnParses,1,'中文旧缓存应自动重新解析');assert.equal(cnBackups,1,'重解析前应备份旧缓存');
 assert.equal(cnWritten.parserVersion,study.PARSER_VERSION);assert.equal(cnResult.parserVersion,study.PARSER_VERSION);
 assert.equal(cnResult.paragraphs[0].kind,'heading');assert.equal(cnResult.paragraphs[0].text,'1 文献回顾与分析框架');
 // 结构明显异常（标题占比过高）的英文旧缓存也会自动重解析。
 let susParses=0,susBackups=0,susWritten=null;
 const susIdentity=JSON.stringify([1,'sus-reparse','same',['pdf-sus'],1,'中文']);
 const susCache={schema:1,parserVersion:8,identity:susIdentity,target:'中文',pageCount:1,emptyPages:[],paragraphs:Array.from({length:20},(_,i)=>({id:'h'+i,index:i+1,pageNumber:1,kind:'heading',text:'Heading '+(i+1),box:{left:.1,top:.05+i*.03,width:.8,height:.02}}))};
 const susPdf={numPages:1,fingerprints:['pdf-sus'],getPage:async()=>{susParses++;return {
   getViewport:()=>({width:600,height:800,scale:1,transform:[1,0,0,-1,0,800]}),
   getTextContent:async()=>({items:[{str:'A normal body paragraph.',width:160,height:10,transform:[10,0,0,10,40,700]}]}),
   getOperatorList:async()=>({fnArray:[],argsArray:[]})
 };}};
 const susResult=await study.loadDocument({pdfDocument:susPdf},{source:async()=>({id:'sus-reparse',signature:'same'}),config:()=>({target:'中文'}),readCache:async()=>JSON.parse(JSON.stringify(susCache)),writeCache:async data=>{susWritten=data;},backupCache:async()=>{susBackups++;}},()=>{});
 assert.equal(susParses,1,'结构异常的旧缓存应自动重解析');assert.equal(susBackups,1);assert.equal(susWritten.parserVersion,study.PARSER_VERSION);assert.equal(susResult.paragraphs[0].kind,'paragraph');
 console.log('reader-parse-cache: old parser and untranslated documents reopen with zero PDF reads/writes; child record recovery, Chinese and suspicious-cache auto-reparse passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
