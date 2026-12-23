// SPDX-License-Identifier: MIT
// Finishes beyond the first nine. Colour always stays yours: metals only suggest one when chosen.
import * as T from 'three';
export const finishes = [['paper', 'Matte paper'], ['ceramic', 'Glazed ceramic'], ['enamel', 'Glossy enamel'], ['plastic', 'Coated plastic'], ['rubber', 'Soft rubber'], ['velvet', 'Velvet'], ['metal', 'Brushed metal'], ['polished', 'Polished metal'], ['iridescent', 'Iridescent film'], ['pearl', 'Pearl'], ['glass', 'Translucent glass'], ['frosted', 'Frosted glass'], ['jelly', 'Jelly'], ['wood', 'Matte wood colour'], ['marble', 'Marble'], ['terrazzo', 'Terrazzo'], ['concrete', 'Concrete'], ['speckle', 'Speckled glaze'], ['checker', 'Graphic checker'], ['ink', 'Flat ink']];
export const finishKeys = finishes.map(([k]) => k);
export const suggested = { polished: ['#e0b04c', '#e0b04c'], marble: ['#f1eee8', '#f1eee8'], terrazzo: ['#ece5da', '#ece5da'], concrete: ['#a9a7a1', '#a9a7a1'], pearl: ['#f4e6e2', '#f4e6e2'] };
const NOISE = `float fnHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fnNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fnHash(i),fnHash(i+vec3(1,0,0)),f.x),mix(fnHash(i+vec3(0,1,0)),fnHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(fnHash(i+vec3(0,0,1)),fnHash(i+vec3(1,0,1)),f.x),mix(fnHash(i+vec3(0,1,1)),fnHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fnCloud(vec3 p){return fnNoise(p)*.5+fnNoise(p*2.1+3.)*.28+fnNoise(p*4.3+7.)*.14+fnNoise(p*8.7)*.08;}
`;
const EFFECT = {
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
  if (f === 'concrete') m = P({ roughness: 0.96 });
  if (f === 'speckle') m = P({ roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  if (m && EFFECT[f]) m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vFinish;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = position;');
    s.fragmentShader = 'varying vec3 vFinish;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + EFFECT[f]);
  };
  return m;
}
