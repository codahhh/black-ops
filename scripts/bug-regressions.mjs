// CHROMIUM_PATH=/path/to/chromium AUDIT_URL=http://localhost:5180/ node scripts/bug-regressions.mjs
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try {
 const c=await browser.newContext({viewport:{width:1000,height:700},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.AUDIT_URL||'http://localhost:5180/');await p.evaluate(()=>{localStorage.setItem('blackops-settings',JSON.stringify({quality:'low',renderScale:.5}));localStorage.setItem('blackops-save',JSON.stringify({x:0,z:13,stage:0}));});await p.reload();
 await p.evaluate(async()=>{const t=await(await fetch('/src/main.js')).text(),{Game}=await import(t.match(/import { Game } from "([^"]+)/)[1]),start=Game.prototype.start;Game.prototype.start=function(){window.testGame=this;return start.call(this)};});
 await p.locator('#continue').tap();await p.locator('#loading').waitFor({state:'hidden',timeout:90000});const cdp=await c.newCDPSession(p);
 const fr=await p.locator('#touch-fire').boundingBox(),finger={x:fr.x+fr.width/2,y:fr.y+fr.height/2,id:11};await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});assert(await p.evaluate(()=>testGame.equipment.held));
 await p.evaluate(()=>window.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true})));const fireAfterMouse=await p.evaluate(()=>testGame.equipment.held);
 await p.evaluate(()=>{if(!testGame.equipment.held)testGame.equipment.press();document.dispatchEvent(new Event('pointerlockchange'));});const fireAfterUnlock=await p.evaluate(()=>testGame.equipment.held);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.locator('#pause').tap();await p.locator('#pause-overlay [data-panel="map"]').tap();const canvas=p.locator('#survey');await canvas.scrollIntoViewIfNeeded();const r=await canvas.boundingBox();const first={x:r.x+r.width*.3,y:r.y+r.height*.5,id:21},second={x:r.x+r.width*.7,y:r.y+r.height*.5,id:22};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[first]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[first,second]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[second]});const before=await canvas.evaluate(el=>el.toDataURL());await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...first,x:first.x+60}]});const after=await canvas.evaluate(el=>el.toDataURL());await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 console.log({fireAfterMouse,fireAfterUnlock,mapMovesAfterSecondRelease:before!==after});
 assert(fireAfterMouse,'unrelated mouseup must not release touch fire');assert(fireAfterUnlock,'pointer lock event must not release touch fire');assert.notEqual(before,after,'first pointer must keep map drag after second finger ends');assert.deepEqual(errors,[]);
 await c.close();
 const c2=await browser.newContext({viewport:{width:800,height:600}}),q=await c2.newPage();await q.goto(process.env.AUDIT_URL||'http://localhost:5180/');
 const damaged={x:0,z:13,equipment:{slots:[{ammo:'0',reserve:2}]},future:'keep'};await q.evaluate(value=>localStorage.setItem('blackops-save',JSON.stringify(value)),damaged);await q.reload();assert(await q.locator('#continue').isDisabled());assert.match(await q.locator('#save-warning').innerText(),/illisible/);assert.deepEqual(await q.evaluate(()=>JSON.parse(localStorage.getItem('blackops-save'))),damaged);console.log('OK: malformed equipment blocks continue without overwriting save');await c2.close();
}finally{await browser.close();}
