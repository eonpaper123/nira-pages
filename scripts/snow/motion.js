const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function play(node,frames,time=500,options={}){
  if(reduced.matches || !node.animate)return;
  return node.animate(frames,{duration:time, ...options});
}
// Invert the new geometry, then sample the damped response on the compositor.
// Reversals start at the currently visible rectangle, even halfway through a move.
function settle(node,dx=0,dy=0,scale=.92,time=540,damping=6.8){
  node.travel?.cancel();
  const frames=Array.from({length:35},(_,i)=>{
    const t=i/34;
    const k=i===34?0:Math.exp(-damping*t)*(Math.cos(9*t)+damping/9*Math.sin(9*t));
    return {transform:`translate3d(${dx*k}px,${dy*k}px,0) scale(${1+(scale-1)*k})`};
  });
  return node.travel=play(node,frames,time);
}
function center(el){
  const r=el.getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width};
}
function carry(node,from,time){
  node.travel?.cancel();
  const to=center(node);
  if(to.w && from.w)settle(node,from.x-to.x,from.y-to.y,from.w/to.w,time);
}
function haptic(kind='select'){
  if(reduced.matches)return;
  try{
    if(window.webkit?.messageHandlers?.niraHaptic)window.webkit.messageHandlers.niraHaptic.postMessage(kind);
    else navigator.vibrate?.(kind==='success'?[13,40,14]:9);
  }catch{}
}
let studioContact;
function bounce(kind){
  studioContact?.(kind);
}
function pulseTree(strength=1){
  const frames=Array.from({length:43},(_,i)=>{
    const t=i/42,q=.14*strength*Math.sin(t*14)*Math.exp(-4*t)*(1-t);
    return {scale:(1+.62*q)+' '+(1-q)};
  });
  const crown=$('crown');
  crown.follow?.cancel();
  crown.follow=play(crown,frames.map((_,i)=>{
    const t=i/42,lag=strength*Math.sin(15*t)*Math.exp(-3*t)*(1-t);
    return {translate:'0 '+(16*lag)+'px',rotate:(-24*lag)+'deg'};
  }),920);
  for(const node of [$('pine'),$('placed')]){
    node.pulse?.cancel();
    node.pulse=play(node,frames,760);
  }
}
function shower(x,y,count=16){
  if(reduced.matches)return;
  for(let i=0;i<count;i++){
    const a=i*2.4, dx=Math.cos(a)*(62+i*2),dy=Math.sin(a)*60-40;
    const p=document.createElement('i');
    p.className='burst';
    Object.assign(p.style,{background:['#ff506a','#56e3be','#ffd02e','#a496ff'][i%4],left:x+'%',top:y+'%'});
    $('stageArt').append(p);
    const a1=play(p,[{transform:'scale(.25)'},{transform:`translate(${dx}px,${dy}px) rotate(150deg)`,offset:.52},
      {transform:`translate(${dx*1.3}px,${dy+80}px) rotate(380deg) scale(.4)`,opacity:0}],710+i*12,{easing:'ease-out'});
    if(a1)a1.onfinish=a1.oncancel=()=>p.remove();else p.remove();
  }
}
function attachMotion(){
  const stage=$('stageArt'), pine=$('pine');
  let grip=null,angle=0,velocity=0,frame=0,previous=0;
  $('placed').style.transformOrigin='55.55556% 86%';
  function run(now){
    let dt=Math.min(.048,(now-previous)/1000);
    previous=now;
    while(dt>0){
      const step=Math.min(dt,1/120);
      velocity+=(-280*angle-15*velocity)*step;
      angle+=velocity*step;
      dt-=step;
    }
    if(Math.abs(angle)+Math.abs(velocity)<.03){angle=0;velocity=0;frame=0}
    else frame=requestAnimationFrame(run);
    tilt();
  }
  function tilt(){
    const t='rotate('+angle+'deg)';
    pine.style.transform=t;
    $('placed').style.transform=t;
  }
  function release(){
    if(!grip)return;
    grip=null;
    if(Math.abs(angle)>2)bounce('peek');
    previous=performance.now();
    frame=requestAnimationFrame(run);
  }
  stage.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||reduced.matches||e.target.closest('button'))return;
    stage.setPointerCapture(e.pointerId);
    cancelAnimationFrame(frame);
    grip={x:e.clientX,start:angle};
  };
  stage.onpointermove=e=>{
    if(!grip)return;
    angle=grip.start+11*Math.tanh((e.clientX-grip.x)/100);
    velocity=0;
    tilt();
  };
  stage.onlostpointercapture=release;
  try{
    studioContact=mountStudio($('studio'),idle);
    if(studioContact)$('graphic').classList.add('studio-active');
  }catch(error){console.warn('Nira Studio',error)}
  const gestures=['touch','groove','sneeze','wink','float','happy','peek','shake','nod','comfort'];
  let petIndex=0;
  $('pet').onclick=()=>{haptic();bounce(gestures[petIndex++%gestures.length])};
  $('star').onclick=()=>{haptic();shower(56,13);pulseTree();bounce('wink')};
}
function draggable(button,key){
  let drag;
  function clear(){
    drag?.node?.remove();drag=null;
    button.classList.remove('lifted');
    $('stageArt').classList.remove('picking','near');
  }
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!$('chosen'))return;
    button.moved=false;
    button.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
  };
  button.onpointermove=e=>{
    if(!drag)return;
    if(!drag.node && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
      const node=document.createElement('div');
      node.className='flying';node.innerHTML=ornament(key);
      document.body.append(node);drag.node=node;haptic();
      drag.to=center($('chosen'));
      button.classList.add('lifted');$('stageArt').classList.add('picking');
      play(node.firstElementChild,[{transform:'scale(.64)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],240);
    }
    if(!drag.node)return;
    const x=e.clientX,y=e.clientY-24,dx=drag.to.x-x,dy=drag.to.y-y;
    const d=Math.hypot(dx,dy),near=d<48;
    if(near&&!drag.near)haptic();
    drag.near=near;
    $('stageArt').classList.toggle('near',near);
    const pull=reduced.matches?0:Math.pow(Math.max(0,1-d/88),2);
    const turn=reduced.matches?0:Math.min(12,Math.max(-12,(x-drag.x)*.1))*(1-pull);
    drag.node.style.transform=`translate3d(${x-33+dx*pull}px,${y-33+dy*pull}px,0) rotate(${turn}deg)`;
  };
  button.onpointerup=()=>{
    if(!drag?.node){clear();return}
    button.moved=true;
    const from=center(drag.node),tree=$('stageArt').getBoundingClientRect();
    from.near=drag.near;
    clear();
    if(from.y<tree.bottom && from.y>tree.top && from.x>=tree.left && from.x<=tree.right){
      choose(key,from);
    }else carry(button,from,420);
  };
  button.onlostpointercapture=()=>{if(drag)clear()};
  button.onpointercancel=clear;
  button.onclick=e=>{if(e.detail===0||!button.moved)choose(key,center(button));button.moved=false};
}

// Fold the letter into a sealed envelope, then follow a curved path to the
// selected ornament. The send request is already complete before this starts.
async function deliverLetter(color){
  if(reduced.matches)return;
  const paper=$('paper'), start=center(paper), end=center($('chosen'));
  const env=document.createElement('div');
  env.className='flying-letter';
  env.style.setProperty('--wax',color);
  env.style.left=start.x-68+'px';env.style.top=start.y-46+'px';
  env.innerHTML='<div></div><b></b><i>✦</i>';
  document.body.append(env);
  const fold=play(paper,[{transform:'none'},{transform:'translateY(12px) scale(.91,.89)',offset:.27},
    {transform:'scale(.38,.43)',opacity:0}],265,{fill:'forwards'});
  play(env.querySelector('b'),[{transform:'rotateX(170deg)'},{transform:'rotateX(0deg)'}],250,{delay:150,fill:'both',easing:'ease-in-out'});
  play(env.querySelector('i'),[{transform:'scale(0)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],190,{delay:320,fill:'both'});
  const dx=end.x-start.x,dy=end.y-start.y;
  const path=Array.from({length:27},(_,i)=>{
    const t=i/26, u=t*t*(3-2*t);
    return {offset:.54+t*.46,opacity:Math.min(1,(1-t)*4),
      transform:`translate(${dx*u-73*Math.sin(Math.PI*u)}px,${dy*u-22*Math.sin(Math.PI*u)}px) rotate(${-19*Math.sin(u*Math.PI*2)}deg) scale(${1-.84*u})`};
  });
  const fly=play(env,[{offset:0,opacity:0,transform:'scale(.3)'},{offset:.24,opacity:1,transform:'scale(1.07)'},...path],830);
  if(fly)await fly.finished.catch(()=>{});
  env.remove();fold?.cancel();
}
