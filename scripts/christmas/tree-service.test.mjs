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
  assert.ok(valid && api.owned && api.saved && api.code().replaceAll("-","") === legacy);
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
  assert.ok(api.code()===short && !api.saved);
  api.confirm();
  active = dummy();
  await Promise.all([api.read(),api.read()]);
  const recovered = service(backend);
  await recovered.restore(" "+short.toLowerCase()+" ");
  assert.ok(creates===1 && restores===2 && recovered.owned && recovered.saved);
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
