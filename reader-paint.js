// Coalesce painting of hidden library rows; native row data and selection stay live.
var UniversalReaderPaint = (() => {
  function create(api) {
    const gates=new Map();let references=0,unobserve=null,stopped=false;
    const shown=win=>!api.selected(win)||api.selected(win)==='zotero-pane';
    function restore(win,gate) {
      gate.active=false;if(gate.host.renderItem===gate.wrapper)gate.host.renderItem=gate.original;gates.delete(win);
    }
    function observe() {
      if(!unobserve)unobserve=api.observe(flush);
    }
    function releaseObserver() {
      if(!references&&!gates.size&&unobserve){unobserve();unobserve=null;}
    }
    function attach() {
      for(const win of api.windows()) {
        const host=api.host(win);if(!host||typeof host.renderItem!=='function')continue;
        const previous=gates.get(win);if(previous?.host===host)continue;if(previous)restore(win,previous);
        const gate={host,original:host.renderItem,active:true,pending:false};
        gate.wrapper=function(index,oldNode,...args) {
          if(gate.active&&!stopped&&(references||gate.pending)&&!shown(win)&&oldNode){gate.pending=true;return oldNode;}
          return gate.original.call(this,index,oldNode,...args);
        };
        host.renderItem=gate.wrapper;gates.set(win,gate);
      }
      if(gates.size)observe();
    }
    function flush() {
      for(const [win,gate]of gates) {
        if(win.closed){restore(win,gate);continue;}
        if(!shown(win))continue;
        if(gate.pending){gate.pending=false;api.invalidate(win);}
        if(!references)restore(win,gate);
      }
      releaseObserver();
    }
    function acquire() {
      if(stopped)return ()=>{};references++;attach();let released=false;
      return ()=>{if(released)return;released=true;references=Math.max(0,references-1);flush();
        if(!references)for(const [win,gate]of gates)if(!gate.pending)restore(win,gate);releaseObserver();};
    }
    function forget(win){const gate=gates.get(win);if(gate)restore(win,gate);releaseObserver();}
    function stop(){stopped=true;references=0;for(const [win,gate]of gates){restore(win,gate);if(gate.pending&&!win.closed)api.invalidate(win);}if(unobserve)unobserve();unobserve=null;}
    return {acquire,flush,stop,forget};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=UniversalReaderPaint;
