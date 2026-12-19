import {readFileSync, writeFileSync, mkdirSync} from "node:fs";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(resolve(root, path), "utf8").replace(/\r\n/g, "\n");
const source = name => read("docs/christmas-2026/" + name);
const sha = (s, fmt="hex") => createHash("sha256").update(s).digest(fmt);
import {buildTree} from "./build-snow.mjs";
if (process.argv[3] !== "reserve") {
  buildTree(resolve(process.argv[2] || "dist"));
  process.exit(0);
}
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
const reserve = process.argv[3] === "reserve";
const page = reserve ? read("docs/christmas-reserve/index.html") : source("index.html");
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
for (const [,name] of app.matchAll(/:\s*"([\w-]+\.(?:webp|png|svg|jpg))"/g)) assert.ok(art[name],name);
app = replaceExactly(app,"/* NIRA_INLINE_ART */",read("scripts/christmas/art.js"));
app = replaceExactly(app,"/* NIRA_TREE_SERVICE */",read("scripts/christmas/tree-service.js"));
app = replaceExactly(app,"/* NIRA_INVITATION */",read("scripts/christmas/invitation.js"));
if (reserve) {
  const landing = "if (!location.hash && !new URLSearchParams(location.search).has('tree')) location.replace('#reserve');";
  app = landing + "\n" + app + "\n" + read("scripts/christmas/booking.js");
}
app += "\nwatchArtwork(" + Object.keys(art).length + ");\n";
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
let html = replaceExactly(page, "/* NIRA_STYLE */",source("winter.css"));
html = replaceExactly(html,"<!--NIRA_RETRY-->",script(retry));
assert.equal(html.split("<!--NIRA_APP-->").length,2);
html = html.split("<!--NIRA_APP-->")[0] + script(app) + "\n";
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
const file = reserve ? "reserve.html" : "tree.html";
const output = resolve(process.argv[2] || "dist", file);
mkdirSync(dirname(output), {recursive:true});
writeFileSync(output,html);
console.log(file, "first", first, "total", Buffer.byteLength(html), "assets", keys.length);
