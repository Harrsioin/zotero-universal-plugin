const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const source=fs.readFileSync('bootstrap.js','utf8'),prefs=new Map(),observers=new Map(),jobs=new Map();let id=0;
 const win={closed:false,setTimeout(fn,ms){jobs.set(++id,{fn,ms});return id;},clearTimeout(id){jobs.delete(id);}};
 const context={Zotero:{Prefs:{get:k=>prefs.get(k),set(k,v){prefs.set(k,v);observers.get(k)?.();},registerObserver(k,fn){observers.set(k,fn);return k;}},getMainWindow:()=>win,logError:e=>{throw e;}},Services:{appinfo:{OS:'WINNT'}},module:{exports:{}},applyCount:0};
 vm.createContext(context);vm.runInContext(source,context);
 vm.runInContext('applyFeaturePreferences=()=>globalThis.applyCount++;scheduleSyncedConfigSave=()=>{};globalThis.api={registerPreferenceObservers,loadSyncedConfig,renderSyncedConfigNote};',context);
 const api=context.api;api.registerPreferenceObservers();
 const note={getNote:()=>api.renderSyncedConfigNote({schema:'universal-plugin-config',version:1,preferences:{'remarks-column.features.tags':false,'remarks-column.features.remarks':false}})};
 // Use the exported schema rather than duplicating the native format.
 note.getNote=()=>api.renderSyncedConfigNote({schema:context.module.exports.SYNC_CONFIG_SCHEMA,version:context.module.exports.SYNC_CONFIG_VERSION,preferences:{'remarks-column.features.tags':false,'remarks-column.features.remarks':false}});
 context.note=note;vm.runInContext('findSyncedConfigNote=async()=>globalThis.note;',context);
 await api.loadSyncedConfig();assert.equal(context.applyCount,1,'批量恢复配置只能重建一次界面');assert.equal(jobs.size,0,'恢复偏好期间不得额外排队整套刷新');
 await api.loadSyncedConfig();assert.equal(context.applyCount,1,'配置不变时不得再次重建');
 prefs.set('remarks-column.features.tags',true);observers.get('remarks-column.features.tags')();observers.get('remarks-column.features.remarks')();
 assert.equal(context.applyCount,1);assert.equal(jobs.size,1,'连续改动合并成一次延后刷新');const pending=[...jobs.values()][0];jobs.clear();pending.fn();assert.equal(context.applyCount,2);
 assert(source.includes('startupFeatureTimer=mainWindow.setTimeout'));assert(source.includes('startupSyncTimer=mainWindow.setTimeout'));assert(source.includes('unregisterDedupeNotifier();'));
 console.log('startup-work: bulk config restore refreshes once, unchanged restore skips work and repeated preference changes coalesce passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
