export const EQUIPMENT = [
  { name: 'CARABINE S-01', capacity: 30, reserve: 120, reloadTime: 1.8, interval: .13, automatic: true },
  { name: 'PISTOLET P-09', capacity: 12, reserve: 48, reloadTime: 1.4, interval: .24, automatic: false },
];

export class EquipmentState {
  constructor(saved) {
    this.current = saved?.current === 1 ? 1 : 0;
    this.slots = EQUIPMENT.map((spec, i) => ({
      ammo: Number.isInteger(saved?.slots?.[i]?.ammo) ? Math.max(0, Math.min(spec.capacity, saved.slots[i].ammo)) : spec.capacity,
      reserve: Number.isInteger(saved?.slots?.[i]?.reserve) ? Math.max(0, Math.min(spec.reserve, saved.slots[i].reserve)) : spec.reserve,
    }));
    this.cooldown = 0; this.reloadRemaining = 0;
  }
  get spec() { return EQUIPMENT[this.current]; }
  get slot() { return this.slots[this.current]; }
  fire() {
    if (this.cooldown > 0 || this.reloadRemaining > 0 || this.slot.ammo <= 0) return false;
    this.slot.ammo--; this.cooldown = this.spec.interval; return true;
  }
  reload() {
    if (this.reloadRemaining > 0 || this.slot.ammo >= this.spec.capacity || this.slot.reserve <= 0) return false;
    this.reloadRemaining = this.spec.reloadTime; return true;
  }
  switch(index) {
    if (index !== 0 && index !== 1) return false;
    if (index === this.current) return false;
    this.current = index; this.reloadRemaining = 0; this.cooldown = 0; return true;
  }
  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.reloadRemaining > 0) {
      this.reloadRemaining = Math.max(0, this.reloadRemaining - dt);
      if (this.reloadRemaining === 0) {
        const count = Math.min(this.spec.capacity - this.slot.ammo, this.slot.reserve);
        this.slot.ammo += count; this.slot.reserve -= count;
      }
    }
  }
  serialize() { return { current: this.current, slots: this.slots.map(({ammo, reserve}) => ({ammo, reserve})) }; }
}
