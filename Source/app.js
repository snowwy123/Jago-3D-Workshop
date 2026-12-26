import {studies,study} from './workshop-studies.js';
import {installSpecialist} from './specialist-tools.js';
import {installRehearsal} from './projector-rehearsal.js';
import {installConstruction} from './construction-starters.js';
import {installMaking,grid as pictureGrid} from './making-ui.js';
import {forms} from './forms.js';
import pictures from './pictures.json';
import {finishes,suggested} from './finishes.js';
import {outlines} from './outlines.js';
import {installPresentation} from './presentation.js';import {installMakingExports} from './making-exports.js';import {installLandMaker} from './land-maker.js';
import {projectedCallouts} from './surface-artwork.js';
import { installCreases, pleatedDisplay } from './creases.js';
import { setupWorkspace } from './workspace.js';
import {clothExample} from './cloth-examples.js';
import {installClothPlayground} from './cloth-playground.js';
import {installClothRecipes} from './cloth-recipes.js';
import {installClothFinishes} from './cloth-finishes.js';
import {installCloth} from './cloth-ui.js';
import {installSheetPins} from './sheet-pins.js';
import {installSurfaceStaging} from './surface-staging.js';
import {installSheets} from './sheets-ui.js';
import {sheetTime} from './sheet-geometry.js';
import './project-preview.js';
import {installWaterStage} from './water-stage.js';
import {installSelectionTools} from './selection-tools.js';
import {installCreations} from './creations-ui.js';
import {cloneObjects} from './creation-model.js';
import {companionPose} from './group-transform.js';
import {installSolids} from './solid-authoring.js';
import {installWorkbench} from './workbench.js';
import {installSend} from './suite-send.js';
import {installSession} from './session.js';
import {finishedRender,disposeFinish} from './render-finish.js';
import {installAnimation} from './animation.js';
import {installDrawing} from './drawing.js';import {installStage} from './stage.js';import {edgeStyles} from './edges.js';import {installPrinting} from './printing.js';import {installProjection} from './projection.js';import {installAuthoringUI} from './authoring-ui.js';import {snapDelta} from './authoring.js';
import './Look/ready.js';import {installClips} from './clip-export.js';import {surfacePainter} from './bake-surfaces.js';import {installFlatCuts} from './flat-cuts.js';import {T,makeObject,dispose,meshReport,letteringRatio,registerTypefaces} from './geometry.js';import {fresh,object,uid,validate,example,safeSVG} from './model.js';import {OrbitControls} from 'three/addons/controls/OrbitControls.js';import {TransformControls} from 'three/addons/controls/TransformControls.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';import {STLExporter} from 'three/addons/exporters/STLExporter.js';
const $=id=>document.getElementById(id),clone=structuredClone,status=t=>$('status').textContent=t;let project=validate(study('balloon-party',{fresh,object,letteringRatio})),selected=project.objects[0].id,history=[],future=[],dirty=false,playing=false,time=0,recording=false,assetSerial=0;
let specialistUI=null;let rehearsalUI=null;let presentationUI=null;let clothPlay=null,clothRecipesUI=null,clothFinishesUI=null;let clothUI=null,pinsUI=null,stagingUI=null;let sheetsUI=null;let waterStageUI=null;let handlingUI=null,creationsUI=null,dragDuplicate=false,dragGhosts=null;let solidsUI=null;let workbench=null;let animationUI=null,clipsUI=null,authorUI=null,stageUI=null,drawingUI=null,printingUI=null,projectionUI=null,shiftSnap=false,dragStart=null;const selectedIds=new Set([selected]);
const textures=new Map(),scene=new T.Scene(),content=new T.Group();scene.add(content);const canvas=$('canvas');let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});}catch(e){status('A WebGL2-capable graphics device is required. '+e.message);throw e;}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
const outputEnvironments=new WeakMap();function createOutputRenderer(options){const r=new T.WebGLRenderer(options),pm=new T.PMREMGenerator(r),room=new RoomEnvironment(),env=pm.fromScene(room,.04);room.dispose();pm.dispose();outputEnvironments.set(r,env);return r;}function disposeOutputRenderer(r){waterStageUI?.disposeRenderer(r);disposeFinish(r);outputEnvironments.get(r)?.dispose();outputEnvironments.delete(r);r.dispose();r.forceContextLoss();}
const ambient=new T.HemisphereLight('#ffffff','#69665b',1.6),key=new T.DirectionalLight('#fff5dc',3),fill=new T.DirectionalLight('#bddcde',1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-350,right:350,top:350,bottom:-350,near:1,far:1200});key.shadow.bias=-.0002;key.shadow.normalBias=.3;scene.add(ambient,key,key.target,fill);
const floor=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.MeshStandardMaterial({color:'#eee7d8',roughness:.95}));
// A seamless floor melts into the backdrop, like a paper sweep in a photo studio.
const sweep={value:0};floor.material.transparent=true;floor.material.onBeforeCompile=s=>{s.uniforms.sweep=sweep;s.vertexShader='varying vec2 vSweep;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSweep=position.xy;');s.fragmentShader='varying vec2 vSweep;uniform float sweep;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=mix(1.,1.-smoothstep(150.,720.,length(vSweep)),sweep);');};floor.userData.sweep=sweep;floor.rotation.x=-Math.PI/2;floor.position.y=-.5;floor.receiveShadow=true;scene.add(floor);const grid=new T.GridHelper(600,60,'#758c87','#c2c1af');grid.position.y=.01;scene.add(grid);
let camera,orbit,transform,selectionBox=new T.Box3Helper(new T.Box3(),'#e3ad54');scene.add(selectionBox);selectionBox.visible=false;selectionBox.update=()=>{selectionBox.box.makeEmpty();for(const id of selectedSet()){const g=groups.get(id);if(g?.visible)selectionBox.box.union(new T.Box3().setFromObject(g));}};selectionBox.setFromObject=selectionBox.update;let resizing=false;
function cameraState(){return {position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom,fov:camera.fov||38,projection:project.projection};}
function makeCamera(state=null){if(orbit)orbit.dispose();if(transform){scene.remove(transform.getHelper());transform.dispose();}const rect=$('viewport').getBoundingClientRect(),a=rect.width/Math.max(rect.height,1);camera=project.projection==='perspective'?new T.PerspectiveCamera(state?.fov||project.workingFov||38,a,.1,20000):new T.OrthographicCamera(-160*a,160*a,160,-160,.1,20000);orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minDistance=10;orbit.maxDistance=5000;orbit.addEventListener('change',()=>{if(!resizing){project.camera=cameraState();render();}});transform=new TransformControls(camera,canvas);transform.setSize(.8);scene.add(transform.getHelper());transform.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;if(e.value){pause();dragStart=cameraState();checkpoint();dragDuplicate=!!handlingUI?.alt&&transform.getMode()==='translate';if(dragDuplicate){dragGhosts=new T.Group();for(const id of selectedSet()){const o=project.objects.find(v=>v.id===id),g=groups.get(id);if(g&&o&&!o.locked)dragGhosts.add(g.clone(true));}scene.add(dragGhosts);status('Duplicate drag · originals stay in place.');}}else{const o=current(),g=groups.get(o?.id);if(o&&g){snapAfterDrag(o,g);o.x=g.position.x;o.y=g.position.y;o.z=g.position.z;[o.rx,o.ry,o.rz]=[g.rotation.x,g.rotation.y,g.rotation.z].map(T.MathUtils.radToDeg);o.sx=Math.max(.05,Math.min(10,g.scale.x/o.scale));o.sy=Math.max(.05,Math.min(10,g.scale.y/o.scale));o.sz=Math.max(.05,Math.min(10,g.scale.z/o.scale));moveCompanions(o);if(dragDuplicate){try{duplicateDragged();}catch(error){project=clone(history.at(-1));status(error.message);}}if(dragGhosts){scene.remove(dragGhosts);dragGhosts=null;}dragDuplicate=false;mark();rebuild();sync();}}});transform.addEventListener('objectChange',()=>{if(transform.dragging)previewCompanions();selectionBox.update();render();});if(state){camera.position.fromArray(state.position);orbit.target.fromArray(state.target);camera.zoom=state.zoom;camera.updateProjectionMatrix();orbit.update();}else setView(project.view);attach();}
const groups=new Map();function current(){return project.objects.find(o=>o.id===selected);}function pruneTextures(){const used=new Set([project,...history,...future].flatMap(p=>[...p.objects.flatMap(o=>[o.texture,...Object.values(o.surfaceMaps||{}).map(v=>'linear:'+v),...(o.decals||[]).map(d=>d.texture)]),...(p.variants||[]).flatMap(v=>v.objects.map(o=>o.texture)),p.backgroundImage,p.rehearsal?.artwork,p.shadowLab?.target].filter(Boolean)));for(const [id,t] of textures)if(!used.has(id)){t.dispose();textures.delete(id);}}function checkpoint(){history.push(clone(project));if(history.length>30)history.shift();future=[];}let revision=0,edited=0;function mark(){pruneTextures();dirty=true;revision++;edited=Date.now();try{localStorage.setItem('jago-3d-autosave',JSON.stringify(project));}catch{status('Local autosave is full. Save a portable project.');}}
// While a number is being dragged, each step is tried on the set as it was, so the whole drag is one Undo step.
let liveFrom=null;
const live={begin(){if(recording||liveFrom)return false;pause();liveFrom=clone(project);return true;},end(){if(!liveFrom)return;project=liveFrom;liveFrom=null;rebuild();}};
function commit(fn,{frame=false}={}){if(recording)return false;if(liveFrom){project=clone(liveFrom);try{fn();project=validate(project);rebuild();}catch(e){project=clone(liveFrom);rebuild();status(e.message);}return true;}pause();const previous=clone(project);try{fn();project=validate(project);if(JSON.stringify(project)===JSON.stringify(previous)){sync();return true;}rebuild();history.push(previous);if(history.length>30)history.shift();future=[];mark();sync();if(frame)frameSet();return true;}catch(e){project=previous;rebuild();sync();status(e.message);return false;}}
function updateLighting(){if(stageUI){stageUI.update();return;}scene.background=new T.Color(project.background);floor.material.color.set(project.background);floor.visible=!!project.floor;grid.visible=!!project.grid;const a=T.MathUtils.degToRad(project.lightAngle);key.position.set(Math.sin(a)*300,320,Math.cos(a)*300);key.target.position.set(0,40,0);key.intensity=project.lightPower*(project.light==='dramatic'?4:3);key.color.set(project.light==='warm'?'#ffb66e':'#fff4e0');fill.position.set(180,140,-160);fill.intensity=project.light==='dramatic'?.2:1;ambient.intensity=project.light==='dramatic'?.7:1.5;}
const meshInputs = new Map();
let meshesBuilt = 0;
function rebuild() {
  registerTypefaces(project.typefaces);
  const next = new Map();
  const staged = [];
  try {
    for (const object of project.objects) {
      const {id, name, x, y, z, rx, ry, rz, sx, sy, sz, scale, visible, locked, group, groupName, ...appearance} = object;
      const key = JSON.stringify(appearance);
      const textureInputs = [object.texture, ...Object.values(object.surfaceMaps || {}).map(id => 'linear:' + id), ...(object.decals || []).map(d => d.texture)].map(id => textures.get(id));
      const prior = meshInputs.get(id);
      const reused = prior?.key === key && prior.textureInputs.length === textureInputs.length &&
        textureInputs.every((texture, index) => texture === prior.textureInputs[index]);
      const mesh = reused ? groups.get(id) : makeObject(object, textures);
      if (!reused) {
        staged.push(mesh);
        meshesBuilt++;
      }
      next.set(id, {mesh, key, textureInputs, object});
    }
  } catch (error) {
    staged.forEach(dispose);
    throw error;
  }

  transform?.detach();
  for (const [id, mesh] of groups) {
    if (next.get(id)?.mesh !== mesh) {
      content.remove(mesh);
      dispose(mesh);
    }
  }
  groups.clear();
  meshInputs.clear();
  for (const [id, {mesh, key, textureInputs, object}] of next) {
    mesh.name = object.name;
    mesh.position.set(object.x, object.y, object.z);
    mesh.rotation.set(...[object.rx, object.ry, object.rz].map(T.MathUtils.degToRad));
    mesh.scale.set(object.scale * (object.sx || 1), object.scale * (object.sy || 1), object.scale * (object.sz || 1));
    mesh.visible = object.visible;
    if (mesh.parent === content) content.remove(mesh);
    content.add(mesh);
    groups.set(id, mesh);
    meshInputs.set(id, {key, textureInputs});
  }
  handlingUI?.applyVisibility();
  attach();
  updateLighting();
  render();
}
function attach(){const g=groups.get(selected),o=current();if(transform){if(g&&o.visible&&!o.locked)transform.attach(g);else transform.detach();updateSnaps();}selectionBox.visible=!!g&&!!o.visible; if(g)selectionBox.setFromObject(g);}
let viewportFrame = null;
function render() {
  if (!renderer || !camera || viewportFrame !== null) return;
  viewportFrame = requestAnimationFrame(() => {
    viewportFrame = null;
    drawViewport();
  });
}
function drawWorkingView(view) {
  const draw=()=>finishedRender(renderer,scene,view,project);
  return rehearsalUI ? rehearsalUI.draw(draw) : draw();
}
function drawViewport(){rehearsalUI?.update();sheetTime(content,project.objects.map(o=>clothPlay?.preview(pinsUI?.preview(sheetsUI?.previewObject(o)||o)||o)||o),time/project.duration);waterStageUI?.update(time,false,true);clothPlay?.draw();if(clothPlay?.active)selectionBox.visible=false;if(workbench?.preview){const size=renderer.getSize(new T.Vector2()),view=workbench.outputCamera(size.x,size.y,camera),handles=transform?.getHelper().visible,box=selectionBox.visible;if(transform)transform.getHelper().visible=false;selectionBox.visible=false;drawWorkingView(view);if(transform)transform.getHelper().visible=handles;selectionBox.visible=box;presentationUI?.draw(view);}else {drawWorkingView(camera);presentationUI?.draw(camera);}pinsUI?.draw();projectionUI?.drawGuide(camera);projectionUI?.update();}
function resize(){if(!camera)return;resizing=true;let r=$('viewport').getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),a=w/h;const deviceScale=Math.min(devicePixelRatio,1.5);const previewScale=$('viewportQuality').value==='quality'?deviceScale:Math.min(deviceScale,Math.sqrt(1000000/(w*h)));renderer.setPixelRatio(previewScale);renderer.setSize(w,h,false);if(camera.isPerspectiveCamera)camera.aspect=a;else{camera.left=-160*a;camera.right=160*a;camera.top=160;camera.bottom=-160;}camera.updateProjectionMatrix();resizing=false;render();}new ResizeObserver(resize).observe($('viewport'));
try{$('viewportQuality').value=localStorage.getItem('jago-workshop-preview-quality')==='quality'?'quality':'balanced';}catch{}
$('viewportQuality').onchange=()=>{try{localStorage.setItem('jago-workshop-preview-quality',$('viewportQuality').value);}catch{}resize();};
function setView(view){project.view=view;const poses={front:[0,90,430],side:[430,90,0],top:[0,500,.01],isometric:[300,230,360]};camera.position.fromArray(poses[view]||poses.isometric);orbit.target.set(0,65,0);camera.zoom=1;camera.updateProjectionMatrix();orbit.update();project.camera=cameraState();$('viewLabel').textContent=view+' · '+project.projection;render();}
function frameSet(one=false){const ids=one?[selected]:[...groups].filter(([,g])=>g.visible).map(([id])=>id);const b=selectionBounds(ids);if(b.isEmpty())return;const centre=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()).length(),dir=camera.position.clone().sub(orbit.target).normalize();orbit.target.copy(centre);camera.position.copy(centre).addScaledVector(dir,Math.max(100,size*1.5));camera.zoom=camera.isOrthographicCamera?Math.max(.15,Math.min(5,250/Math.max(size,30))):1;camera.updateProjectionMatrix();orbit.update();project.camera=cameraState();render();}

function pause(){playing=false;$('play').textContent='▶ Play motion';content.rotation.y=0;animationUI?.reset();time=0;$('scrub').value=0;attach();render();}function tick(now){if(!playing)return;time=(now-lastFrameStart)/1000;if(animationUI)animationUI.evaluate(time);else content.rotation.y=time/project.duration*Math.PI*2;$('scrub').value=(time%project.duration)/project.duration;selectionBox.visible=false;render();requestAnimationFrame(tick);}let lastFrameStart=0;
function tab(name){$('objectPanel').hidden=name!=='object';$('scenePanel').hidden=name!=='scene';if(name==='scene')projectionUI?.sync();document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));}document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
function field(label,key,type='number',min=-1000,max=1000,step=1){const wrap=document.createElement('label');wrap.textContent=label;const input=document.createElement('input');input.type=type;input.id='obj-'+key;input.value=current()[key];if(type==='number'){input.min=min;input.max=max;input.step=step;}input.onchange=()=>commit(()=>{if(current().locked)throw Error('Unlock this object to edit it.');current()[key]=type==='number'?+input.value:input.value;});wrap.append(input);return wrap;}
function selectField(label,key,choices){let wrap=document.createElement('label');wrap.textContent=label;let input=document.createElement('select');input.id='obj-'+key;for(const [value,text] of choices){let opt=new Option(text,value);input.add(opt);}input.value=current()[key]??choices[0][0];input.onchange=()=>commit(()=>{current()[key]=input.value;});wrap.append(input);return wrap;}
let makingUI=null,inspectorId=null,inspectorStructure='';
function syncInspector(){const active=current(),structure=active?JSON.stringify([active.id,active.type,active.renderStyle,active.locked,active.group,active.type==='tube'?active.wall:null,active.solidRecipe,!!active.outline,active.form,active.typeface,Object.keys(project.typefaces||{}).length,active.sheet]):'';
// Routine value edits must keep the live controls, focus, caret and scroll.
if(active&&structure===inspectorStructure&&$('objectPanel').querySelector(':scope > div')){const panel=$('objectPanel');panel.querySelector('h2').textContent=active.name;for(const input of panel.querySelectorAll('input[id],select[id],textarea[id]')){let key=input.id.replace(/^(obj-|detail-|step-)/,'');if(input.id==='objectLock')key='locked';if(input.id==='groupName')key='groupName';if(!(key in active))continue;const value=active[key];if(input.type==='checkbox')input.checked=!!value;else if(input.value!==String(value))input.value=value??'';}return;}
const sameSelection=inspectorId===selected;const focused=$('objectPanel').contains(document.activeElement)?document.activeElement:null,focusId=focused?.id,caret=focused&&['text','search','url','tel'].includes(focused.type)?[focused.selectionStart,focused.selectionEnd]:null;
inspectorStructure=structure;const panel=$('objectPanel'),openSummaries=inspectorId===selected?new Map([...panel.querySelectorAll('details')].map(d=>[d.querySelector('summary')?.textContent,d.open])):new Map(),keepOpen=openSummaries.get('Repeat this object')||false,scroll=$('inspector').scrollTop;inspectorId=selected;panel.replaceChildren();let o=current();if(!o){panel.innerHTML='<p class="empty">Select an object to change its shape, surface or placement.</p>';return;}let title=document.createElement('h2');title.textContent=o.name;panel.append(title,field('Object name','name','text'));let lock=document.createElement('label');lock.className='inline';let input=document.createElement('input');input.type='checkbox';input.id='objectLock';input.checked=o.locked;input.onchange=()=>commit(()=>current().locked=input.checked);lock.append(input,'Keep / lock this object');panel.append(lock);let body=document.createElement('div');body.inert=o.locked;panel.append(body);const heading=t=>{let h=document.createElement('h3');h.textContent=t;body.append(h);};heading('Construction');if(o.type==='text')body.append(field('Lettering · bundled Latin font','text','text'));if(o.type==='shape')body.append(selectField('Outline','shape',[['arch','Hill / arch'],['circle','Ellipse'],['star','Star'],['leaf','Leaf'],['rectangle','Rectangle']]));const row=document.createElement('div');row.className='pair';row.append(field('Width · mm','width','number',1,500));if(!['text','svg'].includes(o.type))row.append(field('Height · mm','height','number',1,500));body.append(row);if(o.type!=='lathe'&&o.type!=='image')body.append(field('Thicken · mm','depth','number',.1,500,.5));if(['text','shape','svg'].includes(o.type))body.append(field('Edge size · mm','bevel','number',0,12,.1),selectField('Edges','edgeStyle',[['','Gentle'],...edgeStyles]));if(['box','cylinder'].includes(o.type)){const f=field('Soften edges · mm','soften','number',0,100,.5);const i=f.querySelector('input');if(i)i.value=o.soften||0;body.append(f);if(o.soften)body.append(selectField('Edges','edgeStyle',edgeStyles));}if(o.type==='lathe'){const hint=document.createElement('p');hint.className='hint';hint.textContent='A turned form spins a side outline around a vertical axis. Use it for vessels, bottles and bowls.';body.append(hint);const b=document.createElement('button');b.textContent='Edit drawn profile…';b.id='editProfile';b.onclick=()=>openDrawing('profile');body.append(b);}if(o.type==='image'||o.type==='svg'){const hint=document.createElement('p');hint.className='hint';hint.textContent=o.type==='image'?'A textured card, not a solid cut-out.':'Filled outlines use one material; SVG artwork remains stored in your project.';body.append(hint);}heading('Surface');body.append(selectField('Finish','finish',[['paper','Matte paper'],['ceramic','Glazed ceramic'],['metal','Brushed metal'],['wood','Matte wood colour'],['ink','Flat ink']]));const cs=document.createElement('div');cs.className='pair';cs.append(field('Front colour','colour','color'),field('Edge colour','edge','color'));body.append(cs);for(const keys of [['x','y','z'],['rx','ry','rz']]){heading(keys[0]==='x'?'Position · mm':'Rotation · °');let row=document.createElement('div');row.className='pair';for(const k of keys)row.append(field(k.at(-1).toUpperCase(),k,'number',-1500,1500,.5));body.append(row);}body.append(field('Scale','scale','number',.05,10,.05));let repeat=document.createElement('details');repeat.innerHTML='<summary>Repeat this object</summary>';repeat.open=keepOpen;repeat.append(field('Copies','count','number',1,24),selectField('Arrangement','arrangement',[['line','Line'],['ring','Ring'],['grid','Grid']]),field('Spacing · mm','spacing','number',1,300),field('Ring radius · mm','spread','number',1,500),field('Twist per copy · °','twist','number',-360,360));body.append(repeat);if(authorUI)authorUI.extendInspector();makingUI?.inspector();animationUI?.inspector();workbench?.inspector();solidsUI?.inspector();sheetsUI?.inspector();pinsUI?.inspector();clothUI?.inspector();clothRecipesUI?.inspector();clothFinishesUI?.inspector();clothPlay?.inspector();stagingUI?.inspector();for(const d of panel.querySelectorAll('details')){const key=d.querySelector('summary')?.textContent;if(openSummaries.has(key))d.open=openSummaries.get(key);} if(sameSelection&&focusId){const target=document.getElementById(focusId);if(target&&!target.closest('[inert]')){target.focus({preventScroll:true});if(caret&&target.setSelectionRange)target.setSelectionRange(...caret);}}$('inspector').scrollTop=scroll; }
function syncObjectList() {
  const host=$('objects');
  const rows=new Map([...host.children].map(row=>[row.dataset.objectId,row]));
  const selectedIds=selectedSet();
  $('objectCount').textContent=project.objects.length+'/64';
  project.objects.forEach((object,index)=>{
    let row=rows.get(object.id);
    if (!row) {
      row=document.createElement('div');
      row.dataset.objectId=object.id;
      const pick=document.createElement('button'), visibility=document.createElement('button');
      pick.onclick=event=>selectObject(object.id,event);
      visibility.onclick=()=>commit(()=>{
        const item=project.objects.find(item=>item.id===object.id);
        if(item)item.visible=!item.visible;
      });
      row.append(pick,visibility);
    }
    rows.delete(object.id);
    const [pick,visibility]=row.children;
    const isSelected=selectedIds.has(object.id);
    row.className='objectRow'+(isSelected?' selected':'');
    const text=(object.locked?'◇ ':'')+(object.group?'▧ ':'')+(object.linkedSource?'↳ ':'')+object.name;
    if(pick.textContent!==text)pick.textContent=text;
    pick.setAttribute('aria-pressed',String(isSelected));
    pick.title=object.group?object.groupName+' · Ctrl-click for an individual piece':object.name;
    const marker=object.visible?'●':'○';
    if(visibility.textContent!==marker)visibility.textContent=marker;
    visibility.title=object.visible?'Hide object':'Show object';
    visibility.setAttribute('aria-label',visibility.title+' '+object.name);
    if(host.children[index]!==row)host.insertBefore(row,host.children[index]||null);
  });
  for(const row of rows.values())row.remove();
}
let workspaceUI;
function sync(){ queueMicrotask(()=>window.workshopShell?.refresh());if(!$("scenePanel").hidden)projectionUI?.sync(); workspaceUI?.refreshMeasurements(); rehearsalUI?.sync(); presentationUI?.sync(); creaseUI.sync(); waterStageUI?.sync();$('projectName').value=project.name;$('seed').value=project.seed;syncObjectList();for(const k of ['light','lightPower','lightAngle','background','projection'])$(k).value=project[k];for(const k of ['floor','grid'])$(k).checked=project[k];$('floor').disabled=!!project.waterStage?.enabled;$('floorToggle').title=project.waterStage?.enabled?'The ocean replaces the dry-stage floor.':'Show the dry-stage floor and its shadows.';$('cameras').replaceChildren();for(const c of project.cameras){let b=document.createElement('button');b.textContent=c.name;b.onclick=()=>{project.projection=c.projection;makeCamera(c);resize();sync();};$('cameras').append(b);}syncInspector();constructionUI.sync();specialistUI?.sync();$('undo').disabled=!history.length;$('redo').disabled=!future.length;stageUI?.sync();authorUI?.update();animationUI?.sync();clipsUI?.sync();workbench?.sync();handlingUI?.update();}
function add(type){commit(()=>{addObject(object(type,{z:20,...(type==='lathe'?{profileSmooth:true}:{})}),true);});keepInView();tab('object');}document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add));$('duplicate').onclick=()=>commit(()=>{const ids=[...selectedSet()];if(!ids.length)throw Error('Select something to duplicate.');const copy=cloneObjects(project.objects,ids,[25,0,0],{unlock:true});for(const o of copy.objects)o.name+=' copy';project.objects.push(...copy.objects);setSelection(copy.selection,copy.selection.at(-1),false);});$('delete').onclick=()=>commit(()=>{const ids=selectedSet();project.objects=project.objects.filter(o=>!ids.has(o.id)||o.locked);selectedIds.clear();selected=project.objects.at(-1)?.id;});
function undo(redo=false){if(recording)return;pinsUI?.cancel();sheetsUI?.cancel();pause();const from=redo?future:history,to=redo?history:future;if(!from.length)return;to.push(clone(project));project=from.pop();selected=project.objects.find(o=>o.id===selected)?.id||project.objects[0]?.id;rebuild();makeCamera(project.camera);resize();sync();mark();} $('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{transform.setMode(b.dataset.mode);document.querySelectorAll('[data-mode]').forEach(v=>v.classList.toggle('active',v===b));render();});$('snap').onchange=updateSnaps;document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{pause();setView(b.dataset.view);});$('frame').onclick=()=>frameSet();$('frameSelected').onclick=()=>frameSet(true);$('projection').onchange=()=>{const c=cameraState();project.projection=$('projection').value;makeCamera(c);resize();};$('focus').onclick=()=>{document.body.classList.toggle('focus');$('focus').textContent=document.body.classList.contains('focus')?'Show controls':'Focus canvas';resize();};$('play').onclick=()=>{if(playing){pause();return;}transform.detach();playing=true;lastFrameStart=performance.now();$('play').textContent='Ⅱ Pause';requestAnimationFrame(tick);};$('scrub').oninput=()=>{playing=false;transform.detach();if(animationUI)animationUI.evaluate(+$('scrub').value*project.duration);else content.rotation.y=+$('scrub').value*Math.PI*2;selectionBox.visible=false;render();};
let pickStart;canvas.addEventListener('pointerdown',e=>pickStart=[e.clientX,e.clientY]);canvas.addEventListener('pointerup',e=>{if(recording||e.button!==0||transform.dragging||!pickStart||Math.hypot(e.clientX-pickStart[0],e.clientY-pickStart[1])>4||(transform.axis&&!canvas.classList.contains('surfacePlacement')))return;const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(content.children,true).find(h=>!h.object.userData.decoration&&h.object.parent.visible);if(presentationUI?.place(hit))return;selectObject(hit?.object.userData.id,e);});
for(const k of ['light','background','floor','grid'])$(k).onchange=()=>commit(()=>project[k]=['floor','grid'].includes(k)?$(k).checked:$(k).value);for(const k of ['lightPower','lightAngle']){let before;$(k).onpointerdown=()=>before=clone(project);$(k).oninput=()=>{before??=clone(project);project[k]=+$(k).value;updateLighting();render();};$(k).onchange=()=>{if(before)history.push(before);else checkpoint();future=[];before=null;mark();sync();};} $('projectName').onchange=()=>commit(()=>project.name=$('projectName').value);$('saveCamera').onclick=()=>commit(()=>{if(project.cameras.length>=12)throw Error('Use up to 12 named cameras.');project.cameras.push({name:$('cameraName').value||'Camera '+(project.cameras.length+1),...cameraState()});});
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}const filename=()=>project.name.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,90)||'Jago-set';$('save').onclick=async()=>{project.camera=cameraState();const saved=structuredClone(project),coverScale=384/Math.max(project.outputWidth,project.outputHeight),coverWidth=Math.max(1,Math.round(project.outputWidth*coverScale)),coverHeight=Math.max(1,Math.round(project.outputHeight*coverScale)),cover=pngData(coverWidth,coverHeight,false),im=new Image();im.src=cover;await im.decode();const c=document.createElement('canvas');c.width=coverWidth;c.height=coverHeight;c.getContext('2d').drawImage(im,0,0);download(new Blob([JSON.stringify(JagoProjectPreview.attach(saved,c))],{type:'application/json'}),filename()+'.jago3d');dirty=false;status('Project downloaded. Keep it to return to this editable set.');};$('open').onclick=()=>$('projectFile').click();
async function decodeAssets(p){let pixels=0;for(const o of [...p.objects.flatMap(o=>[o,...(o.decals||[]),...Object.values(o.surfaceMaps||{}).map(texture=>({texture,dataMap:true}))]),{texture:p.backgroundImage},{texture:p.rehearsal?.artwork},{texture:p.shadowLab?.target}])if(o.texture&&!textures.has((o.dataMap?'linear:':'')+o.texture)){let texture=await new T.TextureLoader().loadAsync(o.texture);const image=texture.image;if(image.width*image.height>16000000){texture.dispose();throw Error('Use artwork under 16 megapixels.');}const cached=[...textures.values()].reduce((n,t)=>n+t.image.width*t.image.height,0);if(cached+image.width*image.height>64000000){texture.dispose();throw Error('The image cache is full. Save the set and reopen the app before adding more large artwork.');}texture.colorSpace=o.dataMap?T.NoColorSpace:T.SRGBColorSpace;textures.set((o.dataMap?'linear:':'')+o.texture,texture);}}
async function load(p){if(recording)return;pinsUI?.cancel();sheetsUI?.cancel();const request=++assetSerial;pause();const candidate=validate(p);await decodeAssets(candidate);if(request!==assetSerial)return;const old=project;handlingUI?.reset();project=candidate;try{rebuild();}catch(e){project=old;rebuild();throw e;}checkpointLoad(old);selected=project.objects[0]?.id;selectedIds.clear();if(selected){selectedIds.add(selected);const group=project.objects[0]?.group;if(group)for(const o of project.objects)if(o.group===group)selectedIds.add(o.id);}const hadCamera=!!project.camera;makeCamera(project.camera);if(!hadCamera)frameSet();resize();sync();mark();}function checkpointLoad(old){history.push(old);if(history.length>30)history.shift();future=[];} $('projectFile').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>30000000)throw Error('Project too large.');await load(JSON.parse(await f.text()));status('Editable set opened.');}catch(e){status(e.message);}finally{$('projectFile').value='';}};for(const [value,title] of studies)$('examples').add(new Option(title,value));$('examples').onchange=async()=>{const k=$('examples').value;if(!k)return;try{if(dirty&&!await JagoLook.sure('Replace this set? Save a project first if needed. Undo is also available.'))return;await load(study(k,{fresh,object,letteringRatio}));}catch(e){status(e.message);}finally{$('examples').value='';}};$('new').onclick=async()=>{if(!dirty||await JagoLook.sure('Start an empty set? Undo will retain this one.'))load(fresh()).catch(e=>status(e.message));};$('recover').onclick=async()=>{try{const s=localStorage.getItem('jago-3d-autosave');if(!s){status('No local autosave yet.');return;}if(await JagoLook.sure('Replace the current set with the last local autosave?'))load(JSON.parse(s)).catch(e=>status(e.message));}catch(e){status(e.message);}};
$('import').onclick=()=>$('assetFile').click();const dataURL=f=>new Promise((res,rej)=>{let reader=new FileReader();reader.onload=()=>res(reader.result);reader.onerror=rej;reader.readAsDataURL(f);});$('assetFile').onchange=async e=>{if(recording)return;let owner=project,serial=++assetSerial;try{const incoming=[];for(const f of e.target.files){if(f.size>8000000)throw Error('Use artwork under 8 MB.');let o;if(/\.svg$/i.test(f.name)){o=object('svg',{svg:safeSVG(await f.text()),name:f.name,depth:5,bevel:.3});}else{if(!/\.(png|jpe?g|webp)$/i.test(f.name))throw Error('Choose SVG, PNG, JPG or WebP.');let data=await dataURL(f),image=new Image();image.src=data;await image.decode();if(image.naturalWidth*image.naturalHeight>16000000)throw Error('Use artwork under 16 megapixels.');o=object('image',{texture:data,name:f.name,width:100,height:100*image.naturalHeight/image.naturalWidth});}o.x=incoming.length*35;incoming.push(o);}const temp={...project,objects:[...project.objects,...incoming]};validate(temp);await decodeAssets(temp);if(owner!==project||serial!==assetSerial)return;commit(()=>{project.objects.push(...incoming);selected=incoming.at(-1)?.id;});status('Artwork added. SVG becomes a filled form; images remain textured cards.');}catch(e){status(e.message);}finally{$('assetFile').value='';}};
$('seed').onchange=()=>commit(()=>project.seed=$('seed').value);
const repeatArrangement=document.createElement('button');repeatArrangement.id='generateArrangement';repeatArrangement.textContent='Apply this seed';$('arrangementSeedSettings').append(repeatArrangement);
function openDrawing(mode){drawingUI.open(mode);}
function outTab(key){$('outputStatus').textContent='';for(const s of ['image','model','print','cut','project'])if($('out-'+s))$('out-'+s).hidden=s!==key;document.querySelectorAll('[data-out]').forEach(b=>b.classList.toggle('active',b.dataset.out===key));}document.querySelectorAll('[data-out]').forEach(b=>b.onclick=()=>outTab(b.dataset.out));$('output').onclick=()=>{pause();for(const k of ['outputWidth','outputHeight','duration'])$(k).value=project[k];$('transparent').checked=project.transparent;syncQuad();$('outputDialog').showModal();};$('sceneProjection').onclick=()=>{outTab('project');$('output').click();};$('outputDialog').addEventListener('cancel',e=>{if(recording)e.preventDefault();});$('outputClose').onclick=()=>{if(recording){status('Stop the recording first.');return;}$('outputDialog').close();};function outputOptions(){const w=+$('outputWidth').value,h=+$('outputHeight').value;if(!Number.isInteger(w)||!Number.isInteger(h)||w<240||h<240||w>4096||h>4096)throw Error('Use whole image dimensions from 240 to 4096.');project.outputWidth=w;project.outputHeight=h;project.transparent=$('transparent').checked;project.duration=Math.min(30,Math.max(1,+$('duration').value||6));mark();return [w,h];}
function cloneCamera(w,h){let c=camera.clone();if(c.isPerspectiveCamera)c.aspect=w/h;else{const height=c.top-c.bottom;c.left=-height*w/h/2;c.right=height*w/h/2;}c.updateProjectionMatrix();return c;}
function cleanRender(r,c,transparent=false,useOutputCamera=true){const rehearsal=rehearsalUI?.light,wasRehearsing=rehearsal?.visible;if(rehearsal)rehearsal.visible=false;const guide=clothPlay?.helper,guideVisible=guide?.visible;if(guide)guide.visible=false;sheetTime(content,project.objects,time/project.duration);waterStageUI?.update(time,transparent);const visibility=content.children.map(g=>[g,g.visible]);for(const g of content.children)g.visible=project.objects.find(o=>o.id===g.userData.id)?.visible!==false;const previous={environment:scene.environment,bg:scene.background,floor:floor.visible,grid:grid.visible,box:selectionBox.visible,handles:transform.getHelper().visible};scene.environment=waterStageUI?.environmentFor(r)||outputEnvironments.get(r)?.texture||previous.environment;scene.background=transparent?null:previous.bg;floor.visible=transparent?false:previous.floor;grid.visible=false;selectionBox.visible=false;transform.getHelper().visible=false;try{const size=r.getSize(new T.Vector2());const out=useOutputCamera?(workbench?.outputCamera(size.x,size.y,c)||c):c;finishedRender(r,scene,out,project,transparent);}finally{if(rehearsal)rehearsal.visible=wasRehearsing;if(guide)guide.visible=guideVisible;visibility.forEach(([g,visible])=>g.visible=visible);scene.environment=previous.environment;scene.background=previous.bg;floor.visible=previous.floor;grid.visible=previous.grid;selectionBox.visible=previous.box;transform.getHelper().visible=previous.handles;}}
// Looks from the same side as the picture does now, moved and zoomed so the whole box shows.
function cameraAround(box,w,h){const from=workbench?.outputCamera(w,h,null)||cloneCamera(w,h),c=from.clone(),dir=from.getWorldDirection(new T.Vector3()),centre=box.getCenter(new T.Vector3()),size=Math.max(30,box.getSize(new T.Vector3()).length());c.position.copy(centre).addScaledVector(dir,-size*(c.isOrthographicCamera?2:1.4));c.zoom=1;c.updateProjectionMatrix();c.updateMatrixWorld(true);let far=.01;for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const q=new T.Vector3(x,y,z).project(c);far=Math.max(far,Math.abs(q.x),Math.abs(q.y));}c.zoom=Math.min(8,.92/far);c.updateProjectionMatrix();return c;}
function pngData(w=960,h=640,transparent=false,type='image/png',around=null){const r=createOutputRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(w,h);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=renderer.toneMapping;r.toneMappingExposure=renderer.toneMappingExposure;try{if(around&&!around.isEmpty())cleanRender(r,cameraAround(around,w,h),transparent,false);else cleanRender(r,cloneCamera(w,h),transparent);return r.domElement.toDataURL(type,.94);}finally{disposeOutputRenderer(r);}}
for(const [id,mime] of [['png','image/png'],['jpg','image/jpeg']])$(id).onclick=async()=>{try{let [w,h]=outputOptions();const data=pngData(w,h,id==='png'&&project.transparent,mime);download(await(await fetch(data)).blob(),filename()+'.'+id);$('outputStatus').textContent=`Saved ${w} × ${h} ${id.toUpperCase()} from this camera.`;}catch(e){$('outputStatus').textContent=e.message;}};
$('glb').onclick=async()=>{const painter=surfacePainter();try{pause();$('outputStatus').textContent='Painting surfaces…';await new Promise(f=>setTimeout(f,30));project.camera=cameraState();const out=new T.Scene(),copy=content.clone(true),names=new Map(project.objects.map(o=>[o.id,o.name]));for(const g of copy.children){g.visible=project.objects.find(o=>o.id===g.userData.id)?.visible!==false;const name=names.get(g.userData.id)||'Object';g.name=name;let part=0;const o=project.objects.find(o=>o.id===g.userData.id);g.traverse(m=>{if(m.isMesh){const {geometry,material}=painter.of(m,o);m.name=name+(part++?' '+part:'');m.geometry=geometry.clone();m.material=material;m.geometry.name=m.name;}});}copy.scale.multiplyScalar(.001);const view=camera.clone();view.position.multiplyScalar(.001);view.near*=.001;view.far*=.001;if(view.isOrthographicCamera)for(const k of ['left','right','top','bottom'])view[k]*=.001/view.zoom;view.zoom=1;view.updateProjectionMatrix();const lights=[key,fill,stageUI.rim].map(light=>{const c=light.clone();c.lookAt(light.target.position);c.position.multiplyScalar(.001);return c;});out.add(copy,view,...lights,ambient.clone());out.updateMatrixWorld(true);const data=await new GLTFExporter().register(()=>({writeMesh:(mesh,def)=>{def.name=mesh.name||mesh.parent?.name||'Object'}})).parseAsync(out,{binary:true,onlyVisible:true});download(new Blob([data],{type:'model/gltf-binary'}),filename()+'.glb');$('outputStatus').textContent='GLB saved at real size, with marble, wood, glazes and patterns painted into pictures. Ink and wire styles stay in Workshop, and the light may look different elsewhere.';}catch(e){$('outputStatus').textContent=e.message;}finally{painter.dispose();}};
function printCheck(){return printingUI.prepare();}
$('record').onclick=()=>{try{outputOptions();if(typeof MediaRecorder==='undefined')throw Error('Video recording is unavailable here.');const w=Math.min(1920,project.outputWidth),h=Math.round(w*project.outputHeight/project.outputWidth);if(h>1920)throw Error('For this realtime recording, use dimensions within 1920 × 1920.');const r=createOutputRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});r.setSize(w,h);r.toneMapping=renderer.toneMapping;r.toneMappingExposure=renderer.toneMappingExposure;r.shadowMap.enabled=true;const c=cloneCamera(w,h),stream=r.domElement.captureStream(30),mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(v=>MediaRecorder.isTypeSupported(v));if(!mime){r.dispose();throw Error('WebM recording is unavailable.');}const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000}),chunks=[],start=performance.now();pause();recording=true;transform.detach();$('record').disabled=true;$('cancelRecord').hidden=false;let stopped=false;recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const stop=()=>{if(stopped)return;stopped=true;recorder.stop();};$('cancelRecord').onclick=stop;recorder.onstop=()=>{recording=false;stream.getTracks().forEach(t=>t.stop());disposeOutputRenderer(r);pause();$('record').disabled=false;$('cancelRecord').hidden=true;download(new Blob(chunks,{type:mime}),filename()+'-turntable.webm');$('outputStatus').textContent='Realtime turntable saved.';};recorder.start();function frame(now){if(stopped)return;const t=(now-start)/1000;if(animationUI)animationUI.evaluate(t);else content.rotation.y=t/project.duration*Math.PI*2;cleanRender(r,c,false);render();$('outputStatus').textContent=`Recording ${Math.min(t,project.duration).toFixed(1)} / ${project.duration}s`;if(t>=project.duration)stop();else requestAnimationFrame(frame);}requestAnimationFrame(frame);}catch(e){$('outputStatus').textContent=e.message;}};
function syncQuad(){projectionUI?.sync();}
// Solve the eight coefficients of a planar homography from the unit square.
function homography(quad,w,h){const a=[],b=[],src=[[0,0],[1,0],[1,1],[0,1]];for(let i=0;i<4;i++){let [x,y]=src[i],[u,v]=quad[i].map((n,j)=>n*(j?h:w));a.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);a.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v);}for(let col=0;col<8;col++){let pivot=col;for(let row=col+1;row<8;row++)if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;[a[col],a[pivot]]=[a[pivot],a[col]];[b[col],b[pivot]]=[b[pivot],b[col]];let d=a[col][col];if(Math.abs(d)<1e-8)throw Error('Spread the four corners apart.');for(let j=col;j<8;j++)a[col][j]/=d;b[col]/=d;for(let row=0;row<8;row++)if(row!==col){let f=a[row][col];for(let j=col;j<8;j++)a[row][j]-=f*a[col][j];b[row]-=f*b[col];}}return [b[0],b[3],0,b[6],b[1],b[4],0,b[7],0,0,1,0,b[2],b[5],0,1];}
$('theme').onchange=()=>{document.documentElement.dataset.theme=$('theme').value.toLowerCase();try{localStorage.setItem('jago-3d-theme',$('theme').value);}catch{}};try{let t=localStorage.getItem('jago-3d-theme');if([...$('theme').options].some(o=>o.value===t)){$('theme').value=t;$('theme').onchange();}}catch{}$('help').onclick=()=>$('helpDialog').showModal();$('helpClose').onclick=()=>$('helpDialog').close();window.addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='s'){e.preventDefault();if(!document.querySelector('dialog[open]'))$('save').click();return;}if(e.key==='Escape'&&document.body.classList.contains('focus'))$('focus').click();if(typing||document.querySelector('dialog[open]:not(#shadowDialog)'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey);}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();undo(true);}if(e.key==='Delete')$('delete').click();if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='f'){if(e.shiftKey){e.preventDefault();$('focus').click();}else frameSet(true);}});window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});

function setSelection(ids,activeId=null,notify=true){selectedIds.clear();for(const id of ids)if(project.objects.some(o=>o.id===id))selectedIds.add(id);selected=selectedIds.has(activeId)?activeId:[...selectedIds].at(-1)||null;if(notify){pause();attach();sync();render();}}
function selectionBounds(ids=[...selectedSet()]){const box=new T.Box3();content.updateMatrixWorld(true);for(const id of ids){const g=groups.get(id);if(g)box.union(new T.Box3().setFromObject(g));}return box;}
function frameSelection(){const b=selectionBounds();if(b.isEmpty())return;const centre=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()).length(),dir=camera.position.clone().sub(orbit.target).normalize();orbit.target.copy(centre);camera.position.copy(centre).addScaledVector(dir,Math.max(100,size*1.5));camera.zoom=camera.isOrthographicCamera?Math.max(.1,Math.min(5,280/Math.max(size,30))):1;camera.updateProjectionMatrix();orbit.update();project.camera=cameraState();render();}
// Steps the view back only as far as it takes to see the selection; the angle stays put.
function keepInView(){
  const b=selectionBounds();if(b.isEmpty())return;
  const seen=()=>{camera.updateMatrixWorld(true);for(let i=0;i<8;i++){const v=new T.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).project(camera);if(Math.abs(v.x)>.97||Math.abs(v.y)>.97||v.z>1)return false;}return true;};
  let moved=false;
  for(let i=0;i<9&&!seen();i++){moved=true;if(camera.isOrthographicCamera)camera.zoom/=1.12;else camera.position.sub(orbit.target).multiplyScalar(1.12).add(orbit.target);camera.updateProjectionMatrix();orbit.update();}
  if(moved){project.camera=cameraState();render();}
}
function duplicateDragged(){const before=history.at(-1),ids=[...selectedSet()].filter(id=>!project.objects.find(o=>o.id===id)?.locked);if(!ids.length)return;const changed=ids.some(id=>{const a=project.objects.find(o=>o.id===id),b=before.objects.find(o=>o.id===id);return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.001;});if(!changed)return;const copy=cloneObjects(project.objects,ids,[0,0,0],{unlock:true});for(const o of copy.objects)o.name+=' copy';project=validate({...project,objects:[...clone(before.objects),...copy.objects]});setSelection(copy.selection,copy.selection.at(-1),false);status('Duplicated the dragged selection. Originals stayed in place.');}
function creationThumbnail(objects){const group=new T.Group(),temp=new T.Scene(),r=createOutputRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});try{for(const o of objects){const g=makeObject(o,textures);g.visible=o.visible;group.add(g);}temp.add(group,new T.HemisphereLight('#ffffff','#354e56',1.5));const light=new T.DirectionalLight('#fff1da',3);light.position.set(-150,250,300);temp.add(light);temp.background=new T.Color(project.background);temp.environment=outputEnvironments.get(r).texture;r.setSize(256,180);r.toneMapping=renderer.toneMapping;r.toneMappingExposure=renderer.toneMappingExposure;group.updateMatrixWorld(true);const box=new T.Box3();for(const g of group.children)if(g.visible)box.union(new T.Box3().setFromObject(g));if(box.isEmpty())throw Error('No visible pieces.');const centre=box.getCenter(new T.Vector3()),radius=Math.max(10,box.getSize(new T.Vector3()).length()*.65),a=256/180,c=new T.OrthographicCamera(-radius*a,radius*a,radius,-radius,.1,20000);c.position.copy(centre).add(new T.Vector3(300,200,360).normalize().multiplyScalar(radius*4));c.lookAt(centre);c.updateProjectionMatrix();finishedRender(r,temp,c,project);return r.domElement.toDataURL('image/png');}finally{dispose(group);disposeOutputRenderer(r);}}
function selectedSet(){const ids=new Set([...selectedIds].filter(id=>project.objects.some(o=>o.id===id)));if(selected)ids.add(selected);return ids;}
function selectObject(id,e={}){pause();if(!id){selectedIds.clear();selected=null;}else if(e.shiftKey&&selected){const a=project.objects.findIndex(o=>o.id===selected),b=project.objects.findIndex(o=>o.id===id);for(let i=Math.min(a,b);i<=Math.max(a,b);i++)selectedIds.add(project.objects[i].id);selected=id;}else if(e.ctrlKey||e.metaKey){if(selectedIds.has(id))selectedIds.delete(id);else selectedIds.add(id);selected=selectedIds.has(id)?id:[...selectedIds].at(-1);}else{selectedIds.clear();selectedIds.add(id);selected=id;}if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){const group=current()?.group;if(group)for(const o of project.objects)if(o.group===group)selectedIds.add(o.id);}attach();sync();render();}
function bounds(id){const g=groups.get(id),b=new T.Box3().setFromObject(g);return{min:b.min,max:b.max,center:b.getCenter(new T.Vector3())};}
function updateSnaps(){if(!transform)return;const on=$('snap').checked||shiftSnap;transform.setTranslationSnap(on?(project.gridStep||5):null);transform.setRotationSnap(on?T.MathUtils.degToRad(project.angleStep||15):null);transform.setScaleSnap(on?.1:null);}
function snapAfterDrag(o,g){if(transform.getMode()!=='translate'||!($('snap').checked||shiftSnap))return;g.updateWorldMatrix(true,true);const box=bounds(o.id),axis=(transform.axis||'XYZ').toLowerCase(),axes=['x','y','z'].filter(k=>axis.includes(k));if(project.snapObjects){const targets=project.objects.filter(v=>v.visible&&!selectedSet().has(v.id)).map(v=>bounds(v.id));const snap=snapDelta(box,targets,project.snapThreshold,axes);for(const k of axes)g.position[k]+=snap.delta[k];if(snap.hits.length)status('Snapped: '+snap.hits.join(' · '));}g.updateWorldMatrix(true,true);const surfaceBox=bounds(o.id);if(project.snapSurface&&axes.includes('y')&&Math.abs(surfaceBox.min.y-project.surfaceHeight)<project.snapThreshold)g.position.y+=project.surfaceHeight-surfaceBox.min.y;g.updateMatrixWorld(true);}
function previewCompanions(){const active=current(),g=groups.get(active?.id),previous=history.at(-1),before=previous?.objects.find(o=>o.id===active?.id);if(!g||!before)return;const pose={...active,x:g.position.x,y:g.position.y,z:g.position.z,rx:T.MathUtils.radToDeg(g.rotation.x),ry:T.MathUtils.radToDeg(g.rotation.y),rz:T.MathUtils.radToDeg(g.rotation.z),sx:g.scale.x/active.scale,sy:g.scale.y/active.scale,sz:g.scale.z/active.scale};for(const part of previous.objects)if(part.id!==active.id&&selectedSet().has(part.id)&&!part.locked){const target=groups.get(part.id);if(!target)continue;const next=companionPose(before,pose,part,transform.getMode());target.position.set(next.x,next.y,next.z);target.rotation.set(...[next.rx,next.ry,next.rz].map(T.MathUtils.degToRad));target.scale.set(next.scale*next.sx,next.scale*next.sy,next.scale*next.sz);}}
function moveCompanions(o){const previous=history.at(-1),before=previous?.objects.find(v=>v.id===o.id);if(!before)return;for(const part of project.objects)if(part.id!==o.id&&selectedSet().has(part.id)&&!part.locked){const source=previous.objects.find(v=>v.id===part.id);if(source)Object.assign(part,companionPose(before,o,source,transform.getMode()));}}

function placeOnSurface(){commit(()=>{for(const o of project.objects)if(selectedSet().has(o.id)&&!o.locked)o.y+=project.surfaceHeight-bounds(o.id).min.y;});}
// A new piece lands on clear floor near the middle, nearest first, instead of inside what is already there.
function clearSpot(o){
  const taken=project.objects.filter(q=>q.visible!==false&&(q.y||0)<30).map(q=>[q.x||0,q.z||0,(q.width||20)/2,(['box','sphere','cylinder','cone','torus','form','lathe','capsule','wedge','tube','sweep'].includes(q.type)?Math.min(q.depth||q.width||20,q.width||20):q.depth||4)/2]);
  const w=(o.width||20)/2,d=Math.min(o.depth||20,o.width||20)/2;
  const spots=[];
  for(let z=-40;z<=100;z+=14)for(let x=-210;x<=210;x+=14)spots.push([x,z,Math.abs(x)+Math.abs(z-20)*1.4+(z>40?(z-40)*2:0)]);
  spots.sort((a,b)=>a[2]-b[2]);
  const spot=spots.find(([x,z])=>!taken.some(([tx,tz,tw,td])=>Math.abs(x-tx)<w+tw+3&&Math.abs(z-tz)<d+td+3))||[(project.objects.length%5-2)*24,20];
  o.x=spot[0];o.z=spot[1];
}
function addObject(o,place=false){if(place)clearSpot(o);project.objects.push(o);selectedIds.clear();selectedIds.add(o.id);selected=o.id;}
function preview(p){const group=new T.Group();try{for(const o of p.objects)group.add(makeObject(o,textures));content.visible=false;scene.add(group);group.updateMatrixWorld(true);return pngData(320,220,false,'image/png',new T.Box3().setFromObject(group));}finally{scene.remove(group);dispose(group);content.visible=true;render();}}
document.addEventListener('keydown',e=>{if(e.key==='Shift'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){shiftSnap=true;updateSnaps();}});document.addEventListener('keyup',e=>{if(e.key==='Shift'){shiftSnap=false;updateSnaps();}});window.addEventListener('blur',()=>{shiftSnap=false;updateSnaps();});
drawingUI=installDrawing({current,commit,object,addObject,status});
waterStageUI=installWaterStage({scene,content,renderer,floor,grid,key,fill,getProject:()=>project,commit,redraw:render});
stageUI=installStage({scene,renderer,floor,grid,key,fill,ambient,textures,getProject:()=>project,commit,render,mark,addObject,object,placeOnSurface});
printingUI=installPrinting({getProject:()=>project,groups,getSelected:selectedSet,commit,download,filename,content,render});
installMakingExports({getProject:()=>project,groups,content,download,filename,importModel:files=>presentationUI.importModel(files)});
installLandMaker({importModel:files=>presentationUI.importModel(files)});
projectionUI=installProjection({getProject:()=>project,getCamera:()=>camera,getCameraState:cameraState,scene,renderer,content,groups,grid,floor,selectionBox,getTransform:()=>transform,homography,mark,render,getRehearsal:()=>rehearsalUI?.light});
rehearsalUI=installRehearsal({scene,textures,refreshProjection:()=>projectionUI.sync(),lights:[key,fill,ambient,stageUI.rim],getProject:()=>project,getCameraState:cameraState,commit,decodeAssets,render});
syncQuad=projectionUI.sync;
authorUI=installAuthoringUI({getProject:()=>project,current,commit,render,sync,groups,getSelected:selectedSet,select:selectObject,frameSet,object,addObject,placeOnSurface,preview,bounds});
animationUI=installAnimation({getProject:()=>project,current,commit,pause,content,groups,render,cloneCamera,cleanRender,T,renderer,download,filename,setBusy:v=>recording=v,isBusy:()=>recording,mark,createOutputRenderer,disposeOutputRenderer,setTime:t=>{time=t;workbench?.setTime(t)}});
clipsUI=installClips({getProject:()=>project,content,groups,evaluate:animationUI.evaluate,reset:animationUI.reset,cloneCamera,cleanRender,render,pause,renderer,createOutputRenderer,disposeOutputRenderer,setBusy:v=>recording=v,isBusy:()=>recording,mark,commit,download,filename});
solidsUI=installSolids({getProject:()=>project,getSelected:selectedSet,current,commit,groups,object,addObject,select:selectObject,status,pause,grid:pictureGrid});
workbench=installWorkbench({getProject:()=>project,current,commit,getSelected:selectedSet,select:selectObject,draw:drawingUI,cameraState,getCamera:()=>camera,makeCamera,resize,download,filename,decodeAssets,setSelection});
handlingUI=installSelectionTools({canvas,getCamera:()=>camera,getOrbit:()=>orbit,getTransform:()=>transform,getProject:()=>project,getSelected:selectedSet,setSelection,groups,render,sync,pause,frameSelection,isBusy:()=>recording});
creationsUI=installCreations({getProject:()=>project,getSelected:selectedSet,commit,setSelection,pause,selectionBounds,thumbnail:creationThumbnail,decodeAssets,pruneTextures,download,status});
sheetsUI=installSheets({getProject:()=>project,current,commit,object,addObject,decodeAssets,download,status,frameSet,selectTab:tab,getTime:()=>time/project.duration,canvas,groups,getCamera:()=>camera,getOrbit:()=>orbit,getTransform:()=>transform,render,pause});
pinsUI=installSheetPins({current,getProject:()=>project,commit,groups,getCamera:()=>camera,getOrbit:()=>orbit,render,pause});
clothUI=installCloth({current,getProject:()=>project,commit,status,pause,getTime:()=>time/project.duration,getDuration:()=>project.duration,setBusy:v=>recording=v});
stagingUI=installSurfaceStaging({current,getProject:()=>project,commit,decodeAssets,status,cameraState,makeCamera,resize});
clothRecipesUI=installClothRecipes({current,commit});
clothFinishesUI=installClothFinishes({current,commit});
clothPlay=installClothPlayground({current,getProject:()=>project,commit,render,status,pause,getTime:()=>time/project.duration,canvas,groups,scene,getCamera:()=>camera,getOrbit:()=>orbit,getTransform:()=>transform,setBusy:v=>recording=v,cancelPose:()=>{sheetsUI.cancel();pinsUI.cancel();},restore:()=>{attach();sync();}});
makingUI=installMaking({current,clearSpot,keepInView,getProject:()=>project,object,commit,setSelection,frameSelection,field,selectField,status,openDrawing});
const constructionUI=installConstruction({current,clearSpot,keepInView,getProject:()=>project,object,commit,setSelection,frameSelection,selectObject});
const creaseUI = installCreases({current, commit, download, filename});
function placeSelection(mode,target) {
  const ids = [...selectedSet()].filter(id=>!project.objects.find(o=>o.id===id)?.locked);
  const box = selectionBounds(ids);
  if (box.isEmpty()) return status('Select unlocked objects first.');
  const centre = box.getCenter(new T.Vector3());
  const dimensions = box.getSize(new T.Vector3());
  const factor = target / Math.max(dimensions.x,dimensions.y,dimensions.z);
  if (mode==='scale' && (!Number.isFinite(factor) || target<1 || target>1000 ||
      project.objects.some(o=>ids.includes(o.id)&&(o.scale*factor<.05||o.scale*factor>10)))) {
    return status('Choose a size that keeps each object within its scale limits.');
  }
  commit(()=>{
    for (const o of project.objects) {
      if (!ids.includes(o.id)) continue;
      if (mode==='centre') {o.x-=centre.x;o.z-=centre.z;}
      if (mode==='rest') o.y+=(project.surfaceHeight||0)-box.min.y;
      if (mode==='scale') {
        o.x=centre.x+(o.x-centre.x)*factor;
        o.y=box.min.y+(o.y-box.min.y)*factor;
        o.z=centre.z+(o.z-centre.z)*factor;
        o.scale*=factor;
      }
    }
  });
}
function presentationCamera(view,w,h) {
  if (view.position) {
    const c = view.projection==='orthographic' ?
      new T.OrthographicCamera(-160*w/h,160*w/h,160,-160,.1,20000) :
      new T.PerspectiveCamera(view.fov||38,w/h,.1,20000);
    c.position.fromArray(view.position);
    c.lookAt(new T.Vector3(...view.target));
    c.zoom=view.zoom||1;
    c.updateProjectionMatrix();
    return c;
  }
  const c=cloneCamera(w,h);
  const box=selectionBounds(view.fallback===2&&selectedSet().size?[...selectedSet()]:project.objects.filter(o=>o.visible).map(o=>o.id));
  if (!view.fallback || box.isEmpty()) return c;
  const centre=box.getCenter(new T.Vector3()), diameter=Math.max(30,box.getSize(new T.Vector3()).length());
  const direction=view.fallback===1?new T.Vector3(0,0,1):new T.Vector3(1,.65,1).normalize();
  c.position.copy(centre).addScaledVector(direction,diameter*1.7);
  c.lookAt(centre);
  if (c.isOrthographicCamera) c.zoom=260/diameter;
  c.updateProjectionMatrix();
  return c;
}
function capturePresentation(views,withCallouts=false) {
  const w=640,h=480;
  const r=createOutputRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
  r.setSize(w,h);
  r.toneMapping=renderer.toneMapping;
  r.toneMappingExposure=renderer.toneMappingExposure;
  r.shadowMap.enabled=true;
  try {
    return views.map(view=>{
      const c=presentationCamera(view,w,h), image=document.createElement('canvas');
      image.width=w;image.height=h;
      cleanRender(r,c,false,false);
      const ctx=image.getContext('2d');
      ctx.drawImage(r.domElement,0,0);
      if (withCallouts) {
        ctx.font='14px Segoe UI';
        for (const note of projectedCallouts(project,groups,c,w,h)) {
          const width=Math.min(285,ctx.measureText(note.text).width+16);
          const x=Math.min(w-width-4,note.x), y=Math.min(h-25,note.y);
          ctx.fillStyle='#26383d';ctx.fillRect(x,y,width,23);
          ctx.fillStyle='#fff5df';ctx.fillText(note.text,x+7,y+16,width-14);
        }
      }
      return {name:view.name,canvas:image};
    });
  } finally {disposeOutputRenderer(r);}
}
presentationUI=installPresentation({
  getProject:()=>project,current,object,validate,commit,decodeAssets,groups,canvas,pause,attach,
  detach:()=>transform.detach(),render,download,filename,setSelection,frameSelection,placeSelection,
  measure:()=>{const box=selectionBounds();return box.isEmpty()?null:box.getSize(new T.Vector3()).toArray();},
  captureViews:capturePresentation,
  captureLook:candidate=>{
    const original=project;
    try {project=candidate;rebuild();return capturePresentation([{name:'Working view',fallback:0}])[0].canvas;}
    finally {project=original;rebuild();}
  }
});

// Every solid that is selected, or showing, each on its own so that touching pieces keep their own outline.
function cutGeometry(){
  const chosen=selectedSet(),point=new T.Vector3(),out=[];let count=0;content.updateWorldMatrix(true,true);
  const pick=ids=>project.objects.filter(o=>o.visible&&!['sheet','image'].includes(o.type)&&(!ids||ids.has(o.id)));let list=chosen.size?pick(chosen):pick();if(!list.length)throw Error('Choose a solid object. Sheets and pictures have no thickness to cut through.');
  for(const o of list)groups.get(o.id)?.traverse(m=>{if(!m.isMesh||m.userData.decoration||m.userData.printExclude)return;const p=m.geometry.attributes.position,index=m.geometry.index,n=index?.count||p.count,at=Array.from({length:p.count},(_,i)=>point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).toArray()),triangles=[];if((count+=n/3)>250000)throw Error('These are too detailed to cut. Choose fewer objects.');for(let i=0;i<n;i+=3)triangles.push([0,1,2].map(j=>at[index?index.getX(i+j):i+j]));out.push(triangles);});
  return out;
}
function fabricationGeometry(onlySelected) {
  const ids=selectedSet();
  if(onlySelected && ids.size!==1)throw Error('Select one visible solid object.');
  if(onlySelected && ['sheet','image'].includes(current()?.type))throw Error('Choose a closed solid instead of a sheet or image card.');
  const limit=onlySelected?30000:75000, triangles=[], bounds=new T.Box3();
  const point=new T.Vector3();
  content.updateWorldMatrix(true,true);
  for(const object of project.objects){
    if(!object.visible || onlySelected&&!ids.has(object.id))continue;
    groups.get(object.id)?.traverse(mesh=>{
      if(!mesh.isMesh||mesh.userData.decoration||(onlySelected&&mesh.userData.printExclude))return;
      const {position}=mesh.geometry.attributes,index=mesh.geometry.index;
      const length=index?.count||position.count;
      if(length%3 || triangles.length+length/3>limit)throw Error('The selected geometry exceeds this preview’s triangle budget.');
      const points=Array.from({length:position.count},(_,i)=>{
        point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
        bounds.expandByPoint(point);
        return point.toArray();
      });
      for(let i=0;i<length;i+=3)triangles.push([0,1,2].map(j=>points[index?index.getX(i+j):i+j]));
    });
  }
  if(!triangles.length||bounds.isEmpty())throw Error('There is no visible geometry to preview.');
  return {triangles,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}};
}
installFlatCuts({geometry:cutGeometry,download,filename,outTab});
specialistUI=installSpecialist({
  getProject:()=>project,textures,decodeAssets,commit,object,pause,download,filename,
  getSelection:()=>[...selectedSet()],setSelection,frameSelection,geometry:fabricationGeometry,letteringRatio,
  captureViews:capturePresentation,getCameraState:cameraState,
  viewCamera:state=>{project.projection=state.projection;makeCamera(state);resize();sync();}
});
const initialCamera=project.camera;
rebuild();makeCamera(initialCamera);resize();if(!initialCamera)frameSet();sync();
window.JagoWorkshop={live,forms,finishes,suggested,outlines,pictures,picture:(w,h)=>pngData(w,h,true,'image/webp'),get clothPlayground(){return {active:clothPlay.active,diagnostics:clothPlay.diagnostics};},get waterStage(){return waterStageUI;},get isDirty(){return dirty;},get project(){return clone(project);},get selected(){return selected;},get selection(){return [...selectedSet()];},choose:ids=>setSelection(ids,ids[0]||null),get creations(){return creationsUI;},get isolation(){return handlingUI.isolated;},get solids(){return solidsUI;},get printing(){return printingUI;},get drawing(){return drawingUI;},load,receiveSurface:sheetsUI.receiveSurface,openSurface:async raw=>{await load(fresh());history=[];await sheetsUI.receiveSurface(raw);frameSet();},loadExampleFixture:key=>load(key==='pleated-display'?pleatedDisplay({fresh,object}):key.startsWith('cloth-')?clothExample(key.slice(6),{fresh,object}):example(key)),validate,meshReport:()=>meshReport(content),printCheck,homography,render,ready:true,get diagnostics(){return {objects:groups.size,meshesBuilt,textures:textures.size,geometries:renderer.info.memory.geometries,triangles:renderer.info.render.triangles};}};

workspaceUI = setupWorkspace(scope => {
  const ids = scope === 'visible' ? project.objects.filter(o => o.visible).map(o => o.id) : [...selectedSet()];
  const box = selectionBounds(ids);
  if (box.isEmpty()) return null;
  return {
    clearance: box.min.y - project.surfaceHeight,
    size: box.getSize(new T.Vector3()).toArray(),
    centreDistance: ids.length === 2 ? bounds(ids[0]).center.distanceTo(bounds(ids[1]).center) : null
  };
});

// Frames for Send: the same clean camera as Export, stepped through the set's motion.
async function sendFrames({width,height,count,seconds,ids,alpha,progress}){
  if(recording)throw Error('Let the recording finish first.');
  pause();const r=createOutputRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),out=[],hidden=[];r.setSize(width,height);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=renderer.toneMapping;r.toneMappingExposure=renderer.toneMappingExposure;
  if(ids)for(const o of project.objects)if(o.visible&&!ids.includes(o.id)){hidden.push(o);o.visible=false;}
  try{const c=cloneCamera(width,height);for(let i=0;i<count;i++){time=count===1?0:i/count*Math.min(seconds,project.duration);if(count>1){if(animationUI)animationUI.evaluate(time);else content.rotation.y=time/project.duration*Math.PI*2;}cleanRender(r,c,alpha);out.push(r.domElement.toDataURL('image/png'));progress(i+1);await window.JagoSuite.yield();}}
  finally{for(const o of hidden)o.visible=true;disposeOutputRenderer(r);pause();}
  return out;
}
const sendUI=installSend({uid,object,getProject:()=>project,current,selectedIds:()=>[...selectedSet()],commit,addObject,decodeAssets,load,validate,frames:sendFrames,status});
installSession({capture:()=>({...clone(project),camera:cameraState()}),restore:async p=>{await load(p);history=[];future=[];dirty=false;sync();},state:()=>({name:project.name,dirty,revision,edited,recording}),pause,theme:name=>{$('theme').value=name;$('theme').onchange();},themes:()=>[...$('theme').options].map(o=>o.value)});
if(sendUI)sendUI.fresh=fresh;
