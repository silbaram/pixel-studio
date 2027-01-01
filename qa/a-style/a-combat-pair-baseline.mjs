// Fingerprint the unmodified second study, before introducing third-study inputs.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pair,jetKeys} from '../../tools/material-research/combat-pair.js';

const file=new URL('a-combat-pair-baseline.json',import.meta.url);
const cases=['flight','volley','zones','hearth','jet','signal'].map(view=>({view})).concat([
  {view:'flight',route:'bend',step:'lanes'}, {view:'volley',step:'reduce'},
  {view:'zones',wall:true,rank:'cross',angle:90}, {view:'jet',keys:jetKeys.edge},
  {view:'jet',keys:jetKeys.reverse}, {view:'jet',aim:'fixed'},
  {view:'signal',delay:4,material:'ice'}, {view:'signal',delay:4,step:'hold',material:'fire'}
]);
const actual={};
for(const seed of [5,17,53,79]){
  const hash=createHash('sha256');
  for(const options of cases){
    const test=pair({...options,seed});
    hash.update(JSON.stringify([options,test.length,test.stop,test.marks]));
    for(let n=0;n<test.length;n++)for(const side of test.read(n)){
      for(const f of [side.frame,...side.stats.over??[]])hash.update(f.color).update(f.light);
      hash.update(JSON.stringify([side.units,side.pose,side.hud,side.above,side.stats.follow,side.stats.head?.blocked]));
    }
  }
  actual[seed]=hash.digest('hex');
  console.log(seed,cases.length);
}
if(process.argv.includes('--capture'))writeFileSync(file,JSON.stringify(actual,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(actual,JSON.parse(readFileSync(file,'utf8')));
