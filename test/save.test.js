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
test('malformed equipment does not silently refill ammunition',()=>{
  const bad=[{equipment:'broken'},{equipment:{current:7}},{equipment:{slots:'broken'}},{equipment:{slots:[{ammo:'0',reserve:1}]}},{equipment:{slots:[{ammo:31,reserve:0}]}},{equipment:{slots:[{ammo:0,reserve:-1}]}}];
  for(const value of bad)assert.equal(parseSave(JSON.stringify(value)).status,'invalid',JSON.stringify(value));
  for(const value of [{equipment:{slots:[{ammo:0,reserve:0}]}},{equipment:{current:1}},{equipment:{slots:[{ammo:3}]}}])assert.equal(parseSave(JSON.stringify(value)).status,'valid',JSON.stringify(value));
});
