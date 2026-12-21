import {spawnSync} from 'node:child_process';

// Windows Python installs commonly expose python.exe alongside a python3 Store alias.
const python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
const release=['game-ready','recipe','guided','workspaces','navigation','vfx-library','skill-library','stage-edit','materials','stage-scenes',
  'stage-combat','fireball-bounds','material-audit','material-split','material-library','stage-library','material-expansion','stage-atlas','assembly-vfx','layer-workflow','layer-editor','layer-seeds',
  'material-variants','ground-ring','ground-ring-presets','preset-library','personal-presets','material-tabs','material-controls','smoke-comparison','material-conversion','material-enhancement','fire-quality','element-quality','studio-flow','studio-upgrade','studio-review','studio14','engine-kit'];
for(const name of process.argv.slice(2).flatMap(s=>s==='release'?release:[s])){
  console.log('Browser check · '+name);
  const script=name==='setup'?'qa/browser_tools.py':'qa/'+name+'-browser.py';
  const result=spawnSync(python,[script],{
    cwd:new URL('../',import.meta.url),stdio:'inherit',windowsHide:true,
    env:{...process.env,PYTHONUTF8:'1'}
  });
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}
