// Only read the owner record on the home route. Drafts belong to an invitation.
const draftKey='draft/'+(new URLSearchParams(location.search).get('tree')||'demo');
let memory,remembered=false,retryOwner=false,loading=false,storageError=false;
function memoryStatus(text){
  const on=memory?.enabled;
  $('memoryAction').hidden=!memory;
  $('memoryAction').textContent=on?'清除并关闭':'开启';
  $('memoryHint').textContent=text||(!memory?'这里无法保存本机记忆，请备份树主卡。':
    !on?'本机记忆已关闭，请保存树主卡。':storageError?'本机保存失败，请备份树主卡。':
    remembered?'树码已加密，下次直接回到这里':
    '树码将加密保存在本机。共用设备请关闭。');
  $('draftHint').textContent=on&&!storageError?' · 草稿存本机':'';
}
async function storeLocal(key,data){
  if(!memory?.enabled)return false;
  try{await memory.save(key,data);return true}
  catch{
    if(memory.enabled){
      storageError=true;memoryStatus();
      notify(key===draftKey?'未能保存草稿':'本机记忆失败，请备份树主卡');
    }
    return false;
  }
}
async function saveOwner(){
  if(visiting||retryOwner||!memory?.enabled)return;
  const code=service.code();
  if(!code)return storeLocal('design',{treeName,theme});
  if(await storeLocal('owner',{treeName,theme,code,backedUp})&&memory.enabled){
    storageError=false;remembered=true;memoryStatus();headings();
  }
}
function saveDraft(){
  if(visiting&&selected&&!sending)storeLocal(draftKey,{selected,mail,message:$('message').value,sender:$('sender').value});
}
function loadDraft(draft){
  selected=Object.hasOwn(names,draft?.selected)?draft.selected:null;
  if(selected&&!order.includes(selected))order=[selected,...order.slice(0,5)];
  drawChoices();
  $('message').value=draft?.message||'';
  $('sender').value=draft?.sender||'';
  updateCount();
  paper(Object.hasOwn(letters,draft?.mail)?draft.mail:'snow');
}
async function loadOwner(){
  const data=(await memory?.load('owner'))||(await memory?.load('design'));
  if(!data)return;
  let tree;
  if(data.code){
    tree=await service.restore(data.code);
    backedUp=!!data.backedUp;remembered=true;
  }
  if(service.preview)tree=service.previewDesign(data.theme,data.treeName);
  else if(!tree)tree={theme:data.theme,treeName:data.treeName};
  apply(tree);
}
async function enter(){
  loading=main.inert=true;
  $('caption').textContent=visiting?'正在寻找朋友的树…':'正在打开你的树…';
  try{
    if(!visiting&&!service.owned)await loadOwner();
    if(visiting)loadDraft(await memory?.load(draftKey));
    retryOwner=false;
  }catch{
    if(!visiting)retryOwner=true;
    else notify('未能读取本机草稿');
  }finally{
    loading=main.inert=false;
    memoryStatus();headings();hang();
    if(visiting){
      $('write').disabled=true;$('caption').textContent='正在寻找朋友的树…';refresh(true);
    }
  }
}
async function start(){
  main.inert=loading=true;
  $('caption').textContent=visiting?'正在寻找朋友的树…':'正在打开你的树…';
  try{
    memory=await Promise.race([openMemory(service.preview?'preview':'live'),
      new Promise((_,reject)=>setTimeout(reject,2500))]);
  }catch{}
  await enter();
}
$('memoryAction').onclick=async()=>{
  const b=$('memoryAction');
  if(memory.enabled&&b.textContent!=='确认清除'){
    b.textContent='确认清除';
    $('memoryHint').textContent='请先备份树主卡。清除本机树码和草稿后，需用卡找回。';
    return;
  }
  b.disabled=true;
  try{
    if(memory.enabled){
      await memory.forget();
      storageError=remembered=retryOwner=false;
      memoryStatus();headings();
      if(service.owned)location.replace(location.href);
    }else{
      await memory.enable();memoryStatus();
      if(!retryOwner)await saveOwner();
    }
  }catch{memoryStatus('操作失败，请重试。')}
  finally{b.disabled=false}
};
