import { clamp01, damp } from './weapon-motion.js';

// Camera-space offsets, in metres/radians. This controller contains no renderer or
// weapon state, so it can be exercised independently and used by either rig.
export class ViewmodelMotion {
  constructor(yaw = 0, pitch = 0) {
    this.yaw = yaw; this.pitch = pitch; this.phase = 0; this.time = 0;
    this.move = 0; this.sprint = 0; this.crouch = 0; this.air = 0;
    this.lookX = 0; this.lookY = 0; this.impulse = 0; this.interaction = 0;
  }
  jump() { this.impulse = -.035; }
  land() { this.impulse = .065; }
  interact() { this.interaction = 1; }
  update(dt, { moving = 0, sprint = false, crouch = false, grounded = true, yaw = this.yaw, pitch = this.pitch, motion = true } = {}) {
    dt = Math.max(0, Math.min(.1, dt));
    // Wrap yaw to avoid a sudden jerk at a 360-degree crossing.
    const dyaw = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw));
    const dpitch = pitch - this.pitch; this.yaw = yaw; this.pitch = pitch;
    const lookX = motion ? Math.max(-.045, Math.min(.045, -dyaw * 1.4)) : 0;
    const lookY = motion ? Math.max(-.035, Math.min(.035, dpitch * 1.2)) : 0;
    // Look delta is accumulated then decayed, which also works with intermittent pointer events.
    this.lookX = damp(Math.max(-.045, Math.min(.045, this.lookX + lookX)), 0, 9, dt);
    this.lookY = damp(Math.max(-.035, Math.min(.035, this.lookY + lookY)), 0, 9, dt);
    this.move = damp(this.move, clamp01(moving), 9, dt);
    this.sprint = damp(this.sprint, sprint && moving > .1 && grounded ? 1 : 0, 8, dt);
    this.crouch = damp(this.crouch, crouch ? 1 : 0, 9, dt);
    this.air = damp(this.air, grounded ? 0 : 1, 8, dt);
    this.impulse = damp(this.impulse, 0, 7, dt);
    this.interaction = damp(this.interaction, 0, 5, dt);
    this.phase += dt * (7 + 3 * this.sprint) * this.move;
    this.time += dt;
    const bob = motion ? this.move * (1 + .8 * this.sprint) : 0;
    const breathe = motion ? Math.sin(this.time * 1.4) : 0;
    return {
      x: Math.sin(this.phase) * .009 * bob + this.lookX + .018 * this.sprint,
      y: Math.cos(this.phase * 2) * .006 * bob + breathe * .002 - this.sprint * .035 - this.crouch * .012 + this.impulse - this.interaction * .035,
      z: this.air * .015 + this.interaction * .025,
      pitch: this.lookY - this.sprint * .09 - this.air * .025 - this.impulse * .65 - this.interaction * .09,
      yaw: -this.lookX * .7 + this.sprint * .06,
      roll: Math.sin(this.phase) * .012 * bob - this.lookX * .5 + this.sprint * .09 + this.interaction * .07,
    };
  }
}

// A holster/equip cycle; swap takes place at the lowest point.
export const SWITCH_DURATION = .42;
export function switchPose(remaining) {
  return Math.sin(Math.PI * clamp01(remaining / SWITCH_DURATION));
}
