import test from 'node:test';
import assert from 'node:assert/strict';
import { safeDistance } from '../src/cinematic.js';

test('camera sweep stops before walls and trunks but not clear space',()=>{
  const p={x:0,z:0};
  const wall={minX:2,maxX:3,minZ:-1,maxZ:1};
  assert.equal(safeDistance(p,0,1,5,[wall],[]),5);
  const hit=safeDistance(p,1,0,5,[wall],[]);
  assert.ok(hit>1 && hit<2);
  const tree=safeDistance(p,0,1,5,[],[{x:0,z:3,r:.4}]);
  assert.ok(tree>2 && tree<3);
});
