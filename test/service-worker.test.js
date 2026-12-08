import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
function loadSW(caches,fetch=()=>{throw Error('unexpected fetch')}) {
  const listeners={};const self={location:{origin:'https://example.test'},addEventListener:(name,fn)=>listeners[name]=fn,clients:{claim:()=>Promise.resolve()}};
  vm.runInNewContext(readFileSync(new URL('../public/sw.js',import.meta.url),'utf8'),{self,location:self.location,caches,fetch,URL,console});return listeners;
}
test('service worker activation deletes only previous BLACK OPS caches',async()=>{
  const deleted=[];const listeners=loadSW({keys:async()=>['blackops-v19','blackops-v23','blackops-v24','other-app'],delete:async key=>deleted.push(key)});let wait;listeners.activate({waitUntil:p=>wait=p});await wait;assert.deepEqual(deleted,['blackops-v19','blackops-v23']);
});
test('fetch consults this version cache only and awaits writes',async()=>{
  const request={method:'GET',url:'https://example.test/item'}, put=[];const cache={match:async()=>null,put:async(...args)=>put.push(args)},response={ok:true,clone(){return 'copy'}};
  const listeners=loadSW({open:async key=>{assert.equal(key,'blackops-v24');return cache}},async()=>response);
  let result;listeners.fetch({request,respondWith:p=>result=p});assert.equal(await result,response);assert.equal(put.length,1);assert.equal(put[0][1],'copy');
});
