import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlastSmoke} from '../src/effects/material-parts/smoke-masses.js';
import {mix,scale,smooth,WHITE} from '../upstream/src/core/index.js';
import {FIRE_RAMP,P,PF,SMOKE_RAMP} from '../upstream/src/core/sim.js';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {effects,sides,smokeCue,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {mean,smokeEditionTests} from './smoke-editions.mjs';

const {edition}=effects.blast,ember=mix(FIRE_RAMP[7],FIRE_RAMP[8],.5);
const core='const {Particles,Bits,Lights,Blazes,P,PF,B,band}=m1;',soot='const SOOT = hex("#0d0a12"),',draw='ps.draw(p, "back");';

smokeEditionTests('blast',{
  fixture:'small-explosion-original.json',
  // A sheet has no room for all 162 frames of the complete effect, in either version.
  extra:10,sheet:120,
  palettes:[{},{seed:17},{seed:1234,palette:['#101040','#2030a0','#3060ff','#40a0ff','#80d0ff','#a0e8ff','#d0f8ff','#ffffff']}],
  otherOptions:[{size:.5},{size:1.5},{stone:'#805030'}],
  foreign:['pixelfx-smoke-bomb','extracted-smoke-bomb-pixels','extracted-small-explosion-sim-dust'],
  refused:[[core,core.replace('m1','m9')],[soot,'const SOOT = hex("#0d0a13"),'],[draw,'ps.draw(p, "front");']],
  packaged(changed){
    const from=changed.indexOf('const blastSmoke=('),to=changed.indexOf(soot);
    return (changed.slice(0,from)+changed.slice(to)).replace('B,band,FIRE_RAMP,SMOKE_RAMP','B,band')
      .replace('const all = ps.list;\n      ps.list = blastSmoke(p, all, S);\n      '+draw+'\n      ps.list = all;',draw);
  },
  numbers(get,report){
    // The banks beside the column are no longer alike.
    for(const n of [25,34])assert.ok(get('new','share',n)<get('original','share',n)*.65&&get('new','height',n)>get('original','height',n)*1.5,report);
    assert.ok(get('size','share',25)>get('new','share',25)*1.4&&get('size','height',25)<get('new','height',25)*.7,report);
    // Late, torn banks instead of round dots.
    for(const n of [51,68])assert.ok(get('new','torn',n)>get('original','torn',n)*1.6&&get('new','pieces',n)<get('original','pieces',n)*.95,report);
    assert.ok(get('flow','pieces',51)>get('new','pieces',51)*1.2&&get('tear','torn',51)<get('new','torn',51)*.7,report);
    assert.ok(get('new','column',51)>get('original','column',51)*1.15,report);
  }
});

const smoke=()=>{
  let painted=[];
  const draw=createBlastSmoke((p,masses)=>{painted=masses;},{SMOKE:P.SMOKE,BIG:PF.BIG,ramp:SMOKE_RAMP,ember,mix,scale,smooth,WHITE});
  return (list,S=1)=>({rest:draw(null,list,S),painted});
};
const puff=(x,change={})=>({k:P.SMOKE,size:6,life:.7,max:1,seed:x*.37+40,x,y:-10,flag:0,delay:0,col:0,...change});

test('only smoke of some size is redrawn, everything else is handed back in order',()=>{
  const list=[puff(0),puff(4,{size:1}),puff(9,{k:P.FIRE}),puff(12,{delay:.2}),puff(20,{k:P.SPARK})],{rest,painted}=smoke()(list);
  // Smoke that has yet to come is not drawn by the original either.
  assert.deepEqual(rest,[list[1],list[2],list[4]]);
  assert.equal(painted.length,1);
});

test('the side with more smoke grows and climbs, and mirrored smoke mirrors that',()=>{
  const heavy=side=>[puff(60*side),puff(66*side),puff(72*side),puff(-60*side)].map((q,i)=>({...q,seed:41.3+i,col:0x808080}));
  for(const side of [-1,1]){
    const {painted}=smoke()(heavy(side)),even=smoke()([heavy(side)[0],{...heavy(side)[0],x:-60*side}]).painted;
    assert.ok(painted[0].ry>even[0].ry*1.1&&painted[0].y<even[0].y,'side '+side);
  }
});

test('smoke starts with the colour of the fire that left it and turns grey',()=>{
  const middle=o=>{
    const c=smoke()([puff(3,{life:1-o})]).painted[0].tones[2];
    return (c&255)-(c>>>16&255);
  };
  assert.ok(middle(.02)>middle(.2)&&middle(.2)>middle(.6),[.02,.2,.6].map(middle).join(' '));
  assert.ok(middle(.02)>45&&Math.abs(middle(.6))<30,[.02,.2,.6].map(middle).join(' '));
  // Dust has a colour of its own and does not start red.
  const {tones}=smoke()([puff(3,{life:.98,col:0xff808080})]).painted[0];
  assert.ok(Math.abs((tones[2]&255)-(tones[2]>>>16&255))<30);
});

test('neither side is always the larger one',()=>{
  let right=0;
  const count=24;
  for(let seed=1;seed<=count;seed++){
    const drawing=smokeDrawing('blast','smoke',seed,edition),f=drawing.read(25),areas=[0,0];
    f.color.forEach((c,i)=>{const x=i%f.w-drawing.x;if(c>>>24>=64&&Math.abs(x)>=34)areas[x<0?0:1]++;});
    right+=areas[1]>areas[0];
  }
  assert.ok(right>=count*.25&&right<=count*.75,right+' of '+count);
  assert.ok(mean([1,2,3].map(seed=>{const d=smokeDrawing('blast','smoke',seed,edition);return sides(d,d.read(34)).share;}))<1);
});

test('the smoke follows the size of the complete effect like the original does',()=>{
  const width=(size,e)=>mean([7,3,9].flatMap(seed=>{
    const cue=smokeCue('blast','whole',seed,e);
    cue.options.size=size;
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
    return [25,34].map(n=>{
      const f=renderProject(project,n/30,{compiled,planesOnly:true}).frame,columns=new Set();
      f.color.forEach((c,i)=>{if(c>>>24>=100)columns.add(i%f.w);});
      return columns.size;
    });
  }));
  for(const size of [.5,1,1.5]){
    const [before,after]=[width(size),width(size,edition)];
    assert.ok(after>before*.8&&after<before*1.25,[size,before,after].join(' '));
  }
  // Masses keep their place in the drawing: half the size, half the drift.
  const at=S=>smoke()([puff(20*S,{y:-10*S,size:6*S}),puff(-24*S,{y:-30*S,size:6*S})].map((q,i)=>({...q,seed:41.3+i})),S).painted;
  at(1).forEach((m,i)=>{for(const key of ['x','y','rx','ry'])assert.ok(Math.abs(m[key]*.5-at(.5)[i][key])<1e-9,i+' '+key);});
});
