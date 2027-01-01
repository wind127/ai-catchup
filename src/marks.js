// Read the original lists without rewriting them. Independent item keys keep
// overlapping edits to different entries from replacing one another.
export function marks(name, catalog) {
  const legacy='ai-catchup.v1.'+name, prefix='ai-catchup.v2.'+name+'.';
  const visible=new Set(), pending=new Map();

  function refresh(write=false) {
    try {
      const raw=localStorage.getItem(legacy);
      const data=raw===null?[]:JSON.parse(raw);
      if(!Array.isArray(data)||!data.every(id=>typeof id==='string')) return false;
      const original=new Set(data), current=new Set();
      for(const id of catalog.keys()) {
        const item=localStorage.getItem(prefix+id);
        if(item!==null&&item!=='0'&&item!=='1') return false;
        if(pending.get(id)??(item===null?original.has(id):item==='1')) current.add(id);
      }
      visible.clear();
      for(const id of current) visible.add(id);
      if(write) for(const [id,active] of pending) {
        // A removed legacy bookmark needs an explicit override across reloads.
        if(!active&&!original.has(id)) localStorage.removeItem(prefix+id);
        else localStorage.setItem(prefix+id,active?'1':'0');
        pending.delete(id);
      }
      return true;
    } catch {
      // Keep local choices through read failures and retry on the next edit.
      return false;
    }
  }

  refresh();
  return {
    matches:key=>key===null||key===legacy||key.startsWith(prefix),
    get size() { return visible.size; },
    has:id=>visible.has(id),
    refresh,
    toggle(id) {
      const active=!visible.has(id);
      active?visible.add(id):visible.delete(id);
      pending.set(id,active);
      return refresh(true);
    }
  };
}
