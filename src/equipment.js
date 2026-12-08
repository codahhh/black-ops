import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EquipmentState } from './equipment-state.js';
import { damp, reloadPose } from './weapon-motion.js';
import { ViewmodelMotion, SWITCH_DURATION, switchPose } from './viewmodel-motion.js';

export class Equipment {
  constructor(game, saved) {
    this.game = game; this.state = new EquipmentState(saved); this.root = new THREE.Group(); game.camera.add(this.root);
    this.root.position.set(.28, -.27, -.6); const light = new THREE.PointLight(0xffefd5, 8, 2.5); light.position.set(.1, .05, -.25); game.camera.add(light); this.light = light;
    const flashCanvas=document.createElement('canvas');flashCanvas.width=flashCanvas.height=64;const ctx=flashCanvas.getContext('2d');const grad=ctx.createRadialGradient(32,32,2,32,32,30);grad.addColorStop(0,'rgba(255,255,230,1)');grad.addColorStop(.25,'rgba(255,194,90,.9)');grad.addColorStop(1,'rgba(255,130,30,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);this.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(flashCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));this.flash.scale.set(.24,.24,.24);this.flash.position.set(0,.04,-.61);this.flash.visible=false;this.root.add(this.flash);this.flashTimer=0; this.recoil = 0; this.held = false; this.switchDip = 0; this.switchRemaining = 0; this.visualIndex = this.state.current; this.motion = new ViewmodelMotion(game.yaw, game.pitch); this.models = [null, null]; this.alive = true;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.ready=Promise.all(['/assets/models/rifle.glb', '/assets/models/service-pistol.glb'].map(path => loader.loadAsync(path))).then(models => {
      if (!this.alive) { models.forEach(g => disposeModel(g.scene)); return; }
      this.models = models.map(g => g.scene);
      const rifle = this.models[0]; rifle.scale.setScalar(1.15); rifle.rotation.y = -.06;
      const pistol = this.models[1]; pistol.scale.setScalar(2.1); pistol.position.set(-.02,-.03,-.05);
      for (const model of this.models) { model.traverse(node => { if (node.isMesh) { node.frustumCulled = false; node.castShadow = false; node.receiveShadow = false; } }); this.root.add(model); }
      this.updateVisibility();
    }).catch(error => { console.error('Equipment model load failed', error); if (this.alive) game.cb.toast('Équipement visuel indisponible : vérifiez les fichiers du jeu.'); });
    const rifleReady=loader.loadAsync('/assets/models/fp-rifle.glb').then(gltf=>{
      if(!this.alive){disposeModel(gltf.scene);return;}
      const rifle=gltf.scene;rifle.scale.setScalar(.58);rifle.traverse(node=>{if(node.isMesh){node.frustumCulled=false;node.castShadow=false;node.receiveShadow=false;}});
      this.rifleRig=rifle;this.rifleTrigger=rifle.getObjectByName('Bone_R.005');this.triggerRest=this.rifleTrigger?.quaternion.clone();this.root.add(rifle);this.root.updateWorldMatrix(true,true);const muzzle=rifle.getObjectByName('MuzzleSocket');if(muzzle)this.rifleMuzzle=this.root.worldToLocal(muzzle.getWorldPosition(new THREE.Vector3()));this.updateVisibility();
    }).catch(error=>{console.error('Rifle rig load failed',error);throw error;});
    const pistolReady=loader.loadAsync('/assets/models/fp-pistol.glb').then(gltf => {
      if (!this.alive) { disposeModel(gltf.scene); return; }
      const vm=gltf.scene;const rig=new THREE.Group();rig.add(vm);game.camera.add(rig);
      vm.traverse(node=>{if(node.isMesh){node.frustumCulled=false;node.castShadow=false;node.receiveShadow=false;if(node.name==='arms' && node.material?.color)node.material.color.setHex(0x777c6c);}});
      const mixer=new THREE.AnimationMixer(vm);const actions={};
      for(const clip of gltf.animations){actions[clip.name]=mixer.clipAction(clip);if(['fire','reload','reload_full'].includes(clip.name)){actions[clip.name].setLoop(THREE.LoopOnce,1);actions[clip.name].clampWhenFinished=true;}}
      if(actions.reload)actions.reload.timeScale=actions.reload.getClip().duration/1.4;
      actions.idle?.play();mixer.update(.01);rig.updateMatrixWorld(true);
      const head=vm.getObjectByName('Head_Cam');
      if(head){const inv=new THREE.Matrix4().copy(rig.matrixWorld).invert().multiply(head.matrixWorld).invert();inv.decompose(vm.position,vm.quaternion,vm.scale);}
      vm.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.PI,0)));
      this.pistolRig={rig,mixer,actions,current:actions.idle};this.updateVisibility();
    }).catch(error=>{console.error('Pistol animation load failed',error);throw error;});
    this.ready=Promise.all([this.ready,rifleReady,pistolReady]);
    this.updateHUD();
  }
  animatePistol(name, once=false) {
    const rig=this.pistolRig, action=rig?.actions[name];if(!action)return;
    if(rig.current===action && !once)return;
    action.reset().setEffectiveWeight(1).play();
    if(rig.current && rig.current!==action)rig.current.crossFadeTo(action,.10,false);
    rig.current=action;rig.oneshot=once;
  }
  updateVisibility() { this.models.forEach((m, i) => { if(m) m.visible = i === this.visualIndex && !(i===1 && this.pistolRig) && !(i===0 && this.rifleRig); }); if(this.pistolRig)this.pistolRig.rig.visible=this.visualIndex===1; if(this.rifleRig)this.rifleRig.visible=this.visualIndex===0; }
  updateHUD() {
    const state = this.state;
    document.querySelector('#equipment-name').textContent = state.spec.name;
    document.querySelector('#ammo-count').textContent = String(state.slot.ammo).padStart(2, '0');
    document.querySelector('#ammo-reserve').textContent = String(state.slot.reserve).padStart(2, '0');
    document.querySelector('#reload-status').textContent = state.reloadRemaining > 0 ? 'RECHARGEMENT' : (state.slot.ammo === 0 ? 'CHARGEUR VIDE · RECHARGER' : 'R  RECHARGER  ·  1 / 2  ÉQUIPEMENT');
    document.querySelector('#ammo-count').classList.toggle('low-ammo', state.slot.ammo <= 5);
  }
  press() { if (this.held || this.game.paused || this.switchRemaining > 0) return; this.held=true; this.fire(); }
  release() { this.held=false; }
  fire() {
    if (this.game.paused || this.switchRemaining > 0) return;
    if (!this.state.fire()) { if (this.state.slot.ammo === 0 && !this.state.reloadRemaining){this.game.audio.play('dry',{gain:.22});this.game.cb.toast('Chargeur vide. Rechargez avec R.');} return; }
    if(this.state.current===1)this.animatePistol('fire',true);
    this.recoil = 1; this.flashTimer=.09;this.flash.visible=true; if(this.state.current===0 && this.rifleMuzzle)this.flash.position.copy(this.rifleMuzzle);else this.flash.position.set(this.state.current===0?0:-.02,this.state.current===0?.04:.08,this.state.current===0?-.61:-.40); this.game.audio.play(this.state.current===0?'rifle':'pistol',{gain:.35,rate:.97+Math.random()*.06}); this.game.pitch = Math.min(1.45, this.game.pitch + .012);
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0, 0), this.game.camera); ray.far = 100;
    const objects = [this.game.base, ...this.game.chunks.values()];
    const hits = ray.intersectObjects(objects, true);
    if (hits.length) {
      const hit = hits[0]; let node = hit.object;
      while (node && !node.userData.target) node = node.parent;
      if (node?.userData.target) {
        node.userData.hitTimer = 1.3; node.userData.target.material.emissive.setHex(0xd3a346);
        this.game.audio.play('hit',{gain:.18}); this.game.cb.hit();
      }
      this.game.audio.play('impact',{gain:.3,position:hit.point});this.game.impact(hit.point, hit.face?.normal);
    }
    this.updateHUD();
  }
  reload() { if (!this.game.paused && this.switchRemaining === 0 && this.state.reload()) { if(this.state.current===1)this.animatePistol('reload',true); this.updateHUD(); this.game.cb.toast('Rechargement en cours.'); } }
  switch(index) { if (!this.game.paused && this.switchRemaining === 0 && this.state.switch(index)) { this.release(); this.flashTimer=0;this.flash.visible=false;this.switchRemaining=SWITCH_DURATION;this.game.audio.play('equip',{gain:.23}); if(this.pistolRig){this.pistolRig.oneshot=false;this.animatePistol('idle');} this.updateHUD(); } }
  update(dt, moving, sprint, movement = {}) {
    if(this.switchRemaining>0){const before=this.switchRemaining;this.switchRemaining=Math.max(0,before-dt);if(before>SWITCH_DURATION/2 && this.switchRemaining<=SWITCH_DURATION/2){this.visualIndex=this.state.current;this.updateVisibility();}}
    this.switchDip=switchPose(this.switchRemaining);
    const pose=this.motion.update(dt,{...movement,moving,sprint,motion:this.game.settings.cameraMotion});
    if(this.pistolRig) {
      const rig=this.pistolRig;rig.mixer.update(dt);
      if(rig.oneshot && !rig.current.isRunning()){rig.oneshot=false;this.animatePistol('idle');}
      if(!rig.oneshot && this.state.current===1)this.animatePistol(moving>.1?'walk':'idle');
      rig.rig.scale.setScalar(this.game.camera.aspect < .8 ? .72 : .94);
      rig.rig.position.set(pose.x,-.04+pose.y-this.switchDip*.18,pose.z);
      rig.rig.rotation.set(pose.pitch,pose.yaw,pose.roll);
    }
    const wasReloading = this.state.reloadRemaining > 0;
    const oldProgress=wasReloading?1-this.state.reloadRemaining/this.state.spec.reloadTime:0;
    this.state.update(dt);
    if(wasReloading){const progress=1-this.state.reloadRemaining/this.state.spec.reloadTime;for(const [threshold,sound] of [[.18,'reloadOut'],[.68,'reloadIn'],[.90,'reloadBolt']])if(oldProgress<threshold&&progress>=threshold)this.game.audio.play(sound,{gain:.22});if(this.state.reloadRemaining===0)this.updateHUD();}
    if (this.held && this.state.spec.automatic && this.state.cooldown === 0 && this.state.slot.ammo > 0) this.fire();
    this.flashTimer=Math.max(0,this.flashTimer-dt);this.flash.visible=this.flashTimer>0 && !(this.state.current===1 && this.pistolRig);
    this.recoil=damp(this.recoil,0,13,dt);
    const progress=this.state.reloadRemaining > 0 ? 1-this.state.reloadRemaining/this.state.spec.reloadTime : 0;
    const reload=this.state.reloadRemaining > 0 ? reloadPose(progress) : {lower:0,magazine:0};
    const portrait=this.game.camera.aspect < .8;
    this.root.scale.setScalar(portrait ? .78 : 1);
    this.root.position.set((portrait ? .13 : .28)+pose.x, (portrait ? -.24 : -.27)+pose.y-reload.lower*.10-this.switchDip*.18, -.6+pose.z+this.recoil*.055);
    this.root.rotation.set(pose.pitch-this.recoil*.10-reload.lower*.17, pose.yaw+reload.lower*.15, pose.roll+reload.lower*.25);
    if(this.rifleTrigger && this.triggerRest){this.rifleTrigger.quaternion.copy(this.triggerRest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-this.recoil*.12));}
    const magazine=(this.rifleRig || this.models[0])?.getObjectByName('Magazine');
    if (magazine) { if (magazine.userData.initialY === undefined) magazine.userData.initialY=magazine.position.y; magazine.position.y=magazine.userData.initialY-(this.state.current===0?reload.magazine*.11:0); }
    const slide=this.models[1]?.getObjectByName('service_pistol_slide_a');
    if(slide) slide.position.z=this.state.current===1?this.recoil*.012:0;
    const progressBar=document.querySelector('#reload-progress');
    progressBar.style.transform=`scaleX(${progress})`;progressBar.parentElement.classList.toggle('active',this.state.reloadRemaining>0);
  }
  destroy() { this.alive = false; this.release(); this.game.camera.remove(this.root);this.game.camera.remove(this.light);if(this.pistolRig){this.pistolRig.mixer.stopAllAction();this.game.camera.remove(this.pistolRig.rig);disposeModel(this.pistolRig.rig);} this.root.traverse(node => { if(node.geometry) node.geometry.dispose(); if(node.material) (Array.isArray(node.material) ? node.material : [node.material]).forEach(m => { for (const value of Object.values(m)) if(value?.isTexture) value.dispose(); m.dispose(); }); }); }
}

function disposeModel(model) { model.traverse(node=>{if(node.geometry)node.geometry.dispose();if(node.material)(Array.isArray(node.material)?node.material:[node.material]).forEach(m=>{for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose();});}); }
