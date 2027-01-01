// Snapshot the frames and selection data before changing research-only hooks.
// Run without arguments to verify against the recorded fingerprint.
import {catalog,sample,combinations,unchanged} from '../../docs/design-system/catalog-model.js';
import {arena,scenes} from '../../tools/material-research/combat-lab.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const actual={};
const digest=()=>createHash('sha256');
actual.selection=digest().update(JSON.stringify([catalog,combinations,unchanged])).digest('hex');
for(const seed of [5,17,53,79]){
  const refs=digest(),lab=digest();
  for(const id of Object.keys(catalog)){
    const s=sample(id,seed);
    refs.update(id+':'+s.length);
    for(let n=0;n<s.length;n++){
      const f=s.read(n);
      refs.update(f.color).update(f.light);
    }
  }
  actual['catalog'+seed]=refs.digest('hex');
  for(const cfg of [...Object.keys(scenes).map(view=>({view})),{view:'zones',wall:true,angle:90},
    {view:'volley',life:24},{view:'flight',route:'bend'},{view:'jet',aim:'fixed'},
    {view:'signal',material:'fire',delay:4},{view:'signal',material:'ice',result:'cancel'}]){
    const s=arena({...cfg,seed});
    lab.update(JSON.stringify([cfg,s.length,s.stop,s.marks]));
    for(let n=0;n<s.length;n++){
      const {frame,units,stats}=s.read(n);
      lab.update(frame.color).update(frame.light).update(JSON.stringify([units,stats]));
    }
  }
  actual['combat'+seed]=lab.digest('hex');
  console.error('sampled',seed);
}
if(process.argv.includes('--print'))console.log(JSON.stringify(actual,null,2));
else{
  assert.deepEqual(actual,JSON.parse(readFileSync(new URL('a-combat-baseline.json',import.meta.url),'utf8')));
  console.log('35 references and 12 first study configurations × 4 seeds identical');
}
