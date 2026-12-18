import {readFileSync, writeFileSync, mkdirSync} from "node:fs";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(resolve(root, path), "utf8").replace(/\r\n/g, "\n");
const source = name => read("docs/christmas-2026/" + name);
const sha = (s, fmt="hex") => createHash("sha256").update(s).digest(fmt);
const art = {};
for (let i=1; i<=7; i++) {
  const pack = source("gifts-" + i + ".js");
  Object.assign(art, JSON.parse(pack.slice(pack.indexOf("{},")+3, pack.lastIndexOf("}")+1)));
}
for (const theme of ["classic", "nira", "pink", "blue"]) {
  art[theme + "-treeMotion.webp"] = [1, 2].map(i => {
    const data = source(theme + "-" + i + ".js");
    return data.slice(data.indexOf(']="')+3, data.lastIndexOf('"'));
  }).join("");
}
assert.ok(Object.keys(art).length >= 160);
for (const [key, url] of Object.entries(art)) {
  assert.match(url, /^data:image\/(jpeg|png|webp|svg\+xml);base64,[a-zA-Z0-9+/]+=*$/, key);
}
const page = source("index.html");
const reserve = read("docs/christmas-reserve/index.html");
const tags = new Set();
function script(code) {
  assert.doesNotMatch(code, /<\/script/i);
  tags.add("'sha256-" + sha(code,"base64") + "'");
  return "<script>" + code + "</script>";
}
function replaceExactly(s, old, value) {
  assert.equal(s.split(old).length, 2, "Expected one match for " + old.slice(0,80));
  return s.replace(old, () => value);
}
let app = source("winter.js");
const apiStart = app.indexOf("window.TreeService=");
const apiEnd = app.indexOf('(()=>{"use strict";const e=e=>document.getElementById', apiStart);
assert.ok(apiStart > 0 && apiEnd > apiStart);
app = app.slice(0,apiStart) + read("scripts/christmas/tree-service.js") + "\n" + app.slice(apiEnd);
app = app.slice(0,app.indexOf("document.querySelectorAll('[data-art]')")) +
  read("scripts/christmas/art.js") + "\n" + app.slice(app.indexOf("window.NIRA_CONFIG="));
app = app.replace("const illustrations=window.niraArt;", "").replace(/illustrations\["([^"]+)"\]/g, (_,key) => {
  assert.ok(art[key], key);
  return JSON.stringify(key);
});
for (const [a,b] of [
  ['if(e.getAttribute("src")!==t)e.src=t','bindArt(e,t)'],
  ['t.src=artwork[c.theme][e]', 'bindArt(t,artwork[c.theme][e])'],
  ['g.src=artwork[c.theme][e.gift]', 'bindArt(g,artwork[c.theme][e.gift])'],
  ['e("chosenGift").src=artwork[c.theme][c.gift]', 'bindArt(e("chosenGift"),artwork[c.theme][c.gift])'],
  ['n.src=artwork[c.theme][e.mail]', 'bindArt(n,artwork[c.theme][e.mail])'],
  ['e("closedMail").src=artwork[c.theme][t.mail]', 'bindArt(e("closedMail"),artwork[c.theme][t.mail])'],
  ['e("closedMail").src=artwork[c.theme][u.mail+"-open"]', 'bindArt(e("closedMail"),artwork[c.theme][u.mail+"-open"])'],
  ['const n=i("img",t);n.alt="";n.src=e;return n','const n=i("img",t);n.alt="";bindArt(n,e);return n'],
  ['function r(e){return new Promise(((t,n)=>{const o=new Image;o.crossOrigin','async function r(e){e=await waitArt(e);return new Promise(((t,n)=>{const o=new Image;o.crossOrigin'],
  ['const o=document.getElementById("reserveTemplate");','await waitArt("reservation-template.jpg");const o=document.getElementById("reserveTemplate");']
]) app = replaceExactly(app, a, b);

const setup = reserve.slice(reserve.indexOf("function setupBooking()"),reserve.indexOf("\n  }",reserve.indexOf("function setupBooking()"))+4);
assert.ok(setup.includes("window.Reservation="));
const startup = [
  "if (new URLSearchParams(location.search).get('entry') === 'reserve') {",
  "  if (!location.hash && !new URLSearchParams(location.search).has('tree')) location.replace('#reserve');",
  "  document.querySelector('.ns-sub').textContent='点击下方按钮填写手机号和微信号。通过好友专属链接进入，邀请码会自动填入。';",
  "  document.getElementById('openBooking').firstChild.textContent='立即预约体验 ';",
  "}"
].join("\n");
app = startup + "\n" + app + "\nwatchArtwork(" + Object.keys(art).length + ");\nif (new URLSearchParams(location.search).get('entry')==='reserve') {\n" + setup + "\nsetupBooking();\n}";
const retry = [
  "(() => {",
  "const button = document.getElementById('retryAssets');",
  "button.onclick = () => location.reload();",
  "function showRetry() {",
  "  if (!document.getElementById('prepare')) return;",
  "  document.getElementById('loadText').textContent = '网络有点慢，可以重新加载。';",
  "  button.hidden = false;",
  "}",
  "window.addEventListener('error',showRetry,{once:true});",
  "setTimeout(showRetry,6000);",
  "})();"
].join("\n");
let html = page.slice(0,page.indexOf('<script src='))
  .replace("</style>", ".retry-art{position:fixed;z-index:999;right:12px;bottom:calc(75px + env(safe-area-inset-bottom));background:#fff4dc;color:#84261f;border:1px solid #d4b586;box-shadow:0 2px 8px #0004;border-radius:100px;font:600 13px system-ui;padding:10px 16px}</style>")
  .replace("输入种树时保存的 20 位私密收信码", "输入私密收信码")
  .replace("XXXX-XXXX-XXXX-XXXX-XXXX", "6 位字母和数字，旧 20 位码也可用")
  .replace(/<meta http-equiv="Content-Security-Policy".*?>/,"<!--CSP-->")
  .replace(/<script>[\s\S]*?<\/script>/,"")
  .replace(/<link .+>\n/g, "")
  .replace("<style>",() => '<link rel="icon" href="data:,">\n<style>\n' + source("winter.css") + "\n")
  .replace('<main id="app"', () => script(retry) + '\n<main id="app"');
html += script(app) + "\n";
assert.ok(Buffer.byteLength(html) < 215000, "The first interactive screen is too large");
const first = Buffer.byteLength(html);
const priority = ["shared-mark.svg","shared-trophy.svg","shared-tree.png","shared-cashBag.svg",
  "shared-cat.png","shared-snow.webp","shared-box.png","shared-star.png","shared-stocking.png",
  "pink-tree.png","blue-tree.png","nira-tree.png","shared-dream.png","shared-mooncat.webp"];
const keys = [...new Set([...priority,...Object.keys(art)])];
keys.sort((a,b) => order(a)-order(b));
function order(key) {
  if (key.includes("Motion.webp")) return 5;
  if (priority.includes(key)) return 0;
  if (key.startsWith("shared-")) return 1;
  if (key.startsWith("classic-")) return 2;
  return key.includes("template") ? 4 : 3;
}
let packet={}, bytes=0;
function flush() {
  if (!bytes) return;
  html += '<script type="application/json">' + JSON.stringify(packet) + '</script>' + script('acceptArt(document.currentScript)') + "\n";
  packet={};
  bytes=0;
}
for (const key of keys) {
  const data = art[key];
  if (bytes+data.length > 130000) flush();
  packet[key]=data;
  bytes+=data.length;
}
flush();
const policy = ["default-src 'none'", "script-src " + [...tags].join(" "), "style-src 'unsafe-inline'",
 "img-src data:", "connect-src https://nira.social",
 "base-uri 'none'","form-action 'none'"].join("; ");
html = html.replace("<!--CSP-->", '<meta http-equiv="Content-Security-Policy" content="' + policy + '">') + '</body></html>\n';
assert.doesNotMatch(html, /<script [^>]*src=|<link [^>]*href="https?:|github\.io|supabase\.co/i);
const file = "tree-" + sha(html).slice(0,12) + ".html";
const output = resolve(process.argv[2] || "dist", file);
mkdirSync(dirname(output), {recursive:true});
writeFileSync(output,html);
console.log(file, "first", first, "total", Buffer.byteLength(html), "assets", keys.length);
