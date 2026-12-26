import * as THREE from './lib/three.module.js';
import {isSolid} from './blocks.js';
import {model} from './models3d.js';
// o'qlar faqat otgan o'yinchida hisoblanadi
export class Arrows{
  constructor(scene,world){this.scene=scene;this.w=world;this.list=[];}
  shoot(pos,dir){
    const m=new THREE.Group(),a=model('oq');a.rotation.x=Math.PI/2;a.scale.setScalar(.6);m.add(a);m.position.copy(pos).addScaledVector(dir,.6);this.scene.add(m);
    this.list.push({m,v:dir.clone().multiplyScalar(26),t:0,d:this.w.dim});
  }
  update(dt,mobs,onHit){
    for(let i=this.list.length-1;i>=0;i--){
      const a=this.list[i],q=a.m.position;a.t+=dt;a.v.y-=12*dt;
      let gone=a.t>4||a.d!==this.w.dim;
      for(let s=0;s<6&&!gone;s++){
        q.addScaledVector(a.v,dt/6);
        if(isSolid(this.w.get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)))){gone=true;break;}
        for(const mob of mobs.list){
          if(mob.dead)continue;const p=mob.body.pos,r=mob.T.r??.6,cy=p.y+(mob.T.boss?1.1:mob.T.fly?1:mob.T.h??.7);
          if(Math.hypot(q.x-p.x,q.y-cy,q.z-p.z)<r+.15){const d=a.v.clone().normalize();onHit(mob,d);gone=true;break;}
        }
      }
      a.m.lookAt(q.x+a.v.x,q.y+a.v.y,q.z+a.v.z);
      if(gone){this.scene.remove(a.m);this.list.splice(i,1);}
    }
  }
}
