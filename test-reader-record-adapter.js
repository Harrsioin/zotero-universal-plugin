const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {pathToFileURL,fileURLToPath}=require('node:url');
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'upr-record-adapter-'));
 class LocalFile {
  constructor(value){this.path=value;}initWithPath(value){this.path=value;}clone(){return new LocalFile(this.path);}append(value){this.path=path.join(this.path,value);}
  exists(){return fs.existsSync(this.path);}isDirectory(){return fs.statSync(this.path).isDirectory();}
  createUnique(){const base=this.path;let i=1;while(fs.existsSync(this.path))this.path=base+'.'+i++;fs.writeFileSync(this.path,'');}
 }
 const items=new Map(),children=[];let imported=0,editable=true;
 const source={id:2,key:'TESTPDF1',libraryID:1,parentID:1,library:{libraryType:'user'}};
 items.set(2,source);items.set(1,{getAttachments:()=>children});
 const readURL=url=>fs.readFileSync(url.startsWith('file:')?fileURLToPath(url):url,'utf8');
 const context={module:{exports:{}},setTimeout,clearTimeout,console,
  Components:{interfaces:{nsIFile:{NORMAL_FILE_TYPE:0}},classes:{'@mozilla.org/file/local;1':{createInstance:()=>new LocalFile()}}},
  Services:{appinfo:{OS:'WINNT'},scriptloader:{loadSubScript:(url,scope)=>vm.runInNewContext(readURL(url),scope)},io:{newFileURI:file=>({spec:pathToFileURL(file.path).href})}},
  Zotero:{getMainWindow:()=>({setTimeout,clearTimeout}),getTempDirectory:()=>new LocalFile(root),Items:{get:id=>items.get(id)},Libraries:{get:()=>({editable,libraryType:'user'})},
   File:{getContentsFromURLAsync:async url=>readURL(url),putContentsAsync:async(file,text)=>fs.writeFileSync(file.path,text)},
   Attachments:{importFromFile:async options=>{
    imported++;assert.equal(options.parentItemID,1);assert.equal(options.contentType,'text/html');assert(options.moveFile);
    const folder=path.join(root,'stored-'+imported);fs.mkdirSync(folder);const dest=path.join(folder,path.basename(options.file.path));fs.renameSync(options.file.path,dest);
    const id=100+imported,item={id,attachmentFilename:path.basename(dest),getField:()=>options.title,getFilePathAsync:async()=>dest};items.set(id,item);children.push(id);return item;
   }}}
 };
 try {
  vm.runInNewContext(fs.readFileSync('bootstrap.js','utf8'),context);const api=context.module.exports;
  const data={schema:1,parserVersion:5,identity:'local',title:'Record test',target:'中文',pageCount:1,emptyPages:[],paragraphs:[{id:'b1',index:1,pageNumber:1,kind:'paragraph',text:'Source sentence.',translated:'已有译文。',box:{left:.1,top:.1,width:.8,height:.1}}]};
  await Promise.all([api.saveStudyRecord(source,data),api.saveStudyRecord(source,data)]);assert.equal(imported,1,'并发保存相同内容只创建一份附件');
  const first=await api.readStudyRecords(source,'中文');assert.equal(first.length,1);assert.equal(first[0].data.paragraphs[0].translated,'已有译文。');
  const oldPath=await items.get(first[0].itemID).getFilePathAsync(),oldBytes=fs.readFileSync(oldPath);
  await api.saveStudyRecord(source,{...data,paragraphs:[{...data.paragraphs[0],translated:'更新后的译文。'}]});
  assert.equal(imported,2);assert.deepEqual(fs.readFileSync(oldPath),oldBytes,'更新存档不得覆盖旧文件');
  const all=await api.readStudyRecords(source,'中文');assert.equal(all.length,2);assert.equal(all[0].data.paragraphs[0].translated,'更新后的译文。');
  assert.equal((await api.readStudyRecords({...source,key:'OTHERKEY'},'中文')).length,0);
  assert.equal((await api.readStudyRecords(source,'英语')).length,0);
  editable=false;await assert.rejects(api.saveStudyRecord(source,data),/只读/);assert.equal(imported,2);
  editable=true;const parsedOnly={...data,paragraphs:data.paragraphs.map(({translated,...block})=>block)};await api.saveStudyRecord(source,parsedOnly);assert.equal(imported,3,'未翻译的完整解析也必须能保存为条目附件');
  const parsedHistory=await api.readStudyRecords(source,'中文');assert.equal(parsedHistory[0].data.paragraphs[0].translated,undefined);assert.equal(parsedHistory[0].data.paragraphs[0].text,'Source sentence.');
  console.log('reader-record adapter: real file round trip, parent attachments, concurrent deduplication, immutable history and source/language isolation passed');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
