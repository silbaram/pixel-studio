import {randomUUID} from 'node:crypto';
import {lstat,mkdir,open} from 'node:fs/promises';
import {homedir} from 'node:os';
import {isAbsolute,join} from 'node:path';
import {serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {checkedWork} from '../../studio/mcp/work.js';

const basename=/^vfx-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.guided\.json$/;

async function directory(create){
  const home=homedir();
  if(!isAbsolute(home)||/^[\\/]{2}/.test(home))throw Error('로컬 사용자 폴더가 필요합니다.');
  const dir=join(home,'Pixel-Studio-MCP');
  if(create)try{await mkdir(dir,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}
  const stat=await lstat(dir);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('출력 폴더를 확인하세요.');
  return dir;
}

// Only an exact MCP basename. No browsing, linked files, paths or shell expansion.
export async function readVersion(name){
  if(!basename.test(name))throw Error('전용 폴더의 vfx-UUID.guided.json 파일명만 입력하세요. 경로는 받지 않습니다.');
  let text;
  try{
    const path=join(await directory(false),name),st=await lstat(path);
    if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size>65536)throw Error();
    const handle=await open(path,'r');
    try{
      const current=await handle.stat();
      if(st.ino!==current.ino||st.dev!==current.dev||current.nlink!==1||current.size!==st.size)throw Error();
      const bytes=Buffer.alloc(st.size+1);
      if((await handle.read(bytes,0,bytes.length,0)).bytesRead!==st.size)throw Error();
      text=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,st.size));
    }finally{await handle.close();}
  }catch{throw Error('일반 MCP 파일만 읽습니다. 파일명, 링크 여부, 크기(64 KiB)를 확인하세요.');}
  // Parsing must not silently migrate the author's settings.
  let doc;
  try{doc=JSON.parse(text);}catch{throw Error('작업 JSON을 읽을 수 없습니다.');}
  return checkedWork(doc);
}

export async function save(document){
  const text=serializeGuidedDocument(document);
  try{
    const path=join(await directory(true),'vfx-'+randomUUID()+'.guided.json');
    const file=await open(path,'wx',0o600);
    try{await file.writeFile(text,'utf8');}finally{await file.close();}
    return path;
  }catch{throw Error('Pixel-Studio-MCP 폴더에 새 파일을 쓸 수 없습니다. 권한, 링크 여부와 여유 공간을 확인하세요.');}
}
