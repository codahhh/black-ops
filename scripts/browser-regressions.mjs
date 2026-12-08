// Optional end-to-end regression suite. Start Vite first and set CHROMIUM_PATH
// to a local Chromium executable; no browser binaries are downloaded by npm.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const url=process.env.AUDIT_URL||'http://localhost:5175/';
const executablePath=process.env.CHROMIUM_PATH;
if(!executablePath)throw Error('Définissez CHROMIUM_PATH vers un exécutable Chromium local.');
const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const oldSave={x:118,z:-40,yaw:0,stage:2,harbourVisited:true,equipment:{current:1,slots:[{ammo:7,reserve:11},{ammo:3,reserve:9}]}};
async function pageWithSave(context,save){const p=await context.newPage();await p.goto(url);await p.evaluate(s=>{localStorage.setItem('blackops-settings',JSON.stringify({quality:'low',renderScale:.5}));localStorage.setItem('blackops-save',JSON.stringify(s));},save);await p.reload();return p;}
async function exposeGame(p){await p.evaluate(async()=>{const t=await(await fetch('/src/main.js')).text();const match=t.match(/import { Game } from "([^"]+)/);if(!match)throw Error('Ce test nécessite le serveur Vite de développement.');const {Game}=await import(match[1]);const start=Game.prototype.start;Game.prototype.start=function(){window.testGame=this;return start.call(this);};});}
async function start(p,mobile=false){await exposeGame(p);await p.locator('#continue')[mobile?'tap':'click']();await p.locator('#loading').waitFor({state:'hidden',timeout:90000});}
try {
  {
    const c=await browser.newContext({viewport:{width:800,height:600}}),p=await pageWithSave(c,oldSave);
    p.on('dialog',d=>d.accept());await p.route('**/assets/models/fp-rifle.glb',r=>r.abort());await p.locator('#new-game').click();await p.locator('#deploy').click();await p.locator('#menu').waitFor({state:'visible',timeout:90000});
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('blackops-save'))),oldSave);console.log('OK: échec de chargement sans perte de sauvegarde');await c.close();
  }
  {
    const c=await browser.newContext({viewport:{width:800,height:600}}),bad={x:3,z:9,stage:'bad'},p=await pageWithSave(c,bad);
    assert(await p.locator('#continue').isDisabled());assert.match(await p.locator('#save-warning').innerText(),/illisible/);p.on('dialog',d=>d.dismiss());await p.locator('#new-game').click();assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('blackops-save'))),bad);console.log('OK: sauvegarde corrompue conservée et signalée');await c.close();
  }
  {
    const c=await browser.newContext({viewport:{width:800,height:600}}),p=await pageWithSave(c,{x:0,z:13,stage:0,extra:'conservé'});await start(p);
    await p.evaluate(()=>{testGame.lastSave=performance.now();testGame.equipment.fire();});await p.reload({waitUntil:'domcontentloaded'});const save=await p.evaluate(()=>JSON.parse(localStorage.getItem('blackops-save')));assert.equal(save.equipment.slots[0].ammo,29);assert.equal(save.extra,'conservé');console.log('OK: sauvegarde lors du rechargement immédiat');await c.close();
  }
  {
    const c=await browser.newContext({viewport:{width:800,height:600}}),p=await pageWithSave(c,{x:0,z:13});await start(p);await p.waitForFunction(()=>testGame.nature!==null,null,{timeout:90000});
    for(const [q,fog,trees,chunks] of [['high',285,true,25],['medium',285,false,9],['low',190,false,9]]){const v=await p.evaluate(q=>{testGame.settings.quality=q;testGame.applySettings({rebuild:true});return {fog:testGame.scene.fog.far,trees:testGame.nature[0].getObjectByProperty('isMesh',true).castShadow,chunks:testGame.chunks.size};},q);assert.deepEqual(v,{fog,trees,chunks});}console.log('OK: changements de qualité et chunks');await c.close();
  }
  {
    const c=await browser.newContext({viewport:{width:800,height:600}}),p=await pageWithSave(c,{x:-7,z:-5,stage:0});await start(p);
    await p.keyboard.down('KeyW');await p.waitForFunction(()=>testGame.pos.z < -5.8,null,{timeout:30000});await p.waitForTimeout(1200);await p.keyboard.up('KeyW');assert(await p.evaluate(()=>testGame.pos.z>=-5.901));await p.keyboard.press('KeyE');assert.equal(await p.evaluate(()=>testGame.stage),1);
    // Legacy saves could already be inside the table: walking out must work.
    await p.evaluate(()=>{testGame.pos.x=-7;testGame.pos.z=-7;});await p.keyboard.down('KeyS');await p.waitForFunction(()=>testGame.pos.z>-5.8,null,{timeout:30000});await p.keyboard.up('KeyS');console.log('OK: collision radio, interaction et sortie d’une ancienne position');await c.close();
  }
  {
    const c=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),p=await pageWithSave(c,{x:0,z:13});await start(p,true);
    await p.evaluate(()=>document.querySelector('#joystick').addEventListener('pointerdown',e=>window.joyPointer=e.pointerId));const rect=await p.locator('#joystick').boundingBox(),cdp=await c.newCDPSession(p);const point=(x,y)=>({x:rect.x+rect.width*x,y:rect.y+rect.height*y});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(.8,.3)]});await p.waitForFunction(()=>window.joyPointer!=null);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(.81,.31)]});assert(await p.evaluate(()=>Math.hypot(testGame.joy.x,testGame.joy.y)>.5));
    await p.evaluate(()=>document.querySelector('#joystick').releasePointerCapture(window.joyPointer));await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(.79,.29)]});await p.waitForFunction(()=>testGame.joy.x===0&&testGame.joy.y===0);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});console.log('OK: perte de capture tactile sans déplacement bloqué');await c.close();
  }
  {
    const c=await browser.newContext({viewport:{width:800,height:600}}),p=await pageWithSave(c,{x:0,z:13});await p.route('**/tree_small_02.glb',r=>r.abort());await start(p);await p.waitForFunction(()=>testGame.nature!==null,null,{timeout:90000});assert.deepEqual(await p.evaluate(()=>testGame.nature.map(Boolean)),[false,true,true,true]);console.log('OK: échec partiel des décors sans perte des autres ressources');await c.close();
  }
} finally {await browser.close();}
