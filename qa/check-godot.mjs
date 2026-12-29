// Run only on the two clean kits just exported by qa/engine-kit-browser.py.
import {readFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {godotFiles} from '../studio/export/godot-game.js';

const executable=process.env.GODOT_BIN||'godot';
const root=resolve('artifacts/engine-kits');
const kit=readFileSync(join(root,'latest.txt'),'utf8').trim();
assert.equal(dirname(kit),root);
// One line for every sprite at every update.
const options={encoding:'utf8',windowsHide:true,maxBuffer:2**26};
const number=value=>value===0?0:value;  // The browser may write a zero offset as -0, which is the same place.
function sameSprite(sprite,row,name){
  const place=row.length-4;
  assert.equal(sprite.length,row.length,name);
  assert.deepEqual(sprite.slice(0,place),row.slice(0,place).map(number),name);
  for(let j=place;j<row.length;j++)assert.ok(Math.abs(sprite[j]-row[j])<.001,'transform mismatch: '+[name,sprite,row]);
}
// The steps the web player took around every change, down to one binary digit.
function checkBoundaries(type,dir){
  const {cases,drawn}=JSON.parse(readFileSync(join(dir,'web-boundaries.json'),'utf8'));
  const result=spawnSync(executable,['--headless','--path',dir,'--script',resolve('qa/godot-boundaries.gd'),
    '--log-file',join(dir,'boundaries.log')],{...options,timeout:40000});
  if(result.error)throw result.error;
  const log=result.stdout+result.stderr;
  assert.equal(result.status,0,log);
  assert.doesNotMatch(log,/SCRIPT ERROR|ERROR:/);
  assert.match(log,/Godot boundary steps written/);
  const godot=JSON.parse(readFileSync(join(dir,'godot-boundaries.json'),'utf8'));
  // Several pieces of one trail use the same sheet, so their places order them.
  const order=rows=>rows.sort((a,b)=>{
    const i=a.findIndex((v,i)=>typeof v==='number'?Math.abs(v-b[i])>.01:v!==b[i]);
    return i<0?0:a[i]<b[i]?-1:1;
  });
  let steps=0;
  assert.equal(godot.length,cases.length);
  for(const [i,rows] of drawn.entries()){
    assert.equal(godot[i].length,rows.length);
    for(const [j,[hits,active,done,sprites]] of rows.entries()){
      const name=[type,JSON.stringify(cases[i].run??[cases[i].layer,cases[i].at]),'step',j,JSON.stringify(cases[i].marks[j])].join(' ');
      const [hits2,active2,done2,sprites2]=godot[i][j];
      assert.deepEqual([hits2,active2],[hits,active],name);
      // Outside an example the web also calls an empty stage done.
      if(cases[i].run!==undefined)assert.equal(done2,done,name);
      assert.equal(sprites2.length,sprites.length,name);
      const web=order(sprites);
      for(const [k,sprite] of order(sprites2).entries())sameSprite(sprite,web[k],name);
      steps++;
    }
  }
  console.log('PASS Canvas and Sprite2D agree at',steps,'steps around every picture, repeat, hit, cancel and end');
}
for(const type of ['skill','layers']){
  const dir=join(kit,type);
  for(const [path,script] of Object.entries(godotFiles))assert.equal(readFileSync(join(dir,path),'utf8'),script);
  const result=spawnSync(executable,['--headless','--path',dir,'--fixed-fps','60','--quit-after','1800',
    '--log-file',join(dir,'godot.log'),'--','--verify'],{...options,timeout:40000});
  if(result.error)throw result.error;
  const output=result.stdout+result.stderr;
  console.log(type,output.replace(/^FRAME .*$/gm,'').replace(/\s*\n\s*/g,'\n'));
  assert.equal(result.status,0);
  assert.doesNotMatch(output,/SCRIPT ERROR|ERROR:/);
  for(let run=0;run<3;run++){
    const hits=run===2&&type==='skill'?0:1;
    assert.ok(output.includes('GODOT run='+run+' hits='+hits+' visible=1 remaining=0'));
  }
  // Sprites are updated from back to front while Canvas draws them in layer order.
  const compare=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2].localeCompare(b[2]);
  const web=JSON.parse(readFileSync(join(dir,'web-frames.json'),'utf8')).sort(compare);
  const sprites=[...output.matchAll(/^FRAME (.+)$/gm)].map(([,line])=>JSON.parse(line)).sort(compare);
  assert.ok(web.length>0);
  assert.equal(sprites.length,web.length);
  for(const [i,row] of web.entries())sameSprite(sprites[i],row,'update '+i);
  console.log('PASS Canvas and Sprite2D agree at every 60 Hz update:',web.length,'sprites');
  checkBoundaries(type,dir);
  if(type==='skill'){
    const host=spawnSync(executable,['--headless','--path',dir,'--script',resolve('qa/godot-host.gd'),
      '--log-file',join(dir,'host.log')],{...options,timeout:15000});
    if(host.error)throw host.error;
    const log=host.stdout+host.stderr;
    console.log(log.trim());
    assert.equal(host.status,0);
    assert.doesNotMatch(log,/SCRIPT ERROR|ERROR:/);
    assert.match(log,/PASS Godot external events/);
  }
}
