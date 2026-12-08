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
  return {status:'valid',value};
}
export function readSave(storage) {
  try {return parseSave(storage.getItem('blackops-save'));}
  catch {return {status:'unavailable',value:null};}
}
