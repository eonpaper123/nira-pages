import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {copyFileSync, cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import assert from "node:assert/strict";

const root=fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
// Old printed QR redirects have already been published and do not participate
// in a normal release. Regenerate them only for an explicit compatibility build.
const legacy=process.argv.includes("--legacy");
const targets=["dist/site","dist/christmas"];
if (legacy) targets.push("dist/legacy");
for (const dir of targets) {
  rmSync(dir,{recursive:true,force:true});
  mkdirSync(dir,{recursive:true});
}
function inspect(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    const path=dir+"/"+entry.name;
    if (entry.isFile() && (path==="docs/.nojekyll" || entry.name===".DS_Store")) continue;
    assert.ok(!entry.name.startsWith(".") && !entry.isSymbolicLink(), "Hidden or linked file: "+path);
    if (entry.isDirectory()) inspect(path);
    else assert.ok(entry.isFile(),"Unknown file: "+path);
  }
}
inspect("docs");
for (const entry of ["tree","reserve"]) {
  execFileSync(process.execPath,["scripts/build-christmas.mjs","dist/christmas",entry],{stdio:"inherit"});
}
const slugs = readdirSync("docs",{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(e=>e.name).sort();

function legacyRedirect(slug) {
  // Printed QR codes cannot change. Their old location only forwards public identifiers.
  const christmas = slug === "christmas-2026" || slug === "christmas-reserve";
  const url = "https://nira.social/" + (slug === "christmas-2026" ? "christmas-2027" : "p/"+slug);
  return [
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">',
    '<title>前往 Nira</title></head><body><a id="go" href="'+url+'">打开 Nira 官网</a>',
    '<script>const link=document.getElementById("go"),u=new URL(link.href),q=new URLSearchParams(location.search);',
    christmas ? 'if(/^[A-Za-z0-9_-]{16}$/.test(q.get("tree")||"")) u.searchParams.set("tree",q.get("tree"));' : "",
    'if(/^(?:[A-Za-z0-9]{6}|[a-fA-F0-9]{32})$/.test(q.get("invite_code")||"")) u.searchParams.set("invite_code",q.get("invite_code"));',
    'link.href=u.href;if(top===window) location.replace(u.href);</script></body></html>\n'
  ].join("\n");
}
for (const slug of slugs) {
  assert.ok(slug.length<=64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),"Invalid page name: "+slug);
  const src="docs/"+slug, dst="dist/site/"+slug;
  mkdirSync(dst,{recursive:true});
  if (slug==="christmas-2026" || slug==="christmas-reserve")
    copyFileSync(resolve("dist/christmas",slug==="christmas-2026"?"tree.html":"reserve.html"),dst+"/index.html");
  else cpSync(src,dst,{recursive:true,filter:path=>!path.endsWith("/.DS_Store")});
  assert.ok(readFileSync(dst+"/index.html","utf8").trim(),slug+" has no index.html");
  if (legacy) {
    mkdirSync("dist/legacy/"+slug,{recursive:true});
    writeFileSync("dist/legacy/"+slug+"/index.html",legacyRedirect(slug));
  }
}
if (legacy) copyFileSync("docs/404.html","dist/legacy/404.html");
console.log("Built Nira pages:",slugs.join(", "));
