import test from 'node:test';
import assert from 'node:assert/strict';
import {AudioSystem} from '../src/audio.js';
function system(){const audio=Object.create(AudioSystem.prototype);Object.assign(audio,{ctx:{state:'running'},scene:'game',previous:{},decoded:new Map(),token:0});return audio;}
test('cached shots are started synchronously once, not queued',()=>{const a=system(),buffer={};a.decoded.set('gunshot_cc0.ogg',buffer);let calls=0;a.startVoice=(b)=>{calls++;assert.equal(b,buffer)};a.play('pistol');assert.equal(calls,1);});
test('uncached shot is loaded but never played late',async()=>{const a=system();let finish;a.load=()=>new Promise(r=>finish=r);let calls=0;a.startVoice=()=>calls++;a.play('pistol');finish({});await new Promise(r=>setImmediate(r));assert.equal(calls,0);});
test('master mute leaves category and master volume settings intact',()=>{let ramps=[];const param=()=>({value:1,cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(v){ramps.push(v)}});const a=system();a.ctx.currentTime=0;a.master={gain:param()};a.buses=Object.fromEntries(['music','sfx','ambience','ui','voice'].map(k=>[k,{gain:param()}]));a.settings={listeningMusic:true,volume:.8,musicVolume:.6,sfxVolume:.7,ambienceVolume:.5,uiVolume:.4,voiceVolume:1};a.setVolume();assert.deepEqual(ramps,[0,.6,.7,.5,.4,1]);assert.equal(a.settings.volume,.8);});
test('shot preparation waits for all usable buffers even if one fails',async()=>{
  const a=system(),promises=[];a.load=path=>new Promise((resolve,reject)=>promises.push({path,resolve,reject}));
  const old=console.warn;console.warn=()=>{};try {let done=false;const ready=a.prepareShots().then(()=>done=true);promises[0].reject(Error('broken'));await new Promise(r=>setImmediate(r));assert.equal(done,false);promises.slice(1).forEach(p=>p.resolve({}));await ready;assert.equal(done,true);} finally {console.warn=old;}
});
test('a stalled shot download cannot block the game indefinitely',async()=>{
  const a=system();a.load=()=>new Promise(()=>{});const old=console.warn;let warning=false;console.warn=()=>warning=true;try{await a.prepareShots(5);assert.equal(warning,true);}finally{console.warn=old;}
});
test('an available rifle variant plays synchronously when the selected variant is missing',()=>{
  const a=system(),buffer={};a.decoded.set('foley/rifle_shot_1.ogg',buffer);a.previous.rifle=0;a.load=()=>new Promise(()=>{});let calls=0;a.startVoice=b=>{assert.equal(b,buffer);calls++;};const random=Math.random;Math.random=()=>0;try{a.play('rifle');assert.equal(calls,1);}finally{Math.random=random;}
});
