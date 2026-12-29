// Changed-effect checks only. The full catalog regression suite runs separately.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effects } from '../tools/remaining-review/catalog.js';
import { entries } from '../tools/approved-compare/catalog.js';
import { over } from '../tools/remake-2/quiet-ink.js';

test('every effect of the review has its confirmed drawing now, and its states follow the registration',()=>{
  assert.equal(effects.length,36);
  assert.deepEqual(effects.filter(x=>!x.approved),[]);
  assert.deepEqual(effects.filter(x=>x.revision).map(x=>x.key).sort(),['crt-off','ice-lance-throw','impact-frame']);
  assert.equal(new Set(effects.map(x=>x.key)).size,effects.length);
});
for(const item of effects.filter(e=>e.ready&&e.folder!==51)){
  const {source,folder,key,seed,frames,pose,loop,w,h}=item;
  test('review '+folder+' '+key,async()=>{
    const {meta}=await import('../upstream/src/fx/'+source+'.js');
    const {render,halves}=await import('../tools/remake-'+folder+'/'+key+'.js');
    // Twelve of them have later confirmed drawings, which stand before the first one there, the latest first.
    const later={'meteor-call':['driven-boulder','lone-meteor'],'holy-smite':['bevelled-hammer'],'fireball-throw':['tempered-fire'],'lightning-call':['relit-path'],'ice-lance-throw':['faceted-lance'],'dash-strike':['lagging-dust'],'arrow-shot':['bowed-arrow'],'pistol-shots':['heavier-third'],'sword-combo':['blazing-finish'],'ground-pound':['pressed-floor'],'arcane-missiles':['splintering-darts'],'rocket-launcher':['piercing-blast']}[key]??[];
    assert.deepEqual(entries.filter(e=>e.source===source).map(e=>e.id),[...later,item.approved].filter(Boolean));
    assert.deepEqual([meta.fps,Math.ceil(meta.duration*meta.fps-1e-9),!!meta.loop,...meta.size,meta.options.seed??1],[30,frames,loop,w,h,seed]);
    const a=render(pose);
    assert.deepEqual([a.w,a.h],[2*w,2*h]);
    assert.ok(a.color.some(x=>x>>>24)||a.light.some(x=>x&0xffffff),'empty representative frame');
    render(frames-1,seed+2);
    const b=render(pose,seed);
    function same(expected,actual){
      for(const plane of ['color','light']){
        assert.equal(actual[plane].length,4*w*h);
        assert.equal(actual[plane].findIndex((v,i)=>v!==expected[plane][i]),-1,plane+' differs');
      }
    }
    same(a,b);
    if(halves){
      const {back,front}=halves(pose,seed);
      assert.ok(!back.light.some(x=>x&0xffffff));
      for(let i=0;i<front.color.length;i++){
        const v=front.color[i];
        if(v)over(back.color,i,(v|0xff000000)>>>0,(v>>>24)/255);
      }
      same(a,{color:back.color,light:front.light});
    }
    if(loop){
      same(render(-1,seed),render(frames-1,seed));
      same(render(0,seed),render(frames,seed));
    }else{
      for(const outside of [-1,frames]){
        const f=render(outside,seed);
        assert.ok(!f.color.some(v=>v>>>24)&&!f.light.some(v=>v&0xffffff));
      }
    }
    if(source.startsWith('transitions/')){
      const end=render(frames-1,seed),mid=render(Math.floor(frames/2),seed);
      assert.equal(mid.color.findIndex(c=>c>>>24!==255),-1,'screen uncovered at midpoint');
      assert.ok(!end.color.some(v=>v>>>24)&&!end.light.some(v=>v&0xffffff),'screen not clear at end');
    }
  });
}
