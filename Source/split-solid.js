// SPDX-License-Identifier: MIT
// Cuts a finished solid into pieces that fit a printer, with matching pin holes across every cut.
export const inside=(polys,x,y)=>{let odd=false;for(const p of polys)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(a[1]>y!==b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])odd=!odd;}return odd;};
// Turns the cut axis into the third axis, and back.
export const turn=[[0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1],[0,1,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1],null],back=[[0,1,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1],[0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1],null];
export function splitSolid(mod,source,{bed,pins=true,gap=.2}){
 const {Manifold,CrossSection}=mod,made=[],keep=v=>(made.push(v),v);
 try{
  let solid=keep(source.rotate([90,0,0]));const b=solid.boundingBox(),size=b.max.map((v,i)=>v-b.min[i]),room=bed.map(v=>v-2);
  const cuts=size.map((s,i)=>{const n=Math.max(1,Math.ceil(s/room[i]-1e-6));return Array.from({length:n-1},(_,k)=>b.min[i]+s*(k+1)/n);}),total=cuts.reduce((n,c)=>n*(c.length+1),1);
  if(total>64)throw Error('This would need '+total+' pieces. Make it smaller or choose a larger bed.');
  const holes=[],pinSizes=[];let bare=0;
  if(pins)for(let axis=0;axis<3;axis++)for(const at of cuts[axis]){
   const turned=turn[axis]?keep(solid.transform(turn[axis])):solid,others=[(axis+1)%3,(axis+2)%3],[ua,va]=axis===2?[0,1]:others,regions=[];
   const edges=k=>[b.min[k],...cuts[k],b.max[k]];const eu=edges(ua),ev=edges(va);for(let i=0;i+1<eu.length;i++)for(let j=0;j+1<ev.length;j++)regions.push([eu[i],eu[i+1],ev[j],ev[j+1]]);
   const sections=new Map(),section=(r,depth)=>{const key=r;if(!sections.has(key)){let area=null;for(const d of [-depth,-depth/2,-.02,.02,depth/2,depth]){const s=keep(turned.slice(at+d));area=area?keep(area.intersect(s)):s;}sections.set(key,keep(area.offset(-(r+gap/2+1.4),'Round',2,24)).toPolygons());}return sections.get(key);};
   for(const [u0,u1,v0,v1]of regions){
    const test=keep(turned.slice(at)),raw=test.toPolygons();let any=false;for(let i=1;i<24&&!any;i++)for(let j=1;j<24&&!any;j++)any=inside(raw,u0+(u1-u0)*i/24,v0+(v1-v0)*j/24);if(!any)continue;
    let found=false;for(const [r,depth]of [[3,11],[2,8],[1.25,5]]){
     const polys=section(r,depth),pad=r+2.5,spots=[],step=Math.max(.8,Math.max(u1-u0,v1-v0)/70);if(!polys.length)continue;
     for(let u=u0+pad;u<=u1-pad;u+=step)for(let v=v0+pad;v<=v1-pad;v+=step)if(inside(polys,u,v))spots.push([u,v]);if(!spots.length)continue;
     // Two pins as far apart as they will go stop the pieces turning.
     let one=spots[0],two=null,far=0;const from=p=>spots.reduce((m,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return d>m[1]?[q,d]:m;},[p,0]);[one]=from(one);[two,far]=from(one);
     for(const [u,v]of far>r*4?[one,two]:[one]){const pin=keep(Manifold.cylinder(depth*2,r+gap/2,r+gap/2,28,true)),placed=keep(pin.translate([u,v,at]));holes.push(back[axis]?keep(placed.transform(back[axis])):placed);pinSizes.push([r,depth*2-1]);}
     found=true;break;}
    if(!found)bare++;
   }
  }
  if(holes.length){solid=keep(solid.subtract(keep(Manifold.union(holes))));if(solid.status()!=='NoError')throw Error('The pin holes could not be cut. Try without pins.');}
  let pieces=[{solid,place:[0,0,0]}];
  for(let axis=0;axis<3;axis++)for(const at of cuts[axis]){const normal=[0,0,0];normal[axis]=1;pieces=pieces.flatMap(p=>{const q=p.solid.boundingBox();if(q.min[axis]>=at-1e-6)return[p];if(q.max[axis]<=at+1e-6)return[p];const [over,under]=p.solid.splitByPlane(normal,at);keep(over);keep(under);const place=p.place.slice();place[axis]++;return[{solid:under,place:p.place},{solid:over,place}].filter(x=>!x.solid.isEmpty());});}
  const out=pieces.map(({solid:s,place})=>{const q=s.boundingBox(),m=s.getMesh();return{vertices:new Float32Array(m.vertProperties),triangles:new Uint32Array(m.triVerts),volume:s.volume(),place,min:[...q.min],size:q.max.map((v,i)=>v-q.min[i])};});
  const groups={};for(const [r,l]of pinSizes){const k=r+'|'+l;groups[k]=(groups[k]||0)+1;}
  const pinsOut=Object.entries(groups).map(([k,count])=>{const [r,l]=k.split('|').map(Number),c=keep(Manifold.cylinder(l,r-gap/4,r-gap/4,28)),m=c.getMesh();return{vertices:new Float32Array(m.vertProperties),triangles:new Uint32Array(m.triVerts),count,width:r*2,length:l,size:[r*2,r*2,l],min:[-r,-r,0]};});
  return{pieces:out,pins:pinsOut,bare,cuts:cuts.map(c=>c.length+1)};
 }finally{for(const m of new Set(made))m.delete();}
}
