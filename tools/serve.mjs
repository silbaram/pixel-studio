import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
// fileURLToPath handles Windows drive letters, spaces, and non-ASCII folder names.
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),port=Number(process.env.PORT??4173),host=process.env.HOST??'127.0.0.1';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.md':'text/plain; charset=utf-8'};
const legacyPages=new Set(['/advanced.html','/components.html','/easy.html','/guided.html','/particles.html','/recipe.html']);
const server=http.createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://localhost');
  const pathname=decodeURIComponent(url.pathname);
  if(legacyPages.has(pathname)){
   res.writeHead(308,{'Location':'/pages'+pathname+url.search});
   res.end();
   return;
  }
  const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+sep)||file.split(sep).some(part=>part.startsWith('.'))) {res.writeHead(403);res.end('Forbidden');return;}
  if(!(await stat(file)).isFile())throw new Error('Not a file');
  // Chromium checks JSON module imports against the page's connect-src policy.
  const connectSrc = pathname === '/pages/skeleton.html' ? "'self'" : "'none'";
  res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':`default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self'; connect-src ${connectSrc}; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`});res.end(await readFile(file));
 }catch {res.writeHead(404);res.end('Not found');}
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use. Close the other Studio server or set PORT to another number.`:error.message);process.exitCode=1;});
server.listen(port,host,()=>{const url=`http://${host}:${server.address().port}/`;console.log(`Pixel VFX Studio: ${url}`);if(process.argv.includes('--open')){const args=process.platform==='win32'?['cmd',['/c','start','',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];const child=spawn(args[0],args[1],{detached:true,stdio:'ignore'});child.on('error',()=>console.log('Open this URL in your browser: '+url));child.unref();}});
