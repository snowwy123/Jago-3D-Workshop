// SPDX-License-Identifier: MIT
// MP4 turntable, USDZ, real-size GLB, flat cutting files and pegs. Pass a folder to keep the files.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:1440,height:950}}),errors=[],keep=process.argv[2];if(keep)fs.mkdirSync(keep,{recursive:true});p.on('pageerror',e=>errors.push(e.stack));try{
await p.goto('file:///'+path.resolve(__dirname,'..').replaceAll('\\','/')+'/index.html');await p.waitForFunction(()=>window.JagoWorkshop?.ready);
const click=id=>p.evaluate(i=>document.getElementById(i).click(),id),save=async id=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),click(id)]),bytes=fs.readFileSync(await d.path());if(keep)fs.writeFileSync(path.join(keep,d.suggestedFilename()),bytes);return{name:d.suggestedFilename(),bytes}};
// Two blocks, one standing on the other.
await p.evaluate(()=>{const w=JagoWorkshop.project;w.objects=[];return JagoWorkshop.load(w)});
await p.evaluate(()=>{for(const n of ['Base','Tower'])document.querySelector('[data-solid=box],[data-add=box]').click()});
await p.evaluate(()=>{const w=JagoWorkshop.project;const [a,c]=w.objects.slice(-2);Object.assign(a,{name:'Base',width:80,height:30,depth:60,x:0,z:0,y:0,bevel:0,visible:true});Object.assign(c,{name:'Tower',width:50,height:70,depth:40,x:0,z:0,y:30,bevel:0,visible:true});w.objects=[a,c];return JagoWorkshop.load(w)});
const boxes=await p.evaluate(()=>JagoWorkshop.project.objects.map(o=>[o.name,o.y,o.height]));console.log(boxes);
await p.evaluate(()=>JagoWorkshop.choose(JagoWorkshop.project.objects.map(o=>o.id)));await click('pegSolids');await p.waitForFunction(()=>JagoWorkshop.project.objects.length===4,null,{timeout:50000});
const volume=o=>{let n=0;const v=i=>o.vertices.slice(i*3,i*3+3);for(let i=0;i<o.triangles.length;i+=3){const [a,b,c]=[0,1,2].map(k=>v(o.triangles[i+k]));n+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}return n};
let set=(await p.evaluate(()=>JagoWorkshop.project.objects)).slice(2);assert.deepEqual(set.map(o=>o.name),['Base · pegs','Tower · holes']);
const plug=volume(set[0])-80*30*60,hole=50*70*40-volume(set[1]);console.log('pegs add',plug.toFixed(1),'holes take',hole.toFixed(1),'height',set[0].height);assert.ok(plug>2*Math.PI*6.25*7.4&&plug<2*Math.PI*6.25*8.1,'two 5 mm pegs, 8 mm long');assert.ok(hole>plug*1.1&&hole<plug*1.35,'the holes leave a gap');assert.ok(Math.abs(set[0].height-38)<.01);
assert.ok(await p.locator('#pegPanel').isVisible());if(keep){await click('pegApart');await p.waitForTimeout(500);await p.screenshot({path:path.join(keep,'pegs.png')});await click('pegApart')}
await p.evaluate(()=>{const s=document.getElementById('peg-shape');s.value='square';s.onchange()});await p.waitForFunction(()=>JagoWorkshop.project.objects[2].solidRecipe.pegs.shape==='square',null,{timeout:50000});set=(await p.evaluate(()=>JagoWorkshop.project.objects)).slice(2);assert.equal(set.length,2);assert.ok(Math.abs(volume(set[0])-144000-2*25*8)<14,'square pegs');
await click('pegSwap');await p.waitForFunction(()=>JagoWorkshop.project.objects[2].solidRecipe.pegs.swap,null,{timeout:50000});set=(await p.evaluate(()=>JagoWorkshop.project.objects)).slice(2);assert.ok(volume(set[0])<144000&&volume(set[1])>140000,'swapped');
// Saved and opened again exactly.
const saved=await p.evaluate(async()=>{const a=JagoWorkshop.project;await JagoWorkshop.load(structuredClone(a));return JSON.stringify(a.objects)===JSON.stringify(JagoWorkshop.project.objects)});assert.ok(saved,'opens the same');
await p.evaluate(()=>JagoWorkshop.choose([JagoWorkshop.project.objects[2].id]));
await click('output');await p.evaluate(()=>document.querySelector('[data-out=cut]').click());if(keep)await p.screenshot({path:path.join(keep,'cut.png')});assert.match(await p.locator('#cutStatus').textContent(),/80\.0 × 30\.0 mm/);
const cut=(await save('cutDXF')).bytes.toString();assert.match(cut,/AC1009/);assert.match(cut,/\$INSUNITS\r\n70\r\n4/);assert.ok(cut.includes('POLYLINE')&&cut.endsWith('EOF\r\n'));await save('cutSVG');
await p.evaluate(()=>{const s=document.getElementById('cutView');s.value='top';s.onchange()});assert.match(await p.locator('#cutStatus').textContent(),/80\.0 × 60\.0 mm/);
// Kept file sizes and shapes.
await p.evaluate(()=>{document.querySelector('[data-out=model]').click()});if(keep)await p.screenshot({path:path.join(keep,'model.png')});const usd=await save('usdzExport');assert.equal(usd.bytes.readUInt32LE(0),0x04034b50);assert.ok(usd.bytes.includes('#usda 1.0'));const glb=await save('glb'),json=JSON.parse(glb.bytes.subarray(20,20+glb.bytes.readUInt32LE(12)).toString());console.log(json.nodes.map(n=>n.name).slice(0,8));
await p.evaluate(()=>{document.querySelector('[data-out=image]').click();const set=(i,v)=>{const e=document.getElementById(i);e.value=v;e.onchange?.()};set('outputWidth',640);set('outputHeight',360);set('duration',2);set('clipFps',24)});if(keep)await p.screenshot({path:path.join(keep,'video.png')});
const clip=await save('saveClip');console.log(clip.name,clip.bytes.length,await p.locator('#outputStatus').textContent());assert.match(clip.name,/(turntable|motion)\.(mp4|webm)$/);
const seen=await p.evaluate(async b64=>{const v=document.createElement('video');v.muted=true;v.src='data:video/mp4;base64,'+b64;await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=()=>j(Error('will not play'))});return[v.duration,v.videoWidth,v.videoHeight]},clip.bytes.toString('base64'));assert.ok(Math.abs(seen[0]-2)<.05,String(seen));assert.deepEqual(seen.slice(1),[640,360]);
await click('outputClose');
// Too far apart is explained.
await p.evaluate(()=>{const w=JagoWorkshop.project;w.objects=w.objects.slice(0,2);w.objects.forEach(o=>o.visible=true);w.objects[1].y+=12;return JagoWorkshop.load(w)});await p.evaluate(()=>JagoWorkshop.choose(JagoWorkshop.project.objects.map(o=>o.id)));await click('pegSolids');await p.waitForFunction(()=>/12\.0 mm apart/.test(document.body.innerText),null,{timeout:30000});
assert.deepEqual(errors,[]);console.log('ok  outside exports');}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
