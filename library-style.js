/* Independent implementation of the requested library presentation features. */
var UniversalLibraryStyle = (() => {
  const prefix = "remarks-column.style.";
  const defaults = {
    enabled:false, "title.enabled":true, "title.shortcut":"Ctrl + Alt + T", "title.color":"#FFC6D3", "title.opacity":"0.7", "title.tags":false, "title.emojiTags":false, "title.translate":false,
    "creator.enabled":false, "creator.format":"${firstName} ${lastName}", "creator.slices":"0:1", "creator.join":", ",
    "publication.enabled":true, "publication.fields":"publicationTitle, conferenceName, university, publisher",
    "rating.enabled":true, "rating.storage":"extra", "rating.selectedStar":"⭐", "rating.unselectedStar":"🌙", "rating.padding":"2",
    "status.enabled":true, "counts.enabled":true, "views.enabled":true, viewGroups:"[]",
    "journal.enabled":true, "journal.source":"easyscholar", "journal.apiKey":"", "journal.gardenKey":"",
    "journal.fields":"sciif, sci, utd24, ajg, sciBase, ssci, pku, 复合影响因子", "journal.gardenFields":"IF, JCR, 中科院 2025",
    "journal.aliases":"", "journal.map":"北大中文核心=北核, SCIIF=IF, SCIIF(5)=IF(5), SCI基础版=中科院",
    "journal.rankColors":"#ffe2dd, #e8deee, #dbeddb, #fadec9, #e9e8e7", "journal.defaultColor":"#86dad1", "journal.textColor":"auto",
    "journal.sortBy":"sci, -sciif", "journal.opacity":"1", "journal.margin":"0.08", "journal.padding":"0.455"
  };
  const fields = {
    title:[["color","Color","color"],["opacity","Opacity","range",0,1,.01],["tags","Tags","checkbox"],["emojiTags","Emoji","checkbox"],["translate","Translate","checkbox"]],
    creator:[["format","Format"],["slices","Slices"],["join","Join"]],
    publication:[["fields","Fields"]],
    rating:[["selectedStar","Selected Star"],["unselectedStar","Unselected Star"],["padding","Padding","range",0,10,.1]],
    journal:[["source","Source","select","easyscholar","garden"],["apiKey","API Key (EasyScholar)","password"],["gardenKey","API Key (Garden)","password"],["fields","Fields (EasyScholar)","textarea"],["gardenFields","Fields (Garden)","textarea"],["aliases","Aliases","textarea"],["map","Map","textarea"],["rankColors","Rank Colors","textarea"],["defaultColor","Default Color"],["textColor","Text Color"],["sortBy","Sort By"],["opacity","Opacity","range",0,1,.01],["margin","Margin","range",0,.5,.001],["padding","Padding","range",0,1,.001]]
  };
  const labels={title:"标题",journal:"期刊标签",creator:"创作者",rating:"评级",status:"状态",views:"视图组",counts:"分类下条目数",publication:"出版物"};
  const split = value => String(value || "").split(/[,，]/).map(s=>s.trim()).filter(Boolean);
  const extra = (text,key) => String(text || "").split(/\r?\n/).find(s=>s.slice(0,s.indexOf(":" )).trim().toLowerCase()===key.toLowerCase())?.split(":").slice(1).join(":").trim() || "";
  function setExtra(text,key,value) {
    const lines=String(text || "").split(/\r?\n/).filter(s=>s.slice(0,s.indexOf(":" )).trim().toLowerCase()!==key.toLowerCase());
    if(value)lines.push(key+": "+value);return lines.filter((s,i)=>s || i>0).join("\n").trim();
  }
  function creators(item,config) {
    const people=item.getCreators(),indexes=[];
    for(const slice of split(config.slices)) {
      if(/^-?\d+$/.test(slice)){let i=Number(slice);if(i<0)i+=people.length;if(i>=0&&i<people.length)indexes.push(i);}
      else if(/^-?\d*:-?\d*$/.test(slice)){const [a,b]=slice.split(":");indexes.push(...people.map((_,i)=>i).slice(a?Number(a):0,b?Number(b):undefined));}
    }
    return indexes.map(i=>config.format.replace(/\$\{(firstName|lastName|firstCreator)\}/g,(_,key)=>key==="firstCreator"?item.getField("firstCreator"):people[i][key] || "")).join(config.join);
  }
  function rating(item,colors,storage) {
    const stars=item.getTags().filter(t=>/^⭐{1,5}$/u.test(t.tag)&&!colors.has(t.tag));
    const value=extra(item.getField("extra"),"rate"),n=/^[1-5]$/.test(value)?Number(value):0;
    return {value:storage==="tag"&&stars.length?Array.from(stars[0].tag).length:n || (stars[0]?Array.from(stars[0].tag).length:0),tags:stars.map(t=>t.tag)};
  }
  function publication(item,keys) {for(const key of split(keys)){try{const value=item.getField(key);if(value)return String(value);}catch(_){}}return "";}
  function mapping(text,map) {
    for(const line of String(map).split(/[,;\n]/)) {const at=line.indexOf("=");if(at<0)continue;const a=line.slice(0,at).trim(),b=line.slice(at+1).trim(),r=a.match(/^\/(.+)\/([gimuys]*)$/);
      if(r){try{text=text.replace(new RegExp(r[1],r[2]),b);}catch(_){}}else if(text===a)text=b;
    }return text;
  }
  function rankInfo(key,value,source="easyscholar") {
    value=String(value);let rank=1,label=key;
    const annotated=value.match(/\[rank=([1-5])\]/);if(annotated){rank=Number(annotated[1]);value=value.replace(annotated[0],"");}
    else if(/^(sciif|sciif5|IF|5YIF)$/i.test(key)){const n=Number(value);rank=n>=10?1:n>=4?2:n>=2?3:n>=1?4:5;label=key==='sciif'?'SCIIF':key==='sciif5'?'SCIIF(5)':key;}
    else if(/^(sci|ssci|JCR)$/i.test(key)){rank=value==='SSCI'?5:Number(value.match(/[1-4]/)?.[0]||4);label=key==='JCR'?'SCI':key.toUpperCase();if(value!=='SSCI')value='Q'+rank;}
    else if(/sciBase|sciUp|中科院/.test(key)){rank=Number(value.match(/[1-4]/)?.[0]||4);label=key==='sciBase'?'SCI基础版':key==='sciUp'?'SCI升级版':key;}
    else if(/^ajg$/i.test(key)){rank=['4*','4','3','2','1'].indexOf(value)+1||5;label='AJG';}
    else if(key==='pku'){label='北大中文核心';value='';rank=1;}
    else if(key==='cssci'){label=value;rank=value.includes('扩展')?2:1;value='';}
    else if(key==='eii'||key==='ahci'){label=key==='eii'?'EI检索':'A&HCI 检索';value='';rank=2;}
    else if(key==='jci'||key==='JCI'){label='JCI';const n=Number(value);rank=n>=3?1:n>=1?2:n>=.5?3:4;}
    else if(/^(utd24|ft50)$/i.test(key)){label=key.toUpperCase();value='';}
    else if(/^[ABCD]类?$/.test(value)){rank='ABCD'.indexOf(value[0])+1;}
    else rank=Number(value.match(/[1-5]/)?.[0]||1);
    if(label.toUpperCase()===value.toUpperCase())value='';
    return {key:label,value,rank};
  }
  function parseRanks(response,source) {
    if(source==='garden') {const r=response?.results?.[0];if(!r)throw Error('期刊标签响应无效');return r.matched?Object.fromEntries((r.labels||[]).filter(x=>typeof x.value==='string'||typeof x.value==='number').map(x=>[x.name,String(x.value)])):{};}
    if(response?.code!==undefined&&response.code!==200 || !response?.data || (!response.data.officialRank&&!response.data.customRank))throw Error('期刊标签响应无效');
    const out={};for(const [k,v]of Object.entries(response.data.officialRank?.all||{}))if(typeof v==='string'||typeof v==='number')out[k]=String(v);
    const custom=response.data.customRank,keys=['oneRankText','twoRankText','threeRankText','fourRankText','fiveRankText'];
    for(const val of custom?.rank||[]){const m=String(val).match(/^(.+)&&&([1-5])$/),info=m&&custom.rankInfo?.find(i=>String(i.uuid)===m[1]);if(info?.abbName)out[info.abbName]=(info[keys[Number(m[2])-1]]||info.abbName)+'[rank='+m[2]+']';}
    return out;
  }
  function viewPrefs(group,columns,current) {
    const out=JSON.parse(JSON.stringify(current)),keys=columns.map(c=>c.dataKey),resolve=k=>keys.includes(k)?k:keys.find(v=>/rating|status|publicationTags/.test(k)&&v.endsWith(k.replace(/^.*?-(rating|status|publicationTags)$/,'$1')));
    for(const [key,value]of Object.entries(group.prefs||{}))if(!resolve(key)&&!['__proto__','constructor','prototype'].includes(key))out[key]={...(out[key]||{}),...value};
    const visible=new Set((group.dataKeys||[]).map(resolve).filter(Boolean));
    for(const c of columns){const old=Object.entries(group.prefs||{}).find(([k])=>resolve(k)===c.dataKey)?.[1]||{};out[c.dataKey]={...out[c.dataKey],...old,hidden:!visible.has(c.dataKey)};}
    const ordered=[...columns].sort((a,b)=>Number(out[a.dataKey].hidden)-Number(out[b.dataKey].hidden)||(out[a.dataKey].ordinal??keys.indexOf(a.dataKey))-(out[b.dataKey].ordinal??keys.indexOf(b.dataKey)));ordered.forEach((c,i)=>out[c.dataKey].ordinal=i);
    return out;
  }
  const PROTECTED_STATUS_TAGS=new Set(['/pinned','/pinned-parent']);
  const isStatusTag=tag=>typeof tag==='string'&&tag.startsWith('/')&&!PROTECTED_STATUS_TAGS.has(tag.toLowerCase());
  function contrastText(bg){
    const m=String(bg||'').trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if(!m)return '#39444f';
    const hex=m[1].length===3?m[1].split('').map(c=>c+c).join(''):m[1];
    const r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16);
    return (0.299*r+0.587*g+0.114*b)>=150?'#1f2937':'#f8fafc';
  }
  function create(api) {
    const {Zotero:Z,pluginID}=api,windows=new Map(),keys=new Map(),journals=new Map(),pending=new Set(),failures=new Map(),counts=new Map(),heavyCounts=new Map(),tagColorCache=new Map();let observer=null,active=true,requestQueue=Promise.resolve(),writeTimer=null,countTimer=null;
    const get=k=>Z.Prefs.get(prefix+k)??defaults[k],set=(k,v)=>Z.Prefs.set(prefix+k,v),cfg=type=>Object.fromEntries(Object.keys(defaults).filter(k=>k.startsWith(type+'.')).map(k=>[k.slice(type.length+1),get(k)]));
    const error=e=>{Z.logError(e);Z.getMainWindow()?.alert(String(e.message||e));};
    const editable=item=>item?.isRegularItem?.()&&Z.Libraries.get(item.libraryID)?.editable;
    const colors=item=>{const id=item.libraryID;let map=tagColorCache.get(id);if(!map){map=Z.Tags.getColors(id);tagColorCache.set(id,map);}return map;};
    const node=(doc,tag,cls,text)=>{const n=doc.createElementNS('http://www.w3.org/1999/xhtml',tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const xul=(doc,tag,label)=>{const n=doc.createXULElement(tag);if(label)n.setAttribute('label',label);return n;};
    function refresh(){for(const win of windows.keys())win.ZoteroPane.itemsView?.refreshAndMaintainSelection?.();}
    function groups(){try{return JSON.parse(get('viewGroups')).filter(g=>g&&typeof g.name==='string'&&Array.isArray(g.dataKeys));}catch(_){return [];}}
    function saveGroups(value){set('viewGroups',JSON.stringify(value));for(const state of windows.values())drawViews(state);}
    function showForm(win,title,inputs,values,save) {
      const args={title,inputs,values:{...values},defaults,save:async data=>{await save(data);refresh();}};
      const dialog=win.openDialog(api.settingsURL||'chrome://zotero-universal-plugin/content/library-style-settings.xhtml','', 'chrome,centerscreen,resizable,dialog=no,width=600,height=700',args);
      windows.get(win)?.dialogs.add(dialog);return dialog;
    }
    function translateSelectedTitles(win,force=false) {
      if(!api.translateTitles){error(Error('AI 翻译服务尚未就绪'));return Promise.resolve();}
      const items=(win?.ZoteroPane?.getSelectedItems?.()||[]).filter(item=>item?.isRegularItem?.());
      return Promise.resolve(api.translateTitles(items,{force})).then(result=>{if(result?.translated)refresh();return result;}).catch(error);
    }
    function settings(win,type) {
      showForm(win,'列设置 ('+labels[type]+')',fields[type].map(([key,label,inputType='text',...rest])=>({key,label,type:inputType,options:inputType==='select'?rest:undefined,min:rest[0],max:rest[1],step:rest[2],default:defaults[type+'.'+key]})),cfg(type),data=>{for(const [k,v]of Object.entries(data))set(type+'.'+k,v);if(type==='title'&&data.translate){void translateSelectedTitles(win,false);}});
    }
    async function setRating(item,value){if(!editable(item))throw Error('当前条目不可编辑');const current=rating(item,colors(item),get('rating.storage')),n=value===current.value?0:value;for(const tag of current.tags)item.removeTag(tag);item.setField('extra',setExtra(item.getField('extra'),'rate',get('rating.storage')==='extra'&&n?String(n):''));if(get('rating.storage')==='tag'&&n)item.addTag('⭐'.repeat(n));await item.saveTx();}
    async function setStatus(item,status){if(!editable(item))throw Error('当前条目不可编辑');for(const {tag}of item.getTags())if(isStatusTag(tag)&&tag!==status)item.removeTag(tag);if(status)item.addTag(status);await item.saveTx();}
    function statusMenu(item,anchor,win){const doc=win.document,pop=xul(doc,'menupopup');doc.documentElement.append(pop);pop.addEventListener('popuphidden',()=>pop.remove(),{once:true});
      const add=(label,fn,checked)=>{const n=xul(doc,'menuitem',label);if(checked){n.setAttribute('type','checkbox');n.setAttribute('checked','true');}n.addEventListener('command',()=>Promise.resolve(fn()).catch(error));pop.append(n);};
      for(const [tag,color]of [...colors(item)].filter(([t])=>isStatusTag(t)).sort((a,b)=>a[1].position-b[1].position))add(tag.slice(1),()=>setStatus(item,tag),item.getTags().some(t=>t.tag===tag));
      add('清除状态',()=>setStatus(item,null));add('创建状态…',()=>showForm(win,'创建状态',[{key:'name',label:'Name'},{key:'color',label:'Color',type:'color'},{key:'apply',label:'应用到选中条目',type:'checkbox'}],{name:'',color:'#2ea8e5',apply:true},async data=>{
        const name=String(data.name).trim().replace(/^\/+/,''),tag='/'+name;if(!name||/[\r\n]/.test(name))throw Error('请输入有效状态名称');const map=colors(item);await Z.Tags.setColor(item.libraryID,tag,data.color,map.get(tag)?.position??Math.max(-1,...[...map.values()].map(v=>v.position))+1);tagColorCache.delete(item.libraryID);
        const selected=win.ZoteroPane.getSelectedItems(),targets=selected.some(i=>i.id===item.id)?selected:[item];if(data.apply)for(const target of targets.filter(i=>i.libraryID===item.libraryID))await setStatus(target,tag);
      }));pop.openPopup(anchor,'after_start',0,0,false,false);
    }
    function journalName(item){return publication(item,get('publication.fields'));}
    function journalKey(name){return JSON.stringify([get('journal.source'),name,get('journal.aliases')]);}
    function cacheSave(){if(writeTimer!==null)return;const win=Z.getMainWindow();writeTimer=win.setTimeout(async()=>{writeTimer=null;try{await api.writeCache(Object.fromEntries(journals));}catch(e){Z.logError('万能插件期刊缓存保存失败');}},500);}
    async function updateJournal(item,force=false){const name=journalName(item),key=journalKey(name),source=get('journal.source'),token=get(source==='garden'?'journal.gardenKey':'journal.apiKey');if(!name||pending.has(key)||!force&&(journals.has(key)||(failures.get(key)||0)>Date.now()))return;if(!token){if(force)error(Error('请先在列设置中填写该来源的 API Key'));return;}
      pending.add(key);requestQueue=requestQueue.catch(()=>{}).then(async()=>{if(!active){pending.delete(key);return;}try{const names=new Set([name]);for(const line of String(get('journal.aliases')).split(/[;\n]/)){const pair=line.split('=').map(s=>s.trim());if(pair.includes(name))for(const v of pair)if(v)names.add(v);}const data={};
        for(const title of names){if(!active)break;let result;try{result=await api.request(source,title,token);}catch(_){throw Error('期刊标签请求失败，请检查来源、密钥和网络');}Object.assign(data,parseRanks(result,source));}
        if(active){journals.set(key,data);cacheSave();refresh();}
      }catch(e){failures.set(key,Date.now()+60000);if(force)error(e);}finally{pending.delete(key);const win=Z.getMainWindow();if(active&&win)await new Promise(r=>win.setTimeout(r,400));}});return requestQueue;
    }
    function journalData(item,fetchMissing=false){const name=journalName(item),data=journals.get(journalKey(name));if(!data){if(fetchMissing)void updateJournal(item);return {};}return data;}
    function renderCustom(type,item,doc,column,index){const cell=node(doc,'span','cell '+column.className);if(!item?.isRegularItem?.())return cell;const win=doc.defaultView;
      if(type==='rating'){const value=rating(item,colors(item),get('rating.storage')).value,selected=win.ZoteroPane.itemsView.selection?.isSelected(index),stars=[];
        const paint=n=>stars.forEach((s,i)=>{s.textContent=i<n?get('rating.selectedStar'):get('rating.unselectedStar');s.style.visibility=n||selected?'visible':'hidden';});
        for(let i=1;i<=5;i++){const star=node(doc,'span','upl-star');star.tabIndex=0;star.setAttribute('role','button');star.setAttribute('aria-label','评级 '+i);star.style.padding=`0 ${Number(get('rating.padding'))||0}px`;const save=()=>setRating(item,i).catch(error);star.addEventListener('click',e=>{e.stopPropagation();save();});star.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();save();}});star.addEventListener('mouseenter',()=>paint(i));stars.push(star);cell.append(star);}cell.addEventListener('mouseleave',()=>paint(value));paint(value);
      } else if(type==='status'){const map=colors(item),tag=item.getTags().find(t=>isStatusTag(t.tag)&&map.has(t.tag))?.tag,button=node(doc,'span','upl-status',tag?'● '+tag.slice(1):'');button.tabIndex=0;button.setAttribute('role','button');button.setAttribute('aria-label','状态');button.setAttribute('aria-haspopup','menu');if(tag){const color=map.get(tag).color;const selected=win.ZoteroPane.itemsView.selection?.isSelected(index);button.style.color=selected?'#fff':color;button.style.background=selected?'#ffffff30':color+'30';}else button.style.minWidth='16px';button.addEventListener('click',()=>statusMenu(item,button,win));button.addEventListener('keydown',e=>{if(['Enter',' ','ArrowDown'].includes(e.key)){e.preventDefault();statusMenu(item,button,win);}});cell.append(button);
      } else {const data=journalData(item,true),config=cfg('journal'),palette=split(config.rankColors);for(const key of split(config.source==='garden'?config.gardenFields:config.fields)){if(data[key]===undefined||data[key]==='')continue;const info=rankInfo(key,data[key],config.source),bg=palette[info.rank-1]||config.defaultColor,fg=config.textColor==='auto'?contrastText(bg):config.textColor,tag=node(doc,'span','upl-journal',[...new Set([mapping(info.key,config.map),mapping(info.value,config.map)])].filter(Boolean).join(' '));tag.style.cssText=`background:${bg};color:${fg};opacity:${Number(config.opacity)};margin:${Number(config.margin)}em;padding:.05em ${Number(config.padding)}em`;cell.append(tag);}cell.title=journalName(item)+' — 点击更新期刊标签';cell.addEventListener('click',()=>updateJournal(item,true));}
      return cell;
    }
    function patch(host,key,make,cleanups){if(!host||typeof host[key]!=='function')return;const descriptor=Object.getOwnPropertyDescriptor(host,key),old=host[key],fn=make(old);host[key]=fn;cleanups.push(()=>{if(host[key]!==fn)return;if(descriptor)Object.defineProperty(host,key,descriptor);else delete host[key];});}
    function enhance(state){const {win,cleanups}=state,view=win.ZoteroPane.itemsView;patch(view,'_renderCell',old=>function(index,data,column,first){const cell=old.call(this,index,data,column,first);if(!active||!get('enabled'))return cell;const item=this.getRow(index)?.ref,key=column.dataKey;if(!item?.isRegularItem?.())return cell;
        if(key==='firstCreator'&&get('creator.enabled')){const text=cell.querySelector('.cell-text')||cell;text.textContent=creators(item,cfg('creator'));}
        if(key==='publicationTitle'&&get('publication.enabled')){const text=cell.querySelector('.cell-text')||cell;text.textContent=journalName(item);}
        if(key==='title'&&get('title.enabled')){const text=cell.querySelector('.cell-text');if(!text)return cell;const title=extra(item.getField('extra'),'titleTranslation');if(get('title.translate')&&title)text.textContent=title;
          cell.querySelectorAll('.upl-title-tags').forEach(n=>n.remove());
          if(!get('title.tags'))for(const swatch of cell.querySelectorAll('.colored-tag-swatches, .tag-swatch.colored'))swatch.remove();
          const emoji=get('title.emojiTags');let legacy=null;
          if(emoji)legacy=rating(item,colors(item),get('rating.storage'));
          for(const swatch of cell.querySelectorAll('.tag-swatch.emoji'))if(!emoji||legacy.tags.includes(swatch.textContent.trim()))swatch.remove();
          if(emoji&&legacy.value){const star=node(win.document,'span','tag-swatch emoji upl-title-tags',String(get('rating.selectedStar')).repeat(legacy.value));text.before(star);}
          const values=api.readingTimes?.(item)||[];if(values.length&&Number(get('title.opacity'))>0){const mean=values.reduce((a,b)=>a+b,0)/values.length,max=Math.max(60,(mean+Math.max(...values))/2),bar=node(win.document,'span','upl-progress');bar.style.opacity=get('title.opacity');bar.style.background=`linear-gradient(to right,${values.map((v,i)=>`${get('title.color')}${Math.round(Math.min(1,v/max)*255).toString(16).padStart(2,'0')} ${i/values.length*100}% ${(i+1)/values.length*100}%`).join(',')})`;text.style.position='relative';text.style.zIndex='1';text.prepend(bar);}
        }return cell;},cleanups);
    }
    function model(win){const view=win.ZoteroPane.itemsView,m=view.tree._columns;return {view,m,columns:m.getAsArray?.()||m._columns,get:()=>view._getColumnPrefs?.()||m._getPrefs(),store:p=>view._storeColumnPrefs?view._storeColumnPrefs(p):m._storePrefs(p)};}
    function snapshot(win){const m=model(win);return {dataKeys:m.columns.filter(c=>!c.hidden).map(c=>c.dataKey),prefs:JSON.parse(JSON.stringify(m.get()))};}
    async function applyView(win,group){const m=model(win),prefs=viewPrefs(group,m.columns,m.get());m.store(prefs);await m.view._resetColumns?.();await m.view.refreshAndMaintainSelection?.();drawViews(windows.get(win));}
    function editView(win,index=-1){const list=groups(),old=list[index],initial=old?{...old,position:index+1,current:false}:{name:'',position:list.length+1,content:'',shortcut:'',current:true};showForm(win,old?'Update View':'Add View',[{key:'name',label:'Name'},{key:'position',label:'Position',type:'number',min:1,max:100},{key:'content',label:'Content'},{key:'shortcut',label:'Shortcut'},{key:'current',label:'Current',type:'checkbox'}],initial,data=>{if(!data.name.trim())throw Error('请输入视图名称');const group={...(old||{}),name:data.name.trim(),content:data.content,shortcut:data.shortcut,...(!old||data.current?snapshot(win):{})};if(old)list.splice(index,1);list.splice(Math.max(0,Number(data.position)-1),0,group);saveGroups(list);});}
    function drawViews(state){if(!state)return;state.toolbar?.remove();if(!get('views.enabled'))return;const {win}=state,host=win.document.getElementById('zotero-items-toolbar');if(!host)return;const bar=node(win.document,'div','upl-viewgroups');state.toolbar=bar;for(const group of groups()){const dot=node(win.document,'button','', '●');dot.title=[group.name,group.content,group.shortcut].filter(Boolean).join('\n');dot.setAttribute('aria-label',group.name);const m=model(win),expected=viewPrefs(group,m.columns,m.get()),shown=m.columns.filter(c=>!c.hidden).map(c=>c.dataKey),wanted=m.columns.filter(c=>!expected[c.dataKey].hidden).sort((a,b)=>(expected[a.dataKey].ordinal??0)-(expected[b.dataKey].ordinal??0)).map(c=>c.dataKey),current=JSON.stringify(shown)===JSON.stringify(wanted);dot.setAttribute('aria-pressed',String(current));dot.style.color=current?'#FF597B':'#F9B5D0';dot.addEventListener('click',()=>applyView(win,group).catch(error));bar.append(dot);}host.append(bar);}
    function menu(state){const {win,cleanups}=state,doc=win.document;let header=null,headerX=null;
      const normKey=value=>String(value||'').trim().toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'');
      const hasHeaderBar=()=>Boolean(doc.querySelector('.virtualized-table-header'));
      const capture=e=>{
        const inHeader=e.target?.closest?.('.virtualized-table-header');
        if(inHeader){
          header=e.target.closest?.('.cell')||inHeader;
          headerX=Number.isFinite(e.clientX)?e.clientX:null;
        }else if(!hasHeaderBar()&&e.target?.closest?.('.cell')){
          header=e.target.closest('.cell');
          headerX=Number.isFinite(e.clientX)?e.clientX:null;
        }else{
          header=null;headerX=null;
        }
      };
      doc.addEventListener('mousedown',capture,true);doc.addEventListener('contextmenu',capture,true);
      cleanups.push(()=>{doc.removeEventListener('mousedown',capture,true);doc.removeEventListener('contextmenu',capture,true);});
      const resolveHeaderCell=pop=>{
        const triggerCell=pop?.triggerNode?.closest?.('.virtualized-table-header .cell');
        if(triggerCell)return triggerCell;
        if(header?.classList?.contains('cell'))return header;
        const bar=header?.closest?.('.virtualized-table-header')||pop?.triggerNode?.closest?.('.virtualized-table-header');
        if(bar&&headerX!==null){
          for(const cell of bar.querySelectorAll('.cell')){
            const rect=cell.getBoundingClientRect?.();
            if(rect&&rect.width>0&&headerX>=rect.left&&headerX<=rect.right)return cell;
          }
        }
        return null;
      };
      const resolveHeaderType=cell=>{
        if(!cell)return null;
        const cols=(model(win).columns||[]).filter(Boolean);
        const visibleCols=cols.filter(c=>!c.hidden);
        const attrKey=cell.dataset?.columnKey||cell.getAttribute?.('data-column-key')||cell.getAttribute?.('data-key')||'';
        const classList=[...(cell.classList||[])];
        const normClasses=new Set(classList.map(normKey).filter(Boolean));
        const cellId=normKey(cell.id||'');
        const cellText=String(cell.textContent||'').trim();
        let matchedKey='';
        if(attrKey)matchedKey=attrKey;
        if(!matchedKey){
          const byClass=cols.find(c=>{
            const dk=String(c.dataKey||''),cn=String(c.className||''),ndk=normKey(dk),ncn=normKey(cn);
            return (dk&&(classList.includes(dk)||normClasses.has(ndk)||cellId===ndk||cellId==='zotero-items-column-'+ndk))
              ||(cn&&(classList.includes(cn)||normClasses.has(ncn)));
          });
          if(byClass)matchedKey=byClass.dataKey;
        }
        if(!matchedKey&&cellText){
          const byLabel=visibleCols.find(c=>String(c.label||'').trim()===cellText)||cols.find(c=>String(c.label||'').trim()===cellText);
          if(byLabel)matchedKey=byLabel.dataKey;
        }
        if(!matchedKey){
          const headerBar=cell.closest?.('.virtualized-table-header');
          if(headerBar){
            const cells=[...headerBar.querySelectorAll('.cell')];
            const idx=cells.indexOf(cell);
            if(idx>=0&&visibleCols[idx])matchedKey=visibleCols[idx].dataKey;
          }
        }
        const candidates={creator:'firstCreator',publication:'publicationTitle',journal:keys.get('journal'),rating:keys.get('rating'),title:'title'};
        if(matchedKey){
          const nMatched=normKey(matchedKey);
          return Object.keys(fields).find(t=>{const k=candidates[t];return k&&(matchedKey===k||nMatched===normKey(k));})||null;
        }
        // 最后兜底：仅精确匹配该 cell 的类（不使用易误判的模糊后缀），或精确匹配列标题文字。
        return Object.keys(fields).find(t=>{
          const k=candidates[t];
          if(!k)return false;
          const nk=normKey(k);
          return classList.includes(k)||normClasses.has(nk)||cellText===labels[t];
        })||null;
      };
      const popup=e=>{const pop=e.target;if(pop.id!=='zotero-column-picker')return;drawViews(state);pop.querySelectorAll('[data-upl-menu]').forEach(n=>n.remove());const add=(tag,label,parent=pop)=>{const n=xul(doc,tag,label);n.dataset.uplMenu='true';parent.append(n);return n;},cmd=(label,fn,parent=pop)=>{const n=add('menuitem',label,parent);n.addEventListener('command',()=>Promise.resolve(fn()).catch(error));return n;};
        const type=resolveHeaderType(resolveHeaderCell(pop));
        if(type){add('menuseparator');cmd('列设置 ('+labels[type]+')',()=>settings(win,type));if(type==='title')cmd('翻译选中条目标题（AI）',()=>translateSelectedTitles(win,false));}
        if(get('views.enabled')){add('menuseparator');const groupMenu=add('menu','视图组'),sub=add('menupopup','',groupMenu);groups().forEach((g,i)=>{const group=add('menu',g.name,sub),child=add('menupopup','',group);cmd('应用',()=>applyView(win,g),child);cmd('更新…',()=>editView(win,i),child);cmd('删除',()=>{const list=groups();list.splice(i,1);saveGroups(list);},child);});cmd('新增视图…',()=>editView(win),sub);}
      };doc.addEventListener('popupshowing',popup);cleanups.push(()=>doc.removeEventListener('popupshowing',popup));
      const matches=(e,text)=>{const parts=String(text||'').toLowerCase().split('+').map(s=>s.trim()),key=parts.pop();const wantMeta=parts.includes('cmd')||parts.includes('meta');return key&&e.key.toLowerCase()===key&&e.ctrlKey===parts.includes('ctrl')&&e.altKey===parts.includes('alt')&&e.shiftKey===parts.includes('shift')&&e.metaKey===wantMeta;};
      const isEditableTarget=t=>Boolean(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName||'')||t.closest?.('editable-text,[contenteditable="true"]')));
      const shortcut=e=>{if(isEditableTarget(e.target))return;if(matches(e,get('title.shortcut'))){const next=!get('title.translate');set('title.translate',next);refresh();if(next)void translateSelectedTitles(win,false);e.preventDefault();}else for(const g of groups()){if(matches(e,g.shortcut)){void applyView(win,g).catch(error);e.preventDefault();break;}}};win.addEventListener('keydown',shortcut);cleanups.push(()=>win.removeEventListener('keydown',shortcut));
    }
    async function countRow(row){const lib=row.ref?.libraryID??row.ref?._libraryID;if(row.type==='collection')return Z.Prefs.get('recursiveCollections')?new Set(row.ref.getDescendents(false,'item',false).map(i=>i.id)).size:row.ref.getChildItems(true,false).length;
      if(row.type==='search')return (await row.ref.search()).length;if(row.type==='trash')return (await Z.Items.getDeleted(lib)).length;if(row.type==='recentlyRead'&&Z.Items.getLastRead)return (await Z.Items.getLastRead(lib)).length;
      if(['library','group','feed','unfiled'].includes(row.type)){const key=row.type+':'+lib,hit=heavyCounts.get(key);if(hit&&hit.expires>Date.now())return hit.value;let value=null;if(typeof Z.DB?.valueQueryAsync==='function'&&Number.isInteger(lib)){try{const base='SELECT COUNT(*) FROM items i LEFT JOIN deletedItems d ON i.itemID=d.itemID LEFT JOIN itemAttachments a ON i.itemID=a.itemID LEFT JOIN itemNotes n ON i.itemID=n.itemID LEFT JOIN itemAnnotations an ON i.itemID=an.itemID WHERE i.libraryID=? AND d.itemID IS NULL AND a.parentItemID IS NULL AND n.parentItemID IS NULL AND an.itemID IS NULL';const sql=row.type==='unfiled'?base+' AND NOT EXISTS (SELECT 1 FROM collectionItems ci WHERE ci.itemID=i.itemID)':base;const result=await Z.DB.valueQueryAsync(sql,[lib]);if(Number.isFinite(Number(result)))value=Number(result);}catch(_){value=null;}}if(value===null){const items=await Z.Items.getAll(lib,true,false);value=items.filter(i=>i.isTopLevelItem()&&(row.type!=='unfiled'||!i.getCollections().length)).length;}heavyCounts.set(key,{value,expires:Date.now()+60000});return value;}if(row.type==='duplicates'&&row.ref?._sets)return Object.keys(row.ref._sets._objects).length;return null;}
    function scheduleCountRefresh(){if(countTimer!==null)return;const win=Z.getMainWindow?.();if(!win)return;countTimer=win.setTimeout(()=>{countTimer=null;if(!active)return;counts.clear();for(const w of windows.keys())w.ZoteroPane?.collectionsView?.tree?.invalidate?.();},350);}
    function countKey(row){return [row.type,row.ref?.libraryID??row.ref?._libraryID,row.ref?.id??row.ref?.key??row.id].join(':');}
    function decorateCount(state,view,index,div){
      if(!div?.querySelectorAll)return div;
      div.querySelectorAll('.upl-count').forEach(n=>n.remove());
      if(!active||!get('counts.enabled'))return div;
      let row=null;try{row=view.getRow(index);}catch(_){row=null;}
      if(!row||row.isSeparator?.()||row.isHeader?.())return div;
      const primary=div.querySelector('.primary');
      if(!primary||primary.querySelector('[class*="collection-item-count"]'))return div;
      const key=countKey(row),token={};div.__uplCount=token;
      if(!counts.has(key)){const task=new Promise(resolve=>state.win.setTimeout(resolve,0)).then(()=>countRow(row)).catch(()=>null);counts.set(key,task);if(counts.size>256)counts.delete(counts.keys().next().value);}
      counts.get(key).then(n=>{if(!active||n===null||n===undefined||div.__uplCount!==token||!div.isConnected||!primary.isConnected)return;const badge=node(state.win.document,'span','upl-count',String(n));badge.setAttribute('aria-label',`${n} 个条目`);primary.append(badge);});
      return div;
    }
    function removeCountPatch(state){const current=state.countPatch;if(!current)return;state.countPatch=null;try{current.cleanup();}catch(_){}}
    function installCounts(state){
      if(!active||!get('counts.enabled'))return;
      const view=state.win.ZoteroPane?.collectionsView,tree=view?.tree,host=tree?._jsWindow;
      if(typeof view?.getRow!=='function'||typeof tree?._renderItem!=='function'||typeof host?.renderItem!=='function'){
        // 分类侧栏可能晚于窗口就绪；短暂重试，避免一次取不到就永久停用列数。
        if(state.countRetryTimer!==null&&state.countRetryTimer!==undefined)return;
        if((state.countRetries=(state.countRetries||0)+1)>60)return;
        state.countRetryTimer=state.win.setTimeout(()=>{state.countRetryTimer=null;installCounts(state);},500);
        state.cleanups.push(()=>{if(state.countRetryTimer!==null&&state.countRetryTimer!==undefined){state.win.clearTimeout(state.countRetryTimer);state.countRetryTimer=null;}});
        return;
      }
      if(state.countPatch?.tree===tree&&state.countPatch?.host===host&&state.countPatch?.view===view)return;
      removeCountPatch(state);
      const cleanups=[];
      // 真正绘制行的是 collectionsView.tree._jsWindow.renderItem；只改 collectionsView.renderItem 不会影响已挂载的虚拟列表。
      // 同时包装 tree._renderItem，使后续 _jsWindow.update() 重新绑定时仍自动附加列数。
      patch(tree,'_renderItem',old=>function(index,...args){return decorateCount(state,view,index,old.call(this,index,...args));},cleanups);
      patch(host,'renderItem',old=>function(index,...args){return decorateCount(state,view,index,old.call(this,index,...args));},cleanups);
      state.countPatch={view,tree,host,cleanup:()=>{for(const fn of cleanups.reverse())fn();state.win.document.querySelectorAll('.upl-count').forEach(n=>n.remove());}};
      state.cleanups.push(()=>removeCountPatch(state));
      try{host.invalidate?.();}catch(_){}
    }
    async function attach(win){if(!get('enabled')||windows.has(win)||!win.ZoteroPane?.itemsView?.tree)return;const state={win,cleanups:[],dialogs:new Set()};windows.set(win,state);const style=node(win.document,'style');style.textContent='.upl-star{cursor:pointer}.upl-status{display:inline-block;border-radius:1em;padding:1px 8px;cursor:pointer}.upl-journal{border-radius:3px;white-space:nowrap}.upl-title-tags{display:inline-flex;gap:3px;margin-right:4px}.upl-progress{position:absolute;inset:0;pointer-events:none;z-index:-1}.upl-count{flex:0 0 auto;margin-left:auto;padding-left:6px;font-size:11px;opacity:.62;font-variant-numeric:tabular-nums;white-space:nowrap}.upl-viewgroups{display:flex;align-items:center}.upl-viewgroups button{border:0;background:transparent;color:#f38ba8;cursor:pointer}';(win.document.head||win.document.documentElement).append(style);state.cleanups.push(()=>style.remove());enhance(state);menu(state);installCounts(state);drawViews(state);await win.ZoteroPane.itemsView.refreshAndMaintainSelection();}
    function detach(win){const state=windows.get(win);if(!state)return;removeCountPatch(state);for(const fn of state.cleanups.reverse())fn();state.toolbar?.remove();for(const dialog of state.dialogs)if(!dialog.closed)dialog.close();win.document.querySelectorAll('.upl-count').forEach(n=>n.remove());windows.delete(win);}
    async function start(){if(!get('enabled'))return;try{for(const [k,v]of Object.entries(await api.readCache()||{}))journals.set(k,v);}catch(_){}if(!active)return;for(const type of ['journal','rating','status'])if(get(type+'.enabled')){const dataKey=Z.ItemTreeManager.registerColumn({dataKey:type==='journal'?'publicationTags':type,label:labels[type],pluginID,zoteroPersist:['width','hidden','sortDirection'],width:type==='journal'?'220':'120',minWidth:type==='journal'?80:90,flex:0,enabledTreeIDs:['main'],dataProvider:item=>!item?.isRegularItem?.()?'':type==='rating'?String(rating(item,colors(item),get('rating.storage')).value):type==='status'?item.getTags().find(t=>isStatusTag(t.tag)&&colors(item).has(t.tag))?.tag||'':split(get('journal.sortBy')).map(field=>{const reverse=field.startsWith('-'),key=field.replace(/^-/,'');const val=journalData(item,false)[key];if(!val)return '0.000000';const info=rankInfo(key,val),n=Number(String(val).replace(/[^\d.]/g,''))||0,scaled=Math.min(999999,Math.max(0,Math.round(n*1000)));return `${reverse?info.rank:9-info.rank}.${String(reverse?999999-scaled:scaled).padStart(6,'0')}`;}).join('.'),renderCell:(index,data,column,first,doc)=>renderCustom(type,doc.defaultView.ZoteroPane.itemsView.getRow(index)?.ref,doc,column,index)});if(!dataKey)throw Error('无法注册'+labels[type]+'列');keys.set(type,dataKey);}
      observer=Z.Notifier.registerObserver({notify:(event,type,ids)=>{
        if(type==='tab'){if(event==='select'&&Z.getMainWindow()?.Zotero_Tabs?.selectedID==='zotero-pane')refresh();return;}
        if(type==='item-tag'||type==='setting'){tagColorCache.clear();return;}
        if(type==='item'){
          if(!['add','delete','trash','refresh'].includes(event))return;
          // 子笔记、批注、子附件的增删不改变分类/文库顶层计数，避免每次保存译文或划线都刷新整棵分类树。
          let affectsCounts=!Array.isArray(ids)||!ids.length;
          for(const id of ids||[]){const item=Z.Items?.get?.(id);if(!item){affectsCounts=true;break;}if(item.isAttachment?.()||item.isNote?.()||item.isAnnotation?.()){if(!item.parentID){affectsCounts=true;break;}}else if(item.isRegularItem?.()){affectsCounts=true;break;}}
          if(!affectsCounts)return;
          scheduleCountRefresh();return;
        }
        if(type==='collection'||type==='collection-item'){scheduleCountRefresh();}
      }},['item','collection','collection-item','item-tag','setting','tab'],'universal-style');for(const win of Z.getMainWindows())await attach(win);
    }
    function stop(){active=false;if(observer)Z.Notifier.unregisterObserver(observer);for(const win of [...windows.keys()])detach(win);for(const key of keys.values())Z.ItemTreeManager.unregisterColumn(key);keys.clear();heavyCounts.clear();tagColorCache.clear();if(countTimer!==null){Z.getMainWindow()?.clearTimeout(countTimer);countTimer=null;}if(writeTimer!==null){Z.getMainWindow()?.clearTimeout(writeTimer);writeTimer=null;void api.writeCache?.(Object.fromEntries(journals)).catch(()=>{});}}
    return {start,stop,attach,detach,get,set,settings,showForm,groups,saveGroups,applyView,snapshot,keys,setRating,setStatus,updateJournal};
  }
  return {create,defaults,fields,labels,prefix,extra,setExtra,creators,rating,publication,mapping,rankInfo,parseRanks,viewPrefs};
})();
if(typeof module!=="undefined")module.exports=UniversalLibraryStyle;
