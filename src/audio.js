// One audio graph for the whole application. Music/ambience stream through media
// elements; short effects are decoded once and played through bounded Web Audio voices.
const BASE = '/assets/audio/';
export const EFFECTS = {
  uiClick:['ui/click_0.ogg'], uiHover:['ui/hover_0.ogg'], uiOpen:['ui/open_0.ogg'],
  uiClose:['ui/close_0.ogg'], uiTab:['ui/tab_0.ogg'], uiToggle:['ui/toggle_0.ogg'], uiConfirm:['ui/confirm_0.ogg'],
  rifle:['foley/rifle_shot_1.ogg','foley/rifle_shot_2.ogg'], pistol:['gunshot_cc0.ogg'],
  impact:['impact_wall_cc0.ogg'], hit:['foley/hit_marker.ogg'], dry:['foley/dry_click.ogg'],
  reloadOut:['foley/reload_mag_out.ogg'], reloadIn:['foley/reload_mag_in.ogg'], reloadBolt:['foley/reload_bolt.ogg'],
  equip:['foley/equip_0.ogg','foley/equip_1.ogg'], jump:['foley/jump.ogg'], land:['foley/land.ogg'],
  concrete:[1,2,3].map(i=>`step_concrete_${i}.ogg`), grass:['000','001','002'].map(i=>`steps/grass_${i}.ogg`),
};
export const TRACKS = {
  menu:{file:'music/captains_log.ogg',category:'music'},
  field:{file:'music/safe_space.ogg',category:'music'},
  coast:{file:'afk-music.ogg',category:'music'},
  wind:{file:'amb_wind_loop.ogg',category:'ambience'},
  sea:{file:'amb_sea_loop.ogg',category:'ambience'},
  birds:{file:'birds.ogg',category:'ambience'},
};
export const audioTarget = (scene, coast, mission) => {
  if(scene==='menu')return {menu:.22};
  if(scene==='pause')return {field:.035,wind:.025};
  const music=scene==='afk'?'coast':mission?'menu':coast?'coast':'field';
  return {[music]:scene==='afk'?.18:.13,wind:.11,sea:coast?.12:.035,birds:coast?.025:.06};
};
export class AudioSystem {
  constructor(settings) {
    this.settings=settings;this.scene='menu';this.coast=false;this.missionUntil=0;
    this.extension=document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') ? '.ogg' : '.mp3';
    this.ctx=null;this.tracks=new Map();this.buffers=new Map();this.decoded=new Map();this.voices=new Set();this.previous={};this.token=0;this.lastTime=0;
    this.unlock= this.unlock.bind(this);
    document.addEventListener('pointerdown',this.unlock,{capture:true});document.addEventListener('keydown',this.unlock,{capture:true});
  }
  unlock() {
    if(!this.ctx){
      const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
      try {
        this.ctx=new Context();this.master=this.ctx.createGain();this.limiter=this.ctx.createDynamicsCompressor();
        this.limiter.threshold.value=-8;this.limiter.knee.value=10;this.limiter.ratio.value=12;this.limiter.attack.value=.003;this.limiter.release.value=.22;
        this.master.connect(this.limiter);this.limiter.connect(this.ctx.destination);this.buses={};
        for(const category of ['music','sfx','ambience','ui','voice']){const bus=this.ctx.createGain();bus.connect(this.master);this.buses[category]=bus;}
        this.setVolume();this.ensureTargets();
        // Small one-shots are loaded ahead of use; music is streamed only when selected.
        for(const paths of Object.values(EFFECTS))for(const path of paths)this.load(path).catch(()=>{});
        this.lastTime=performance.now();this.frame=requestAnimationFrame(t=>this.tick(t));
      } catch(error){console.warn('Audio indisponible',error);this.ctx=null;return;}
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    for(const track of this.tracks.values())track.blocked=false;
    this.ensureTargets();
  }
  setVolume() {
    if(!this.ctx)return;const t=this.ctx.currentTime;
    const smooth=(param,value)=>{param.cancelScheduledValues(t);param.setValueAtTime(param.value,t);param.linearRampToValueAtTime(value,t+.04);};
    smooth(this.master.gain,this.settings.listeningMusic?0:this.settings.volume);
    for(const [bus,key] of [['music','musicVolume'],['sfx','sfxVolume'],['ambience','ambienceVolume'],['ui','uiVolume'],['voice','voiceVolume']])smooth(this.buses[bus].gain,this.settings[key]);
  }
  setScene(scene){if(this.scene!==scene){this.scene=scene;this.token++;if(scene==='pause'||scene==='menu'||scene==='afk')this.stopEffects();}this.ensureTargets();}
  setZone(coast){if(this.coast!==coast){this.coast=coast;this.ensureTargets();}}
  mission(){this.missionUntil=performance.now()+12000;this.ensureTargets();}
  ensureTargets(){
    if(!this.ctx)return;
    const targets=audioTarget(this.scene,this.coast,performance.now()<this.missionUntil);
    for(const [name,track] of this.tracks)track.target=targets[name]||0;
    for(const [name,level] of Object.entries(targets)){
      let track=this.tracks.get(name);if(!track){const def=TRACKS[name],el=new Audio(BASE+this.format(def.file));el.loop=true;el.preload='none';const source=this.ctx.createMediaElementSource(el),gain=this.ctx.createGain();gain.gain.value=0;source.connect(gain);gain.connect(this.buses[def.category]);track={el,source,gain,level:0,target:level,blocked:false,starting:false};this.tracks.set(name,track);el.addEventListener('error',()=>{if(!track.fallback && this.extension==='.ogg'){track.fallback=true;track.blocked=false;el.src=BASE+def.file.replace(/\.ogg$/,'.mp3');if(track.target>0)el.play().catch(()=>{track.blocked=true;});}});}track.target=level;
      if(track.el.paused&&!track.starting&&!track.blocked){track.starting=true;track.el.play().catch(()=>{track.blocked=true;}).finally(()=>{track.starting=false;});}
    }
  }
  tick(now){
    if(!this.ctx)return;const dt=Math.min(.25,Math.max(0,(now-this.lastTime)/1000));this.lastTime=now;
    if(this.missionUntil&&now>=this.missionUntil){this.missionUntil=0;this.ensureTargets();}
    for(const track of this.tracks.values()){
      track.level+=(track.target-track.level)*(1-Math.exp(-dt*1.2));track.gain.gain.value=track.level;
      if(track.target===0&&track.level<.0005){track.level=0;if(!track.el.paused)track.el.pause();}
    }
    this.frame=requestAnimationFrame(t=>this.tick(t));
  }
  format(path){return this.extension==='.mp3'?path.replace(/\.ogg$/,'.mp3'):path;}
  load(path){
    const decode=filename=>fetch(BASE+filename).then(r=>{if(!r.ok)throw Error(`Audio ${r.status}: ${filename}`);return r.arrayBuffer();}).then(data=>this.ctx.decodeAudioData(data));
    if(!this.buffers.has(path))this.buffers.set(path,decode(this.format(path)).catch(e=>{if(this.extension==='.ogg')return decode(path.replace(/\.ogg$/,'.mp3'));throw e;}).then(buffer=>{this.decoded.set(path,buffer);return buffer;}).catch(e=>{this.buffers.delete(path);throw e;}));
    return this.buffers.get(path);
  }
  async prepareShots(maxWaitMs=8000){
    if(!this.ctx)return;
    const paths=[...EFFECTS.rifle,...EFFECTS.pistol];
    let timer;
    const results=await Promise.race([
      Promise.allSettled(paths.map(path=>this.load(path))),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(null),maxWaitMs);}),
    ]);
    clearTimeout(timer);
    if(!results){console.warn('Chargement des sons de tir trop long ; la mission démarre sans attendre.');return;}
    results.forEach((result,i)=>{if(result.status==='rejected')console.warn('Son de tir indisponible',paths[i],result.reason);});
  }
  play(name,{category='sfx',gain=.35,position=null,rate=1}={}){
    if(!this.ctx || this.ctx.state!=='running' || !EFFECTS[name])return;
    const entries=EFFECTS[name];let index=Math.floor(Math.random()*entries.length);if(entries.length>1&&index===this.previous[name])index=(index+1)%entries.length;this.previous[name]=index;
    const path=entries[index],buffer=this.decoded.get(path);
    // A cached gunshot starts in this same event turn, before raycasts/render work.
    if(buffer){this.startVoice(buffer,{category,gain,position,rate});return;}
    // Never play a delayed gunshot for an event that has already happened.
    if(name==='rifle'||name==='pistol'){
      this.load(path).catch(e=>console.warn('Son de tir indisponible',e));
      const fallback=entries.find(candidate=>this.decoded.has(candidate));
      if(fallback){this.previous[name]=entries.indexOf(fallback);this.startVoice(this.decoded.get(fallback),{category,gain,position,rate});}
      return;
    }
    const token=this.token,started=performance.now();
    this.load(path).then(value=>{if(token===this.token && performance.now()-started<=400 && (category!=='sfx'||this.scene==='game'))this.startVoice(value,{category,gain,position,rate});}).catch(e=>console.warn('Son indisponible',e));
  }
  startVoice(buffer,{category,gain,position,rate}){
    if(!this.ctx || this.ctx.state!=='running' || (category==='sfx'&&this.scene!=='game'))return;
    if(this.voices.size>=20){const oldest=this.voices.values().next().value;this.voices.delete(oldest);try{oldest.stop();}catch{}}
    const source=this.ctx.createBufferSource(),volume=this.ctx.createGain();source.buffer=buffer;source.playbackRate.value=rate;volume.gain.value=Math.min(1,Math.max(0,gain));source.connect(volume);
    if(position){const p=this.ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=3;p.maxDistance=100;p.rolloffFactor=1.2;if(p.positionX){p.positionX.value=position.x;p.positionY.value=position.y;p.positionZ.value=position.z;}else p.setPosition(position.x,position.y,position.z);volume.connect(p);p.connect(this.buses[category]);source.onended=()=>{this.voices.delete(source);source.disconnect();volume.disconnect();p.disconnect();};}
    else {volume.connect(this.buses[category]);source.onended=()=>{this.voices.delete(source);source.disconnect();volume.disconnect();};}
    this.voices.add(source);source.start();
  }
  stopEffects(){for(const source of this.voices){try{source.stop();}catch{}}this.voices.clear();}
  setListener(camera){
    if(!this.ctx)return;camera.updateWorldMatrix(true,false);
    const e=camera.matrixWorld.elements, l=this.ctx.listener;
    const set=(p,v)=>{if(p)p.value=v;};
    if(l.positionX){set(l.positionX,e[12]);set(l.positionY,e[13]);set(l.positionZ,e[14]);set(l.forwardX,-e[8]);set(l.forwardY,-e[9]);set(l.forwardZ,-e[10]);set(l.upX,e[4]);set(l.upY,e[5]);set(l.upZ,e[6]);}
    else {l.setPosition(e[12],e[13],e[14]);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6]);}
  }
}
