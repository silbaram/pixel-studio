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
for(const type of ['skill','layers']){
  const dir=join(kit,type);
  for(const [path,script] of Object.entries(godotFiles))assert.equal(readFileSync(join(dir,path),'utf8'),script);
  const result=spawnSync(executable,['--headless','--path',dir,'--fixed-fps','60','--quit-after','1800',
    '--log-file',join(dir,'godot.log'),'--','--verify'],{encoding:'utf8',windowsHide:true,timeout:40000});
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
  for(const [i,row] of web.entries()){
    const sprite=sprites[i];
    assert.deepEqual(sprite.slice(0,9),row.slice(0,9));
    for(let j=9;j<row.length;j++)assert.ok(Math.abs(sprite[j]-row[j])<.001,'transform mismatch: '+[sprite,row]);
  }
  console.log('PASS Canvas and Sprite2D agree for',web.length,'samples');
  if(type==='skill'){
    const host=spawnSync(executable,['--headless','--path',dir,'--script',resolve('qa/godot-host.gd'),
      '--log-file',join(dir,'host.log')],{encoding:'utf8',windowsHide:true,timeout:15000});
    if(host.error)throw host.error;
    const log=host.stdout+host.stderr;
    console.log(log.trim());
    assert.equal(host.status,0);
    assert.doesNotMatch(log,/SCRIPT ERROR|ERROR:/);
    assert.match(log,/PASS Godot external events/);
  }
}
