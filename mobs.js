import * as THREE from './lib/three.module.js';
import {Player} from './player.js';
import {model} from './models3d.js';
export const TYPES={
  qoy:{name:'Qo‘y',dim:0,hp:8,drops:[[21,2],[28,1]]},
  sigir:{name:'Sigir',dim:0,hp:12,drops:[[21,3],[28,2]]},
  tovuq:{name:'Tovuq',dim:0,hp:4,h:.4,drops:[[21,1],[73,2]]},
  tuya:{name:'Tuya',dim:0,hp:14,h:1.3,desert:1,drops:[[21,3],[28,3]]},
  soya:{name:'Soya',dim:0,bad:1,night:1,hp:12,dmg:3,h:1.2,drops:[[20,2]]},
  orgimchak:{name:'O‘rgimchak',dim:0,bad:1,night:1,hp:10,dmg:2,h:.4,fast:1,drops:[[11,1]]},
  // Yulduz olami
  kiyik:{name:'Yulduz kiyigi',dim:1,hp:14,h:1,drops:[[21,2],[70,1]]},
  koz:{name:'Bo‘shliq ko‘zi',dim:1,bad:1,fly:1,hp:14,dmg:3,drops:[[70,2]]},
  ajdar:{name:'Yulduz ajdari',dim:1,bad:1,fly:1,boss:1,hp:220,dmg:5,r:2,drops:[[74,1],[70,16],[27,4]]},
  // Cho'g' olami
  chogmax:{name:'Cho‘g‘ maxluq',dim:2,bad:1,hp:18,dmg:4,h:1.2,drops:[[71,1],[20,2]]},
  ruh:{name:'Olov ruhi',dim:2,bad:1,fly:1,hp:10,dmg:3,drops:[[20,3]]},
  toshbaqa:{name:'Kul toshbaqasi',dim:2,hp:20,h:.5,drops:[[21,2],[64,2]]}
};
let serial=0;
export class Mobs{
  constructor(scene,world){this.scene=scene;this.w=world;this.list=[];this.wait=0;}
  add(type,x,y,z,mid){
    const T=TYPES[type],g=model(type);this.scene.add(g);g.position.set(x,y,z);
    const m={mid:mid??Math.floor(Math.random()*1e6)*100+serial++%100,type,T,g,hp:T.hp,body:new Player(this.w,{x,y,z}),yaw:Math.random()*6.28,t:0,cool:0,flash:0,dead:0};
    this.list.push(m);return m;
  }
  remove(m){this.scene.remove(m.g);m.g.traverse(o=>{o.material?.dispose();});const i=this.list.indexOf(m);if(i>=0)this.list.splice(i,1);}
  clear(){for(const m of [...this.list])this.remove(m);}
  spawn(p,night){
    const dim=this.w.dim,a=Math.random()*6.28,far=14+Math.random()*10,x=p.x+Math.cos(a)*far,z=p.z+Math.sin(a)*far;
    const bx=Math.floor(x),bz=Math.floor(z),ground=dim?this.w.surface(bx,bz):this.w.heightAt(bx,bz);
    if(ground<1||(dim===0&&ground<=20)||(dim===2&&ground<16))return;
    const bad=dim===0?night&&Math.random()<.7:Math.random()<.55;
    if(this.list.filter(m=>!!m.T.bad===bad&&!m.T.boss).length>=(bad?5:7))return;
    const desert=dim===0&&this.w.biome(bx,bz)==='desert';
    const pool=Object.keys(TYPES).filter(k=>{const t=TYPES[k];return t.dim===dim&&!t.boss&&!!t.bad===bad&&(dim||bad||!!t.desert===desert);});
    if(!pool.length)return;
    const type=pool[Math.random()*pool.length|0];
    this.add(type,x,ground+(TYPES[type].fly?3:1.1),z);
  }
  // players: [{id,pos,safe}] — faqat shu olamdagilar; hurt(id,zarar)
  update(dt,players,night,hurt,boss){
    this.wait-=dt;
    if(this.wait<0){
      this.wait=2.5;this.spawn(players[Math.random()*players.length|0].pos,night);
      if(boss&&this.w.dim===1&&!this.list.some(m=>m.T.boss)&&players.some(p=>Math.hypot(p.pos.x-8,p.pos.z-8)<40))this.add('ajdar',34,46,8);
    }
    for(const m of [...this.list]){
      this.paint(m,dt);
      if(m.dead){if(m.dead<0)this.remove(m);continue;}
      const T=m.T,q=m.body.pos;
      let near=null,d=Infinity,any=Infinity;
      for(const p of players){const v=Math.hypot(p.pos.x-q.x,p.pos.z-q.z);any=Math.min(any,v);if(!p.safe&&v<d){d=v;near=p;}}
      if((!T.boss&&(any>45||(T.night&&!night)))||q.y<-5){this.remove(m);continue;}
      m.t-=dt;m.cool-=dt;
      const chase=T.bad&&near&&d<(T.boss?40:16);
      if(chase)m.yaw=Math.atan2(q.x-near.pos.x,q.z-near.pos.z);else if(m.t<0){m.t=2+Math.random()*4;m.yaw=Math.random()*6.28;m.go=Math.random()<.6;}
      if(T.boss){ // aylanib uchadi, vaqti-vaqti bilan hujum qiladi
        m.phase=(m.phase||0)+dt;const dive=chase&&m.phase%14>8;
        const a=m.phase*.35,tx=dive?near.pos.x:8+Math.cos(a)*20,ty=dive?near.pos.y:42+Math.sin(m.phase)*3,tz=dive?near.pos.z:8+Math.sin(a)*20;
        const vx=tx-q.x,vy=ty-q.y,vz=tz-q.z,l=Math.hypot(vx,vy,vz)||1,s=Math.min(l,(dive?9:7)*dt)/l;
        q.x+=vx*s;q.y+=vy*s;q.z+=vz*s;if(l>.5)m.yaw=Math.atan2(-vx,-vz);
      }else if(T.fly){
        const ty=chase?near.pos.y+.3:q.y+Math.sin(performance.now()/500+m.mid);
        if(chase?d>1:m.go){m.body.move('x',-Math.sin(m.yaw)*2.2*dt);m.body.move('z',-Math.cos(m.yaw)*2.2*dt);}
        m.body.move('y',Math.max(-1.5,Math.min(1.5,ty-q.y))*dt);
      }else{
        const go=chase?d>1:m.go,ox=q.x,oz=q.z;
        m.body.update(dt,0,go?(chase?(T.fast?-.95:-.6):-.25):0,m.yaw,m.blocked,false);
        m.blocked=go&&Math.hypot(q.x-ox,q.z-oz)<.001;
      }
      if(chase&&Math.hypot(near.pos.x-q.x,near.pos.z-q.z)<(T.r??1.3)&&Math.abs(near.pos.y-q.y)<(T.boss?3:1.6)&&m.cool<0){m.cool=1.2;hurt(near.id,T.dmg);}
      m.g.position.copy(q);m.g.rotation.y=m.yaw;
    }
  }
  paint(m,dt){
    // yurish, qanot qoqish va nafas olish
    const q=m.g.position,last=m.last||(m.last={x:q.x,z:q.z,phase:0,amp:0});
    const moved=Math.hypot(q.x-last.x,q.z-last.z);last.x=q.x;last.z=q.z;
    last.phase+=Math.min(moved,.5)*7;last.amp+=((moved>.002?.7:0)-last.amp)*Math.min(1,dt*10);
    const t=performance.now()/1000;
    for(const c of m.g.children){
      const u=c.userData;
      if(u.leg)c.rotation.x=Math.sin(last.phase)*last.amp*u.leg;
      else if(u.wing)c.rotation.z=Math.sin(t*4)*.45*u.wing;
    }
    m.g.scale.y=1+Math.sin(t*2+m.mid)*.015;
    m.flash-=dt;
    const red=m.flash>0||m.dead;
    if(red||m.red)for(const c of m.g.children){if(!c.userData.base)continue;c.material.color.copy(c.userData.base);if(red)c.material.color.lerp(new THREE.Color('#f00'),.6);}
    m.red=red;
    if(m.dead){m.dead-=dt;m.g.rotation.z=Math.min(1.57,(.6-m.dead)*4);}
  }
  // urilgan mobga zarar; o'lsa true
  damage(m,n,dx,dz){
    if(m.dead)return false;
    m.flash=.2;m.hp-=n;if(!m.T.boss){m.body.move('x',dx*.6);m.body.move('z',dz*.6);}
    if(m.hp>0)return false;m.dead=.6;return true;
  }
  snapshot(){const r=v=>Math.round(v*100)/100;return this.list.map(m=>[m.mid,m.type,r(m.body.pos.x),r(m.body.pos.y),r(m.body.pos.z),r(m.yaw),m.hp,m.dead?1:0]);}
  // boshqa o'yinchi boshqarayotgan moblarni ko'rsatish
  apply(list){
    const seen=new Set();
    for(const [mid,type,x,y,z,yaw,hp,dead] of list){
      if(!Object.hasOwn(TYPES,type)||![x,y,z,yaw,hp].every(Number.isFinite))continue;
      seen.add(mid);let m=this.list.find(o=>o.mid===mid)||this.add(type,x,y,z,mid);
      if(hp<m.hp)m.flash=.2;m.hp=hp;m.yaw=yaw;if(dead&&!m.dead)m.dead=.6;
      Object.assign(m.body.pos,{x,y,z});m.g.position.set(x,y,z);m.g.rotation.y=yaw;
    }
    for(const m of [...this.list])if(!seen.has(m.mid))this.remove(m);
  }
  aim(eye,dir){
    let best,bt=Infinity;
    for(const m of this.list){
      if(m.dead)continue;const v=new THREE.Vector3().copy(m.body.pos);v.y+=m.T.boss?1.1:m.T.fly?1:m.T.h??.7;v.sub(eye);
      const t=v.dot(dir),r=m.T.r??.6;if(t>0&&t<(m.T.boss?7:4)&&t<bt&&v.addScaledVector(dir,-t).length()<r){best=m;bt=t;}
    }
    return best;
  }
}
