import http from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,stat} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createAi} from './ai/route.mjs';
import {studioRelay} from './mcp/relay.mjs';
// fileURLToPath handles Windows drive letters, spaces, and non-ASCII folder names.
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const port=process.argv.includes('--recover') ? 4173 : Number(process.env.PORT??4181);
const host=process.env.HOST??'127.0.0.1';
const version=JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version;
const workspace=createHash('sha256').update(root+'\n'+version).digest('hex');
const identityPath='/.well-known/pixel-studio';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.mp4':'video/mp4','.md':'text/plain; charset=utf-8'};
const legacyPages=new Set(['/advanced.html','/components.html','/easy.html','/guided.html','/particles.html','/recipe.html']);
// Editors that read a bundled asset: the skeleton JSON or the game ZIP's character guide.
const localAssetPages=new Set(['/pages/skeleton.html','/pages/particles.html','/pages/easy.html','/pages/combat.html']);

async function sendVideo(req,res,file,size,headers) {
  headers['Accept-Ranges']='bytes';
  headers['Content-Length']=size;
  // Range applies to GET only. Without validators we cannot honor If-Range.
  if(req.method==='HEAD'){res.writeHead(200,headers).end();return;}
  const range=req.headers['if-range']===undefined && /^bytes=(\d*)-(\d*)$/i.exec(req.headers.range??'');
  let start=0,end=size-1,status=200;
  // Ignore malformed or multi-range requests and send the complete representation.
  if(range && (range[1]||range[2])) {
    const [,first,last]=range;
    start=first ? Number(first) : Math.max(0,size-Number(last));
    if(first && last)end=Math.min(end,Number(last));
    if(start>=size || end<start) {
      res.writeHead(416,{...headers,'Content-Range':'bytes */'+size,'Content-Length':0}).end();
      return;
    }
    status=206;
    headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
    headers['Content-Length']=end-start+1;
  }
  res.writeHead(status,headers);
  if(!size){res.end();return;}
  await pipeline(createReadStream(file,{start,end}),res);
}

// Takes the key of the model out of the environment before anything is started from here.
const ai=createAi(process.env);
const server=http.createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://localhost');
  const pathname=decodeURIComponent(url.pathname);
  if(pathname===identityPath){
   res.writeHead(204,{'X-Pixel-Studio':workspace,'Cache-Control':'no-store'});res.end();return;
  }
  if(legacyPages.has(pathname)){
   res.writeHead(308,{'Location':'/pages'+pathname+url.search});
   res.end();
   return;
  }
  if(pathname.startsWith('/api/ai/')){await ai.answer(req,res,pathname);return;}
  if(pathname==='/api/mcp'){await studioRelay(req,res);return;}
  const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+sep)||file.slice(root.length+1).split(sep).some(part=>part.startsWith('.'))) {res.writeHead(403);res.end('Forbidden');return;}
  const info=await stat(file);
  if(!info.isFile())throw new Error('Not a file');
  const connectSrc = localAssetPages.has(pathname) ? "'self'" : "'none'";
  const headers={'Content-Type':types[extname(file)]??(file.endsWith(sep+'LICENSE')?'text/plain; charset=utf-8':'application/octet-stream'),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':`default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self'; connect-src ${connectSrc}; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`};
  if(extname(file)==='.mp4' && (req.method==='GET'||req.method==='HEAD')){
    await sendVideo(req,res,file,info.size,headers);
    return;
  }
  const body=await readFile(file);
  res.writeHead(200,headers).end(body);
 }catch {
  if(res.destroyed)return;
  if(res.headersSent){res.destroy();return;}
  res.writeHead(404).end('Not found');
 }
});
function address(portNumber) {
  return 'http://'+(host.includes(':')?'['+host+']':host)+':'+portNumber+'/';
}
function showStudio(url) {
  console.log('Pixel VFX Studio: '+url);
  if (!process.argv.includes('--open') || process.env.PIXEL_STUDIO_NO_OPEN==='1') return;
  const [command,args]=process.platform==='win32' ? ['rundll32.exe',['url.dll,FileProtocolHandler',url]]
    : process.platform==='darwin' ? ['open',[url]] : ['xdg-open',[url]];
  const child=spawn(command,args,{detached:true,stdio:'ignore'});
  child.on('error',()=>console.log('Open this URL in your browser: '+url));child.unref();
}
server.on('error',async error=>{
  if(error.code==='EADDRINUSE'){
    const url=address(port);
    try {
      const response=await fetch(new URL(identityPath,url),{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(1500)});
      if(response.status===204 && response.headers.get('x-pixel-studio')===workspace){
        showStudio(url);
        if(ai.line)console.log('이미 실행 중인 작업실을 열었습니다. AI 연결 설정은 그 실행 창을 닫고 다시 시작해야 적용됩니다.');
        return;
      }
    }catch{}
    console.error('Port '+port+' is in use. Close the service using this port and start Studio again. Your saved work stays in your browser.');
    console.error('포트 '+port+'가 사용 중입니다. 이전 작업실이 열려 있으면 작업 파일을 저장하고 이전 실행 창을 닫은 뒤 다시 시작하세요.');
  }else console.error(error.message);
  process.exitCode=1;
});
server.listen(port,host,()=>{showStudio(address(server.address().port));if(ai.line)console.log(ai.line);});
