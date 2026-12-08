import test from 'node:test';
import assert from 'node:assert/strict';
import { movementDelta } from '../src/movement.js';
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
test('forward and right follow the camera at north', () => {
  const forward = movementDelta(1, 0, 0, 4, 1); close(forward.x, 0); close(forward.z, -4);
  const right = movementDelta(0, 1, 0, 4, 1); close(right.x, 4); close(right.z, 0);
});
test('turning the camera turns movement and preserves right', () => {
  const forward = movementDelta(1, 0, -Math.PI / 2, 4, 1); close(forward.x, 4); close(forward.z, 0);
  const right = movementDelta(0, 1, -Math.PI / 2, 4, 1); close(right.x, 0); close(right.z, 4);
});
test('diagonal input is normalized but partial joystick input is preserved', () => {
  const diagonal = movementDelta(1, 1, 0, 4, 1); close(Math.hypot(diagonal.x, diagonal.z), 4);
  const partial = movementDelta(.5, 0, 0, 4, 1); close(partial.z, -2);
});
