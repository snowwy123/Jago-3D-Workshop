// SPDX-License-Identifier: MIT
// Finishes beyond the first nine. Colour always stays yours: metals only suggest one when chosen.
import * as T from 'three';
export const finishes = [['paper', 'Matte paper'], ['ceramic', 'Glazed ceramic'], ['enamel', 'Glossy enamel'], ['plastic', 'Coated plastic'], ['rubber', 'Soft rubber'], ['velvet', 'Velvet'], ['metal', 'Brushed metal'], ['polished', 'Polished metal'], ['iridescent', 'Iridescent film'], ['pearl', 'Pearl'], ['glass', 'Translucent glass'], ['frosted', 'Frosted glass'], ['jelly', 'Jelly'], ['wood', 'Matte wood colour'], ['marble', 'Marble'], ['terrazzo', 'Terrazzo'], ['concrete', 'Concrete'], ['speckle', 'Speckled glaze'], ['checker', 'Graphic checker'], ['ink', 'Flat ink'],
  ['veined', 'Veined marble'], ['malachite', 'Banded stone'], ['oak', 'Wood grain'], ['hammered', 'Hammered metal'], ['crackle', 'Crackle glaze'], ['shell', 'Mother of pearl'], ['stripe', 'Candy stripe']];
export const finishKeys = finishes.map(([k]) => k);
export const suggested = { polished: ['#e0b04c', '#e0b04c'], marble: ['#f1eee8', '#f1eee8'], terrazzo: ['#ece5da', '#ece5da'], concrete: ['#a9a7a1', '#a9a7a1'], pearl: ['#f4e6e2', '#f4e6e2'], veined: ['#efece6', '#efece6'], malachite: ['#1d8a63', '#1d8a63'], oak: ['#b98350', '#b98350'], hammered: ['#c9793f', '#c9793f'], crackle: ['#8fbfb4', '#8fbfb4'], shell: ['#e6e2dd', '#e6e2dd'] };
const NOISE = `float fnHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fnNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fnHash(i),fnHash(i+vec3(1,0,0)),f.x),mix(fnHash(i+vec3(0,1,0)),fnHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(fnHash(i+vec3(0,0,1)),fnHash(i+vec3(1,0,1)),f.x),mix(fnHash(i+vec3(0,1,1)),fnHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fnCloud(vec3 p){return fnNoise(p)*.5+fnNoise(p*2.1+3.)*.28+fnNoise(p*4.3+7.)*.14+fnNoise(p*8.7)*.08;}
vec2 fnCell(vec3 p,out vec3 id){vec3 i=floor(p);float a=9.,b=9.;id=i;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=i+vec3(x,y,z);float d=distance(p,g+vec3(fnHash(g),fnHash(g+7.),fnHash(g+13.)));if(d<a){b=a;a=d;id=g;}else b=min(b,d);}return vec2(a,b);}
float fnDent(vec3 p){vec3 id;float d=min(.7,fnCell(p/10.,id).x);return d*d*2.2;}
float fnEdge(vec3 p){vec3 id;vec2 d=fnCell(p,id);return d.y-d.x;}
`;
// Dents are pressed into the light rather than the shape, so the model stays clean for printing.
const DENTS = 'float fnH0=fnDent(vFinish);vec3 fnG=vec3(fnDent(vFinish+vec3(.35,0.,0.)),fnDent(vFinish+vec3(0.,.35,0.)),fnDent(vFinish+vec3(0.,0.,.35)))-fnH0;normal=normalize(normal-normalize(normalMatrix*vec3(1.,0.,0.))*fnG.x*2.4-normalize(normalMatrix*vec3(0.,1.,0.))*fnG.y*2.4-normalize(normalMatrix*vec3(0.,0.,1.))*fnG.z*2.4);';
const EFFECT = {
  // Main veins run one way and fork; hairlines cross between them.
  veined: 'vec3 fnQ=vFinish+34.*(vec3(fnCloud(vFinish*.022),fnCloud(vFinish*.022+11.),fnCloud(vFinish*.022+23.))-.5);float fnD=dot(fnQ,normalize(vec3(.75,.55,.38)))*.034;float fnW=fnCloud(vFinish*.03+4.);float fnV=abs(fract(fnD+.3*fnCloud(fnQ*.06))-.5)*2.;float fnU=abs(fract(dot(fnQ,normalize(vec3(-.4,.8,.45)))*.045+.4*fnCloud(fnQ*.09+3.))-.5)*2.;float fnM=1.-smoothstep(.02,.1+.16*fnW,fnV);float fnS=(1.-smoothstep(.0,.055,fnU))*smoothstep(.36,.56,fnW);diffuseColor.rgb*=.84+.22*fnW;diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.55,fnV));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.047,.055),fnM*(.55+.45*fnW));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.095,.07),fnS*.75);',
  malachite: 'vec3 fnP=vFinish*.028;float fnR=fnNoise(fnP)*.62+fnNoise(fnP*1.9+5.)*.3+fnNoise(fnP*5.)*.05;float fnB=fract(fnR*11.);float fnL=smoothstep(.0,.12,fnB)*(1.-smoothstep(.55,1.,fnB));float fnT=fnHash(vec3(floor(fnR*11.),3.,7.));diffuseColor.rgb=mix(diffuseColor.rgb*.18,diffuseColor.rgb*(.7+1.1*fnT),.25+.75*fnL);',
  // A plank cut from a log: rings around a leaning axis, fine pores along it, and the odd knot of darker wood.
  oak: 'vec3 fnP=vFinish*vec3(1.,.12,1.);vec2 fnA=vec2(vFinish.x+46.+vFinish.y*.11,vFinish.z*.8+17.)+8.*(vec2(fnNoise(fnP*.05),fnNoise(fnP*.05+9.))-.5);float fnR=length(fnA)*.17+fnNoise(fnP*.22)*.35;float fnG=fract(fnR);float fnE=smoothstep(.15,.86,fnG)*(1.-smoothstep(.93,1.,fnG));float fnF=fnNoise(vFinish*vec3(2.6,.09,2.6));diffuseColor.rgb*=mix(1.12,.56,fnE*.8)*(.86+.2*fnF);diffuseColor.rgb*=1.-.35*smoothstep(.72,.86,fnNoise(vFinish*vec3(1.7,.16,1.7)+5.));',
  hammered: '',
  crackle: 'float fnC1=fnEdge(vFinish/15.+.5*fnNoise(vFinish*.09)),fnC2=fnEdge(vFinish/6.5+7.);float fnC=max(1.-smoothstep(.0,.045,fnC1),.55*(1.-smoothstep(.0,.05,fnC2))*smoothstep(.35,.6,fnNoise(vFinish*.05)));diffuseColor.rgb*=.9+.2*fnCloud(vFinish*.06);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.16,fnC);',
  shell: 'vec3 fnP=vFinish*.03;float fnR=fnCloud(fnP+1.4*vec3(fnNoise(fnP*1.3),fnNoise(fnP*1.3+5.),fnNoise(fnP*1.3+9.)));vec3 fnI=.5+.5*cos(6.2832*(fnR*2.6+vec3(.0,.33,.62)));diffuseColor.rgb*=mix(vec3(1.),.62+.62*fnI,.62);diffuseColor.rgb*=.93+.09*sin(fnR*70.);',
  stripe: 'float fnX=(vFinish.y+vFinish.x*.55+vFinish.z*.55)/18.,fnS=abs(fract(fnX)-.5)*2.,fnE=fwidth(fnX)*1.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.9,.84),smoothstep(.5-fnE,.5+fnE,fnS));',
  marble: 'float fnV=abs(sin((vFinish.x*.05+vFinish.y*.032+vFinish.z*.04)+fnCloud(vFinish*.035)*7.5));float fnW=fnCloud(vFinish*.02+4.);diffuseColor.rgb*=mix(1.,.80+.2*fnW,.6);diffuseColor.rgb=mix(diffuseColor.rgb*.34,diffuseColor.rgb,smoothstep(.0,.13+.12*fnW,fnV));',
  concrete: 'float fnC=fnCloud(vFinish*.11);diffuseColor.rgb*=.78+.36*fnC;diffuseColor.rgb*=1.-.2*smoothstep(.76,.86,fnNoise(vFinish*1.5));',
  speckle: 'float fnS=fnNoise(vFinish*1.15);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.22,smoothstep(.74,.8,fnS));diffuseColor.rgb*=.95+.08*fnNoise(vFinish*.2);',
  terrazzo: 'vec3 fnP=vFinish/7.,fnI=floor(fnP);float fnA=9.,fnB=9.;vec3 fnId=vec3(0.);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c)+fnI;vec3 o=g+vec3(fnHash(g),fnHash(g+7.),fnHash(g+13.));float d=distance(fnP,o)*(.75+.5*fnHash(g+21.));if(d<fnA){fnB=fnA;fnA=d;fnId=g;}else fnB=min(fnB,d);}float fnK=fnHash(fnId+3.);vec3 fnT=fnK<.25?vec3(.66,.20,.12):fnK<.45?vec3(.10,.26,.27):fnK<.62?vec3(.75,.45,.13):fnK<.8?vec3(.16,.15,.17):vec3(.88,.86,.82);diffuseColor.rgb=mix(diffuseColor.rgb,fnT,step(fnA,.46)*step(.13,fnB-fnA)*step(.28,fnHash(fnId+31.)));'
};
export function finishMaterial(o, colour) {
  const f = o.finish, P = (s) => new T.MeshPhysicalMaterial({ color: colour, ...s });
  let m = null;
  if (f === 'enamel') m = P({ roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04 });
  if (f === 'rubber') m = P({ roughness: 0.62, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new T.Color('#ffffff') });
  if (f === 'velvet') m = P({ roughness: 1, sheen: 1, sheenRoughness: 0.32, sheenColor: new T.Color(colour).lerp(new T.Color('#ffffff'), 0.55) });
  if (f === 'polished') m = P({ metalness: 1, roughness: 0.09 });
  if (f === 'pearl') m = P({ metalness: 0.12, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, iridescence: 0.75, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420], sheen: 0.5, sheenColor: new T.Color('#ffe9f3') });
  if (f === 'frosted') m = P({ roughness: 0.55, transmission: 0.92, thickness: 14, ior: 1.3, attenuationColor: new T.Color(colour), attenuationDistance: 90 });
  if (f === 'jelly') m = P({ roughness: 0.14, transmission: 0.72, thickness: 30, ior: 1.36, attenuationColor: new T.Color(colour), attenuationDistance: 38, clearcoat: 1, clearcoatRoughness: 0.06 });
  if (f === 'marble') m = P({ roughness: 0.18, clearcoat: 0.5, clearcoatRoughness: 0.12 });
  if (f === 'terrazzo') m = P({ roughness: 0.34, clearcoat: 0.25, clearcoatRoughness: 0.2 });
  if (f === 'veined') m = P({ roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  if (f === 'malachite') m = P({ roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.08 });
  if (f === 'oak') m = P({ roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.4 });
  if (f === 'hammered') m = P({ metalness: 1, roughness: 0.2 });
  if (f === 'crackle') m = P({ roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
  if (f === 'shell') m = P({ metalness: 0.2, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [240, 480] });
  if (f === 'stripe') m = P({ roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.06 });
  if (f === 'concrete') m = P({ roughness: 0.96 });
  if (f === 'speckle') m = P({ roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  if (m && f in EFFECT) m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vFinish;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = position;');
    s.fragmentShader = (f === 'hammered' ? 'uniform mat3 normalMatrix;\n' : '') + 'varying vec3 vFinish;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + EFFECT[f]);
    if (f === 'hammered') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + DENTS);
  };
  return m;
}
