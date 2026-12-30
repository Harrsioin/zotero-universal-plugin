const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),study=require('./reader-study.js');
const {pathToFileURL,fileURLToPath}=require('node:url');
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'upr-asset-cache-'));
 class File{constructor(p){this.path=p;}append(p){this.path=path.join(this.path,p);}exists(){return fs.existsSync(this.path);}create(){fs.mkdirSync(this.path);}}
 const context={module:{exports:{}},Services:{appinfo:{OS:'WINNT'},dirsvc:{get:()=>new File(root)},io:{newFileURI:file=>({spec:pathToFileURL(file.path).href})}},Components:{interfaces:{nsIFile:{DIRECTORY_TYPE:1}}},Zotero:{File:{getContentsFromURLAsync:async url=>fs.readFileSync(fileURLToPath(url),'utf8'),putContentsAsync:async(file,text)=>fs.writeFileSync(file.path,text)}}};
 try{
  vm.runInNewContext(fs.readFileSync('bootstrap.js','utf8'),context);let signature='original',renders=0;
  const attachment={libraryID:1,key:'ASSETKEY'},block={id:'p1-b2',pageNumber:1,text:'Fig. 1.',box:{left:.1,top:.2,width:.5,height:.3}},png='data:image/png;base64,AA==';
  const make=()=>({...context.module.exports.createStudyAssetCache(attachment,()=>({id:'1/ASSETKEY',signature})),renderAsset:async()=>{renders++;return png;}});
  await study.renderAsset(null,block,null,make());assert.equal(renders,1);await study.renderAsset(null,block,null,make());assert.equal(renders,1,'重开面板后应读取真实磁盘图像缓存，不再渲染 PDF');
  const file=path.join(root,'universal-plugin-reading',fs.readdirSync(path.join(root,'universal-plugin-reading'))[0]);assert(fs.existsSync(file));
  signature='replaced-pdf';await study.renderAsset(null,block,null,make());assert.equal(renders,2,'PDF 文件改变后不得复用旧图像');
  await study.renderAsset(null,{...block,box:{...block.box,width:.6}},null,make());assert.equal(renders,3,'重新匹配改变图表区域后不得复用错图');
  fs.writeFileSync(file,'corrupt');await study.renderAsset(null,block,null,make());assert.equal(renders,4,'损坏的预览可重新生成，不影响解析缓存');
  await assert.rejects(make().writeAsset({...block,id:'../outside'},png),/编号/);
  console.log('reader-asset-cache: real disk reuse, PDF/geometry invalidation, corrupt preview fallback and path isolation passed');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
