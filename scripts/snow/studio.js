// Nira Studio public entrance, 2026-12-20. The Studio movement, body, material
// and eyes share the original 400 x 520 space. The overscan allows for the Fusion springs.
function mountStudio(canvas,idle){
 const ctx=canvas.getContext('2d');
 if(!ctx || !ctx.getTransform || typeof Path2D==='undefined')return null;
 const dark=matchMedia('(prefers-color-scheme: dark)');
 dark.addEventListener?.('change',wake);
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>(x=clamp(x),x*x*(3-2*x));
 const rgb=hex=>hex.slice(1).match(/../g).map(pair=>parseInt(pair,16));function flowingFill(name,base,highlight,lower,upper,faceDim=0){
 const start=rgb(base),[r,green,b]=start;
 const [dr,dg,db]=rgb(highlight).map((v,i)=>v-start[i]);
 const field=document.createElement('canvas'),tile=document.createElement('canvas');
 field.width=136;field.height=120;tile.width=680;tile.height=600;
 const g=field.getContext('2d'),c=tile.getContext('2d');
 const frame=g.createImageData(field.width,field.height),pixels=frame.data;
 let last=-Infinity;
 function update(time){
   if(time>=last&&time-last<1/32)return;
   last=time;
   const t=time*Math.PI/6;
   const lowX=.5+.13*Math.sin(t),lowY=.68+.07*Math.cos(2*t+.3);
   const topX=.46+.16*Math.cos(t+.6),topY=.29+.07*Math.sin(2*t);
   for(let j=0,k=0;j<field.height;j++){
     const y=(j+.5)/field.height;
     const drift=.055*Math.sin(8*y+t)+.022*Math.cos(13*y-2*t);
     // 将最亮的光留在眼睛上下，避免白光经过眼白时边缘消失。
     const contrast=1-.52*Math.exp(-70*(y-.48)**2);
     // 宽范围柔和压低脸部亮度，连同底光一起衰减，避免出现明显的暗带。
     const faceLight=1-faceDim*Math.exp(-24*(y-.49)**2);
     for(let i=0;i<field.width;i++){
       const x=(i+.5)/field.width,u=x+drift;
       const v=y+.047*Math.sin(7*u-2*t)+.018*Math.sin(13*u+t+5*y);
       const low=Math.exp(-12*(u-lowX)**2-44*(v-lowY)**2);
       const high=Math.exp(-23*(u-topX)**2-34*(v-topY)**2);
       const depth=1-2.8*((x-.46)**2+(y-.52)**2);
       const light=faceLight*clamp(.11+.37*depth+contrast*(lower*low+upper*high)+.075*Math.sin(10*v+5*u+t));
       pixels[k++]=r+dr*light;
       pixels[k++]=green+dg*light;
       pixels[k++]=b+db*light;
       pixels[k++]=255;
     }
   }
   g.putImageData(frame,0,0);c.drawImage(field,0,0,tile.width,tile.height);
 }
 update(0);
 return {name,tile,ink:'#121212',update};
}
const mint='#5EE3C3';
const mintFlow=flowingFill('薄荷流光',mint,'#D7F9F1',.65,.49,.58);

 const floor=515,base=264,center=170;
 const eyes=[0,0,0],target=eyes.slice(); // 水平、垂直、跟随程度
 let start,previous,job=0,drop=222,done=false;

 const layer=new GestureLayer();
 const neutral={yaw:0,pitch:0,roll:0,x:0,y:0,sx:1,sy:1,whirl:0,lookX:0,lookY:0,eyeOpen:1,laugh:0,w:[1,0,0]};
 let pose=neutral,mode='',age=10,tipSpeed=0,token=0,restTimer=0;
 const amount=1.18;
 const idleSequence=['peek','float','groove','wink'];
 let nextIdle=7,idleIndex=0;
function flexTip(out,start,tip,end,dx,dy){
 for(let i=start+1;i<end;i++){
   const w=ease(i<tip?(i-start)/(tip-start):(end-i)/(end-tip));
   out[2*i]+=dx*w;
   out[2*i+1]+=dy*w;
 }
}
function ears(out,t,weight,rightEnd,leftStart){

 for(const side of [-1,1]){
   const phase=t+side*1.06;
   const dx=weight*side*(3.2*Math.sin(phase)+.85*Math.sin(2.1*t+side));
   const dy=-weight*(4.7*Math.cos(phase)+1.05*Math.sin(1.6*t-side));
   if(side===1)flexTip(out,1,18,rightEnd,dx,dy);
   else flexTip(out,leftStart,222,239,dx,dy);
 }
}
function profileFlow(out,time,weight){
 weight*=1.2;
 const t=1.42*time+.3*Math.sin(.72*time);
 ears(out,t,.9*weight,39,200);

 const upper=t-1.82,lower=t-2.67;
 flexTip(out,168,181,200,-4.2*weight*Math.cos(upper),2.4*weight*Math.sin(upper));
 flexTip(out,142,158,168,-3.5*weight*Math.cos(lower),2.1*weight*Math.sin(lower));
}
function winkLid(){return ease((age-.24)/.16)*(1-ease((age-.82)/.23))}
function decorate(c){
 if(reduced.matches||!mode)return;
 c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=c.fillStyle=dark.matches?'#f0fffa':'#121212';
 const shine=(x,y,r)=>{
  c.beginPath();c.moveTo(x,y-r);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;c.quadraticCurveTo(x,y,x+r*Math.cos(a),y+r*Math.sin(a))}
  c.fill()
 };
 if(mode==='wink'){
  for(const [x,y,t,r] of [[288,84,.37,19],[312,60,.54,9],[264,47,.68,8]]){
   const f=clamp((age-t)/.8);shine(x,y-15*f,r*Math.sin(f*Math.PI)**2)
  }
 }
 if(mode==='sneeze'){
  for(let i=-1;i<=1;i++){
   const k=clamp((age-.79)/.45),x=280+43*k,y=168+i*(9+k*24);
   c.globalAlpha=Math.sin(Math.PI*k);c.lineWidth=5;c.beginPath();c.moveTo(x-15,y-6*i);c.lineTo(x,y);c.stroke()
  }
 }
 if(mode==='groove'){
  for(let i=0;i<5;i++){
   const f=clamp((age-.16-i*.4)/.72);if(!f||f===1)continue;
   c.save();c.globalAlpha=Math.sin(f*Math.PI);c.translate(i%2?40:296,96-57*f);c.rotate(.25*Math.sin(f*5+i));
   c.beginPath();c.ellipse(0,0,7,5,-.4,0,Math.PI*2);c.fill();c.lineWidth=3.5;c.beginPath();c.moveTo(5,0);c.lineTo(5,-23);c.lineTo(14,-18);c.stroke();c.restore()
  }
 }
 if(mode==='float'){
  const f=ease((age-.28)/.46)*(1-ease((age-2.15)/.35));
  c.globalAlpha=f;for(let i=0;i<5;i++){const t=(age*.68+i*.37)%1;shine(i%2?29:309,224-t*170,9*Math.sin(t*Math.PI))}
 }
 c.restore()
}
 // 自由落体与两次短抛交替。碰撞时脚底固定，压缩和释放在身体内部传递。
 function motion(t){
  const impact=.30,gravity=2*drop/(impact*impact);
  let height=0,stretch=0,lag=0;
  if(t<impact){
   const f=t/impact;
   height=drop*(1-f*f);
   stretch=.075*f*f;lag=-5*f*f;
  }else{
   let elapsed=t-impact,velocity=gravity*impact;
   for(let bounce=0;bounce<3;bounce++){
    const duration=[.112,.084,.065][bounce];
    const strength=[1,.36,.13][bounce];
    if(elapsed<duration){
     const f=elapsed/duration;
     stretch=strength*(.075*(1-ease(f*3))-.164*Math.sin(Math.PI*f)+.027*ease((f-.7)/.3));
     lag=strength*(-5*Math.cos(2*Math.PI*f)+3*Math.sin(Math.PI*f));
     break;
    }
    elapsed-=duration;
    velocity*=.36;
    const flight=2*velocity/gravity;
    if(bounce===2)break;
    if(elapsed<flight){
     const f=elapsed/flight;
     height=velocity*elapsed-.5*gravity*elapsed*elapsed;
     stretch=strength*(.027-.04*Math.sin(Math.PI*f));
     lag=-5*strength*(1-.64*f);
     break;
    }
    elapsed-=flight;
   }
  }
  return {height,stretch,lag,scale:ease(t/.274)};
 }

 function draw(t){
  const {height,stretch,lag,scale}=motion(t);
  ctx.setTransform(1,0,0,1,80,40);
  ctx.clearRect(-80,-40,560,600);
  if(scale===0)return;
  ctx.translate(200,floor-height-114*(1-scale));ctx.scale(scale,scale);
  const m=amount,spin=mode==='happy',yaw=spin?0:pose.yaw;
  const breath=reduced.matches?0:ease((t-1)/.45)*.021*Math.sin((t-1)*2.7);
  const q=(1-pose.sy)*m+breath+pull.y;
  ctx.transform(1,0,-pull.x/222,1,0,0);
  // Fusion pivots at the head centre then offsets compression to pin the feet.
  ctx.translate(0,Math.min(0,pose.y)*2.28*m-114);
  ctx.rotate(pose.roll*m);
  ctx.translate(0,114*q);ctx.transform(1+.65*q,0,yaw*.085*m,1-q,0,0);
  ctx.translate(0,114);
  const a=idle.slice(),v=m*tipSpeed;
  flexTip(a,1,18,39,1.8*v,-3.3*v);
  flexTip(a,168,181,200,-4.5*v,2.9*v);
  profileFlow(a,t,reduced.matches?0:ease(t/.75));
  flexTip(a,202,221,239,-v-.035*pull.vx,2.4*v+breath*105);
  if(spin){
    // Re-index mirrored points so the ears and fins survive a full turn.
    const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),source=a.slice();
    for(let i=0;i<480;i+=2){
      const mirror=(480-i)%480,front=c>=0?i:mirror,side=s>=0?i:mirror;
      const fx=(c>=0?1:-1)*(source[front]-170);
      const sx=(s>=0?1:-1)*(.77*(source[side]-170)+.09*(source[side+1]-150));
      a[i]=170+c*c*fx+s*s*sx;
      a[i+1]=c*c*source[front+1]+s*s*source[side+1];
    }
  }
  const compression=Math.max(0,-stretch);
  const dx=(x,y)=>(x-center)/(1+stretch*(.87+.23*(y-150)/114));
  const dy=y=>{
    const depth=base-y;
    return -depth*(1+stretch)*(1-2.35*compression*Math.exp(-depth/32));
  };
  const cos=spin?Math.cos(pose.yaw):1,sin=spin?Math.sin(pose.yaw):0;
  // At profile the round belly stays visible while the tail rotates behind it.
  const outline=new Path2D();
  for(let i=0;i<480;i+=2){
    const y=a[i+1],x=dx(a[i],y);
    a[i]=x;
    a[i+1]=dy(y);
  }
  outline.moveTo((a[478]+a[0])/2,(a[479]+a[1])/2);
  for(let i=0;i<480;i+=2){
    const j=(i+2)%480;
    outline.quadraticCurveTo(a[i],a[i+1],(a[i]+a[j])/2,(a[i+1]+a[j+1])/2);
  }
  outline.closePath();
  // The rim is part of the visible body. Align its lowest projected point
  // with the flight path even while the rig is rolling or being squeezed.
  const matrix=ctx.getTransform();
  const ground=floor+40+5.5;
  const gap=height+(114+5.5)*(1-scale)+Math.max(0,-pose.y)*2.28*m*scale;
  const foot=footprint(a,matrix,scale);
  const shift=ground-gap-foot.bottom;
  if(scale>.01)drawShadow(ctx,foot,ground,gap,scale,dark.matches);
  ctx.setTransform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f+shift);
  ctx.strokeStyle=dark.matches?'#101416':'white';ctx.lineWidth=11;ctx.stroke(outline);
  ctx.save();ctx.clip(outline);
  mintFlow.update(Math.floor(t*12)/12);
  ctx.drawImage(mintFlow.tile,-170/(1+stretch),-base*(1+stretch),340/(1+stretch),300*(1+stretch));
  const [x,look,weight]=eyes;
  const y=look-.26*(1-weight)+.5*ease((t-.70)/.10)*(1-ease((t-.83)/.12));
  const blink=reduced.matches||age<2.5?0:Math.max(0,1-Math.abs((t+1.9)%4.7-4.4)/.12);
  for(const i of [480,484]){
    const w=a[i+2],h=a[i+3],cy=a[i+1]+h/2+(i===480?4:-5)+m*(55*pose.pitch+7*pose.lookY);
    const u=dx(a[i]+w/2,cy),depth=Math.sqrt(1-(u/111)**2),z=84*depth;
    const face=cos-sin*84*u/(111*111*depth);
    if(face<=0)continue;
    ctx.save();
    ctx.translate(u*cos+z*sin+m*(62*yaw+8*pose.lookX)+4*x,dy(cy)+lag+3*y);
    ctx.scale(w*Math.min(1,face)*(1-.18*Math.abs(yaw)*m)/(1+stretch*.42),h*(1+stretch*.68));
    const lid=Math.max(blink,mode==='wink'&&i===484?winkLid():0,Math.min(1,(mode==='sneeze'?2:1.3)*(1-pose.eyeOpen)),pose.laugh);
    if(lid<.99){
      ctx.save();ctx.globalAlpha=1-ease((lid-.47)/.28);ctx.scale(1,1-lid);ctx.beginPath();
      ctx.ellipse(0,0,.5,.5,0,0,Math.PI*2);
      ctx.fillStyle='white';ctx.fill();ctx.clip();
      ctx.beginPath();ctx.fillStyle='#121212';
      ctx.ellipse(.25*(1-weight+x)+pose.lookX*.12,.26*y+pose.lookY*.07,.25,.225,0,0,Math.PI*2);
      ctx.fill();ctx.restore();
    }
    if(lid>.48){
      ctx.globalAlpha=ease((lid-.48)/.52);
      const smile=pose.laugh;
      ctx.beginPath();ctx.moveTo(-.36,.13*smile);ctx.quadraticCurveTo(0,.16-.49*smile,.36,.13*smile);
      ctx.lineWidth=.095;ctx.lineCap='round';ctx.strokeStyle='#121212';ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  ctx.translate(-170,-264);decorate(ctx);
 }
 // One spring for each finger axis. Keep the feet planted as the ears trail.
 const pull={x:0,y:0,vx:0,vy:0,tx:0,ty:0};
 let finger;
 const pet=$('pet');
 pet.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||reduced.matches)return;
   const px=560/canvas.getBoundingClientRect().width;
   finger={id:e.pointerId,x:e.clientX,y:e.clientY,px};
   pet.setPointerCapture(e.pointerId);
   pull.ty=.09;
   previous=performance.now();wake();
 };
 pet.onpointermove=e=>{
   if(finger?.id!==e.pointerId)return;
   const x=(e.clientX-finger.x)*finger.px,y=(e.clientY-finger.y)*finger.px;
   pull.tx=56*Math.tanh(x/75);
   pull.ty=.09+.22*Math.tanh(y/67);
   wake();
 };
 pet.onlostpointercapture=()=>{
   finger=null;pull.tx=pull.ty=0;wake();
 };
 function integrate(dt){
   const k=finger?1100:360,d=finger?46:15;
   for(let left=Math.min(dt,.05);left>0;){
     const h=Math.min(left,1/120);left-=h;
     pull.vx+=(k*(pull.tx-pull.x)-d*pull.vx)*h;
     pull.vy+=(k*(pull.ty-pull.y)-d*pull.vy)*h;
     pull.x+=pull.vx*h;pull.y+=pull.vy*h;
   }
   return Math.abs(pull.tx-pull.x)+Math.abs(pull.vx)*.05+200*Math.abs(pull.ty-pull.y)+10*Math.abs(pull.vy)>.035;
 }
 function tick(now){
  job=0;
  if(start==null)start=now;
  const t=reduced.matches?1:Math.max(0,(now-start)/1000);
  const dt=Math.max(0,now-(previous??now));
  previous=now;
  let moving=integrate(dt/1000);
  for(let i=0;i<3;i++){
   const delta=target[i]-eyes[i];
   if(reduced.matches||Math.abs(delta)<.002)eyes[i]=target[i];
   else{eyes[i]+=delta*(1-Math.exp(-dt/52));moving=true}
  }
  if(!done && t>=.95 && !token && !reduced.matches)layer.trigger('wink','welcome',true);
  done=t>=.95;
  if(t>=nextIdle&&!reduced.matches){
    if(!finger&&!document.querySelector('dialog[open]')&&$('compose').hidden&&age>4){
      layer.trigger(idleSequence[idleIndex++%idleSequence.length],'idle'+idleIndex,true);
    }
    nextIdle=t+9;
  }
  if(reduced.matches){
    layer.reset();finger=null;
    for(const k in pull)pull[k]=0;
  }
  layer.advance(dt/1000);
  pose=layer.apply(neutral);
  const audit=layer.audit();
  mode=audit.kind;age=audit.age;tipSpeed=audit.velocities.squash;
  ctx.save();draw(t);ctx.restore();
  if(reduced.matches)return;
  // Do not run a full-rate canvas loop just to breathe.
  if(!done||moving||age<3.65||Math.abs((t+1.9)%4.7-4.4)<.23)wake();
  else restTimer=setTimeout(wake,70);
 }
 function wake(){
  clearTimeout(restTimer);
  if(!job&&!document.hidden)job=requestAnimationFrame(tick);
 }
 function aim(x=0,y=0,weight=0){
  if(!job)previous=performance.now();
  target[0]=x;target[1]=y;target[2]=weight;
  if(!reduced.matches)wake();
 }

 function follow(e){
  if(reduced.matches||!done)return;
  const r=canvas.getBoundingClientRect(),width=r.width*400/560;
  const x=e.clientX-r.left-r.width*.5-width*.09,y=e.clientY-r.bottom+width*.38;
  const distance=Math.hypot(x,y),weight=1-ease((distance-120)/150);
  if(weight||target[2])aim(x*weight/Math.max(65,distance),y*weight/Math.max(65,distance),weight);
 }
 function rest(){aim()}
 document.addEventListener('pointermove',follow,{passive:true});
 document.addEventListener('pointerleave',rest);
 document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')rest()});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){clearTimeout(restTimer);cancelAnimationFrame(job);job=0;finger=null;pull.tx=pull.ty=0}
   else{previous=performance.now();nextIdle=9+(previous-(start??previous))/1000;wake()}
 });
 reduced.addEventListener?.('change',()=>{target.fill(0);start=performance.now()-1000;wake()});
 // The same clamped fall height as Studio, measured before the overlay is revealed.
 const box=canvas.parentElement.getBoundingClientRect();
 drop=Math.max(24,Math.min(222,(box.top+box.height*.9271-70)*1000/box.width-250));
 // Only the first appearance starts in the air. Subsequent contacts begin on
 // the ground so rapid interactions never restart from an invisible frame.
 function contact(kind){
   if(reduced.matches)return;
   nextIdle=9+(performance.now()-(start??performance.now()))/1000;
   layer.trigger(kind,'tree'+(++token),true);
   previous=performance.now();wake();
 }
 // WKWebView can receive its first frame while still hidden. Paint a safe
 // resting frame synchronously in that case and animate only once visible.
 if(document.hidden||reduced.matches){
   ctx.save();draw(1);ctx.restore();
   if(reduced.matches)done=true;
 }else wake();
 return contact;
}

// Canvas coordinates, independent of the character's rotation and shear.
// Weight the lowest arc, not a single point that can jump between lobes.
function footprint(points,m,scale){
 let bottom=-Infinity;
 for(let i=0;i<480;i+=2)bottom=Math.max(bottom,m.b*points[i]+m.d*points[i+1]+m.f);
 let weight=0,sum=0,sumSq=0;
 const band=1/Math.max(.01,scale*23);
 for(let i=0;i<480;i+=2){
   const h=1-(bottom-m.b*points[i]-m.d*points[i+1]-m.f)*band;
   if(h<=0)continue;
   const x=m.a*points[i]+m.c*points[i+1],w=h*h;
   weight+=w;sum+=x*w;sumSq+=x*x*w;
 }
 const x=sum/weight;
 const width=Math.sqrt(Math.max(0,sumSq/weight-x*x));
 return {x:m.e+x,bottom:bottom+5.5*Math.hypot(m.b,m.d),radius:Math.min(130,Math.max(58,width*3.15))};
}
function drawShadow(ctx,foot,ground,gap,scale,dark){
 // A tight contact patch fades first; a broader penumbra remains in flight.
 const falloff=1/(1+gap/52);
 const density=scale*scale*(dark?3.6:1);
 const patch=(rx,ry,alpha)=>{
   if(alpha*density<.002)return;
   ctx.setTransform(rx,0,0,ry,foot.x,ground);
   const shade=ctx.createRadialGradient(0,0,0,0,0,1);
   const rgb=dark?'0,0,0':'19,56,51';
   shade.addColorStop(0,'rgba('+rgb+',1)');
   shade.addColorStop(.52,'rgba('+rgb+',.42)');
   shade.addColorStop(1,'rgba('+rgb+',0)');
   ctx.globalAlpha=alpha*density;
   ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
 };
 ctx.save();
 patch(foot.radius*1.24+23*(1-falloff),16+18*(1-falloff),.115*falloff);
 patch(foot.radius*.84,8,.17*Math.exp(-gap/7));
 ctx.restore();
}
