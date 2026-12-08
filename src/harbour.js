import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const HARBOUR = { x: 117, z: -40 };
export const inHarbour = (x,z) => x > 79 && x < 145 && z > -60 && z < -8;
export const onCoastalRoad = (x,z) => x >= 28 && x <= 150 && z >= -31 && z <= -19;

// The harbour is authored in one streaming chunk, not an island-wide permanent mesh.
export function addHarbour(game, group) {
  const m=game.materials;
  const box=(w,h,d,x,y,z,mat)=>game.box(group,w,h,d,x,y,z,mat);
  box(56,.16,41,112,.09,-35,m.concrete);
  // Small waterfront storehouse with real apertures instead of painted-on windows.
  box(18,.18,12,108,.21,-18,m.concrete);
  box(18,4,.32,108,2.2,-24,m.wall); box(.32,4,12,99,2.2,-18,m.wall); box(.32,4,12,117,2.2,-18,m.wall);
  box(5,4,.32,101.5,2.2,-12,m.wall); box(5,4,.32,114.5,2.2,-12,m.wall); box(8,1.05,.32,108,3.68,-12,m.wall);
  for(const dir of [-1,1]) { const roof=box(19,.2,6.6,108,4.65,-18+dir*3,m.roof);roof.rotation.x=dir*.22; }
  box(8,.12,1,108,3.23,-11.7,m.metal);
  // Interior shelves, bollards and timber pier make the site navigable and recognisable.
  for(let i=0;i<3;i++){box(3,.1,.7,102,1+i*.7,-21,m.wood);box(3,.1,.7,102,1+i*.7,-15,m.wood);}
  box(4,.2,14,124,.15,-56,m.wood); for(let i=0;i<7;i++)box(4.1,.03,.06,124,.27,-62+i*2,m.dark);
  for(const x of [90,97,104,111,118,125,132]) { const bollard=new THREE.Mesh(new THREE.CylinderGeometry(.14,.19,.55,8),m.metal);bollard.position.set(x,.36,-54);group.add(bollard); }
  // Functional inspection beacon.
  box(1.3,.8,.7,HARBOUR.x,.5,HARBOUR.z,m.dark);box(.9,.35,.15,HARBOUR.x,1.08,HARBOUR.z+.3,m.metal);box(.5,.08,.03,HARBOUR.x,1.1,HARBOUR.z+.39,m.amber);
  group.userData.boxes.push({minX:98.6,maxX:99.4,minZ:-24.5,maxZ:-11.5},{minX:116.6,maxX:117.4,minZ:-24.5,maxZ:-11.5},{minX:99,maxX:117,minZ:-24.5,maxZ:-23.5},{minX:99,maxX:104,minZ:-12.5,maxZ:-11.5},{minX:112,maxX:117,minZ:-12.5,maxZ:-11.5});
  // Container, fishing boat, truck and drums are CC0 GLB assets loaded only with this chunk.
  const loader=new GLTFLoader();
  const specs=[['watercraft/container.glb',92,-38,2.3,0],['watercraft/container.glb',96,-38,2.3,0],['watercraft/container.glb',92,-45,2.3,0],['watercraft/fishing-boat.glb',130,-60,1.5,Math.PI/2],['car/truck.glb',126,-22,3,Math.PI/2],['survival/barrel.glb',101,-32,2,0],['survival/barrel.glb',102,-32,2,0]];
  const models=game.harbourAssets;
  for(const [file,x,z,scale,rotation] of specs){
    if(!models.has(file)) models.set(file,loader.loadAsync('/assets/models/'+file));
    models.get(file).then(gltf=>{if(!game.alive || !group.parent)return;if(!gltf.scene.userData.harbourTinted){gltf.scene.userData.harbourTinted=true;if(file==='watercraft/container.glb')gltf.scene.traverse(node=>{if(node.isMesh && node.material?.color) node.material.color.multiply(new THREE.Color(0x849477));});}const obj=gltf.scene.clone(true);obj.position.set(x,file==='watercraft/fishing-boat.glb'?-.7:.18,z);obj.rotation.y=rotation;obj.scale.setScalar(scale);obj.traverse(node=>{if(node.isMesh){node.userData.sharedAsset=true;node.castShadow=game.settings.quality!=='low';node.receiveShadow=true;}});group.add(obj);}).catch(err=>console.error('Harbour asset:',file,err));
  }
}
