import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeChunk, heightAt } from '../src/environment.js';
import { HARBOUR, inHarbour, onCoastalRoad } from '../src/harbour.js';

test('the harbour beacon and coastal route are on accessible level ground', () => {
  assert.equal(inHarbour(HARBOUR.x,HARBOUR.z),true);
  assert.equal(heightAt(HARBOUR.x,HARBOUR.z),0);
  assert.equal(onCoastalRoad(60,-25),true);
  assert.equal(heightAt(60,-25),0);
});

test('tree LOD is anchored at its tree, not at the world origin', () => {
  const model=new THREE.Group();const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());mesh.userData.sharedAsset=true;model.add(mesh);
  const game={scene:new THREE.Scene(),pos:new THREE.Vector3(0,0,60),settings:{quality:'medium'}, materials:{ground:new THREE.MeshBasicMaterial(),road:new THREE.MeshBasicMaterial(),wall:new THREE.MeshBasicMaterial()},nature:Array(4).fill(model),treeBillboard:new THREE.SpriteMaterial()};
  const group=makeChunk(game,0,1);const lod=group.children.find(o=>o.isLOD);
  assert.ok(lod,'a tree was generated');assert.ok(lod.position.length()>1,'LOD must be positioned at the tree');assert.equal(lod.levels[0].object.position.length(),0);assert.equal(lod.levels[1].object.children.length,0);
});
