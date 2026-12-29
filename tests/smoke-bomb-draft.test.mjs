// The second confirmed version of the smoke bomb.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBombSmoke} from '../src/effects/material-parts/smoke-masses.js';
import {createBombDraft} from '../src/effects/material-parts/smoke-drafts.js';
import {smooth} from '../upstream/src/core/index.js';
import {P} from '../upstream/src/core/sim.js';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer} from '../src/effects/material-parts/bundle.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {canister,effects,ground,smokeCue,smokeDrawing} from '../tools/smoke-masses/drawings.js';
import {bundleOf,mean,same,smokeEditionTests} from './smoke-editions.mjs';

const [edition,second]=effects.bomb.editions,source='explosions/smoke-bomb',TAU=Math.PI*2;
const start='const POP = 0.95,',draw='ps.draw(p, "back");',lobes='const on = lobes.filter((b) => b.on);';
const lobe='lobe(p, b.x, y, r, SM, SM, 0, 0, a, b.d, Math.min(2, shade + (k > 0.6 ? 1 : 0)), 1);\n    }';

smokeEditionTests('bomb',{
  edition:second,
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
  }
});

test('the canister stays hidden about as long as in the original, and the floor keeps its smoke',()=>{
  // The seeds of the diagnosis and twelve others.
  const found=[[],[],[]],floor=[[],[],[]];
  for(const seed of [3,17,52,53,73,79,1,2,5,9,20,31,44,58,62,75,81,94])for(const [v,e] of [undefined,edition,second].entries()){
    const drawing=smokeDrawing('bomb','whole',seed,e),shown=canister(drawing);
    let n=60;
    while(n<120&&shown(n)<.5)n++;
    found[v].push(n);
    for(const at of [86,96])floor[v].push(ground(drawing,drawing.read(at),6).cells);
  }
  const early=found.slice(1).map(list=>list.filter((n,i)=>n<found[0][i]-6).length),report=JSON.stringify({found,early,floor:floor.map(mean)});
  assert.ok(early[0]>=8&&early[1]<=2,report);
  assert.ok(Math.abs(mean(found[2])-mean(found[0]))<6,report);
  assert.ok(mean(floor[1])<mean(floor[0])*.6&&mean(floor[2])>mean(floor[0])*.9&&mean(floor[2])<mean(floor[0])*1.5,report);
});

test('a lobe that comes late fades in, and the ones of the burst do not',()=>{
  const painted=[];
  const painter=(p,masses)=>{painted.push(masses);};
  const list=t0=>[.02,.1,.3].map(age=>({b:{wob:1,d:.6,vx:1,kind:3,f:.1,age,t0},x:0,y:-30,r:12,a:1,k:0,dark:0}));
  const alpha=(create,t0)=>{
    painted.length=0;
    create(painter).cloud(null,list(t0),[0,1,2,3,4]);
    return painted[0].filter(m=>m.y<-12).map(m=>+m.a.toFixed(3));
  };
  const later=p=>createBombDraft(createBombSmoke,p,smooth,TAU,P.VAPOUR),first=p=>createBombSmoke(p,smooth,TAU,P.VAPOUR);
  assert.deepEqual(alpha(later,1),alpha(first,1));
  const [a,b,c]=alpha(later,1.9);
  assert.ok(a<.2&&b>a&&b<.7&&c===1,[a,b,c].join(' '));
});

test('the wisps and everything the first version takes from the original stay the same',()=>{
  const vapour=[edition,second].map(e=>smokeDrawing('bomb','vapour',17,e));
  for(let n=0;n<150;n+=5)assert.ok(same(...vapour.map(d=>d.read(n).color)),'F'+n);
  // The later versions sit beside the first functions. All are saved as text.
  const text=readFileSync(new URL('../src/effects/material-parts/smoke-drafts.js',import.meta.url),'utf8');
  assert.ok(!/^import /m.test(text)&&!/\bseed\s*===/.test(text));
});

test('a palette that repeats a colour gives the complete effect and its layers the same steps',()=>{
  const both=['pixels','sim-vapour'].map(key=>source+'#'+key),chosen=Object.fromEntries(both.map(id=>[id,{edition:second}]));
  const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
  const palettes=[['#0e0b14','#1e1828','#30283e','#62567a','#62567a','#867a9e','#aea4c4'],['#0e0b14','#1e1828','#62567a','#62567a','#62567a','#867a9e','#aea4c4'],
    ['#30283e','#aea4c4'],['#201838','#62567a','#d0c8e0'],Array(7).fill('#62567a')];
  for(const palette of palettes)for(const seed of [3,1234]){
    const differ=[undefined,second].map(e=>{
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
    for(const n of [45,60,89,95,108,135]){
      const [before,after]=differ.map(read=>read(n));
      assert.deepEqual(after,before,[palette.join(),seed,'F'+n].join(' '));
    }
  }
});
