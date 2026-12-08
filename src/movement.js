/** Horizontal world-space movement. At yaw 0, forward points north (-Z). */
export function movementDelta(forward, side, yaw, speed, dt) {
  const length = Math.hypot(forward, side);
  if (length > 1) { forward /= length; side /= length; }
  return {
    x: (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed * dt,
    z: (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed * dt,
  };
}
