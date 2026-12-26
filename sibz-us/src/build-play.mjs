// Build browser-playable copies directly from the verified RedPanda package.
// The bundled desktop games remain the canonical source; no duplicate game assets in Git.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');
const assert = (ok, message) => { if (!ok) throw new Error(message); };

export function buildPlay(root, dist, titles) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/downloads/releases.json'), 'utf8'));
  const chunks = manifest.parts.map(part => {
    assert(/^\/downloads\/[a-zA-Z0-9.-]+$/.test(part.path), 'Invalid package part path');
    const data = fs.readFileSync(path.join(root, 'public', part.path));
    assert(data.length === part.bytes, 'Invalid package part length: ' + part.path);
    return data;
  });
  const archive = Buffer.concat(chunks);
  assert(archive.length === manifest.bytes && sha256(archive) === manifest.sha256,
    'RedPanda download failed its integrity check');
  // The shipped release is a standard single-disk ZIP (no ZIP64 or encrypted entries).
  let eocd = -1;
  for (let i = archive.length - 22; i >= Math.max(0, archive.length - 65557); i--) {
    if (archive.readUInt32LE(i) === 0x06054b50 && i + 22 + archive.readUInt16LE(i+20) === archive.length) { eocd=i; break; }
  }
  assert(eocd >= 0, 'ZIP end record not found');
  assert(archive.readUInt16LE(eocd+4)===0 && archive.readUInt16LE(eocd+6)===0, 'Multi-disk ZIP not supported');
  const count = archive.readUInt16LE(eocd+10), dirSize = archive.readUInt32LE(eocd+12);
  let pos = archive.readUInt32LE(eocd+16);
  assert(count !== 0xffff && pos !== 0xffffffff && dirSize !== 0xffffffff && pos+dirSize <= eocd, 'Unsupported ZIP directory');
  const end=pos+dirSize, entries=new Map();
  for(let i=0;i<count;i++) {
    assert(pos+46<=end && archive.readUInt32LE(pos)===0x02014b50,'Invalid ZIP directory entry');
    const flags=archive.readUInt16LE(pos+8), method=archive.readUInt16LE(pos+10);
    const compressed=archive.readUInt32LE(pos+20), size=archive.readUInt32LE(pos+24);
    const nameLen=archive.readUInt16LE(pos+28), extraLen=archive.readUInt16LE(pos+30), commentLen=archive.readUInt16LE(pos+32);
    const offset=archive.readUInt32LE(pos+42);
    assert(pos+46+nameLen+extraLen+commentLen<=end,'Invalid ZIP directory length');
    const name=archive.toString('utf8',pos+46,pos+46+nameLen);
    assert(!entries.has(name),'Duplicate ZIP entry');
    entries.set(name,{flags,method,compressed,size,offset});
    pos+=46+nameLen+extraLen+commentLen;
  }
  const manifestPath=[...entries.keys()].filter(x=>x.endsWith('/app/content/builtins.json'));
  assert(manifestPath.length===1,'Expected one RedPanda builtins manifest');
  const prefix=manifestPath[0].slice(0,-'builtins.json'.length);
  function extract(name) {
    const e=entries.get(name);
    assert(e && !(e.flags&1) && (e.method===0 || e.method===8) && e.size<=120*1024*1024,'Unsupported or missing ZIP entry: '+name);
    const o=e.offset;
    assert(o+30<=archive.length && archive.readUInt32LE(o)===0x04034b50,'Invalid ZIP local header: '+name);
    const begin=o+30+archive.readUInt16LE(o+26)+archive.readUInt16LE(o+28);
    assert(begin+e.compressed<=archive.length,'Invalid ZIP entry length: '+name);
    const data=archive.subarray(begin,begin+e.compressed);
    const output=e.method===0?data:inflateRawSync(data,{maxOutputLength:e.size});
    assert(output.length===e.size,'Invalid extracted size: '+name);
    return output;
  }
  const builtins=JSON.parse(extract(manifestPath[0]).toString('utf8'));
  const games=builtins.filter(t=>t.kind==='game' && t.builtin);
  const released=titles.filter(t=>t.kind==='game' && t.status==='released');
  assert(games.length===released.length && released.every(t=>games.some(g=>g.id===t.id)),
    'Site seed and RedPanda bundled game catalog disagree');
  for(const game of games) {
    assert(/^[a-z0-9-]+$/.test(game.id),'Invalid game ID');
    const bytes=extract(prefix+game.id+'.html');
    assert(bytes.length===game.bytes && sha256(bytes)===game.sha256,'Game failed integrity check: '+game.id);
    const directory=path.join(dist,'play',game.id);
    fs.mkdirSync(directory,{recursive:true});
    fs.writeFileSync(path.join(directory,'index.html'),bytes);
  }
  const webGames=games.map(({id,title,version,bytes,sha256})=>({id,title,version,bytes,sha256,path:'/play/'+id+'/'}));
  fs.writeFileSync(path.join(dist,'assets','playable.json'),JSON.stringify(webGames,null,2));
  console.log('Published '+webGames.length+' verified games to dist/play/.');
  return webGames;
}
