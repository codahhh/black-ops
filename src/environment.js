import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { addHarbour, inHarbour, onCoastalRoad } from './harbour.js';

export const CHUNK = 60;
export const RADIO = { x: -7, z: -7 };
export const LOOKOUT = { x: 8, z: -48 };
export function heightAt(x,z) {
  if (z < -60) return Math.max(-3, (z + 60) * .35);
  const distance = Math.hypot(x, z + 3);
  const hills = Math.sin(x * .035) * 2.5 + Math.cos(z * .028) * 2 + Math.sin((x + z) * .06);
  const base = Math.max(0, hills * Math.min(1, Math.max(0, (distance - 35) / 60)));
  // Gradually blend natural terrain into the level road and quay.
  const distToRect=(minX,maxX,minZ,maxZ)=>Math.hypot(Math.max(minX-x,0,x-maxX), Math.max(minZ-z,0,z-maxZ));
  const blend=Math.min(1,Math.min(distToRect(79,145,-60,-8),distToRect(1,150,-31,-19))/10);
  return base*blend*blend*(3-2*blend);
}
const hash = (x,z,n=0) => { const a=Math.sin(x*127.1+z*311.7+n*74.7)*43758.5453; return a-Math.floor(a); };
function texture(path, repeat, color = false) {
  const t = new THREE.TextureLoader().load('/assets/textures/' + path); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy=4; if (color) t.colorSpace=THREE.SRGBColorSpace; return t;
}
export function createMaterials() {
  return {
    ground:new THREE.MeshStandardMaterial({color:0xe4ddce, map:texture('ph_bicolour_gravel/albedo.jpg',[12,12],true), normalMap:texture('ph_bicolour_gravel/normal.jpg',[12,12]), normalScale:new THREE.Vector2(.4,.4), roughness:1}),
    sand:new THREE.MeshStandardMaterial({color:0xe0d8c5,map:texture('ph_bicolour_gravel/albedo.jpg',[14,12],true),normalMap:texture('ph_bicolour_gravel/normal.jpg',[14,12]),normalScale:new THREE.Vector2(.3,.3),roughness:1}),
    road:new THREE.MeshStandardMaterial({color:0x9c9f90,map:texture('ph_gravel_embedded_concrete/albedo.jpg',[3,18],true),normalMap:texture('ph_gravel_embedded_concrete/normal.jpg',[3,18]),roughness:1}),
    wall:new THREE.MeshStandardMaterial({color:0xe2d6b8,map:texture('ph_painted_plaster_wall/albedo.jpg',[4,2],true),roughness:1}),
    concrete:new THREE.MeshStandardMaterial({color:0xb3aa96,map:texture('ph_concrete_wall_006/albedo.jpg',[3,2],true),normalMap:texture('ph_concrete_wall_006/normal.jpg',[3,2]),normalScale:new THREE.Vector2(.3,.3),roughness:1}),
    roof:new THREE.MeshStandardMaterial({color:0x736b58,roughness:.95}), dark:new THREE.MeshStandardMaterial({color:0x343e34,roughness:.9}), metal:new THREE.MeshStandardMaterial({color:0x6f7869,roughness:.65,metalness:.45}),
    wood:new THREE.MeshStandardMaterial({color:0x786e55,roughness:1}), glass:new THREE.MeshStandardMaterial({color:0x354d4d,roughness:.25,metalness:.2}), amber:new THREE.MeshBasicMaterial({color:0xd6e293}),
  };
}
export function configureAtmosphere(game) {
  const {scene,renderer,settings}=game;
  scene.background=new THREE.Color(0xaac7cc); scene.fog=new THREE.Fog(0xc5cabc, 85, settings.quality==='low'?190:285);
  renderer.shadowMap.enabled=settings.quality!=='low'; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene.add(new THREE.HemisphereLight(0xc9dce5,0x797b5a,1.5));
  const sun=new THREE.DirectionalLight(0xffe3b8,2.3); sun.position.set(-30,65,20); sun.castShadow=settings.quality!=='low'; sun.shadow.mapSize.set(settings.quality==='high'?2048:1024,settings.quality==='high'?2048:1024); Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:180}); sun.shadow.bias=-.00025; sun.shadow.normalBias=.03; scene.add(sun); game.sun=sun; scene.add(sun.target);
  const skyMaterial=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:`varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 vDir;
    float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 d=normalize(vDir);float h=max(d.y,0.0);vec3 col=mix(vec3(.74,.78,.75),vec3(.40,.61,.72),pow(h,.55));float n=noise(d*8.0)*.6+noise(d*18.0)*.3+noise(d*36.0)*.1;float cloud=smoothstep(.60,.78,n)*smoothstep(.08,.30,h)*.25;col=mix(col,vec3(.91,.91,.86),cloud);gl_FragColor=vec4(col,1.0);}`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(390,32,16),skyMaterial);scene.add(dome);game.sky=dome;
  new RGBELoader().load('/assets/real/sky.hdr', sky=>{if(!game.alive){sky.dispose();return;}sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=sky;scene.environment=sky;scene.environmentIntensity=.35;dome.visible=false;game.skyTexture=sky;}, undefined, err=>console.error('HDR sky failed',err));
  // A distant landform makes the opposite coastline readable beyond the sea.
  const coords=[]; const top=[]; for(let i=0;i<=40;i++){const x=-420+i*21;const h=18+14*Math.sin(i*.39)+10*Math.sin(i*.83)+8*Math.sin(i*.16);top.push([x,Math.max(4,h),-300]);}
  for(let i=0;i<40;i++){const a=top[i], b=top[i+1]; coords.push(a[0],-5,a[2],b[0],-5,b[2],a[0],a[1],a[2], b[0],-5,b[2],b[0],b[1],b[2],a[0],a[1],a[2]);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));geo.computeVertexNormals();const ridge=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x829a93,roughness:1,side:THREE.DoubleSide}));scene.add(ridge);
}
export function buildBase(game) {
  const m=game.materials; game.base=new THREE.Group(); game.scene.add(game.base); const b=(w,h,d,x,y,z,mat)=>game.box(game.base,w,h,d,x,y,z,mat);
  b(65,.12,48,0,.02,0,m.sand); b(7,.14,82,1,.11,-14,m.road);
  for(let z=-45;z<22;z+=6)b(.13,.025,2,1,.2,z,m.wall);
  function building(x,z,w,d) {
    // Walls, overhangs, windows, shutters and roof form a coherent small outpost.
    b(w,3.8,d,x,1.9,z,m.wall); b(w+.5,.25,d+.5,x,3.88,z,m.concrete);
    for (const side of [-1,1]) { const roof=b(w+.8,.18,d/2+.7,x,4.48,z+side*(d/4+.1),m.roof);roof.rotation.x=side*.22; }
    for(let i=-1;i<=1;i++) { const wx=x+i*(w/4), wz=z+d/2+.03; b(1.5,1.4,.1,wx,2.15,wz,m.concrete);b(1.22,1.15,.12,wx,2.15,wz+.07,m.glass); b(.08,1.2,.16,wx,2.15,wz+.15,m.wood);b(1.25,.09,.18,wx,2.15,wz+.16,m.wood);b(.35,1.4,.13,wx-.94,2.15,wz+.05,m.dark);b(.35,1.4,.13,wx+.94,2.15,wz+.05,m.dark);b(1.8,.12,.3,wx,1.38,wz+.1,m.concrete); }
    b(1.5,2.5,.13,x,1.25,z+d/2+.22,m.dark); b(1.7,.14,.35,x,2.55,z+d/2+.25,m.concrete); b(.4,.12,.15,x+.4,1.15,z+d/2+.32,m.metal);
    // Veranda and canopy posts.
    b(3.4,.12,1.7,x,2.8,z+d/2+.9,m.roof); for(const dx of [-1.5,1.5])b(.12,2.8,.12,x+dx,1.4,z+d/2+1.5,m.wood);
    for (let k=0;k<4;k++) b(.04,.08,d+.6,x-w/2+1+k*(w-2)/3,4.58,z,m.metal);
  }
  building(-17,-10,12,9); building(18,-9,14,10);
  game.obstacles=[{minX:-23.5,maxX:-10.5,minZ:-15,maxZ:-5},{minX:10.5,maxX:25.5,minZ:-14.5,maxZ:-3.5},{minX:RADIO.x-1.25,maxX:RADIO.x+1.25,minZ:RADIO.z-.65,maxZ:RADIO.z+.65}];
  // Radio and a light mast retain the original mission landmark.
  b(2.5,1.1,1.3,RADIO.x,.55,RADIO.z,m.dark); b(.035,2,.035,RADIO.x+.4,2.5,RADIO.z,m.metal);
  const barrierFallback=new THREE.Group();game.base.add(barrierFallback);for(let x=-24;x<=24;x+=8){if(Math.abs(x)<6)continue;game.box(barrierFallback,3,.7,.6,x,.35,21,m.concrete);}loadBaseAssets(game,barrierFallback);
  b(.1,7,.1,-4,3.5,0,m.metal); b(2,.9,.04,-3,6.5,0,m.dark);
  b(6,.3,5,LOOKOUT.x,.25,LOOKOUT.z,m.concrete);for(let x=5;x<=11;x+=3){b(.1,1.1,.1,x,.8,-50.5,m.metal);}b(6,.08,.08,8,1.3,-50.5,m.metal);
  game.marker=new THREE.Group();game.marker.add(new THREE.Mesh(new THREE.OctahedronGeometry(.45),m.amber));const ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.025,6,24),m.amber);ring.rotation.x=Math.PI/2;game.marker.add(ring);game.scene.add(game.marker);
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),new THREE.MeshStandardMaterial({color:0x648e90,roughness:.32,metalness:.15}));sea.rotation.x=-Math.PI/2;sea.position.set(0,-1,-800);game.scene.add(sea);
  // Training range: discs are raycastable, and visibly react to hits.
  game.targets=[]; for(let i=0;i<3;i++){const group=new THREE.Group();group.position.set(-5+i*4,0,-33);const post=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1.8,8),m.wood);post.position.y=.9;group.add(post);const plate=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.08,24),new THREE.MeshStandardMaterial({color:0xe3ddc9,roughness:.75,metalness:.2,emissive:0x000000}));plate.rotation.x=Math.PI/2;plate.position.y=1.6;group.add(plate);const center=new THREE.Mesh(new THREE.CircleGeometry(.16,20),new THREE.MeshStandardMaterial({color:0xa2523f,roughness:1}));center.position.set(0,1.6,.05);group.add(center); group.userData.target=plate;game.targets.push(group);game.base.add(group);}
}
function disposeAsset(model) {
  model.traverse(node => {if(node.geometry)node.geometry.dispose();if(node.material)(Array.isArray(node.material)?node.material:[node.material]).forEach(mat=>{for(const value of Object.values(mat))if(value?.isTexture)value.dispose();mat.dispose();});});
}

function loadBaseAssets(game,barrierFallback) {
  const loader=new GLTFLoader();
  for(const [file,positions] of [['radio.glb',[[RADIO.x,1.12,RADIO.z,2.2]]],['military-crate.glb',[[25,0,6,1.25],[26.7,0,6,1.25],[25,.39,6,1.25]]],['barrel.glb',[[23,0,5,1],[24,0,5.5,1]]],['rock-face.glb',[[-36,0,-29,1.4],[35,0,-34,1.3],[-40,0,-45,1.2]]],['road-barrier.glb',[[-24,0,21,1.8],[-16,0,21,1.8],[-8,0,21,1.8],[8,0,21,1.8],[16,0,21,1.8],[24,0,21,1.8]]]]) {
    loader.loadAsync('/assets/real/'+file).then(gltf=>{if(!game.alive){disposeAsset(gltf.scene);return;}for(const [x,y,z,scale] of positions){const model=gltf.scene.clone(true);model.position.set(x,file==='rock-face.glb'?heightAt(x,z)+y:y,z);model.scale.setScalar(scale);model.traverse(node=>{if(node.isMesh){node.castShadow=game.settings.quality!=='low';node.receiveShadow=true;}});game.base.add(model);}if(file==='road-barrier.glb')barrierFallback.visible=false;}).catch(err=>console.error('Scanned prop failed',file,err));
  }
}

export function loadNature(game) {
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const paths=['tree_small_02.glb','pine_sapling_01.glb','boulder_01.glb','boulder_03.glb'];
  Promise.allSettled(paths.map(p=>loader.loadAsync('/assets/real/'+p))).then(results=>{
    const files=results.map((result,i)=>{if(result.status==='fulfilled')return result.value;console.warn('Nature asset failed',paths[i],result.reason);return null;});
    if (!game.alive) {files.forEach(file=>{if(file)disposeAsset(file.scene);});return;}
    if(files.some(file=>!file))game.cb.toast('Certains éléments de décor n’ont pas pu être chargés.');
    game.nature=files.map(f=>f?.scene||null); game.nature.forEach(model=>model?.traverse(o=>{if(o.isMesh){o.userData.sharedAsset=true;o.castShadow=game.settings.quality==='high';o.receiveShadow=true;if(o.material?.userData?.foliage){o.material.side=THREE.DoubleSide;o.material.alphaTest=.35;}}}));
    // Fixed vegetation frames the base without obstructing the road or mission locations.
    for(const [kind,x,z,scale] of [[0,-8.8,-23,1.4],[0,10.2,-25,1.4],[1,-29,3,1.5],[1,30,3,1.5],[2,-8,-19,1.1],[3,10,-20,1.2]]) {
      if(!game.nature[kind])continue;const item=game.nature[kind].clone(true);item.userData.wind=kind<2;item.scale.setScalar(scale);item.position.set(x,heightAt(x,z),z);game.base.add(item);
    }
    for(const [key,group] of game.chunks){game.scene.remove(group);group.traverse(o=>{if(o.geometry&&!o.isSprite&&!o.userData.sharedAsset)o.geometry.dispose();});game.chunks.delete(key);}game.updateChunks();
  }).catch(err=>{console.error('Nature assets failed to load',err);if(game.alive)game.cb.toast('Certains éléments de décor n’ont pas pu être chargés.');});
}
export function makeChunk(game,cx,cz) {
  const group=new THREE.Group(),geo=new THREE.PlaneGeometry(CHUNK,CHUNK,24,24); geo.rotateX(-Math.PI/2);const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i)+cx*CHUNK,z=p.getZ(i)+cz*CHUNK;p.setY(i,heightAt(x,z));}geo.computeVertexNormals();const ground=new THREE.Mesh(geo,game.materials.ground);ground.position.set(cx*CHUNK,0,cz*CHUNK);ground.receiveShadow=true;group.add(ground);
  group.userData.colliders=[]; group.userData.boxes=[];
  // One road segment per chunk connects the base to the harbour.
  if (cz===0 && cx>=0 && cx<=2) {const start=cx===0?1:cx*CHUNK-30, end=cx*CHUNK+30;const road=new THREE.Mesh(new THREE.PlaneGeometry(end-start,10),game.materials.road);road.rotation.x=-Math.PI/2;road.position.set((start+end)/2,.14,-25);road.receiveShadow=true;group.add(road);for(let x=start+3;x<end;x+=7){const stripe=new THREE.Mesh(new THREE.PlaneGeometry(2,.12),game.materials.wall);stripe.rotation.x=-Math.PI/2;stripe.position.set(x,.16,-25);group.add(stripe);}}
  if(cx===2 && cz===-1) addHarbour(game,group);
  const playerChunkX=Math.round(game.pos.x/CHUNK), playerChunkZ=Math.round(game.pos.z/CHUNK);
  const far=Math.max(Math.abs(cx-playerChunkX),Math.abs(cz-playerChunkZ))>1;
  // Photographed foliage and rocks are relatively expensive: cap instances and hide far LOD.
  const count=far?3:game.settings.quality==='low'?9:game.settings.quality==='high'?15:11;
  if(game.nature) for(let i=0;i<count;i++){
    const x=cx*CHUNK+(hash(cx,cz,i*2)-.5)*CHUNK,z=cz*CHUNK+(hash(cx,cz,i*2+1)-.5)*CHUNK;
    if(z < -58 || (x>0 && x<30 && z>-31 && z<-19) || inHarbour(x,z) || onCoastalRoad(x,z) || (Math.abs(x)<9 && z>-52 && z<26) || (x>-26&&x<-10&&z>-17&&z<-4) || (x>10&&x<27&&z>-17&&z<-3) || (x>-9&&x<8&&z>-37&&z<-29))continue;
    const r=hash(cx,cz,i+50),kind=r<.44?0:r<.65?1:r<.83?2:3;if(!game.nature[kind])continue;const obj=game.nature[kind].clone(true);
    const scale=kind===0?1.2+hash(cx,cz,i+90)*.7:kind===1?1.3+hash(cx,cz,i+90):.8+hash(cx,cz,i+90)*.8;
    obj.scale.setScalar(scale);obj.rotation.y=hash(cx,cz,i+88)*Math.PI*2;
    const lod=new THREE.LOD();lod.userData.wind=kind<2;lod.position.set(x,heightAt(x,z),z);lod.addLevel(obj,0);lod.addLevel(new THREE.Group(),game.settings.quality==='high'?105:75);group.add(lod);
    if(kind===0)group.userData.colliders.push({x,z,r:.3*scale});
  }
  game.scene.add(group);return group;
}
export function makeBillboard() {
  const c=document.createElement('canvas');c.width=128;c.height=192;const ctx=c.getContext('2d');ctx.fillStyle='#615c48';ctx.fillRect(60,83,10,109);
  for(let i=0;i<24;i++){const a=i*2.399,r=12+(i%5)*7;ctx.fillStyle=['#687950','#71835a','#596f4e'][i%3];ctx.beginPath();ctx.ellipse(65+Math.cos(a)*r,73+Math.sin(a)*r*.75,20,26,a,0,Math.PI*2);ctx.fill();}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:tex,transparent:true,alphaTest:.3,depthWrite:false});
}
