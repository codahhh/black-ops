export const DEFAULT_SETTINGS = Object.freeze({ quality:'medium', sensitivity:1, renderScale:1, volume:.65, musicVolume:.7, sfxVolume:.8, ambienceVolume:.7, uiVolume:.6, voiceVolume:1, listeningMusic:false, cameraMotion:true, fov:68 });
const finite=(value,fallback,min,max)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
export function normalizeSettings(input={}) {
  input=input && typeof input==='object'?input:{};
  return {
    quality:['low','medium','high'].includes(input.quality)?input.quality:DEFAULT_SETTINGS.quality,
    sensitivity:finite(input.sensitivity,1,.5,2),renderScale:finite(input.renderScale,1,.5,1),
    volume:finite(input.volume,.65,0,1),musicVolume:finite(input.musicVolume,.7,0,1),sfxVolume:finite(input.sfxVolume,.8,0,1),ambienceVolume:finite(input.ambienceVolume,.7,0,1),uiVolume:finite(input.uiVolume,.6,0,1),voiceVolume:finite(input.voiceVolume,1,0,1),listeningMusic:typeof input.listeningMusic==='boolean'?input.listeningMusic:false,cameraMotion:typeof input.cameraMotion==='boolean'?input.cameraMotion:true,
    fov:finite(input.fov,68,55,85),
  };
}
export function pixelRatio(settings,devicePixelRatio,coarse) {
  const cap=coarse?1:settings.quality==='high'?1.75:1.25;
  return Math.max(.5,Math.min(devicePixelRatio||1,cap)*settings.renderScale);
}
