// SPDX-License-Identifier: MIT
import * as T from 'three';
import {alignedLetters} from './specialist-tools.js';
import {captureLook} from './presentation-model.js';

export const studies = [
  ['balloon-party','Balloon type · puffed lettering'],
  ['loose-line','Loose line · drawn tubes and ribbons'],
  ['quiet-objects','Quiet objects · still life'],
  ['morning-coffee','Morning coffee · still life with steam'],
  ['paper-town','Paper town · little scene'],
  ['podium','Podium · product stage'],
  ['curio-shelf','Curio shelf · stone, glaze and metal'],
  ['window-garden','Window garden · cut-out shapes'],
  ['bent-words','Bent words · twist and wrap'],
  ['shadow-relay','Shadow Relay · light study'],
  ['prism-poster','Prism · crumpled holographic poster'],
  ['kinetic-orbit','Kinetic Orbit · animated sculpture'],
  ['ocean-breakwater','Breakwater · ocean stage'],
  ['moonlit-coast','Moonlit coast · night ocean'],
  ['signal-pavilion','Signal Pavilion · folds and projection'],
  ['afterimage-mapping','Afterimage · projection mapping'],
  ['viewpoint-offset','Offset · reads from one spot'],
  ['strata-relief','Strata · layered sculpture'],
  ['paper-delta','Delta · printable prism']
];

function camera(position,target) {
  return {name:'Working view',position,target,projection:'perspective',zoom:1,fov:38};
}
function stage(project,name,background,surface,view){
  Object.assign(project,{name,background,surfaceColour:surface,camera:view,projection:'perspective',
    outputCamera:view,grid:false,light:'studio',lightPower:1.2,fillPower:.55,ambientPower:.42,environmentPower:.58});
}
function artwork(title,subtitle,background,ink,accent){
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=480;
  const g=canvas.getContext('2d');
  if(Array.isArray(background)){
    const foil=g.createLinearGradient(110,0,840,480);
    background.forEach((colour,i)=>foil.addColorStop(i/(background.length-1),colour));
    g.fillStyle=foil;
  }else g.fillStyle=background;
  g.fillRect(0,0,960,480);
  g.fillStyle=ink;g.font='88px "Bowlby One", "Albert Sans", sans-serif';g.fillText(title,56,123,846);
  g.font='600 24px "Albert Sans", sans-serif';g.fillText(subtitle,61,167,820);
  g.strokeStyle=accent;g.lineWidth=4;
  for(let row=0;row<9;row++){
    g.beginPath();
    for(let x=45;x<=915;x+=5){
      const y=235+row*23+Math.sin(x*.015+row*.3)*25;
      if(x===45)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.stroke();
  }
  g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(24,24,912,432);
  return canvas.toDataURL('image/png');
}
function ellipse(width,height) {
  return '<svg xmlns="http://www.w3.org/2000/svg"><ellipse cx="'+width/2+'" cy="'+height/2+'" rx="'+width/2+'" ry="'+height/2+'"/></svg>';
}
// One colour carries floor and backdrop, so the set reads as a photo studio rather than a tabletop.
function sweepStage(p,name,colour,{from=[60,120,440],at=[0,62,0],fov=30,angle=-42,elevation=46,...rest}={}){
  const view={...camera(from,at),fov};
  Object.assign(p,{name,background:colour,surfaceColour:colour,seamless:true,camera:view,outputCamera:view,projection:'perspective',grid:false,light:'studio',
    lightAngle:angle,lightElevation:elevation,lightPower:1,keyColour:'#fff3e2',fillColour:'#dfeaff',rimColour:'#ffffff',fillPower:.55,rimPower:.7,ambientPower:.55,environmentPower:.8,exposure:1,shadowSoftness:3,...rest});
}
const making={
  'balloon-party'(p,object){
    sweepStage(p,'Balloon type','#f0a58f',{from:[70,95,430],at:[0,63,0],duration:6,animationMode:'objects'});
    const bob=(phase,amount=5)=>({motion:'float',motionAmount:amount,motionCycles:1,motionPhase:phase});
    p.objects=[
      object('text',{name:'Balloon lettering',text:'HAVE\nFUN',typeface:'bowlby',puffy:true,width:186,depth:36,y:3,lineGap:.94,letterGap:3,colour:'#c8262f',finish:'enamel'}),
      object('shape',{name:'Heart balloon',shape:'heart',puffy:true,width:44,height:42,depth:22,x:92,y:92,z:-16,rz:-12,colour:'#e9a21d',finish:'polished',...bob(.1)}),
      object('shape',{name:'Star balloon',shape:'star',puffy:true,width:50,height:50,depth:20,x:-98,y:88,z:-22,rz:14,colour:'#1f6a6e',finish:'enamel',...bob(.55)}),
      object('shape',{name:'Cloud balloon',shape:'cloud',puffy:true,width:56,height:32,depth:24,x:-78,y:6,z:44,ry:12,colour:'#fbf1e4',finish:'pearl'}),
      object('form',{name:'Little spring',form:'spring',formAmount:6,width:22,height:38,depth:22,x:86,y:0,z:42,rz:0,colour:'#1f6a6e',finish:'enamel'})
    ];
  },
  'loose-line'(p,object){
    sweepStage(p,'Loose line','#2f6f8f',{from:[70,110,430],at:[0,58,0],angle:-50,elevation:42,lightPower:1.15});
    const line=(name,path,extra)=>object('sweep',{name,path,...extra});
    p.objects=[
      line('Hello · one drawn line',[[6,40],[16,72],[23,98],[17,105],[13,90],[13,31],[19,54],[28,61],[34,52],[36,34],[44,31],[53,45],[56,57],[50,62],[45,50],[49,34],[59,31],[70,58],[77,96],[71,105],[66,90],[68,40],[76,31],[87,58],[94,96],[88,105],[83,90],[85,40],[92,31],[99,42],[107,58],[117,54],[119,40],[110,30],[101,37],[103,52],[116,60],[134,56]],{width:196,height:108,sweepWidth:11,depth:11,sweepRise:34,x:-2,y:16,z:0,ry:-6,colour:'#e8431c',finish:'enamel'}),
      line('Twisted brass',[[10,20],[50,95],[90,20],[130,95],[170,20]],{width:92,height:26,sweepSection:'star',sweepTurn:1080,sweepWidth:9,depth:9,x:66,y:0,z:58,ry:14,colour:'#dba63c',finish:'polished'}),
      line('Ribbon',[[10,30],[45,80],[85,35],[125,85],[170,40]],{width:88,height:28,sweepSection:'soft',sweepEnds:'flat',sweepWidth:2.4,depth:22,sweepRise:30,x:-70,y:0,z:58,ry:8,colour:'#f6d9c8',finish:'pearl'}),
      line('Loop',[[20,20],[90,112],[160,20]],{width:74,height:66,sweepClosed:true,sweepWidth:10,depth:10,x:92,y:0,z:-46,ry:-24,colour:'#f4efe4',finish:'ceramic'}),
      object('sphere',{name:'Cherry',width:20,height:20,depth:20,dimensionsXYZ:true,x:0,z:62,colour:'#f2b134',finish:'enamel'})
    ];
  },
  'quiet-objects'(p,object){
    sweepStage(p,'Quiet objects','#c9b9a4',{from:[95,120,430],at:[0,54,0],angle:-58,elevation:34,lightPower:1.25,ambientPower:.38});
    p.objects=[
      object('form',{name:'Marble steps',form:'stairs',formAmount:4,width:84,height:52,depth:70,x:-58,z:-14,ry:0,colour:'#efe9de',finish:'marble'}),
      object('form',{name:'Terracotta arch',form:'doorway',formAmount:58,width:74,height:104,depth:30,x:40,z:-34,colour:'#b65a3a',edge:'#b65a3a',finish:'concrete'}),
      object('form',{name:'Twisted column',form:'column',formAmount:12,width:28,height:86,depth:28,x:92,z:18,warpTwist:120,colour:'#f3ede2',finish:'ceramic'}),
      object('form',{name:'Speckled pebble',form:'pebble',formAmount:50,width:52,height:26,depth:40,x:2,z:46,warpSeed:4,colour:'#d5d0c2',finish:'speckle'}),
      object('sphere',{name:'Brass ball',width:24,height:24,depth:24,dimensionsXYZ:true,x:-42,y:52,z:-26,colour:'#d8a23c',finish:'polished'}),
      object('form',{name:'Glazed egg',form:'egg',width:24,height:32,depth:24,x:-74,y:13,z:12,colour:'#27545a',finish:'enamel'}),
      object('form',{name:'Small dome',form:'dome',width:34,height:18,depth:34,x:44,y:0,z:22,colour:'#e3b04b',finish:'velvet'})
    ];
  },
  'paper-town'(p,object){
    sweepStage(p,'Paper town','#9cc7c0',{from:[120,150,430],at:[0,48,0],angle:-36,elevation:50,duration:8,animationMode:'objects'});
    const cut=(shape,name,extra)=>object('shape',{shape,name,depth:5,bevel:.5,finish:'paper',...extra});
    p.objects=[
      cut('cloud','Drifting cloud',{width:66,height:34,depth:12,puffy:true,x:-62,y:98,z:-52,colour:'#fdf7ea',motion:'sway',motionAmount:6,motionCycles:1}),
      cut('circle','Paper sun',{width:44,height:44,x:66,y:92,z:-70,colour:'#eeb03c',edge:'#c98a1f'}),
      cut('arch','Far hill',{width:230,height:74,x:10,z:-58,colour:'#4f9187',edge:'#3a7068'}),
      cut('arch','Near hill',{width:170,height:44,x:-46,z:-30,colour:'#74ab79',edge:'#55875b'}),
      cut('house','Red house',{width:40,height:46,depth:22,x:-34,z:4,colour:'#cf4f3b',edge:'#a33a2a'}),
      cut('house','Cream house',{width:36,height:58,depth:20,x:12,z:-8,colour:'#f3e1bd',edge:'#d3b98a'}),
      cut('house','Blue house',{width:42,height:40,depth:24,x:56,z:8,colour:'#2f6b87',edge:'#214f65'}),
      cut('tree','Tall pine',{width:26,height:52,x:-78,z:14,colour:'#21564d',edge:'#17413a',count:2,spacing:24}),
      cut('tree','Garden pines',{width:18,height:32,x:34,z:34,colour:'#2d6d55',edge:'#1e4e3d',count:3,spacing:18}),
      object('form',{name:'Garden stones',form:'pebble',formAmount:40,width:12,height:7,depth:10,x:-30,z:44,count:4,spacing:17,twist:40,colour:'#e8dcc4'}),
      cut('mushroom','Mushroom',{width:14,height:16,puffy:true,depth:9,x:-96,z:46,colour:'#cf4f3b'})
    ];
  },
  'morning-coffee'(p,object){
    sweepStage(p,'Morning coffee','#f0c9a4',{from:[70,235,400],at:[4,70,0],angle:-52,elevation:36,lightPower:.82,fillPower:.4,ambientPower:.34,environmentPower:.55,duration:4,animationMode:'objects'});
    const steam=(name,x,z,height,phase)=>object('form',{name,form:'spring',formAmount:2,width:17,height,depth:17,x,y:80,z,colour:'#fffaf0',finish:'pearl',motion:'spin',motionAxis:'y',motionCycles:1,motionPhase:phase});
    p.objects=[
      object('cylinder',{name:'Morning sun',width:176,height:7,depth:176,dimensionsXYZ:true,x:34,y:88,z:-84,rx:90,colour:'#e8703f',edge:'#c4542a',finish:'paper'}),
      object('cylinder',{name:'Saucer',width:140,height:6,depth:140,dimensionsXYZ:true,x:-8,colour:'#fdf3e3',finish:'ceramic'}),
      object('cylinder',{name:'Saucer ring',width:96,height:3,depth:96,dimensionsXYZ:true,x:-8,y:5,colour:'#e9b44c',finish:'ceramic'}),
      object('tube',{name:'Mug',width:88,height:76,depth:88,wall:6,x:-8,y:8,colour:'#1f6a6e',finish:'enamel'}),
      object('tube',{name:'Mug lip',width:90,height:5,depth:90,wall:8,x:-8,y:82,colour:'#fdf3e3',finish:'enamel'}),
      object('torus',{name:'Mug handle',width:50,height:50,depth:12,x:40,y:22,z:0,colour:'#1f6a6e',finish:'enamel'}),
      object('cylinder',{name:'Coffee',width:77,height:66,depth:77,dimensionsXYZ:true,x:-8,y:9,colour:'#4a2010',finish:'rubber'}),
      object('shape',{name:'Milk heart',shape:'heart',width:32,height:32,depth:1.2,bevel:.2,x:-8,y:75.8,z:6,rx:-90,colour:'#f3dcb8',edge:'#f3dcb8',finish:'paper'}),
      steam('Steam one',-24,-6,58,0),steam('Steam two',4,-10,78,.38),
      object('cylinder',{name:'Biscuit below',width:54,height:11,depth:54,dimensionsXYZ:true,x:98,z:34,colour:'#d79a4e',finish:'speckle'}),
      object('cylinder',{name:'Biscuit above',width:52,height:11,depth:52,dimensionsXYZ:true,x:93,y:11,z:30,ry:40,colour:'#e2ab60',finish:'speckle'}),
      object('form',{name:'Sugar cubes',form:'rounded',formAmount:22,width:17,height:17,depth:17,x:-104,z:34,ry:24,colour:'#fffaf0',finish:'concrete',count:2,spacing:22,twist:18})
    ];
  },
  podium(p,object){
    sweepStage(p,'Podium','#e8c9b0',{from:[80,120,440],at:[0,66,0],angle:-50,elevation:42});
    p.objects=[
      object('cylinder',{name:'Wide podium',width:150,height:14,depth:150,dimensionsXYZ:true,y:0,colour:'#d98a5f',finish:'velvet'}),
      object('cylinder',{name:'Upper podium',width:92,height:16,depth:92,dimensionsXYZ:true,y:14,colour:'#f0d9bf',finish:'terrazzo'}),
      object('form',{name:'Back arch',form:'ringblock',formAmount:72,width:178,height:112,depth:16,y:0,z:-66,colour:'#b9543a',edge:'#b9543a',finish:'concrete'}),
      object('lathe',{name:'Bottle · swap for your own',profile:[[20,0],[23,3],[23,56],[20,66],[9,74],[8,90],[8,92]],width:42,height:84,x:0,y:30,colour:'#1d5c62',finish:'enamel'}),
      object('cylinder',{name:'Brass cap',width:18,height:15,depth:18,dimensionsXYZ:true,y:114,colour:'#dba540',finish:'polished'}),
      object('sphere',{name:'Pearl',width:22,height:22,depth:22,dimensionsXYZ:true,x:52,y:14,z:30,colour:'#f4e6e2',finish:'pearl',count:1}),
      object('form',{name:'Soft leaf block',form:'rounded',formAmount:80,width:30,height:18,depth:30,x:-54,y:14,z:22,colour:'#7d9a6d',finish:'rubber'}),
      object('shape',{name:'Leaves',shape:'leaf',width:22,height:74,depth:7,puffy:true,x:-74,y:0,z:-26,count:3,spacing:20,twist:24,warpBend:26,warpBendWay:'lean',colour:'#34695a',finish:'ceramic'})
    ];
  },
  'curio-shelf'(p,object){
    sweepStage(p,'Curio shelf','#35505a',{from:[60,150,430],at:[0,70,0],angle:-46,elevation:44,lightPower:.85,fillPower:.5,ambientPower:.42,environmentPower:.7});
    const vase=(name,profile,width,height,x,y,z,extra)=>object('lathe',{name,profile,profileSmooth:true,width,height,x,y,z,...extra});
    p.objects=[
      object('box',{name:'Lower shelf',width:230,height:9,depth:70,y:0,soften:1.5,colour:'#b98350',edge:'#b98350',finish:'oak'}),
      object('box',{name:'Upper shelf',width:150,height:8,depth:52,x:-36,y:92,z:-8,soften:1.5,colour:'#b98350',edge:'#b98350',finish:'oak'}),
      object('box',{name:'Shelf uprights',width:9,height:83,depth:46,x:-36,y:9,z:-8,colour:'#a87443',edge:'#a87443',finish:'oak',count:2,spacing:128}),
      vase('Crackle vase',[[15,0],[24,14],[27,30],[17,50],[10,62],[14,72]],48,68,-76,9,8,{colour:'#8fbfb4',finish:'crackle'}),
      object('form',{name:'Banded egg',form:'egg',width:34,height:44,depth:34,x:-32,y:9,z:12,colour:'#1d8a63',finish:'malachite'}),
      vase('Hammered bowl',[[11,0],[22,8],[31,20],[34,30]],64,30,72,9,4,{hollow:true,wall:2.4,colour:'#c9793f',finish:'hammered'}),
      object('sphere',{name:'Shell orb',width:27,height:27,depth:27,dimensionsXYZ:true,x:72,y:17,z:4,colour:'#e6e2dd',finish:'shell'}),
      object('cylinder',{name:'Marble plinth',width:36,height:20,depth:36,dimensionsXYZ:true,x:-78,y:100,z:-6,colour:'#efece6',finish:'veined'}),
      object('form',{name:'Marble knot',form:'knot',width:38,height:38,depth:20,x:-78,y:120,z:-6,ry:28,colour:'#efece6',finish:'veined'}),
      object('sphere',{name:'Striped ball',width:36,height:36,depth:36,dimensionsXYZ:true,x:-30,y:100,z:-4,rz:24,colour:'#d9573f',finish:'stripe'}),
      vase('Bud vase',[[12,0],[17,10],[15,22],[5,36],[4,56],[6,62]],25,52,14,100,-6,{colour:'#e0a13c',finish:'enamel'}),
      object('shape',{name:'Paper daisy',shape:'daisy',width:34,height:34,depth:4,bevel:1,x:14,y:146,z:-3,rz:10,colour:'#fbf3e6',edge:'#e6d3b8',finish:'paper'}),
      object('shape',{name:'Keepsake bird',shape:'bird',width:40,height:33,depth:9,bevel:2,x:21,y:9,z:18,colour:'#d9573f',edge:'#b5432e',finish:'oak'})
    ];
  },
  'window-garden'(p,object){
    sweepStage(p,'Window garden','#9ccbd0',{from:[30,130,470],at:[-10,76,0],angle:-46,elevation:44,lightPower:.8,fillPower:.42,ambientPower:.36,environmentPower:.55,duration:6,animationMode:'objects'});
    const cut=(shape,name,extra)=>object('shape',{name,shape,depth:8,bevel:1.2,finish:'paper',...extra});
    const stem=(name,x,z,height)=>object('cylinder',{name,width:4,height,depth:4,dimensionsXYZ:true,x,y:26,z,colour:'#3f7d56',finish:'paper'});
    p.objects=[
      object('box',{name:'Window box',width:210,height:34,depth:46,soften:3,colour:'#c65f3c',edge:'#c65f3c',finish:'crackle'}),
      object('box',{name:'Soil',width:198,height:4,depth:36,y:32,colour:'#4b2e22',edge:'#4b2e22',finish:'speckle'}),
      cut('puffs','Big cloud',{width:104,height:56,x:-66,y:128,z:-54,puffy:true,colour:'#fdf8ee',motion:'sway',motionAmount:5,motionCycles:1}),
      cut('circle','Sun',{width:58,height:58,x:76,y:134,z:-60,colour:'#f3b63d',edge:'#d58f25'}),
      stem('Daisy stem',-70,2,62),cut('daisy','White daisy',{width:52,height:52,x:-70,y:66,z:6,colour:'#fdf6e9',edge:'#e9d5b5'}),object('sphere',{name:'Daisy centre',width:14,height:14,depth:9,dimensionsXYZ:true,x:-70,y:85,z:11,colour:'#f0ac2e',finish:'enamel'}),
      stem('Pink stem',-18,-4,40),cut('daisy','Pink daisy',{width:44,height:44,x:-18,y:50,z:0,colour:'#e98a96',edge:'#c9606f'}),object('sphere',{name:'Pink centre',width:12,height:12,depth:8,dimensionsXYZ:true,x:-18,y:66,z:5,colour:'#fbe3a6',finish:'enamel'}),
      cut('clover','Clover',{width:54,height:64,x:28,y:32,z:6,colour:'#4d9a63',edge:'#33734a'}),
      cut('leaf','Leaves',{width:17,height:50,depth:5,x:74,y:32,z:0,puffy:true,count:3,spacing:17,twist:18,warpBend:22,warpBendWay:'lean',colour:'#3f8a63',finish:'ceramic'}),
      cut('butterfly','Butterfly',{width:42,height:38,depth:4,x:24,y:106,z:18,ry:-24,rz:12,colour:'#3f6fb5',edge:'#2b4f86',motion:'float',motionAmount:6,motionCycles:2}),
      cut('cat','Window cat',{width:42,height:40,depth:14,bevel:3,x:-92,y:0,z:44,ry:14,colour:'#2f3b45',edge:'#222c34',finish:'velvet'}),
      cut('bird','Robin',{width:32,height:27,depth:9,bevel:2,x:88,y:34,z:20,colour:'#d9573f',edge:'#a83f2b',finish:'ceramic'})
    ];
  },
  'bent-words'(p,object){
    sweepStage(p,'Bent words','#1f3b52',{from:[50,120,430],at:[0,64,0],angle:-34,elevation:52,fillPower:.9,ambientPower:.7,duration:8,animationMode:'objects'});
    p.objects=[
      object('text',{name:'Wrapped ring of words',text:'ROUND AND ROUND ',typeface:'bowlby',width:430,depth:9,bevel:.6,warpBend:318,y:34,z:0,colour:'#f2b134',edge:'#b9741b',finish:'enamel',motion:'spin',motionAxis:'y',motionCycles:1}),
      object('form',{name:'Twisted tower',form:'rounded',formAmount:12,width:38,height:118,depth:38,warpTwist:270,warpTaper:18,colour:'#ef6a4c',finish:'enamel'}),
      object('sphere',{name:'Finial',width:22,height:22,depth:22,dimensionsXYZ:true,y:119,colour:'#f3e8d6',finish:'pearl'})
    ];
  }
};
export function study(key,{fresh,object,letteringRatio}){
  const p=fresh(),own=making[key];
  if(own){own(p,object);return p;}
  if(key==='shadow-relay'){
    stage(p,'Shadow Relay','#d8c3a5','#d8c3a5',camera([170,120,395],[0,48,0]));p.seamless=true;p.lightElevation=26;p.lightAngle=-52;p.lightPower=1.35;
    p.objects=[
      object('box',{name:'Graphite plinth',width:220,height:7,depth:70,y:3.5,colour:'#24434a'}),
      object('text',{name:'Cast lettering',text:'ECHO',width:158,height:55,depth:9,y:42,z:6,bevel:.55,typeface:'bowlby',colour:'#c4482f',edge:'#8d2f1c'}),
      object('cylinder',{name:'Left riser',width:8,height:38,y:24,x:-64,z:6,colour:'#d6a45f'}),
      object('cylinder',{name:'Right riser',width:8,height:38,y:24,x:64,z:6,colour:'#d6a45f'}),
      object('sphere',{name:'Ceramic accent',width:22,height:22,depth:22,x:-92,y:19,z:14,colour:'#679397'}),
      object('torus',{name:'Offset ring',width:27,height:27,depth:5,x:91,y:32,z:-12,rx:20,ry:26,colour:'#a66e50'})
    ];
    p.shadowLab={x:0,y:.08,distance:4,lights:[
      {name:'Read the silhouette',x:0,y:.08,distance:4},
      {name:'Long diagonal',x:1.05,y:.75,distance:1.6}
    ]};
  }else if(key==='signal-pavilion'){
    const view=camera([175,143,364],[0,65,0]);
    stage(p,'Signal Pavilion','#a9bdb4','#a9bdb4',view);p.seamless=true;
    const gold=artwork('SIGNAL','PAVILION / FOLD AND LIGHT','#ecd1a0','#253f46','#b46342');
    const cyan=artwork('SIGNAL','PAVILION / NIGHT EDITION','#183f4b','#e1e8d6','#68b6be');
    p.objects=[
      object('sheet',{name:'Pleated signal wall',width:240,height:120,depth:.1,y:10,texture:gold,
        sheet:{finish:'paper',crease:{panels:8,angle:32}},callouts:[{point:[45,55,0],uv:[.73,.47],text:'Score and fold'}]}),
      object('box',{name:'Display foot',width:226,height:10,depth:52,y:5,colour:'#273e48'}),
      object('box',{name:'Brass inlay',width:222,height:1.5,depth:3,y:7,z:26,colour:'#d5a15e',finish:'metal'})
    ];
    p.variants=[captureLook(p,'Paper gold')];
    const night=captureLook(p,'Night cyan');
    night.background='#101c2c';night.light='neon';night.objects[0].texture=cyan;
    p.variants.push(night);
    p.projectorCamera=view;
    p.rehearsal={enabled:false,artwork:cyan,mix:0,power:2.2,cues:[
      {name:'Alignment grid',mix:0,power:2.2,tint:'#fff1d5'},
      {name:'Cyan artwork',mix:1,power:3,tint:'#bce9f2'}
    ]};
    p.cameras=[view,camera([0,74,380],[0,65,0]),camera([140,105,233],[35,76,0])].map((view,i)=>({...view,name:['Pavilion','Front elevation','Fold detail'][i]}));
  }else if(key==='paper-delta'){
    stage(p,'Delta · paper prism','#cfd6c4','#cfd6c4',camera([153,110,212],[0,25,8]));
    p.seamless=true;const width=52,height=width*Math.sqrt(3)/2,length=85;
    const print=artwork('DELTA','PAPER / SCORE / ASSEMBLE','#edc884','#2a4345','#c06a45');
    const group=crypto.randomUUID();
    const proofs=[-1,1].map(side=>{
      const u=new T.Vector3(0,0,-side),v=new T.Vector3(-side*.5,Math.sqrt(3)/2,0),n=u.clone().cross(v);
      const rotation=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n));
      return object('image',{name:side===1?'Right print face':'Left print face',texture:print,singleSided:true,
        group,width:78,height:46,depth:.1,x:side*13-v.x*23+n.x*.15,y:8+height/2-v.y*23+n.y*.15,z:0,
        rx:T.MathUtils.radToDeg(rotation.x),ry:T.MathUtils.radToDeg(rotation.y),rz:T.MathUtils.radToDeg(rotation.z)});
    });
    p.objects=[
      object('svg',{name:'Delta prism · A4 kit',svg:'<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 '+height+' L52 '+height+' L26 0 Z"/></svg>',
        width,height,depth:length,bevel:0,y:8,colour:'#e2be78',edge:'#c69557',
        group,paperKit:{type:'prism',width,height:length,depth:35},texture:print,printOnlyArtwork:true}),
      ...proofs,
      object('box',{name:'Slate presentation base',width:132,height:8,depth:114,y:4,colour:'#30474a'}),
      object('text',{name:'Edition plate',text:'DELTA',width:43,height:11,depth:1.5,x:-37,y:8,z:49,rx:-90,colour:'#f0d9a9'})
    ];
  }else if(key==='strata-relief'){
    stage(p,'Strata · layered sculpture','#e2cdb6','#e2cdb6',camera([150,118,300],[0,34,0]));p.seamless=true;
    const palette=['#c4a577','#d6b88d','#e7c9a0','#af7c63','#825f60','#527478','#789a91','#9cb5a2','#c7c6a8'];
    const group=crypto.randomUUID();
    p.objects=palette.map((colour,index)=>{
      const width=174-7.5*index,height=111-6.5*index;
      return object('svg',{name:'Stratum '+String(index+1).padStart(2,'0'),group,groupName:'Strata stack',
        svg:ellipse(width,height),width,height,depth:7,bevel:0,rx:-90,
        x:index*2.3,y:3.5+7*index,z:height/2-index*.7,colour,edge:colour});
    });
    p.objects.push(object('capsule',{name:'Solid for new slices · show to use',width:154,height:67,depth:98,y:33.5,colour:'#bda27e',visible:false}));
  }else if(key==='viewpoint-offset'){
    const view=camera([161,112,345],[0,72,0]);
    stage(p,'Offset · perspective lettering','#e6d9c4','#e6d9c4',view);p.seamless=true;
    const {objects,group}=alignedLetters('OFFSET',view,208,146,{object,letteringRatio});
    p.objects=objects;
    p.alignment={group,camera:view};
    p.cameras=[{...view,name:'Read OFFSET'},camera([342,151,70],[0,64,-60])].map((view,i)=>({...view,name:i?'See the depth':'Read OFFSET'}));
  }else if(key==='ocean-breakwater'||key==='moonlit-coast'){
    const view=camera([163,77,263],[0,19,0]);
    const night=key==='moonlit-coast';
    stage(p,night?'Moonlit coast · night ocean':'Breakwater · ocean stage','#17333e','#23444d',view);
    p.duration=12;p.animationMode='objects';p.floor=false;
    p.waterStage={enabled:true,style:'natural',level:1,units:38,extent:9000,amplitude:.42,scale:1.65,
      foamLook:'sea',skyMode:night?'night':'day',moonElevation:5,moonAzimuth:-19,foam:night?.10:.24,choppy:.38,sunElevation:12,sunAzimuth:-26,water:'#123c4f',horizon:'#dca57a',sky:'#263d64',light:'#ffd59e'};
    p.objects=[
      object('box',{name:'Lower breakwater',width:132,height:17,depth:74,y:-4,colour:'#8a9797',finish:'concrete'}),
      object('box',{name:'Raised concrete deck',width:94,height:7,depth:51,y:13,colour:'#c9c2ab',finish:'concrete'}),
      object('cylinder',{name:'Beacon tower',width:18,height:37,depth:18,x:-18,y:20,colour:'#e1d7b6'}),
      object('cylinder',{name:'Red band',width:18.5,height:7,depth:18.5,x:-18,y:39,colour:'#a84c40'}),
      object('cylinder',{name:'Lamp housing',width:22,height:10,depth:22,x:-18,y:57,colour:'#e1a563',emission:.65}),
      object('cone',{name:'Beacon cap',width:27,height:10,depth:27,x:-18,y:67,colour:'#aa5649'}),
      object('box',{name:'Landing step',width:24,height:7,depth:21,x:46,y:13,z:26,colour:'#657980'})
    ];
  }else if(key==='prism-poster'){
    stage(p,'Prism · crumpled holographic poster','#242031','#2b2739',camera([142,134,355],[0,81,0]));
    p.floor=false;p.animationMode='objects';p.duration=8;
    p.keyColour='#ffe4bd';p.fillColour='#aebaff';p.rimColour='#eac5ff';p.rimPower=1.45;
    const image=artwork('PRISM','CRUMPLED FOIL / FIELD NOTES',['#6150bb','#72cce2','#96e9c3','#f6db93','#f2a5d2','#8267d9','#64c6dc'],'#272149','#4c387b');
    p.objects=[object('sheet',{name:'Prism poster · editable crumple',width:188,height:161,depth:.1,y:0,texture:image,
      sheet:{finish:'holo',pins:'none',creaseDetail:.85,bend:8,drape:8,fold:12,curl:-7,wind:8,
        iridescence:1,film:390,clearcoat:.92,metalness:.48,roughness:.19,
        marks:[{u:.16,v:.81,amount:17,radius:.17},{u:.38,v:.72,amount:-22,radius:.14},
          {u:.66,v:.89,amount:16,radius:.14},{u:.83,v:.6,amount:-20,radius:.18},
          {u:.24,v:.4,amount:-13,radius:.18},{u:.53,v:.42,amount:23,radius:.14},
          {u:.75,v:.22,amount:17,radius:.16},{u:.37,v:.12,amount:-16,radius:.13}]}})];
  }else if(key==='afterimage-mapping'){
    const view=camera([25,107,465],[0,62,0]);
    stage(p,'Afterimage · projection mapping','#111d2a','#27363e',view);
    p.animationMode='objects';p.duration=8;
    const colours=[['#d6a363','#233c44','#a15e4c'],['#28515e','#f0d6a4','#73b8b7'],['#873d53','#f4dfb0','#db8491']];
    const names=['Left · Amber','Centre · Tide','Right · Plum'];
    p.objects=names.map((name,index)=>object('image',{name,width:index===1?116:93,height:102,depth:.1,
      x:(index-1)*113,y:63,z:index===1?-5:5,ry:index===1?0:(1-index)*12,
      motion:'float',motionAmount:7,motionCycles:1,motionPhase:index/3,
      texture:artwork(['AMBER','TIDE','PLUM'][index],'AFTERIMAGE / PANEL '+(index+1),...colours[index])}));
    p.objects.push(object('box',{name:'Stage riser',width:344,height:9,depth:74,y:4.5,colour:'#263640'}));
    p.projectorCamera=view;
    p.surfaces=[
      {id:'amber',name:'Amber panel',source:p.objects[0].id,enabled:true,quad:[[.04,.29],[.30,.19],[.30,.78],[.04,.70]]},
      {id:'tide',name:'Tide panel',source:p.objects[1].id,enabled:true,quad:[[.33,.16],[.67,.16],[.67,.80],[.33,.80]]},
      {id:'plum',name:'Plum panel',source:p.objects[2].id,enabled:true,quad:[[.70,.19],[.96,.29],[.96,.70],[.70,.78]]}
    ];
  }else if(key==='kinetic-orbit'){
    stage(p,'Kinetic Orbit · animated sculpture','#090f21','#20294b',camera([180,160,435],[0,100,0]));
    p.floor=false;p.animationMode='objects';p.duration=10;p.bloom=.24;
    p.backdropMode='gradient';p.backdropSecond='#24203f';
    p.objects=[
      object('torus',{name:'Copper orbit',width:192,height:192,depth:7,y:0,rx:0,colour:'#fb9467',
        finish:'metal',emission:.5,emissionColour:'#ff6c4f',motion:'spin',motionAxis:'y',motionCycles:1}),
      object('torus',{name:'Violet orbit',width:98,height:98,depth:8,y:47,rx:0,colour:'#b58bff',
        finish:'iridescent',emission:.55,emissionColour:'#a377ff',motion:'spin',motionAxis:'y',motionCycles:2,motionPhase:.25}),
      object('sphere',{name:'Pearlescent core',width:32,height:32,depth:32,y:73,colour:'#83e3dc',
        finish:'iridescent',motion:'float',motionAmount:13,motionCycles:2}),
      object('sphere',{name:'Orbiting bead',width:11,height:11,depth:11,y:80,colour:'#fff0c5',
        emission:2,emissionColour:'#ffd58b',motion:'orbit',motionAmount:125,motionCycles:1})
    ];
  }else throw Error('Choose a Workshop study.');
  return p;
}
