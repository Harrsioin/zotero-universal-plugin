const assert=require('node:assert/strict');
const study=require('./reader-study.js');
const layout=require('./reader-layout.js');
const line=(text,left,top,width=250,height=8)=>({text,left,top,width,height});
const frontMatter=study.pageBlocks([
  line('A R T I C L E I N F O',38,288,80,7),line('A B S T R A C T',202,288,57,7),
  line('Keywords:',38,307,28,6.4),line('Escape-driven travel',38,316,58,6.4),
  line('Personal resource restoration',38,325,83,6.4),line('Perceived control',38,334,50,6.4),
  line('Perceived meaning',38,343,54,6.4),line('Structural autonomy',38,352,59,6.4),
  line('Reflective disposition',38,361,61,6.4),
  ...Array.from({length:12},(_,i)=>line(i===0?'While escape-driven travel motivation is often understood':'Abstract prose continues '+i+(i===11?'.':''),202,308+i*9.58,355,7.17)),
  line('1. Introduction',38,462,100,8),
  ...Array.from({length:8},(_,i)=>line('Left body '+i,38,483+i*10,250,8)),
  ...Array.from({length:8},(_,i)=>line('Right body '+i,306,462+i*10,250,8))
],595,794,1);
const abstract=frontMatter.filter(b=>b.role==='abstract'&&b.kind==='paragraph');
assert.equal(abstract.length,1,'摘要应独立成段，不能被关键词侧栏交叉打断');
assert(abstract[0].text.includes('continues 11.')&&!abstract[0].text.includes('Personal resource'));
assert(frontMatter.some(b=>b.role==='keywords'&&b.text.includes('Reflective disposition')));
assert.equal(frontMatter.find(b=>b.role==='keywords'&&b.kind==='paragraph').units.length,6,'关键词保留逐项边界供排版、翻译和批注使用');
const branding=layout.extract([line('journal homepage:',197,118,70),line('A B S T R A C T',202,288,57)],{width:595,height:794},1,
  {rules:[],images:[{left:37,top:62,right:96,bottom:127},{left:501,top:55,right:558,bottom:127},{left:40,top:480,right:300,bottom:600}],shapes:[]});
assert.equal(branding.blocks.filter(b=>b.kind==='figure').length,1,'首面期刊页眉标志应排除，正文无图题图像仍保留');
const twoColumns=study.pageBlocks([
  ...Array.from({length:9},(_,i)=>line('Left text '+i,38,70+i*11)),
  ...Array.from({length:9},(_,i)=>line('Right text '+i,306,70+i*11)),
  line('2',295,760,5,6)
],595,794,2);
assert(twoColumns[0].text.includes('Left text 8'));
assert(!twoColumns[0].text.includes('Right text'),'窄栏沟和中央页码不得使左右栏横向混排');
assert(twoColumns[1].text.startsWith('Right text'));
const citation=study.pageBlocks([
  line('Evidence remains continuous',40,100,145,10),line('【1】',185,97,10,6),line('with the argument',197,100,100,10),
  line('on its following line.',40,114,150,10)
],600,800,1);
assert.equal(citation.length,1,'上标文献编号不得独立成段');
assert(citation[0].text.includes('【1】')&&citation[0].text.endsWith('following line.'));
const refs=study.pageBlocks([
  line('References',40,500,110,12),line('Smith, A. (2020). A long reference',40,530,200,10),
  line('continued title. Journal 10, 1–9.',50,544,200,10),line('Jones, B. (2021). Another work.',40,558,200,10)
],600,800,1);
assert.equal(refs.filter(b=>b.kind==='reference').length,2);
assert(refs[1].text.includes('continued title'));
const spacedRefs=study.pageBlocks([line('R E F E R E N C E S',40,500,150,10),line('Smith,A. (2020). First work.',40,520,220,10),line('Jones,B. (2021). Second work.',40,534,220,10)],600,800,1);
assert.equal(spacedRefs[0].kind,'heading','字间距标题应独立识别，不能吞入第一篇参考文献');
assert.equal(spacedRefs.filter(b=>b.kind==='reference').length,2);
const formulaItems=[line('from the previous discussion:',40,170,220,10),line('ΔC = ∑ Cᵢ × fᵢ',80,205,170,12),
  line('(1)',275,205,18,10),line('where the symbols retain their meaning.',40,239,250,10),
  line('Adjacent right column stays outside.',330,205,230,10)];
const equations=layout.extract(formulaItems,{width:600,height:800},1,{rules:[],images:[],shapes:[]});
assert.equal(equations.blocks.filter(b=>b.kind==='equation').length,1);
assert(!equations.blocks[0].text.includes('Adjacent'));
assert(equations.items.some(i=>i.text.startsWith('where')));
const figureCaption=line('Fig. 1.',40,300,40,8);
const vectors=layout.extract([figureCaption,line('Model relationships.',85,300,180,8)],{width:600,height:800},1,
  {rules:[],images:[],shapes:[{left:40,top:100,right:150,bottom:200},{left:150,top:145,right:300,bottom:150},{left:300,top:100,right:450,bottom:280}]});
assert.equal(vectors.blocks[0].kind,'figure','矢量图不得只保留图题');
assert.equal(vectors.blocks[0].box.width,410/600);
for(const type of ['images','shapes']) {
  const drawing={rules:[],images:[],shapes:[]};drawing[type]=[{left:40,top:100,right:200,bottom:280},{left:250,top:100,right:450,bottom:280}];
  const panels=layout.extract([figureCaption,line('Model relationships.',85,300,180,8)],{width:600,height:800},1,drawing);
  assert.equal(panels.blocks.length,1,'同一图题对应的多个面板不得被拆成多幅图');
  assert.equal(panels.blocks[0].box.width,410/600);
}
console.log('reader-flow: narrow gutters, central page numbers, inline citation markers, hanging references, isolated formulas and vector figures passed');
