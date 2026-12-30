import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';

// Windows Python installs commonly expose python.exe alongside a python3 Store alias.
const python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
// Release order is explicit. A new research script must not join it automatically.
const release=[
  'game-ready','recipe','guided','workspaces','navigation','vfx-library','skill-library',
  'stage-edit','materials','stage-scenes','stage-combat','fireball-bounds',
  'material-audit','material-split','material-library','stage-library','material-expansion',
  'stage-atlas','assembly-vfx','layer-workflow','layer-editor','layer-seeds','layer-groups','layer-links','link-graph','node-board','node-view','ai-maker',
  'material-variants','ground-ring','ground-ring-presets','preset-library','personal-presets',
  'material-tabs','material-controls','smoke-comparison','material-conversion',
  'material-enhancement','fire-quality','element-quality',
  'studio-flow','studio-upgrade','studio-review','studio14','engine-kit'
];

function listChecks(){
  const suffix='-browser.py';
  const names=readdirSync(new URL('.',import.meta.url),{withFileTypes:true})
    .filter(entry=>entry.isFile() && entry.name.endsWith(suffix))
    .map(entry=>entry.name.slice(0,-suffix.length)).sort();
  const extra=names.filter(name=>!release.includes(name));
  console.log('node qa/run-browser.mjs <name> ...');
  for(const [label,group] of [
    ['배포 검사 · release',release],
    ['A 화풍 연구',extra.filter(name=>name.startsWith('a-'))],
    ['기타 개별 검사',extra.filter(name=>!name.startsWith('a-'))]
  ]){
    console.log(`\n${label} (${group.length})`);
    for(const name of group)console.log('  '+name);
  }
}

function runCheck(name){
  console.log('Browser check · '+name);
  const script=name==='setup'?'qa/browser_tools.py':'qa/'+name+'-browser.py';
  const result=spawnSync(python,['-B',script],{
    cwd:new URL('../',import.meta.url),stdio:'inherit',windowsHide:true,
    env:{...process.env,PYTHONUTF8:'1'}
  });
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}

const args=process.argv.slice(2);
if(args.length===1 && args[0]==='--list'){
  listChecks();
}else{
  for(const name of args.flatMap(s=>s==='release'?release:[s]))runCheck(name);
}
