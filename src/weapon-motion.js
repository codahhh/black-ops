// Animation curves are independent of rendering, so timings can be tested.
export const clamp01 = value => Math.max(0, Math.min(1, value));
const smooth = value => { const t=clamp01(value); return t*t*(3-2*t); };
export function reloadPose(progress) {
  const t=clamp01(progress);
  // Lower, hold while the magazine changes, then return to a stable ready position.
  const lower=smooth(t/.18)*(1-smooth((t-.76)/.24));
  const magazine=smooth((t-.17)/.17)*(1-smooth((t-.56)/.18));
  return {lower, magazine};
}
export function damp(current, target, rate, dt) {
  return current+(target-current)*(1-Math.exp(-rate*Math.max(0,dt)));
}
