// Only the current origin can reopen this vault. Never fall back to plaintext.
async function openMemory(scope){
  if(!isSecureContext||location.protocol!=='https:'||!crypto.subtle)throw Error();
  const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('nira-christmas-2027-'+scope,1);
    r.onupgradeneeded=()=>r.result.createObjectStore('local');
    r.onerror=r.onblocked=()=>reject(Error());
    r.onsuccess=()=>resolve(r.result);
  });
  db.onversionchange=()=>db.close();
  const alg='AES-GCM',utf=new TextEncoder();
  // The read and conditional write share a transaction. Stale tabs cannot
  // resurrect a forgotten identity or replace a newly generated key.
  function access(mode,fn){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('local',mode),store=tx.objectStore('local');
      const request=store.get('key');
      let result;
      request.onsuccess=()=>{
        try{result=fn(store,request.result)}catch{tx.abort()}
      };
      tx.oncomplete=()=>resolve(result?.result);
      tx.onabort=()=>reject(Error());
    });
  }
  const read=id=>access('readonly',store=>store.get(id));
  let active=await read('key'),pending=Promise.resolve();
  async function enable(initial=false){
    const key=await crypto.subtle.generateKey({name:alg,length:256},false,['encrypt','decrypt']);
    const id=crypto.getRandomValues(new Uint32Array(4)).join('.');
    await access('readwrite',(s,old)=>{if(old===undefined||(!initial&&!old))s.put({id,key},'key')});
    active=await read('key');
    if(!active?.key)throw Error();
  }
  if(active===undefined)await enable(true);
  const params=(name,iv)=>({name:alg,iv,additionalData:utf.encode(scope+'/'+name)});
  return {
    get enabled(){return !!active},
    enable,
    async forget(){
      await access('readwrite',s=>{s.clear();s.put(false,'key')});
      active=false;
    },
    async load(name){
      await pending.catch(()=>{});
      if(!active)return;
      const record=await read(name);
      if(!record)return;
      const plain=await crypto.subtle.decrypt(params(name,record.iv),active.key,record.data);
      return JSON.parse(new TextDecoder().decode(plain));
    },
    save(name,value){
      const current=active;
      pending=pending.catch(()=>{}).then(async()=>{
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const data=value&&await crypto.subtle.encrypt(params(name,iv),current.key,utf.encode(JSON.stringify(value)));
        await access('readwrite',(s,key)=>{
          if(!current||current.id!==key?.id)throw Error();
          if(data)s.put({iv,data},name);else s.delete(name);
        });
      });
      return pending;
    }
  };
}
