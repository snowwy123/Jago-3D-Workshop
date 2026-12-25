// SPDX-License-Identifier: MIT
// Video of the set, drawn frame by frame, so it is smooth and loops exactly however slow the computer is. Also a phone and tablet model.
import * as T from 'three';
import {Output,Mp4OutputFormat,WebMOutputFormat,BufferTarget,CanvasSource,canEncodeVideo} from '../Dependencies/Mediabunny/mediabunny.mjs';
import {surfacePainter} from './bake-surfaces.js';
import {USDZExporter} from 'three/addons/exporters/USDZExporter.js';

// The set at its real size in metres, as plain meshes: one for each part, already in place.
export function realSize(content,shown,name=()=>'',painted=m=>m){
  const root=new T.Group(),known=new Map(),plain=m=>{if(m.isMeshStandardMaterial){if(!m.emissive.getHex()||m.emissiveIntensity===1)return m;if(!known.has(m)){const data=m.userData;m.userData={};const q=m.clone();m.userData=data;q.emissive.multiplyScalar(Math.min(1,m.emissiveIntensity));q.emissiveIntensity=1;known.set(m,q);}return known.get(m);}if(!known.has(m))known.set(m,new T.MeshStandardMaterial({name:m.name,color:m.color||new T.Color('#ffffff'),map:m.map||null,transparent:m.transparent,opacity:m.opacity??1,side:m.side,roughness:.7}));return known.get(m);};
  content.updateMatrixWorld(true);
  for(const g of content.children){if(!shown(g))continue;let part=0;g.traverse(m=>{
    if(!m.isMesh||m.userData.decoration)return;for(let q=m;q&&q!==g;q=q.parent)if(!q.visible)return;
    const {geometry:shape,material:skin}=painted(m,g.userData.id),copies=m.isInstancedMesh?m.count:1;for(let k=0;k<copies;k++){
      const matrix=m.matrixWorld.clone();if(m.isInstancedMesh){const one=new T.Matrix4();m.getMatrixAt(k,one);matrix.multiply(one);}
      const geometry=shape.clone();geometry.applyMatrix4(new T.Matrix4().makeScale(.001,.001,.001).multiply(matrix));geometry.normalizeNormals?.();
      if(matrix.determinant()<0){if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));const a=geometry.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]];}
      const mesh=new T.Mesh(geometry,Array.isArray(skin)?skin.map(plain):plain(skin));mesh.name=(name(g)||'Part')+(part++?'_'+part:'');root.add(mesh);
    }});}
  return {root,dispose(){for(const m of root.children)m.geometry.dispose();for(const m of known.values())m.dispose();}};
}

export function installClips({getProject,content,groups,evaluate,cloneCamera,cleanRender,render,pause,renderer,createOutputRenderer,disposeOutputRenderer,setBusy,isBusy,reset,mark,commit,download,filename}){
  const $=id=>document.getElementById(id),status=t=>$('outputStatus').textContent=t,box=document.createElement('div');
  box.innerHTML='<h3>Video</h3><div class="pair"><label>What moves<select id="clipMoves"><option value="turntable">The whole set turns once</option><option value="objects">Each object’s own motion</option><option value="combined">Both together</option></select></label><label>Frames a second<select id="clipFps"><option>24</option><option selected>30</option><option>60</option></select></label></div>';
  const save=document.createElement('button');save.id='saveClip';save.className='primary';save.style.width='100%';save.textContent='Save video · MP4';
  const length=$('duration').closest('label'),image=$('out-image');length.before(box);box.after(length);length.after(save);save.after($('cancelRecord'));
  // The older ways stay, folded away.
  const more=document.createElement('details');more.innerHTML='<summary>Frames, sprites and live recording</summary>';for(let next=$('cancelRecord').nextSibling;next;){const e=next;next=e.nextSibling;more.append(e);}image.append(more);
  $('clipMoves').onchange=()=>commit(()=>getProject().animationMode=$('clipMoves').value);
  let cancelled=false;
  save.onclick=async()=>{
    if(isBusy())return;let r=null,output=null;
    try{
      const p=getProject(),even=n=>Math.round(n/2)*2,w0=+$('outputWidth').value,h0=+$('outputHeight').value,fps=+$('clipFps').value,seconds=+$('duration').value;
      if(!(w0>=240&&h0>=240&&w0<=4096&&h0<=4096))throw Error('Use a width and height from 240 to 4096.');if(!(seconds>=1&&seconds<=30))throw Error('Use a length from 1 to 30 seconds.');
      if(!window.VideoEncoder)throw Error('Video needs Jago 3D Workshop for Windows, or current Edge or Chrome. Exact PNG frames work everywhere.');
      const w=even(w0),h=even(h0),bitrate=Math.round(Math.min(60e6,Math.max(4e6,w*h*fps*.16)));
      let codec=null;for(const c of ['avc','vp9','vp8'])if(await canEncodeVideo(c,{width:w,height:h,bitrate})){codec=c;break;}if(!codec)throw Error('This size cannot be saved as video here. Try 1920 wide or less.');
      pause();p.duration=seconds;p.outputWidth=w0;p.outputHeight=h0;mark();setBusy(true);cancelled=false;save.disabled=true;const cancel=$('cancelRecord');cancel.hidden=false;cancel.textContent='Cancel video';cancel.onclick=()=>cancelled=true;
      r=createOutputRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});r.setSize(w,h);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=renderer.toneMapping;r.toneMappingExposure=renderer.toneMappingExposure;
      const camera=cloneCamera(w,h),target=new BufferTarget(),mp4=codec==='avc',source=new CanvasSource(r.domElement,{codec,bitrate,keyFrameInterval:1}),count=Math.round(seconds*fps);
      output=new Output({format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat(),target});output.addVideoTrack(source,{frameRate:fps});await output.start();
      for(let i=0;i<count;i++){if(cancelled||p!==getProject())throw Error('Video cancelled.');evaluate(i/fps);cleanRender(r,camera,false);await source.add(i/fps,1/fps);if(i%5===0){status('Drawing frame '+(i+1)+' of '+count);await new Promise(f=>setTimeout(f));}}
      status('Finishing…');await output.finalize();download(new Blob([target.buffer],{type:mp4?'video/mp4':'video/webm'}),filename()+(p.animationMode==='objects'?'-motion':'-turntable')+(mp4?'.mp4':'.webm'));
      status('Saved '+count+' frames, '+w+' × '+h+'. It loops without a jump'+(mp4?'.':'. MP4 is not available here, so this is WebM.'));output=null;
    }catch(e){status(e.message);if(output)await output.cancel().catch(()=>{});}
    finally{if(r)disposeOutputRenderer(r);setBusy(false);save.disabled=false;$('cancelRecord').hidden=true;$('cancelRecord').textContent='Stop recording';reset();render();}
  };
  const phone=document.createElement('div');phone.innerHTML='<h3>iPhone, iPad and Apple programs</h3><p class="hint">USDZ opens in Quick Look, where it can be stood on a real table at its true size. Reality Composer, Blender and Unreal read it too.</p><button id="usdzExport">Save USDZ</button>';$('glb').after(phone);
  $('usdzExport').onclick=async()=>{const button=$('usdzExport');button.disabled=true;let real=null;const painter=surfacePainter();try{pause();status('Painting surfaces…');await new Promise(f=>setTimeout(f,30));real=realSize(content,g=>getProject().objects.find(o=>o.id===g.userData.id)?.visible!==false,g=>getProject().objects.find(o=>o.id===g.userData.id)?.name,(m,id)=>painter.of(m,getProject().objects.find(o=>o.id===id)));if(!real.root.children.length)throw Error('Add or show an object first.');for(const m of real.root.children)m.name=m.name.normalize('NFKD');const data=await new USDZExporter().parseAsync(real.root,{maxTextureSize:2048,quickLookCompatible:true});download(new Blob([data],{type:'model/vnd.usdz+zip'}),filename()+'.usdz');status('USDZ saved at real size. Lights are left to the place it is viewed in.');}catch(e){status(e.message);}finally{real?.dispose();painter.dispose();button.disabled=false;}};
  return {sync(){$('clipMoves').value=getProject().animationMode;}};
}
