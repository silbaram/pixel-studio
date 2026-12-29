// The dust, vapour and smoke of the originals: circles that swell and thin. They are no shared material of their own, for whoever wants them has them already:
// as a piece of the effect they come from, and with every number open as the grain of a particle layer. Both must stay what they are said to be.
import test from 'node:test';
import assert from 'node:assert/strict';
import {quick} from '../src/effects/material-parts/quick-painter.js';
import {Painter} from '../upstream/src/core/painter.js';
import {P,Particles} from '../upstream/src/core/sim.js';
import {smokePuff} from '../upstream/src/fx/fire/_lib.js';
import {puff} from '../upstream/src/fx/lightning/_lib.js';

// The pieces take the painter's own ways of drawing when they are loaded, so the circle has to be watched before that: while `discs` is a list, one is noted and not drawn.
let discs=null;
for(const painter of [Painter.prototype,quick]){const disc=painter.disc;painter.disc=function(x,y,r,color,a){if(discs)discs.push([r,a]);else disc.call(this,x,y,r,color,a);};}
const load=paths=>Promise.all(paths.map(path=>import('../'+path)));
const [{createCatalogCueProject,createDefaultCue},{compileProject,fx,renderProject},{getMaterial},{partEffectId},{nativeSource},{materialCards,searchCards},{particleKindLabels,queryParticleCatalog}]=await load(['src/core/guided-authoring.js','src/core/runtime.js','src/effects/material-parts/catalog.js',
  'src/effects/material-parts/stage.js','src/effects/particle-lab-data.js','studio/materials/material-cards.js','studio/particles/particles-catalog.js']);

const KIND={먼지:'dust',증기:'vapour',연기:'smoke'},told=materialCards.flatMap(c=>c.shapes.map(s=>[s,s.note?.match(/^원 .* 입자 모양을 「(.*)」로 고르면/)?.[1]])).filter(([,kind])=>kind);

test('a grain of a particle layer is the circle of the finished effects',()=>{
  const Own=new Function('fx',nativeSource+';return {Particles};')(fx).Particles,W=72,mid=W/2;
  const canvas=()=>new Painter({w:W,h:W,ox:0,oy:0,color:new Uint32Array(W*W),light:new Uint32Array(W*W)});
  let state=7;const roll=()=>(state=(state*1103515245+12345)&0x7fffffff)/0x7fffffff;
  for(const kind of ['DUST','VAPOUR','SMOKE'])for(let n=0;n<250;n++){
    const x=mid+roll()*20-10,y=mid+roll()*20-10,life=roll()*.999+.0005,size=.3+roll()*9,col=kind==='SMOKE'&&n%2?0:(0xff000000|Math.floor(roll()*0xffffff))>>>0;
    const grain={k:P[kind],x,y,vx:0,vy:0,life,max:1,col,size,seed:0,delay:0,flag:0},a=canvas(),b=canvas(),one=new Particles({seed:1}),other=new Own({seed:1}),s=size/2;
    one.list=[grain];one.draw(a);
    // a particle layer paints every grain with the size 2 and scales it round its middle
    other.list=[{...grain,size:2}];other.draw({disc:(X,Y,r,c,k=1)=>b.disc(x+(X-x)*s,y+(Y-y)*s,r*s,c,k),glow(){}});
    assert.deepEqual(b.C,a.C,kind+' '+n);
    // the fires and the coils have the smoke once more, as a function of their own
    if(kind==='SMOKE')for(const draw of [p=>smokePuff(p,x,y,life,size,col),...col?[p=>puff(p,x,y,size,1-life,col)]:[]]){const c=canvas();draw(c);assert.deepEqual(c.C,a.C,kind+' '+n);}
  }
});

test('the pieces that are said to be such circles hold nothing else',t=>{
  t.after(()=>{discs=null;});
  assert.deepEqual(Object.keys(KIND).map(kind=>told.filter(([,k])=>k===kind).length),[35,11,9]);
  // without its circles nothing is left of such a piece, and how dense and how large they were tells which grain it was
  for(const [shape,kind] of told){
    assert.equal(particleKindLabels[KIND[kind]],kind,shape.id);
    const project=createCatalogCueProject(createDefaultCue(partEffectId(getMaterial(shape.id))),1),compiled=compileProject(project),frames=Math.round(project.duration*30);
    discs=[];for(let i=0;i<8;i++){
      const {frame}=renderProject(project,(Math.floor((i+.5)*frames/8)+.5)/30,{compiled,planesOnly:true});
      assert.ok(shape.part.key==='smoke-puff'||frame.color.every(c=>!c),shape.id+' '+i);
    }
    // the smoke of the fires is laid cell by cell, and the piece is that function: it is compared above
    if(shape.part.key==='smoke-puff'){assert.equal(discs.length,0,shape.id);continue;}
    const densest=Math.max(...discs.map(d=>d[1])),cores=discs.filter(([r],i)=>i&&Math.abs(r/discs[i-1][0]-.74)<1e-9).length;
    assert.ok(discs.length,shape.id);assert.equal(cores>0,kind==='연기',shape.id);
    if(kind!=='연기')assert.ok(kind==='먼지'?densest>.45&&densest<=.7:densest<=.45,shape.id+' '+densest);
    // the larger smoke is denser than any grain of a particle layer, so that one is not said to be the same
    else assert.equal(densest<=.58*.62,shape.note.includes('같은 연기'),shape.id+' '+densest);
  }
});

test('they are found by what people call them, and the name of a card leads to its grain',()=>{
  for(const word of ['스팀','입김','김'])assert.ok(searchCards({search:word}).some(r=>r.card.id==='vapour'),word);
  for(const [word,kind] of [['수증기','vapour'],['스팀','vapour'],['흙먼지','dust'],['연기','smoke']]){
    const found=queryParticleCatalog({search:word,category:'materials'});assert.deepEqual(found.map(p=>p.kind),[kind],word);
  }
});

test('the six pieces that were redrawn say where the circle of the finished effect is to be had', () => {
  const said=materialCards.flatMap(c=>c.shapes).map(s=>[s.id,s.note?.match(/^새로 그린 조각입니다\. .* 입자 모양을 「(.*)」로 고르면/)?.[1]]).filter(([,kind])=>kind);
  assert.deepEqual(Object.fromEntries(said),{'impacts/heavy-landing#sim-dust':'먼지','explosions/smoke-bomb#sim-vapour':'증기','explosions/barrel-explosion#sim-smoke':'연기','explosions/big-explosion#smoke':'연기','explosions/small-explosion#sim-smoke':'연기','fire/meteor#sim-smoke':'연기'});
  assert.ok(said.every(([,kind])=>KIND[kind]));
});
