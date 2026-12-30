const assert=require('node:assert/strict'),study=require('./reader-study.js'),sentences=require('./reader-sentences.js');
const block=(text,kind='paragraph',pageNumber=1,top=.2,left=.05)=>({text,kind,pageNumber,fontSize:10,box:{left,top,width:.4,height:.05}});
const source=[block('A descriptive paper title','heading',1,.16),block('Author names','heading',1,.24),block('Department of Research, University', 'paragraph',1,.28),
 block('Abstract','heading',1,.34),{...block('A complete abstract.', 'paragraph',1,.38),role:'abstract'},block('1. Introduction','heading',1,.5),
 block('Building on this, researchers documented','paragraph',1,.7),block('* Corresponding author. Contact details','paragraph',1,.85),block('https://doi.org/10.1000/test','paragraph',1,.9),
 block('a recovery process.','paragraph',2,.08),block('References','heading',2,.5),block('Smith, A. (2020). Work.','reference',2,.6)];
const content=study.readingContent(source);
assert(!content.some(b=>/Author names|Department|Contact details|doi.org|Smith|^References$/.test(b.text)));
assert(content.some(b=>b.text==='Building on this, researchers documented a recovery process.'),'跨页未完句应接续为完整句');
assert.equal(study.readingContent([block('The countries include'),block('France and Germany.','paragraph',1,.05,.55)])[0].text,'The countries include France and Germany.','跨栏接续允许大写专名');
const joined=study.readingContent([block('Researchers documented','paragraph',1,.2),block('a recovery process.','paragraph',1,.05,.55)])[0];
assert.equal(sentences.split(joined.text).length,1);assert.equal(joined.parts.length,2);
const chars=(text,x,y)=>[...text].map((c,i)=>({c,rect:[x+i,y,x+i+1,y+4]}));
const native=sentences.sentencePosition(joined,sentences.split(joined.text)[0],new Map([[1,{viewBox:[0,0,100,100],chars:[...chars('Researchers documented',5,76),...chars('a recovery process.',55,91)]}]]));
assert.equal(native.pageIndex,0);assert.equal(native.rects.length,2);assert(!native.nextPageRects,'跨栏同页原句应保存为同页多行批注');
console.log('reader-content: title/abstract/body only, metadata/references excluded and cross-column/page sentence continuity passed');

const headers=study.readingContent([block('Yuan Zhi et al.','paragraph',2,.065),block('Tourism Management 113 (2026) 105334','paragraph',2,.065,.55),block('An ordinary body sentence.','paragraph',2,.2)]);
assert.deepEqual(headers.map(b=>b.text),['An ordinary body sentence.'],'作者页眉和卷期信息不得进入正文');
const stats=study.pageBlocks([{text:'significant (c′ = 0.6976, SE = 0.1147, 95% CI [0.4718, 0.9234]),',left:40,top:200,width:430,height:13},{text:'showing partial mediation.',left:40,top:220,width:300,height:10},{text:'Ordinary text.',left:40,top:240,width:300,height:10}],600,800,2);
assert.equal(stats[0].kind,'paragraph','统计结果的字号或上下标变化不能变成标题');
const colon=study.readingContent([block('The study reports:','paragraph',1,.8),block('a significant effect.','paragraph',2,.08)]);
assert.equal(colon.length,1,'冒号不是句子结束，跨页应接续');
const paragraph=study.readingContent([{...block('First sentence.','paragraph',1,.8),endsLineFull:true},{...block('Second sentence continues the same paragraph.','paragraph',2,.08),startsParagraph:false}]);
assert.equal(paragraph.length,1,'跨页处即使已结束一句，也应通过段落边界判断继续同段');
assert.equal(study.readingContent([{...block('First sentence.','paragraph',1,.8),endsLineFull:true},{...block('New paragraph.','paragraph',2,.08),startsParagraph:true}]).length,2,'真实缩进新段不可误合并');

const contaminated=study.readingContent([{...block('service recovery and brand E-mail addresses: author@university.edu (A. Author).','paragraph',1,.65,.55),parts:[{pageNumber:1,start:0,end:84,box:{left:.55,top:.65,width:.4,height:.2}}]},block('experience links the two outcomes.','paragraph',2,.1)]);
assert.equal(contaminated[0].text,'service recovery and brand experience links the two outcomes.','正文内部夹入联系方式后应分离并接续下一页，不能连同正文整段丢弃');
const footerLines=study.pageBlocks([{text:'service recovery and brand',left:315,top:570,width:230,height:10},{text:'* Corresponding author.',left:40,top:600,width:160,height:8},{text:'E-mail addresses:',left:40,top:615,width:75,height:8},{text:'author@university.edu (A. Author).',left:120,top:615,width:200,height:8},{text:'Received 12 April 2026; Accepted 24 September 2026',left:40,top:660,width:400,height:8}],600,800,1);
assert(!footerLines.some(b=>/author@|E-mail|Corresponding|Received/.test(b.text)),'页脚信息应在逐行聚段前排除，不受距离页底的固定比例限制');

const throughTable=study.readingContent([block('A design logic for tourism and','paragraph',2,.8),{...block('Table 1. Evidence','table',2,.1,.55),units:[]},block('hospitality scholars.','paragraph',2,.75,.55)]);
assert.equal(throughTable[0].text,'A design logic for tourism and hospitality scholars.','图表不能截断跨栏的正文句子');assert.equal(throughTable[1].kind,'table');

const tokenFooter=study.pageBlocks([{text:'A body ends with brand',left:315,top:570,width:220,height:10},{text:'*',left:40,top:600,width:3,height:8},{text:'Corresponding',left:48,top:600,width:65,height:8},{text:'author.',left:116,top:600,width:35,height:8},{text:'E-mail',left:40,top:616,width:30,height:8},{text:'addresses:',left:73,top:616,width:45,height:8},{text:'author@school.edu',left:120,top:616,width:100,height:8},{text:'(A. Author),',left:225,top:616,width:70,height:8},{text:'2026 The Authors. Published by Elsevier Ltd.',left:40,top:660,width:360,height:8}],600,800,1);
assert.equal(tokenFooter.length,1,'分词的页脚必须整行识别，不能删邮箱却遗留作者姓名、逗号和版权尾句');assert.equal(tokenFooter[0].text,'A body ends with brand');
