import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Script,runInNewContext} from 'node:vm';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {buildTree} from '../build-snow.mjs';

function build(t,preview=false){
  const dir=mkdtempSync(join(tmpdir(),'nira-snow-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  buildTree(dir,preview);
  return readFileSync(join(dir,preview?'preview.html':'tree.html'),'utf8');
}
test('live entry is standalone, small, and uses the real service', t=>{
  const page=build(t);
  assert.ok(gzipSync(page).length<60000);
  assert.match(page,/https:\/\/nira.social\/api\/christmas\//);
  assert.doesNotMatch(page,/example\.invalid|treeMotion\.webp|<form|<script src=/);
  const ids=Array.from(page.split('<script>')[0].matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.match(page,/<div id="shareContent">/);
});
test('preview can never call the production service',t=>{
  const html=build(t,true);
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/\/api\/christmas\/|\bfetch\(/);
});
test('both scripts parse and the CSP matches the exact script bytes',t=>{
  for(const page of [build(t),build(t,true)]){
    const [app]=Array.from(page.matchAll(/<script>([\s\S]+?)<\/script>/g),m=>m[1]);
    new Script(app);
    const hash=createHash('sha256').update(app).digest('base64');
    assert.ok(page.includes("script-src 'sha256-"+hash+"'"));
  }
});
test('each original gift ID has a vector ornament and a finite path',t=>{
  const html=build(t);
  const defs=html.slice(html.indexOf('const collections ='),html.indexOf('/*! QRCode'));
  const art=html.slice(html.indexOf('const palettes ='),html.indexOf('const $=id=>'));
  const {missing,svg,count}=runInNewContext(defs+art+`
    const svg=scene();
    const ids=Object.keys(Object.assign({},...Object.values(collections)));
    ({missing:ids.filter(k=>!special[k]),svg:svg+ids.map(ornament).join(''),count:ids.length})
  `);
  assert.ok(count>=35);
  assert.equal(missing.length,0,missing.join(', '));
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
});

test('a file preview without JavaScript sees artwork and guidance at parse time',t=>{
  for(const page of [build(t),build(t,true)]){
    const initial=page.split('<script>')[0];
    assert.match(initial,/<svg id="land"/);
    assert.match(initial,/<g id="spirit"/);
    assert.match(initial,/id="staticNotice"/);
    assert.match(initial,/html:not\(\.running\).*#dock/);
    assert.doesNotMatch(page,/location\.reload\(/);
  }
});
test('Studio landing keeps the 300 ms drop and two diminishing arcs',()=>{
  const source=readFileSync(new URL('studio.js',import.meta.url),'utf8');
  const curve=source.slice(source.indexOf(' function motion(t)'),source.indexOf(' function draw(t)'));
  const sample=runInNewContext('const drop=222,ease=x=>x;'+curve+';motion');
  assert.equal(sample(0).height,222);
  assert.equal(sample(.3).height,0);
  assert.ok(sample(.35).stretch<-.145);
  assert.ok(Math.abs(sample(.52).height-28.7712)<.001);
  assert.ok(Math.abs(sample(.74).height-3.44)<.01);
  assert.equal(sample(.95).stretch,0);
  assert.equal(sample(.95).lag,0);
});

const Layer=runInNewContext(readFileSync(new URL('gestures.js',import.meta.url),'utf8')+';GestureLayer');
const basePose={yaw:0,pitch:0,roll:0,x:0,y:0,sx:1,sy:1,whirl:0,lookX:0,lookY:0,eyeOpen:1,laugh:0,w:[1,0,0]};
test('Fusion takes over mid-spring without losing speed or displacement',()=>{
  const driver=new Layer();
  driver.trigger('touch','first',true);
  for(let i=0;i<13;i++)driver.advance(1/120);
  const {values,velocities}=driver.audit();
  assert.ok(values.squash>.05 && velocities.squash>0);
  driver.trigger('groove','next',true);
  assert.deepEqual(driver.audit().values,values);
  assert.deepEqual(driver.audit().velocities,velocities);
  assert.equal(driver.trigger('touch','next',true),false);
});
test('all ten gestures are distinct and the springs settle',()=>{
  const tracks=new Set();
  for(const key of ['touch','peek','comfort','happy','nod','shake','groove','sneeze','wink','float']){
    const driver=new Layer();
    assert.ok(driver.trigger(key,'trigger',true));
    const track=[];
    for(let i=0;i<480;i++){
      driver.advance(1/120);
      const {sy,roll,yaw,pitch,y}=driver.apply(basePose);
      if(i%12===0)track.push([sy,roll,yaw,pitch,y]);
      assert.ok(sy>.65&&sy<1.2 && Number.isFinite(roll+yaw+pitch+y));
    }
    tracks.add(JSON.stringify(track));
    assert.ok(Math.abs(driver.apply(basePose).sy-1)<.001);
  }
  assert.equal(tracks.size,10);
});
test('the happy turn completes before the next gesture takes over',()=>{
  const driver=new Layer();
  driver.trigger('happy','send',true);
  for(let i=0;i<90;i++)driver.advance(1/120);
  assert.ok(driver.apply(basePose).yaw>2.5);
  driver.trigger('touch','press',true);
  assert.equal(driver.audit().pending,'touch');
  for(let i=0;i<150;i++)driver.advance(1/120);
  assert.equal(driver.audit().kind,'touch');
  assert.equal(driver.apply(basePose).yaw,0);
});

test('the shadow stays horizontal at a fixed ground height and softens in flight',()=>{
  const {footprint,drawShadow}=runInNewContext(readFileSync(new URL('studio.js',import.meta.url),'utf8')+';({footprint,drawShadow})');
  const idle=JSON.parse(readFileSync(new URL('idle.json',import.meta.url),'utf8'));
  const record=(angle,gap,dark=false)=>{
    const a=Math.cos(angle),b=Math.sin(angle);
    const foot=footprint(idle,{a,b,c:-b,d:a,e:85,f:275-gap},1);
    const layers=[];
    const ctx={save(){},restore(){},createRadialGradient(){return {addColorStop(){}}},
      setTransform(rx,b,c,ry,x,y){
        assert.equal(b,0);assert.equal(c,0);assert.equal(y,560.5);
        assert.ok(Number.isFinite(x)&&rx>ry);
        layers.push({rx,ry});
      },fillRect(){layers.at(-1).opacity=this.globalAlpha}};
    drawShadow(ctx,foot,560.5,gap,1,dark);
    return layers;
  };
  for(const dark of [true,false]){
    const rest=record(0,0,dark),high=record(.27,55,dark),land=record(-.21,0,dark);
    assert.equal(rest.length,2);assert.equal(high.length,1);assert.equal(land.length,2);
    assert.ok(high[0].opacity<rest[0].opacity&&high[0].ry>rest[0].ry);
    assert.equal(rest[1].opacity,land[1].opacity);
  }
});

test('owner card import is local, preserves legacy codes and separates demo images',async()=>{
  const pixels=new Uint8ClampedArray(160*160*4);
  const ctx={
    fillText(){},save(){},restore(){},translate(){},scale(){},fill(){},beginPath(){},ellipse(){},arc(){},drawImage(){},
    fillRect(x,y,w){
      if(w===900)pixels.fill(255);
      if(w===9)pixels[((y-400+5)*160+x-693+5)*4+1]=0;
    },
    getImageData(){return {data:pixels}}
  };
  const canvas={getContext:()=>ctx,toDataURL:()=>''};
  const service={preview:false};
  const {printCard,readCard}=runInNewContext(readFileSync(new URL('card.js',import.meta.url),'utf8')+';({printCard,readCard})',{
    document:{createElement:()=>canvas},service,idle:Array(480).fill(0),
    Path2D:class {lineTo(){}},
    Image:class {naturalWidth=900;naturalHeight=600;async decode(){}},
    FileReader:class {readAsDataURL(){this.onload()}}
  });
  const file={type:'image/png',size:200};
  for(const code of ['TEST42','ABCD-EFGH-JKLM-NPQR-STUV']){
    printCard(code);
    assert.equal(await readCard(file),code.replaceAll('-',''));
    pixels.fill(255);
    await assert.rejects(readCard(file));
  }
  service.preview=true;printCard('DEMO26');
  assert.equal(await readCard(file),'DEMO26');
  service.preview=false;
  await assert.rejects(readCard(file));
  await assert.rejects(readCard({type:'image/svg+xml',size:80}));
});

test('letter editor keeps clear of the iOS toolbar, including a non-resizing host',()=>{
  const source=readFileSync(new URL('app.js',import.meta.url),'utf8');
  const fit=runInNewContext(source.slice(source.indexOf('function writingRoom('),source.indexOf('const viewport='))+';writingRoom');
  // 402 x 874 iPhone, 116pt of top chrome and a 58pt accessory bar.
  assert.equal(fit(758,429),365);
  assert.ok(fit(758,371)<=371-58);
  assert.ok(fit(758,758)<371);
  for(const [full,visible] of [[568,267],[653,328],[810,462]]){
    assert.ok(fit(full,visible)<=visible-58);
  }
});

// Exercise the page's recovery decisions without contacting the mailbox.
function recovery({guest=false,restore,owner,design}={}){
  const fields={},reads=[],writes=[],trees=[];
  const sandbox={
    URLSearchParams,location:{search:guest?'?tree=friend':''},main:{},visiting:guest,
    $:id=>fields[id]??={},service:{restore,code:()=>''},
    drawChoices(){},updateCount(){},paper(){},headings(){},hang(){},refresh(){},
    names:{},letters:{snow:[]},order:[],apply:tree=>trees.push(tree),
    vault:{
      enabled:true,
      async load(id){reads.push(id);return {owner,design}[id]},
      async save(id,value){writes.push([id,value])}
    }
  };
  const actions=runInNewContext(readFileSync(new URL('remember.js',import.meta.url),'utf8')+
    '\nmemory=vault;({enter,saveOwner,retry:()=>retryOwner})',sandbox);
  return {reads,writes,trees,...actions};
}
test('remembered code restores the current server tree, never a cached inbox',async()=>{
  const tree={theme:'blue',treeName:'updated',gifts:[]};
  const state=recovery({owner:{code:'DEMO26',theme:'pink'},restore:async code=>{
    assert.equal(code,'DEMO26');return tree;
  }});
  await state.enter();
  assert.deepEqual(state.trees,[tree]);
  assert.deepEqual(state.writes,[]);
});
test('a guest only opens the matching draft, never the private tree',async()=>{
  const state=recovery({guest:true});
  await state.enter();
  assert.deepEqual(state.reads,['draft/friend']);
  assert.deepEqual(state.trees,[]);
});
test('a failed recovery keeps the original record for retry',async()=>{
  let offline=true;
  const state=recovery({owner:{code:'DEMO26'},restore:async()=>{
    if(offline)throw Error('offline');
    return {theme:'pink'};
  }});
  await state.enter();
  assert.ok(state.retry());
  await state.saveOwner();
  assert.deepEqual(state.writes,[]);
  offline=false;
  await state.enter();
  assert.equal(state.retry(),false);
  assert.equal(state.trees.length,1);
});
test('unpublished local designs do not create a mailbox',async()=>{
  const state=recovery({design:{theme:'blue',treeName:'draft'}});
  await state.enter();
  assert.deepEqual(state.reads,['owner','design']);
  assert.equal(state.trees[0].treeName,'draft');
  assert.deepEqual(state.writes,[]);
});

test('WeChat public poster fits the host and encodes only the invitation',async()=>{
  const src=readFileSync(new URL('app.js',import.meta.url),'utf8');
  const calls=[],url='https://nira.social/christmas-2027?tree=SampleTree123456';
  const ctx={
    createLinearGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},drawImage(){}
  };
  const canvas={getContext:()=>ctx,toDataURL:()=> 'data:image/png;base64,ok'};
  const poster=runInNewContext(src.slice(src.indexOf('async function poster('),src.indexOf('const shareTree='))+';poster',{
    document:{createElement:()=>canvas,querySelector:()=>({})},
    $:()=>({cloneNode:()=>({setAttribute(){},querySelector:()=>({removeAttribute(){}})})}),
    XMLSerializer:class {serializeToString(){return ''}},Image:class {async decode(){}},
    theme:'nira',palettes:{nira:[]},treeName:'',gifts:[],slots:[],service:{preview:false},
    qrMatrix:value=>{calls.push(value);return [[1]]}
  });
  await poster(url);
  assert.deepEqual([canvas.width,canvas.height],[1080,1560]);
  assert.deepEqual(calls,[url]);
});

test('cards use native image gestures without dead download anchors',t=>{
  for(const page of [build(t),build(t,true)]){
    const html=page.split('<script>')[0];
    assert.doesNotMatch(html,/id="(?:saveCard|download)"|保存海报|保存卡片/);
    assert.match(html,/<img id="ownerCard"/);
    assert.match(html,/<img id="poster"/);
    assert.match(html,/<button[^>]*id="shareImage"[^>]*hidden/);
  }
});

test('public poster reuses work, invalidates visible changes, retries failures',async()=>{
  const source=readFileSync(new URL('app.js',import.meta.url),'utf8');
  let draws=0;
  const context={theme:'nira',treeName:'',gifts:[],slots:[1,2],poster:async()=>++draws};
  const render=runInNewContext(source.slice(source.indexOf('let prepared;'),source.indexOf('const shareTree='))+';publicPoster',context);
  const pending=render('tree1');
  assert.equal(pending,render('tree1'));
  assert.equal(await pending,1);
  context.treeName='树';
  assert.equal(await render('tree1'),2);
  context.theme='blue';
  assert.equal(await render('tree1'),3);
  context.gifts.push({gift:'box',message:'private'});
  assert.equal(await render('tree1'),4);
  context.gifts[0].message='private update';
  assert.equal(await render('tree1'),4);
  assert.equal(await render('tree2'),5);
  context.poster=async()=>{throw Error('failed')};
  await assert.rejects(render('tree3'));
  context.poster=async()=>++draws;
  assert.equal(await render('tree3'),6);
});
