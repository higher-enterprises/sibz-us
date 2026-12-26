// Dependency-free HTTP server for local development and serving the production build.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(project, 'dist');
const publicDir = path.join(project, 'public');
const args = process.argv.slice(2);
const dev = args.includes('--dev');
function option(name) {
  const index = args.indexOf(name);
  if (index >= 0) return args[index + 1];
  return args.find(x => x.startsWith(name + '='))?.slice(name.length + 1);
}
const port = Number(option('--port') || process.env.PORT || 3000);
const host = option('--host') || process.env.HOST || (dev ? '127.0.0.1' : '0.0.0.0');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Choose a valid port with --port 3001 or PORT.'); process.exit(1);
}
if (!fs.existsSync(path.join(dist,'index.html'))) {
  console.error('Build not found. Run npm run build first, or npm run dev.'); process.exit(1);
}
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.ttf':'font/ttf','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.zip':'application/zip'};

function resolveFile(root, urlPath) {
  const target = path.resolve(root, '.' + urlPath);
  if (target !== root && !target.startsWith(root + path.sep)) return null;
  try {
    const f = fs.statSync(target).isDirectory() ? path.join(target,'index.html') : target;
    return fs.statSync(f).isFile() ? f : null;
  } catch { return null; }
}
const server = http.createServer((req,res)=>{
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, {Allow:'GET, HEAD'}); return res.end();
    }
    const url = new URL(req.url,'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    // Assets are served straight from public in development so changes appear on refresh.
    // Seed JSON is also read directly to make catalog work easy during development.
    if (dev && pathname === '/assets/seed.json') {
      const bytes = JSON.stringify(JSON.parse(fs.readFileSync(path.join(project,'src/titles.json'),'utf8')));
      res.writeHead(200, {'Content-Type':mime['.json'],'Cache-Control':'no-store'});
      return res.end(req.method === 'HEAD' ? undefined : bytes);
    }
    let f = (dev && resolveFile(publicDir,pathname)) || resolveFile(dist,pathname);
    // New games are addressed via the dynamic game-page template, even before a new build.
    if (!f && /^\/games\/[a-z0-9-]+\/?$/.test(pathname)) f = resolveFile(dist,'/games/');
    if (!f) {res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}); return res.end('Not found');}
    const size = fs.statSync(f).size;
    res.writeHead(200, {
      'Content-Type':mime[path.extname(f)] || 'application/octet-stream',
      'Content-Length':size,
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':dev ? 'no-store' : 'no-cache'
    });
    if (req.method==='HEAD') return res.end();
    fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);
  } catch { if (!res.headersSent) res.writeHead(400);res.end('Invalid request'); }
});
server.on('error',err=>{
  if (err.code==='EADDRINUSE') console.error('Port '+port+' is already in use. Try npm run dev -- --port '+(port+1));
  else console.error(err.message);
  process.exitCode=1;
});
server.listen(port,host,()=>{
  console.log('\n  SIBZ.US '+(dev?'development':'production')+' server\n');
  console.log('  Local: http://localhost:'+port+'/');
  console.log('  RedPanda: http://localhost:'+port+'/redpanda/');
  console.log('  Downloads: http://localhost:'+port+'/redpanda/download/\n');
  if(dev) console.log('  Edit public/assets or src/titles.json and refresh the browser.\n');
  console.log('  Press Ctrl+C to stop.\n');
});
