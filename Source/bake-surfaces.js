// SPDX-License-Identifier: MIT
// Marble, wood, glazes and patterns are worked out as they are drawn, so other programs cannot read them.
// On the way out each one is laid flat and painted into a picture that travels with the model.
import * as T from 'three';
const DRAWN=new Set(['veined','malachite','oak','crackle','shell','stripe','marble','concrete','speckle','terrazzo','wood','checker']);
export const needsPainting=o=>!!o&&!o.surfaceMaps&&o.type!=='sheet'&&o.type!=='image'&&(!o.renderStyle||['solid','hatch','toon','ink'].includes(o.renderStyle))&&(DRAWN.has(o.finish)||o.renderStyle==='hatch'||!!o.pattern&&o.pattern!=='none'||!!o.texture&&!o.printOnlyArtwork&&(o.imageRepeat||1)!==1);

// Splits a surface into patches that face one way, and packs them flat at one scale.
export function unwrap(position,size,gutter=4){
  const count=position.count/3,p=position.array,facing=new Int8Array(count),ids=new Map(),corner=new Int32Array(count*3),patch=new Int32Array(count).fill(-1);
  for(let i=0;i<count*3;i++){const k=Math.round(p[i*3]*500)+','+Math.round(p[i*3+1]*500)+','+Math.round(p[i*3+2]*500);let id=ids.get(k);if(id===undefined)ids.set(k,id=ids.size);corner[i]=id;}
  const edges=new Map();
  for(let t=0;t<count;t++){
    const a=t*9,u=[p[a+3]-p[a],p[a+4]-p[a+1],p[a+5]-p[a+2]],v=[p[a+6]-p[a],p[a+7]-p[a+1],p[a+8]-p[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=n.map(Math.abs),axis=m[0]>m[1]&&m[0]>m[2]?0:m[1]>m[2]?1:2;facing[t]=axis*2+(n[axis]<0?1:0);
    for(let k=0;k<3;k++){const x=corner[t*3+k],y=corner[t*3+(k+1)%3],key=x<y?x*4194304+y:y*4194304+x,list=edges.get(key);if(list)list.push(t);else edges.set(key,[t]);}
  }
  const patches=[];
  for(let t=0;t<count;t++){if(patch[t]>=0)continue;const id=patches.length,todo=[t],box=[Infinity,Infinity,-Infinity,-Infinity],axis=facing[t]>>1,ua=axis===0?2:0,va=axis===1?2:1,tris=[];patch[t]=id;
    while(todo.length){const q=todo.pop();tris.push(q);for(let k=0;k<3;k++){const i=(q*3+k)*3,u=p[i+ua],v=p[i+va];box[0]=Math.min(box[0],u);box[1]=Math.min(box[1],v);box[2]=Math.max(box[2],u);box[3]=Math.max(box[3],v);const x=corner[q*3+k],y=corner[q*3+(k+1)%3];for(const next of edges.get(x<y?x*4194304+y:y*4194304+x))if(patch[next]<0&&facing[next]===facing[t]){patch[next]=id;todo.push(next);}}}
    patches.push({tris,box,ua,va,w:box[2]-box[0],h:box[3]-box[1]});}
  const order=[...patches].sort((a,b)=>b.h-a.h);
  const fits=scale=>{let x=gutter,y=gutter,row=0;for(const c of order){const w=Math.ceil(c.w*scale)+gutter*2,h=Math.ceil(c.h*scale)+gutter*2;if(w>size)return false;if(x+w>size){x=gutter;y+=row;row=0;}if(y+h>size)return false;c.x=x;c.y=y;x+=w;row=Math.max(row,h);}return true;};
  let low=0,high=size/Math.max(.001,...patches.map(c=>Math.max(c.w,c.h)));if(!fits(1e-9))return null;for(let i=0;i<22;i++){const mid=(low+high)/2;if(fits(mid))low=mid;else high=mid;}if(!low)low=1e-9;fits(low);
  const uv=new Float32Array(count*6);for(const c of patches)for(const t of c.tris)for(let k=0;k<3;k++){const i=t*3+k;uv[i*2]=(c.x+(p[i*3+c.ua]-c.box[0])*low)/size;uv[i*2+1]=(c.y+(p[i*3+c.va]-c.box[1])*low)/size;}
  return uv;
}
export function surfacePainter(size=2048){
  let r=null;const done=new Map(),made=[],camera=new T.Camera();
  const paint=(geometry,materials)=>{
    if(!r){r=new T.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});r.setSize(size,size);r.setClearColor(0,0);r.toneMapping=T.NoToneMapping;}
    const flat=geometry.index?geometry.toNonIndexed():geometry.clone(),uv=unwrap(flat.attributes.position,size);if(!uv)return null;flat.setAttribute('bakeUV',new T.BufferAttribute(uv,2));made.push(flat);
    const plain=materials.map(m=>{const q=new T.MeshStandardMaterial({color:m.color,map:m.map||null,side:T.DoubleSide});q.onBeforeCompile=(s,x)=>{m.onBeforeCompile?.(s,x);s.vertexShader='attribute vec2 bakeUV;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position=vec4(bakeUV*2.-1.,0.,1.);');s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','gl_FragColor=vec4(diffuseColor.rgb,1.);');};q.customProgramCacheKey=()=>m.uuid;return q;});
    const scene=new T.Scene(),mesh=new T.Mesh(flat,geometry.groups.length&&materials.length>1?plain:plain[0]);mesh.frustumCulled=false;scene.add(mesh,new T.AmbientLight());r.render(scene,camera);
    const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.drawImage(r.domElement,0,0);
    // Bleed past every edge, so joins do not show when the picture is seen from far away.
    g.globalCompositeOperation='destination-over';for(const d of [1,2,3])for(const [x,y] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,-d],[d,-d],[-d,d]])g.drawImage(r.domElement,x,y);g.fillStyle='#'+materials[0].color.getHexString();g.fillRect(0,0,size,size);
    for(const q of plain)q.dispose();const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.userData.mimeType='image/jpeg';made.push(map);
    flat.setAttribute('uv',new T.BufferAttribute(uv,2));flat.deleteAttribute('bakeUV');
    const out=materials.map(m=>{const data=m.userData;m.userData={};const q=m.clone();m.userData=data;q.map=map;q.color.set('#ffffff');q.alphaTest=0;made.push(q);return q;});
    return {geometry:flat,material:out};
  };
  return {
    // The mesh as other programs should see it. Meshes that need nothing come back as they are.
    of(mesh,o){if(!needsPainting(o)||mesh.userData.decoration||mesh.userData.decal)return mesh;const list=Array.isArray(mesh.material)?mesh.material:[mesh.material];if(!list[0]?.color)return mesh;const key=mesh.geometry.uuid+list.map(m=>m.uuid).join();if(!done.has(key))done.set(key,paint(mesh.geometry,list));const b=done.get(key);return b?{geometry:b.geometry,material:Array.isArray(mesh.material)?b.material:b.material[0]}:mesh;},
    dispose(){for(const m of made)m.dispose();if(r){r.dispose();r.forceContextLoss();}}
  };
}
