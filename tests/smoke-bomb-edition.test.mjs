import test from 'node:test';
import assert from 'node:assert/strict';
import {createBombSmoke,createSmokeMasses} from '../src/effects/material-parts/smoke-masses.js';
import {smooth} from '../upstream/src/core/index.js';
import {P} from '../upstream/src/core/sim.js';
import {catalog,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {createBundlePlayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {setEdition} from '../src/effects/material-parts/editions.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {effects,smokeCue} from '../tools/smoke-masses/drawings.js';
import {bundleOf,mean,same,smokeEditionTests} from './smoke-editions.mjs';

const {edition,seeds}=effects.bomb,source='explosions/smoke-bomb',TAU=Math.PI*2;
const start='const POP = 0.95,',draw='ps.draw(p, "back");',lobes='const on = lobes.filter((b) => b.on);';
const lobe='lobe(p, b.x, y, r, SM, SM, 0, 0, a, b.d, Math.min(2, shade + (k > 0.6 ? 1 : 0)), 1);\n    }';

smokeEditionTests('bomb',{
  fixture:'smoke-bomb-original.json',
  extra:0,sheet:150,
  palettes:[{},{seed:17},{seed:1234,palette:['#04140c','#0a2818','#144028','#206040','#348a5c','#58b884','#a0e8c0']}],
  otherOptions:[{canister:['#201008','#402010','#603018','#a05020','#e08040'],sparks:['#ffffff','#a0f0ff','#40a0ff','#2040c0']},
    {palette:['#200808','#401010','#602020','#803030','#a04848','#c06868','#e0a0a0']}],
  foreign:['pixelfx-small-explosion','extracted-small-explosion-sim-smoke','extracted-smoke-bomb-sim-dust'],
  refused:[['const POP = 0.95,','const POP = 0.9,'],[draw,'ps.draw(p, "front");'],[lobes,'const on = lobes.filter((b) => b.live);']],
  packaged(changed){
    const from=changed.indexOf('const bombSmoke=('),to=changed.indexOf(start);
    return (changed.slice(0,from)+changed.slice(to))
      .replace('const all = ps.list;\n      ps.list = bombSmoke.wisps(p, all, C);\n      '+draw+'\n      ps.list = all;',draw)
      .replace(lobes+'\n    const cloud = [];',lobes)
      .replace('cloud.push({ b, x: b.x, y, r, a, k, dark: shade });\n    }\n    bombSmoke.cloud(p, cloud, SM);',()=>lobe);
  },
  numbers(get,report){
    // The shading no longer runs one way on every lobe.
    for(const n of [60,90])assert.ok(get('new','lean',n)<get('original','lean',n)*.75,report);
    // Late, the smoke is torn instead of a cluster of round dots.
    for(const n of [101,113])assert.ok(get('new','torn',n)>get('original','torn',n)*1.6,report);
    assert.ok(get('tear','torn',101)<get('new','torn',101)*.65&&get('tear','pieces',113)<get('new','pieces',113)*.65,report);
    assert.ok(get('flow','torn',113)<get('new','torn',113)*.95&&get('flow','lean',60)>get('new','lean',60),report);
    assert.ok(get('size','lean',60)>get('new','lean',60),report);
  }
});

test('the smoke still covers the canister and the floor while it is thick',()=>{
  const ids=['pixels','sim-vapour'].map(key=>source+'#'+key),hidden=[[],[]];
  for(const seed of [...seeds,2,20,58])for(const [v,e] of [undefined,edition].entries()){
    const player=createBundlePlayer(bundleOf(ids,e?Object.fromEntries(ids.map(id=>[id,{edition:e}])):{},{seed}));
    for(let n=36;n<=90;n+=3){
      const f=player.render(n);
      let cells=0,lowest=-Infinity;
      f.color.forEach((c,i)=>{
        const x=i%f.w+f.ox,y=Math.floor(i/f.w)+f.oy,q=c>>>24;
        if(q>38)lowest=Math.max(lowest,y);
        cells+=q>=191&&x>=-25&&x<25&&y>=-45&&y<0;
      });
      if(n>=45)hidden[v].push(cells/2250);
      if(v)assert.ok(lowest>=-6,seed+' F'+n+' '+lowest);
    }
  }
  const [before,after]=hidden.map(mean);
  assert.ok(after>before-.03,before+' '+after);
});

test('the lobes differ in size, the front ones stay large, and small wisps are left as they were',()=>{
  let painted;
  const smoke=createBombSmoke((p,masses)=>{painted=masses;},smooth,TAU,P.VAPOUR);
  const lobes=Array.from({length:52},(_,i)=>({b:{wob:(i*.6180339)%1*TAU,d:i%2?-.6:.6,vx:i%3-1,kind:i%6%4,f:.1,age:.5},x:0,y:-20,r:16,a:1,k:.3,dark:0}));
  smoke.cloud(null,lobes,[0,1,2,3,4]);
  assert.equal(painted.length,52);
  const size=i=>painted[i].ry/16/(lobes[i].b.kind===0?.92:1),sizes=lobes.map((_,i)=>size(i));
  assert.ok(Math.min(...sizes)<.55&&Math.max(...sizes)>1.2,sizes.join(' '));
  lobes.forEach(({b},i)=>assert.ok(b.d>0||sizes[i]>=1.019,i+' '+sizes[i]));
  // They roll both ways, not all the same.
  assert.equal(new Set(painted.map(m=>m.spin)).size,2);
  const wisp=(k,size,delay=0)=>({k,size,delay,life:.5,max:1,seed:4.2,x:0,y:0});
  const list=[wisp(P.VAPOUR,5),wisp(P.VAPOUR,2),wisp(P.VAPOUR,5,1),wisp(P.SPARK,5)];
  assert.deepEqual(smoke.wisps(null,list,[0,1,2,3,4,5,6]),list.slice(1));
  assert.equal(painted.length,1);
});

test('the painter covers no more than its masses ask for and lets go of them from outside',()=>{
  const draw=createSmokeMasses();
  const paint=change=>{
    const cells=new Map();
    const p={each(x0,y0,x1,y1,visit){for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)visit(x,y,x,y);},blendPx(x,y,c,a){cells.set(x+','+y,{x,y,c,a});}};
    draw(p,[{x:0,y:0,rx:16,ry:16,spin:1,turn:.4,key:3,a:1,release:0,tones:[0xffffff,0xc0c0c0,0x808080,0x404040],swirl:1.6,...change}],{veil:.55,bias:.57});
    return [...cells.values()];
  };
  const whole=paint({}),loose=paint({release:.45}),faint=paint({a:.5}),far=cells=>Math.max(...cells.map(q=>Math.hypot(q.x,q.y)));
  assert.ok(whole.length>600&&whole.length<1100&&far(whole)<=16*1.3+1,whole.length+' '+far(whole));
  assert.ok(loose.length<whole.length*.8&&far(loose)<far(whole),loose.length+' '+far(loose));
  assert.ok(faint.every(q=>q.a<=.5)&&whole.every(q=>q.a<=1));
  // Lit from above and the left, whichever way it rolls.
  for(const spin of [-1,1])for(const turn of [0,1.6,3.2,4.8]){
    const cells=paint({spin,turn}),side=sign=>mean(cells.filter(q=>sign*(q.x+q.y*1.8)>12).map(q=>q.c&255));
    assert.ok(side(-1)>side(1)+40,[spin,turn,side(-1),side(1)].join(' '));
  }
  const cells=[];
  draw({each(){cells.push(1);}},[],{veil:.5,bias:.5});
  assert.equal(cells.length,0);
});

// The steps of the cloud are the second to the sixth colour. The effect fills a
// palette of fewer than seven colours up to seven, so a short one repeats too.
const colours=catalog.effects.find(e=>e.id===effects.bomb.kinds.whole).options.find(o=>o.key==='palette').default;
const repeat=(...groups)=>colours.map((c,i)=>colours[(groups.find(g=>g.includes(i+1))?.at(-1)??i+1)-1]);
const repeated={
  'fourth as fifth':repeat([4,5]),'third to fifth':repeat([3,4,5]),
  'second as third':repeat([2,3]),'third as fourth':repeat([3,4]),'fifth as sixth':repeat([5,6]),
  'two apart':repeat([3,6]),'the darkest as the lightest':repeat([2,6]),'two pairs':repeat([2,3],[5,6]),
  'outside the cloud':repeat([1,2],[6,7]),'all alike':repeat([1,2,3,4,5,6,7]),
  'two colours':['#30283e','#aea4c4'],'three colours':['#201838','#62567a','#d0c8e0'],'five colours':colours.slice(1,6)
};
const both=['pixels','sim-vapour'].map(key=>source+'#'+key),chosen=Object.fromEntries(both.map(id=>[id,{edition}]));
const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);

test('a palette that repeats a colour gives the complete effect and its layers the same steps',()=>{
  assert.equal(repeated['fourth as fifth'][3],'#62567a');
  for(const [name,palette] of Object.entries(repeated))for(const seed of name==='fourth as fifth'||name==='three colours'?[3,17,1234]:[3]){
    // Cells that differ in the original as well come from other parts.
    const differ=[undefined,edition].map(e=>{
      const layers=createBundlePlayer(bundleOf(parts,e?chosen:{},{seed,palette})),cue=smokeCue('bomb','whole',seed,e);
      cue.options.palette=[...palette];
      const project=createCatalogCueProject(cue,1),compiled=compileProject(project);
      return n=>{
        const a=layers.render(n),b=renderProject(project,n/30,{compiled,planesOnly:true}).frame,found=[];
        a.color.forEach((c,i)=>{
          const x=i%a.w+a.ox+b.w/2,y=Math.floor(i/a.w)+a.oy+b.h/2;
          if(x>=0&&y>=0&&x<b.w&&y<b.h&&c!==b.color[y*b.w+x])found.push(x+','+y);
        });
        return found;
      };
    });
    for(const n of [36,60,89,95,108,113,135]){
      const [before,after]=differ.map(read=>read(n));
      assert.deepEqual(after,before,[name,seed,'F'+n,before.length,after.length].join(' '));
      if(n===89||n===95)assert.equal(after.length,0,name+' F'+n);
    }
  }
});

test('with a repeated colour each layer is chosen, saved, reopened and taken back on its own',()=>{
  const frames=[60,89,113],read=bundle=>{const player=createBundlePlayer(bundle);return frames.map(n=>player.render(n).color.slice());};
  const equal=(a,b)=>a.every((f,i)=>same(f,b[i]));
  for(const palette of [repeated['fourth as fifth'],repeated['third to fifth'],repeated['two colours']]){
    const plain=normalizeBundle(bundleOf(both,{},{seed:3,palette})),before=read(plain),seen=[];
    assert.deepEqual(plain.options.palette,palette);
    for(const wanted of [[both[0]],[both[1]],both]){
      const bundle=structuredClone(plain);
      for(const layer of bundle.layers)if(wanted.includes(layer.id))setEdition(layer,edition);
      const now=read(bundle),reopened=normalizeBundle(JSON.parse(JSON.stringify(bundle)));
      assert.deepEqual(reopened,bundle);
      assert.ok(!equal(now,before)&&equal(read(reopened),now)&&seen.every(other=>!equal(other,now)));
      seen.push(now);

      const document=placeMaterialBundle(createEasyDocument(),bundle,{type:'new'}).document,again=parseGuidedDocument(serializeGuidedDocument(document));
      assert.deepEqual(again,document);
      const cues=again.cues.filter(c=>c.effect.startsWith('extracted-smoke-bomb-'));
      assert.deepEqual(cues.map(c=>c.options.edition??''),both.map(id=>wanted.includes(id)?edition:''));
      for(const cue of cues)assert.deepEqual(cue.options.palette,palette);

      for(const layer of bundle.layers)setEdition(layer,'');
      assert.deepEqual(bundle,plain);
      assert.ok(equal(read(bundle),before));
    }
    // The complete effect keeps the repeated colour as well, with and without the version.
    const document=createEasyDocument(),cue=smokeCue('bomb','whole',3,edition),bare=smokeCue('bomb','whole',3);
    cue.phase=bare.phase=document.cues[0].phase;
    cue.options.palette=[...palette];bare.options.palette=[...palette];
    document.cues=[cue];
    const again=parseGuidedDocument(serializeGuidedDocument(document));
    assert.deepEqual(again.cues[0].options,cue.options);
    setEdition(again.cues[0].options,'');
    assert.deepEqual(again.cues[0].options,bare.options);
  }
});
