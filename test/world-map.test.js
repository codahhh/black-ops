import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, discoveredPlaces, discoverNear, destinationFromSave, missionTarget } from '../src/world-map.js';
import { RADIO, LOOKOUT } from '../src/environment.js';
import { HARBOUR } from '../src/harbour.js';

test('map mission markers share the playable targets',()=>{
  for(const [stage,point] of [[0,RADIO],[1,LOOKOUT],[2,HARBOUR]]) {const p=PLACES.find(p=>p.id===missionTarget(stage));assert.equal(p.x,point.x);assert.equal(p.z,point.z);}
});
test('legacy progression migrates and exploration is progressive',()=>{
  const set=discoveredPlaces(['not-a-place'],0,false);assert.deepEqual([...set],['base']);assert.equal(discoverNear(set,HARBOUR.x,HARBOUR.z),true);assert(set.has('harbour'));assert.equal(discoverNear(set,HARBOUR.x,HARBOUR.z),false);
  const old=discoveredPlaces(null,2,true);assert(old.has('radio')&&old.has('lookout')&&old.has('harbour'));
  assert.equal(destinationFromSave('radio'),'radio');assert.equal(destinationFromSave('unknown'),null);
});
