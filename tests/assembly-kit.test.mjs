// The trial of taking three confirmed effects apart and putting them together again: tools/assembly-kit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MODULES} from '../tools/assembly-kit/kit/modules.js';
import {STAGES} from '../tools/assembly-kit/kit/stages.js';
import {RECIPES,CONFIRMED} from '../tools/assembly-kit/kit/recipes.js';
import {prepare,halvesOf,wholeOf} from '../tools/assembly-kit/kit/assemble.js';
import {halve} from '../tools/assembly-kit/sources.js';
import {createCatalogCueProject,createDefaultCue} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';

const kinds=Object.keys(RECIPES),drawings=Object.fromEntries(await Promise.all(kinds.map(async k=>[k,await import(new URL('../tools/assembly-kit/'+CONFIRMED[k].file,import.meta.url))])));
const planes=(a,b)=>['back','front'].flatMap(p=>['color','light'].map(c=>[p+' '+c,a[p][c],b[p][c]]));
const differing=(a,b)=>planes(a,b).reduce((n,[,x,y])=>{for(let i=0;i<x.length;i++)if(x[i]!==y[i])n++;return n;},0);

for(const k of kinds)test(k+': the usual assembly is the confirmed drawing, every frame and every cell',()=>{
  for(const seed of [1,4294967295]){
    const plan=prepare({...RECIPES[k],seed});assert.equal(plan.frames,STAGES[k].frames);
    for(let n=0;n<plan.frames;n++)assert.equal(differing(drawings[k].halves(n,seed),halvesOf(plan,n)),0,'seed '+seed+' F'+n);
  }
  // the scenes that are hardest to get right, with other seeds
  const hard={fireball:[29,43,44,45,47,50,53,70,130],rocket:[18,34,35,36,37,41,44,50,62,133],ground:[1,18,19,20,21,23,26,32,45,70]}[k];
  for(const seed of [0,7,53,125,2024,987654321]){const plan=prepare({...RECIPES[k],seed});for(const n of hard)assert.equal(differing(drawings[k].halves(n,seed),halvesOf(plan,n)),0,'seed '+seed+' F'+n);}
});

test('at the density of the studio it is the registered version',()=>{
  for(const k of kinds){
    const {effect,edition,keys,pose}=CONFIRMED[k],cue=createDefaultCue('pixelfx-moves-'+effect);assert.equal(cue.options.edition,edition);
    for(const seed of [1,53]){
      const project=createCatalogCueProject({...cue,options:{...cue.options,seed}},seed),compiled=compileProject(project),plan=prepare({...RECIPES[k],seed}),w=plan.stage.W/2,h=plan.stage.H/2;
      // the studio puts the same picture on a canvas of its own size; what is outside of it must be empty
      const {x,y}=project.provenance.renderOffset,[ox,oy]={fireball:[64,198],rocket:[178,198],ground:[152,168]}[k];
      for(const [n] of keys){
        const {frame}=renderProject(project,n/30+1e-6,{compiled}),own=halve(wholeOf(halvesOf(plan,n))),left=x+frame.w/2-ox,top=y+frame.h/2-oy;let cells=0,ink=0;
        for(let j=0,o=0;j<frame.h;j++)for(let i=0;i<frame.w;i++,o++){const q=i>=left&&i<left+w&&j>=top&&j<top+h?(j-top)*w+i-left:-1,c=q<0?0:own.color[q],l=q<0?0:own.light[q]&0xffffff;if(c!==frame.color[o]||l!==(frame.light[o]&0xffffff))cells++;if(c||l)ink++;}
        if(n===pose)assert.ok(ink>400,k+' F'+n);
        assert.equal(cells,0,k+' seed '+seed+' F'+n);
      }
    }
  }
});

test('a module that is taken out changes nothing but itself',()=>{
  const near=(M,W,H)=>{const o=new Uint8Array(M);for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++)if(M[y*W+x])for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)o[(y+j)*W+x+i]=1;return o;};
  for(const k of kinds){
    const full=prepare(RECIPES[k]),{W,H}=full.stage,frames={fireball:[14,29,44,53,100],rocket:[18,34,36,41,98],ground:[1,18,21,26,45]}[k],whole=frames.map(n=>halvesOf(full,n));
    for(const {id,module} of RECIPES[k].slots){
      const d={...RECIPES[k],slots:RECIPES[k].slots.map(s=>s.id===id?{...s,off:true}:s)},less=prepare(d),gone=prepare({...d,slots:d.slots.filter(s=>!s.off)}),alone=prepare(RECIPES[k],{only:id});
      frames.forEach((n,at)=>{
        const A=whole[at],B=halvesOf(less,n),C=halvesOf(alone,n);if(!at)assert.equal(differing(B,halvesOf(gone,n)),0,'off is the same as not there');
        const own=near(Uint8Array.from({length:W*H},(_,i)=>C.back.color[i]||C.front.color[i]||C.front.light[i]?1:0),W,H);let far=0;
        for(const [,a,b] of planes(A,B))for(let i=0;i<a.length;i++)if(a[i]!==b[i]&&!own[i])far++;
        // smoke of one sort is one cloud: where another puff was laid over it, a few cells of the seam are toned anew
        const cloud=(MODULES.get(module).materials[0]).startsWith('smoke.');
        assert.ok(far<=(cloud?40:0),k+' without '+module+' F'+n+' changes '+far+' cells elsewhere');
      });
    }
  }
});
