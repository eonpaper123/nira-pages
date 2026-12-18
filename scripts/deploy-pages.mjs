import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync,readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {setTimeout as pause} from "node:timers/promises";
import assert from "node:assert/strict";

process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const target = "https://nira.social/api/pages/deploy";
const revision = execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
const dry = process.argv.includes("--check");
const blocks = new Map(), files=[];
const types=/\.(html|css|js|mjs|json|webmanifest|txt|svg|ico|jpe?g|png|gif|webp|avif|mp4|webm|mp3|wav|ogg|m4a|woff2?|ttf|otf|wasm)$/i;

function packageDir(dir) {
  for (const entry of readdirSync("dist/site/"+dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)) {
    const path=dir+entry.name;
    assert.ok(!entry.name.startsWith(".") && !entry.isSymbolicLink() && !/[\\?%#\x00-\x1f\x7f]/.test(entry.name)
      && path.length<=384,"Invalid path: "+path);
    if (entry.isDirectory()) {packageDir(path+"/"); continue}
    assert.ok(entry.isFile() && types.test(path),"Unsupported public file: "+path);
    const bytes=readFileSync("dist/site/"+path);
    assert.ok(bytes.length>0,"Empty file: "+path);
    if (/\.(html|css|m?js)$/i.test(path)) {
      const content=bytes.toString("utf8");
      assert.ok(!/(?:github\.io|githubusercontent\.com|cdn\.jsdelivr\.net|unpkg\.com)(?:\/|\\|["'])/i.test(content),
        "Package dependencies in the page folder: "+path);
    }
    const parts=[];
    const boundary=Buffer.from("acceptArt(document.currentScript)</script>\n");
    const first=path.endsWith(".html") ? bytes.indexOf(boundary) : -1;
    const prefix=first<0 ? 256*1024 : Math.min(first+boundary.length,3*1024*1024);
    for (let i=0;i<bytes.length;) {
      const length=i===0 && path.endsWith(".html") ? prefix : 3*1024*1024;
      const block=bytes.subarray(i,i+length);
      const hash=createHash("sha256").update(block).digest("hex");
      parts.push({hash,bytes:block.length});
      blocks.set(hash,block);
      i+=block.length;
    }
    files.push({path,parts});
  }
}
packageDir("");
assert.ok(files.length<=1024 && files.reduce((n,f)=>n+f.parts.length,0)<=2048);
assert.ok(files.flatMap(f=>f.parts).reduce((n,p)=>n+p.bytes,0)<=256*1024*1024);
for (const slug of ["hello","welcome","christmas-2026","christmas-reserve"])
  assert.ok(files.some(file=>file.path===slug+"/index.html"));
console.log(files.length,"files,",blocks.size,"unique blocks");

let token="",validUntil=0;
async function identity() {
  if (token && Date.now()<validUntil) return token;
  const url=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set("audience",target);
  const res=await fetch(url,{headers:{authorization:"Bearer "+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},
    redirect:"error",signal:AbortSignal.timeout(15000)});
  if (!res.ok) throw Error("GitHub did not provide a job identity");
  token=(await res.json()).value;
  if (!token) throw Error("Missing job identity");
  validUntil=Date.now()+150000;
  return token;
}
async function send(label,body) {
  const binary=Buffer.isBuffer(body);
  for (let attempt=0;attempt<3;attempt++) {
    const proof=await identity();
    let result;
    try {
      result=await fetch(target,{
        method:binary?"PUT":"POST",redirect:"error",signal:AbortSignal.timeout(62000),
        headers:{authorization:"Bearer "+proof,"x-nira-revision":revision,
          "content-type":binary?"application/octet-stream":"application/json"},
        body:binary?body:JSON.stringify(body),
      });
    } catch { /* Safe to retry the same content address. */ }
    if (result?.ok) return result.json();
    if (attempt===2 || (result && result.status<500 && result.status!==429))
      throw Error(label+" failed: "+(result?.status || "network error"));
    await pause(1500*(attempt+1));
  }
}
async function deploy() {
  if (!process.env.GITHUB_ACTIONS || process.env.GITHUB_REF!=="refs/heads/main" ||
      process.env.GITHUB_REPOSITORY!=="eonpaper123/nira-pages" || process.env.GITHUB_SHA!==revision)
    throw Error("Deploy only the signed checkout of main");
  await send("Prepare",{action:"prepare"});
  console.log("Publisher accepted the signed release");
  const pending=Array.from(blocks.entries());
  while (pending.length) {
    await Promise.all(pending.splice(0,4).map(async ([hash,bytes])=>{
      const stored=await send("Upload",bytes);
      if (stored.hash!==hash || stored.bytes!==bytes.length) throw Error("Version integrity check failed");
    }));
  }
  console.log("Uploaded and verified the release");
  const active=await send("Activation",{action:"activate",files});
  if (active.revision!==revision) throw Error("This revision did not become current");
  console.log("Active on nira.social",revision);
}
if (!dry) {
  try { await deploy() }
  catch (error) {
    const safe=/^(?:Prepare|Upload|Activation) failed: (?:\d+|network error)$|^(?:Deploy only the signed checkout of main|This revision did not become current|GitHub did not provide a job identity|Version integrity check failed|Missing job identity)$/;
    console.error(safe.test(error.message)?error.message:"Unable to publish this release.");
    process.exitCode=1;
  }
}
