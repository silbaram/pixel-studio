import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sample} from '../docs/design-system/catalog-model.js';
import {projectileStudy,elements,endings,routes} from '../tools/material-research/projectiles.js';
import {composite} from '../upstream/src/core/fx.js';

const seeds=[5,17,53,79];
const equal=(a,b)=>Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
const same=(a,b)=>equal(a.color,b.color)&&equal(a.light,b.light);
const visible=f=>f.color.some(c=>c>>>24)||f.light.some(c=>c&0xffffff);
const dense=f=>f.color.reduce((n,c)=>n+Number((c>>>24)>=230),0);

function energy(f){
  const px=new Uint8ClampedArray(f.color.length*4);
  composite(f,px,0,1);
  let sum=0;
  for(let i=0;i<px.length;i+=4)sum+=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];
  return sum;
}

// Captured before the second study, both planes, all frames and legacy endings.
test('archive all 7824 original frames and all 4936 selected frames, including early signals',()=>{
  const total=createHash('sha256'),approved=createHash('sha256');
  for(const m of elements)for(const seed of seeds)for(const route of routes)for(const signal of [7,18,undefined]){
    const s=projectileStudy(m,seed,route,signal);
    for(const end of endings){
      const key=end==='hit'?'flight':end;
      const selected=end!=='cancel'||m==='ice';
      const ref=selected&&!signal?sample(m+'.'+key,seed,{route}):null;
      if(ref)assert.equal(ref.length,key==='flight'?s.stop:s.length);
      for(let n=0;n<s.length;n++){
        const f=s.read(n,end);
        total.update(f.color).update(f.light);
        if(!selected||key==='flight'&&n>=s.stop)continue;
        const g=ref?ref.read(n):f;
        approved.update(g.color).update(g.light);
        if(ref)assert.ok(same(f,g),[m,key,seed,route,n].join(' '));
      }
    }
  }
  assert.equal(total.digest('hex'),'16ac24ca7194f62b9114d66832b4065f8c576e1af979b3bd0b5ed7e34ead3f9d');
  assert.equal(approved.digest('hex'),'ed2e7bb099fb0cdf230efbfa65ff6ae242e454be92881fb8cc2e26639539aaed');
});

for(const m of elements)for(const route of routes){
  test(m+' '+route+' shares the whole flight, contacts immediately, isolates glow and retains detached pieces',()=>{
    for(const seed of seeds)for(const signal of [7,18,undefined]){
      const s=projectileStudy(m,seed,route,signal),n=s.stop,ice=m==='ice';
      const read=(age,v,layer='all',end='hit')=>s.read(n+age,end,layer,v);
      const {x,y}=s.events.hit.contact;
      for(let i=0;i<n;i++){
        const f=s.read(i);
        assert.ok(same(f,s.read(i,'hit','all','second')));
        assert.ok(same(f,s.read(i,'cancel','all','second')));
      }
      const pre=energy(s.read(n-1));
      const initial=read(0,'second');
      assert.ok(initial.color[y*initial.w+x]>>>24);
      assert.ok(energy(initial)>pre);
      let done=false,firstCore=0,newCore=0;
      for(let a=0;a<s.length-n;a++){
        const f=read(a,'first'),g=read(a,'second');
        if(!visible(g))done=true;
        else assert.ok(!done);
        if(a<=3){
          const glow=read(a,'glow'),shape=read(a,'shape');
          assert.ok(equal(f.color,glow.color)&&equal(g.color,shape.color));
          assert.equal(equal(f.light,glow.light),a>=(ice?2:3));
          assert.equal(equal(g.light,shape.light),a>=(ice?2:3));
        }
        if(ice){
          if(a>=2&&a<=5){
            firstCore+=dense(read(a,'first','trail'));
            newCore+=dense(read(a,'second','trail'));
          }
          if(a>=2)assert.ok(same(read(a,'first','front'),read(a,'second','front')));
        }else if(a===5||a===9){
          assert.ok(energy(g)>energy(read(a-1,'second')));
        }
      }
      assert.ok(done&&same(initial,read(0,'second')));
      if(ice)assert.ok(newCore<firstCore);
      else{
        const seq=[0,1,2,3].map(a=>energy(read(a,'second','all','cancel')));
        assert.ok(seq[0]<pre&&seq[0]>seq[1]&&seq[1]>seq[2]&&seq[2]>0&&seq[3]===0);
        assert.ok(seq[1]>.15*pre);
        for(const layer of ['front','trail'])for(let a=0;a<=4;a++)
          assert.equal(visible(read(a,'second',layer,'cancel')),a<3);
      }
    }
  });
}
