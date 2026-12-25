// SPDX-License-Identifier: MIT
// Flat outlines for laser cutters, vinyl and CNC: any solid sliced through, saved as DXF or SVG in millimetres.
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {sectionLoops} from './fabrication-lab.js';
const round=n=>+n.toFixed(4)||0;

// The oldest DXF there is, on purpose: every cutter program reads it.
export function dxf(shapes,height,texts=[]){
  const out=[],put=(...pairs)=>{for(let i=0;i<pairs.length;i+=2)out.push(pairs[i],pairs[i+1]);},layers=[...new Set([...shapes,...texts].map(s=>s.layer))],colours={CUT:1,'SCORE':5,'SCORE-MOUNTAIN':5,'SCORE-VALLEY':3,LABELS:8},all=shapes.flatMap(s=>s.points);
  const low=[0,1].map(k=>all.reduce((n,p)=>Math.min(n,k?height-p[1]:p[0]),Infinity)),high=[0,1].map(k=>all.reduce((n,p)=>Math.max(n,k?height-p[1]:p[0]),-Infinity));
  put(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,9,'$EXTMIN',10,round(low[0]),20,round(low[1]),9,'$EXTMAX',10,round(high[0]),20,round(high[1]),0,'ENDSEC');
  put(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);
  for(const l of layers)put(0,'LAYER',2,l,70,0,62,colours[l]||7,6,'CONTINUOUS');
  put(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  for(const {points,closed,layer} of shapes){
    if(points.length===2&&!closed){put(0,'LINE',8,layer,10,round(points[0][0]),20,round(height-points[0][1]),11,round(points[1][0]),21,round(height-points[1][1]));continue;}
    put(0,'POLYLINE',8,layer,66,1,10,0,20,0,70,closed?1:0);for(const [x,y] of points)put(0,'VERTEX',8,layer,10,round(x),20,round(height-y));put(0,'SEQEND',8,layer);
  }
  for(const {x,y,size,text,layer} of texts)put(0,'TEXT',8,layer,10,round(x),20,round(height-y),40,size,1,text);
  put(0,'ENDSEC',0,'EOF');return out.join('\r\n')+'\r\n';
}
// Reads the studio's own cutting SVGs: each group with an id becomes a layer.
export function svgToDXF(svg){
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml'),[, ,,height]=doc.documentElement.getAttribute('viewBox').split(/\s+/).map(Number),shapes=[];
  for(const path of new SVGLoader().parse(svg).paths){
    const layer=path.userData.node.closest('g[id]')?.id;if(!layer||!/^(cut|score)/.test(layer))continue;
    for(const sub of path.subPaths){const points=[];for(const p of sub.getPoints(24)){const last=points.at(-1);if(!last||Math.hypot(p.x-last[0],p.y-last[1])>1e-5)points.push([p.x,p.y]);}
      const first=points[0],end=points.at(-1),joined=points.length>2&&Math.hypot(first[0]-end[0],first[1]-end[1])<1e-4;if(joined)points.pop();
      if(points.length>1)shapes.push({points,closed:joined||sub.autoClose,layer:layer.toUpperCase()});}
  }
  const texts=[...doc.querySelectorAll('text')].map(t=>({x:+t.getAttribute('x'),y:+t.getAttribute('y'),size:3,text:t.textContent.replace(/·/g,'-').replace(/[^\x20-\x7e]/g,''),layer:'LABELS'}));
  return dxf(shapes,height,texts);
}
const turned={front:([x,y,z])=>[x,z,-y],top:p=>p,side:([x,y,z])=>[-z,x,-y]};
export function flatOutline(parts,view,at=.5){
  const sets=parts.map(p=>p.map(t=>t.map(turned[view])));let low=Infinity,high=-Infinity;for(const tris of sets)for(const t of tris)for(const p of t){low=Math.min(low,p[1]);high=Math.max(high,p[1]);}
  const level=low+(high-low)*Math.min(.999,Math.max(.001,at))+1e-5,loops=sets.flatMap(tris=>sectionLoops(tris,level));
  if(!loops.length)throw Error('There is nothing solid there. Move the cut.');
  const all=loops.flat(),x=all.reduce((n,p)=>Math.min(n,p[0]),Infinity),y=all.reduce((n,p)=>Math.min(n,p[1]),Infinity),w=all.reduce((n,p)=>Math.max(n,p[0]),-Infinity)-x,h=all.reduce((n,p)=>Math.max(n,p[1]),-Infinity)-y;
  // Points that lie on the line between their neighbours add nothing but file size.
  const tidy=loop=>{let kept=loop.map(([a,b])=>[a-x,b-y]);const out=[];for(let i=0;i<kept.length;i++){const a=out.at(-1)||kept.at(-1),b=kept[i],c=kept[(i+1)%kept.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1e-6||Math.abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/l>.002)out.push(b);}return out.length>2?out:kept;};
  return {loops:loops.map(tidy),width:w,height:h};
}
const outlineSVG=({loops,width:w,height:h})=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+round(w)+'mm" height="'+round(h)+'mm" viewBox="0 0 '+round(w)+' '+round(h)+'"><g id="cut" fill="none" stroke="#ff0000" stroke-width="0.1">'+loops.map(l=>'<path d="M'+l.map(p=>round(p[0])+' '+round(p[1])).join('L')+'Z"/>').join('')+'</g></svg>';

export function installFlatCuts({geometry,download,filename,outTab}){
  const $=id=>document.getElementById(id),tab=document.createElement('button'),section=document.createElement('section');
  tab.type='button';tab.dataset.out='cut';tab.textContent='Cutting';tab.onclick=()=>{outTab('cut');draw();};document.querySelector('[data-out=print]').after(tab);
  section.id='out-cut';section.hidden=true;section.innerHTML='<p>A flat outline of what is selected, or of everything showing. For laser cutters, vinyl cutters and CNC. Real size, in millimetres.</p><canvas id="cutPreview" width="640" height="300" aria-label="The outline that will be cut" style="display:block;width:100%;height:auto;margin:6px 0 10px"></canvas><div class="pair"><label>Seen from<select id="cutView"><option value="front">The front</option><option value="top">Above</option><option value="side">The side</option></select></label><label>Cut through at<input id="cutAt" type="range" min="0" max="100" value="50"></label></div><p id="cutStatus" class="hint" role="status"></p><div class="pair"><button id="cutDXF" class="primary">Save DXF</button><button id="cutSVG">Save SVG</button></div><p class="hint">Folded boxes, stacked layers and pleats have their own cutting files in Paper kits and Sheet.</p>';
  $('out-print').after(section);
  const make=()=>flatOutline(geometry(),$('cutView').value,+$('cutAt').value/100);
  function draw(){
    const c=$('cutPreview'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
    try{const {loops,width:w,height:h}=make(),k=Math.min((c.width-40)/w,(c.height-40)/h);g.translate((c.width-w*k)/2,(c.height-h*k)/2);g.beginPath();for(const l of loops){l.forEach(([x,y],i)=>i?g.lineTo(x*k,y*k):g.moveTo(x*k,y*k));g.closePath();}g.fillStyle='#e9d9b8';g.fill('evenodd');g.lineWidth=2;g.lineJoin='round';g.strokeStyle='#c4482f';g.stroke();g.setTransform(1,0,0,1,0,0);$('cutStatus').textContent=round(w).toFixed(1)+' × '+round(h).toFixed(1)+' mm · '+loops.length+(loops.length===1?' closed line':' closed lines');$('cutDXF').disabled=$('cutSVG').disabled=false;}
    catch(e){g.setTransform(1,0,0,1,0,0);$('cutStatus').textContent=e.message;$('cutDXF').disabled=$('cutSVG').disabled=true;}
  }
  $('cutView').onchange=draw;$('cutAt').oninput=draw;
  $('cutDXF').onclick=()=>{const o=make();download(new Blob([dxf(o.loops.map(points=>({points,closed:true,layer:'CUT'})),o.height)],{type:'image/vnd.dxf'}),filename()+'-outline.dxf');$('outputStatus').textContent='DXF saved. If the program asks, the units are millimetres.';};
  $('cutSVG').onclick=()=>{download(new Blob([outlineSVG(make())],{type:'image/svg+xml'}),filename()+'-outline.svg');$('outputStatus').textContent='SVG saved at real size.';};
  return {draw};
}
