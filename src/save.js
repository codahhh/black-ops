import { EQUIPMENT } from './equipment-state.js';

// Validate only fields needed to safely resume. Older saves may omit newer
// fields; never silently replace an unreadable save with default progression.
export function parseSave(raw) {
  if (raw === null) return {status:'empty',value:null};
  let value;
  try {value=JSON.parse(raw);} catch {return {status:'invalid',value:null};}
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {status:'invalid',value:null};
  if (value.stage !== undefined && (!Number.isInteger(value.stage) || value.stage < 0 || value.stage > 2)) return {status:'invalid',value:null};
  for (const key of ['x','z','yaw']) if (value[key] !== undefined && (!Number.isFinite(value[key]) || Math.abs(value[key]) > 1e9)) return {status:'invalid',value:null};
  if (value.harbourVisited !== undefined && typeof value.harbourVisited !== 'boolean') return {status:'invalid',value:null};
  // A malformed ammunition field must not be interpreted as a full default loadout.
  // Omitted fields are allowed for older partial saves; unknown future fields survive.
  if (value.equipment !== undefined) {
    const equipment=value.equipment;
    if (!equipment || typeof equipment!=='object' || Array.isArray(equipment)) return {status:'invalid',value:null};
    if (equipment.current !== undefined && equipment.current !== 0 && equipment.current !== 1) return {status:'invalid',value:null};
    if (equipment.slots !== undefined) {
      if (!Array.isArray(equipment.slots)) return {status:'invalid',value:null};
      for (let i=0;i<Math.min(equipment.slots.length,EQUIPMENT.length);i++) {
        const slot=equipment.slots[i],spec=EQUIPMENT[i];
        if (!slot || typeof slot!=='object' || Array.isArray(slot)) return {status:'invalid',value:null};
        for (const [key,max] of [['ammo',spec.capacity],['reserve',spec.reserve]]) {
          if (slot[key] !== undefined && (!Number.isInteger(slot[key]) || slot[key]<0 || slot[key]>max)) return {status:'invalid',value:null};
        }
      }
    }
  }
  return {status:'valid',value};
}
export function readSave(storage) {
  try {return parseSave(storage.getItem('blackops-save'));}
  catch {return {status:'unavailable',value:null};}
}
