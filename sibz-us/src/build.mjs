import fs from 'node:fs';import crypto from 'node:crypto';import vm from 'node:vm';import path from 'node:path';
import {buildPlay} from './build-play.mjs';
const root=process.cwd(); const dist=path.join(root,'dist');
fs.rmSync(dist,{recursive:true,force:true});fs.cpSync('public',dist,{recursive:true});const titles=JSON.parse(fs.readFileSync('src/titles.json','utf8'));fs.writeFileSync(dist+'/assets/seed.json',JSON.stringify(titles));
const playable=buildPlay(root,dist,titles);
const embedded=JSON.stringify({titles,playable}).replaceAll('<','\\u003c');
const js=fs.readFileSync(dist+'/assets/site.js','utf8');
const hash=crypto.createHash('sha256').update(js).update(embedded).digest('hex').slice(0,16);
fs.writeFileSync(dist+'/assets/site-'+hash+'.js',js);
const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:''});return elements.get(id)};
const ctx=vm.createContext({document:{querySelector:el},location:{pathname:'/',search:''},URLSearchParams});
vm.runInContext(js.slice(0,js.indexOf('\n(async()=>{header();'))+'\nseed='+JSON.stringify(titles)+';titles=seed;playableIds=new Set('+JSON.stringify(playable.map(t=>t.id))+');header();renderRoute();',ctx);
const homeHTML=el('#app').innerHTML.replace('<div class="games-grid" id="grid"></div>','<div class="games-grid" id="grid">'+el('#grid').innerHTML+'</div>').replace('<span class="count" id="game-count"></span>','<span class="count" id="game-count">40 of 40 games</span>');

const page=(name,description)=>`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#fffefa"><title>${name.replaceAll('&','&amp;')} | SIBZ</title><meta name="description" content="${description.replaceAll('&','&amp;').replaceAll('"','&quot;')}"><link rel="icon" href="/assets/redpanda.webp"><link rel="stylesheet" href="/assets/site.css"><script src="/assets/catalog-contract.js?v=107" defer></script><script src="/assets/site-${hash}.js" defer></script></head><body><header id="header">${el('#header').innerHTML}</header><main id="app">${name==='Dream. Play. Imagine. Grow.'?homeHTML:'<p style="padding:40px">Loading SIBZ…</p>'}</main><footer id="footer">${el('#footer').innerHTML}</footer><script type="application/json" id="release-catalog">${embedded}</script><dialog id="game-dialog" class="dialog" aria-labelledby="dialog-title"></dialog><noscript><p>Please enable JavaScript to browse the game library and downloads.</p></noscript></body></html>`;
const write=(route,title,desc)=>{const dir=path.join(dist,route);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),page(title,desc));};
write('','Dream. Play. Imagine. Grow.','Discover SIBZ games for the RedPanda browser.');write('games','Game library','Explore games available now and coming soon.');write('redpanda','RedPanda browser','Discover the offline-first parent-controlled browser.');write('redpanda/download','Download RedPanda','Windows and macOS developer previews; iOS and Android developer source.');for(const t of titles)write('games/'+t.id,t.title,t.description);
