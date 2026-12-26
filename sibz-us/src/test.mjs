import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=(p)=>fs.readFileSync('dist'+p);
const json=p=>JSON.parse(read(p));
const playable=json('/assets/playable.json');
const titles=json('/assets/seed.json'),released=titles.filter(t=>t.status==='released');
assert.equal(titles.length,40);assert.equal(released.length,18);
assert.equal(titles.filter(t=>t.status==='coming-soon').length,22);
assert.deepEqual(playable.map(t=>t.id).sort(),released.map(t=>t.id).sort());
for(const game of playable){
 const payload=read(game.path+'index.html');
 assert.equal(payload.length,game.bytes);
 assert.equal(crypto.createHash('sha256').update(payload).digest('hex'),game.sha256);
 assert.match(payload.subarray(0,300).toString(),/html/i);
 console.log('PASS: '+game.id+' online payload matches the verified offline game.');
}
for(const p of ['','redpanda','redpanda/download','games',...titles.map(t=>'games/'+t.id)])assert.ok(fs.existsSync('dist/'+(p?p+'/':'')+'index.html'),p);
const expected={
 'xzander-beyond-the-door':'xzander',
 'battlex':'battlex',
 'onpoint':'onpoint',
 'sword-of-the-spirit':'sword-of-the-spirit'
};
for(const [id,cover] of Object.entries(expected)){
 assert.ok(released.some(t=>t.id===id));assert.ok(read('/assets/'+cover+'.webp').length>1000);
}
for(const t of titles.filter(t=>t.status==='coming-soon')) assert.ok(read('/assets/'+t.id+'.webp').length>1000);
const manifests={};
for(const name of ['releases.json','windows-setup.json']){
 const manifest=manifests[name]=json('/downloads/'+name),sha=crypto.createHash('sha256');let bytes=0;
 assert.equal(manifest.edition,'Family Games Edition');assert.equal(manifest.parts.length,8);
 for(const [i,part] of manifest.parts.entries()){const b=read(part.path);assert.equal(b.length,part.bytes);assert.ok(b.length<=16*1024*1024);bytes+=b.length;sha.update(b);if(i===0)assert.equal(b.subarray(0,2).toString(),name==='windows-setup.json'?'MZ':'PK')}
 assert.equal(sha.digest('hex'),manifest.sha256);assert.equal(bytes,manifest.bytes);console.log('PASS: '+manifest.filename+' download length, format and SHA-256 verified.');
}
// Exercise the same route renderer, Get Game dialog and actual verified download code used by the site.
// Browser APIs are mocked in Node; full payload bytes are streamed and verified, not substituted.
const elems=new Map(),downloads=[],urls=new Map();
const element=(id)=>{if(!elems.has(id))elems.set(id,{id,innerHTML:'',textContent:'',hidden:false,value:0,showModal(){this.open=true},scrollIntoView(){}});return elems.get(id)};
const loc={pathname:'/games/',search:''};
const ctx=vm.createContext({location:loc,document:{querySelector:element,querySelectorAll:()=>[],createElement:()=>({click(){downloads.push({filename:this.download,url:this.href})},remove(){}}),body:{append(){}}},console,URLSearchParams,AbortController,DOMException,Uint8Array,Blob,crypto:crypto.webcrypto,URL:{createObjectURL(b){const key='blob:'+urls.size;urls.set(key,b);return key},revokeObjectURL(){}},fetch:async p=>new Response(read(p)),setTimeout:()=>0});
const source=read('/assets/site.js').toString();
vm.runInContext(source.slice(0,source.indexOf('\n(async()=>{header();'))+'\nseed='+JSON.stringify(titles)+';titles=seed;playableIds=new Set('+JSON.stringify(playable.map(t=>t.id))+');',ctx);
vm.runInContext('renderRoute()',ctx);
assert.equal((element('#grid').innerHTML.match(/class="game-card"/g)||[]).length,40);
vm.runInContext("filter='released';renderGrid()",ctx);
assert.equal((element('#grid').innerHTML.match(/class="game-card"/g)||[]).length,18);
for(const {id,path} of playable){
 loc.pathname='/games/'+id+'/';
 vm.runInContext('renderRoute()',ctx);
 assert.match(element('#app').innerHTML,/Play online/);
 assert.ok(element('#app').innerHTML.includes('href="'+path+'"'));
 assert.match(element('#app').innerHTML,/Included with RedPanda/);
 vm.runInContext('openGame('+JSON.stringify(id)+')',ctx);
 assert.ok(element('#game-dialog').innerHTML.includes('/redpanda/download/?game='+id));
 assert.ok(element('#game-dialog').innerHTML.includes('href="'+path+'"'));
 assert.match(element('#game-dialog').innerHTML,/earlier version/);
 loc.pathname='/redpanda/download/';loc.search='?game='+id;
 vm.runInContext('renderRoute()',ctx);
 const html=element('#app').innerHTML;
 assert.match(html,/included in this package along with the seventeen other released games/);
 assert.match(html,/Download Windows Setup/);
 assert.match(html,/Included with your download/);
 assert.equal((html.match(/class="game-card"/g)||[]).length,18);
}
for(const [platform,name] of [[0,'windows-setup.json'],[1,'releases.json']]){
 await vm.runInContext('download('+platform+')',ctx);
 assert.equal(element('#download-message').textContent,'Package verified. Download started.');
 const d=downloads.at(-1),m=manifests[name],blob=urls.get(d.url);
 assert.equal(d.filename,m.filename);assert.equal(blob.size,m.bytes);
 assert.equal(crypto.createHash('sha256').update(new Uint8Array(await blob.arrayBuffer())).digest('hex'),m.sha256);
 urls.delete(d.url);console.log('PASS: actual client download logic assembled and verified '+d.filename+'.');
}
loc.pathname='/games/mari-melodies/';loc.search='';
vm.runInContext('renderRoute()',ctx);
assert.doesNotMatch(element('#app').innerHTML,/href="\/play\//);
console.log('PASS: 62 routes, 40 catalog titles, 18 released games with online and RedPanda play flows, 22 coming soon.');

const home=read('/index.html').toString();assert.equal((home.match(/class="game-card"/g)||[]).length,40);assert.equal((home.match(/class="rp-banner"/g)||[]).length,1);assert.equal((home.match(/Find your next adventure/g)||[]).length,1);assert.equal((home.match(/class="placeholder-art"/g)||[]).length,0);console.log('PASS: actual generated homepage contains 40 illustrated cards and exactly one banner and heading.');
