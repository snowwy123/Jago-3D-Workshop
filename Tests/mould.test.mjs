// Every moulding tool gives a closed solid of a believable size.
import test from 'node:test';import assert from 'node:assert/strict';import Module from 'manifold-3d';import {mouldSolid,mouldTools,mouldWays,normaliseMould} from '../Source/mould.js';
const mod=await Module();mod.setup();
const mesh=s=>{const m=s.getMesh();return[{vertices:Float32Array.from(m.vertProperties),triangles:Uint32Array.from(m.triVerts)}];};
const cube=mesh(mod.Manifold.cube([60,40,40],true)),ball=mesh(mod.Manifold.sphere(24,48).translate([32,12,0]));
const cases=Object.keys(mouldTools).flatMap(tool=>(mouldWays[tool]||[[undefined]]).map(([way])=>({tool,way,detail:'draft',strut:4,wall:4})));
for(const c of cases)test(c.tool+(c.way?' · '+c.way:''),()=>{const t=performance.now(),r=mouldSolid(mod,mouldTools[c.tool][1]===2?[cube,ball]:[cube],c);
 const m=new mod.Manifold(r.mesh);assert.equal(m.status(),'NoError');assert.ok(r.volume>500&&r.volume<220000,'volume '+r.volume);assert.ok(m.numTri()<150000);console.log(c.tool,c.way||'',Math.round(r.volume),m.numTri(),Math.round(performance.now()-t)+'ms');m.delete();});
test('distances are true',()=>{const r=mouldSolid(mod,[cube],{tool:'grow',offset:5,detail:'normal'}),want=60*40*40+2*5*(60*40*2+40*40)+Math.PI*25*(60+40+40)+4/3*Math.PI*125;assert.ok(Math.abs(r.volume/want-1)<.01,r.volume+' '+want);});
test('melting swells the seam only',()=>{const hard=mod.Manifold.cube([60,40,40],true).add(mod.Manifold.sphere(24,48).translate([32,12,0])).volume(),soft=mouldSolid(mod,[cube,ball],{tool:'melt',blend:10}).volume;assert.ok(soft>hard*1.005&&soft<hard*1.12,soft/hard);});
test('settings are kept in range',()=>{assert.deepEqual(normaliseMould({tool:'nope'}),{tool:'melt',detail:'normal',blend:10});assert.equal(normaliseMould({tool:'shell',wall:900}).wall,15);});
test('too thin says so',()=>assert.throws(()=>mouldSolid(mod,[cube],{tool:'shell',wall:.8,detail:'draft'}),/finer detail/));
