import * as THREE from './lib/three.module.js';
import {BLOCKS,TILES,makeAtlas} from './blocks.js';
import {model,hasItem,itemModel} from './models3d.js';
const mat=(c,o)=>new THREE.MeshBasicMaterial({color:c,...o});
const box=(w,h,d,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o;};
export function makeHuman(){
  const root=new THREE.Group();root.add(model('head'),model('torso'));
  const limb=(x,y,name)=>{const g=model(name);g.position.set(x,y,0);root.add(g);return g;};
  root.userData.limbs=[limb(-.36,1.3,'armL'),limb(.36,1.3,'armR'),limb(-.13,.66,'legL'),limb(.13,.66,'legR')];
  const L=root.userData.limbs;
  root.userData.wear=[[[root,.52,.18,.52,0,1.82]],[[root,.56,.6,.34,0,1.03]],[[L[2],.26,.42,.26,0,-.22],[L[3],.26,.42,.26,0,-.22]],[[L[2],.28,.2,.28,0,-.57],[L[3],.28,.2,.28,0,-.57]]].map(parts=>{const m=mat('#fff');return {m,list:parts.map(([p,w,h,d,x,y])=>{const o=box(w,h,d,m,x,y);p.add(o);return o;})};});
  return root;
}
// qo'l alohida sahnada chiziladi, shuning uchun devorga kirib qolmaydi
export function makeHand(scene){
  const hand=new THREE.Group();
  const arm=model('armR');arm.scale.setScalar(.78);arm.position.set(.05,-.14,.3);arm.rotation.set(Math.PI/2+.38,0,.22,'ZXY');
  const cube=box(.22,.22,.22,mat('#fff',{map:makeAtlas(),vertexColors:true}),-.08,.14,-.32);
  cube.rotation.set(.3,.7,0);
  const shade=[.8,.8,1,.55,.68,.68].flatMap(v=>Array(4).fill([v,v,v])).flat();
  cube.geometry.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
  const uv=cube.geometry.attributes.uv,orig=uv.array.slice();
  const tool=new THREE.Group();tool.position.set(-.1,.17,-.3);
  hand.add(arm,cube,tool);scene.add(hand);let shown,shownItem;const texs={};
  const held=(id,url)=>{
    tool.clear();
    if(hasItem(id)){
      const m=itemModel(id);m.scale.setScalar(id===303?.3:.36);
      const long=(id>=100&&id<200)||id===75||id===23||id===48||id===304;
      m.rotation.set(long?-.35:0,long?-.75:-.35,long?.45:0);
      if(id===303)m.position.set(.07,-.08,0);
      tool.add(m);return;
    }
    texs[id]||=new THREE.TextureLoader().load(url,t=>{t.magFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;});
    tool.add(new THREE.Mesh(new THREE.PlaneGeometry(.36,.36),mat('#fff',{map:texs[id],alphaTest:.5,side:THREE.DoubleSide})));
  };
  return (id,swing,visible,item,url,walk=0)=>{
    tool.visible=!!url;
    if(url&&item!==shownItem){shownItem=item;held(item,url);}
    hand.visible=visible;
    hand.position.set(.42-swing*.15+Math.sin(walk*.5)*.02,-.36-swing*.12-Math.abs(Math.cos(walk*.5))*(walk?.025:0),-.7-swing*.1);hand.rotation.x=-swing*.8;
    cube.visible=!!id;
    if(id&&id!==shown){shown=id;for(let i=0;i<uv.count;i++)uv.setX(i,(BLOCKS[id].t[1]+orig[i*2])/TILES);uv.needsUpdate=true;}
  };
}
