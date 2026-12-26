import * as THREE from './lib/three.module.js';
import {DATA} from './models.js';
import {ITEM3D} from './icons.js';
const cache={};
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function parts(name){
  return cache[name]||=DATA[name].map(([tint,anim,sign,pivot,pos,col])=>{
    const p=new Int16Array(bytes(pos).buffer),g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(p,v=>v/1000),3));
    const c=new THREE.Color(),raw=bytes(col),out=new Float32Array(raw.length);
    for(let i=0;i<raw.length;i+=3){c.setRGB(raw[i]/255,raw[i+1]/255,raw[i+2]/255,THREE.SRGBColorSpace);c.toArray(out,i);}
    g.setAttribute('color',new THREE.BufferAttribute(out,3));g.computeBoundingSphere();
    return {tint,anim,sign,pivot,g};
  });
}
// umumiy geometriyalar keshda turadi: ularni dispose qilmang
export function model(name,tint,opts){
  const root=new THREE.Group();
  for(const p of parts(name)){
    const m=new THREE.Mesh(p.g,new THREE.MeshBasicMaterial({vertexColors:true,color:p.tint&&tint?tint:'#fff',...opts}));
    m.position.set(...p.pivot);
    if(p.anim==='leg')m.userData.leg=p.sign;if(p.anim==='wing')m.userData.wing=p.sign;
    m.userData.base=m.material.color.clone();root.add(m);
  }
  return root;
}
export const hasItem=id=>!!ITEM3D[id];
export function itemModel(id,opts){
  const inner=model(ITEM3D[id][0],ITEM3D[id][1],opts),g=new THREE.Group();
  // modelni o'rtasiga keltiramiz (jihozlar 0..1 koordinatada yasalgan)
  inner.position.sub(new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3()));g.add(inner);return g;
}
// dunyodagi jihoz: yorug'lik (osmon va mash'ala) geometriyaga yoziladi
export function prop(name,mat,sky,lamp){
  const root=new THREE.Group();
  for(const p of parts(name)){
    const g=p.g.clone(),c=g.attributes.color.array,l=new Float32Array(c.length);
    for(let i=0;i<c.length;i++){l[i]=c[i]*lamp;c[i]*=sky;}
    g.setAttribute('lamp',new THREE.BufferAttribute(l,3));
    const m=new THREE.Mesh(g,mat);m.position.set(...p.pivot);m.userData.own=1;root.add(m);
  }
  return root;
}
