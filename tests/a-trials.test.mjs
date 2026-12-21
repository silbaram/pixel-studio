import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateStrikeProbe} from '../tools/material-research/build-strike-probe.mjs';
import {trials,materials,seeds,fps,trialFor} from '../docs/design-system/trial-cases.js';
import {createTrial} from '../docs/design-system/trial-render.js';
import {measureFlash} from '../docs/design-system/rule-timing.js';
import {createFrame,createFx,clearFrame,composite} from '../upstream/src/core/fx.js';
import * as smoke from '../upstream/src/fx/explosions/smoke-bomb.js';
import * as ice from '../upstream/src/fx/ice/ice-spikes.js';
import * as strike from '../upstream/src/fx/lightning/lightning-strike.js';
import * as strikeProbe from '../tools/material-research/strike-probe-source.js';

test('A-5 isolated strike copy and one-axis cases are current',()=>{
  const file=new URL('../tools/material-research/strike-probe-source.js',import.meta.url);
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),generateStrikeProbe());
  assert.equal(new Set(trials.map(t=>t.slug)).size,21);
  assert.equal(trialFor('invalid').slug,'smoke-shade');
  assert.throws(()=>createTrial(trials[0],0),RangeError);
  for(const trial of trials){
    for(const [,a,b,n] of trial.ranges)assert.ok(a>=0&&a<=n&&n<=b&&b<materials[trial.key].length);
    for(const {options} of trial.options)assert.equal(Object.keys(options).length,1);
    const {read}=createTrial(trial);
    const [,a,b,n]=trial.ranges[0];
    assert.throws(()=>read(-1),RangeError);
    const still=structuredClone(read(n));
    for(const v of still.slice(1))assert.ok(!equal(v.color,still[0].color)||!equal(v.light,still[0].light),trial.slug+' inactive');
    read(b);read(a);
    assert.deepEqual(read(n),still,trial.slug+' rewind');
  }
});

test('every phase opens on a visible comparison at seed 5, native scale and dark background',()=>{
  const pixels=f=>composite(f,new Uint8ClampedArray(f.w*f.h*4),0x221710);
  for(const t of trials){
    const study=createTrial(t);
    for(const [name,,,n] of t.ranges){
      const images=study.read(n).map(pixels);
      for(let i=0;i<images.length;i++)for(let j=0;j<i;j++)
        assert.ok(!equal(images[i],images[j]),t.slug+' '+name+' '+n);
    }
  }
});

function equal(x,y){
  return x===y||Buffer.from(x.buffer,x.byteOffset,x.byteLength).equals(Buffer.from(y.buffer,y.byteOffset,y.byteLength));
}
function differentAlpha(a,b,occupancy=false){
  for(let i=0;i<a.length;i++){
    const x=a[i]>>>24,y=b[i]>>>24;
    if(occupancy?!!x!==!!y:x!==y)return true;
  }
  return false;
}
for(const seed of seeds)for(const [key,mod] of Object.entries({smoke,ice,strike})){
  test('native timeline and isolated changes · '+key+' seed '+seed,()=>{
    const {peak,end,length}=materials[key];
    const cases=trials.filter(t=>t.key===key).map(t=>({t,study:createTrial(t,seed)}));
    const fx=createFx(mod,{seed}),copy=key==='strike'?createFx(strikeProbe,{seed}):null;
    const native=createFrame(...mod.meta.size,-mod.meta.origin[0],-mod.meta.origin[1]);
    const control=structuredClone(native);
    const powers=[],variants={peak:[],decay:[]};
    const touched=new Set();
    for(let n=0;n<length;n++){
      fx.draw(clearFrame(native));
      powers.push(measureFlash(native).rgb);
      if(copy){
        copy.draw(clearFrame(control));
        assert.deepEqual(native,control);
        copy.update(1/fps);
      }
      for(const {t,study} of cases){
        const [base,...vs]=study.read(n);
        assert.ok(equal(base.color,native.color)&&equal(base.light,native.light),t.slug+' original '+n);
        for(const [i,v] of vs.entries()){
          const label=t.slug+' '+i+' at '+n;
          const color=!equal(base.color,v.color),light=!equal(base.light,v.light);
          if(color||light)touched.add(t.slug+i);
          if(t.timing){
            assert.ok(!color,label);
            if(light)for(let j=0;j<v.light.length;j++){
              if(!(base.light[j]&0xffffff)&&v.light[j]&0xffffff)assert.fail(label+' displaced light');
            }
            if(n<=peak||n>=end&&t.id==='decay'||n>peak+2&&t.id==='peak')assert.ok(!light,label);
            variants[t.id].push(measureFlash(v).rgb);
          }else{
            assert.ok(!light,label+' glow');
            if(!['tail','fade','hold','detail','alpha'].includes(t.id)&&color)assert.ok(!differentAlpha(base.color,v.color),label+' alpha');
            if(t.id==='alpha')assert.ok(!differentAlpha(base.color,v.color,true),label+' occupied');
            if(t.id==='hold'&&key==='strike'&&n>=23&&n<=44)assert.ok(!color,label+' locked hit');
            if(t.id==='hold'&&key==='smoke'&&n<41)assert.ok(!color,label+' locked flash');
            if(t.id==='tail'&&n<(key==='smoke'?84:43))assert.ok(!color,label);
            if(t.id==='fade'&&(n<84||n>=120))assert.ok(!color,label+' outside cloud');
            if(t.id==='shade'&&key==='ice'&&[41,42].includes(n))assert.ok(!color,label+' white');
          }
          if(n===length-1)assert.ok(!color&&!light,label+' final');
        }
      }
      fx.update(1/fps);
    }
    for(const {t,study} of cases){
      for(const i of t.options.keys())assert.ok(touched.has(t.slug+i),t.slug+' inactive '+i);
      if(!t.timing)continue;
      const v=variants[t.id];
      const sum=arr=>arr.slice(peak,end+1).reduce((a,b)=>a+b,0);
      assert.equal(study.energy.native,sum(powers));
      assert.equal(study.energy.variant,sum(v));
      assert.equal(Math.max(...v),powers[peak]);
      assert.equal(v.indexOf(powers[peak]),peak);
      if(t.id==='peak')assert.equal(v.filter(p=>p===powers[peak]).length,3);
      else for(let i=peak;i<=end;i++)assert.equal(v[i],
        Math.round(powers[peak]+(powers[end]-powers[peak])*(i-peak)/(end-peak)));
    }
  });
}
