import * as THREE from './lib/three.module.js';
import {model,prop} from './models3d.js';
import {CFG} from './config.js';
import {BLOCKS,TILES,CURVE,makeAtlas,isSolid,isRail,isDoor,boxOf} from './blocks.js';
const S=CFG.size,H=CFG.height;
// [normal, 4 corners, shade]; corner order: bottom-left, bottom-right, top-left, top-right
const FACES=[
 [[1,0,0],[[1,0,1],[1,0,0],[1,1,1],[1,1,0]],.8],
 [[-1,0,0],[[0,0,0],[0,0,1],[0,1,0],[0,1,1]],.8],
 [[0,1,0],[[0,1,1],[1,1,1],[0,1,0],[1,1,0]],1],
 [[0,-1,0],[[0,0,0],[1,0,0],[0,0,1],[1,0,1]],.5],
 [[0,0,1],[[0,0,1],[1,0,1],[0,1,1],[1,1,1]],.65],
 [[0,0,-1],[[1,0,0],[0,0,0],[1,1,0],[0,1,0]],.65]];
export class World{
  constructor(scene,seed,all,gen=2){
    this.gen=gen;this.blockLight=new Set();this.day={value:1};this.scene=scene;this.seed=seed;this.data=new Map();this.meshes=new Map();this.dirty=new Set();
    this.all={0:{},1:{},2:{},...all};this.dim=0;this.edits=this.all[0];this.swing=new Map();
    const map=makeAtlas();
    this.solid=new THREE.MeshBasicMaterial({map,vertexColors:true,alphaTest:.5});
    this.water=new THREE.MeshBasicMaterial({map,vertexColors:true,transparent:true,opacity:.7,depthWrite:false});
    // kunduzgi yorug'lik va mash'ala nuri alohida: tunda mash'ala o'chmaydi
    this.propMat=new THREE.MeshBasicMaterial({vertexColors:true});
    for(const m of [this.solid,this.water,this.propMat])m.onBeforeCompile=s=>{
      s.uniforms.uDay=this.day;
      s.vertexShader='attribute vec3 lamp;\nvarying vec3 vLamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLamp=lamp;');
      s.fragmentShader='uniform float uDay;\nvarying vec3 vLamp;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=max(vColor.rgb*uDay,vLamp);');
    };
  }
  rand(x,z){const n=Math.sin(x*127.1+z*311.7+this.seed)*43758.5453;return n-Math.floor(n);}
  ore(x,y,z){const r=this.rand(x*13+y*101,z*7+y*57);return r>.955&&y<28?17:r>.95&&y<16?18:r>.944&&y<12?19:3;}
  noise(x,z){
    const X=Math.floor(x),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(z-Z);
    const a=this.rand(X,Z),b=this.rand(X+1,Z),c=this.rand(X,Z+1),d=this.rand(X+1,Z+1);
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
  }
  clear(){for(const k of [...this.meshes.keys()])this.remove(k);this.data.clear();this.dirty.clear();this.ld=null;this.lx=this.lz=undefined;}
  setDim(d){this.clear();this.dim=d;this.edits=this.all[d];}
  reset(seed,all,gen=2){this.seed=seed;this.gen=gen;this.all={0:{},1:{},2:{},...all};this.setDim(0);}
  // boshqa o'yinchi o'zgartirishi (boshqa olamda ham bo'lishi mumkin)
  put(d,x,y,z,id){
    if(d===this.dim)return this.set(x,y,z,id);
    if(y<1||y>=H)return false;
    const cx=Math.floor(x/S),cz=Math.floor(z/S);
    (this.all[d][cx+','+cz]||={})[(y*S+z-cz*S)*S+x-cx*S]=id;return true;
  }
  // yuqoridan pastga birinchi qattiq blok balandligi
  surface(x,z){for(let y=H-1;y>0;y--){const id=this.get(x,y,z);if(isSolid(id)&&id!==6&&id!==60)return y;}return -1;}
  star(x,z){ // yulduz olami: orolning usti va qalinligi
    const d=Math.hypot(x-8,z-8),n=this.noise(x/26+9,z/26+9);
    if(d<22)return [32,Math.floor(3+(22-d)*.55)];
    if(n<.63||d<30)return null;
    return [28+Math.floor(this.noise(x/40,z/40)*10),Math.floor((n-.62)*28)+1];
  }
  ember(x,z){
    if(Math.hypot(x-8,z-8)<9)return 22;
    return Math.floor(9+this.noise(x/22+5,z/22+5)*20+this.noise(x/7,z/7)*3);
  }
  generate(cx,cz,set){
    const dim=this.dim;
    for(let x=0;x<S;x++)for(let z=0;z<S;z++){
      const wx=cx*S+x,wz=cz*S+z,r=this.rand(wx*5+11,wz*9+2);
      if(dim===1){
        const i=this.star(wx,wz);if(!i)continue;const [top,deep]=i;
        for(let y=top-deep;y<=top;y++)set(x,y,z,this.rand(wx*13+y*101,wz*7+y*57)>.975?57:55);
        const d=Math.hypot(wx-8,wz-8);
        if(r>.994&&d>12){const h=5+(r*1000|0)%9;for(let y=1;y<=h;y++)set(x,top+y,z,56);set(x,top+h+1,z,58);}
      }else{
        const h=this.ember(wx,wz);
        for(let y=0;y<=h;y++){const q=this.rand(wx*13+y*101,wz*7+y*57);set(x,y,z,y===h&&h<19?62:q>.975&&y<h-1?65:q>.96?64:61);}
        for(let y=h+1;y<=15;y++)set(x,y,z,63);
        if(r>.992&&h>16&&Math.hypot(wx-8,wz-8)>10){for(let y=1;y<4;y++)set(x,h+y,z,56);set(x,h+4,z,64);}
      }
    }
    if(dim===1)for(let x=-2;x<S+2;x++)for(let z=-2;z<S+2;z++){ // yulduz daraxtlari
      const wx=cx*S+x,wz=cz*S+z,i=this.star(wx,wz);
      if(!i||this.rand(wx*3+17,wz*5+13)<.99||Math.hypot(wx-8,wz-8)<9)continue;
      const top=i[0];
      for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++)if(Math.abs(a)+Math.abs(c)<4)set(x+a,top+5,z+c,60);
      for(let dy=1;dy<=5;dy++)set(x,top+dy,z,59);set(x,top+6,z,60);
    }
    // qaytish darvozasi
    const y=dim===1?33:23,px=12-cx*S,pz=8-cz*S;set(px,y,pz,dim===1?53:54);
  }
  noise3(x,y,z){
    const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);
    const h=(a,b,c)=>this.rand(a+b*57,c+b*131),l=(a,b,t)=>a+(b-a)*t;
    return l(l(l(h(X,Y,Z),h(X+1,Y,Z),u),l(h(X,Y+1,Z),h(X+1,Y+1,Z),u),v),l(l(h(X,Y,Z+1),h(X+1,Y,Z+1),u),l(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),u),v),w);
  }
  // g'or: ikki shovqin kesishgan joyda uzun yo'lak hosil bo'ladi
  cave(x,y,z){return Math.abs(this.noise3(x/17,y/11,z/17)-.5)<.075&&Math.abs(this.noise3(x/19+31,y/13+7,z/19+53)-.5)<.11;}
  caveField(cx,cz){
    const n=5,ny=H/4+1,a=new Float32Array(n*n*ny),b=new Float32Array(n*n*ny);
    for(let j=0;j<ny;j++)for(let k=0;k<n;k++)for(let i=0;i<n;i++){
      const x=cx*S+i*4,y=j*4,z=cz*S+k*4,q=(j*n+k)*n+i;
      a[q]=this.noise3(x/17,y/11,z/17);b[q]=this.noise3(x/19+31,y/13+7,z/19+53);
    }
    return (x,y,z)=>{
      const i=x>>2,j=y>>2,k=z>>2,u=(x&3)/4,v=(y&3)/4,w=(z&3)/4,q=(j*n+k)*n+i;
      const at=f=>{const l=p=>f[p]+(f[p+1]-f[p])*u,m=p=>l(p)+(l(p+n)-l(p))*w,low=m(q);return low+(m(q+n*n)-low)*v;};
      return Math.abs(at(a)-.5)<.075&&Math.abs(at(b)-.5)<.11;
    };
  }
  // choyxona (va cho'lda minora) joylari; faqat yangi dunyolarda
  site(gx,gz){
    const k=gx+','+gz;this.sites||=new Map();if(this.sitesSeed!==this.seed){this.sites.clear();this.sitesSeed=this.seed;}
    if(this.sites.has(k))return this.sites.get(k);
    let s=null;const home=gx===0&&gz===0;
    const x=home?26:gx*96+20+(this.rand(gx*31+5,gz*17+9)*56|0),z=home?26:gz*96+20+(this.rand(gx*13+2,gz*41+3)*56|0);
    const h=Math.max(this.heightAt(x,z),CFG.sea+1),b=this.biome(x,z);
    if(home||(this.rand(gx*7+1,gz*3+8)<.5&&this.heightAt(x,z)>CFG.sea+1&&h<48))s={x,z,h,tower:!home&&b==='desert'};
    this.sites.set(k,s);return s;
  }
  near(wx,wz){const s=this.site(Math.floor(wx/96),Math.floor(wz/96));return s&&Math.abs(wx-s.x)<=6&&Math.abs(wz-s.z)<=6?s:null;}
  build3(cx,cz,set){
    for(let x=0;x<S;x++)for(let z=0;z<S;z++){
      const wx=cx*S+x,wz=cz*S+z,s=this.near(wx,wz);if(!s)continue;
      const a=wx-s.x,b=wz-s.z,h=s.h,A=Math.abs(a),B=Math.abs(b),m=Math.max(A,B);
      for(let y=h-4;y<h;y++)set(x,y,z,s.tower?4:2);
      set(x,h,z,m<=4?(s.tower?12:(a+b&1?10:12)):s.tower?4:1);
      for(let y=h+1;y<h+16;y++)set(x,y,z,0);
      if(s.tower){ // cho'ldagi qadimiy minora
        if(m===3){for(let y=1;y<=11;y++)if(!(b===3&&a===0&&y<3))set(x,h+y,z,y%4===0?10:46);}
        if(m<=3)set(x,h+12,z,m===3?((a+b&1)?46:0):46);
        if(m<=1)set(x,h+13,z,43);
        if(a===0&&b===-2)set(x,h+1,z,29);
        if(A===2&&B===2)set(x,h+1,z,48);
        continue;
      }
      if(A===4&&B===4){for(let y=1;y<=3;y++)set(x,h+y,z,5);}
      if(m<=5)set(x,h+4,z,m===5?43:m===4?10:8);
      if(m<=2)set(x,h+5,z,43);if(m<=1)set(x,h+6,z,43);
      if(a===-2&&b===3)set(x,h+1,z,98);
      if(a===3&&b===3)set(x,h+1,z,49);
      if(a===3&&b===-3)set(x,h+1,z,29);
      if(A===3&&B===0)set(x,h+1,z,31);
      if((a===-4&&b===0)||(a===4&&b===0)||(b===-4&&a===0))set(x,h+1,z,48);
    }
  }
  heightAt(x,z){
    const m=Math.max(0,this.noise(x/90,z/90)-.5);
    return Math.floor(12+this.noise(x/48,z/48)*16+this.noise(x/12,z/12)*4+m*44);
  }
  biome(x,z){
    const t=this.noise(x/130+40,z/130+40);if(t>.62)return 'desert';if(t<.33)return 'snow';
    const h=this.noise(x/100+90,z/100+90);
    return h>.65?'cherry':h<.32?'savanna':t>.52?'jungle':h<.44?'tulip':'forest';
  }
  chunk(cx,cz){
    const k=cx+','+cz;let d=this.data.get(k);if(d)return d;
    d=new Uint8Array(S*S*H);
    const set=(x,y,z,id)=>{if(x>=0&&x<S&&z>=0&&z<S&&y>=0&&y<H)d[(y*S+z)*S+x]=id;};
    if(this.dim){this.generate(cx,cz,set);return this.finish(k,d);}
    const cave=this.gen>1?this.caveField(cx,cz):null;
    for(let x=0;x<S;x++)for(let z=0;z<S;z++){
      const wx=cx*S+x,wz=cz*S+z,h=this.heightAt(wx,wz),b=this.biome(wx,wz);
      const top=b==='desert'||h<=CFG.sea+1?4:b==='snow'?9:b==='savanna'?76:1;
      for(let y=0;y<=h;y++)set(x,y,z,y===h?top:y>h-4?(top===4?4:2):this.rand(wx*13+y*101,wz*7+y*57)>.97?16:this.ore(wx,y,wz));
      for(let y=h+1;y<=CFG.sea;y++)set(x,y,z,7);
      let open=false;
      if(this.gen>1){
        const limit=h>CFG.sea+2?h:h-5;
        const shore=Math.min(this.heightAt(wx+1,wz),this.heightAt(wx-1,wz),this.heightAt(wx,wz+1),this.heightAt(wx,wz-1));
        for(let y=2;y<=limit;y++)if(!(y<=CFG.sea&&y>shore-2)&&cave(x,y,z)){set(x,y,z,y<=4?63:0);if(y===h)open=true;}
        if(open)continue;
        if(b==='savanna'&&h>CFG.sea+1&&this.rand(wx*11+5,wz*3+19)>.994){set(x,h+1,z,97);continue;}
      }
      const q=this.rand(wx*7+3,wz*11+5);
      if(top===1&&q>.99)set(x,h+1,z,b==='forest'?11:66);
      else if(top===1&&b==='tulip'&&q>.8)set(x,h+1,z,q>.9?66:67);
      else if(b==='forest'&&top===1&&q<.012)set(x,h+1,z,67);
      else if(b==='desert'&&h>CFG.sea+1&&q>.992)for(let y=1;y<=2+(q*1000|0)%2;y++)set(x,h+y,z,68);
    }
    // trees cross chunk borders, so scan a 2-block margin
    for(let x=-2;x<S+2;x++)for(let z=-2;z<S+2;z++){
      const wx=cx*S+x,wz=cz*S+z,h=this.heightAt(wx,wz);
      const b=this.biome(wx,wz),need={forest:.985,snow:.985,cherry:.98,savanna:.995,jungle:.96,tulip:.997}[b];
      if(h<=CFG.sea+1||!need||this.rand(wx*3+7,wz*5+1)<need)continue;
      if(this.gen>1){const s=this.site(Math.floor(wx/96),Math.floor(wz/96));if(s&&Math.abs(wx-s.x)<=8&&Math.abs(wz-s.z)<=8)continue;if(x>=0&&x<S&&z>=0&&z<S&&h>CFG.sea+2&&!d[(h*S+z)*S+x])continue;}
      const leaf=b==='cherry'?69:6,tall=b==='jungle'?4:0;
      if(b==='savanna'){for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++)if(Math.abs(a)+Math.abs(c)<4){set(x+a,h+5,z+c,leaf);if(Math.abs(a)+Math.abs(c)<2)set(x+a,h+6,z+c,leaf);}}
      else for(let dy=3;dy<=6;dy++){const r=dy>4?1:2;for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++)set(x+a,h+dy+tall,z+c,leaf);}
      for(let dy=1;dy<=4+tall;dy++)set(x,h+dy,z,5);
    }
    if(this.gen>1)this.build3(cx,cz,set);
    return this.finish(k,d);
  }
  finish(k,d){
    const e=this.edits[k];if(e)for(const i in e)d[i]=e[i];
    this.data.set(k,d);return d;
  }
  get(x,y,z){
    if(y<0)return this.dim===1?0:3;if(y>=H)return 0;
    const cx=Math.floor(x/S),cz=Math.floor(z/S);
    if(cx!==this.lx||cz!==this.lz){this.ld=this.chunk(cx,cz);this.lx=cx;this.lz=cz;}
    return this.ld[(y*S+(z-cz*S))*S+(x-cx*S)];
  }
  set(x,y,z,id){
    if(y<1||y>=H)return false;
    const cx=Math.floor(x/S),cz=Math.floor(z/S),lx=x-cx*S,lz=z-cz*S,i=(y*S+lz)*S+lx,k=cx+','+cz;
    const old=this.chunk(cx,cz)[i];
    if(isDoor(old)&&isDoor(id)&&(old^id)===4)this.swing.set(x+','+y+','+z,id&4?-Math.PI/2:Math.PI/2);
    this.chunk(cx,cz)[i]=id;(this.edits[k]||={})[i]=id;this.dirty.add(k);
    // mash'ala yoki tom o'zgarsa yorug'lik qo'shni chunklarga ham ta'sir qiladi
    if(id===48||old===48)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)this.dirty.add((cx+a)+','+(cz+b));
    if(lx===0)this.dirty.add((cx-1)+','+cz);if(lx===S-1)this.dirty.add((cx+1)+','+cz);
    if(lz===0)this.dirty.add(cx+','+(cz-1));if(lz===S-1)this.dirty.add(cx+','+(cz+1));
    return true;
  }
  remove(k){const m=this.meshes.get(k);if(!m)return;m.forEach(o=>{this.scene.remove(o);o.geometry?.dispose();o.traverse(c=>c.userData.own&&c.geometry.dispose());});this.meshes.delete(k);}
  build(cx,cz){
    const doors=[];
    const k=cx+','+cz,d=this.chunk(cx,cz),parts=[0,1].map(()=>({p:[],u:[],c:[],i:[],l:[]}));
    const tops=new Int16Array((S+2)*(S+2)).fill(-1),lamps=[];
    const top=(x,z)=>{const key=(z-cz*S+1)*(S+2)+x-cx*S+1;let t=tops[key];if(t<0){for(t=H-1;t>0;t--){const id=this.get(x,t,z);if(id&&isSolid(id)&&id!==6&&id!==60&&id!==69&&id!==13)break;}tops[key]=t;}return t;};
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const n=this.chunk(cx+a,cz+b);for(let i=n.indexOf(48);i>=0;i=n.indexOf(48,i+1))lamps.push([(cx+a)*S+i%S+.5,(i/(S*S)|0)+.6,(cz+b)*S+(i/S|0)%S+.5]);}
    // [osmon yorug'ligi, mash'ala nuri]
    const lightAt=(x,y,z)=>{
      const depth=top(x,z)-y,sky=this.dim||depth<=0?1:Math.max(.16,1-depth*.11);
      let lamp=0;for(const q of lamps){const d=Math.hypot(q[0]-x-.5,q[1]-y-.5,q[2]-z-.5);if(d<9)lamp=Math.max(lamp,Math.min(1,1.2-d/8));}
      return [sky,lamp];
    };
    for(let y=0;y<H;y++)for(let z=0;z<S;z++)for(let x=0;x<S;x++){
      const id=d[(y*S+z)*S+x];if(!id)continue;
      const g=parts[id===7?1:0],wx=cx*S+x,wz=cz*S+z;
      const def=BLOCKS[id];
      if(def.prop){
        const m=prop(def.prop,this.propMat,...(id===48?[1,1]:lightAt(wx,y,wz)));
        if(id===98){m.position.set(wx+1,y,wz+1);m.rotation.y=Math.PI;const npc=model('savdogar');npc.position.set(wx+.5,y,wz-.2);npc.rotation.y=Math.PI;doors.push(npc);this.scene.add(npc);}
        else m.position.set(wx,y,wz);
        doors.push(m);this.scene.add(m);continue;
      }
      if(def.rail){const s=g.c.length;this.rail(g,id,wx,y,wz);this.tint(g,s,lightAt(wx,y,wz));continue;}
      if(def.plant){const s=g.c.length;this.plant(g,id,wx,y,wz);this.tint(g,s,id===48?[1,1]:lightAt(wx,y,wz));continue;}
      if(def.door){doors.push(this.door(id,wx,y,wz));continue;}
      for(const [n,corners,shade] of FACES){
        const nb=this.get(wx+n[0],y+n[1],wz+n[2]),see=nb===13||nb===7||BLOCKS[nb]?.see;
        if(nb&&(!see||(nb===id&&!def.h))&&!(def.h&&n[1]>0))continue;
        const tile=BLOCKS[id].t[n[1]>0?0:n[1]<0?2:1],start=g.p.length/3;
        const [sky,lamp]=id===7?[1,0]:lightAt(wx+n[0],y+n[1],wz+n[2]);
        corners.forEach((v,j)=>{
          g.p.push(wx+v[0],y+v[1]*(def.h??1),wz+v[2]);
          g.u.push((tile+(j%2?.99:.01))/TILES,j>1?.99:.01);
          let l=id===63||id===64||id===58||id===53||id===54?1:shade;
          if(this.ao&&l<=1&&id!==63){
            const [a,b]=[0,1,2].filter(i=>!n[i]),o=[wx+n[0],y+n[1],wz+n[2]];
            const hit=(u,w)=>{const c=[...o];c[a]+=u*(v[a]*2-1);c[b]+=w*(v[b]*2-1);const k=this.get(...c);return k!==13&&!BLOCKS[k]?.see&&isSolid(k)?1:0;};
            l*=1-.17*(hit(1,0)+hit(0,1)+hit(1,1));
          }
          const glow=id===63||id===64||id===58||id===53||id===54;
          g.c.push(l*sky,l*sky,l*sky);const q=glow?l:l*lamp;g.l.push(q,q,q);
        });
        g.i.push(start,start+1,start+2,start+2,start+1,start+3);
      }
    }
    this.remove(k);
    this.meshes.set(k,parts.map((q,n)=>{
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(q.u,2));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(q.c,3));
      geo.setAttribute('lamp',new THREE.Float32BufferAttribute(q.l,3));
      geo.setIndex(q.i);geo.computeBoundingSphere();
      const mesh=new THREE.Mesh(geo,n?this.water:this.solid);this.scene.add(mesh);return mesh;
    }).concat(doors));
    this.dirty.delete(k);
  }
  tint(g,s,[sky,lamp]){for(let i=s;i<g.c.length;i++){g.c[i]*=sky;g.l.push(lamp);}}
  plant(g,id,x,y,z){
    const tile=BLOCKS[id].t[0];
    for(const [a,b,c,d] of [[.15,.15,.85,.85],[.15,.85,.85,.15]])for(const flip of [0,1]){
      const s=g.p.length/3,pts=[[a,0,b],[c,0,d],[a,1,b],[c,1,d]];
      pts.forEach(([u,v,w],j)=>{g.p.push(x+u,y+v*.9,z+w);g.u.push((tile+(j%2?.99:.01))/TILES,j>1?.99:.01);g.c.push(1,1,1);});
      g.i.push(...(flip?[0,2,1,2,3,1]:[0,1,2,2,1,3]).map(n=>s+n));
    }
  }
  // eshik alohida obyekt: oshiq-moshiq atrofida aylanadi
  door(id,x,y,z){
    const [x0,z0,x1,z1]=boxOf(id),side=(id-80)%4,open=(id-80)&4;
    // oshiq-moshiq: yopiq va ochiq holat uchun umumiy burchak
    const hinge=[[0,0],[1,0],[1,1],[0,1]][side];
    const geo=new THREE.BoxGeometry(x1-x0,1,z1-z0),uv=geo.attributes.uv,tile=BLOCKS[id].t[0];
    for(let i=0;i<uv.count;i++)uv.setX(i,(tile+.01+uv.getX(i)*.98)/TILES);
    geo.setAttribute('color',new THREE.Float32BufferAttribute(new Array(uv.count*3).fill(open?.9:1),3));
    geo.translate((x0+x1)/2-hinge[0],.5,(z0+z1)/2-hinge[1]);
    const m=new THREE.Mesh(geo,this.solid);m.position.set(x+hinge[0],y,z+hinge[1]);
    m.userData.key=x+','+y+','+z;m.rotation.y=this.swing.get(m.userData.key)||0;this.scene.add(m);return m;
  }
  animate(dt){
    if(!this.swing.size)return;
    for(const [key,a] of this.swing){const v=Math.sign(a)*Math.max(0,Math.abs(a)-dt*7);v?this.swing.set(key,v):this.swing.delete(key);}
    for(const list of this.meshes.values())for(const m of list)if(m.userData.key)m.rotation.y=this.swing.get(m.userData.key)||0;
  }
  // qo'shni relslarga qarab yo'nalish va burilish tanlanadi
  rail(g,id,x,y,z){
    const has=(a,b)=>[0,1,-1].some(dy=>isRail(this.get(x+a,y+dy,z+b)));
    const n=has(0,-1),s=has(0,1),e=has(1,0),w=has(-1,0);
    let tile=BLOCKS[id].t[0],turn=(e||w)&&!n&&!s?1:0;
    if(id===50&&n+s+e+w===2&&(n!==s)){tile=CURVE;turn=s&&e?0:s&&w?3:n&&w?2:1;}
    let uv=[[0,0],[1,0],[0,1],[1,1]];
    for(let i=0;i<turn;i++)uv=uv.map(([u,v])=>[v,1-u]);
    const start=g.p.length/3;
    [[0,1],[1,1],[0,0],[1,0]].forEach(([a,c],j)=>{g.p.push(x+a,y+.06,z+c);g.u.push((tile+uv[j][0]*.98+.01)/TILES,uv[j][1]*.98+.01);g.c.push(1,1,1);});
    g.i.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  update(px,pz){
    const cx=Math.floor(px/S),cz=Math.floor(pz/S),R=CFG.radius;
    if(this.dirty.size){
      const list=[...this.dirty].filter(k=>this.meshes.has(k)).map(k=>k.split(',').map(Number));
      list.sort((p,q)=>Math.hypot(p[0]-cx,p[1]-cz)-Math.hypot(q[0]-cx,q[1]-cz));
      const start=performance.now();
      for(const c of list){this.build(...c);if(performance.now()-start>8)break;}
      for(const k of this.dirty)if(!this.meshes.has(k))this.dirty.delete(k);
      if(list.length)return;
    }
    for(const k of this.meshes.keys()){const [a,b]=k.split(',').map(Number);if(Math.max(Math.abs(a-cx),Math.abs(b-cz))>R+1)this.remove(k);}
    for(let r=0;r<=R;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      if(!this.meshes.has((cx+a)+','+(cz+b))){this.build(cx+a,cz+b);return;}
    }
  }
}
