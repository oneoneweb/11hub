/* Dependency-free verification of the manifest, cache scope, and worker event logic.
   This simulates the browser APIs; it does not replace Android install testing. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.resolve(__dirname,'..');
const read = f => fs.readFileSync(path.join(base,f),'utf8');
const manifest=JSON.parse(read('manifest.webmanifest'));
const scope='https://example.github.io/11hub/';
assert.equal(new URL(manifest.start_url,scope).href,scope);
assert.equal(manifest.display,'standalone');
for(const i of manifest.icons){const b=fs.readFileSync(path.join(base,i.src));assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`,i.sizes);}
const handlers={}, stored=new Map(); let claimed=false, deleted=[];
const cache={addAll:async reqs=>{for(const r of reqs){assert(r.url.startsWith(scope));const f=r.url.slice(scope.length)||'index.html';assert(fs.existsSync(path.join(base,f)),f);stored.set(r.url,`static:${f}`);}},match:async u=>stored.get(u)};
const self={registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn,clients:{claim:async()=>{claimed=true;}}};
const caches={open:async()=>cache,keys:async()=>[`11hub-shell:${scope}:old`,'unrelated'],delete:async key=>deleted.push(key)};
vm.runInNewContext(read('sw.js'),{self,caches,URL,Request,Set,fetch:async()=>{throw Error('Unexpected network');}});
(async()=>{
  let promise; handlers.install({waitUntil:p=>promise=p});await promise;
  assert.equal(stored.size,13);
  handlers.activate({waitUntil:p=>promise=p});await promise;assert(claimed);assert.deepEqual(deleted,[`11hub-shell:${scope}:old`]);
  const handle=(url,method='GET')=>{let p;handlers.fetch({request:{url,method},respondWith:v=>p=v});return p;};
  assert.equal(await handle(scope),'static:index.html');
  assert.equal(await handle(scope+'js/app.js'),'static:js/app.js');
  assert.equal(handle(scope+'11hub-data.json'),undefined);
  assert.equal(handle(scope+'?secret=demo'),undefined);
  assert.equal(handle('https://other.example/'),undefined);
  assert.equal(handle(scope,'POST'),undefined);
  assert(read('js/config.js').includes('showBrandAfterLogin: false'));
  assert(read('js/app.js').includes('if (C.showBrandAfterLogin) sidebar.append(U.brand())'));
  console.log('PASS: manifest, icon dimensions, project-path cache, offline shell simulation, cache cleanup, vault exclusion, hidden dashboard brand configuration');
})().catch(e=>{console.error(e);process.exitCode=1;});
