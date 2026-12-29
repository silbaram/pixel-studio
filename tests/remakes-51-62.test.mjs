// The 33 drawings registered together from tools/remake-51 to remake-62, the three revisions of remake-63 that followed, and the three
// second versions of remake-64: the meteor without the scene round the caster, and the ice lance and the lightning in style A. After
// them came the meteor and the hammer of remake-65, in style A too, the fireball of remake-66 in other tones, and the dash, the arrow,
// the pistol, the sword combo and the pound of remake-67 and 68 in style A, and at last the darts and the rocket of remake-69.
import assert from 'node:assert/strict';
import test from 'node:test';
import {approvedSeries} from '../src/effects/material-parts/approved-series.js';
import {editionsFor,draftsFor} from '../src/effects/material-parts/editions.js';
import {catalog,createGuidedCue,createCatalogCueProject,createDefaultGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {upstreamInventory} from '../src/effects/upstream-inventory.js';
import {art} from '../src/effects/material-parts/generated/remake-art.js';
import {entries} from '../tools/approved-compare/catalog.js';
import {effects} from '../tools/remaining-review/catalog.js';

const registered=`
  scifi/scanner scanning-relief · scifi/glitch torn-signal · scifi/warp-out unspooling-body
  impacts/hit-flash spreading-shock · explosions/cartoon-pow rubber-burst · projectiles/muzzle-smg shoved-smoke
  projectiles/energy-disc hooked-saw · arcane/arcane-beam twisted-beam · arcane/arcane-missiles homing-darts
  shadow/life-steal returning-blood · spawn/poof bitten-puff · water/ripples second-ripple · ui/confetti tumbling-paper
  transitions/burn-away running-embers · transitions/iris leaved-iris · transitions/star-iris whirling-star
  transitions/diamond-wipe locking-gems · transitions/blinds swinging-slats · transitions/glitch-wipe stalled-bands
  transitions/slash-wipe severed-dark · transitions/shatter-wipe cracking-pane · transitions/pixel-dissolve locking-pixels
  moves/dash-strike floor-line-dash · moves/sword-combo three-weights · moves/ground-pound lifted-floor
  moves/arrow-shot trembling-arrow · moves/pistol-shots pierced-smoke · moves/rocket-launcher sagging-rocket
  moves/earth-stomp rising-seam · moves/fireball-throw splashing-fire · moves/lightning-call answering-bolt
  moves/holy-smite falling-weight · moves/meteor-call opened-rift
  impacts/impact-frame parting-strokes · transitions/crt-off springing-tube · moves/ice-lance-throw rooting-lance
  moves/meteor-call lone-meteor · moves/ice-lance-throw faceted-lance · moves/lightning-call relit-path
  moves/meteor-call driven-boulder · moves/holy-smite bevelled-hammer
  moves/fireball-throw tempered-fire · moves/dash-strike lagging-dust · moves/arrow-shot bowed-arrow
  moves/pistol-shots heavier-third · moves/sword-combo blazing-finish · moves/ground-pound pressed-floor
  arcane/arcane-missiles splintering-darts · moves/rocket-launcher piercing-blast`.split(/·|\n/).map(s=>s.trim()).filter(Boolean).map(s=>s.split(' '));
const revised=['impact-frame','crt-off','ice-lance-throw'],second=['lone-meteor','faceted-lance','relit-path','driven-boulder','bevelled-hammer','tempered-fire','lagging-dust','bowed-arrow','heavier-third','blazing-finish','pressed-floor','splintering-darts','piercing-blast'];
const rows=approvedSeries.filter(r=>r.folder>50),wide=rows.filter(r=>/^(transitions|moves)\//.test(r.source));
const frameOf=(cue,n)=>{const p=createCatalogCueProject(cue,1);return {p,f:renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame};};
const chosen=(row,options={})=>{const cue=createGuidedCue(row.effect);Object.assign(cue.options,{edition:row.id},options);return cue;};
const empty=f=>!f.color.some(c=>c>>>24)&&!f.light.some(c=>c&0xffffff);
const planes=f=>[f.color,f.light.map(c=>c&0xffffff)];

test('the live lists hold 313 confirmed drawings of 244 originals, and no original is without one',()=>{
  assert.deepEqual(rows.map(r=>[r.source,r.id]),registered);
  assert.equal(entries.length,313);
  assert.equal(new Set(entries.map(e=>e.id)).size,313);
  // Some originals have more than one drawing, so the two numbers are not the same.
  const sources=new Set(entries.map(e=>e.source));
  assert.equal(upstreamInventory.length,244);
  assert.deepEqual([...sources].sort(),upstreamInventory.map(e=>e.id).sort());
  assert.deepEqual(rows.filter(r=>r.folder>63).map(r=>r.id),second);
  // The list of the 36 keeps the drawing that was confirmed first.
  assert.deepEqual(effects.filter(e=>e.state==='확정').map(e=>e.approved).sort(),rows.filter(r=>r.folder<64).map(r=>r.id).sort());
  assert.ok(effects.every(e=>e.state==='확정'));
  for(const [source,id] of registered){
    const effect='pixelfx-'+source.replace('/','-');
    assert.deepEqual(editionsFor(effect).map(e=>e.id),registered.filter(r=>r[0]===source).map(r=>r[1]));
    assert.ok(!draftsFor(effect).some(e=>e.id===id));
  }
});

test('the revision is what was registered for the three, and the first drawing stays out of the picker',async()=>{
  for(const key of revised){
    const row=rows.find(r=>r.key===key),{folder}=effects.find(e=>e.key===key);
    assert.deepEqual([row.folder,row.file],[63,key+'-refined']);
    assert.ok(!approvedSeries.some(r=>r.folder===folder&&r.key===key));
    const {render}=await import('../tools/remake-63/'+row.file+'.js'),first=await import('../tools/remake-'+folder+'/'+key+'.js');
    // The packed drawing is the reviewed one, cell for cell, over the whole of it and for another seed.
    const {frames}=effects.find(e=>e.key===key);
    const {options}=upstreamBundles.find(b=>b.id===row.effect).meta;
    const drawing=new Function('const forge='+art['relief-forge']+';\nconst ink='+art['quiet-ink']+';\nreturn '+art[row.id])();
    let differs=0;
    for(const seed of [row.seed,row.seed+4])for(let n=0;n<frames;n++){
      const packed=drawing.render(n,seed,options,options),own=render(n,seed);
      assert.ok(same(packed,own),key+' '+seed+' '+n);
      differs+=!same(own,first.render(n,seed));
    }
    assert.ok(differs>0,key+' is the first drawing');
  }
});

test('the thirteen later versions are the reviewed drawings, cell for cell, and the first ones still draw as before',async()=>{
  const {meta}=upstreamBundles.find(b=>b.id==='pixelfx-moves-meteor-call'),unpack=id=>new Function('const forge='+art['relief-forge']+';\nconst ink='+art['quiet-ink']+';\nreturn '+art[id])();
  assert.equal(Math.ceil(meta.duration*30-1e-9),193);
  for(const id of second){
    const row=rows.find(r=>r.id===id),own=await import('../tools/remake-'+row.folder+'/'+row.file+'.js'),before=rows.find(r=>r.source===row.source&&r.folder<64);
    const {options}=upstreamBundles.find(b=>b.id===row.effect).meta,frames=effects.find(e=>e.source===row.source).frames,packed=unpack(id);
    for(const seed of [1,8])for(let n=0;n<frames;n+=seed===1?1:5)assert.ok(same(packed.render(n,seed,options,options),own.render(n,seed)),id+' '+seed+' '+n);
    const old=await import('../tools/remake-'+before.folder+'/'+before.file+'.js'),packedOld=unpack(before.id);
    for(const n of [0,row.pose,frames-20])assert.ok(same(packedOld.render(n,1,options,options),old.render(n,1)),before.id+' '+n);
    assert.ok(!same(old.render(row.pose,1),own.render(row.pose,1)),id+' is the first drawing');
  }
  // The brushes of style A travel once inside each drawing that uses them, not in the shared part; so do those of remake-65 and 67.
  // An older drawing has a list of its own called blows, so a set of brushes is told by how it is laid down.
  const kit=name=>'const '+name+'=(()=>{',uses=name=>Object.keys(art).filter(k=>art[k].includes(kit(name))),once=(k,name)=>art[k].split(kit(name)).length===2;
  assert.deepEqual(uses('brushes'),['faceted-lance','relit-path','driven-boulder','bevelled-hammer','lagging-dust','bowed-arrow','heavier-third','blazing-finish','pressed-floor','splintering-darts','piercing-blast']);
  assert.deepEqual(uses('blows'),['driven-boulder','blazing-finish','pressed-floor','splintering-darts','piercing-blast']);
  assert.deepEqual(uses('rims'),['lagging-dust','bowed-arrow','heavier-third','blazing-finish','pressed-floor','piercing-blast']);
  for(const k of uses('brushes'))assert.ok(once(k,'brushes'),k);
  for(const k of uses('rims'))assert.ok(once(k,'rims')&&art[k].indexOf(kit('brushes'))<art[k].indexOf(kit('rims')),k);
  for(const k of uses('blows'))assert.ok(once(k,'blows')&&art[k].indexOf(kit('brushes'))<art[k].indexOf(kit('blows')),k);
});

test('a new cue starts from the original, and a saved drawing opens as it was',()=>{
  for(const row of rows){
    const bundle=upstreamBundles.find(b=>b.id===row.effect),plain=createGuidedCue(row.effect);
    assert.ok(!Object.hasOwn(plain.options,'edition'));
    assert.equal(createCatalogCueProject(plain,1).source,bundle.source);
    // Placement, size, turning, opacity and glow stay beside the drawing in a saved work.
    // The impact frame has no light, so it offers no glow.
    const glows=catalog.effects.find(e=>e.id===row.effect).options.some(o=>o.key==='studioGlow'),glow=glows?{studioGlow:1.4}:{};
    assert.equal(glows,row.key!=='impact-frame');
    const cue=chosen(row,{studioScale:.8,studioAngle:15,studioOpacity:.7,...glow});
    Object.assign(cue,{offsetX:21,offsetY:-13});
    const back=JSON.parse(JSON.stringify(cue));
    assert.deepEqual(back,cue);
    const a=createCatalogCueProject(cue,1),b=createCatalogCueProject(back,1);
    assert.deepEqual(b,a);
    assert.notEqual(a.source,bundle.source);
    assert.equal(a.duration,bundle.meta.duration);
    assert.deepEqual([a.params.scale,a.params.angle,a.params.intensity],[.8,15,glows?1.4:1]);
    assert.deepEqual(frameOf(back,row.pose).f,frameOf(cue,row.pose).f);
  }
});

// Four cells of the drawing make one cell at 1x, weighted by their opacity.
function reduced(art){
  const w=art.w/2,h=art.h/2,color=new Uint32Array(w*h),light=new Uint32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let a=0,c=[0,0,0],l=[0,0,0];
    for(const k of [0,1,art.w,art.w+1].map(d=>2*y*art.w+2*x+d)){
      const p=art.color[k],q=art.light[k],alpha=p>>>24;
      a+=alpha;c=c.map((v,i)=>v+alpha*(p>>>8*i&255));l=l.map((v,i)=>v+(q>>>8*i&255));
    }
    if(Math.round(a/4))color[y*w+x]=(Math.round(a/4)<<24|Math.round(c[2]/a)<<16|Math.round(c[1]/a)<<8|Math.round(c[0]/a))>>>0;
    light[y*w+x]=Math.round(l[2]/4)<<16|Math.round(l[1]/4)<<8|Math.round(l[0]/4);
  }
  return {w,h,color,light};
}
for(const row of wide)test(row.id+' keeps its cells and its pivot at 1x, and the whole frame at its largest size',async()=>{
  const {render}=await import('../tools/remake-'+row.folder+'/'+row.file+'.js');
  const own=reduced(render(row.pose,row.seed)),{meta:{origin:[ox,oy]}}=upstreamBundles.find(b=>b.id===row.effect);
  const {p,f}=frameOf(chosen(row),row.pose),dx=f.w/2+(p.layers.upstream.x??0)-ox,dy=f.h/2+(p.layers.upstream.y??0)-oy;
  assert.ok(dx>=0&&dy>=0&&dx+own.w<=f.w&&dy+own.h<=f.h);
  let far=0;
  for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
    const i=x-dx,j=y-dy,inside=i>=0&&j>=0&&i<own.w&&j<own.h;
    for(const plane of ['color','light']){
      const mask=plane==='color'?0xffffffff:0xffffff,a=f[plane][y*f.w+x]&mask,b=inside?own[plane][j*own.w+i]&mask:0;
      if(plane==='color'&&!(a>>>24)&&!(b>>>24))continue;
      for(let s=0;s<32;s+=8)far=Math.max(far,Math.abs((a>>>s&255)-(b>>>s&255)));
    }
  }
  assert.ok(far<=1,'a cell differs by '+far);
  const most=catalog.effects.find(e=>e.id===row.effect).options.find(o=>o.key==='studioScale').max,big=frameOf(chosen(row,{studioScale:most}),row.pose);
  const left=big.f.w/2+(big.p.layers.upstream.x??0)-ox*most,top=big.f.h/2+(big.p.layers.upstream.y??0)-oy*most;
  assert.ok(left>=0&&top>=0&&left+own.w*most<=big.f.w&&top+own.h*most<=big.f.h,'the frame is cut at '+most+'x');
  assert.ok(big.f.w<=512&&big.f.h<=512);
});

test('a screen wipe hides the whole screen while the picture changes, and leaves nothing behind',()=>{
  // The frames named in the note of each drawing.
  const covered={'burn-away':[36,53],iris:[30,36],'star-iris':[26,39],'diamond-wipe':[22,36],blinds:[18,35],'glitch-wipe':[24,33],'slash-wipe':[14,32],'shatter-wipe':[31,48],'pixel-dissolve':[24,35],'crt-off':[11,34]};
  assert.deepEqual(Object.keys(covered).sort(),wide.filter(r=>r.source.startsWith('transitions/')).map(r=>r.key).sort());
  for(const row of rows.filter(r=>covered[r.key])){
    const cue=chosen(row),last=Math.ceil(cue.duration*30-1e-9)-1,[from,to]=covered[row.key];
    assert.ok(row.hint.includes('F'+from+'~'+to));
    for(const n of [from,Math.floor((last+1)/2),to]){
      const {f}=frameOf(cue,n);
      assert.deepEqual([f.w,f.h],[320,180]);
      assert.ok(f.color.every(c=>c>>>24===255),row.id+' is open on '+n);
    }
    assert.ok(empty(frameOf(cue,last).f),row.id+' is not clear on '+last);
    // The colour of the screen follows the option of the original.
    const dyed=frameOf(chosen(row,{color:'#102a4c'}),Math.floor((last+1)/2)).f;
    assert.ok(dyed.color.some((c,i)=>c!==frameOf(cue,Math.floor((last+1)/2)).f.color[i]),row.id+' keeps its colour');
  }
});

test('the hit and the end of a state are named apart in the review of each move',()=>{
  for(const [key,hit,end] of [['rocket-launcher',35,179],['fireball-throw',43,187],['lightning-call',23,75],['holy-smite',15,69],['meteor-call',62,179],['ice-lance-throw',35,83]]){
    const item=effects.find(e=>e.key===key),name=n=>item.keys.find(([at])=>at===n)?.[1]??'';
    assert.match(name(hit),/충격|폭발|명중/,key);
    assert.match(name(end),/해제/,key);
    for(const {id,hint} of rows.filter(r=>r.key===key))assert.ok(hint.includes('F'+hit)&&hint.includes('F'+end),id);
  }
});

// One by one: the sheets of the long moves are the largest that the studio makes.
for(const row of rows.filter(r=>r.source.startsWith('moves/')))test(row.id+' exports every frame of the move',async()=>{
  const cue=chosen(row),count=Math.ceil(cue.duration*30-1e-9);
  const sheet=await buildStageAtlas(compileGuidedDocument({...createDefaultGuidedDocument(),cues:[cue]}));
  assert.equal(sheet.stats.frameCount,sheet.stats.requestedFrames);
  assert.ok(sheet.stats.frameCount>=count,sheet.stats.frameCount+' of '+count);
  assert.equal(sheet.stats.clippedFrames,0);
});

const both=async(key,folder)=>[(await import('../tools/remake-'+folder+'/'+key+'.js')),(await import('../tools/remake-63/'+key+'-refined.js'))];
const same=(a,b)=>planes(a).every((p,i)=>Buffer.compare(Buffer.from(p.buffer),Buffer.from(planes(b)[i].buffer))===0);
test('impact-frame revision: the same reversal, a longer way out, and clear from frame 8',async()=>{
  const [first,next]=await both('impact-frame',52),part=f=>f.color.filter(c=>c>>>24).length/f.color.length;
  for(const seed of [19,3,88]){
    for(let n=0;n<4;n++)assert.ok(same(first.render(n,seed),next.render(n,seed)),'frame '+n);
    const left=[3,4,5,6,7].map(n=>part(next.render(n,seed)));
    for(let i=1;i<left.length;i++)assert.ok(left[i]<left[i-1],String(left));
    assert.ok(left[3]>.12&&left[4]>.03&&part(first.render(6,seed))<left[3]/2,String(left));
    for(const n of [-1,8,9])assert.ok(empty(next.render(n,seed)));
    for(const c of next.render(6,seed).color)if(c>>>24)assert.ok([0,0xffffff].includes(c&0xffffff));
  }
});
test('crt-off revision: the same squeeze and spring, hidden for the change, a clean picture on frame 40',async()=>{
  const [first,next]=await both('crt-off',57);
  for(const seed of [1,7]){
    for(const n of [0,2,9,11,17,26,30,33,34])assert.ok(same(first.render(n,seed),next.render(n,seed)),'frame '+n);
    for(let n=11;n<=34;n+=4)assert.ok(next.render(n,seed).color.every(c=>c>>>24===255),'open on '+n);
    // Only the static differs. The picture opens to the same height, and less than a quarter as much lies over it.
    for(const n of [38,40,42]){
      const inside=f=>{let k=0;for(let y=60;y<300;y++)for(let x=0;x<f.w;x++)k+=f.color[y*f.w+x]>>>24>40;return k/(240*f.w);};
      const a=inside(first.render(n,seed)),b=inside(next.render(n,seed));
      assert.ok(b<a*.25&&b<.035,n+' '+a+' '+b);
    }
    for(const n of [-1,59,60])assert.ok(empty(next.render(n,seed)));
  }
});
test('ice-lance-throw revision: the same way and time, six clear rows below',async()=>{
  const [first,next]=await both('ice-lance-throw',61),{meta}=await import('../upstream/src/fx/moves/ice-lance-throw.js');
  assert.equal(Math.ceil(meta.duration*30-1e-9),131);
  const lowest=f=>{let y=f.h-1;for(;y>=0;y--)for(let x=0;x<f.w;x++)if(f.color[y*f.w+x]>>>24)return y;return y;};
  for(const seed of [1,5]){
    for(let n=0;n<131;n+=n>=40&&n<92?4:9){
      const f=next.render(n,seed);
      assert.deepEqual([f.w,f.h],[620,272]);
      assert.ok(lowest(f)<=265,seed+' '+n+' '+lowest(f));
    }
    assert.ok(lowest(first.render(65,seed))>=270);
    for(const n of [-1,130,131])assert.ok(empty(next.render(n,seed)));
    const back=next.halves(65,seed).back;
    assert.ok(!back.light.some(c=>c&0xffffff));
  }
});
test('every revision can seek back and forth without a change',async()=>{
  for(const [key,n,seed] of [['impact-frame',6,19],['crt-off',40,1],['ice-lance-throw',65,1]]){
    const {render}=await import('../tools/remake-63/'+key+'-refined.js'),a=render(n,seed);
    render(n+1,seed+4);render(0,seed);
    assert.deepEqual(render(n,seed),a);
    assert.deepEqual(render(n),a);
  }
});
