import test from 'node:test';
import assert from 'node:assert/strict';
import {materialCatalog,getMaterial} from '../src/effects/material-parts/catalog.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {createBundlePlayer,newBundle} from '../src/effects/material-parts/bundle.js';
import {repairProfiles} from '../src/effects/material-parts/line-repairs.js';
import {contours} from '../src/effects/material-parts/contour-quality.js';
import {qualityVersion} from '../src/effects/material-parts/quality.js';

const rune='arcane/rune-circle#line',orb='arcane/arcane-orb#ring',heal='holy/heal#hoop';
function player(id,strength,whole=false,options={}){
  const part=getMaterial(id);
  const parts=whole?materialCatalog.filter(p=>p.source===part.source):[part];
  const layers=parts.map(p=>({id:p.id,hidden:whole==='solo'&&p.id!==id,delay:0,
    ...(p.id===id&&strength?{quality:{version:qualityVersion,strength}}:{})}));
  return createBundlePlayer({...newBundle(),timing:'original',options,layers});
}
function inBounds(i,w,[l,t,r,b]){
  return i%w>=l&&i%w<r&&i>=t*w&&i<b*w;
}

test('the rune square stays centred for the full turn and no cell moves more than one step',()=>{
  const old=player(rune),half=player(rune,50),fixed=player(rune,100);
  const {bounds}=getMaterial(rune);
  let mismatches=0;
  for(let t=0;t<old.frames;t++){
    const {w,ox,oy,color,light}=old.render(t),mid=half.render(t),out=fixed.render(t);
    assert.deepEqual(out.light,light);
    if(t===0)assert.deepEqual(out.color,color);
    for(let i=0;i<color.length;i++){
      const a=color[i],b=out.color[i];
      if(!a&&!b){assert.equal(mid.color[i],0);continue;}
      const j=(-1-2*oy-Math.floor(i/w))*w+(-1-2*ox-i%w);
      if(a&&!color[j])mismatches++;
      if(b){
        assert.ok(out.color[j],t+' asymmetric cell '+i);
        assert.ok(inBounds(i,w,bounds));
      }
      if(a===b)assert.equal(mid.color[i],a);
      else{
        const other=a?out.color:color;
        assert.ok([-1,0,1].some(x=>[-1,0,1].some(y=>other[i+x+y*w])));
        assert.ok(mid.color[i]>>>24);
      }
    }
  }
  assert.ok(mismatches>0);
});

test('only missed samples on the native curves gain faint color, with the original lights and solid pixels intact',()=>{
  for(const id of [orb,heal]){
    const {source,key,first,last,bounds}=getMaterial(id);
    // Record curve locations before the painter dithers them. Bead trails and the
    // lower edge of the healing band are deliberately absent from this mask.
    const samples=new Map();
    const native=createPart(source,key,{stylePass(p,pass){
      if(pass!==key)return;
      const {dot}=p;
      p.dot=(x,y,c,a)=>{
        if(id===orb?(a===.4||a===.7):(p.layer==='back'&&a===.8)){
          const i=(p.cellY(x,y)-p.oy)*p.w+p.cellX(x,y)-p.ox;
          if(!samples.has(i))samples.set(i,c&0xffffff);
        }
        dot.call(p,x,y,c,a);
      };
    }});
    const old=player(id),low=player(id,1),half=player(id,50),full=player(id,100);
    let added=0;
    for(let t=0;t<=last;t++){
      samples.clear();
      if(t)native.update(1/30);
      native.draw(materialFrame(source));
      const a=old.render(t),b=full.render(t),mid=half.render(t),min=low.render(t);
      assert.deepEqual(a.light,b.light);
      for(let i=0;i<a.color.length;i++){
        if(a.color[i]||!samples.has(i)){
          assert.equal(b.color[i],a.color[i]);
          assert.equal(mid.color[i],a.color[i]);
          continue;
        }
        assert.ok(t>=first&&inBounds(i,a.w,bounds));
        assert.equal(b.color[i]&0xffffff,samples.get(i));
        assert.equal(min.color[i]>>>24,1);
        assert.ok((mid.color[i]>>>24)>1&&(mid.color[i]>>>24)<(b.color[i]>>>24));
        assert.ok((b.color[i]>>>24)<=102);
        added++;
      }
    }
    assert.ok(added>0,id);
  }
});

test('full effects keep their glow and occlusion, including a custom palette and reverse scrubbing',()=>{
  assert.deepEqual([...repairProfiles.keys()].sort(),[rune,orb,heal,'arcane/magic-circle-cast#line',...contours.keys()].sort());
  for(const id of [rune,orb,heal]){
    const opts={seed:73,palette:['#29345e','#36d0cf','#fff1a6']};
    const old=player(id,0,true,opts),fixed=player(id,100,true,opts);
    const solo=player(id,0,'solo',opts),repaired=player(id,100,'solo',opts);
    const {poster}=getMaterial(id);
    let saved;
    for(let t=0;t<old.frames;t++){
      const a=old.render(t),b=fixed.render(t);
      assert.deepEqual(a.light,b.light);
      if(id!==rune){
        // The native translucent orb can show the repaired curve behind it.
        // Every changed cell must be a gap, never an opaque foreground cell.
        const before=solo.render(t),after=repaired.render(t);
        for(let i=0;i<a.color.length;i++)if(a.color[i]!==b.color[i]){
          assert.ok((a.color[i]>>>24)<255);
          assert.ok(!before.color[i]&&after.color[i]);
        }
      }
      if(t===poster){
        assert.notDeepEqual(a.color,b.color);
        saved=b.color.slice();
      }
    }
    assert.deepEqual(fixed.render(poster).color,saved);
  }
});
