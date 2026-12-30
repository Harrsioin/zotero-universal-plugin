/* 新增条目增量去重：不在启动时构建全库索引。 */
var UniversalDedupe=(()=>{
 "use strict";
 const text=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]/gu,'');
 const field=(item,name)=>String(item.getField(name)||'').trim();
 const doi=item=>field(item,'DOI').toLowerCase().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,'');
 const isbn=item=>field(item,'ISBN').split(/[;,]/).map(v=>v.replace(/[^0-9X]/gi,'').toUpperCase()).filter(v=>/^(?:\d{9}[\dX]|\d{13})$/.test(v));
 const year=item=>field(item,'date').match(/\b(?:19|20)\d{2}\b/)?.[0];
 const author=item=>{const first=(item.getCreators?.()||[])[0];return text(first?.lastName||first?.name||first?.firstName);};
 const eligible=item=>!!item && !item.deleted && !item.parentID && item.isRegularItem?.();
 function matches(a,b){
  if(!eligible(a)||!eligible(b)||a.id===b.id||a.libraryID!==b.libraryID||a.itemTypeID!==b.itemTypeID)return false;
  const x=doi(a),y=doi(b);if(x&&y)return /^10\.\d{4,9}\/\S+$/.test(x)&&x===y;
  const books=isbn(a);if(books.length&&isbn(b).some(v=>books.includes(v)))return true;
  const title=text(field(a,'title')),minLen=/[\u3400-\u9fff]/.test(title)?6:20;
  return title.length>=minLen && title===text(field(b,'title')) && !!year(a) && year(a)===year(b) && !!author(a) && author(a)===author(b);
 }
 function detail(item){
  const data=item.toJSON?.()||{},ignored=new Set(['key','version','dateAdded','dateModified','collections','tags','relations','itemType']);
  return Object.entries(data).reduce((score,[key,value])=>ignored.has(key)||!value?score:score+(typeof value==='string'?10+Math.min(value.length,100)/100:Array.isArray(value)?value.length*10:0),0);
 }
 function master(items,rule='detailed'){
  return items.slice().sort((a,b)=>{
   let diff=0;if(rule==='oldest')diff=String(a.dateAdded||'').localeCompare(String(b.dateAdded||''));
   else if(rule==='newest')diff=String(b.dateAdded||'').localeCompare(String(a.dateAdded||''));
   else if(rule==='modified')diff=String(b.dateModified||'').localeCompare(String(a.dateModified||''));
   else diff=detail(b)-detail(a);
   return diff||a.id-b.id;
  })[0];
 }
 function choose(items,newIDs,action,rule){
  const pool=action==='new'?items.filter(i=>newIDs.has(i.id)):action==='existing'?items.filter(i=>!newIDs.has(i.id)):items;
  return master(pool.length?pool:items,rule);
 }
 function create(api){
  const pending=new Set(),recent=new Map(),examined=new Map();let timer=null,running=false,closed=false;
  const now=()=>api.now?.()??Date.now();
  const signature=item=>JSON.stringify([field(item,'DOI'),field(item,'ISBN'),field(item,'title'),year(item),author(item)]);
  function schedule(){if(closed||timer!==null||running)return;timer=api.schedule(()=>{timer=null;drain().catch(api.error);},1200);}
  function notify(event,type,ids){
   if(closed||type!=='item'||!['add','modify'].includes(event)||!api.config().enabled)return;
   for(const [id,time]of recent)if(now()-time>120000){recent.delete(id);examined.delete(id);}
   for(const id of ids){if(event==='add'&&eligible(api.get(id)))recent.set(id,now());if(recent.has(id)&&eligible(api.get(id))&&examined.get(id)!==signature(api.get(id)))pending.add(id);}
   if(pending.size)schedule();
  }
  async function drain(){
   if(closed||running)return;if(timer!==null){api.cancel(timer);timer=null;}running=true;
   const attempted=new Set();
   try{while(pending.size&&!closed){
    const id=pending.values().next().value;pending.delete(id);const config=api.config();if(!config.enabled){pending.clear();recent.clear();break;}
    if(attempted.has(id))continue;
    const item=api.get(id);if(!eligible(item))continue;
    const candidates=await api.candidates(item);if(closed)break;examined.set(id,signature(item));
    // 候选之间也必须一致，避免缺少 DOI 的同题名条目连接两个不同 DOI。
    const group=[item];for(const candidate of candidates)if(!group.some(i=>i.id===candidate.id)&&group.every(i=>matches(i,candidate)))group.push(candidate);
    if(group.length<2)continue;group.forEach(i=>{attempted.add(i.id);examined.set(i.id,signature(i));});
    let action=config.action||'ask';if(action==='all'){api.report?.({count:group.length,action});continue;}
    if(action==='ask'){
     const askStarted=now();
     action=await api.ask(group,master(group,config.master));
     const elapsed=Math.max(0,now()-askStarted);
     if(elapsed>0)for(const [rid,ts]of recent)recent.set(rid,ts+elapsed);
    }
    if(closed||!api.config().enabled)break;
    if(api.config().action!==config.action)continue;
    if(!['new','existing','recommended'].includes(action))continue;
    const live=group.map(i=>api.get(i.id));
    if(!live.every(eligible)||!live.every(i=>i.isEditable?.()!==false)||!live.every(i=>live.every(j=>i.id===j.id||matches(i,j))))continue;
    const primary=choose(live,new Set(recent.keys()),action,config.master);
    await api.merge(primary,live.filter(i=>i.id!==primary.id));api.report?.({count:live.length,action,master:primary.id});
    for(const i of live){pending.delete(i.id);recent.delete(i.id);}
    await api.yield();
   }}finally{running=false;if(pending.size&&!closed&&api.config().enabled)schedule();}
  }
  return {notify,drain,stop(){closed=true;if(timer!==null)api.cancel(timer);timer=null;pending.clear();recent.clear();examined.clear();},get pending(){return pending.size;}};
 }
 return {doi,isbn,matches,master,choose,create,eligible};
})();
if(typeof module!=='undefined')module.exports=UniversalDedupe;
