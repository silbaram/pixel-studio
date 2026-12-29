import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline/promises';

const windows=process.platform==='win32';
const launcher=windows ? '01-START-WINDOWS.cmd'
  : process.platform==='darwin' ? '01-START-MAC.command' : '01-START-LINUX.sh';
// cmd may exclude the current directory from executable lookup. Name the local file explicitly.
const child=spawn(windows?'cmd.exe':'./'+launcher,windows?['/d','/c','.\\'+launcher]:[],{
  cwd:new URL('../',import.meta.url),
  env:{...process.env,HOST:'127.0.0.1',PORT:'0',PIXEL_STUDIO_NO_OPEN:'1'},
  windowsHide:true,stdio:['ignore','pipe','inherit']
});
const closed=once(child,'close');
const lines=createInterface({input:child.stdout});
let timer;
try {
  const address=await Promise.race([
    (async()=>{
      for await(const line of lines) {
        const match=/^Pixel VFX Studio: (http:\/\/127\.0\.0\.1:\d+\/)\s*$/.exec(line);
        if(match)return match[1];
      }
      throw Error('Launcher exited without the Studio URL');
    })(),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Launcher timed out')),10000);}),
    closed.then(([code])=>{throw Error('Launcher exited: '+code);})
  ]);
  for(const [path,expected] of [['','VFX 제작 시작'],['studio/navigation.js','내 VFX'],['pages/combat.html','전투 테스트'],
    ['pages/materials.html','재료 묶음 편집기'],['pages/easy.html','고정 경로 시트 ZIP 저장'],
    ['pages/shelf.html','보관한 이름 검색'],['studio/easy/shelf.js','shelf-preview'],
    ['pages/skills.html','스킬 이름 검색'],['studio/easy/skill-library.js','listSkills'],
    ['pages/easy.html?layers=1','레이어'],['studio/easy/layer-controls.js','키프레임'],
    ['src/core/layer-playback.js','sampleMotion'],
    ['docs/material-audit/index.html','원본 효과를 재료별로 살펴보기']]){
    const response=await fetch(new URL(path,address),{signal:AbortSignal.timeout(5000)});
    assert.equal(response.status,200);
    assert.ok((await response.text()).includes(expected));
  }
  console.log('PASS '+launcher+' · '+process.version+' · home, materials, audit, editor and combat');
}finally{
  clearTimeout(timer);
  lines.close();
  if(child.pid && child.exitCode===null && child.signalCode===null){
    if(windows)spawnSync('taskkill',['/pid',String(child.pid),'/t','/f'],{stdio:'ignore'});
    else child.kill();
  }
  await closed;
}
