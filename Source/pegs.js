// SPDX-License-Identifier: MIT
// Two touching solids become a pair that pushes together: pegs on one, matching holes in the other.
import {inside,turn,back} from './split-solid.js';
export const pegShapes=[['round','Round'],['square','Square · cannot turn'],['hex','Six-sided']];
export const pegAxes=[['auto','Work it out'],['y','Up and down'],['x','Left and right'],['z','Front and back']];
const limits={count:[1,6,1,2],width:[1.5,40,.5,5],depth:[2,60,.5,8],gap:[0,1,.05,.15]};
export function normalisePegs(p){
  const out={shape:pegShapes.some(([k])=>k===p?.shape)?p.shape:'round',axis:pegAxes.some(([k])=>k===p?.axis)?p.axis:'auto',swap:!!p?.swap};
  for(const [k,[min,max,,start]] of Object.entries(limits)){const v=Number(p?.[k]);out[k]=Number.isFinite(v)&&p?.[k]!=null?Math.min(max,Math.max(min,v)):start;}
  out.count=Math.round(out.count);return out;
}
export const pegLimits=limits;
export function pegSolids(mod,first,second,settings){
  const {Manifold}=mod,s=normalisePegs(settings),made=[],keep=v=>(made.push(v),v);
  try{
    const a=first.boundingBox(),b=second.boundingBox(),overlap=[0,1,2].map(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]));
    const axis=s.axis==='auto'?overlap.indexOf(Math.min(...overlap)):'xyz'.indexOf(s.axis);
    const far=Math.min(...overlap);if(far<-.5)throw Error('These two are '+(-far).toFixed(1)+' mm apart. Move them together so they touch.');
    const lo=Math.max(a.min[axis],b.min[axis]),hi=Math.min(a.max[axis],b.max[axis]),low=Math.min(lo,hi),high=Math.max(lo,hi),firstBelow=a.min[axis]+a.max[axis]<=b.min[axis]+b.max[axis];
    // Where the two share space, the second gives way, so they sit flush.
    const shared=keep(first.intersect(second)).volume()>.5,other=shared?keep(second.subtract(first)):second,go=v=>turn[axis]?keep(v.transform(turn[axis])):v,home=v=>back[axis]?keep(v.transform(back[axis])):v;
    if(other.isEmpty())throw Error('One of these is completely inside the other.');
    const one=go(first),two=go(other),pegged=s.swap?two:one,holed=s.swap?one:two,up=firstBelow!==s.swap,[under,over]=firstBelow?[one,two]:[two,one];
    const root=Math.min(s.depth,4),wall=1.2;
    const area=(width,depth)=>{let found=null;const add=(solid,at)=>{const cut=keep(solid.slice(at));found=found?keep(found.intersect(cut)):cut;},down=up?root:depth,rise=up?depth:root;for(const t of [.02,.5,1]){add(under,low-Math.max(.02,down*t));add(over,high+Math.max(.02,rise*t));}const r=width/2*(s.shape==='square'?Math.SQRT2:s.shape==='hex'?1.155:1);return keep(found.offset(-(r+s.gap+wall),'Round',2,24)).toPolygons();};
    const spots=(polys)=>{if(!polys.length)return[];const all=polys.flat(),u0=Math.min(...all.map(p=>p[0])),u1=Math.max(...all.map(p=>p[0])),v0=Math.min(...all.map(p=>p[1])),v1=Math.max(...all.map(p=>p[1])),step=Math.max(.15,Math.max(u1-u0,v1-v0)/60),out=[];for(let u=u0+step/2;u<=u1;u+=step)for(let v=v0+step/2;v<=v1;v+=step)if(inside(polys,u,v))out.push([u,v]);return out;};
    const room=spots(area(s.width,s.depth));
    if(!room.length){for(let w=s.width-.5;w>=1.5;w-=.5)if(spots(area(w,s.depth)).length)throw Error('A '+s.width+' mm peg does not fit where these touch. The widest that fits is '+w+' mm.');for(let d=s.depth-1;d>=2;d--)if(spots(area(Math.min(3,s.width),d)).length)throw Error('These are too thin for a peg that long. Try '+d+' mm long and '+Math.min(3,s.width)+' mm across.');throw Error('There is no room for a peg where these touch. They need a shared area at least 5 mm across.');}
    // One goes in the middle. More are spread as far apart as they will go.
    const middle=room.reduce((m,p)=>[m[0]+p[0]/room.length,m[1]+p[1]/room.length],[0,0]),near=(p,list)=>Math.min(...list.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))),best=score=>room.reduce((m,p)=>{const n=score(p);return n>m[1]?[p,n]:m;},[room[0],-Infinity])[0];
    let places=s.count===1?[best(p=>-Math.hypot(p[0]-middle[0],p[1]-middle[1]))]:[best(p=>Math.hypot(p[0]-middle[0],p[1]-middle[1]))];
    while(places.length<s.count){const p=best(q=>near(q,places));if(near(p,places)<s.width*1.4+s.gap*2+1.2)break;places.push(p);}
    const sides=s.shape==='square'?4:s.shape==='hex'?6:48,radius=w=>w/2/(sides===48?1:Math.cos(Math.PI/sides)),bar=(length,r0,r1)=>{const c=keep(Manifold.cylinder(length,radius(r0),radius(r1),sides));return s.shape==='square'?keep(c.rotate([0,0,45])):c;};
    const lead=Math.min(.8,s.width*.16,s.depth*.25),span=high-low,peg=keep(Manifold.union([bar(root+span+s.depth-lead,s.width,s.width),keep(bar(lead,s.width,s.width-lead*2).translate([0,0,root+span+s.depth-lead]))])),hole=bar(root+span+s.depth+.6,s.width+s.gap*2,s.width+s.gap*2);
    const put=v=>places.map(([x,y])=>{const v2=up?v:keep(v.rotate([180,0,0]));return keep(v2.translate([x,y,up?low-root:high+root]));});
    const withPegs=keep(pegged.add(keep(Manifold.union(put(peg))))),withHoles=keep(holed.subtract(keep(Manifold.union(put(hole)))));
    if(withPegs.status()!=='NoError'||withHoles.status()!=='NoError')throw Error('The pegs could not be joined on. Try another size.');
    // A peg can reach past a shallow part of its own piece into the other one's solid; the hole is always cut last.
    const pick=v=>{const m=home(v).getMesh();return{vertices:new Float32Array(m.vertProperties),triangles:new Uint32Array(m.triVerts)};},pair=[pick(withPegs),pick(withHoles)];
    return{pieces:s.swap?pair.reverse():pair,count:places.length,axis:'xyz'[axis],up:firstBelow?1:-1};
  }finally{for(const m of new Set(made))m.delete();}
}
