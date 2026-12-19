// This private image stays in the receipt dialog. The 16 x 16 print
// repeats the visible text for local import. It grants no extra authority.
let blankCard;
function cardBase(){
  const canvas=document.createElement('canvas');
  canvas.width=900;canvas.height=600;
  const c=canvas.getContext('2d');
  const text=(s,x,y,size,bold=600,ink='#142824')=>{
    c.fillStyle=ink;c.font=bold+' '+size+'px system-ui';c.fillText(s,x,y);
  };
  c.fillStyle='#c9f8e9';c.fillRect(0,0,900,600);
  c.fillStyle='#fbfffd';c.fillRect(0,360,900,240);
  text(service.preview?'Nira  /  预览样卡':'Nira  /  圣诞树来信',54,76,36,800);
  text('仅限本人使用 · 请勿转发',54,143,31,500);
  const mascot=new Path2D();
  for(let i=0;i<480;i+=2)mascot.lineTo(idle[i],idle[i+1]);
  c.save();c.translate(562,9);c.scale(.84,.84);
  c.fillStyle='#57dfbc';c.fill(mascot);
  for(const x of [165,239]){
    c.beginPath();c.ellipse(x,158,29,34,0,0,2*Math.PI);c.fillStyle='white';c.fill();
    c.beginPath();c.arc(x-11,161,14,0,2*Math.PI);c.fillStyle='#131816';c.fill();
  }
  c.restore();
  text('树主卡',54,435,43,750);
  text(service.preview?'演示卡，请在预览首页导入':'打开下方网址，选「找回」后导入这张卡',54,499,29,500);
  text(service.preview?'仅限预览页使用':'nira.social/christmas-2027',54,550,31,650);
  return {canvas,c,text};
}
function printCard(value){
  const code=value.replaceAll('-','');
  const {canvas,c,text}=blankCard||cardBase();
  blankCard=null;
  if(code.length===6){
    c.textAlign='center';
    for(let i=0;i<6;i++)text(code[i],91+i*93,303,99,750);
    c.textAlign='left';
  }else{
    c.fillStyle='#142824';c.font='bold 46px monospace';c.fillText(value,54,303,790);
  }
  // Four fixed bytes at the end guard against cropped or unrelated images.
  const data=(service.preview?'NIRATEST':'NIRACARD')+code.padEnd(20,' SNOW & STARS ')+'TREE';
  c.fillStyle='#142824';
  for(let i=0;i<256;i++)if(data.charCodeAt(i>>3)&(128>>(i%8)))
    c.fillRect(693+(i%16)*10,400+(i>>4)*10,9,9);
  return canvas.toDataURL('image/png');
}
function showCard(value){
  $('private').textContent=value;
  $('manual').hidden=true;
  try{
    const png=printCard(value);
    if(!png.startsWith('data:image/png'))throw Error();
    $('ownerCard').src=png;
    $('ownerCard').hidden=false;
    $('cardTip').textContent=service.preview?'这是演示卡，可在本地预览里试用相册找回。':navigator.maxTouchPoints>0?
      '长按卡片保存到相册，下次选取原图找回':'右键保存卡片，下次选取原图找回';
  }catch{
    $('ownerCard').hidden=true;
    $('manual').hidden=false;
    $('cardTip').textContent='请复制或抄下收信码，下次在活动首页输入。';
  }
}
function clearCard(){
  $('pickCard').value=$('private').textContent='';
  $('ownerCard').removeAttribute('src');
}
async function readCard(file){
  if(file.size>8*1024*1024||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error();
  const image=new Image();
  image.src=await new Promise((resolve,reject)=>{
    const r=new FileReader();
    r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);
  });
  await image.decode();
  if(Math.abs(image.naturalWidth/image.naturalHeight-1.5)>.01)throw Error();
  const canvas=document.createElement('canvas');
  canvas.width=900;canvas.height=600;
  const c=canvas.getContext('2d');
  c.drawImage(image,0,0,900,600);
  const pixels=c.getImageData(693,400,160,160).data;
  const bytes=new Uint8Array(32);
  for(let i=0;i<256;i++){
    const x=(i%16)*10+5,y=(i>>4)*10+5;
    if(pixels[(y*160+x)*4+1]<145)bytes[i>>3]|=128>>(i%8);
  }
  const line=String.fromCharCode(...bytes);
  const value=line.slice(8,28).split(' ')[0];
  if(line.slice(8,28)!==value.padEnd(20,' SNOW & STARS ')||!line.startsWith(service.preview?'NIRATEST':'NIRACARD')||!line.endsWith('TREE')||
    !(service.preview?value==='DEMO26':/^[2-9A-HJ-NP-Z]{6}([2-9A-HJ-NP-Z]{14})?$/.test(value)))throw Error();
  return value;
}
