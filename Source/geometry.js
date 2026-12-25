import {smoothProfile} from './smooth-profile.js';
import {addDecals} from './surface-artwork.js';
import {disposeSurfaceTextures} from './surface-textures.js';
import {sheetGeometry,sheetMaterial,applySurfaceMaps} from './sheet-geometry.js';
import {surface,decorate} from './looks.js';
import * as T from 'three';import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';import {FontLoader} from 'three/addons/loaders/FontLoader.js';import fontData from './font.json';import {placement,safeSVG} from './model.js';
import {readyOutline} from './outlines.js';
import {formGeometry} from './forms.js';
import {sweepGeometry} from './sweep.js';
import {softBox,softCylinder} from './edges.js';
import {reshape,reshaped,balloon} from './reshape.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import typefaceData from './typefaces.json';
const loader=new FontLoader(),font=loader.parse(fontData),faces=new Map();export {T};
export const typefaces=[['','Plain sans'],...Object.entries(typefaceData).map(([id,f])=>[id,f.familyName])];
// A person's own typefaces arrive with the project that uses them.
export function registerTypefaces(list={}){for(const [id,f]of Object.entries(list))if(!faces.has(id))faces.set(id,loader.parse(f));}
function faceFor(id){if(!id)return font;if(!faces.has(id)&&typefaceData[id])faces.set(id,loader.parse(typefaceData[id]));return faces.get(id)||font;}
const move=(shape,dx,dy)=>{const seen=new Set(),slide=c=>{for(const k of ['v0','v1','v2','v3'])if(c[k]&&!seen.has(c[k])){seen.add(c[k]);c[k].x+=dx;c[k].y+=dy;}};for(const path of [shape,...shape.holes]){path.curves.forEach(slide);if(!seen.has(path.currentPoint)){path.currentPoint.x+=dx;path.currentPoint.y+=dy;}}return shape;};
// Lines are set one letter at a time so spacing and centring work for every typeface.
function letterShapes(o){const face=faceFor(o.typeface),lines=o.text.split('\n'),size=60,k=size/face.data.resolution,gap=(o.letterGap||0)/100*size,out=[];if(lines.length===1&&!gap)return face.generateShapes(o.text,size);
 const wide=l=>[...l].reduce((n,c)=>n+(face.data.glyphs[c]||face.data.glyphs['?']).ha*k+gap,-gap),widths=lines.map(wide),widest=Math.max(...widths);
 lines.forEach((line,i)=>{let x=o.textAlign==='left'?0:o.textAlign==='right'?widest-widths[i]:(widest-widths[i])/2;for(const c of line){if(c.trim())for(const s of face.generateShapes(c,size))out.push(move(s,x,-i*size*1.12*(o.lineGap||1)));x+=(face.data.glyphs[c]||face.data.glyphs['?']).ha*k+gap;}});return out;}
function shape(o){const ready=readyOutline(o.shape,o.width,o.height);if(ready)return ready;let s=new T.Shape(),w=o.width,h=o.height;if(o.shape==='circle')s.absellipse(0,h/2,w/2,h/2,0,Math.PI*2);else if(o.shape==='star'){for(let i=0;i<10;i++){let a=i*Math.PI/5+Math.PI/2,r=i%2?.23:.5,x=Math.cos(a)*w*r,y=Math.sin(a)*h*r+h/2;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();}else if(o.shape==='leaf'){s.moveTo(0,0);s.bezierCurveTo(-w*.8,h*.4,-w*.25,h*.9,0,h);s.bezierCurveTo(w*.8,h*.6,w*.25,h*.1,0,0);}else if(o.shape==='rectangle'){s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();}else{s.moveTo(-w/2,0);s.lineTo(-w/2,h*.25);s.bezierCurveTo(-w*.35,h*.9,-w*.1,h*1.1,w*.12,h*.7);s.bezierCurveTo(w*.3,h*.9,w*.45,h*.6,w/2,h*.15);s.lineTo(w/2,0);s.closePath();}return s;}
function extrude(shapes,o){if(o.puffy)return balloon(Array.isArray(shapes)?shapes:[shapes],o);const cut=o.edgeStyle==='cut',wide=o.edgeStyle?[.49,.1]:[.35,.04];let b=o.roundEnabled===false?0:Math.min(o.bevel,o.depth*wide[0],Math.min(o.width,o.height)*wide[1]);// Round outlines shade smoothly; corners stay crisp.
 const flat=new T.ExtrudeGeometry(shapes,{depth:o.depth,bevelEnabled:b>.001,bevelThickness:b,bevelSize:b,bevelSegments:cut?1:o.edgeStyle?6:3,curveSegments:shapes[0]?.curves?.length===1?36:14,steps:1}),smooth=toCreasedNormals(flat,.55);if(smooth!==flat)flat.dispose();return smooth;}
export function material(o,edge=false){return surface(o,edge);}
function centre(g,fit=null){g.computeBoundingBox();let box=g.boundingBox,size=box.getSize(new T.Vector3());if(fit){const f=fit/Math.max(size.x,.001);g.scale(f,f,1);g.computeBoundingBox();box=g.boundingBox;}g.translate(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);return g;}
export function makeObject(o,textures){o={...o,count:o.repeatEnabled===false?1:o.count,depth:o.thickenEnabled===false?.1:o.depth};let g;if(o.type==='sheet')g=sheetGeometry(o);else if(o.type==='solid'||o.type==='mesh'){g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.vertices,3));g.setIndex(o.triangles);if(o.meshUVs)g.setAttribute('uv',new T.Float32BufferAttribute(o.meshUVs,2));g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3());g.scale(o.width/Math.max(.001,size.x),o.height/Math.max(.001,size.y),o.depth/Math.max(.001,size.z));g.computeVertexNormals();if(o.solidRecipe?.operation==='mould'||o.solidRecipe?.operation==='pegs'){const creased=toCreasedNormals(g,['facet','blocks'].includes(o.solidRecipe.mould?.tool)?.02:.7);if(creased!==g)g.dispose();g=creased;}}else if(o.type==='torus'){g=new T.TorusGeometry(o.width*.4,o.width*.1,12,64);g.scale(1,o.height/o.width,o.depth/(o.width*.2));}else if(o.type==='cone')g=new T.ConeGeometry(o.width/2,o.height,48);else if(o.type==='capsule'){
  g=new T.CapsuleGeometry(.5,1,8,32);
  g.scale(o.width,o.height/2,o.depth);
}else if(o.type==='wedge'||o.type==='tube'){
  const profile=new T.Shape();
  if(o.type==='wedge'){
    profile.moveTo(-o.width/2,-o.height/2);profile.lineTo(o.width/2,-o.height/2);profile.lineTo(-o.width/2,o.height/2);profile.closePath();
  }else{
    profile.absellipse(0,0,o.width/2,o.depth/2,0,Math.PI*2);
    const hole=new T.Path(),wall=Math.min(o.wall,o.width*.45,o.depth*.45);
    hole.absellipse(0,0,o.width/2-wall,o.depth/2-wall,0,Math.PI*2,true);
    profile.holes.push(hole);
  }
  g=new T.ExtrudeGeometry(profile,{depth:o.type==='tube'?o.height:o.depth,bevelEnabled:false,curveSegments:32});
  if(o.type==='tube')g.rotateX(-Math.PI/2);
  g.center();
}else if(o.type==='form')g=formGeometry(o);else if(o.type==='sweep'){const plain=sweepGeometry(o);g=toCreasedNormals(plain,.7);if(g!==plain)plain.dispose();}else if(o.type==='box'&&o.soften)g=softBox(o);else if(o.type==='cylinder'&&o.soften)g=removeDegenerate(softCylinder(o));else if(o.type==='box')g=new T.BoxGeometry(o.width,o.height,o.depth);else if(o.type==='sphere')g=new T.SphereGeometry(o.width/2,32,24);else if(o.type==='cylinder')g=new T.CylinderGeometry(o.width/2,o.width/2,o.height,48);else if(o.type==='lathe'){let profile=o.profile.filter(p=>p[0]>.01).map(p=>p.slice()).sort((a,b)=>a[1]-b[1]);if(o.profileSmooth)profile=smoothProfile(profile);const maxR=Math.max(...profile.map(p=>p[0])),minY=profile[0][1],maxY=profile.at(-1)[1];profile=profile.map(p=>[p[0]/maxR*o.width/2,(p[1]-minY)/(maxY-minY||1)*o.height]);let outline;if(o.hollow){const wall=o.wall||3;if(profile.some(p=>p[0]<=wall*1.05)||wall>=o.height*.45)throw Error('The wall is too thick for this profile. Reduce wall thickness or widen the form.');const inner=profile.filter(p=>p[1]>=wall).map(p=>[Math.max(.1,p[0]-wall),p[1]]).reverse();if(inner.length<1)throw Error('The profile needs more height for a hollow wall.');const baseR=profile[0][0]-wall;outline=[[0,0],...profile,...inner,[Math.max(.1,baseR),wall],[0,wall]];}else outline=[[0,0],...profile,[0,o.height]];let pts=outline.map(v=>new T.Vector2(v[0],v[1]));g=new T.LatheGeometry(pts,64);g=removeDegenerate(g);g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3());g.scale(o.width/Math.max(size.x,.1),o.height/Math.max(size.y,.1),o.width/Math.max(size.z,.1));}else if(o.type==='text'){if(!o.text.trim())throw Error('Type some lettering first.');g=extrude(letterShapes(o),o);centre(g,o.width);}else if(o.type==='svg'){const data=new SVGLoader().parse(safeSVG(o.svg));if(data.paths.length>150)throw Error('Use an SVG with fewer than 150 paths.');const shapes=data.paths.filter(p=>p.userData?.style?.fill!=='none').flatMap(p=>p.toShapes());if(!shapes.length)throw Error('This SVG has no filled outline shapes.');g=extrude(shapes,o);g.scale(1,-1,1);reverseWinding(g);if(!o.puffy&&!g.index){const s=toCreasedNormals(g,.55);if(s!==g)g.dispose();g=s;}centre(g,o.width);}else if(o.type==='image'){g=new T.PlaneGeometry(o.width,o.height);}else g=extrude(shape(o),o);
if(g.attributes.position.count>(o.solidRecipe?460000:250000)){g.dispose();throw Error('This outline produces too much geometry. Simplify it or reduce detail.');}if(o.type!=='sheet')centre(g);if(o.type==='sphere')g.scale(1,o.height/o.width,o.depth/o.width);if(o.type==='cylinder'||o.type==='cone')g.scale(1,1,o.depth/o.width);
if(o.dimensionsXYZ===true){
  if(o.type==='sphere')g.scale(1,o.height/o.width,o.depth/o.width);
  if(o.type==='cylinder'||o.type==='cone')g.scale(1,1,o.depth/o.width);
}
if(o.type!=='sheet'&&reshaped(o))g=centre(reshape(g,o));
let m=o.type==='sheet'?sheetMaterial(o,textures):o.type==='mesh'&&o.finish==='paper'?new T.MeshStandardMaterial({color:o.colour,roughness:o.meshRoughness,metalness:o.meshMetalness}):material(o),side=o.type==='sheet'?m:material(o,true);if(o.type!=='sheet'&&o.surfaceMaps)applySurfaceMaps(m,o,textures);if(o.texture&&!o.surfaceMaps&&!o.printOnlyArtwork){m.map=textures.get(o.texture)||null;side.map=m.map;}if(o.type==='image'){if(o.singleSided===true)m.side=T.FrontSide;m.transparent=true;m.alphaTest=.02;m.color.set('#ffffff');if(!o.surfaceMaps)m.map=textures.get(o.texture)||null;}const group=new T.Group();group.name=o.name;group.userData.id=o.id;for(let i=0;i<o.count;i++){let mesh=new T.Mesh(g,['text','svg','shape'].includes(o.type)?[m,side]:m),[x,y,z,a]=placement(o,i);mesh.position.set(x,y,z);mesh.rotation.y=T.MathUtils.degToRad(a);mesh.castShadow=o.type!=='image';mesh.receiveShadow=true;mesh.userData.id=o.id;decorate(mesh,o);group.add(mesh);addDecals(mesh,o,textures);}group.position.set(o.x,o.y,o.z);group.rotation.set(...[o.rx,o.ry,o.rz].map(T.MathUtils.degToRad));group.scale.set(o.scale*(o.sx||1),o.scale*(o.sy||1),o.scale*(o.sz||1));group.visible=o.visible;return group;}
export function dispose(root){let gs=new Set(),ms=new Set();root.traverse(v=>{if(v.geometry)gs.add(v.geometry);for(const m of Array.isArray(v.material)?v.material:[v.material])if(m)ms.add(m);});gs.forEach(g=>g.dispose());ms.forEach(m=>{disposeSurfaceTextures(m);m.userData.ownedTextures?.forEach(t=>t.dispose());m.dispose();});}
export function meshReport(root){let triangles=0,boundary=0,nonmanifold=0,degenerate=0,parts=0,box=new T.Box3().setFromObject(root);root.updateMatrixWorld(true);root.traverse(m=>{if(!m.isMesh||!m.visible||m.userData.decoration)return;parts++;const g=m.geometry,p=g.attributes.position,index=g.index,edges=new Map(),count=index?index.count:p.count;const point=i=>{const v=new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m.matrixWorld);return v;};const key=v=>[v.x,v.y,v.z].map(n=>Math.round(n*10000)).join(',');for(let i=0;i<count;i+=3){triangles++;let v=[point(i),point(i+1),point(i+2)];if(new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).lengthSq()<1e-12)degenerate++;let k=v.map(key);for(let j=0;j<3;j++){let e=[k[j],k[(j+1)%3]].sort().join('|');edges.set(e,(edges.get(e)||0)+1);}}for(const n of edges.values()){if(n===1)boundary++;else if(n!==2)nonmanifold++;}});return {triangles,parts,boundary,nonmanifold,degenerate,dimensions:box.getSize(new T.Vector3()).toArray().map(n=>Math.round(n*100)/100)};}

function removeDegenerate(source){const g=source.toNonIndexed(),pos=g.attributes.position,uv=g.attributes.uv,norm=g.attributes.normal,values=[],uvs=[],normals=[];for(let i=0;i<pos.count;i+=3){let a=new T.Vector3().fromBufferAttribute(pos,i),b=new T.Vector3().fromBufferAttribute(pos,i+1),c=new T.Vector3().fromBufferAttribute(pos,i+2);if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-12)continue;for(let j=0;j<3;j++){values.push(pos.getX(i+j),pos.getY(i+j),pos.getZ(i+j));uvs.push(uv.getX(i+j),uv.getY(i+j));normals.push(norm.getX(i+j),norm.getY(i+j),norm.getZ(i+j));}}const result=new T.BufferGeometry();result.setAttribute('position',new T.Float32BufferAttribute(values,3));result.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.dispose();source.dispose();return result;}

// Mirroring SVG coordinates changes handedness. Reverse triangle winding too so
// outward normals, CSG volumes and physical exports retain a positive solid.
function reverseWinding(g){if(g.index){for(let i=0;i<g.index.count;i+=3){const b=g.index.getX(i+1);g.index.setX(i+1,g.index.getX(i+2));g.index.setX(i+2,b);}g.index.needsUpdate=true;}else for(const attribute of Object.values(g.attributes)){for(let i=0;i<attribute.count;i+=3)for(let k=0;k<attribute.itemSize;k++){const a=(i+1)*attribute.itemSize+k,b=(i+2)*attribute.itemSize+k,temp=attribute.array[a];attribute.array[a]=attribute.array[b];attribute.array[b]=temp;}attribute.needsUpdate=true;}g.computeVertexNormals();}

export function letteringRatio(letter) {
  const box=new T.Box2();
  for(const shape of font.generateShapes(letter,60)) {
    for(const point of shape.getPoints(12))box.expandByPoint(point);
  }
  const size=box.getSize(new T.Vector2());
  return size.x>0&&size.y>0?size.x/size.y:.55;
}
