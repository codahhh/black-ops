import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSave, readSave } from '../src/save.js';
test('legacy saves remain resumable without losing unrecognized fields',()=>{
  const old={x:1,z:13,extra:{future:true}};assert.deepEqual(parseSave(JSON.stringify(old)),{status:'valid',value:old});
  assert.equal(parseSave(null).status,'empty');
});
test('broken saves are rejected rather than converted into fresh progression',()=>{
  for(const raw of ['{','null','[]','"bad"',JSON.stringify({stage:'bad'}),JSON.stringify({stage:null}),JSON.stringify({stage:4}),JSON.stringify({x:'bad'}),JSON.stringify({x:1e300})])assert.equal(parseSave(raw).status,'invalid',raw);
  assert.equal(readSave({getItem(){throw Error('denied')}}).status,'unavailable');
});
