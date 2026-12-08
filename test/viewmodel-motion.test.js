import test from 'node:test';
import assert from 'node:assert/strict';
import { ViewmodelMotion, SWITCH_DURATION, switchPose } from '../src/viewmodel-motion.js';

test('holster transition begins and ends at rest with a midpoint swap', () => {
  assert.ok(Math.abs(switchPose(SWITCH_DURATION)) < 1e-10);
  assert.equal(switchPose(0), 0);
  assert.equal(switchPose(SWITCH_DURATION / 2), 1);
});
test('sprint, crouch and airborne states blend and settle back to idle', () => {
  const m = new ViewmodelMotion();
  let p; for(let i=0;i<120;i++) p=m.update(1/60,{moving:1,sprint:true,crouch:true,grounded:false,motion:false});
  assert.ok(m.move>.99 && m.crouch>.99 && m.air>.99);
  // Sprint is not held while airborne.
  assert.ok(m.sprint<.01); assert.ok(p.y<0);
  for(let i=0;i<120;i++) m.update(1/60,{moving:1,sprint:true,grounded:true,motion:false});
  assert.ok(m.sprint>.99);
  for(let i=0;i<180;i++) m.update(1/60,{motion:false});
  assert.ok(m.move<.001 && m.sprint<.001 && m.air<.001 && m.crouch<.001);
});
test('jump, land, interaction and look inertia decay without discontinuities at yaw wrap',()=>{
  const m = new ViewmodelMotion(Math.PI-.01,0);
  m.jump(); assert.ok(m.impulse<0); m.land(); assert.ok(m.impulse>0);m.interact();
  const p=m.update(1/60,{yaw:-Math.PI+.01,pitch:0});assert.ok(Math.abs(p.x)<.05);assert.ok(m.interaction>0);
  for(let i=0;i<180;i++)m.update(1/60,{yaw:-Math.PI+.01,motion:false});
  assert.ok(Math.abs(m.lookX)<.001 && m.interaction<.001 && m.impulse<.001);
});
