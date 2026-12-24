import {build} from 'esbuild';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const worker=await build({absWorkingDir:process.cwd(),entryPoints:['Source/print-worker.js'],bundle:true,write:false,format:'iife',target:'es2022',platform:'browser',loader:{'.wasm':'binary'},external:['node:*'],minify:true});fs.writeFileSync('Source/print-worker-source.js','export default '+JSON.stringify(worker.outputFiles[0].text)+';');
const result=await build({absWorkingDir:process.cwd(),entryPoints:['Source/app.js'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,legalComments:'inline'});
const read=f=>fs.readFileSync('Source/'+f,'utf8'),inline=text=>()=>text.replace(/<\/script/gi,'<\\/script');
// Fonts are embedded so the page stays one offline file.
const look=read('Look/look.css').replace(/url\((fonts\/[^)]+)\)/g,(m,f)=>`url(data:font/${f.endsWith('woff2')?'woff2':'ttf'};base64,${fs.readFileSync('Source/Look/'+f).toString('base64')})`);
const html=read('index.html').replace('/*LOOK_STYLE*/',()=>look).replace('/*APP_STYLE*/',()=>read('style.css')).replace('/*LOOK*/',inline(read('Look/look.js'))).replace('/*BRIDGE*/',inline(read('suite-bridge.js'))).replace('/*SHELL*/',inline(read('shell.js'))).replace('/*APP_SCRIPT*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('Jago-3D-Workshop.html',html);fs.writeFileSync('index.html',html);console.log('Built offline 3D workshop');
