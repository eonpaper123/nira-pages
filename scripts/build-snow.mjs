import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8').replace(/\r\n/g,'\n');
// Drop standalone implementation notes from the inline bundle, keeping license blocks.
const snow=p=>{
  const source=read('scripts/snow/'+p);
  if(!p.endsWith('.js'))return source;
  const js=source.replace(/^[ \t]*\/\/[^\n]*\n/gm,'');
  // Keep indentation in files that can contain multiline string literals.
  return /\x60|\\\n/.test(js)?js:js.replace(/^[ \t]+/gm,'');
};
const legacy=read('docs/christmas-2026/winter.js');
// Retain the existing invitation QR encoder, its license, and server-side gift IDs.
const fragment=(start,end)=>{
  const i=legacy.indexOf(start),j=legacy.indexOf(end,i);
  assert.ok(i>=0 && j>i,'Legacy source changed: '+start);
  return legacy.slice(i,j);
};
const inventory=fragment('const collections =','/* NIRA_INLINE_ART */');
const qr=fragment('/*! QRCode for JavaScript',';(()=>{"use strict";const e={classic:{night:')+';';
export function buildTree(directory,preview=false){
  const scene=snow('scene.js').replace('/* STUDIO_IDLE */',snow('idle.json').trim());
  // The small static SVG uses every third point. The live canvas keeps the full outline.
  const firstFrame=runInNewContext(scene+'\nscene(6)');
  const app=[inventory,qr,preview?snow('preview.js'):read('scripts/christmas/tree-service.js'),
    read('scripts/christmas/invitation.js'),
    '(()=>{"use strict";',scene,
    snow('ornaments.js'),snow('gestures.js'),snow('studio.js'),snow('motion.js'),snow('card.js'),snow('memory.js'),snow('remember.js'),snow('app.js'),'})();'].join('\n');
  assert.doesNotMatch(app,/<\/script/i);
  const hash=createHash('sha256').update(app).digest('base64');
  const policy="default-src 'none'; script-src 'sha256-"+hash+"'; style-src 'unsafe-inline'; img-src data:; connect-src "+
    (preview?"'none'":"https://nira.social")+"; base-uri 'none'; form-action 'none'";
  const page=snow('page.html').replace('<!--CSP-->',`<meta http-equiv="Content-Security-Policy" content="${policy}">`)
    .replace('<!--TREE-->',()=>firstFrame).replace('<!--WORDMARK-->',snow('wordmark.svg')).replace('/* STYLE */',snow('style.css')).replace('/* APP */',()=>app);
  assert.ok(Buffer.byteLength(page)<160000);
  mkdirSync(directory,{recursive:true});
  writeFileSync(resolve(directory,preview?'preview.html':'tree.html'),page);
  console.log(preview?'preview.html':'tree.html',Buffer.byteLength(page),'bytes');
}
if(process.argv[1]===fileURLToPath(import.meta.url))buildTree(resolve(root,'dist/christmas'),process.argv.includes('--preview'));
