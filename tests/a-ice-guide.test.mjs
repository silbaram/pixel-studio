// Reproduce the measurements in docs/design-system/README.md. These are
// properties of the third orb only, not constraints on other ice materials.
import assert from 'node:assert/strict';
import test from 'node:test';
import {facetStudy} from '../tools/material-research/ice-facet.js';
import {icePalette} from '../tools/material-research/ice-orb.js';

const seeds=[53,5,17,79,3,73];
const range=values=>[Math.min(...values),Math.max(...values)];
const difference=(cells,a,b)=>cells.filter(({i})=>a[i]!==b[i]).length;

test('third orb: count distinct adjoining planes, independent of bevel and reflection colours',()=>{
  let pairs=0,close=0;
  for(const seed of seeds){
    const {cells,w,planes}=facetStudy(seed).geometry;
    const ids=new Map(cells.filter(c=>!c.edge).map(c=>[c.i,c.faceId]));
    assert.equal(new Set(ids.values()).size,16);
    const seen=new Set();
    for(const [i,a] of ids)for(const b of [ids.get(i+1),ids.get(i+w)]){
      if(b===undefined||a===b)continue;
      const key=Math.min(a,b)+'/'+Math.max(a,b);
      if(seen.has(key))continue;
      seen.add(key);
      if(Math.abs(planes[a].baseTone-planes[b].baseTone)<=1)close++;
    }
    pairs+=seen.size;
  }
  assert.deepEqual([pairs,close],[222,160]);
});

test('third orb: the opaque, white-free body already carries a light inner rim',()=>{
  const cyan=[];
  for(const seed of seeds){
    const s=facetStudy(seed),{cells,body}=s.geometry;
    assert.equal(cells.length,796);
    assert.ok(cells.every(({i})=>body[i]>>>24===255&&body[i]!==icePalette[7]));
    const bright=cells.filter(({i})=>body[i]===icePalette[6]);
    cyan.push(bright.length);
    assert.equal(bright.filter(c=>c.innerRim).length,27);
    const first=s.read(0).planes;
    for(let n=0;n<s.length;n++){
      const {planes,third}=s.read(n);
      assert.deepEqual(planes.color,first.color);
      assert.deepEqual(third.color.map(c=>c>>>24),body.map(c=>c>>>24));
      assert.ok(difference(cells,third.color,s.read((n+35)%36).third.color)>0);
    }
  }
  assert.deepEqual(range(cyan),[57,63]);
});

test('third orb: distinguish reflection area, extra glint and the quiet frame from total bright pixels',()=>{
  const peak=[],glint=[[],[],[]],quiet=[];
  for(const seed of seeds){
    const s=facetStudy(seed),{body,cells}=s.geometry;
    for(let n=0;n<s.length;n++){
      const {third,band}=s.read(n);
      const changed=difference(cells,third.color,band.color);
      if(n>=15&&n<=17)glint[n-15].push(changed);
      else assert.equal(changed,0);
      if(n===15)peak.push(cells.filter(({i})=>third.color[i]===icePalette[7]).length);
      if(n===30){
        const delta=difference(cells,third.color,body);
        quiet.push(delta);
        if(seed===53){
          assert.equal(delta,17);
          assert.equal(cells.filter(({i})=>[icePalette[6],icePalette[7]].includes(third.color[i])).length,70);
        }
      }
    }
  }
  assert.deepEqual(range(peak),[43,51]);
  assert.deepEqual(glint.map(range),[[13,26],[7,9],[3,3]]);
  assert.deepEqual(range(quiet),[16,18]);
});
