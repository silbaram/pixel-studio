// The fireball and the smoke of the big explosion are drawn in a quicker way than the
// other versions, because its file plays sixteen layers at once. The quick way must give
// every cell what the slow one gives. The slow one still draws wherever a painter does not
// write its cells itself, so both can be asked for the same picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Painter} from '../upstream/src/core/painter.js';
import {editionStyle} from '../src/effects/material-parts/editions.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {createQuickMasses} from '../src/effects/material-parts/quick-masses.js';
import {createDustMasses} from '../src/effects/material-parts/shot-dirt.js';

const source='explosions/big-explosion',versions={plume:'rolling-fire',smoke:'stacked-smoke'};
const frame=(w=360,h=300,ox=0,oy=0)=>({w,h,ox,oy,color:new Uint32Array(w*h),light:new Uint32Array(w*h)});
const same=(a,b,message)=>{for(const plane of ['color','light'])assert.equal(Buffer.compare(Buffer.from(a[plane].buffer),Buffer.from(b[plane].buffer)),0,message+' '+plane);};
// A painter with a blendPx of its own, which does what the common one does.
const detour=p=>{p.blendPx=function(...cell){return Painter.prototype.blendPx.apply(this,cell);};return p;};

for(const key of Object.keys(versions))test('every frame of the '+key+' is the same the quick and the slow way',()=>{
  for(const seed of [11,17,2]){
    let asked=0;
    const make=slow=>{
      const own=editionStyle(source,[{id:source+'#'+key,edition:versions[key]}],{seed});
      return createPart(source,key,{seed,stylePass:(view,name,t)=>{
        if(slow)detour(view);
        else{assert.ok(!Object.hasOwn(view,'blendPx'));asked++;}
        return own(view,name,t);
      }});
    };
    const effects=[make(false),make(true)],frames=effects.map(()=>materialFrame(source));
    let cells=0;
    for(let n=0;n<216;n++){
      effects.forEach((effect,i)=>{effect.draw(frames[i]);effect.update(1/30);});
      same(...frames,seed+' '+n);
      cells+=frames[0].color.some(c=>c>>>24)?1:0;
    }
    assert.ok(cells>100&&asked>100,key+' '+cells);
  }
});

// Masses of every size, form and state, more of them and stranger than an effect has.
let state=7;
const next=(from,to)=>{state=(Math.imul(state,1103515245)+12345)&0x7fffffff;return from+(to-from)*state/0x7fffffff;};
const mass=(w,h)=>{
  const release=next(0,1)<.35?0:next(0,1.1),tones=Array.from({length:2+Math.floor(next(0,5))},()=>(0xff000000|next(0,0xffffff))>>>0);
  return {x:next(-20,w+20),y:next(-20,h+20),rx:next(.6,24),ry:next(.6,24),tilt:next(0,1)<.3?0:next(-3,3),spin:next(-1.5,1.5),turn:next(-30,30),key:next(-40,300),
    a:next(0,1),release,tones,shade:next(-1,2),swirl:next(0,2),...(next(0,1)<.2?{}:{rough:next(0,2)})};
};
test('any masses come out the same, over anything, faded, and cut off by any frame',()=>{
  const slow=createDustMasses(),quick=createQuickMasses(()=>assert.fail('the slow painter was asked'),Painter);
  let drawn=0;
  for(let round=0;round<400;round++){
    const size=[40+Math.floor(next(0,120)),40+Math.floor(next(0,90)),Math.floor(next(-30,30)),Math.floor(next(-30,30))],frames=[frame(...size),frame(...size)];
    const masses=Array.from({length:Math.floor(next(0,24))},()=>mass(size[0],size[1])),how={veil:next(0,1),bias:next(.3,.8)},fade=next(0,1)<.5?1:next(0,1),ground=next(0,1)<.5;
    const at=[Math.floor(next(-20,40)),Math.floor(next(-20,40))],given=structuredClone(masses);
    frames.forEach((f,i)=>{
      if(ground)f.color.forEach((_,k)=>{f.color[k]=k%3?Math.imul(k+round,2654435761):0;});
      const p=new Painter(f);
      p.place(...at);p.fade=fade;
      (i?slow:quick)(p,masses,how);
    });
    same(...frames,'round '+round);
    assert.deepEqual(masses,given);
    drawn+=frames[0].color.some(Boolean)&&!ground;
  }
  assert.ok(drawn>100,drawn);
});

test('a painter that is turned, mirrored, between two cells or not one of these gets the slow way',()=>{
  const asked=[],quick=createQuickMasses((p,masses,how)=>asked.push([p,masses,how]),Painter),masses=[mass(60,60)],how={veil:.6,bias:.6};
  const placed=(...where)=>{const p=new Painter(frame(60,60));p.place(...where);return p;};
  for(const p of [placed(9,9,true),placed(9,9,false,.4),placed(9.5,9),placed(9,9.25),detour(placed(9,9)),{...placed(9,9)}]){
    asked.length=0;
    quick(p,masses,how);
    assert.deepEqual(asked,[[p,masses,how]]);
  }
  asked.length=0;
  quick(placed(9,9),masses,how);
  quick(placed(9,9),[],how);
  assert.deepEqual(asked,[]);
});
