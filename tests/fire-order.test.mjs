// When the new fire is drawn. A complete effect draws it where the original comes to its
// fire. A layer has no such place of its own: it is drawn while the original runs. The
// first drawings of the meteor and the breath waited there for the first cell that the
// original leaves. The last puffs of the meteor leave none, so the layer lacked the fire
// that the complete effect still had, and a tongue of the breath could come before it. No
// seed is treated on its own. These are the ones in which it was seen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileGuidedDocument,createCatalogCueProject,createGuidedCue} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {createBundlePlayer} from '../src/effects/material-parts/bundle.js';
import {setEdition} from '../src/effects/material-parts/editions.js';
import {catalogSheetSettings} from '../studio/export/cue-ready.js';
import {effects,fireBundle,fireDrawing,forms,pairDocument} from '../tools/fire-batch/drawings.js';
import {fireDocument} from '../tools/fire-batch/review.js';

const copy=(d,f)=>({x:d.x,y:d.y,w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
// A cell of a drawing, counted from where the effect stands.
const cell=(d,x,y,plane='color')=>{const u=x+d.x,v=y+d.y;return u>=0&&v>=0&&u<d.w&&v<d.h?d[plane][v*d.w+u]:0;};
const seen=(name,kind,seed,form)=>{const d=fireDrawing(name,kind,seed,form);return n=>copy(d,d.read(n));};
// Seed, frame and how many cells of the fire were missing in the layer.
const last=[[40,55,5],[43,55,5],[53,54,3],[55,57,12],[61,58,3],[69,53,2],[70,57,23],[74,53,4]];
// The cells the new fire changes in the complete effect, and what the others show there.
const changed=(a,b)=>{const all=[];b.color.forEach((c,i)=>{if(c!==a.color[i])all.push([i%b.w-b.x,Math.floor(i/b.w)-b.y,c]);});return all;};

for(const [name,label] of [['meteor','원본 연기'],['meteor-smoke','새 연기']])test('the layer of the meteor has its last fire when the complete effect has it, '+label,()=>{
  for(const [seed,frame,missing] of last){
    const [w0,w1]=forms.map(form=>seen(name,'whole',seed,form)),[l0,l1]=forms.map(form=>seen(name,'smoke',seed,form));
    let there=0;
    for(let n=43;n<=62;n++){
      const cells=changed(w0(n),w1(n)),[a,b]=[l0(n),l1(n)];
      // The new fire of the complete effect lies where the layer has one, the old or the new.
      const out=cells.filter(([x,y])=>!(cell(a,x,y)>>>24)&&!(cell(b,x,y)>>>24));
      assert.equal(out.length,0,[name,seed,'F'+n,out.length,out.slice(0,3)].join(' '));
      if(n===frame)there=cells.filter(([x,y])=>!(cell(a,x,y)>>>24)&&cell(b,x,y)>>>24===255).length;
    }
    // In that frame the original leaves nothing there, so this is the fire that was missing.
    assert.ok(there>=missing,[name,seed,frame,there].join(' '));
  }
});

test('what the smoke and the fire of the meteor show as two layers is what each shows alone, at 30 a second',()=>{
  // The picture of the editor and of its file for the whole canvas, which has 30 frames a
  // second. The sheet of the complete effect as a selected layer has 24 and no such frame.
  for(const [seed,frame,missing] of [[53,54,3],[70,57,23]])for(const form of ['fire','both']){
    const {recipe,scenario}=compileGuidedDocument(pairDocument('meteor-smoke',seed,form)),show=prepareRecipePreview(recipe);
    const {x,y}=scenario.events[0].event,options={...recipe.preview,pass:'composite',background:'#101722'};
    const fire=seen('meteor-smoke','smoke',seed,'candidate'),old=seen('meteor-smoke','smoke',seed,'original');
    for(const n of [frame-1,frame,frame+1]){
      const f=fire(n),picture=show(scenario.id,n/30,options),shown=new Uint32Array(picture.rgba.buffer,picture.rgba.byteOffset,picture.rgba.length>>2),was=old(n);
      let all=0,fresh=0;
      f.color.forEach((c,i)=>{
        if(c>>>24<255)return;
        const u=i%f.w-f.x,v=Math.floor(i/f.w)-f.y;
        all++;fresh+=!(cell(was,u,v)>>>24);
        assert.equal(shown[(v+y)*picture.width+u+x],c,[seed,form,'F'+n,u,v].join(' '));
      });
      if(n===frame)assert.ok(all>=missing&&fresh>=missing,[seed,form,'F'+n,all,fresh].join(' '));
    }
    assert.equal(recipe.assets[0].project.fps,30);
  }
});

test('every layer of the meteor in one run is the complete effect, but for what was so before',()=>{
  for(const name of ['meteor','meteor-smoke'])for(const [seed,frame] of [[53,54],[55,57],[70,57]]){
    const {source,smoke}=effects[name],players=forms.map(form=>{
      const bundle=fireBundle(name,seed,form);
      if(smoke)setEdition(bundle.layers.find(l=>l.id===source+'#'+smoke.layer),smoke.edition);
      return createBundlePlayer(bundle);
    }),wholes=forms.map(form=>seen(name,'whole',seed,form));
    for(let n=frame-3;n<=frame+3;n++){
      const [old,now]=players.map((player,i)=>{
        const b=player.render(n),f=wholes[i](n),apart=new Set();
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          const at=[x+b.ox,y+b.oy];
          if(cell(f,...at)!==b.color[y*b.w+x]||cell(f,...at,'light')!==b.light[y*b.w+x])apart.add(at.join());
        }
        return apart;
      });
      assert.deepEqual([...now].filter(at=>!old.has(at)),[],[name,seed,'F'+n].join(' '));
    }
  }
});

test('the ring of dust, the fires on the floor, the far side and the light of the meteor stay',()=>{
  // They come from the original, on their way to a frame that has no fire of its own.
  for(const [seed,frame] of last){
    const [a,b]=forms.map(form=>seen('meteor','smoke',seed,form));
    for(const n of [frame-1,frame,frame+1]){
      const [f,g]=[a(n),b(n)];
      assert.deepEqual(g.light,f.light,seed+' F'+n);
      // Close to the floor nothing but the little fires is left, and they are the same.
      for(let y=-3;y<=6;y++)for(let x=-f.x;x<f.w-f.x;x++)assert.equal(cell(g,x,y),cell(f,x,y),[seed,'F'+n,x,y].join(' '));
    }
  }
  for(const seed of [9,53,70]){
    const [a,b]=forms.map(form=>seen('meteor','smoke',seed,form));
    let ring=0;
    for(let n=19;n<34;n++){
      const [f,g]=[a(n),b(n)];
      // Out where no fire gets, the ring is all there is.
      for(let y=-3;y<=20;y++)for(let x=-f.x;x<f.w-f.x;x++)if(Math.abs(x)>72){ring+=cell(f,x,y)>>>24>0;assert.equal(cell(g,x,y),cell(f,x,y),[seed,'F'+n,x,y].join(' '));}
    }
    assert.ok(ring>200,seed+' '+ring);
  }
});

test('the breath has its fire under every tongue, with the smoke of the original and the new one',()=>{
  const kinds={'원본':[undefined,undefined,undefined],'새 불':['forked-breath',undefined,'forked-breath'],'새 불과 새 연기':['forked-breath','trailing-smoke','forked-breath-smoke']};
  for(const seed of [6,17,53,12,2,70])for(const [kind,[fire,smoke,both]] of Object.entries(kinds)){
    const {source,kinds:{whole}}=effects.breath,bundle=fireBundle('breath',seed,'original');
    for(const [layer,version] of [['fire-puff',fire],['smoke-puff',smoke]])if(version)setEdition(bundle.layers.find(l=>l.id===source+'#'+layer),version);
    const player=createBundlePlayer(bundle),cue=createGuidedCue(whole);
    cue.options.seed=seed;
    setEdition(cue.options,both);
    const project=createCatalogCueProject(cue,5),compiled=compileProject(project),{x,y}=fireDrawing('breath','whole',seed,'original');
    // All of it and not only the fire: what is cut off at the right in some seeds, like the
    // smoke of seed 53 from F29 to F37, is cut off in both and belongs to the original.
    for(let n=0;n<45;n++){
      const f={x,y,...renderProject(project,n/30,{compiled,planesOnly:true}).frame},b=player.render(n);
      let color=0,light=0;
      for(let v=0;v<b.h;v++)for(let u=0;u<b.w;u++){
        const at=[u+b.ox,v+b.oy];
        if(at[0]+x<0||at[1]+y<0||at[0]+x>=f.w||at[1]+y>=f.h)continue;
        color+=cell(f,...at)!==b.color[v*b.w+u];light+=cell(f,...at,'light')!==b.light[v*b.w+u];
      }
      assert.deepEqual([color,light],[0,0],[kind,seed,'F'+n].join(' '));
    }
  }
});

test('the sheet of the whole canvas, 30 a second, has it as a layer, as two layers and as the complete effect',async()=>{
  for(const [seed,frame,missing] of [[53,54,3],[70,57,23]]){
    const documents=[fireDocument('meteor','smoke',seed,'candidate'),pairDocument('meteor-smoke',seed,'both'),fireDocument('meteor-smoke','whole',seed,'candidate'),
      fireDocument('meteor-smoke','whole',seed,'original')];
    const [layer,pair,whole,before]=await Promise.all(documents.map(async doc=>{
      const compiled=compileGuidedDocument(doc),{width,rgba,metadata}=await buildStageAtlas(compiled),{pivot}=metadata.meta.vfx,cells=new Uint32Array(rgba.buffer,rgba.byteOffset,rgba.length>>2);
      assert.deepEqual([metadata.frames.length,metadata.meta.vfx.fps],[150,30]);
      const {frame:{x,y,w,h}}=metadata.frames[frame];
      return (u,v)=>{const a=u+pivot.x,b=v+pivot.y;return a<0||b<0||a>=w||b>=h?0:cells[(y+b)*width+x+a];};
    }));
    // The fire the original does not have in this frame, as the layer draws it.
    const [old,fire]=forms.map(form=>seen('meteor','smoke',seed,form)(frame)),all=[];
    fire.color.forEach((c,i)=>{const x=i%fire.w-fire.x,y=Math.floor(i/fire.w)-fire.y;if(c>>>24===255&&!(cell(old,x,y)>>>24))all.push([x,y,c]);});
    assert.ok(all.length>=missing,seed+' '+all.length);
    const there=all.filter(([x,y])=>before(x,y)!==whole(x,y));
    assert.ok(there.length>=missing,seed+' '+there.length);
    for(const [x,y,c] of there){
      assert.deepEqual([layer(x,y),pair(x,y)],[c,c],[seed,x,y].join(' '));
      // The light of the other layers falls on it in the complete effect.
      const more=[0,8,16].map(k=>(whole(x,y)>>k&255)-(c>>k&255));
      assert.ok(whole(x,y)>>>24===255&&more.every(v=>v>=0&&v<24),[seed,x,y,more].join(' '));
    }
    // As a selected layer the complete effect only fits its sheet with 24 a second, and none
    // of those pictures is of this moment.
    const {fps}=catalogSheetSettings(createCatalogCueProject(documents[2].cues[0],seed));
    assert.equal(fps,24);
    assert.notEqual(frame/30*fps,Math.round(frame/30*fps));
  }
});
