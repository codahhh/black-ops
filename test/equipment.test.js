import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentState } from '../src/equipment-state.js';
test('shooting spends ammunition and respects cooldown', () => {
  const state = new EquipmentState(); assert.equal(state.fire(), true); assert.equal(state.slot.ammo,29); assert.equal(state.fire(),false); state.update(.2); assert.equal(state.fire(),true); assert.equal(state.slot.ammo,28);
});
test('reload transfers only available reserve after the delay', () => {
  const state = new EquipmentState({ slots:[{ammo:2,reserve:3}] }); assert.equal(state.reload(),true); assert.equal(state.fire(),false); state.update(1); assert.equal(state.slot.ammo,2); state.update(1); assert.equal(state.slot.ammo,5); assert.equal(state.slot.reserve,0); assert.equal(state.reload(),false);
});
test('switch cancels reload without creating ammo and both slots persist', () => {
  const state = new EquipmentState(); state.fire(); state.reload(); state.switch(1); state.update(3); assert.equal(state.slots[0].ammo,29); assert.equal(state.slots[0].reserve,120); state.fire(); const loaded = new EquipmentState(state.serialize()); assert.equal(loaded.current,1); assert.equal(loaded.slot.ammo,11);
});

test('automatic setting is restricted to the carbine and preserved on switch', () => {
  const state = new EquipmentState(); assert.equal(state.spec.automatic,true); state.switch(1); assert.equal(state.spec.automatic,false); state.switch(0); assert.equal(state.spec.automatic,true);
});
