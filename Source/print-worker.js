import Module from 'manifold-3d';import wasm from 'manifold-3d/manifold.wasm';
import {splitSolid} from './split-solid.js';
import {mouldSolid} from './mould.js';
import {pegSolids} from './pegs.js';
import {wallThickness} from './wall-check.js';
let promise;self.onmessage=async e=>{const allocated=[];try{const mod=await(promise||=Module({wasmBinary:wasm,locateFile:()=> 'manifold.wasm'}));mod.setup();if(e.data.mould){
  const {meshes,counts,mould}=e.data;let at=0;const {mesh,volume,box}=mouldSolid(mod,counts.map(n=>meshes.slice(at,at+=n)),mould),vertices=new Float32Array(mesh.vertProperties),triangles=new Uint32Array(mesh.triVerts);
  self.postMessage({ok:true,vertices,triangles,volume,box},[vertices.buffer,triangles.buffer]);return;
}if(e.data.contours){
  let result;
  try{
    for(const {operation,points} of e.data.contours){
      if(!result){result=mod.CrossSection.ofPolygons([points],'EvenOdd');continue;}
      const section=mod.CrossSection.ofPolygons([points],'EvenOdd');
      const next=operation==='subtract'?result.subtract(section):result.add(section);
      section.delete();
      result.delete();result=next;
    }
    self.postMessage({ok:true,rings:result.toPolygons()});
  }finally{result?.delete();}
  return;
}const {Manifold,Mesh}=mod,solids=[];for(const input of e.data.meshes){const m=new Mesh({numProp:3,vertProperties:input.vertices,triVerts:input.triangles});m.merge();const solid=Manifold.ofMesh(m);allocated.push(solid);if(solid.status()!=='NoError')throw Error('A source mesh is not a valid solid ('+solid.status()+'). Reduce edge rounding or repair the outline.');solids.push(solid);}if(!solids.length)throw Error('Choose at least one solid object.');if(e.data.counts){let at=0;const parts=e.data.counts.map(count=>{const part=Manifold.union(solids.slice(at,at+count));at+=count;allocated.push(part);return part;});solids.splice(0,solids.length,...parts);}if(e.data.pegs){const result=pegSolids(mod,solids[0],solids[1],e.data.pegs);self.postMessage({ok:true,...result},result.pieces.flatMap(p=>[p.vertices.buffer,p.triangles.buffer]));return;}let combined;if(e.data.operation==='difference'){combined=Manifold.difference(solids);}else if(e.data.operation==='intersection'){combined=Manifold.intersection(solids);}else if(e.data.join){combined=Manifold.union(solids);}else{combined=Manifold.compose(solids);}allocated.push(combined);if(combined.status()!=='NoError')throw Error('Solid preparation failed: '+combined.status());if(combined.isEmpty())throw Error('The prepared solid is empty.');if(e.data.split){const result=splitSolid(mod,combined,e.data.split);self.postMessage({ok:true,split:result},[...result.pieces,...result.pins].flatMap(p=>[p.vertices.buffer,p.triangles.buffer]));return;}const mesh=combined.getMesh(),vertices=new Float32Array(mesh.vertProperties),triangles=new Uint32Array(mesh.triVerts),volume=combined.volume(),box=combined.boundingBox(),check=e.data.walls?wallThickness(vertices,triangles):null;self.postMessage({ok:true,vertices,triangles,volume,box,check,parts:combined.decompose().map(s=>{const v=s.volume();s.delete();return v;}).length},[vertices.buffer,triangles.buffer,...(check?Object.values(check).map(a=>a.buffer):[])]);}catch(error){self.postMessage({ok:false,error:error.message||String(error)});}finally{for(const item of new Set(allocated))item.delete();}};
