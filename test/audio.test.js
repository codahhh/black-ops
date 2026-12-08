import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EFFECTS, TRACKS, audioTarget } from '../src/audio.js';
import { normalizeSettings } from '../src/settings.js';

test('every audio manifest entry exists and is an Ogg file',()=>{
  const files=[...Object.values(EFFECTS).flat(),...Object.values(TRACKS).map(t=>t.file)];
  for(const file of new Set(files)){assert.equal(readFileSync(new URL('../public/assets/audio/'+file,import.meta.url)).subarray(0,4).toString(),'OggS',file);const mp3=readFileSync(new URL('../public/assets/audio/'+file.replace(/\.ogg$/,'.mp3'),import.meta.url));assert.ok(mp3.length>100, file+' MP3');}
});
test('music scenes select tracks from real game conditions',()=>{
  assert.ok(audioTarget('menu',false,false).menu>0);
  assert.ok(audioTarget('game',false,false).field>0);
  assert.ok(audioTarget('game',true,false).coast>0);
  assert.ok(audioTarget('game',false,true).menu>0);
  assert.ok(audioTarget('afk',false,false).coast>0);
  assert.ok(audioTarget('game',true,false).sea>audioTarget('game',false,false).sea);
});
test('audio volumes migrate, clamp and remain independent',()=>{
  const s=normalizeSettings({volume:.4,musicVolume:0,sfxVolume:2,ambienceVolume:-1,uiVolume:.3});
  assert.equal(s.volume,.4);assert.equal(s.musicVolume,0);assert.equal(s.sfxVolume,1);assert.equal(s.ambienceVolume,0);assert.equal(s.uiVolume,.3);assert.equal(s.voiceVolume,1);
  assert.equal(normalizeSettings({volume:.5}).musicVolume,.7);
});
