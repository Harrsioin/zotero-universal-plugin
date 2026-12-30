/* 条目下的离线译文存档：可直接阅读，也保存再次匹配所需的原文与坐标。 */
var ReaderRecords=(()=>{
 "use strict";
 const escape=value=>String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fields=['id','index','pageNumber','column','kind','role','level','fontSize','text','translated','sentences','parts','box','assetBox','units','cells','headerGroups','columnWidths','noteUnit','assetLabel','verbatim','startsParagraph','endsLineFull'];
 function payload(data) {
  const result={};for(const key of ['schema','parserVersion','identity','title','target','model','pageCount','emptyPages','layoutExcluded','layoutReviewed'])if(data[key]!==undefined)result[key]=data[key];
  result.paragraphs=data.paragraphs.map(block=>Object.fromEntries(fields.filter(key=>block[key]!==undefined).map(key=>[key,block[key]])));
  return JSON.parse(JSON.stringify(result));
 }
 function unitTarget(block,index) {
  const unit=block.units?.[index];if(!unit)return '';
  return (block.sentences || []).filter(s=>s.start>=unit.start&&s.end<=unit.end).map(s=>s.target).join('');
 }
 function html(data,source,createdAt=new Date().toISOString()) {
  const record={format:'universal-plugin-reading-record',version:1,sourceAttachmentKey:source.key,libraryID:source.libraryID,createdAt,data:payload(data)};
  const json=JSON.stringify(record).replace(/</g,'\\u003c');
  const body=data.paragraphs.map(block=>{
   let content=`<div class="source">${escape(block.text)}</div>${block.translated?`<div class="target">${escape(block.translated)}</div>`:'<p class="status">尚未翻译</p>'}`;
   if(block.kind==='table'&&block.cells?.length)content=`<h3>${escape(block.assetLabel)}</h3><div class="table"><table>${block.cells.map(row=>`<tr>${row.map(cell=>`<td>${escape(cell.text)}<div class="target">${escape(unitTarget(block,cell.unit))}</div></td>`).join('')}</tr>`).join('')}</table></div>${block.sentences?.length?'':`<div class="target">${escape(block.translated || '')}</div>`}`;
   return `<section><a class="locate" href="${escape(source.url)}?page=${block.pageNumber}">原文第 ${block.pageNumber} 页</a>${content}</section>`;
  }).join('\n');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>${escape(data.title)} · ${escape(data.target)}译文存档</title><style>body{max-width:900px;margin:32px auto;padding:0 24px;color:#202226;background:#fff;font:18px/1.8 system-ui,serif}section{padding:20px 0;border-bottom:1px solid #ddd;content-visibility:auto;contain-intrinsic-size:auto 350px}.source{color:#50555d}.target{margin-top:12px;white-space:pre-wrap}.locate,.status,header p{font-size:13px;color:#617183}table{border-collapse:collapse;width:100%}td{border:1px solid #bbb;padding:8px;vertical-align:top}.table{overflow:auto}</style><header><h1>${escape(data.title)}</h1><p>${escape(data.target)} · 存档于 ${escape(createdAt)} · 原文与译文均保留；图像及公式可点击原文页核对。</p></header>${body}<script id="upr-reading-record" type="application/json">${json}</script></html>`;
 }
 function read(text,source) {
  const match=text.match(/<script id="upr-reading-record" type="application\/json">([\s\S]*?)<\/script>/);
  if(!match)throw Error('不是本插件的译文存档');const record=JSON.parse(match[1]);
  if(record.format!=='universal-plugin-reading-record'||record.version!==1||record.sourceAttachmentKey!==source.key||record.libraryID!==source.libraryID
   ||!Array.isArray(record.data?.paragraphs)||!record.data.paragraphs.every(b=>typeof b.text==='string'))throw Error('译文存档与当前 PDF 不匹配');
  return record;
 }
 function previous(datas) {
  const found=new Map();
  for(const data of datas)for(const block of data?.paragraphs || [])if(block.translated) {
   const key=block.text.normalize('NFKC').toLowerCase().replace(/[\s‐‑‒–—-]/g,'');if(!found.has(key))found.set(key,block);
  }
  return [...found.values()];
 }
 function mdCell(text) {
  return String(text || '').replace(/\r?\n+/g,' ').replace(/\|/g,'\\|').replace(/\s+/g,' ').trim();
 }
 function tableMarkdown(block) {
  const lines=[];
  if(block.assetLabel)lines.push(`**${String(block.assetLabel).trim()}**`,'');
  if(Array.isArray(block.cells)&&block.cells.length) {
   const colCount=Math.max(...block.cells.map(r=>Array.isArray(r)?r.length:0),1);
   const normRow=row=>Array.from({length:colCount},(_,i)=>mdCell(row?.[i]?.text||''));
   const header=normRow(block.cells[0]);
   lines.push(`| ${header.join(' | ')} |`);
   lines.push(`| ${header.map(()=>'---').join(' | ')} |`);
   for(const row of block.cells.slice(1))lines.push(`| ${normRow(row).join(' | ')} |`);
  } else if(block.text) {
   lines.push(String(block.text).trim());
  }
  if(block.noteUnit!==undefined&&block.units?.[block.noteUnit]) {
   const note=String(block.text||'').slice(block.units[block.noteUnit].start,block.units[block.noteUnit].end).trim();
   if(note)lines.push('',`_${note}_`);
  }
  return lines.join('\n');
 }
 function markdown(data,source={},updatedAt=new Date().toISOString()) {
  const title=String(data?.title||'未命名文献').replace(/\r?\n/g,' ').trim();
  const lines=[
   '---',
   `title: ${JSON.stringify(title)}`,
   `source_attachment_key: ${JSON.stringify(String(source?.key||''))}`,
   `pages: ${Number(data?.pageCount)||0}`,
   `parser_version: ${Number(data?.parserVersion)||0}`,
   `updated_at: ${JSON.stringify(updatedAt)}`,
   '---',
   '',
   `# ${title}`,
   ''
  ];
  let lastPage=0;
  for(const block of Array.isArray(data?.paragraphs)?data.paragraphs:[]) {
   if(!block||['footnote','reference'].includes(block.kind)||block.role==='metadata')continue;
   const text=String(block.text||'').trim();
   if(!text&&block.kind!=='table')continue;
   const page=Number(block.pageNumber)||0;
   if(page&&page!==lastPage){lines.push(`<!-- p.${page} -->`);lastPage=page;}
   if(block.kind==='heading') {
    const lvl=Math.min(4,Math.max(2,Number(block.level)||2));
    lines.push(`${'#'.repeat(lvl)} ${text}`,'');
   } else if(block.kind==='table') {
    lines.push(tableMarkdown(block),'');
   } else if(block.kind==='figure') {
    lines.push(`> **[图 · 第 ${page||'?'} 页]** ${text}`,'');
   } else if(block.kind==='equation') {
    const label=block.assetLabel?`${block.assetLabel} `:'';
    lines.push(`> **[公式 ${label}· 第 ${page||'?'} 页]**`,'$$',text,'$$','');
   } else if(block.role==='abstract') {
    lines.push(`> ${text}`,'');
   } else if(block.role==='keywords') {
    lines.push(`**Keywords**: ${text.replace(/^keywords?\s*[:：]?\s*/i,'')}`,'');
   } else {
    lines.push(text,'');
   }
  }
  return lines.join('\n').replace(/\n{3,}/g,'\n\n').trim()+'\n';
 }
 function parseMarkdown(mdText) {
  const raw=String(mdText||'').replace(/\r\n?/g,'\n');
  let body=raw,title='',pageCount=0;
  const fm=raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if(fm) {
   body=raw.slice(fm[0].length);
   const tm=fm[1].match(/^title:\s*(.+)$/m);
   if(tm){try{title=JSON.parse(tm[1]);}catch(_){title=tm[1].replace(/^["']|["']$/g,'');}}
   const pm=fm[1].match(/^pages:\s*(\d+)/m);
   if(pm)pageCount=Number(pm[1])||0;
  }
  const paragraphs=[];let page=1,idx=0;
  const chunks=body.split(/\n{2,}/);
  for(const rawChunk of chunks) {
   let chunk=rawChunk.trim();if(!chunk)continue;
   const pageMarks=[...chunk.matchAll(/<!--\s*p\.(\d+)\s*-->/g)];
   if(pageMarks.length)page=Number(pageMarks[pageMarks.length-1][1])||page;
   chunk=chunk.replace(/<!--\s*p\.\d+\s*-->/g,'').trim();
   if(!chunk)continue;
   const h=chunk.match(/^(#{1,4})\s+(.+)$/);
   if(h) {
    const level=h[1].length;
    if(level===1&&!paragraphs.length&&title&&h[2].trim()===title)continue;
    paragraphs.push({index:++idx,pageNumber:page,kind:'heading',level,text:h[2].trim()});
   } else if(/^\|.+\|\n\|(?:\s*:?-+:?\s*\|)+/.test(chunk)) {
    paragraphs.push({index:++idx,pageNumber:page,kind:'table',text:chunk});
   } else if(/^>\s*\*\*\[图/.test(chunk)) {
    paragraphs.push({index:++idx,pageNumber:page,kind:'figure',text:chunk.replace(/^>\s*/, '')});
   } else if(/^>\s*\*\*\[公式/.test(chunk)||chunk.startsWith('$$')) {
    paragraphs.push({index:++idx,pageNumber:page,kind:'equation',text:chunk.replace(/^>\s*/gm,'').replace(/\$\$/g,'').trim()});
   } else if(chunk.startsWith('> ')) {
    paragraphs.push({index:++idx,pageNumber:page,kind:'paragraph',role:'abstract',text:chunk.replace(/^>\s?/gm,'').trim()});
   } else {
    paragraphs.push({index:++idx,pageNumber:page,kind:'paragraph',text:chunk});
   }
  }
  return {title,pageCount:pageCount||page,paragraphs};
 }
 return {payload,html,read,previous,markdown,tableMarkdown,parseMarkdown};
})();
if(typeof module!=='undefined')module.exports=ReaderRecords;
