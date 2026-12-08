import test from 'node:test';import assert from 'node:assert/strict';
import {boxBlocks,circleBlocks} from '../src/collision.js';
test('box blocks entry but a saved player can escape an overlap',()=>{
  const b={minX:-1,maxX:1,minZ:-1,maxZ:1};
  assert(boxBlocks(b,0,{x:0,z:2},{x:0,z:.9}));
  assert(boxBlocks(b,0,{x:0,z:.6},{x:0,z:.5}));
  assert.equal(boxBlocks(b,0,{x:0,z:.6},{x:0,z:.7}),false);
  assert.equal(boxBlocks(b,0,{x:0,z:.9},{x:0,z:1.2}),false);
});
test('circle blocks entry and allows outward escape',()=>{
  const c={x:0,z:0,r:1};assert(circleBlocks(c,0,{x:2,z:0},{x:.9,z:0}));assert(circleBlocks(c,0,{x:.7,z:0},{x:.6,z:0}));assert.equal(circleBlocks(c,0,{x:.7,z:0},{x:.8,z:0}),false);
});
