import test from 'node:test';
import assert from 'node:assert/strict';
import { reloadPose, damp } from '../src/weapon-motion.js';
test('reload pose starts and ends at rest, and moves the magazine mid cycle',()=>{
  assert.deepEqual(reloadPose(0),{lower:0,magazine:0});assert.deepEqual(reloadPose(1),{lower:0,magazine:0});assert.ok(reloadPose(.4).magazine>.9);assert.ok(reloadPose(.4).lower>.9);
});
test('exponential damping is frame-rate independent',()=>{
  assert.ok(Math.abs(damp(0,1,8,1)-damp(damp(0,1,8,.5),1,8,.5))<1e-10);
});
