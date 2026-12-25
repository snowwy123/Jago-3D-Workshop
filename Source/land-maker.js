// SPDX-License-Identifier: MIT
// Land shaped by noise, then worn by rain, made into a closed solid you can place, light and print.
import {ground,rain} from './land-carve.js';import {reliefMesh} from './making-exports.js';import {binarySTL} from './printing.js';
export const landKinds={mountains:'Mountains',canyons:'Canyons',island:'Island',volcano:'Volcano',hills:'Rolling hills',terraces:'Terraces'};
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
// Heights from 0 to 1, always the same for the same settings.
export function makeLand({kind='mountains',seed=1,size=180,worn=.6,rough=.6}={}){
  // Made a little larger than asked and trimmed, so rain reaches the edges too.
  const m=Math.round(size*.07),n=size+m*2,h=ground(n,seed,{wrap:false,scale:kind==='mountains'&&rough>.4?3:2,ridges:kind==='island'?.45:kind==='mountains'?.12+rough*.3:.05}),keep=new Float32Array(h.length),deep=kind==='canyons'?.34:.42;
  soften(h,n,.5-rough*.35);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,d=Math.hypot((x-m)/(size-1)*2-1,(y-m)/(size-1)*2-1);let v=h[i];
    if(kind==='island')v=Math.max(0,(v*1.25-.12)*(1-smooth(.35,1,d+(v-.5)*.5)));
    else if(kind==='volcano'){const e=d+(v-.5)*.16,cone=Math.max(0,1-e*1.02);v=Math.min(Math.pow(cone,1.55)+v*.12*(1-cone),.72-smooth(.24,.05,e)*.3)+v*.1;}
    else if(kind==='canyons'){v=smooth(.12,.68,v);const step=v*4,f=Math.floor(step),r=step-f;v=(f+smooth(.3,.8,r)*.75+r*.25)/4;keep[i]=r<.3||r>.8?.8:.35;}
    else if(kind==='terraces')v=smooth(0,1,v);
    else if(kind==='mountains')v=Math.pow(v,1.2);h[i]=v*deep;}
  if(worn>0){rain(h,n,n,{drops:Math.round(n*n*worn*1.6),seed:seed+5,strength:.8,keep:kind==='canyons'?keep:null});soften(h,n,.35);}
  const out=new Float32Array(size*size);let lo=Infinity,hi=-Infinity;for(let y=0;y<size;y++)for(let x=0;x<size;x++){let v=h[(y+m)*n+x+m]/deep;if(kind==='terraces'){const s=v*8,f=Math.floor(s);v=(f+smooth(.55,1,s-f))/8;}out[y*size+x]=v;lo=Math.min(lo,v);hi=Math.max(hi,v);}
  if(kind==='island')lo=0;const range=hi-lo||1;for(let i=0;i<out.length;i++)out[i]=(out[i]-lo)/range;return out;
}
function soften(h,n,amount){const from=h.slice();for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const i=y*n+x,near=(from[i-1]+from[i+1]+from[i-n]+from[i+n])*.17+(from[i-n-1]+from[i-n+1]+from[i+n-1]+from[i+n+1])*.08;h[i]=from[i]+(near-from[i])*amount;}}
export function installLandMaker({importModel}){
  const $=id=>document.getElementById(id),dialog=document.createElement('dialog');dialog.id='landDialog';dialog.innerHTML='<h2>Land worn by rain</h2><p>Thousands of raindrops run down the land and cut its valleys. The result is one closed solid.</p><canvas id="landPreview" width="560" height="300" style="width:100%" aria-label="Preview of the land"></canvas><div class="pair"><label>Kind<select id="landKind">'+Object.entries(landKinds).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><button id="landAnother" type="button">Another</button></div><label>Rain<input id="landWorn" type="range" min="0" max="1" step=".05" value=".6"></label><label>Ruggedness<input id="landRough" type="range" min="0" max="1" step=".05" value=".6"></label><div class="pair"><label>Width, mm<input id="landWidth" type="number" min="20" max="300" value="120"></label><label>Height, mm<input id="landHeight" type="number" min="2" max="150" value="34"></label><label>Base, mm<input id="landBase" type="number" min="1" max="40" step=".5" value="4"></label></div><p id="landStatus" class="hint" role="status"></p><div class="pair"><button id="landMake" class="primary">Add to scene</button><button id="landClose">Close</button></div>';document.body.append(dialog);
  const open=document.createElement('button');open.type='button';open.id='landOpen';open.className='btn';open.textContent='Land worn by rain…';open.title='Mountains, canyons, islands and more, ready to place or print';($('reliefOpen')||$('importGLB')).after(open);
  let seed=1,wait=0;const settings=size=>({kind:$('landKind').value,seed,size,worn:+$('landWorn').value,rough:+$('landRough').value});
  const draw=()=>{const n=130,h=makeLand(settings(n)),c=$('landPreview'),g=c.getContext('2d'),tall=Math.min(1.4,+$('landHeight').value/Math.max(1,+$('landWidth').value))*c.width*.62;g.clearRect(0,0,c.width,c.height);const spot=(x,y)=>[c.width/2+(x-y)/n*c.width*.47,c.height*.42+(x+y)/n*c.height*.27-h[y*n+x]*tall];
    for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const i=y*n+x,l=Math.max(.16,Math.min(1,.62+(h[i+1]-h[i])*n*tall/c.width*.55-(h[i+n]-h[i])*n*tall/c.width*.3));g.fillStyle=g.strokeStyle='rgb('+[236,226,208].map(q=>Math.round(q*l))+')';g.beginPath();for(const [k,[a,b]]of [[x,y],[x+1,y],[x+1,y+1],[x,y+1]].entries())g[k?'lineTo':'moveTo'](...spot(a,b));g.closePath();g.fill();g.stroke();}};
  const later=()=>{clearTimeout(wait);wait=setTimeout(draw,60);};for(const id of ['landKind','landWorn','landRough','landWidth','landHeight'])$(id).addEventListener('input',later);
  open.onclick=()=>{dialog.showModal();draw();};$('landClose').onclick=()=>dialog.close();$('landAnother').onclick=()=>{seed=1+Math.floor(Math.random()*999999);draw();};
  $('landMake').onclick=async()=>{const button=$('landMake');button.disabled=true;try{const width=+$('landWidth').value,tall=+$('landHeight').value,base=+$('landBase').value;if(!(width>=20&&width<=300))throw Error('Choose a width from 20 to 300 mm.');if(!(tall>=2&&tall<=150&&base>=1&&base<=40))throw Error('Choose a height from 2 to 150 mm and a base from 1 to 40 mm.');$('landStatus').textContent='Raining…';await new Promise(r=>setTimeout(r,20));
    const n=200,mesh=reliefMesh(makeLand(settings(n)),n,n,{width,low:base,high:base+tall});await importModel([new File([binarySTL(mesh)],landKinds[$('landKind').value]+'.stl')]);$('landStatus').textContent='';dialog.close();}catch(e){$('landStatus').textContent=e.message;}finally{button.disabled=false;}};
}
