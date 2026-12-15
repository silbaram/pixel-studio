import test from 'node:test';
import assert from 'node:assert/strict';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {partRenderBounds} from '../src/effects/material-parts/render-bounds.js';
import {createBundlePlayer,newBundle} from '../src/effects/material-parts/bundle.js';
import {qualityVersion,qualityDescription} from '../src/effects/material-parts/quality.js';
import {contours,bridge} from '../src/effects/material-parts/contour-quality.js';
import {clearFrame} from '../upstream/src/core/fx.js';
import {Painter} from '../upstream/src/core/painter.js';

const star='arcane/magic-circle-cast#line';
function layer(id,strength=0,delay=0){
  const row={id,delay,hidden:false};
  if(strength)row.quality={version:qualityVersion,strength};
  return row;
}
const player=(...layers)=>createBundlePlayer({...newBundle(),timing:'original',layers});

test('every filled cell belongs to a sampled gap and stays within the active silhouette',()=>{
  assert.equal(contours.size,126);
  for(const [id,rule] of contours){
    const p=getMaterial(id),box=partRenderBounds(p);
    const [l,top,r,bottom]=p.bounds.map((v,i)=>v+box.origin[i%2]-p.origin[i%2]);
    const native=materialFrame(p.source,box),{color,w}=native;
    const samples=new Map();
    const fx=createPart(p.source,p.key,{stylePass(view,key){
      if(key!==p.key)return;
      const {put}=view;
      view.put=(x,y,c,a=1)=>{
        if(c&&a>=.4&&a<1){
          const i=(y-view.oy)*w+x-view.ox;
          if(!samples.has(i))samples.set(i,new Set());
          samples.get(i).add(c&0xffffff);
        }
        put.call(view,x,y,c,a);
      };
    }});
    const half=player(layer(id,50)),full=player(layer(id,100));
    let changed=0;
    for(let t=0;t<full.frames;t++){
      samples.clear();
      if(t)fx.update(1/30);
      fx.draw(clearFrame(native));
      const out=full.render(t),mid=half.render(t);
      assert.deepEqual(native.light,out.light,id);
      let added=0;
      for(let i=0;i<color.length;i++){
        if(color[i]===out.color[i]){
          if(mid.color[i]!==color[i])assert.fail(id+' midpoint changed outside correction');
          continue;
        }
        const rgb=out.color[i]&0xffffff,alpha=out.color[i]>>>24;
        assert.equal(color[i],0,id);
        assert.ok(t>=p.first&&t<=p.last&&i%w>=l&&i%w<r&&i>=top*w&&i<bottom*w,id);
        assert.ok(samples.get(i)?.has(rgb),id+' unsampled '+t);
        assert.ok(alpha>0&&alpha<=111&&Math.abs((mid.color[i]>>>24)*2-alpha)<=1,id);
        const pair=d=>color[i-d]>>>24&&color[i+d]>>>24;
        assert.ok(rule.kind==='fragment'?pair(1)&&pair(w):pair(1)||pair(w)||pair(w-1)||pair(w+1),id);
        added++;
      }
      if(added)changed++;
      if(t===rule.frame)assert.ok(added,id+' comparison');
    }
    assert.ok(changed>=2,id);
  }
});

test('the two central triangles meet symmetrically, without moving ticks, changing light or expanding the canvas',()=>{
  const a=player(layer(star)),b=player(layer(star,100));
  let before=0;
  for(let t=0;t<a.frames;t++){
    const old=a.render(t),out=b.render(t),{w,ox,oy,color}=out;
    assert.deepEqual(old.light,out.light);
    for(let i=0;i<color.length;i++)if(old.color[i]||color[i]){
      const x=i%w+ox,y=Math.floor(i/w)+oy;
      if(x< -21||x>=21||y< -8||y>=8)assert.equal(old.color[i],color[i]);
      else if(t>=27&&t<=90){
        const j=(-1-y-oy)*w-1-x-ox;
        if(old.color[i]&&!old.color[j])before++;
        assert.equal(Boolean(color[i]),Boolean(color[j]));
      }
      if(old.color[i]!==color[i]){
        const other=old.color[i]?color:old.color;
        assert.ok([-1,0,1].some(dx=>[-1,0,1].some(dy=>other[i+dx+w*dy])));
      }
    }
  }
  assert.ok(before>0);
});

test('isolated points, authored breaks and unrelated foreground layers cannot become bridge endpoints',()=>{
  const f=materialFrame('holy/halo'),p=new Painter(f);
  const c=0xffaaccff;
  const finish=bridge(p,{kind:'trail'},1);
  // (0,-1) is a skipped Bayer sample at .6.
  p.put(-1,-1,c);
  p.put(0,-1,c,.6);
  new Painter(f).put(1,-1,c);
  p.put(-1,-2,c);
  p.put(1,-2,c);
  finish();
  assert.equal(p.get(0,-1),0);
  assert.equal(p.get(0,-2),0);
});

test('a mixed 16-layer bundle isolates settings by part across delays, hides, reverse seeks and restoration',()=>{
  const ids=['arcane/magic-circle-cast','impacts/ground-slam','holy/smite','melee/heavy-cleave','arcane/arcane-missiles','water/wave-crash']
    .flatMap(source=>materialCatalog.filter(p=>p.source===source&&qualityDescription(p.id)&&p.id!=='melee/heavy-cleave#pixels').map(p=>p.id));
  assert.equal(ids.length,16);
  const layers=ids.map((id,i)=>layer(id,i%2?68:100,i<4?0:5));
  const plain=layers.map(l=>layer(l.id,0,l.delay));
  const a=player(...plain),b=player(...layers);
  let count=0;
  for(const t of [0,4,13,28,51,89,b.frames-1,28,0]){
    const old=a.render(t),out=b.render(t);
    assert.deepEqual(old.light,out.light);
    if(out.color.some((v,i)=>v!==old.color[i]))count++;
    assert.deepEqual(out,player(...layers).render(t));
  }
  assert.ok(count>0);
  assert.deepEqual(player(...layers.map(l=>({...l,hidden:true}))).render(28).color.some(Boolean),false);
  for(const l of layers)delete l.quality;
  assert.deepEqual(player(...layers).render(28),a.render(28));
});
