import * as THREE from './lib/three.module.js';
export function makeFX(scene){
  const bits=[],geo=new THREE.BoxGeometry(.12,.12,.12);
  const stages=[1,2,3,4].map(s=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#000c';
    for(let a=0;a<s+2;a++){let x=8,y=8;for(let n=0;n<s*3;n++){x+=Math.round(Math.cos(a*2.4)+Math.sin(n*5+a)*.7);y+=Math.round(Math.sin(a*2.4)+Math.cos(n*3+a)*.7);g.fillRect(x,y,1,1);}}
    const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return t;});
  const crack=new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:stages[0]}));
  crack.visible=false;scene.add(crack);let life=0;
  // barg va chang zarralari
  const flakes=[],flat=new THREE.PlaneGeometry(.2,.15),puff=new THREE.BoxGeometry(.11,.11,.11),mats={};
  const mat=c=>mats[c]||=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
  const flake=(geo,color,x,y,z,v,t,leaf)=>{
    if(flakes.length>110)return;
    const o=new THREE.Mesh(geo,mat(color));o.position.set(x,y,z);o.rotation.set(Math.random()*6,Math.random()*6,0);scene.add(o);flakes.push({o,v,t,leaf,p:Math.random()*6});
  };
  return {
    leaf(x,y,z,color){flake(flat,color,x,y,z,new THREE.Vector3((Math.random()-.3)*.5,-.55-Math.random()*.4,(Math.random()-.5)*.4),9,1);},
    dust(x,y,z,color,power=1){for(let i=0;i<2*power;i++)flake(puff,color,x+(Math.random()-.5)*.5,y+.05,z+(Math.random()-.5)*.5,new THREE.Vector3((Math.random()-.5)*1.6,.8+Math.random()*1.4*power,(Math.random()-.5)*1.6),.35+Math.random()*.25,0);},
    drift(dt,world){
      for(let i=flakes.length-1;i>=0;i--){
        const f=flakes[i],q=f.o.position;f.t-=dt;
        if(f.leaf){f.p+=dt*3;q.x+=Math.sin(f.p)*dt*.6;f.o.rotation.x+=dt*2.4;f.o.rotation.z=Math.sin(f.p)*.8;
          if(world.get(Math.floor(q.x),Math.floor(q.y-.05),Math.floor(q.z))){f.v.set(0,0,0);f.leaf=0;f.rest=1;f.t=Math.min(f.t,1.5);f.o.rotation.set(-Math.PI/2,0,f.p);}
        }else if(!f.rest){f.v.y-=6*dt;f.o.scale.setScalar(Math.min(1,f.t*3));}
        q.addScaledVector(f.v,dt);
        if(f.t<0){scene.remove(f.o);flakes.splice(i,1);}
      }
    },
    crack(p,f){crack.position.set(p[0]+.5,p[1]+.5,p[2]+.5);crack.material.map=stages[Math.min(3,f*4|0)];crack.visible=true;life=.5;},
    burst(p,color,n=14){crack.visible=false;const m=new THREE.MeshBasicMaterial({color});for(let i=0;i<n;i++){const o=new THREE.Mesh(geo,m);o.position.set(p[0]+Math.random(),p[1]+Math.random(),p[2]+Math.random());scene.add(o);bits.push({o,t:.6,v:new THREE.Vector3(Math.random()*4-2,Math.random()*4,Math.random()*4-2)});}},
    update(dt){
      if((life-=dt)<0)crack.visible=false;
      for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.v.y-=14*dt;b.o.position.addScaledVector(b.v,dt);if((b.t-=dt)<0){scene.remove(b.o);bits.splice(i,1);}}
    }
  };
}
