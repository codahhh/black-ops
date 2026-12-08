import { RADIO, LOOKOUT, heightAt } from './environment.js';
import { HARBOUR, inHarbour, onCoastalRoad } from './harbour.js';

// Coordinates are shared with the playable world. The map is a local survey,
// not a claimed outline of an island that has not been built.
export const PLACES = Object.freeze([
  {id:'base',name:'Base avancée', x:0,z:0,description:'Point de départ et bâtiments de la base.', radius:28},
  {id:'radio',name:'Radio de commandement',...RADIO,description:'Premier objectif : établir le contact.', radius:18},
  {id:'range',name:'Stand de tir',x:0,z:-33,description:'Trois cibles utilisables pour l’entraînement.',radius:18},
  {id:'lookout',name:'Belvédère côtier',...LOOKOUT,description:'Deuxième objectif : observer la côte.',radius:20},
  {id:'harbour',name:'Port de Kallisti',...HARBOUR,description:'Troisième objectif : inspecter la balise du port.',radius:25},
]);
export function discoveredPlaces(saved, stage=0, harbourVisited=false) {
  const ids=new Set(Array.isArray(saved)?saved.filter(id=>PLACES.some(p=>p.id===id)):[]);
  ids.add('base'); if(stage>=1)ids.add('radio'); if(stage>=2)ids.add('lookout');if(harbourVisited)ids.add('harbour');return ids;
}
export function discoverNear(visited,x,z){let changed=false;for(const p of PLACES)if(!visited.has(p.id)&&Math.hypot(x-p.x,z-p.z)<=p.radius){visited.add(p.id);changed=true;}return changed;}
export function missionTarget(stage){return stage===0?'radio':stage===1?'lookout':'harbour';}
export function destinationFromSave(id){return PLACES.some(p=>p.id===id)?id:null;}

export function openWorldMap(container,game) {
  let scale=2.25, cx=game.pos.x, cz=game.pos.z, selected=null, drag=null, moved=false;
  const target=(game.stage===2&&game.harbourVisited)?null:missionTarget(game.stage);
  const visible=()=>PLACES.filter(p=>game.discovered.has(p.id)||p.id===target||p.id===game.destination);
  container.innerHTML=`<div class="eyebrow"><span></span> RECONNAISSANCE / CARTE LOCALE</div><h2>CARTE<span>.</span></h2><p>Relevé du terrain accessible. Glissez pour déplacer ; utilisez les boutons pour zoomer.</p><div class="survey-layout"><div><div class="survey-wrap"><canvas id="survey" width="720" height="420" aria-label="Carte interactive de la zone explorée"></canvas><div class="survey-zoom"><button id="map-plus" aria-label="Zoom avant">+</button><button id="map-minus" aria-label="Zoom arrière">−</button><button id="map-center">CENTRER</button></div></div><div class="survey-legend">▲ VOUS &nbsp; ◆ OBJECTIF &nbsp; ◉ LIEU VISITÉ &nbsp; ⌖ DESTINATION</div></div><aside><div id="survey-list" class="survey-list"></div><div id="survey-detail" class="survey-detail" aria-live="polite"></div></aside></div>`;
  const canvas=container.querySelector('#survey'),ctx=canvas.getContext('2d'),list=container.querySelector('#survey-list'),detail=container.querySelector('#survey-detail');
  const screen=(x,z)=>({x:canvas.width/2+(x-cx)*scale,y:canvas.height/2+(z-cz)*scale});
  const world=(x,y)=>({x:cx+(x-canvas.width/2)/scale,z:cz+(y-canvas.height/2)/scale});
  const draw=()=>{
    const w=canvas.width,h=canvas.height;ctx.fillStyle='#1c2522';ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=5)for(let x=0;x<w;x+=5){const p=world(x,y),v=heightAt(p.x,p.z);ctx.fillStyle=p.z< -60?'#27454b':inHarbour(p.x,p.z)?'#697166':onCoastalRoad(p.x,p.z)||Math.abs(p.x-1)<5&&p.z>-50&&p.z<22?'#8b8b77':v>3?'#78836a':v>1?'#65735d':'#52634f';ctx.fillRect(x,y,5,5);}
    ctx.strokeStyle='rgba(220,232,199,.13)';ctx.lineWidth=1;const spacing=50;for(let x=Math.ceil((cx-w/2/scale)/spacing)*spacing;x<cx+w/2/scale;x+=spacing){let q=screen(x,0).x;ctx.beginPath();ctx.moveTo(q,0);ctx.lineTo(q,h);ctx.stroke();}for(let z=Math.ceil((cz-h/2/scale)/spacing)*spacing;z<cz+h/2/scale;z+=spacing){let q=screen(0,z).y;ctx.beginPath();ctx.moveTo(0,q);ctx.lineTo(w,q);ctx.stroke();}
    ctx.font='bold 15px sans-serif';ctx.textAlign='center';for(const p of visible()){const q=screen(p.x,p.z);ctx.fillStyle=p.id===game.destination?'#ffd180':p.id===target?'#e0b65f':'#e6ede0';ctx.fillText(p.id===game.destination?'⌖':p.id===target?'◆':'◉',q.x,q.y);}
    const me=screen(game.pos.x,game.pos.z);ctx.save();ctx.translate(me.x,me.y);ctx.rotate(-game.yaw);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();ctx.restore();
  };
  const renderDetail=()=>{const p=PLACES.find(p=>p.id===selected);if(!p){detail.innerHTML='<b>SÉLECTIONNEZ UN LIEU</b><p>Les lieux se révèlent à proximité. L’objectif actuel reste visible.</p>';return;}const dist=Math.round(Math.hypot(game.pos.x-p.x,game.pos.z-p.z));detail.innerHTML=`<small>${p.id===target?'OBJECTIF ACTUEL':game.discovered.has(p.id)?'LIEU VISITÉ':'OBJECTIF SIGNALÉ'}</small><h3>${p.name}</h3><p>${p.description}</p><p>Distance approximative : ${dist} m</p><button id="set-destination" class="secondary">${game.destination===p.id?'RETIRER LA DESTINATION':'DÉFINIR LA DESTINATION'} →</button>`;detail.querySelector('button').onclick=()=>{game.destination=game.destination===p.id?null:p.id;game.save();game.cb.toast(game.destination?`Destination : ${p.name} · ${dist} m`:'Destination retirée.');renderDetail();draw();};};
  const renderList=()=>{list.innerHTML='';for(const p of visible()){const b=document.createElement('button');b.textContent=`${p.id===target?'◆':'◉'}  ${p.name}`;b.onclick=()=>{selected=p.id;cx=p.x;cz=p.z;renderDetail();draw();};list.appendChild(b);}};
  const coords=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
  canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={...coords(e),cx,cz,id:e.pointerId};moved=false;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const p=coords(e),dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)>4)moved=true;cx=drag.cx-dx/scale;cz=drag.cz-dy/scale;draw();});canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const q=coords(e);if(!moved){const p=visible().map(p=>{const s=screen(p.x,p.z);return {p,d:Math.hypot(s.x-q.x,s.y-q.y)};}).filter(x=>x.d<18).sort((a,b)=>a.d-b.d)[0]?.p;if(p){selected=p.id;renderDetail();}}drag=null;});const cancelDrag=e=>{if(drag?.id===e.pointerId)drag=null;};canvas.addEventListener('pointercancel',cancelDrag);canvas.addEventListener('lostpointercapture',cancelDrag);
  const zoom=mult=>{scale=Math.max(.65,Math.min(6,scale*mult));draw();};container.querySelector('#map-plus').onclick=()=>zoom(1.35);container.querySelector('#map-minus').onclick=()=>zoom(1/1.35);container.querySelector('#map-center').onclick=()=>{cx=game.pos.x;cz=game.pos.z;draw();};canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2);},{passive:false});renderList();renderDetail();draw();
}
