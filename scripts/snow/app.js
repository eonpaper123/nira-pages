const service=window.TreeService;
const names=Object.assign({},...Object.values(collections));
let visiting=service.visiting;
const main=document.querySelector('main');
const paths={
 photo:'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM3 17L9 11L14 16L17 13L21 17M15 8H15.2',
 save:'M12 3V15M7 10L12 15L17 10M3 15V19Q3 21 5 21H19Q21 21 21 19V15',
 back:'M15 5l-7 7 7 7',next:'M9 6l6 6-6 6',x:'M6 6l12 12M18 6L6 18',
 edit:'M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19zM14 6l4 4',
 cup:'M6 4h12v5a6 6 0 0 1-12 0zM6 6H2q0 6 5 6M18 6h4q0 6-5 6M12 15v5M8 20h8',
 letter:'M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3ZM3 7l7 5q2 1.6 4 0l7-5',
 share:'M12 15V2m-4 4 4-4 4 4M7 9H5q-2 0-2 2v8q0 2 2 2h14q2 0 2-2v-8q0-2-2-2h-2',
 check:'M5 12l5 5 9-10',send:'M21 3L2 10l8 4 4 8zM10 14L21 3',
 pen:'M10 5H6q-3 0-3 3v10q0 3 3 3h10q3 0 3-3v-4M9 15l1-4 8-8a2 2 0 0 1 3 3l-8 8z',
 tree:'M12 2l7 9h-3l5 7H3l5-7H5zM12 18v4'
};
function icon(key,size=20){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
function button(label,action,cls='secondary'){
  const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=action;return b;
}
function note(message){const p=document.createElement('p');p.className='note';p.textContent=message;return p}
function notify(message){
  const n=$('notice');clearTimeout(n.timer);
  ([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(n);
  n.textContent=message;n.hidden=false;n.timer=setTimeout(()=>n.hidden=true,3000);
}
function panel(id,title){
  $('panelTitle').textContent=title;
  for(const key of ['mail','ranking','all','nameForm'])$(key).hidden=key!==id;
  if(!$('panel').open)$('panel').showModal();
  $('panel').scrollTop=0;
}
// The production sandbox disallows form submissions, including submit events.
for (const [input,action] of [['treeName','nameSave'],['code','restoreButton']]) {
  $(input).onkeydown=e=>{
    if (e.key==='Enter' && !e.isComposing){e.preventDefault();$(action).click()}
  };
}
const swatches=Object.keys(palettes);
const letters={snow:['雪花','#5bb7f9'],orbit:['星轨','#ab87ff'],airmail:['航空','#ff5969']};
// Positions are assigned by display order, in keeping with the original service.
const openSlots=[[199,125],[160,182],[228,178],[196,262],[264,239],[253,311]];
const slots=[[199,147],[148,206],[247,211],[203,252],[291,293],[180,308],
  [201,103],[199,200],[253,287],[239,142],[161,251],[102,216],[295,218],[221,313],[248,251],[151,133]];
let theme='nira',treeName='',gifts=[],selected=null,mail='snow';
let view='',ready=!visiting,unlocked=false,sending=false,revision=0,unlockTimer;
let order=['bell','ipbox','cane','ipstar','ipstocking','mooncat'];
scene(); // Also registers the collectible silhouette used by the ornament picker.
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon,el.tagName==='I'?17:20)));
document.querySelectorAll('.x').forEach(el=>el.onclick=()=>el.closest('dialog').close());
function headings(){
  const compose=view==='compose',sent=view==='sent';
  $('title').textContent=sent?'礼物挂好啦！':compose?'写一封圣诞信':treeName||(visiting?'朋友的圣诞树':'我的圣诞树');
  $('caption').textContent=sent?'信已藏好，等 ta 来拆':compose?'12 月 25 日零点（北京时间）拆信':
    visiting?(selected?'可以换一件礼物，也可以写信啦':'把礼物拖到加号处，也可以直接点选'):unlocked&&gifts.length?'圣诞快乐，点挂件读朋友的信吧！':'12 月 25 日零点，拆开朋友的来信';
  $('rename').disabled=visiting;
  $('rename').lastElementChild.hidden=visiting;
  $('rename').setAttribute('aria-disabled',String(visiting));
  $('rename').tabIndex=visiting?-1:0;
  $('back').hidden=!compose;$('brand').hidden=compose;
  $('inbox').hidden=$('ranks').hidden=visiting;
  $('home').hidden=!visiting||compose||sent;
  $('count').textContent=gifts.length;
  if(visiting && view==='visit' && !selected && gifts.length>slots.length-1){
    $('caption').textContent='已收到 '+gifts.length+' 件礼物，拖一件挂到树上吧';
  }
  $('to').textContent='给 '+(treeName||'你');
  $('ownerHint').textContent=service.owned?(remembered?'本机已记住 · 管理树主卡':'查看私密树主卡'):'已有圣诞树？从相册或收信码找回';
  if(!visiting&&retryOwner){
    $('caption').textContent='暂时没能打开本机的树，请重试或用树主卡找回';
    $('invite').textContent='重新打开我的树';$('rename').disabled=true;
  }
  $('colors').inert=retryOwner;
  if(!retryOwner||visiting)$('invite').innerHTML=backedUp?icon('share')+'邀请朋友挂礼物':icon('save')+'保存树主卡，邀请朋友';
}
function go(next){
  const old=view,from=center($('stageArt'));
  if(old==='compose')stopWriting();
  view=next;main.dataset.view=next;
  for(const key of ['owner','visit','compose','sent'])$(key).hidden=key!==next;
  headings();
  if(old){
    carry($('stageArt'),from,680);
    settle($(view),0,next==='compose'?99:40,.97,550);
    play($(view),[{opacity:0},{opacity:1}],180);
    settle($('heading'),0,10,.97);
    window.scrollTo(0,0);
  }
}
function color(value){
  theme=swatches.includes(value)?value:'nira';
  const colors=palettes[theme];
  document.documentElement.style.setProperty('--sky',colors[6]);
  document.documentElement.style.setProperty('--night',({nira:'#1e3f38',classic:'#19382f',pink:'#482b3a',blue:'#263958'})[theme]);
  for(const id of ['lower','top']){
    const shades=colors.slice(2,6);
    $(id).querySelectorAll('stop').forEach((el,j)=>el.setAttribute('stop-color',shades[Math.min(j,shades.length-1)]));
  }
  for(const b of $('colors').children)b.setAttribute('aria-pressed',String(b.dataset.theme===theme));
}
for(const key of swatches){
  const b=button('',()=>{
    if(theme===key)return;
    color(key);haptic();settle(b,0,0,.73);bounce(({pink:'groove',blue:'sneeze',classic:'peek',nira:'float'})[key]);pulseTree();
    if(service.owned||saving)persist().catch(onSaveFailure);else saveOwner();
  },'swatch');
  b.dataset.theme=key;b.style.setProperty('--fill',palettes[key][1]);
  b.setAttribute('aria-label',palettes[key][0]);b.innerHTML=icon('check',18);$('colors').append(b);
}
function giftButton(key,all=false){
  const b=button('',null,'option');
  b.innerHTML=ornament(key);b.dataset.gift=key;b.setAttribute('aria-label',names[key]);
  b.setAttribute('aria-pressed',String(selected===key));
  if(all)b.onclick=()=>{
    $('panel').close();
    if(!order.includes(key)){order=[key,...order.slice(0,5)];drawChoices()}
    choose(key,center(document.querySelector('#choices [data-gift="'+key+'"]')));
  };else draggable(b,key);
  return b;
}
function drawChoices(){$('choices').replaceChildren(...order.map(key=>giftButton(key)))}
$('more').onclick=()=>{
  $('all').replaceChildren();
  for(const [name,list] of Object.entries(collections)){
    const label=document.createElement('strong');label.textContent=name;
    const row=document.createElement('div');row.className='choices';
    row.append(...Object.keys(list).map(key=>giftButton(key,true)));$('all').append(label,row);
  }
  panel('all','挑一件礼物');
};
function paper(key){
  mail=key;$('paper').style.setProperty('--paper',letters[key][1]+'24');
  for(const b of $('envelopes').children)b.setAttribute('aria-pressed',String(b.dataset.mail===key));
}
for(const [key,[label,fill]] of Object.entries(letters)){
  const b=button(label,()=>{
    paper(key);saveDraft();haptic();settle(b);
  },'');
  b.dataset.mail=key;b.insertAdjacentHTML('afterbegin','<i style="background:'+fill+'"></i>');
  b.setAttribute('aria-pressed',String(key===mail));$('envelopes').append(b);
}
function hang(){
  const preview=visiting&&view!=='sent';
  const items=gifts.slice((preview?1:0)-slots.length);
  $('pine').classList.toggle('full',items.length+(preview?1:0)>=6);
  const buttons=[];
  if(preview)items.push({gift:selected,preview:true});
  items.forEach((item,index)=>{
    const [x,y]=(items.length>6?slots:openSlots)[index];
    const el=button('',null,'hanging');
    el.innerHTML=ornament(item.gift,true);el.style.left=x/3.6+'%';el.style.top=y/4+'%';
    if(item.preview)el.id='chosen';
    if(item.preview)el.style.width=items.length>6?'11%':'14%';
    el.setAttribute('aria-label',(item.preview?'已选':'')+(names[item.gift]||'礼物'));
    if(!item.preview)el.style.width=items.length>6?'10%':'14%';
    el.onclick=()=>{if(visiting){settle(el,0,0,1.3);bounce('shake')}else readLetter(item)};
    if(item.preview){
      el.onclick=()=>{if(view==='visit')$('more').click()};

      if(!selected){
        el.classList.add('empty');
        el.setAttribute('aria-label','空挂点，挑选礼物');
        el.innerHTML='<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" stroke="white" stroke-width="2.4" stroke-dasharray="4 4" fill="#06372828"/><circle cx="28" cy="28" r="17" fill="white"/><path d="M21 28H35M28 21V35" fill="none" stroke="#152528" stroke-linecap="round" stroke-width="3.2"/></svg>';
      }
    }
    buttons.push(el);
  });
  $('placed').replaceChildren(...buttons);
  if(preview&&ready)$('write').innerHTML=icon('pen')+(selected?'写一封信':'挂上铃铛，去写信');
}
function choose(key,from){
  selected=key;saveDraft();headings();
  for(const b of $('choices').children)b.setAttribute('aria-pressed',String(b.dataset.gift===selected));
  hang();
  const el=$('chosen');
  carry(el,from,from.near?240:520);haptic();bounce('nod');
  const landed=()=>{
    if(!el.isConnected||view!=='visit')return;
    pulseTree(.35);
    play(el.firstElementChild,[{transform:'rotate(-21deg)'},{transform:'rotate(13deg)'},{transform:'rotate(-7deg)'},{transform:'rotate(3deg)'},{transform:'rotate(0)'}],650,{easing:'ease-out'});
    shower(parseFloat(el.style.left),parseFloat(el.style.top),7);
    haptic();
  };
  if(el.travel)el.travel.onfinish=landed;

}
function apply(tree){
  if(!tree)return;
  gifts=tree.gifts||[];treeName=tree.treeName||'';
  unlocked=tree.now>=tree.unlockAt;
  clearTimeout(unlockTimer);
  if(!visiting&&!unlocked&&tree.unlockAt-tree.now<31000)unlockTimer=setTimeout(()=>refresh(),Math.max(1500,tree.unlockAt-tree.now+150));
  color(tree.theme);headings();hang();
  if($('panel').open&&!$('mail').hidden&&!$('mail').querySelector('article'))showInbox();
}
let saving=0,queue=Promise.resolve();
function persist(){
  const version=++revision,name=treeName,value=theme;
  saving++;
  queue=queue.catch(()=>{}).then(()=>service.publish(value,name)).then(tree=>{
    if(version===revision)apply(tree);
    if(version===revision||!remembered)return saveOwner();
  }).finally(()=>saving--);
  return queue;
}
function onSaveFailure(error){notify(error.message);refresh()}
async function refresh(force=false){
  if(loading||sending||saving||view==='compose'||view==='sent'||(!visiting&&!service.owned))return;
  const version=++revision;
  try{
    const tree=await service.read();
    if(version!==revision||sending||view==='compose')return;
    ready=true;apply(tree);
    if(visiting)$('write').disabled=false;
  }catch(error){
    if(version!==revision)return;
    if(!ready){
      $('caption').textContent=error.status===404?'这棵树暂时找不到了':'邀请暂时打不开';
      $('write').disabled=false;$('write').textContent='重新加载邀请';
    }
    if(force)notify(error.message);
  }
}
$('rename').onclick=()=>{
  if(visiting)return;
  $('treeName').value=treeName;panel('nameForm','给圣诞树起个名字');$('treeName').focus();
};
$('nameSave').onclick=e=>{
  e.preventDefault();
  const name=$('treeName').value.trim();
  if([...name].length>12)return notify('树名最多 12 个字');
  treeName=name;headings();$('panel').close();
  if(service.owned||saving)persist().catch(onSaveFailure);else saveOwner();
};
$('write').onclick=async()=>{
  if(!ready){$('write').disabled=true;refresh(true);return}
  if(!selected){
    const bell=document.querySelector('#choices [data-gift="bell"]');
    choose('bell',center(bell||$('write')));
    const flight=$('chosen').travel;
    if(flight){
      $('write').disabled=true;
      await flight.finished.catch(()=>{});
      $('write').disabled=false;
      if(!visiting||view!=='visit')return;
    }
  }
  ++revision;haptic();go('compose');bounce('comfort');
};
$('back').onclick=()=>{if(!sending)go('visit')};
// The WeChat keyboard may pan the visual viewport without resizing the page.
// Some embedded frames receive neither event, so reserve space on touch focus.
function writingRoom(full,visible){
  const measured=full-visible>70;
  // Leave space for the floating iOS input toolbar even if only the
  // keyboard itself is subtracted. Limit growth during intermediate resizes.
  const available=measured?Math.min(visible-64,full*.5):Math.min(full*.46,full-420);
  return Math.round(measured?Math.max(158,available):Math.max(214,available));
}
const viewport=window.visualViewport;
let writing=false,fullHeight=0,layoutJob,blurJob;
function fitLetter(){
  layoutJob=0;
  if(!writing||view!=='compose')return;
  const height=viewport?.height||innerHeight;
  const room=writingRoom(fullHeight,height);
  main.style.setProperty('--room',room+'px');
  document.documentElement.style.setProperty('--pan',(viewport?.offsetTop||0)+'px');
  main.dataset.writing=room<254?'small':room<342?'inline':room<400?'compact':'normal';
}
function queueFit(){
  if(writing&&!layoutJob)layoutJob=requestAnimationFrame(fitLetter);
}
function stopWriting(){
  clearTimeout(blurJob);
  if(!writing)return;
  writing=false;
  cancelAnimationFrame(layoutJob);layoutJob=0;
  if($('paper').contains(document.activeElement))document.activeElement.blur();
  delete main.dataset.writing;
  main.style.removeProperty('--room');
  document.documentElement.style.removeProperty('--pan');
}
$('paper').addEventListener('focusin',()=>{
  clearTimeout(blurJob);
  if(writing||view!=='compose'||(!navigator.maxTouchPoints&&!matchMedia('(pointer:coarse)').matches))return;
  fullHeight=Math.max(innerHeight,main.clientHeight);
  writing=true;
  const before=$('paper').getBoundingClientRect().top;
  $('compose').travel?.cancel();
  $('stageArt').travel?.cancel();
  fitLetter();
  const delta=before-$('paper').getBoundingClientRect().top;
  play($('dock'),[{transform:'translateY('+delta+'px)'},{transform:'none'}],230,{easing:'cubic-bezier(.2,.75,.25,1)'});
});
$('paper').addEventListener('focusout',()=>{
  if(!writing)return;
  blurJob=setTimeout(()=>{if(!$('paper').contains(document.activeElement))stopWriting()},150);
});
$('finishWriting').onclick=stopWriting;
$('sender').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)stopWriting()};
viewport?.addEventListener('resize',queueFit);
viewport?.addEventListener('scroll',queueFit);
window.addEventListener('resize',queueFit);
const updateCount=()=>$('counter').textContent=$('message').value.length+' / 160';
$('message').oninput=()=>{updateCount();saveDraft()};
$('sender').oninput=saveDraft;
let signature='',requestId;
$('send').onclick=async event=>{
  event.preventDefault();
  if(sending||!ready)return;
  const message=$('message').value.trim(),sender=$('sender').value.trim();
  if(!sender||!message){
    $(!message?'message':'sender').focus();
    return notify('请写下祝福和署名');
  }
  const payload={gift:selected,mail,sender,message};
  const key=JSON.stringify(payload);
  if(key!==signature){requestId=service.token();signature=key}
  sending=true;++revision;
  $('send').textContent='正在挂上礼物…';$('back').disabled=true;
  for(const el of $('compose').querySelectorAll('input,textarea,button'))el.disabled=true;
  try{
    const tree=await service.send({...payload,requestId});
    await storeLocal(draftKey,null);
    $('notice').hidden=true;
    await deliverLetter(letters[mail][1]).catch(()=>{});
    go('sent');apply(tree);bounce('happy');pulseTree();shower(50,39,30);haptic('success');
    $('message').value=$('sender').value='';updateCount();signature='';requestId=undefined;
  }catch(error){notify(error.message)}
  finally{
    sending=false;$('back').disabled=false;
    for(const el of $('compose').querySelectorAll('input,textarea,button'))el.disabled=false;
    $('send').innerHTML=icon('send')+'挂上礼物，封好信';
  }
};
function showInbox(){
  panel('mail','朋友的来信');
  const list=$('mail');
  list.replaceChildren();
  if(!gifts.length){
    list.append(note('还没有来信，给朋友留一根树枝吧。'),button('邀请朋友挂礼物',()=>{$('panel').close();invite()},'primary'));
    return;
  }
  for(const g of [...gifts].reverse()){
    const b=button('',()=>readLetter(g),'row');
    b.innerHTML=ornament(g.gift)+'<span></span><small></small>'+icon('next',16);
    b.querySelector('span').textContent=g.sender||'朋友';
    b.querySelector('small').textContent=typeof g.message==='string'?'拆信':'已封好';
    list.append(b);
  }
}
function readLetter(g){
  panel('mail','来自 '+(g.sender||'朋友')+' 的信');
  const article=document.createElement('article');
  const show=typeof g.message==='string';
  article.textContent=show?g.message:'信已封好，12 月 25 日零点（北京时间）再来拆吧。';
  $('mail').replaceChildren(note((letters[g.mail]?.[0]||'圣诞')+'信封 · '+(names[g.gift]||'礼物')),article,button('全部来信',showInbox));
  settle(article,0,24,.91);
}
$('inbox').onclick=showInbox;
$('ranks').onclick=async()=>{
  panel('ranking','圣诞树排行榜');
  const list=$('ranking');
  list.replaceChildren(note('正在更新榜单…'));
  try{
    const {entries,me}=await service.leaderboard();
    list.replaceChildren(note('按收到的挂件数排名，前十名只显示节日代号。'));
    for(const entry of [...entries,...(me?[{...me,mine:true}]:[])]){
      const row=document.createElement('div');
      row.className='row';row.innerHTML='<b></b><span></span><small></small>';
      row.firstChild.textContent=entry.rank||'—';
      row.children[1].textContent=entry.mine?'我的圣诞树':entry.name;
      row.lastChild.textContent=entry.count+' 件';
      list.append(row);
    }
    if(!entries.length)list.append(note('还没有树上榜'));
    list.append(button('邀请朋友挂礼物',()=>{$('panel').close();invite()},'primary'));
  }catch{list.replaceChildren(note('暂时没能更新榜单'))}
  list.append(button('刷新榜单',$('ranks').onclick));
};
let backedUp=false,issuing=false;
function receipt(first=false){
  memoryStatus();
  $('ticket').hidden=!service.owned;$('restore').hidden=service.owned;
  $('receiptTitle').textContent=first?'先保存你的树主卡':service.owned?'我的私密树主卡':'找回我的树';
  $('saved').hidden=!first;
  $('loadHint').textContent=service.preview?'仅供演示，请勿输入真实收信码':'在本机识别，照片不会上传';
  if(service.owned)showCard(service.code());
  $('receiptDialog').showModal();
}
$('ownerHint').onclick=()=>receipt();
$('receiptDialog').onclose=()=>{
  if($('receiptDialog').open)return;
  clearCard();
  $('code').value='';
};
$('loadCard').onclick=()=>$('pickCard').click();
$('pickCard').onchange=async()=>{
  const file=$('pickCard').files?.[0];
  if(!file)return;
  $('code').value='';
  $('loadHint').textContent='正在本机识别…';
  try{
    const value=await readCard(file);
    if($('pickCard').files[0]!==file)return;
    $('code').value=value;
    $('loadHint').textContent='已读出收信码，点下方按钮找回';
  }catch{
    if($('pickCard').files[0]===file)$('loadHint').textContent='请选树主卡原图，或手动输入卡上的收信码';
  }finally{if($('pickCard').files[0]===file)$('pickCard').value=''}
};
$('restoreButton').onclick=async e=>{
  e.preventDefault();
  const b=$('restoreButton');
  if(!$('code').value.trim())return notify('请先选取树主卡或输入收信码');
  b.disabled=$('loadCard').disabled=$('memoryAction').disabled=true;
  try{
    const tree=await service.restore($('code').value);
    retryOwner=false;backedUp=true;apply(tree);await saveOwner();$('receiptDialog').close();bounce('wink');
  }catch(error){notify(error.message)}finally{b.disabled=$('loadCard').disabled=$('memoryAction').disabled=false}
};
$('copyCode').onclick=async()=>{
  try{await navigator.clipboard.writeText(service.code());notify('收信码已复制')}
  catch{$('manual').hidden=false;notify('请长按卡片下方的收信码复制')}
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('copyText').value);$('copy').textContent='已复制'}
  catch{$('copyText').hidden=false;$('copyText').select();$('copy').textContent='请长按下方链接复制'}
};
async function poster(url){
  const title=treeName;
  const canvas=document.createElement('canvas');
  // Keep the exact PNG dimensions required by the WeChat host overlay.
  canvas.width=1080;canvas.height=1560;
  const ctx=canvas.getContext('2d');
  const sky=ctx.createLinearGradient(0,0,0,1320);
  sky.addColorStop(0,'white');sky.addColorStop(.58,palettes[theme][6]);sky.addColorStop(1,'white');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1080,1560);
  async function draw(svg,x,y,w,h){
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await img.decode();ctx.drawImage(img,x,y,w,h);
  }
  const art=$('land').cloneNode(true);
  art.setAttribute('width',900);art.setAttribute('height',1000);
  art.querySelector('#pine').removeAttribute('style');
  if(gifts.length>=6)art.querySelector('#baubles').remove();
  gifts.slice(-slots.length).forEach((g,i)=>{
    const [x,y]=(gifts.length>6?slots:openSlots)[i];
    art.querySelector('#decor').insertAdjacentHTML('beforeend',at(x,y,charm(g.gift,true),gifts.length>6 ? .47 : .66));
  });
  await Promise.all([draw(art,108,215,864,960),draw(document.querySelector('#brand svg'),72,72,192,72)]);
  ctx.fillStyle='#161617';ctx.font='bold 62px system-ui';ctx.textAlign='center';
  ctx.fillText(title||'我的圣诞树',540,236,950);
  ctx.textAlign='left';ctx.font='bold 54px system-ui';
  ctx.fillText('给你留了一根树枝',72,1270);
  ctx.font='39px system-ui';ctx.fillText('挂一件礼物，悄悄写封信吧。',72,1358);
  if(service.preview){ctx.fillText('本地预览 · 不会发送',72,1450)}
  else{
    // Integer modules, with a white four-module quiet zone.
    const matrix=qrMatrix(url),size=Math.floor(344/(matrix.length+8));
    const span=(matrix.length+8)*size,left=862-Math.floor(span/2),top=1280-Math.floor(span/2);
    ctx.fillStyle='white';ctx.fillRect(left,top,span,span);
    ctx.fillStyle='#161617';
    matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect(left+(x+4)*size,top+(y+4)*size,size,size)}));
    ctx.font='30px system-ui';ctx.textAlign='center';ctx.fillText('扫码挂礼物',862,1482);
  }
  return canvas.toDataURL('image/png');
}
// Only the current, public poster is reused. Any visible change invalidates it.
let prepared;
function publicPoster(url){
  const key=JSON.stringify([url,theme,treeName,gifts.slice(-slots.length).map(g=>g.gift)]);
  if(prepared?.key===key)return prepared.image;
  const image=poster(url).catch(error=>{
    if(prepared?.image===image)prepared=null;
    throw error;
  });
  prepared={key,image};
  return image;
}
const shareTree=installTreeInvitation({
  service,publish:()=>saving?queue:service.owned?Promise.resolve():persist(),openSheet:(_,title)=>{$('sheetTitle').textContent=title;$('sheet').showModal()},
  showReceipt:receipt,treeName:()=>treeName,render:publicPoster
});
// Keep the private card out of the poster, its host bridge and share text.
async function invite(){
  if(loading)return;
  if(retryOwner)return enter();
  if(backedUp)return shareTree();
  if(issuing||visiting)return;
  issuing=$('invite').disabled=$('ownerHint').disabled=true;
  try{
    if(!service.owned){
      $('invite').textContent='正在创建你的树…';
      const task=persist();
      requestAnimationFrame(()=>{
        if(issuing&&!blankCard)try{blankCard=cardBase()}catch{}
      });
      await task;
    }
    if(service.owned&&!visiting){
      receipt(true);
      setTimeout(()=>{
        if(!service.owned||!$('receiptDialog').open||saving)return;
        const job=publicPoster(service.invitation());
        job.then(png=>{
          if(prepared?.image!==job)return;
          const img=prepared.decoded=new Image();
          img.src=png;
          return img.decode?.();
        }).catch(()=>{});
      },160);
    }
  }catch(error){notify(error.message)}
  finally{issuing=$('invite').disabled=$('ownerHint').disabled=false;headings()}
}
$('saved').onclick=()=>{
  backedUp=true;saveOwner();headings();clearCard();$('receiptDialog').close();shareTree();
};
$('invite').onclick=invite;
function home(){
  if(service.preview){switchPreview();return}
  if(window.parent===window)location.assign(service.home);
  else window.parent.postMessage('nira:tree-home','https://nira.social');
}
$('home').onclick=$('returnHome').onclick=home;
$('book').onclick=()=>{
  if(service.preview)return notify('本地预览，不提交预约');
  if(window.parent===window)$('openBooking').click();
  else window.parent.postMessage('nira:reserve','https://nira.social');
};
let demo;
function switchPreview(){
  if(loading || sending || saving || issuing)return;
  ++revision;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  visiting=!visiting;selected=null;drawChoices();
  service.previewRole(visiting);
  demo.textContent=visiting?'预览 · 树主视角':'预览 · 访客视角';
  ready=true;
  go(visiting?'visit':'owner');
  apply(service.snapshot());
  enter();
}
if(service.preview){
  demo=button(visiting?'预览 · 树主视角':'预览 · 访客视角',switchPreview,'demo');
  document.querySelector('header').insertBefore(demo,document.querySelector('nav'));
  $('copy').onclick=()=>demo.click();
  $('code').placeholder='演示码 DEMO26';
  $('betaBook').onclick=()=>$('betaInvite').close();
  new MutationObserver(()=>{$('copy').textContent='体验访客视角'}).observe($('copy'),{attributes:true,attributeFilter:['hidden']});
}
color(theme);drawChoices();go(visiting?'visit':'owner');hang();
start();
if(/MicroMessenger/i.test(navigator.userAgent))document.documentElement.classList.add('compact');
document.documentElement.classList.add('running');
attachMotion();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(!document.hidden)refresh()},30000);
