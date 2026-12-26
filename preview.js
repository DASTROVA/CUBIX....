// Inventar oynasidagi 3D qahramon va qo'ldagi buyum
import * as THREE from './lib/three.module.js';
import {BLOCKS,TILES,makeAtlas,isFlat} from './blocks.js';
import {makeHuman} from './model.js';
import {hasItem,itemModel} from './models3d.js';
import * as I from './items.js';
function itemMesh(id){
  if(hasItem(id)&&(!BLOCKS[id]||BLOCKS[id].plant)){const m=itemModel(id);m.scale.setScalar(.8);m.position.set(0,.16,-.08);m.rotation.set(-.5,1.2,0);return m;}
  if(BLOCKS[id]&&!isFlat(id)){
    const g=new THREE.BoxGeometry(.28,.28,.28),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(BLOCKS[id].t[1]+uv.getX(i))/TILES);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:makeAtlas()}));m.rotation.y=.7;return m;
  }
  const t=new THREE.TextureLoader().load(I.pic(id));t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(.45,.45),new THREE.MeshBasicMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide}));
}
export function holder(human){
  const g=new THREE.Group();g.position.set(0,-.68,-.14);human.userData.limbs[1].add(g);let shown=0;
  return id=>{if(id===shown)return;shown=id;g.clear();if(id)g.add(itemMesh(id));};
}
export function makePreview(box){
  const r=new THREE.WebGLRenderer({alpha:true,antialias:true});r.setPixelRatio(Math.min(2,devicePixelRatio));box.replaceChildren(r.domElement);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,20),h=makeHuman(),hold=holder(h);
  scene.add(h);cam.position.set(0,1.25,-4);cam.lookAt(0,1,0);let w=0,hh=0;
  return (id,now)=>{
    if(box.clientWidth!==w||box.clientHeight!==hh){w=box.clientWidth;hh=box.clientHeight;r.setSize(w,hh);cam.aspect=w/hh||1;cam.updateProjectionMatrix();}
    hold(id);h.rotation.y=-.35+Math.sin(now*.0009)*.4;h.userData.limbs[1].rotation.x=id?.65:0;
    h.userData.wear.forEach((p,k)=>{const s=I.armor[k];p.list.forEach(o=>o.visible=!!s);if(s)p.m.color.set(['#9b5f34','','#e4e6ea','#f6d33c','#4ee6e0','#ff2d62'][I.tier(s.id)]);});
    r.render(scene,cam);
  };
}
