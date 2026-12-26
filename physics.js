// Minecraft uslubidagi blok fizikasi: to'kiluvchi qum, oqadigan suv va lava
const SAND=4,WATER=7,LAVA=63,STONE=3,SIDES=[[1,0],[-1,0],[0,1],[0,-1]];
export function makePhysics(world){
  const q=new Map(),level=new Map();
  const key=(x,y,z)=>world.dim+','+x+','+y+','+z,fluid=id=>id===WATER||id===LAVA;
  function wake(x,y,z){
    for(const [a,b,c] of [[0,0,0],[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
      const k=key(x+a,y+b,z+c);if(!q.has(k))q.set(k,{d:world.dim,x:x+a,y:y+b,z:z+c,t:0});
    }
  }
  function step(x,y,z){
    const id=world.get(x,y,z);
    if(id===SAND){const u=world.get(x,y-1,z);if(y>1&&(u===0||fluid(u))&&world.set(x,y-1,z,SAND))world.set(x,y,z,0);return;}
    if(!fluid(id))return;
    const other=id===WATER?LAVA:WATER;
    if([[0,1,0],...SIDES.map(([a,c])=>[a,0,c])].some(([a,b,c])=>world.get(x+a,y+b,z+c)===other)){if(id===LAVA)world.set(x,y,z,STONE);return;}
    const l=level.get(key(x,y,z))??0,flow=(a,b,c,n)=>{if(world.get(a,b,c)!==0)return;level.set(key(a,b,c),n);world.set(a,b,c,id);};
    const u=world.get(x,y-1,z);
    if(u===0)flow(x,y-1,z,1);
    else if(u!==id&&l<(id===WATER?5:3))for(const [a,c] of SIDES)flow(x+a,y,z+c,l+1);
  }
  return {wake,update(dt){
    let n=0;
    for(const [k,e] of [...q]){
      if(e.d!==world.dim){q.delete(k);continue;}
      e.t+=dt;const id=world.get(e.x,e.y,e.z);
      if(e.t<(id===LAVA?.6:id===WATER?.25:.08))continue;
      q.delete(k);step(e.x,e.y,e.z);if(++n>60)break;
    }
  }};
}
