// The smoke of the big cloud explosion is drawn in the quicker way that was made for the big
// explosion, for its file plays thirteen layers. The picture has to be the one of the painter
// it had before, cell by cell, and the quick way has to be the one that is really taken in
// the file, whatever is set there. As in big-explosion-work.test.mjs the work is counted in
// the common functions a drawing ends up in, which are replaced here before anything is loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Painter} from '../upstream/src/core/painter.js';

const count={cells:0};
const {blendPx}=Painter.prototype;
Painter.prototype.blendPx=function(...cell){count.cells++;return blendPx.apply(this,cell);};
const {compileProject,renderProject}=await import('../src/core/runtime.js');
const {prepareRecipePreview}=await import('../src/core/skill-recipe.js');
const {compileGuidedDocument}=await import('../src/core/guided-authoring.js');
const {setEdition,editionStyle}=await import('../src/effects/material-parts/editions.js');
const {createPart,materialFrame}=await import('../src/effects/material-parts/index.js');
const {layersDocument}=await import('../tools/smoke-batch-3/drawings.js');

const source='explosions/nuke',key='sim-smoke',edition='base-surge',id='extracted-nuke-sim-smoke',seeds=[5,17,53],length=270;
const counted=draw=>{count.cells=0;const frame=draw();return {cells:count.cells,frame};};
const copy=({w,h,color,light})=>({w,h,color:color.slice(),light:light.slice()});
const same=(a,b,said)=>{for(const plane of ['color','light'])assert.equal(Buffer.compare(Buffer.from(a[plane].buffer,a[plane].byteOffset,a[plane].byteLength),Buffer.from(b[plane].buffer,b[plane].byteOffset,b[plane].byteLength)),0,said+' '+plane);};
const filled=({color})=>color.reduce((n,c)=>n+(c>>>24>0),0);
// The layer in the new version. `slow` gives it a painter that cannot be written into, which
// is what the smoke was drawn with before.
function layer(seed,slow){
  const own=editionStyle(source,[{id:source+'#'+key,edition}],{seed}),fx=createPart(source,key,{seed,stylePass:(view,name,t)=>{
    if(slow)view.blendPx=function(...cell){return Painter.prototype.blendPx.apply(this,cell);};
    return own(view,name,t);
  }}),frame=materialFrame(source);
  let at=0;
  return n=>{
    for(;at<n;at++)fx.update(1/30);
    frame.color.fill(0);frame.light.fill(0);
    return counted(()=>{fx.draw(frame);return frame;});
  };
}

test('every frame is the same the quick and the slow way, and the quick one mixes no cell by itself',()=>{
  for(const seed of seeds){
    const [quick,slow]=[layer(seed,false),layer(seed,true)];
    let drawn=0,saved=0;
    for(let n=0;n<length;n++){
      const a=quick(n),b=slow(n),said=seed+' F'+n;
      same(a.frame,b.frame,said);
      const area=filled(a.frame);
      if(area<200)continue;
      drawn++;saved+=b.cells-a.cells;
      // What is left are the loose puffs that are the original's.
      assert.ok(a.cells<=area*.5&&b.cells>=a.cells+area*.4,said+' '+[a.cells,b.cells,area]);
    }
    assert.ok(drawn>60&&saved>1e5,[seed,drawn,saved].join(' '));
  }
});

// The file as the studio saves it. Without a painter that can be recognised the quick way is
// never taken, so the same file can be drawn as it was before. What was drawn last is kept
// by the studio for up to 32 layers; these push it out in between.
const slowly=draw=>{
  Object.defineProperty(Painter,Symbol.hasInstance,{value:()=>false,configurable:true});
  try{return draw();}finally{delete Painter[Symbol.hasInstance];}
};
const other=(seed=>()=>{
  for(let i=0;i<32;i++){
    const doc=layersDocument('nuke',seed++,'original'),cue=doc.cues.find(cue=>cue.effect.endsWith('-grit')),{project}=compileGuidedDocument({...doc,cues:[cue]}).recipe.assets[0];
    renderProject(project,0,{compiled:compileProject(project),planesOnly:true});
  }
})(7000);
const smoke=doc=>doc.cues.find(cue=>cue.effect===id);
const file=(seed,change=()=>{},whole=false)=>{
  const doc=layersDocument('nuke',seed,'candidate'),cue=smoke(doc);
  assert.equal(cue.options.edition,edition);
  change(cue,doc);
  return whole?doc:{...doc,cues:[cue]};
};
// The pictures of a file at some times, as the editor asks for them, and the cells mixed for each.
function played(doc,frames){
  other();
  const {recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe);
  return frames.map(n=>{
    const {cells,frame}=counted(()=>show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame);
    return {cells,frame:copy(frame)};
  });
}
const both=(doc,frames,said)=>{
  const quick=played(doc,frames),slow=slowly(()=>played(doc,frames));
  let saved=0,area=0;
  frames.forEach((n,i)=>{same(quick[i].frame,slow[i].frame,said+' F'+n);saved+=slow[i].cells-quick[i].cells;area+=filled(quick[i].frame);});
  return {quick,saved,area};
};

// A layer is always drawn upright and in its own colours, and what the editor sets is done to
// the finished picture. So none of it may lead away from the quick way, or change a cell.
const edits={
  'as it is saved':()=>{},
  'another colour':cue=>{cue.options.color='#7fd0ff';},
  'half as opaque':cue=>{cue.options.opacity=.5;},
  'turned':cue=>{cue.placement.rotation=33;},
  'turned halfway':cue=>{cue.placement.rotation=180;},
  'larger':cue=>{cue.placement.scale=1.5;},
  'smaller':cue=>{cue.placement.scale=.7;},
  'around another point':cue=>{Object.assign(cue.placement,{pivotX:21,pivotY:60,rotation:-15});},
  'moved':cue=>{cue.offsetX=13;cue.offsetY=-9;},
  'later':cue=>{cue.delay=.2;},
  'slower':cue=>{cue.options.speed=.5;},
  'faster':cue=>{cue.options.speed=1.7;},
  'other colours of the effect':cue=>{cue.options.palette=['#101820','#203a4a','#2f6070','#4a90a0','#70c0c8','#a0e0e0','#d0f4f0','#ffffff'];},
  'all at once':cue=>{Object.assign(cue.options,{color:'#ffd9a0',opacity:.8,speed:1.2});Object.assign(cue.placement,{rotation:12,scale:1.2});cue.offsetX=-7;}
};
test('whatever is set for the layer in its file, the picture is the one from before and the quick way is taken',()=>{
  const seen=new Map();
  for(const [name,change] of Object.entries(edits)){
    const {quick,saved,area}=both(file(5,change),[24,45,66],name);
    assert.ok(area>3000&&saved>1500,name+' '+[area,saved]);
    seen.set(name,quick.map(({frame})=>Buffer.from(frame.color.buffer).toString('base64')).join());
  }
  // Each of them did something, or nothing would have been looked at. Only the smoke has no
  // colour from the palette, in the original as well.
  assert.equal(seen.get('other colours of the effect'),seen.get('as it is saved'));
  seen.delete('other colours of the effect');
  assert.equal(new Set(seen.values()).size,seen.size);
});

test('all thirteen layers together are the same, and only the smoke has less to do',()=>{
  for(const seed of seeds){
    const frames=[8,16,27,38,54,71,84,150],alone=both(file(seed),frames,seed+' alone'),whole=both(file(seed,()=>{},true),frames,seed+' whole');
    assert.ok(whole.saved>1e4,String(whole.saved));
    assert.equal(whole.saved,alone.saved,String(seed));
    // With the original, or with the layer switched off, there is nothing to save.
    for(const [said,change] of [['original',cue=>setEdition(cue.options,undefined)],['off',cue=>{cue.enabled=false;}]])
      assert.equal(both(file(seed,change,true),frames,seed+' '+said).saved,0,said);
  }
});

test('a painter that is turned, mirrored or between two cells gets the way from before',()=>{
  // Nothing in the studio asks for this. If it ever does, the picture stays right.
  const placed={turned:view=>view.place(view.tx,view.ty,false,.4),mirrored:view=>view.place(view.tx,view.ty,true),between:view=>view.place(view.tx+.5,view.ty)};
  for(const [name,place] of Object.entries(placed)){
    const make=slow=>{
      const own=editionStyle(source,[{id:source+'#'+key,edition}],{seed:5}),fx=createPart(source,key,{seed:5,stylePass:(view,pass,t)=>{place(view);return own(view,pass,t);}}),frame=materialFrame(source);
      for(let n=0;n<40;n++)fx.update(1/30);
      const draw=()=>counted(()=>{fx.draw(frame);return frame;});
      return slow?slowly(draw):draw();
    };
    const a=make(false),b=make(true);
    same(a.frame,b.frame,name);
    assert.ok(a.cells===b.cells&&a.cells>1000,name+' '+[a.cells,b.cells]);
  }
});
