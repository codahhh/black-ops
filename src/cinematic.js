import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { heightAt } from './environment.js';

const asset = '/assets/models/';
const boneKey = name => name.replace(/^mixamorig:?/, '').replace(/_\d+$/, '');
const ease = t => t*t*(3-2*t);

// Both assets use Mixamo bone names. Preserve the tactical model's proportions
// and root transform: transfer upper-body joint rotations and keep the feet planted.
function idleClips(source, body) {
  const bones = new Map();
  body.traverse(o => { if(o.isBone) bones.set(boneKey(o.name), o.name); });
  return source.animations.filter(c => ['idle','ready_idle'].includes(c.name)).map(clip => {
    const tracks = [];
    for (const track of clip.tracks) {
      const i = track.name.lastIndexOf('.');
      if (track.name.slice(i+1) !== 'quaternion') continue;
      const key = boneKey(track.name.slice(0,i));
      const name = bones.get(key);
      if (name && key !== 'Hips' && !/^(Left|Right)(UpLeg|Leg|Foot|Toe)/.test(key)) tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion', track.times.slice(), track.values.slice()));
    }
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }).filter(c => c.tracks.length);
}

// Conservative 2D collision proxy using the same solid boxes / trunks as gameplay.
// The swept line is rechecked after smoothing so a lerp cannot cut through a wall.
export function safeDistance(origin, dx, dz, length, boxes, circles) {
  const pad = .2;
  for(let r=.35;r<=length;r+=.1) {
    const x=origin.x+dx*r,z=origin.z+dz*r;
    if(boxes.some(b=>x>b.minX-pad&&x<b.maxX+pad&&z>b.minZ-pad&&z<b.maxZ+pad) ||
       circles.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+pad)) return Math.max(.35,r-.16);
  }
  return length;
}

export class Cinematic {
  constructor(game) {
    this.game=game; this.camera=new THREE.PerspectiveCamera(38,game.camera.aspect,.1,500);
    this.root=new THREE.Group(); this.root.visible=false; game.scene.add(this.root);
    this.time=0; this.loaded=false; this.active=false;
    const vertices=[];for(let i=0;i<48;i++){const a=i*2.399,r=1+(i%12)*.48;vertices.push(Math.cos(a)*r,.3+(i%9)*.34,Math.sin(a)*r);}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    this.dust=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xe1d6b1,size:.035,transparent:true,opacity:.3,depthWrite:false}));this.root.add(this.dust);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const context=canvas.getContext('2d');
    const gradient=context.createRadialGradient(64,64,4,64,64,63);gradient.addColorStop(0,'rgba(0,0,0,.38)');gradient.addColorStop(1,'rgba(0,0,0,0)');context.fillStyle=gradient;context.fillRect(0,0,128,128);
    this.contact=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}));this.contact.rotation.x=-Math.PI/2;this.contact.position.y=.008;this.root.add(this.contact);
  }
  async load() {
    if(this.loaded)return;
    const loader=new GLTFLoader();
    const results=await Promise.allSettled([loader.loadAsync(asset+'afk-commando.glb'),loader.loadAsync(asset+'afk-animation-source.glb')]);
    if(results.some(r=>r.status==='rejected') || !this.game.alive){for(const r of results)if(r.status==='fulfilled')dispose(r.value.scene);throw new Error('Ressources cinématiques indisponibles');}
    const [body,source]=results.map(r=>r.value);
    const clips=idleClips(source,body.scene); dispose(source.scene);
    if(!clips.length){dispose(body.scene);throw new Error('Animations cinématiques indisponibles');}
    this.model=body.scene;
    this.model.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=this.game.settings.quality!=='low';} if(o.isMesh && /Headphone/i.test(o.material?.name||''))o.visible=false;});
    this.root.add(this.model); this.mixer=new THREE.AnimationMixer(this.model);
    this.actions=clips.map(c=>this.mixer.clipAction(c));this.actions[0].play();this.mixer.update(.01);this.model.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(this.model); const h=box.max.y-box.min.y;
    if(!Number.isFinite(h)||h<.001)throw new Error('Modèle cinématique invalide');
    const scale=1.8/h;this.model.scale.setScalar(scale);this.model.position.y=-box.min.y*scale;
    this.head=null;this.model.traverse(o=>{if(o.isBone && boneKey(o.name)==='Head')this.head=o;});
    this.current=0;this.loaded=true;
  }
  enter(){
    this.active=true;this.time=0;this.startAngle=undefined;this.nextPose=10;this.root.visible=true;
    this.root.position.copy(this.game.pos);this.root.rotation.y=this.game.yaw+Math.PI;
    // The game has raised road/pier meshes over its terrain; align the display
    // figure and its contact shadow to the visible surface without moving the player.
    const ray=new THREE.Raycaster(new THREE.Vector3(this.game.pos.x,this.game.pos.y+.65,this.game.pos.z),new THREE.Vector3(0,-1,0),0,1.2);
    const hit=ray.intersectObjects([this.game.base,...this.game.chunks.values()],true).find(h=>h.object.visible);
    if(hit && hit.point.y>=this.game.pos.y-.05 && hit.point.y<=this.game.pos.y+.65)this.root.position.y=hit.point.y;
    this.game.camera.visible=false;this.markerVisible=this.game.marker.visible;this.game.marker.visible=false;
    this.camera.aspect=this.game.camera.aspect;this.camera.updateProjectionMatrix();
    this.cameraReady=false;this.wind=[];
    for(const group of [this.game.base,...this.game.chunks.values()])group.traverse(o=>{if(o.userData.wind)this.wind.push([o,o.rotation.z]);});
    // Include nearby static prop bounds in addition to the gameplay collision proxies.
    this.propBoxes=[];const pos=this.game.pos;const bounds=new THREE.Box3();
    for(const group of [this.game.base,...this.game.chunks.values()])for(const o of group.children){
      if(!o.visible || o.userData.wind || o.isLOD)continue;
      bounds.setFromObject(o);if(bounds.isEmpty() || bounds.max.y<pos.y+.65 || bounds.min.y>pos.y+1.8)continue;
      const w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z;
      if(w*d>150 || w<.04 || d<.04)continue;
      const b={minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z};
      // An already-overlapping decorative object must not trap the camera at the origin.
      if(pos.x>b.minX-.2&&pos.x<b.maxX+.2&&pos.z>b.minZ-.2&&pos.z<b.maxZ+.2)continue;
      if(bounds.distanceToPoint(pos)<8)this.propBoxes.push(b);
    }
    this.game.soundscape.enterCinematic();
  }
  leave(){
    if(!this.active)return;
    this.active=false;for(const [o,z] of this.wind||[])o.rotation.z=z;this.wind=[];this.root.visible=false;this.game.camera.visible=true;this.game.marker.visible=this.markerVisible;
    this.game.soundscape.leaveCinematic();
  }
  update(dt){
    if(!this.active)return;
    dt=Math.max(0,Math.min(.1,dt));this.time+=dt;
    for(let i=0;i<this.wind.length;i++){const [o,z]=this.wind[i];o.rotation.z=z+.008*Math.sin(this.time*.65+i*.73);}
    this.dust.position.set(.16*Math.sin(this.time*.25),.06*Math.sin(this.time*.33),.12*Math.cos(this.time*.21));
    if(this.head && this.headBase)this.head.quaternion.copy(this.headBase);
    this.mixer.update(dt);
    if(this.head){this.headBase=this.head.quaternion.clone();this.head.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.025*Math.sin(this.time*.39),.12*Math.sin(this.time*.22),.018*Math.sin(this.time*.51))));}
    if(this.actions.length>1 && this.time>this.nextPose){const next=(this.current+1)%this.actions.length;this.actions[next].reset().play();this.actions[this.current].crossFadeTo(this.actions[next],2,false);this.current=next;this.nextPose=this.time+13;}
    const {pos,obstacles,chunks}=this.game;const boxes=[...obstacles,...this.propBoxes],circles=[];
    for(const chunk of chunks.values()){boxes.push(...(chunk.userData.boxes||[]));circles.push(...(chunk.userData.colliders||[]));}
    // Deliberate slow arcs, with an eased push-in and retreat rather than a constant orbit.
    const cameraMotion=this.game.settings.cameraMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cycle=cameraMotion?this.time%30:0, u=cycle/30;
    if(this.startAngle===undefined){
      let best=-1;
      for(let i=0;i<32;i++){const a=this.game.yaw+Math.PI+i*Math.PI/16,d=safeDistance(pos,Math.sin(a),Math.cos(a),4.2,boxes,circles);if(d>best){best=d;this.startAngle=a;}}
      // Restrict arcs to a clear sector near walls instead of driving the camera through the subject.
      const clearance=Math.min(2.5,best);this.arc={negative:0,positive:0};
      for(const [key,sign] of [['negative',-1],['positive',1]])for(let i=1;i<=16;i++){
        const delta=i*Math.PI/16,a=this.startAngle+sign*delta;
        if(safeDistance(pos,Math.sin(a),Math.cos(a),clearance,boxes,circles)<clearance-.01)break;
        this.arc[key]=delta;
      }
    }
    const wave=Math.sin(this.time*.095+.16*Math.sin(this.time*.037));
    const open=this.arc.negative>=Math.PI-.001 && this.arc.positive>=Math.PI-.001;
    const sweep=!cameraMotion?0:open?this.time*.085+.5*Math.sin(this.time*.065)+.13*Math.sin(this.time*.21):wave*(wave>=0?this.arc.positive:this.arc.negative);
    const angle=this.startAngle+sweep; const dist=4.2-1.4*ease(u<.5?u*2:(1-u)*2);
    const radius=safeDistance(pos,Math.sin(angle),Math.cos(angle),dist,boxes,circles);
    const desired=new THREE.Vector3(pos.x+Math.sin(angle)*radius,Math.max(pos.y+1.55+(cameraMotion?.24*Math.sin(this.time*.11):0),heightAt(pos.x+Math.sin(angle)*radius,pos.z+Math.cos(angle)*radius)+.5),pos.z+Math.cos(angle)*radius);
    if(!this.cameraReady){this.camera.position.copy(desired);this.cameraReady=true;} else this.camera.position.lerp(desired,1-Math.exp(-1.4*dt));
    const dx=this.camera.position.x-pos.x,dz=this.camera.position.z-pos.z,len=Math.hypot(dx,dz);
    if(len>.001){const safe=safeDistance(pos,dx/len,dz/len,len,boxes,circles);this.camera.position.x=pos.x+dx/len*safe;this.camera.position.z=pos.z+dz/len*safe;}
    this.camera.lookAt(pos.x,pos.y+1.12+(cameraMotion?.08*Math.sin(this.time*.1):0),pos.z);
    this.camera.aspect=this.game.camera.aspect;this.camera.updateProjectionMatrix();
  }
  destroy(){this.leave();this.mixer?.stopAllAction();this.game.scene.remove(this.root);dispose(this.root);}
}
function dispose(root){const textures=new Set(), materials=new Set(), geometries=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}for(const t of textures)t.dispose();for(const g of geometries)g.dispose();}
