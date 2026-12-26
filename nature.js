// Realistik o'simliklar (yaproq, maysa, gul) va to'lqinli suv
import * as THREE from './lib/three.module.js';
import {BLOCKS} from './blocks.js';
const rnd=(a,b)=>a+Math.random()*(b-a),R=16,MAX=2200;
function clump(n,grass){
  const p=[],c=[];
  for(let i=0;i<n;i++){
    const s=rnd(.65,1.15);let t;
    if(grass){const x=rnd(-.45,.45),z=rnd(-.45,.45),h=rnd(.18,.45);t=[[x-.035,0,z],[x+.035,0,z],[x+rnd(-.12,.12),h,z+rnd(-.12,.12)]];}
    else{const o=new THREE.Vector3().randomDirection().multiplyScalar(rnd(.55,.95)),a=new THREE.Vector3().randomDirection().multiplyScalar(.26),b=new THREE.Vector3().randomDirection().multiplyScalar(.15);
      t=[o.clone().add(a),o.clone().add(b),o.clone().sub(a)].map(v=>v.toArray());}
    t.forEach((v,k)=>{p.push(...v);const l=grass?(k===2?s*1.2:s*.7):s;c.push(l,l,l);});
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g;
}
export function makeNature(scene,world){
  const time={value:0};
  const sway=(m,amp)=>{m.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;transformed.x+=sin(uT*1.8+ph+position.y*3.)*${amp}*${amp>.05?'position.y':'1.'};`);};return m;};
  const layer=(geo,amp)=>{const m=new THREE.InstancedMesh(geo,sway(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),amp),MAX);m.frustumCulled=false;m.count=0;scene.add(m);return m;};
  const leaves=layer(clump(70),.03),grass=layer(clump(26,true),.22);
  const flower=layer(new THREE.OctahedronGeometry(.08),.04);flower.material.vertexColors=false;
  const M=new THREE.Matrix4(),C=new THREE.Color(),put=(m,x,y,z,col)=>{if(m.count>=MAX)return;M.makeTranslation(x,y,z);m.setMatrixAt(m.count,M);m.setColorAt(m.count,C.set(col));m.count++;};
  let last='',wait=0;
  function scan(px,py,pz){
    for(const m of [leaves,grass,flower])m.count=0;
    // yaqindan uzoqqa: joy tugasa, uzoqdagilar tushib qoladi
    for(let r=0;r<=R;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;
      for(let y=py-6;y<=py+12;y++){
        const x=px+a,z=pz+b,id=world.get(x,y,z);
        if(id===1&&world.get(x,y+1,z)===0){
          const h=Math.abs((x*73856093^z*19349663)%97);
          put(grass,x+.5,y+1,z+.5,['#6fb23a','#83bd3e','#5a9a2e'][h%3]);
          if(h<7)put(flower,x+.3+h*.06,y+1.34,z+.6,['#ffe14d','#ff5a4d','#ffffff','#7aa8ff'][h%4]);
        }else if(/barg/i.test(BLOCKS[id]?.name??'')&&[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([i,j,k])=>world.get(x+i,y+j,z+k)===0)){
          put(leaves,x+.5,y+.5,z+.5,/gilos/i.test(BLOCKS[id].name)?'#ee9cc2':'#438c2c');
        }
      }
    }
    for(const m of [leaves,grass,flower]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  }
  return {
    water(m){const old=m.onBeforeCompile;m.opacity=.82;m.onBeforeCompile=(s,r)=>{old.call(m,s,r);s.uniforms.uT=time;
      s.vertexShader='uniform float uT;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vW=(modelMatrix*vec4(position,1.)).xyz;transformed.y+=sin(vW.x*1.3+uT*1.6)*.04+cos(vW.z*1.7+uT*1.2)*.04-.08;`);
      s.fragmentShader='uniform float uT;varying vec3 vW;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
        vec3 n=normalize(vec3(sin(vW.x*2.3+uT*1.7+vW.z)*.11,1.,cos(vW.z*2.9-uT*1.3+vW.x*.6)*.11)),v=normalize(cameraPosition-vW);
        float f=pow(1.-max(dot(n,v),0.),3.),g=pow(max(dot(reflect(-v,n),normalize(vec3(.4,.6,.3))),0.),90.);
        float day=clamp(dot(gl_FragColor.rgb,vec3(.6,1.,1.4)),0.,1.);
        gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(.3,.72,.82),vec3(.42,.66,.9)*day,f*.5)+g*day;`);};m.needsUpdate=true;},
    update(dt,p,light,on){
      time.value+=dt;wait-=dt;
      for(const m of [leaves,grass,flower]){m.visible=on;m.material.color.setScalar(light);}
      if(!on||wait>0)return;wait=.7;
      const x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z),k=[world.dim,x>>1,y>>1,z>>1].join();
      if(k!==last||(last='',Math.random()<.5)){last=k;scan(x,y,z);}
    }
  };
}
