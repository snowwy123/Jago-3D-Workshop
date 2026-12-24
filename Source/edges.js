// SPDX-License-Identifier: MIT
// Softened edges for blocks and pedestals: rounded over, or cut at an angle.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
export const edgeStyles=[['round','Rounded'],['cut','Cut at an angle']];
export function normaliseEdges(o){if(o.edgeStyle!==undefined&&!edgeStyles.some(([k])=>k===o.edgeStyle))delete o.edgeStyle;if(o.soften!==undefined){const v=Number(o.soften);if(Number.isFinite(v)&&v>0)o.soften=Math.min(100,v);else delete o.soften;}}
export const softLimit=o=>o.type==='cylinder'?Math.min(o.width,o.depth,o.height)*.49:Math.min(o.width,o.height,o.depth)*.49;
export function softBox(o){
 const r=Math.min(o.soften,softLimit(o)),{width:w,height:h,depth:d}=o;if(o.edgeStyle!=='cut')return new RoundedBoxGeometry(w,h,d,5,r);
 const pts=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])for(let k=0;k<3;k++)pts.push(new T.Vector3(x*(w/2-(k===0?0:r)),y*(h/2-(k===1?0:r)),z*(d/2-(k===2?0:r))));
 const g=new ConvexGeometry(pts),p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i)),a=p.getX(i)/w+.5,b=p.getY(i)/h+.5,c=p.getZ(i)/d+.5;uv.set(z>=x&&z>=y?[a,b]:x>=y?[c,b]:[a,c],i*2);}g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export function softCylinder(o){
 const R=o.width/2,h=o.height,r=Math.min(o.soften,softLimit(o)),steps=o.edgeStyle==='cut'?1:7,pts=[[0,0]];for(let i=0;i<=steps;i++){const a=i/steps*Math.PI/2;pts.push([R-r+Math.sin(a)*r,r-Math.cos(a)*r]);}for(let i=steps;i>=0;i--){const a=i/steps*Math.PI/2;pts.push([R-r+Math.sin(a)*r,h-r+Math.cos(a)*r]);}pts.push([0,h]);
 const clean=pts.filter((p,i)=>!i||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>1e-5);return toCreasedNormals(new T.LatheGeometry(clean.map(p=>new T.Vector2(...p)),64),.5);
}
