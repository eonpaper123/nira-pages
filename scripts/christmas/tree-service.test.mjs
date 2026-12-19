import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomBytes,webcrypto} from "node:crypto";
import vm from "node:vm";

const script = readFileSync(new URL("tree-service.js",import.meta.url),"utf8");
const root = "https://nira.social/api/christmas/";
const dummy = () => "m1." + randomBytes(68).toString("base64url");
const tree = {id:"FakePublicTree01",theme:"classic",treeName:"demo",owner:true,gifts:[]};
const ok = data => Response.json(data);
function service(mock, search="") {
  const window = {};
  vm.runInNewContext(script,{window,location:{search},URLSearchParams,crypto:webcrypto,TextEncoder,
    AbortController,setTimeout,clearTimeout,fetch:(url,opts)=>{
      assert.ok(url.startsWith(root) && !url.includes("?"));
      assert.equal(opts.credentials,"omit");
      assert.equal(opts.cache,"no-store");
      return mock(url.slice(root.length),opts);
    }});
  return window.TreeService;
}

test("the original 20-character credential continues to work, including grouped lowercase input",async()=>{
  const legacy = Array.from(randomBytes(20),n=>"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[n%32]).join("");
  const expected = createHash("sha256").update("nira-christmas-2026/"+legacy).digest("hex");
  let valid = false;
  const api = service((path,opts)=>{
    valid = path==="post/trees" && opts.method==="GET" && opts.headers.Authorization==="Bearer "+expected;
    return ok(tree);
  });
  await api.restore(legacy.toLowerCase().match(/.{4}/g).join("-"));
  assert.ok(valid && api.owned && api.code().replaceAll("-","") === legacy);
  assert.ok(api.invitation()==="https://nira.social/christmas-2027?tree="+tree.id);
});

test("new owner code, session renewal, and restore do not enter the public URL",async()=>{
  let active=dummy(), creates=0,restores=0;
  const short = Array.from(randomBytes(6),(n,i)=>i%2?"23456789"[n%8]:"ABCDEFGH"[n%8]).join("");
  const backend = (path,opts)=>{
    if (path==="mailbox") {
      const data=JSON.parse(opts.body);
      if (data.action==="create") {creates++;return ok({code:short,token:active})}
      if (data.action==="restore" && data.code===short) {restores++;return ok({token:active})}
    }
    if (opts.headers.Authorization!=="Bearer "+active) return Response.json({error:"expired"},{status:401});
    return ok(tree);
  };
  const api = service(backend);
  assert.ok(!api.code());
  await api.publish("classic","demo");
  assert.ok(api.code()===short && api.owned);
  assert.equal(api.invitation(),"https://nira.social/christmas-2027?tree="+tree.id);
  active = dummy();
  await Promise.all([api.read(),api.read()]);
  const recovered = service(backend);
  await recovered.restore(" "+short.toLowerCase()+" ");
  assert.ok(creates===1 && restores===2 && recovered.owned);
  assert.ok(recovered.invitation()==="https://nira.social/christmas-2027?tree="+tree.id);
  assert.ok(!recovered.invitation().includes(short));
});

test("public visitor reads with one network retry and cannot access the owner code",async()=>{
  let calls = 0;
  const visitor = service((path,opts)=>{
    calls++;
    if (calls===1) throw Error("network");
    assert.equal(path,"post/trees/"+tree.id);
    assert.equal(opts.method,"GET");
    return ok({...tree,owner:false});
  },"?tree="+tree.id);
  const result = await visitor.read();
  assert.ok(calls===2 && !result.owner && !visitor.code() && !visitor.owned);
  await assert.rejects(visitor.restore("not a private code"));
  await assert.rejects(visitor.publish("classic"));
  assert.throws(()=>visitor.invitation());
  assert.equal(calls,2);
});

test("closing an invitation never lets a second owner replace the pending credential", async () => {
  const randomCode = () => Array.from(randomBytes(6),(n,i)=>i%2?"23456789"[n%8]:"ABCDEFGH"[n%8]).join("");
  for (const first of ["create","restore"]) {
    const identity = randomCode();
    let resume, requests = 0;
    const pending = new Promise(resolve=>{resume=resolve});
    const api = service(async (path,opts) => {
      if (path==="mailbox") {
        ++requests;
        assert.equal(JSON.parse(opts.body).action, first);
        await pending;
        return ok({token:dummy(),...(first==="create"?{code:identity}:{})});
      }
      return ok(tree);
    });
    const operation = first==="create" ? api.publish("classic","demo") : api.restore(identity);
    await assert.rejects(api.restore(randomCode()),/正在确认/);
    await assert.rejects(api.publish("classic","demo"),/正在确认/);
    resume();
    await operation;
    assert.ok(requests===1 && api.owned && api.code()===identity);
  }
});

// Exercise the handoff independently of a particular browser's native menu.
function invitationPage() {
  const source = readFileSync(new URL("invitation.js",import.meta.url),"utf8");
  let now = 1000, count = 0;
  const messages = [];
  const window = new EventTarget(), document = new EventTarget();
  const sheet = new EventTarget(), poster = new EventTarget();
  const elements = {sheet, betaDecline:{}, betaBook:{},
    betaInvite:{showModal(){++count},close(){}}};
  document.getElementById = id => elements[id];
  window.parent = {postMessage:(...args)=>messages.push(args)};
  poster.naturalWidth = 1080;
  const navigator = {userAgent:"MicroMessenger",maxTouchPoints:5};
  const hostGesture = vm.runInNewContext(source+"\ninstallReturnInvite(poster,()=>true);",
    {window, document, navigator, poster, Date:{now:()=>now}});
  function emit(target,type,props={}) {
    const event = Object.assign(new Event(type,{cancelable:true}),props);
    if(target===document && type==="touchstart") Object.defineProperty(event,"target",{value:poster});
    assert.ok(target.dispatchEvent(event),"native interaction was intercepted");
  }
  const visibility = hidden => {document.hidden=hidden;emit(document,"visibilitychange")};
  return {
    elements, messages, hostGesture, count:()=>count, delay:ms=>{now+=ms},
    hold(ms=550,end="touchend") {
      emit(document,"touchstart",{touches:[{clientX:4,clientY:6}]});
      now+=ms;
      if(end==="scroll") emit(poster,"touchmove",{touches:[{clientX:4,clientY:63}]});
      emit(poster,end==="scroll"?"touchend":end);
    },
    visibility, cycle(){visibility(true);visibility(false)},
    windowEvent:type=>emit(window,type),
    close:()=>emit(sheet,"close"),
  };
}

test("return invitation waits for a hold and departure and respects a refusal",()=>{
  const p=invitationPage();
  p.cycle();
  p.hold(80);p.cycle();
  p.hold(520,"scroll");p.cycle();
  p.hold(510,"touchcancel");p.delay(25000);p.cycle();
  p.hold();p.close();p.cycle();
  p.hold();p.visibility(true);
  assert.equal(p.count(),0);
  p.visibility(false);p.windowEvent("pageshow");
  assert.equal(p.count(),1);
  p.elements.betaDecline.onclick();
  p.hold();p.cycle();
  assert.equal(p.count(),1);
  assert.deepEqual(p.messages,[]);
});

test("only an explicit seat request opens the official booking form",()=>{
  const p=invitationPage();
  p.hold();p.windowEvent("pagehide");p.windowEvent("pageshow");
  assert.equal(p.count(),1);
  assert.deepEqual(p.messages,[]);
  p.elements.betaBook.onclick();
  assert.deepEqual(p.messages,[["nira:reserve","https://nira.social"]]);
});

test("a momentary focus change does not count as leaving for the WeChat picker",()=>{
  const p=invitationPage();
  p.hold();p.windowEvent("blur");p.delay(100);p.windowEvent("focus");
  assert.equal(p.count(),0);
  p.hold();p.windowEvent("blur");p.delay(2500);p.windowEvent("focus");
  assert.equal(p.count(),1);
});

test("the host document can surface the public image without losing the return invitation",()=>{
  const p=invitationPage();
  const signal=p.hostGesture;
  signal("down");p.delay(80);signal("up");signal("away");signal("back");
  signal("down");p.delay(550);signal("reset");signal("up");signal("away");signal("back");
  assert.equal(p.count(),0);
  signal("down");p.delay(550);signal("menu");signal("cancel");signal("away");
  assert.equal(p.count(),0);
  signal("back");p.cycle();signal("pageshow");
  assert.equal(p.count(),1);
  assert.deepEqual(p.messages,[]);
});

test("unnamed tree creation does not patch an empty server name",async()=>{
  for (const treeName of [null,undefined,""]) {
    const calls=[];
    const api=service((path,opts)=>{
      calls.push(opts.method+" "+path);
      if(path==="mailbox")return ok({token:dummy(),code:"DEMA2T"});
      return ok({...tree,treeName});
    });
    await api.publish("classic","");
    assert.deepEqual(calls,["POST mailbox","POST post/trees"]);
    await api.publish("classic","更新");
    assert.equal(calls[2],"PATCH post/trees/"+tree.id);
  }
});
