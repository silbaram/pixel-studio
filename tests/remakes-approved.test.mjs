// The full redraws retain the original animation clock and ground pivot.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGuidedCue,createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {createPair,entries} from '../tools/approved-compare/catalog.js';
import {remakeTexts} from './fire-drafts.mjs';

const accepted=[
  ['pixelfx-nature-tornado','wind-and-stone','tornado',4,8],
  ['pixelfx-impacts-ground-slam','golden-impact','slam',5,6],
  ['pixelfx-arcane-magic-circle-cast','runic-pillar','magic',6,59],
  ['pixelfx-ice-icicle-fall','faceted-fall','icicle',4,33],
  ['pixelfx-water-geyser','mist-crown','geyser-refined',4,52],
  ['pixelfx-shadow-dark-explosion','curling-void','dark-dissolve',6,72],
  ['pixelfx-nature-healing-bloom','petal-light','bloom',4,39],
  ['pixelfx-shadow-grasping-hands','locking-grasp','hands-refined',5,34],
  ['pixelfx-nature-spore-burst','luminous-spores','spore-refined',9,42],
  ['pixelfx-water-waterfall','cascading-foam','waterfall',5,24],
  ['pixelfx-lightning-storm-cloud','forked-storm','storm',8,52],
  ['pixelfx-portal','spiral-gate','portal',4,39],
  ['pixelfx-shadow-necro-skulls','orbiting-skulls','skulls',6,36],
  ['pixelfx-nature-toxic-puddle','bursting-oil','toxic',2,42],
  ['pixelfx-water-whirlpool','inward-spiral','whirlpool-inward',5,71],
  ['pixelfx-shadow-shadow-tendrils','coiling-tendrils','tendrils',3,21],
  ['pixelfx-holy-feather-burst','drifting-feathers','feathers',4,19],
  ['pixelfx-shadow-eclipse','pearl-corona','eclipse-radiant',3,5],
  ['pixelfx-holy-resurrection','rising-wings','rebirth',5,67],
  ['pixelfx-arcane-star-fall','trailing-stars','starfall',13,38],
  ['pixelfx-arcane-time-stop','shattered-dial','clock',14,47],
  ['pixelfx-water-fountain','falling-beads','fountain',3,18],
  ['pixelfx-nature-vine-whip','thorn-lash','vine',3,16],
  ['pixelfx-shadow-black-hole','bent-starlight','blackhole',4,32],
  ['pixelfx-fire-spirit-flame','flickering-soul','flame',7,8],
  ['pixelfx-scifi-energy-core','pulse-reactor','core',35,4],
  ['pixelfx-water-water-orb','clear-current','orb-refined',2,16],
  ['pixelfx-nature-poison-cloud','rolling-miasma','poison',3,32],
  ['pixelfx-fire-brazier','banked-coals','brazier',8,24],
  ['pixelfx-scifi-tractor-beam','lifting-stones','tractor',9,24],
  ['pixelfx-nature-acid-splash','etching-splash','acid',6,13],
  ['pixelfx-lightning-plasma-ball','branching-glass','plasma',6,28],
  ['pixelfx-arcane-rune-circle','orbiting-runes','rune',8,36],
  ['pixelfx-critters-jellyfish','tidal-bell','jelly',1,25],
  ['pixelfx-spawn-egg-hatch','cracking-shell','hatch',31,64],
  ['pixelfx-holy-holy-pillar','converging-rays','pillar',3,34],
  ['pixelfx-water-splash','ripple-crown','splash',3,9],
  ['pixelfx-shadow-soul-drain','crystal-drain','drain',8,15],
  ['pixelfx-campfire','warm-hearth','campfire-refined',3,44],
  ['pixelfx-pickups-chest-open','tumbling-treasure','chest',3,38],
  ['pixelfx-critters-butterfly','iridescent-wings','butterfly',1,39],
  ['pixelfx-ice-ice-crystal','refracted-ice','crystal',21,15],
  ['pixelfx-critters-slime','springy-slime','slime',1,35],
  ['pixelfx-ice-snowflake-burst','drifting-crystals','snowflake',8,22],
  ['pixelfx-shadow-void-orb','inward-void','orb',5,19],
  ['pixelfx-critters-fish-school','silver-shoal','fish',1,128],
  ['pixelfx-fire-torch','pitch-flame','torch',4,52],
  ['pixelfx-scifi-force-field','resonant-dome','shield',5,18],
  ['pixelfx-critters-frog','leaping-catch','frog',1,42],
  ['pixelfx-pickups-potion','sloshing-elixir','potion',5,22],
  ['pixelfx-explosions-implosion','spiral-rebound','implosion-refined',2,13],
  ['pixelfx-critters-bat','moonlit-wings','bat',1,18],
  ['pixelfx-critters-snake','winding-scales','snake',1,12],
  ['pixelfx-holy-heal-aoe','sprouting-ring','heal',6,28],
  ['pixelfx-critters-ghost','rippling-sheet','ghost',1,32],
  ['pixelfx-shadow-curse','fractured-skull','curse',9,34],
  ['pixelfx-fire-candle','wick-glow','candle-refined',2,50],
  ['pixelfx-critters-bird','soaring-feathers','bird',1,22],
  ['pixelfx-critters-eyeball','watchful-iris','eyeball',1,38],
  ['pixelfx-scifi-hologram','scanning-prism','hologram',21,15],
  ['pixelfx-critters-wisp','trailing-wisp','wisp',1,14],
  ['pixelfx-critters-flying-skull','blazing-skull','flying-skull',1,65],
  ['pixelfx-shadow-hex-sigil','shattering-sigil','sigil-refined',7,79],
  ['pixelfx-pickups-crystal-shard','amber-facets','shard',8,38],
  ['pixelfx-pickups-xp-orb','trailing-orb','xp',2,20],
  ['pixelfx-scifi-laser-grid','sweeping-lasers','grid',31,36],
  ['pixelfx-spawn-coin-drop','tumbling-coins','drop',23,32],
  ['pixelfx-ui-coin-collect','golden-tally','collect',4,27],
  ['pixelfx-pickups-coin-spin','gliding-reflection','spin-refined',3,9],
  ['pixelfx-pickups-gem-spin','ruby-facets','gem',6,18],
  ['pixelfx-pickups-key-glint','silver-glint','key-refined',7,36],
  ['pixelfx-pickups-loot-beam','surging-beacon','loot-refined',4,21],
  ['pixelfx-pickups-heart-pickup','pulsing-heart','heart',4,2],
  ['pixelfx-pickups-power-star','radiant-star','star',9,12],
  ['pixelfx-pickups-collect-burst','twinkling-burst','burst',3,5],
  ["pixelfx-water-bubbles","surfacing-bubbles","series-bubbles",4,43,"remake-27"],
  ["pixelfx-water-drip","crowned-drop","series-drip",1,38,"remake-27"],
  ["pixelfx-water-rain-splash","rain-crowns","series-rain",9,6,"remake-27"],
  ["pixelfx-impacts-hit-spark","splitting-sparks","series-spark",4,1,"remake-28"],
  ["pixelfx-impacts-crit-hit","cleaved-star","series-crit",3,3,"remake-28"],
  ["pixelfx-impacts-parry","rebounding-blades","series-parry",11,3,"remake-29"],
  ["pixelfx-impacts-ricochet","skimming-shot","series-ricochet",8,2,"remake-29"],
  ["pixelfx-impacts-bullet-impact","chipped-wall","series-wall",6,8,"remake-29"],
  ["pixelfx-projectiles-arrow","flexing-fletching","series-arrow",3,4,"remake-30"],
  ["pixelfx-projectiles-laser-bolt","winding-bolt","series-bolt",2,9,"remake-30"],
  ["pixelfx-projectiles-bullet-tracer","copper-tracer","series-tracer",4,11,"remake-30"],
  ["pixelfx-projectiles-plasma-shot","arcing-plasma","series-plasma",3,8,"remake-31"],
  ["pixelfx-projectiles-magic-missile","spiral-missile","series-missile",6,25,"remake-31"],
  ["pixelfx-projectiles-rocket","rolling-exhaust","series-rocket",5,14,"remake-31"],
  ["pixelfx-melee-sword-slash","layered-crescent","series-crescent",2,3,"remake-32"],
  ["pixelfx-melee-double-slash","crossed-cuts","series-cross",6,5,"remake-32"],
  ["pixelfx-melee-spin-slash","recoiling-arc","series-spin",3,6,"remake-32"],
  ["pixelfx-melee-thrust","piercing-rings","series-thrust",4,5,"remake-33"],
  ["pixelfx-melee-uppercut","springing-star","series-upper",11,4,"remake-33"],
  ["pixelfx-melee-claw-swipe","cooling-claws","series-claw",8,3,"remake-33"],
  ["pixelfx-melee-dagger-flurry","violet-flurry","series-flurry",12,13,"remake-34"],
  ["pixelfx-melee-scythe-reap","unraveling-scythe","series-reap",13,27,"remake-34"],
  ["pixelfx-ui-damage-number","bouncing-damage","series-damage",2,11,"remake-35"],
  ["pixelfx-ui-crit-number","stamped-crit","series-crit",3,9,"remake-35"],
  ["pixelfx-ui-combo-counter","timed-combo","series-combo",6,15,"remake-35"],
  ["pixelfx-ui-achievement","swinging-medal","series-achievement",9,34,"remake-36"],
  ["pixelfx-ui-countdown","breaking-countdown","series-countdown",5,58,"remake-36"],
  ["pixelfx-ui-health-bar-hit","amber-loss","series-health",3,16,"remake-37"],
  ["pixelfx-ui-heart-lost","split-heart","series-heart",5,17,"remake-37"],
  ["pixelfx-status-stunned","dizzy-orbit","series-stun",2,13,"remake-38"],
  ["pixelfx-impacts-blunt-hit","rebounding-dust","series-blunt-refined",9,7,"remake-39"],
  ["pixelfx-melee-whip-crack","braided-whip","series-whip-refined",3,7,"remake-39"],
  ["pixelfx-ui-quest-complete","stamped-ribbon","series-quest-refined",8,36,"remake-39"],
  ["pixelfx-ui-exclamation","springing-mark","series-alert-refined",3,4,"remake-39"],
  ["pixelfx-status-confused","orbiting-questions","series-confused-refined",6,49,"remake-39"],
  ["pixelfx-status-sleep","breathing-letters","series-sleep-refined",3,30,"remake-39"],
  ["pixelfx-holy-halo","gilded-orbit","series-halo",5,5,"remake-40"],
  ["pixelfx-holy-divine-shield","gilded-sphere","series-shield",8,20,"remake-40"],
  ["pixelfx-holy-sunburst","radiant-spokes","series-sun",3,16,"remake-40"],
  ["pixelfx-holy-blessing","falling-gold","series-bless",7,41,"remake-41"],
  ["pixelfx-holy-heal","blooming-hearts","series-heal",2,23,"remake-41"],
  ["pixelfx-ui-level-up","golden-letters","series-level",5,39,"remake-41"],
  ["pixelfx-weather-falling-leaves","gusting-leaves","series-leaves",8,77,"remake-42"],
  ["pixelfx-weather-fireflies","meadow-lanterns","series-fireflies",2,90,"remake-42"],
  ["pixelfx-weather-cherry-blossoms","drifting-blossoms","series-blossom-refined",12,100,"remake-42"],
  ["pixelfx-weather-rain","rippling-rain","series-rain",4,102,"remake-43"],
  ["pixelfx-weather-snow","turning-flakes","series-snow",6,144,"remake-43"],
  ["pixelfx-weather-blizzard","driven-snow","series-blizzard",9,85,"remake-43"],
  ["pixelfx-weather-clouds","moonlit-clouds","series-clouds",7,184,"remake-44"],
  ["pixelfx-weather-fog","rolling-fog","series-fog",5,144,"remake-44"],
  ["pixelfx-weather-god-rays","shifting-sunbeams","series-rays",3,220,"remake-44"],
  ["pixelfx-weather-shooting-stars","fragmenting-stars","series-stars",4,167,"remake-45"],
  ["pixelfx-weather-storm","return-stroke","series-storm",5,91,"remake-45"],
  ["pixelfx-weather-aurora","flowing-curtains","series-aurora-refined",3,144,"remake-45"],
  ["pixelfx-status-haste","streaming-afterimages","series-haste",4,3,"remake-46"],
  ["pixelfx-status-slowed","weighted-clock","series-slowed",7,16,"remake-46"],
  ["pixelfx-lightning-electrified","grounded-arcs","series-electrified",5,3,"remake-46"],
  ["pixelfx-status-charmed","double-beat","series-charmed",8,40,"remake-47"],
  ["pixelfx-status-rage","seething-cracks","series-rage",6,9,"remake-47"],
  ["pixelfx-status-cursed","coalescing-skull","series-cursed",9,28,"remake-47"],
  ["pixelfx-status-burning","flaring-embers","series-burning",3,7,"remake-48"],
  ["pixelfx-status-poisoned","clinging-venom","series-poisoned",5,9,"remake-48"],
  ["pixelfx-status-bleeding","pulsing-drops","series-bleeding",5,29,"remake-48"],
  ["pixelfx-status-frozen","branching-frost","series-frozen",4,24,"remake-49"],
  ["pixelfx-arcane-blink-in","spiral-arrival","series-arrival",12,19,"remake-49"],
  ["pixelfx-arcane-blink-out","shattering-departure","series-departure",11,18,"remake-49"],
  ["pixelfx-spawn-respawn-beam","restoring-beam","series-respawn",12,32,"remake-50"],
  ["pixelfx-spawn-disintegrate","windborne-shards","series-disintegrate",5,35,"remake-50"],
  ["pixelfx-spawn-soul-rise","rising-spirit","series-spirit",27,50,"remake-50"],
  ["pixelfx-scifi-scanner","scanning-relief","series-scanner",22,30,"remake-51"],
  ["pixelfx-scifi-glitch","torn-signal","series-glitch",7,56,"remake-51"],
  ["pixelfx-scifi-warp-out","unspooling-body","series-warp",4,22,"remake-51"],
  ["pixelfx-impacts-hit-flash","spreading-shock","series-hit-flash",17,2,"remake-52"],
  ["pixelfx-explosions-cartoon-pow","rubber-burst","series-cartoon-pow",5,9,"remake-52"],
  ["pixelfx-projectiles-muzzle-smg","shoved-smoke","series-muzzle-smg",6,5,"remake-53"],
  ["pixelfx-projectiles-energy-disc","hooked-saw","series-energy-disc",5,6,"remake-53"],
  ["pixelfx-arcane-arcane-beam","twisted-beam","series-arcane-beam",10,15,"remake-53"],
  ["pixelfx-arcane-arcane-missiles","homing-darts","series-arcane-missiles",3,27,"remake-54"],
  ["pixelfx-shadow-life-steal","returning-blood","series-life-steal",11,31,"remake-54"],
  ["pixelfx-spawn-poof","bitten-puff","series-poof",21,13,"remake-54"],
  ["pixelfx-water-ripples","second-ripple","series-ripples",2,22,"remake-55"],
  ["pixelfx-ui-confetti","tumbling-paper","series-confetti",11,37,"remake-55"],
  ["pixelfx-transitions-burn-away","running-embers","series-burn-away",3,24,"remake-55"],
  ["pixelfx-transitions-iris","leaved-iris","series-iris",1,16,"remake-56"],
  ["pixelfx-transitions-star-iris","whirling-star","series-star-iris",1,18,"remake-56"],
  ["pixelfx-transitions-diamond-wipe","locking-gems","series-diamond-wipe",1,16,"remake-56"],
  ["pixelfx-transitions-blinds","swinging-slats","series-blinds",1,9,"remake-57"],
  ["pixelfx-transitions-glitch-wipe","stalled-bands","series-glitch-wipe",1,15,"remake-57"],
  ["pixelfx-transitions-slash-wipe","severed-dark","series-slash-wipe",2,7,"remake-58"],
  ["pixelfx-transitions-shatter-wipe","cracking-pane","series-shatter-wipe",2,56,"remake-58"],
  ["pixelfx-transitions-pixel-dissolve","locking-pixels","series-pixel-dissolve",1,18,"remake-58"],
  ["pixelfx-moves-dash-strike","floor-line-dash","series-dash-strike",1,9,"remake-59"],
  ["pixelfx-moves-sword-combo","three-weights","series-sword-combo",1,42,"remake-59"],
  ["pixelfx-moves-ground-pound","lifted-floor","series-ground-pound",1,23,"remake-59"],
  ["pixelfx-moves-arrow-shot","trembling-arrow","series-arrow-shot",1,21,"remake-60"],
  ["pixelfx-moves-pistol-shots","pierced-smoke","series-pistol-shots",1,17,"remake-60"],
  ["pixelfx-moves-rocket-launcher","sagging-rocket","series-rocket-launcher",1,40,"remake-60"],
  ["pixelfx-moves-earth-stomp","rising-seam","series-earth-stomp",1,17,"remake-61"],
  ["pixelfx-moves-fireball-throw","splashing-fire","series-fireball-throw",1,38,"remake-61"],
  ["pixelfx-moves-lightning-call","answering-bolt","series-lightning-call",1,23,"remake-62"],
  ["pixelfx-moves-holy-smite","falling-weight","series-holy-smite",1,20,"remake-62"],
  ["pixelfx-moves-meteor-call","opened-rift","series-meteor-call",1,63,"remake-62"],
  ["pixelfx-impacts-impact-frame","parting-strokes","series-impact-frame-refined",19,2,"remake-63"],
  ["pixelfx-transitions-crt-off","springing-tube","series-crt-off-refined",1,40,"remake-63"],
  ["pixelfx-moves-ice-lance-throw","rooting-lance","series-ice-lance-throw-refined",1,40,"remake-63"],
  ["pixelfx-moves-meteor-call","lone-meteor","series-meteor-call-cleared",1,63,"remake-64"],
  ["pixelfx-moves-ice-lance-throw","faceted-lance","series-ice-lance-throw-a",1,35,"remake-64"],
  ["pixelfx-moves-lightning-call","relit-path","series-lightning-call-a",1,23,"remake-64"],
  ["pixelfx-moves-meteor-call","driven-boulder","series-meteor-call-a2",1,63,"remake-65"],
  ["pixelfx-moves-holy-smite","bevelled-hammer","series-holy-smite-a2",1,16,"remake-65"],
  ["pixelfx-moves-fireball-throw","tempered-fire","series-fireball-throw-tone",1,44,"remake-66"],
  ["pixelfx-moves-dash-strike","lagging-dust","series-dash-strike-a",1,8,"remake-67"],
  ["pixelfx-moves-arrow-shot","bowed-arrow","series-arrow-shot-a2",1,25,"remake-68"],
  ["pixelfx-moves-pistol-shots","heavier-third","series-pistol-shots-a2",1,25,"remake-68"],
  ["pixelfx-moves-sword-combo","blazing-finish","series-sword-combo-a2",1,44,"remake-68"],
  ["pixelfx-moves-ground-pound","pressed-floor","series-ground-pound-a2",1,26,"remake-68"],
  ["pixelfx-arcane-arcane-missiles","splintering-darts","series-arcane-missiles-a2",3,36,"remake-69"],
  ["pixelfx-moves-rocket-launcher","piercing-blast","series-rocket-launcher-a2",1,37,"remake-69"]
];

test('full redraws are separate choices, never a material or a default',()=>{
  assert.deepEqual(remakeTexts,accepted.map(([effect,id])=>effect+' '+id));
  for(const [effect,id] of accepted){
    const row=entries.find(e=>e.id===id);
    assert.equal(row.effect,effect);
    assert.deepEqual(row.parts,[]);
    const cue=createGuidedCue(effect);
    assert.ok(!Object.hasOwn(cue.options,'edition'));
    assert.equal(createCatalogCueProject(cue,1).source,upstreamBundles.find(b=>b.id===effect).source);
  }
});

// A screen wipe or a move is too wide for 2x. remakes-51-62.test.mjs checks its cells at 1x and at its own largest size.
for(const [effect,id,key,seed,n,directory] of accepted)if(!/^pixelfx-(transitions|moves)-/.test(effect))test(id+' keeps both planes at the original ground pivot',async()=>{
  const cue=createGuidedCue(effect);
  cue.options.edition=id;
  const {origin:[ox,oy]}=upstreamBundles.find(b=>b.id===effect).meta;
  const folder=directory?directory:['heart','star','burst'].includes(key)?'remake-26':['gem','key-refined','loot-refined'].includes(key)?'remake-25':['drop','collect','spin-refined'].includes(key)?'remake-24':['shard','xp','grid'].includes(key)?'remake-23':['wisp','flying-skull','sigil-refined'].includes(key)?'remake-22':['bird','eyeball','hologram'].includes(key)?'remake-21':['ghost','curse','candle-refined'].includes(key)?'remake-20':['bat','snake','heal'].includes(key)?'remake-19':['frog','potion','implosion-refined'].includes(key)?'remake-18':['fish','torch','shield'].includes(key)?'remake-17':['slime','snowflake','orb'].includes(key)?'remake-16':['chest','butterfly','crystal'].includes(key)?'remake-15':['campfire-refined','splash','drain'].includes(key)?'remake-14':['jelly','hatch','pillar'].includes(key)?'remake-13':['acid','plasma','rune'].includes(key)?'remake-12':['poison','brazier','tractor'].includes(key)?'remake-11':['flame','core','orb-refined'].includes(key)?'remake-10':['fountain','vine','blackhole'].includes(key)?'remake-9':['rebirth','starfall','clock'].includes(key)?'remake-8':['tendrils','feathers','eclipse-radiant'].includes(key)?'remake-7':['skulls','toxic','whirlpool-inward'].includes(key)?'remake-6':['waterfall','storm','portal'].includes(key)?'remake-5':['hands-refined','spore-refined','bloom'].includes(key)?'remake-4':['icicle','geyser-refined','dark-dissolve'].includes(key)?'remake-3':'remake-2';
  const own=(await import('../tools/'+folder+'/'+key.replace(/^series-/,'')+'.js')).render(n,seed);
  const weather=['remake-42','remake-43','remake-44','remake-45'].includes(directory);
  // The hit drawn over the whole 320px picture. Like its original it is whole up to 1.6x and shows its centre at 2x.
  const wholeHit=id==='parting-strokes';
  const legacyWide=directory==='remake-43'&&key!=='series-snow'||wholeHit;
  for(const scale of legacyWide?[1,1.6,2]:weather?[1,1.6]:[1,2]){
    cue.options.studioScale=scale;
    const p=createCatalogCueProject(cue,1);
    const f=renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame;
    assert.ok(f.color.some(c=>c>>>24));
    if(weather&&scale<=1.6){
      assert.equal(p.duration,cue.duration);
      assert.equal(f.w,Math.round(320*scale));
      if(directory!=='remake-42'){
        assert.equal(p.fps,240/cue.duration);
        assert.equal(p.fps*p.duration,240);
      }
      assert.equal(f.w/2+(p.layers.upstream.x??0),ox*scale);
      const pivot=f.h/2+(p.layers.upstream.y??0);
      assert.ok(pivot>=oy*scale&&pivot+(180-oy)*scale<=f.h);
      continue;
    }
    if(wholeHit&&scale<2){
      assert.deepEqual([f.w,f.h,p.layers.upstream.x,p.layers.upstream.y],[320*scale,180*scale,0,0]);
      continue;
    }
    if(scale===1)continue;
    const dx=f.w/2+p.layers.upstream.x-2*ox,dy=f.h/2+p.layers.upstream.y-2*oy;
    // Rain and blizzard keep their saved 2x zoom. The 512px viewport shows the centre of the 640px source.
    if(legacyWide)assert.deepEqual([f.w,dx,dy],[512,-64,0]);
    for(const plane of ['color','light']){
      const visible=plane==='color'?v=>v>>>24?v:0:v=>v&0xffffff;
      for(let j=0;j<own[plane].length;j++){
        const x=dx+j%own.w,y=dy+Math.floor(j/own.w);
        if(legacyWide&&(x<0||x>=f.w))continue;
        const cell=x<0||y<0||x>=f.w||y>=f.h?0:f[plane][x+y*f.w];
        if(visible(cell)!==visible(own[plane][j]))assert.fail(plane+' mismatch at '+x+','+y);
      }
    }
  }
});

for(const [key,seed,n] of [['geyser',4,52],['icicle',4,33],['dark',6,40]]){
  test(key+' comparison can seek without changing either plane',async()=>{
    const {render}=await import('../tools/remake-3/'+key+'.js');
    const first=render(n,seed);
    assert.ok(first.color.some(c=>c>>>24));
    render(n-1,seed+1);
    const again=render(n,seed);
    for(const plane of ['color','light'])assert.deepEqual(again[plane],first[plane]);
  });
}

for(const [key,source,seed,n] of [['geyser','water/geyser',4,90],['dark','shadow/dark-explosion',6,72]]){
  test(key+' second drawing has the expected status and keeps the first drawing independent',async()=>{
    assert.deepEqual(entries.filter(e=>e.source===source).map(e=>e.id),key==='dark'?['curling-void']:['mist-crown']);
    const first=await import('../tools/remake-3/'+key+'.js');
    const revised=await import('../tools/remake-3/'+key+'-refined.js');
    const a=first.render(n,seed),b=revised.render(n,seed);
    assert.deepEqual([a.w,a.h],[b.w,b.h]);
    assert.ok(a.color.some((x,i)=>x!==b.color[i]));
    revised.render(n-1,seed+1);
    first.render(n-1,seed+1);
    const c=first.render(n,seed),d=revised.render(n,seed);
    for(const plane of ['color','light']){
      assert.deepEqual(a[plane],c[plane]);
      assert.deepEqual(b[plane],d[plane]);
    }
  });
}

test('a later smoke trail starts after the same collapse, without changing its light',async()=>{
  const {render:old}=await import('../tools/remake-3/dark-refined.js');
  const {render:current}=await import('../tools/remake-3/dark-dissolve.js');
  for(const n of [56,62,63,72,78,113]){
    const a=old(n,6),b=current(n,6);
    assert.deepEqual([b.w,b.h],[a.w,a.h]);
    assert.deepEqual(b.light,a.light);
    if(n<=62)assert.deepEqual(b.color,a.color);
    if(n===72||n===78)assert.ok(b.color.some((v,i)=>v!==a.color[i]));
    if(n===113)assert.ok(!b.color.some(c=>c>>>24));
  }
  const a=current(72,6);
  current(61,4);
  assert.deepEqual(current(72,6).color,a.color);
});

for(const [key,source,seed,n] of [
  ['hands','shadow/grasping-hands',5,21],
  ['spore','nature/spore-burst',9,42],
  ['bloom','nature/healing-bloom',4,39]
]){
  test('remake-4 '+key+' has the right approval and can seek at twice the density',async()=>{
    assert.deepEqual(entries.filter(e=>e.source===source&&!e.only).map(e=>e.id),[{hands:'locking-grasp',spore:'luminous-spores',bloom:'petal-light'}[key]]);
    const {meta}=await import('../upstream/src/fx/'+source+'.js');
    const {render}=await import('../tools/remake-4/'+key+'.js');
    const f=render(n,seed);
    assert.deepEqual([f.w,f.h],meta.size.map(v=>2*v));
    assert.ok(f.color.some(v=>v>>>24));
    render(n+1,seed+1);
    const g=render(n,seed);
    for(const plane of ['color','light']){
      assert.ok(f[plane] instanceof Uint32Array);
      assert.equal(f[plane].length,f.w*f.h);
      assert.deepEqual(g[plane],f[plane]);
    }
  });
}

test('petal-light responds to foliage, petal and heart palettes without moving pixels',()=>{
  const cue=createGuidedCue('pixelfx-nature-healing-bloom');
  cue.options.edition='petal-light';
  function paint(options){
    const p=createCatalogCueProject({...cue,options},1);
    return renderProject(p,39/30,{compiled:compileProject(p),planesOnly:true}).frame;
  }
  const base=paint(cue.options);
  for(const key of ['palette','petal','heart']){
    const f=paint({...cue.options,[key]:['#0e1450','#358eef','#efefff']});
    assert.ok(f.color.some((v,i)=>v!==base.color[i]),key+' must affect the drawing');
    assert.ok(f.color.every((v,i)=>v>>>24===base.color[i]>>>24));
    assert.deepEqual(f.light,base.light);
  }
});

test('remake-4 hands have a separate seekable grip and descent',async()=>{
  const {render}=await import('../tools/remake-4/hands-refined.js');
  const {render:first}=await import('../tools/remake-4/hands.js');
  for(const n of [25,30,36,52]){
    const f=render(n,5),a=first(n,5);
    assert.deepEqual([f.w,f.h],[400,232]);
    assert.ok(f.color.some((c,i)=>c>>>24&&c!==a.color[i]));
    render(28,43);
    const b=render(n,5);
    assert.deepEqual(f.color,b.color);
    assert.deepEqual(f.light,b.light);
  }
});
test('remake-4 spores reduce only the flash without shifting the burst',async()=>{
  const {render}=await import('../tools/remake-4/spore-refined.js');
  const {render:first}=await import('../tools/remake-4/spore.js');
  const energy=[];
  for(const n of [23,24,25,26,27,28,42]){
    const a=first(n,9),f=render(n,9);
    assert.deepEqual(f.color,a.color);
    if(n>=24&&n<=27){
      assert.ok(f.light.some((v,i)=>v!==a.light[i]));
      assert.ok(f.light.every((v,i)=>(v&255)<=(a.light[i]&255)&&(v>>>8&255)<=(a.light[i]>>>8&255)&&(v>>>16&255)<=(a.light[i]>>>16&255)));
    }else assert.deepEqual(f.light,a.light);
    energy.push(f.light.reduce((s,v)=>s+(v&255)+(v>>>8&255)+(v>>>16&255),0));
  }
  assert.equal(energy.indexOf(Math.max(...energy)),1);
});

for (const [key,source,seed,n,frames] of [
  ['waterfall','water/waterfall',5,24,60],
  ['storm','lightning/storm-cloud',8,52,90],
  ['portal','arcane/portal',4,39,72]
]) test('remake-5 '+key+' loops at the source clock and has one approved redraw', async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-5/'+key+'.js');
  const a=render(n,seed),start=render(0,seed);
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,true);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>2*v));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  const b=render(n,seed),end=render(frames,seed);
  for(const plane of ['color','light']){
    assert.deepEqual(a[plane],b[plane]);
    assert.deepEqual(start[plane],end[plane]);
  }
});

test('remake-5 dimensions, ledge and storm palette affect the portable drawing',()=>{
  const frame=(name,n,options)=>{
    const [effect,id]=accepted.find(a=>a[2]===name);
    const cue=createGuidedCue(effect);
    Object.assign(cue.options,{edition:id},options);
    const p=createCatalogCueProject(cue,1);
    return renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame;
  };
  for(const [name,n,options] of [
    ['waterfall',24,{ledge:false}],['waterfall',24,{width:9}],
    ['portal',39,{width:13}],['storm',52,{cloud:['#e3568a','#900000']}]
  ]){
    const a=frame(name,n,{}),b=frame(name,n,options);
    assert.ok(a.color.some((c,i)=>c!==b.color[i]),name+' '+Object.keys(options));
  }
});

for (const [key,source,seed,n,frames] of [
  ['skulls','shadow/necro-skulls',6,36,90],
  ['toxic','nature/toxic-puddle',2,37,120],
  ['whirlpool-inward','water/whirlpool',5,71,90]
]) test('remake-6 '+key+' loops at the source clock and has one approved redraw', async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-6/'+key+'.js');
  const a=render(n,seed),start=render(0,seed);
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,true);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>2*v));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  const b=render(n,seed),end=render(frames,seed);
  for(const plane of ['color','light']){
    assert.deepEqual(a[plane],b[plane]);
    assert.deepEqual(start[plane],end[plane]);
  }
});

test('remake-5 wide waterfall and portal preserve both planes up to the canvas limit',()=>{
  for(const [key,width,n,expected] of [['waterfall',19.5,24,216],['portal',34,39,304]]){
    const [effect,id]=accepted.find(a=>a[2]===key);
    const cue=createGuidedCue(effect);
    Object.assign(cue.options,{edition:id,width});
    for(const angle of [0,90]){
      cue.options.studioAngle=angle;
      const p=createCatalogCueProject(cue,1);
      if(!angle)assert.equal(p.width,expected);
      else assert.ok(p.height>=expected);
      const render=project=>renderProject(project,n/30,{planesOnly:true}).frame;
      const actual=render(p),padded=render({...p,width:p.width+48,height:p.height+48});
      for(const plane of ['color','light']){
        const a=actual[plane],b=padded[plane];
        const visible=c=>plane==='light'?c&0xffffff:c>>>24?c:0;
        for(let y=0;y<padded.h;y++)for(let x=0;x<padded.w;x++){
          const inside=x>=24&&y>=24&&x<actual.w+24&&y<actual.h+24;
          const got=inside?a[(y-24)*actual.w+x-24]:0;
          if(visible(got)!==visible(b[y*padded.w+x]))assert.fail(key+' '+plane+' cropped at '+x+','+y);
        }
      }
    }
  }
});

test('remake-6 whirlpool round inner flow preserves the outer current and the 90-frame loop',async()=>{
  const {render:before}=await import('../tools/remake-6/whirlpool.js');
  const {render:after}=await import('../tools/remake-6/whirlpool-refined.js');
  for(const [seed,n] of [[5,71],[5,36],[43,0],[0,89]]){
    const old=before(n,seed),next=after(n,seed);
    assert.deepEqual([next.w,next.h],[256,168]);
    assert.deepEqual(after(n+90,seed),next);
    let inside=0;
    for(let k=0;k<next.color.length;k++){
      if(old.color[k]===next.color[k]&&old.light[k]===next.light[k])continue;
      const x=k%next.w,y=Math.floor(k/next.w);
      if(x<78||x>178||y<34||y>110)assert.fail('outer water changed at '+x+','+y);
      if(x>=102&&x<=154&&y>=60&&y<=84)inside++;
    }
    assert.ok(inside>100);
  }
});

test('remake-6 keeps the selected vortex apart from the earlier proposals',async()=>{
  const versions=await Promise.all(['whirlpool','whirlpool-refined','whirlpool-inward']
    .map(k=>import('../tools/remake-6/'+k+'.js')));
  const [first,curve,approved]=versions.map(m=>m.render(71,5));
  for(const other of [first,curve])assert.ok(approved.color.some((c,i)=>c!==other.color[i]));
  const rows=entries.filter(e=>e.source==='water/whirlpool');
  assert.deepEqual(rows.map(r=>r.id),['inward-spiral']);
});

test('remake-6 skull bone, oil sheen and pool width remain adjustable',()=>{
  for(const [key,n,options] of [
    ['skulls',36,{bone:['#e3568a','#900000']}],
    ['toxic',37,{sheen:['#e3568a','#900000']}],['toxic',37,{width:53}]
  ]){
    const [effect,id]=accepted.find(a=>a[2]===key);
    const cue=createGuidedCue(effect);
    cue.options.edition=id;
    const frame=()=>{
      const p=createCatalogCueProject(cue,1);
      return renderProject(p,n/30,{planesOnly:true}).frame;
    };
    const a=frame();
    Object.assign(cue.options,options);
    const b=frame();
    if(options.width)assert.ok(b.w>a.w);
    else assert.ok(a.color.some((c,i)=>c!==b.color[i]),key+' '+Object.keys(options));
  }
});

for(const [key,source,seed,n,frames,loop] of [
  ['tendrils','shadow/shadow-tendrils',3,21,96,false],
  ['feathers','holy/feather-burst',4,19,90,false],
  ['eclipse-radiant','shadow/eclipse',3,5,120,true]
])test('remake-7 '+key+' keeps the original timeline and matches the approved choice',async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-7/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else {
    const end=render(frames,seed);
    assert.ok(!end.color.some(c=>c>>>24)&&!end.light.some(c=>c&0xffffff));
  }
});

for(const [key,source,seed,n,frames,loop] of [
  ['rebirth','holy/resurrection',5,67,144,false],
  ['starfall','arcane/star-fall',13,38,75,false],
  ['clock','arcane/time-stop',14,47,108,false]
])test('remake-8 '+key+' keeps the original timeline and matches the approved choice',async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-8/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else {
    const end=render(frames,seed);
    assert.ok(!end.color.some(c=>c>>>24)&&!end.light.some(c=>c&0xffffff));
  }
});

for(const [key,source,seed,n,frames,loop] of [
  ['fountain','water/fountain',3,18,60,true],
  ['vine','nature/vine-whip',3,16,42,false],
  ['blackhole','shadow/black-hole',4,32,120,true]
])test('remake-9 '+key+' keeps the original timeline and matches the approved choice',async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-9/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else {
    const end=render(frames,seed);
    assert.ok(!end.color.some(c=>c>>>24)&&!end.light.some(c=>c&0xffffff));
  }
});

for(const [key,source,seed,n,frames,loop] of [
  ['flame','fire/spirit-flame',7,28,90,true],
  ['orb','water/water-orb',2,18,90,true],
  ['orb-refined','water/water-orb',2,16,90,true],
  ['core','scifi/energy-core',35,4,72,true]
])test('remake-10 '+key+' keeps the original timeline and approval status',async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===(key==='orb'?'orb-refined':key))[1]);
  const {render}=await import('../tools/remake-10/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else {
    const end=render(frames,seed);
    assert.ok(!end.color.some(c=>c>>>24)&&!end.light.some(c=>c&0xffffff));
  }
});

test('clear-current changes radius without moving the floor reflection',()=>{
  const cue=createGuidedCue('pixelfx-water-water-orb');
  Object.assign(cue.options,{edition:'clear-current',studioScale:2});
  const widths=[];
  for(const radius of [9.5,19,28.5]){
    cue.options.radius=radius;
    const p=createCatalogCueProject(cue,1);
    const f=renderProject(p,16/30,{compiled:compileProject(p),planesOnly:true}).frame;
    const x=f.w/2+p.layers.upstream.x,y=f.h/2+p.layers.upstream.y;
    let count=0;
    for(let dx=-80;dx<=80;dx++)if(f.color[x+dx+(y-100)*f.w]>>>24)count++;
    widths.push(count);
    assert.ok(f.color.slice((y-4)*f.w,(y+4)*f.w).some(c=>c>>>24));
  }
  assert.ok(widths[0]+20<widths[1]&&widths[1]+20<widths[2],String(widths));
});

for(const [key,source,seed,n,frames] of [
  ['poison','nature/poison-cloud',3,32,120],
  ['brazier','fire/brazier',8,24,90],
  ['tractor','scifi/tractor-beam',9,24,90]
])test('remake-11 '+key+' is approved and loops at original duration',async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  assert.equal(rows[0].frames,frames);
  assert.equal(rows[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-11/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,true);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  assert.deepEqual(render(0,seed),render(frames,seed));
});

test('rolling-miasma follows spread at the same ground pivot',()=>{
  const cue=createGuidedCue('pixelfx-nature-poison-cloud');
  Object.assign(cue.options,{edition:'rolling-miasma',studioScale:1});
  const widths=[.5,1,1.5].map(spread=>{
    cue.options.spread=spread;
    const p=createCatalogCueProject(cue,1);
    const f=renderProject(p,32/30,{compiled:compileProject(p),planesOnly:true}).frame;
    let left=f.w,right=0;
    f.color.forEach((c,i)=>{if(c>>>24){left=Math.min(left,i%f.w);right=Math.max(right,i%f.w);}});
    assert.ok(left>0 && right<f.w-1);
    return right-left;
  });
  assert.ok(widths[0]+50<widths[1]&&widths[1]+50<widths[2],String(widths));
});

for(const [key,source,seed,n,frames,loop] of [
  ['acid','nature/acid-splash',6,15,84,false],
  ['plasma','lightning/plasma-ball',6,28,90,true],
  ['rune','arcane/rune-circle',8,36,120,true]
])test('remake-12 '+key+' is approved on the original clock',async()=>{
  const matches=entries.filter(e=>e.source===source);
  assert.equal(matches.length,1);
  assert.equal(matches[0].frames,frames);
  assert.equal(matches[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-12/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else for(const plane of ['color','light'])assert.ok(!render(frames,seed)[plane].some(Boolean));
});

test('branching-glass respects the tendril count and returns to its reviewed preset',()=>{
  const cue=createGuidedCue('pixelfx-lightning-plasma-ball');
  function plane(tendrils){
    Object.assign(cue.options,{edition:'branching-glass',studioScale:2,tendrils});
    const p=createCatalogCueProject(cue,1);
    return renderProject(p,28/30,{compiled:compileProject(p),planesOnly:true}).frame;
  }
  const ref=plane(9);
  for(const n of [5,13])assert.ok(!plane(n).color.every((v,i)=>v===ref.color[i]));
  assert.deepEqual(plane(9).color,ref.color);
});

for(const [key,source,seed,n,frames,loop] of [
  ['jelly','critters/jellyfish',1,25,96,true],
  ['hatch','spawn/egg-hatch',31,63,93,false],
  ['pillar','holy/holy-pillar',3,34,105,false]
])test('remake-13 '+key+' is approved on the original clock',async()=>{
  const matches=entries.filter(e=>e.source===source);
  assert.equal(matches.length,1);
  assert.equal(matches[0].frames,frames);
  assert.equal(matches[0].id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-13/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else for(const plane of ['color','light'])assert.ok(!render(frames,seed)[plane].some(Boolean));
});

test('warm-hearth keeps the logs in place as the flames rise and takes wood colours',()=>{
  const cue=createGuidedCue('pixelfx-campfire');
  function plane(height,wood){
    Object.assign(cue.options,{edition:'warm-hearth',studioScale:2,seed:3,height});
    cue.options.wood=wood??createGuidedCue('pixelfx-campfire').options.wood;
    const p=createCatalogCueProject(cue,1);
    const frame=renderProject(p,44/30,{compiled:compileProject(p),planesOnly:true}).frame;
    // The height knob changes the tongues, not the crop for the plumes above them.
    assert.deepEqual([frame.w,frame.h,p.layers.upstream.y],[256,448,0]);
    const start=(frame.h/2+p.layers.upstream.y-224)*frame.w;
    return {w:frame.w,color:frame.color.slice(start,start+256*frame.w),light:frame.light.slice(start,start+256*frame.w)};
  }
  const a=plane(22),b=plane(33),c=plane(22,Array(6).fill('#559fce'));
  assert.ok(a.color.some((v,i)=>v!==b.color[i]));
  const wood=(f)=>f.color.slice(222*f.w);
  assert.ok(wood(a).some(Boolean));
  assert.deepEqual(wood(a),wood(b));
  const low=plane(8);
  assert.deepEqual(wood(low),wood(a));
  assert.ok(low.color.subarray(0,112*low.w).some(v=>v>>>24));
  assert.ok(low.light.subarray(0,112*low.w).some(Boolean));
  assert.deepEqual(wood(plane(48)),wood(a));
  assert.ok(a.color.some((v,i)=>v!==c.color[i]));
  assert.deepEqual(a,plane(22));
});

test('ripple-crown keeps the stone optional without affecting the water',()=>{
  const cue=createGuidedCue('pixelfx-water-splash');
  function plane(n,stone){
    Object.assign(cue.options,{edition:'ripple-crown',studioScale:2,seed:3,stone});
    const p=createCatalogCueProject(cue,1);
    return renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame;
  }
  const a=plane(3,true),b=plane(3,false);
  assert.ok(a.color.some((c,i)=>c!==b.color[i]));
  assert.deepEqual(a.light,b.light);
  assert.deepEqual(plane(9,true),plane(9,false));
});

test('converging-rays respects the shaft count and returns to its reviewed preset',()=>{
  const cue=createGuidedCue('pixelfx-holy-holy-pillar');
  function plane(shafts){
    Object.assign(cue.options,{edition:'converging-rays',studioScale:2,shafts});
    const p=createCatalogCueProject(cue,1);
    return renderProject(p,34/30,{compiled:compileProject(p),planesOnly:true}).frame;
  }
  const ref=plane(7);
  for(const n of [3,10])assert.ok(!plane(n).color.every((v,i)=>v===ref.color[i]));
  assert.deepEqual(plane(7).color,ref.color);
});

for(const [key,source,seed,n,frames,loop] of [
  ['campfire','fire/campfire',3,44,90,true],
  ['campfire-refined','fire/campfire',3,12,90,true],
  ['splash','water/splash',3,13,75,false],
  ['drain','shadow/soul-drain',8,29,96,true]
])test('remake-14 '+key+' keeps the original clock and the selected approval status',async()=>{
  const chosen=accepted.find(a=>a[2]===(key==='campfire'?'campfire-refined':key));
  const choices=entries.filter(e=>e.source===source);
  assert.deepEqual(choices.map(e=>e.id),chosen?[chosen[1]]:[]);
  assert.equal(choices[0].frames,frames);
  const {render}=await import('../tools/remake-14/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop)assert.deepEqual(render(0,seed),render(frames,seed));
  else for(const plane of ['color','light'])assert.ok(!render(frames,seed)[plane].some(Boolean));
});

test('remake-7 eclipse adds backlight only, protects the moon, and loops at 120 frames',async()=>{
  const {render:base}=await import('../tools/remake-7/eclipse.js');
  const {render:full}=await import('../tools/remake-7/eclipse-radiant.js');
  for(const [n,seed] of [[5,3],[35,3],[65,3],[0,43],[119,0]]){
    const a=base(n,seed),b=full(n,seed);
    assert.deepEqual([b.w,b.h],[a.w,a.h]);
    assert.deepEqual(b.color,a.color);
    let outer=0;
    for(let i=0;i<a.light.length;i++){
      const x=i%a.w,y=Math.floor(i/a.w);
      const d2=(x+.5-160)**2+(y+.5-144)**2;
      const u=a.light[i],v=b.light[i];
      if(u===v)continue;
      if(d2<39**2||x===0||y===0||x===a.w-1||y===a.h-1)assert.fail('spill at '+x+','+y);
      for(const shift of [0,8,16])if((u>>>shift&255)>(v>>>shift&255))assert.fail('lost light at '+x+','+y);
      if(d2>65**2)outer++;
    }
    assert.ok(outer>1000,'no surrounding halo');
    assert.deepEqual(full(n+120,seed),b);
  }
});

for(const [key,source,seed,n,frames,loop] of [
  ['chest','pickups/chest-open',3,38,138,false],
  ['butterfly','critters/butterfly',1,39,96,true],
  ['crystal','ice/ice-crystal',21,15,90,true]
])test('remake-15 '+key+' keeps the approved drawing on the original timeline',async()=>{
  const chosen=accepted.find(a=>a[2]===key);
  const versions=entries.filter(e=>e.source===source);
  assert.deepEqual(versions.map(e=>e.id),[chosen[1]]);
  assert.equal(versions[0].frames,frames);
  const {render}=await import('../tools/remake-15/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  assert.equal(meta.loop,loop);
  assert.equal(Math.round(meta.duration*30),frames);
  const a=render(n,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(n+1,seed+1);
  assert.deepEqual(a,render(n,seed));
  if(loop){
    assert.deepEqual(render(frames,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else for(const plane of ['color','light'])assert.ok(!render(frames,seed)[plane].some(Boolean));
});

for(const [effect,id,key,seed,n] of accepted.filter(([,,key])=>['chest','butterfly','crystal'].includes(key))){
  test('remake-15 '+key+' honours editor controls and restores the approved pose',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(changed){
      cue.options={...defaults,...changed};
      const project=createCatalogCueProject(cue,1);
      const frame=renderProject(project,n/30,{compiled:compileProject(project),planesOnly:true}).frame;
      return frame;
    }
    const f=draw({});
    const changed=key==='chest'?[{coins:1},{coins:24},{wood:['#152364','#18d9c0']}]:
      key==='butterfly'?[{spots:['#30aa35','#35e586']}]:[{height:17},{height:51}];
    for(const opts of changed){
      const other=draw(opts);
      assert.deepEqual([other.w,other.h],[f.w,f.h]);
      assert.ok(other.color.some((v,i)=>v!==f.color[i]));
      if(key==='crystal'){
        // Only the stone and its orbit move. The floor stays at the same pivot.
        const start=f.w*(f.h/2);
        assert.ok(f.color.slice(start).some(v=>v>>>24));
        assert.ok(f.color.subarray(start).every((v,i)=>v===other.color[start+i]));
      }
    }
    const restored=draw({});
    for(const plane of ['color','light'])assert.ok(f[plane].every((v,i)=>v===restored[plane][i]));
  });
}

for(const [key,source,pose] of [
  ['slime','critters/slime',35],
  ['snowflake','ice/snowflake-burst',22],
  ['orb','shadow/void-orb',19]
])test('remake-16 '+key+' keeps the registered drawing and original timeline',async()=>{
  const [original,...other]=entries.filter(e=>e.source===source);
  assert.equal(other.length,0);
  assert.equal(original.id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-16/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {frames,seed}=original;
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(frames,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else for(const n of [-1,frames]){
    const f=render(n,seed);
    assert.ok(!f.color.some(Boolean) && !f.light.some(Boolean));
  }
});

test('remake-16 slime landing keeps both layers inside the lower edge',async()=>{
  const {render}=await import('../tools/remake-16/slime.js');
  for(const n of [44,45,46]){
    const {color,light,w}=render(n,1);
    assert.ok(!color.subarray(-w).some(c=>c>>>24));
    assert.ok(!light.subarray(-w).some(Boolean));
  }
});

for(const [effect,id,key,seed,n] of accepted.filter(([,,key])=>['slime','snowflake','orb'].includes(key))){
  test('remake-16 '+key+' honours editor controls and restores the approved pose',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(changed){
      cue.options={...defaults,...changed};
      const project=createCatalogCueProject(cue,1);
      const frame=renderProject(project,n/30,{compiled:compileProject(project),planesOnly:true}).frame;
      return frame;
    }
    const f=draw({});
    const changed=key==='slime'?[{hop:12},{hop:36}]:key==='snowflake'?[{count:1},{count:18}]:[{palette:['#321c89','#a8531e']}];
    for(const opts of changed){
      const other=draw(opts);
      assert.deepEqual([other.w,other.h],[f.w,f.h]);
      assert.ok(other.color.some((v,i)=>v!==f.color[i]));
    }
    const restored=draw({});
    for(const plane of ['color','light'])assert.ok(f[plane].every((v,i)=>v===restored[plane][i]));
  });
}

for(const [key,source,pose] of [
  ['fish','critters/fish-school',128],
  ['torch','fire/torch',18],
  ['shield','scifi/force-field',18]
])test('remake-17 '+key+' keeps the registered drawing and original timeline',async()=>{
  const [original,...other]=entries.filter(e=>e.source===source);
  assert.equal(other.length,0);
  assert.equal(original.id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-17/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {frames,seed}=original;
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(frames,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else for(const n of [-1,frames]){
    const f=render(n,seed);
    assert.ok(!f.color.some(Boolean) && !f.light.some(Boolean));
  }
});

for(const [effect,id,key,seed,n] of accepted.filter(([,,key])=>['fish','torch','shield'].includes(key))){
  test('remake-17 '+key+' honours editor controls and restores the approved pose',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(changed){
      cue.options={...defaults,...changed};
      const project=createCatalogCueProject(cue,1);
      const frame=renderProject(project,n/30,{compiled:compileProject(project),planesOnly:true}).frame;
      return frame;
    }
    const f=draw({});
    const dye=['#81ffad','#9c1cde','#ff628c'];
    const changed=key==='fish'?[{stripe:dye}]:key==='torch'?[{iron:dye},{wood:dye}]:[{radius:22},{radius:66},{sparks:dye}];
    for(const opts of changed){
      const other=draw(opts);
      assert.deepEqual([other.w,other.h],[f.w,f.h]);
      assert.ok(other.color.some((v,i)=>v!==f.color[i]));
    }
    const restored=draw({});
    for(const plane of ['color','light'])assert.ok(f[plane].every((v,i)=>v===restored[plane][i]));
  });
}

for(const [key,source,pose] of [
  ['frog','critters/frog',42],
  ['potion','pickups/potion',22],
  ['implosion-refined','explosions/implosion',13]
])test('remake-18 '+key+' keeps the registered drawing and original timeline',async()=>{
  const [original,...other]=entries.filter(e=>e.source===source);
  assert.equal(other.length,0);
  assert.equal(original.id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-18/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {frames,seed}=original;
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(frames,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else for(const n of [-1,frames]){
    const f=render(n,seed);
    assert.ok(!f.color.some(Boolean) && !f.light.some(Boolean));
  }
});

for(const [effect,id,key,seed,n] of accepted.filter(([,,key])=>['frog','potion','implosion-refined'].includes(key))){
  test('remake-18 '+key+' honours editor controls and restores the approved pose',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(changed){
      cue.options={...defaults,...changed};
      const project=createCatalogCueProject(cue,1);
      const frame=renderProject(project,n/30,{compiled:compileProject(project),planesOnly:true}).frame;
      return frame;
    }
    const f=draw({});
    const dye=['#81ffad','#9c1cde','#ff628c'];
    const changed=key==='frog'?[{palette:dye},{belly:dye}]:[{palette:dye}];
    for(const opts of changed){
      const other=draw(opts);
      assert.deepEqual([other.w,other.h],[f.w,f.h]);
      assert.ok(other.color.some((v,i)=>v!==f.color[i]));
    }
    const restored=draw({});
    for(const plane of ['color','light'])assert.ok(f[plane].every((v,i)=>v===restored[plane][i]));
  });
}

for(const key of ['implosion','implosion-refined'])test('remake-18 '+key+' holds a single point before releasing its shock front',async()=>{
  const {render}=await import('../tools/remake-18/'+key+'.js');
  function radius(n){
    const {w,h,color}=render(n,2);
    let far=0;
    for(let i=0;i<color.length;i++)if(color[i]>>>24){
      far=Math.max(far,Math.hypot(i%w+.5-w/2,Math.floor(i/w)+.5-h/2));
    }
    return far;
  }
  assert.ok(radius(22)>30);
  for(let n=24;n<=30;n++){
    const r=radius(n);
    // The refinement surrounds the point with three small, contracting arcs.
    assert.ok(r>0&&r<(key==='implosion'?12:15));
  }
  assert.ok(radius(31)>40);
  assert.ok(radius(34)>75);
  const last=render(49,2);
  assert.ok(!last.color.some(Boolean)&&!last.light.some(Boolean));
});

test('remake-18 implosion refinement opens the vortex without moving the point or changing the canvas',async()=>{
  const {render:first}=await import('../tools/remake-18/implosion.js');
  const {render}=await import('../tools/remake-18/implosion-refined.js');
  // Count coverage in the centre separately from the passing debris.
  function coverage({w,h,color},inside){
    let alpha=0;
    for(let i=0;i<color.length;i++){
      const x=i%w+.5-w/2,y=Math.floor(i/w)+.5-h/2;
      if((x*x+y*y<90*90)===inside)alpha+=color[i]>>>24;
    }
    return alpha;
  }
  for(const seed of [2,1,43]){
    for(const n of [7,13]){
      const f=render(n,seed),prev=first(n,seed);
      assert.deepEqual([f.w,f.h],[prev.w,prev.h]);
      assert.equal(f.color.length,f.w*f.h);
      assert.equal(f.light.length,f.w*f.h);
      const alpha=coverage(f,true);
      assert.ok(alpha>0&&alpha<coverage(prev,true));
    }
    const point=render(27,seed);
    assert.ok(point.color[point.w*point.h/2+point.w/2]>>>24);
  }
  const burst=render(31);
  assert.ok(coverage(burst,true)>coverage(first(31),true));
  assert.ok(coverage(render(41),false)>coverage(first(41),false));
  for(const n of [-1,49,50]){
    const f=render(n,2);
    assert.ok(!f.color.some(Boolean)&&!f.light.some(Boolean));
  }
  assert.deepEqual(render(31,2),burst);
});

for(const [key,source,pose] of [
  ['bat','critters/bat',18],
  ['snake','critters/snake',12],
  ['heal','holy/heal-aoe',24]
])test('remake-19 '+key+' keeps the registered drawing and original timeline',async()=>{
  const [original,...other]=entries.filter(e=>e.source===source);
  assert.equal(other.length,0);
  assert.equal(original.id,accepted.find(a=>a[2]===key)[1]);
  const {render}=await import('../tools/remake-19/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {frames,seed}=original;
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(frames,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else for(const n of [-1,frames]){
    const f=render(n,seed);
    assert.ok(!f.color.some(Boolean) && !f.light.some(Boolean));
  }
});

test('remake-19 heal rolls out from the original centre, reaches the rim and clears',async()=>{
  const {render}=await import('../tools/remake-19/heal.js');
  const {meta}=await import('../upstream/src/fx/holy/heal-aoe.js');
  const radius=2*meta.options.reach;
  for(const n of [10,16,24,39]){
    const f=render(n,6);
    const edge=radius*(1-(1-(n-9)/30)**3);
    for(const sign of [-1,1]){
      const x=2*meta.origin[0]+sign*edge;
      let hit=false;
      for(let y=205;y<=211;y++)for(let i=Math.round(x)-2;i<=Math.round(x)+2;i++){
        if(f.color[y*f.w+i]>>>24)hit=true;
      }
      assert.ok(hit,'missing front at '+x+' on frame '+n);
    }
  }
  const last=render(86,6);
  assert.ok(!last.color.some(Boolean)&&!last.light.some(Boolean));
});

for(const [effect,id,key,seed,n] of accepted.filter(([,,key])=>['bat','snake','heal'].includes(key))){
  test('remake-19 '+key+' honours editor controls and restores the approved pose',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(changed){
      cue.options={...defaults,...changed};
      const project=createCatalogCueProject(cue,1);
      const frame=renderProject(project,n/30,{compiled:compileProject(project),planesOnly:true}).frame;
      return frame;
    }
    const f=draw({});
    const dye=['#81ffad','#9c1cde','#ff628c'];
    const changed=key==='heal'?[{palette:dye}]:[{palette:dye},{[key==='bat'?'eyes':'belly']:dye}];
    for(const opts of changed){
      const other=draw(opts);
      assert.deepEqual([other.w,other.h],[f.w,f.h]);
      assert.ok(other.color.some((v,i)=>v!==f.color[i]));
    }
    const restored=draw({});
    for(const plane of ['color','light'])assert.ok(f[plane].every((v,i)=>v===restored[plane][i]));
  });
}

test('remake-19 healing reach follows the floor plane at 1x',()=>{
  const cue=createGuidedCue('pixelfx-holy-heal-aoe');
  for(const reach of [52,156,104]){
    cue.options={...cue.options,edition:'sprouting-ring',reach,seed:6,studioScale:1};
    const p=createCatalogCueProject(cue,1);
    const f=renderProject(p,39/30,{compiled:compileProject(p),planesOnly:true}).frame;
    let edge=0,front=0;
    f.color.forEach((c,i)=>{
      if((c>>>24)<7)return;
      edge=Math.max(edge,Math.abs(i%f.w-f.w/2));
      front=Math.max(front,Math.floor(i/f.w)-f.h/2);
    });
    assert.ok(Math.abs(edge-reach)<=3);
    assert.ok(Math.abs(front-reach/5)<=2);
  }
});

for(const [key,source,pose] of [
  ['ghost','critters/ghost',28],
  ['candle','fire/candle',43],
  ['candle-refined','fire/candle',50],
  ['curse','shadow/curse',29]
])test('remake-20 '+key+' keeps its timeline and registration status',async()=>{
  const rows=entries.filter(e=>e.source===source);
  assert.equal(rows.length,1);
  const approved=key==='candle'?'candle-refined':key;
  assert.equal(rows[0].id,accepted.find(a=>a[2]===approved)[1]);
  const original=rows[0];
  const {render}=await import('../tools/remake-20/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {frames,seed}=original;
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(x=>2*x));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(frames,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else for(const n of [-1,frames]){
    const f=render(n,seed);
    assert.ok(!f.color.some(Boolean) && !f.light.some(Boolean));
  }
});

for(const [effect,id,key,seed,n] of accepted.filter(([,,key])=>['ghost','curse','candle-refined'].includes(key))){
  test('remake-20 '+key+' honours editor controls and restores the approved pose',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(changed){
      cue.options={...defaults,...changed};
      const project=createCatalogCueProject(cue,1);
      const frame=renderProject(project,n/30,{compiled:compileProject(project),planesOnly:true}).frame;
      return frame;
    }
    const f=draw({});
    const dye=['#81ffad','#9c1cde','#ff628c'];
    const changed=key==='candle-refined'?[{palette:dye},{wax:dye},{brass:dye},{root:dye}]:key==='curse'?[{palette:dye},{bone:dye}]:[{palette:dye},{hover:7},{hover:21}];
    for(const opts of changed){
      const other=draw(opts);
      assert.deepEqual([other.w,other.h],[f.w,f.h]);
      assert.ok(other.color.some((v,i)=>v!==f.color[i]));
      if(key==='candle-refined'&&opts.brass){
        const upper=(f.h/2-7)*f.w;
        assert.deepEqual(other.color.subarray(0,upper),f.color.subarray(0,upper),'brass must leave the wax and flame intact');
      }
    }
    const restored=draw({});
    for(const plane of ['color','light'])assert.ok(f[plane].every((v,i)=>v===restored[plane][i]));
  });
}

test('remake-20 original curse includes the stock actor tint before the skull breaks',async()=>{
  const {createFx,createFrame}=await import('../upstream/src/core/fx.js');
  const curse=await import('../upstream/src/fx/shadow/curse.js');
  const cue=createGuidedCue('pixelfx-shadow-curse');
  const p=createCatalogCueProject(cue,1),compiled=compileProject(p);
  const fx=createFx(curse,{x:p.width/2,y:p.height/2,seed:9});
  for(let i=0;i<34;i++)fx.update(1/30);
  const a=createFrame(p.width,p.height);fx.draw(a);
  const b=renderProject(p,34/30,{compiled,planesOnly:true}).frame;
  assert.ok(a.color.some((c,i)=>(c>>>24)&&i/p.width>p.height/2-24));
  assert.deepEqual(a.color,b.color);
  assert.ok(a.light.every((v,i)=>!((v^b.light[i])&0xffffff)));
});

test('remake-20 candle refinement moves the airborne halo to light and keeps the solid drawing',async()=>{
  const {render:first}=await import('../tools/remake-20/candle.js');
  const {render:refined}=await import('../tools/remake-20/candle-refined.js');
  for(const n of [0,36,50,85,119]){
    const before=first(n,2),after=refined(n,2);
    let airborne=0;
    before.color.forEach((color,i)=>{
      if((color>>>24)===255||(after.color[i]>>>24)===255)assert.equal(after.color[i],color);
      if(color>>>24 && !(after.color[i]>>>24) && (after.light[i]&0xffffff))airborne++;
    });
    assert.ok(airborne>2500);
  }
});

for(const [key,source,pose] of [
  ['bird','critters/bird',22],
  ['eyeball','critters/eyeball',38],
  ['hologram','scifi/hologram',15]
])test('remake-21 '+key+' loops on its original clock as an optional edition',async()=>{
  const listed=entries.filter(e=>e.source===source);
  assert.deepEqual(listed.map(e=>e.id),[accepted.find(a=>a[2]===key)[1]]);
  const [{seed,frames}]=listed;
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {render}=await import('../tools/remake-21/'+key+'.js');
  assert.ok(meta.loop);
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>v*2));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  assert.deepEqual(render(pose+frames,seed),a);
  assert.deepEqual(render(-1,seed),render(frames-1,seed));
});

test('remake-21 hologram splits the signal above a stationary emitter',async()=>{
  const {render}=await import('../tools/remake-21/hologram.js');
  const normal=render(15,21),broken=render(79,21);
  const magenta=c=>(c>>>24)>0 && (c&255)>125 && (c&255)>(c>>>8&255)+35 && (c>>>16&255)>150;
  assert.ok(!normal.color.some(magenta));
  assert.ok(broken.color.some(magenta));
  const floor=172*broken.w;
  const other=render(79,2);
  for(const key of ['color','light'])assert.deepEqual(broken[key].subarray(floor),other[key].subarray(floor));
});

for(const [effect,id,key,seed,poster] of accepted.filter(([,,k])=>['bird','eyeball','hologram','shard','xp','grid'].includes(k))){
  test((['shard','xp','grid'].includes(key)?'remake-23 ':'remake-21 ')+key+' honours its original controls and restores the approved drawing',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    const dye=['#cc2255','#2ac48e','#e6f455'];
    function draw(patch,n){
      cue.options={...defaults,...patch};
      const p=createCatalogCueProject(cue,1);
      return renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame;
    }
    const n=key==='hologram'?79:poster;
    const a=draw({},n);
    const controls=key==='bird'?[{breast:dye}]:key==='eyeball'?[{flesh:dye},{iris:dye},{hover:24},{hover:72}]:key==='hologram'?[{metal:dye},{split:'#00ff55'}]:key==='grid'?[{metal:dye}]:[];
    for(const opts of [{palette:dye},...controls]){
      const b=draw(opts,n);
      assert.deepEqual([b.w,b.h],[a.w,a.h]);
      assert.ok(b.color.some((v,i)=>v!==a.color[i]),Object.keys(opts)[0]);
      if(opts.hover){
        const start=b.w*(b.h/2-4);
        assert.deepEqual(b.color.subarray(start),a.color.subarray(start),'ground shadow stays fixed');
        const top=f=>Math.floor(f.color.findIndex(c=>c>>>24)/f.w);
        assert.equal(top(b)-top(a),2*(48-opts.hover));
      }
    }
    const restored=draw({},n);
    assert.deepEqual(restored.color,a.color);
    assert.deepEqual(restored.light,a.light);
  });
}

for(const [key,source,pose] of [
  ['wisp','critters/wisp',14],
  ['flying-skull','critters/flying-skull',65],
  ['sigil','shadow/hex-sigil',66]
])test('remake-22 '+key+' keeps the original clock and intended registration',async()=>{
  const listed=entries.filter(e=>e.source===source);
  assert.deepEqual(listed.map(e=>e.id),[accepted.find(a=>a[2]===(key==='sigil'?'sigil-refined':key))[1]]);
  const [{seed,frames}]=listed;
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {render}=await import('../tools/remake-22/'+key+'.js');
  assert.equal(meta.loop,key!=='sigil');
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>v*2));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(pose+frames,seed),a);
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else{
    for(const index of [-1,0,frames-2,frames-1,frames]){
      const f=render(index,seed);
      assert.ok(!f.color.some(Boolean)&&!f.light.some(Boolean));
    }
    const flash=render(78,seed),fall=render(103,seed);
    assert.ok(flash.light.filter(Boolean).length>a.light.filter(Boolean).length);
    assert.ok(fall.color.subarray(218*a.w).some(c=>c>>>24));
  }
});

for(const [effect,id,key,seed,poster] of accepted.filter(([,,k])=>['wisp','flying-skull'].includes(k))){
  test('remake-22 '+key+' moves above the same ground and restores its approved colours',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    const draw=patch=>{
      cue.options={...defaults,...patch};
      const p=createCatalogCueProject(cue,1);
      return renderProject(p,poster/30,{compiled:compileProject(p),planesOnly:true}).frame;
    };
    const a=draw({});
    const dye=['#2515af','#6ee561','#ffe1ef'];
    for(const field of key==='wisp'?['palette']:['palette','bone']){
      assert.ok(draw({[field]:dye}).color.some((v,i)=>v!==a.color[i]),field);
    }
    const phase=4*Math.PI*poster/(key==='wisp'?96:72);
    const bob=key==='wisp'?Math.round(20*Math.sin(phase)):-Math.round(6*Math.sin(phase+.5));
    // The same floor row stays occupied when the flame rises. Its brightness can vary.
    const cells=(f,dy)=>f.color.subarray((f.h/2+dy)*f.w,(f.h/2+dy+1)*f.w);
    for(const hover of [defaults.hover/2,defaults.hover*1.5]){
      const b=draw({hover});
      assert.deepEqual([b.w,b.h],[a.w,a.h]);
      assert.ok(cells(b,0).some(c=>c>>>24));
      assert.ok(cells(b,-2*hover-bob).some(c=>(c>>>24)>200));
      assert.ok(b.color.some((v,i)=>v!==a.color[i]));
    }
    if(key==='flying-skull'){
      const air=draw({floor:false});
      assert.ok(!cells(air,0).some(c=>c>>>24));
      assert.ok(!air.light.subarray(air.w*air.h/2).some(Boolean));
      assert.ok(cells(air,-2*defaults.hover-bob).some(c=>(c>>>24)>200));
    }
    const restored=draw({});
    assert.deepEqual(restored.color,a.color);
    assert.deepEqual(restored.light,a.light);
  });
}

test('remake-22 sigil keeps the drawing, opens up the flash and changes the smoke above the debris',async()=>{
  const {render:first}=await import('../tools/remake-22/sigil.js');
  const {render:refined}=await import('../tools/remake-22/sigil-refined.js');
  const {frameToRGBA}=await import('../src/core/runtime.js');
  for(const n of [26,66,77])assert.deepEqual(refined(n),first(n,7));
  // Count near-white pixels in the 40 by 40 cell window around the centre.
  function white(f){
    let count=0;
    const channels=frameToRGBA(f,'composite','#dee4ee');
    for(let y=104;y<144;y++)for(let x=148;x<188;x++){
      const j=(y*f.w+x)*4;
      if(Math.min(channels[j],channels[j+1],channels[j+2])>=248)count++;
    }
    return count;
  }
  for(const n of [78,79,80,81]){
    const b=refined(n);
    assert.ok(white(b)<white(first(n))*.8);
    assert.ok(b.light.some(Boolean));
  }
  for(const n of [103,111]){
    const a=first(n),b=refined(n);
    assert.deepEqual(b.light,a.light);
    assert.ok(b.color.some((c,i)=>c!==a.color[i]));
    assert.deepEqual(b.color.subarray(208*b.w),a.color.subarray(208*a.w));
  }
  for(const n of [-1,124,125,126]){
    const b=refined(n);
    assert.ok(!b.color.some(Boolean)&&!b.light.some(Boolean));
  }
});


for(const [key,source,pose] of [
  ['shard','pickups/crystal-shard',38],
  ['xp','pickups/xp-orb',20],
  ['grid','scifi/laser-grid',36]
])test('remake-23 '+key+' loops on its original clock with its approved edition',async()=>{
  const listed=entries.filter(e=>e.source===source);
  assert.deepEqual(listed.map(e=>e.id),[accepted.find(a=>a[2]===key)[1]]);
  const [{seed,frames}]=listed;
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {render}=await import('../tools/remake-23/'+key+'.js');
  assert.ok(meta.loop);
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>v*2));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  assert.deepEqual(render(pose+frames,seed),a);
  assert.deepEqual(render(-1,seed),render(frames-1,seed));
});


for(const [key,source,pose] of [
  ['spin','pickups/coin-spin',21],
  ['drop','spawn/coin-drop',12],
  ['collect','ui/coin-collect',27]
])test('remake-24 '+key+' keeps its original clock and intended registration',async()=>{
  const listed=entries.filter(e=>e.source===source);
  assert.deepEqual(listed.map(e=>e.id),[accepted.find(a=>a[2]===(key==='spin'?'spin-refined':key))[1]]);
  const {seed,frames}=listed[0];
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {render}=await import('../tools/remake-24/'+(key==='spin'?'spin-refined':key)+'.js');
  assert.equal(meta.loop,key==='spin');
  assert.equal(frames,Math.ceil(meta.duration*30-1e-9));
  const a=render(pose,seed);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>v*2));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose),a);
  if(meta.loop){
    assert.deepEqual(render(pose+frames,seed),a);
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else{
    const last=render(frames-1,seed);
    assert.ok(!last.color.some(Boolean)&&!last.light.some(Boolean));
  }
});


test('remake-24 collect lights one notch for each arrival and folds away',async()=>{
  const {render}=await import('../tools/remake-24/collect.js');
  const arrivals=[26,29,31,33,35,38,40,42,44,47];
  for(let n=25;n<=48;n++){
    const f=render(n,4);
    const lit=arrivals.filter(t=>t<=n).length;
    for(let i=0;i<10;i++)assert.equal((f.color[63*f.w+272+6*i]&255)>200,i<lit,'frame '+n+' notch '+i);
  }
  const folded=render(66,4);
  assert.ok(!folded.color.some(Boolean)&&!folded.light.some(Boolean));
});

for(const [effect,id,key,seed] of accepted.filter(([,,k])=>['drop','collect','spin-refined'].includes(k))){
  test('remake-24 '+key+' keeps the original controls and restores the approved drawing',()=>{
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    const dye=['#d60933','#0467ea','#069387'];
    function draw(patch,n){
      cue.options={...defaults,...patch};
      const p=createCatalogCueProject(cue,1);
      return renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame;
    }
    const sample=key==='drop'?12:key==='spin-refined'?9:27;
    const base=draw({},sample);
    const patches=key==='drop'?[{coins:1},{coins:14},{smoke:dye}]:key==='spin-refined'?[]:[{count:1},{count:12},{from:1},{from:24}];
    for(const patch of [{palette:dye},...patches]){
      const b=draw(patch,sample);
      assert.deepEqual([b.w,b.h],[base.w,base.h]);
      assert.ok(base.color.some((c,i)=>c!==b.color[i]),Object.keys(patch)[0]);
    }
    if(key==='collect'){
      const cap=draw({count:12},54);
      const high=draw({count:20},54);
      for(const plane of ['color','light'])assert.deepEqual(cap[plane],high[plane]);
    }else if(key==='drop'){
      for(const count of [1,14]){
        const last=draw({coins:count},89);
        assert.ok(!last.color.some(Boolean)&&!last.light.some(Boolean));
      }
    }
    const restored=draw({},sample);
    for(const plane of ['color','light'])assert.deepEqual(restored[plane],base[plane]);
  });
}

test('remake-24 spin keeps the coin and separates its floor reflection from colour',async()=>{
  const {render:first}=await import('../tools/remake-24/spin.js');
  const {render:refined}=await import('../tools/remake-24/spin-refined.js');
  for(const n of [0,4,9,12,17,21,33,45,47]){
    const a=first(n,3),b=refined(n,3);
    assert.deepEqual([b.w,b.h],[112,112]);
    for(const plane of ['color','light']){
      assert.deepEqual(b[plane].subarray(0,89*b.w),a[plane].subarray(0,89*b.w));
      assert.deepEqual(b[plane].subarray(103*b.w),a[plane].subarray(103*b.w));
    }
    assert.deepEqual(b,refined(n+48));
    if(n===0){
      const outsideShadow=f=>f.color.slice(96*f.w,96*f.w+36);
      assert.ok(outsideShadow(a).some(c=>c>>>24));
      assert.ok(!outsideShadow(b).some(c=>c>>>24));
      assert.ok(b.light.subarray(96*b.w,97*b.w).some(Boolean));
    }
  }
});

for(const [effect,id,key,seed,pose] of accepted.filter(([,,k])=>['gem','key-refined','loot-refined','heart','star','burst'].includes(k))){
  const folder=['heart','star','burst'].includes(key)?'remake-26':'remake-25';
  test(folder+' '+key+' keeps the original clock and restores the approved palette',async()=>{
    const {render}=await import('../tools/'+folder+'/'+key+'.js');
    const entry=entries.find(e=>e.id===id);
    const {frames}=entry;
    const {meta}=await import('../upstream/src/fx/'+entry.source+'.js');
    assert.equal(meta.loop,key!=='burst');
    assert.equal(frames,Math.round(meta.duration*30));
    const a=render(pose);
    assert.deepEqual([a.w,a.h],meta.size.map(v=>v*2));
    assert.ok(a.color.some(c=>c>>>24));
    render(pose+1,seed+1);
    assert.deepEqual(render(pose,seed),a);
    if(meta.loop){
      assert.deepEqual(render(pose+frames,seed),a);
      assert.deepEqual(render(-1,seed),render(frames-1,seed));
    }else{
      for(const n of [-1,frames-1,frames]){
        const end=render(n,seed);
        assert.ok(!end.color.some(Boolean)&&!end.light.some(Boolean));
      }
    }
    const cue=createGuidedCue(effect);
    const defaults={...cue.options,edition:id,seed,studioScale:2};
    function draw(patch){
      cue.options={...defaults,...patch};
      const p=createCatalogCueProject(cue,1);
      return renderProject(p,pose/30,{compiled:compileProject(p),planesOnly:true}).frame;
    }
    const base=draw({});
    const tinted=draw({palette:['#d60933','#0467ea','#069387']});
    assert.ok(base.color.some((c,i)=>c!==tinted.color[i]));
    assert.deepEqual(draw({}),base);
  });
}

for(const [key,source,seed,pose] of [
  ['bubbles','water/bubbles',4,55],
  ['drip','water/drip',1,23],
  ['rain','water/rain-splash',9,35]
])test('remake-27 '+key+' is approved and follows the original clock',async()=>{
  const {render}=await import('../tools/remake-27/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {frames}=entries.find(e=>e.source===source);
  assert.equal(frames,Math.round(meta.duration*30));
  const a=render(pose);
  assert.deepEqual([a.w,a.h],meta.size.map(v=>v*2));
  assert.ok(a.color.some(c=>c>>>24));
  for(const plane of [a.color,a.light]){
    assert.ok(plane instanceof Uint32Array);
    assert.equal(plane.length,a.w*a.h);
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose,seed),a);
  if(meta.loop){
    assert.deepEqual(render(pose+frames,seed),a);
    assert.deepEqual(render(-1,seed),render(frames-1,seed));
  }else{
    for(const n of [-1,frames-1,frames]){
      const last=render(n,seed);
      assert.ok(!last.color.some(Boolean)&&!last.light.some(Boolean));
    }
  }
});

for(const [key,source,seed,n,folder] of [
  ['blunt','impacts/blunt-hit',9,8,28],['whip','melee/whip-crack',3,14,34],
  ['quest','ui/quest-complete',8,25,36],['alert','ui/exclamation',3,4,37],
  ['confused','status/confused',6,49,38],['sleep','status/sleep',3,30,38]
])test('remake-39 '+key+' selects the revised drawing only',async()=>{
  const {render}=await import('../tools/remake-39/'+key+'-refined.js');
  const first=(await import('../tools/remake-'+folder+'/'+key+'.js')).render;
  const [entry,...other]=entries.filter(e=>e.source===source);
  assert.deepEqual(other,[]);
  assert.equal(entry.id,accepted.find(r=>r[2]==='series-'+key+'-refined')[1]);
  const {frames}=entry;
  const a=render(n,seed),b=first(n,seed);
  assert.equal(a.h,b.h);
  assert.equal(a.w,b.w+(key==='whip'?32:0));
  assert.ok(a.color.some(c=>c>>>24));
  if(key==='whip'){
    for(const plane of ['color','light'])for(let y=0;y<a.h;y++){
      assert.deepEqual(a[plane].subarray(y*a.w,y*a.w+b.w),b[plane].subarray(y*b.w,(y+1)*b.w));
    }
    const extended=render(n,seed,114);
    const narrow=first(n,seed,114);
    // The old two-pixel guard also clipped two cells just inside its right edge.
    const recovered=extended.color.filter((c,i)=>{
      const x=i%extended.w,y=Math.floor(i/extended.w);
      return c>>>24&&(x>=narrow.w||!(narrow.color[y*narrow.w+x]>>>24));
    });
    assert.equal(recovered.length,16);
  }else assert.ok(a.color.some((c,i)=>c!==b.color[i]));
  if(key==='confused'||key==='sleep')assert.deepEqual(render(n+frames,seed),a);
  else{
    const last=render(key==='alert'?frames-1:frames,seed);
    assert.ok(!last.color.some(Boolean)&&!last.light.some(Boolean));
  }
  assert.deepEqual(render(n),a);
});

for(const [effect,id,n,changes] of [
  ['spawn-respawn-beam','restoring-beam',24,{width:20}],
  ['spawn-disintegrate','windborne-shards',42,{wind:1.4}],
  ['spawn-disintegrate','windborne-shards',41,{accent:['#446622','#66ae84','#aaffcc']}],
  ['spawn-soul-rise','rising-spirit',50,{height:35}],
  ['status-burning','flaring-embers',12,{char:['#0d4055','#437588','#78bdda']}],
  ['status-burning','flaring-embers',9,{smoke:'#d9ba87'}],
  ['status-poisoned','clinging-venom',27,{veins:'#e02156'}],
  ['status-rage','seething-cracks',9,{heat:['#330a33','#772a90','#f759c4','#fff8fd']}],
  ['status-rage','seething-cracks',6,{steam:'#79d2cd'}],
  ['status-haste','streaming-afterimages',3,{dust:'#ffbe80'}],
  ['status-slowed','weighted-clock',16,{palette:['#091f19','#153227','#164539','#296045','#37a084','#61cfa1','#aae0bb','#effff1']}],
  ['lightning-electrified','grounded-arcs',7,{sparks:['#fff7dc','#ffd58a','#ff8959','#ef453c']}],
  ['holy-divine-shield','gilded-sphere',20,{radius:36}],
  ['holy-sunburst','radiant-spokes',16,{rays:12}],
  ['impacts-blunt-hit','rebounding-dust',3,{height:33}],
  ['melee-whip-crack','braided-whip',14,{length:114}],
  ['water-drip','crowned-drop',22,{height:93}],
  ['impacts-crit-hit','cleaved-star',5,{aim:Math.PI}],
  ['projectiles-rocket','rolling-exhaust',14,{speed:180}],
  ['ui-combo-counter','timed-combo',15,{count:10}],
  ['impacts-hit-flash','spreading-shock',2,{side:-1}],
  ['impacts-hit-flash','spreading-shock',2,{lines:3}],
  ['projectiles-muzzle-smg','shoved-smoke',12,{height:20}],
  ['projectiles-muzzle-smg','shoved-smoke',12,{brass:['#123a2e','#1c8c5c','#41d9a4','#9fffe3']}],
  ['projectiles-muzzle-smg','shoved-smoke',12,{smoke:['#262e22','#3c4e36','#53744a','#6a965e','#84ac78','#a8c89e','#ccdfc6']}],
  ['projectiles-energy-disc','hooked-saw',6,{size:8}],
  ['projectiles-energy-disc','hooked-saw',6,{teeth:6}],
  ['projectiles-energy-disc','hooked-saw',9,{speed:150}],
  ['spawn-poof','bitten-puff',13,{stars:['#41d9a4','#9fffe3','#ffffff']}]
])test('series control '+id+' survives a JSON round trip at 2x ('+Object.keys(changes).join(', ')+')',()=>{
  const cue=createGuidedCue('pixelfx-'+effect);
  const draw=options=>{
    const copy=structuredClone(cue);
    Object.assign(copy.options,{edition:id,studioScale:2},options);
    const p=createCatalogCueProject(JSON.parse(JSON.stringify(copy)),1);
    return renderProject(p,n/30,{compiled:compileProject(p),planesOnly:true}).frame;
  };
  const base=draw({}),f=draw(changes);
  assert.ok(f.color.some(c=>c>>>24));
  assert.ok(f.color.some((c,i)=>c!==base.color[i]));
  for(let j=0;j<f.w*f.h;j++)if(f.color[j]>>>24||f.light[j]&0xffffff){
    const x=j%f.w,y=Math.floor(j/f.w);
    if(x===0||x===f.w-1||y===0||y===f.h-1)assert.fail('edge at '+x+','+y);
  }
  assert.deepEqual(draw({}),base);
});

test('series posters draw both sides even when the original omits an editable seed',()=>{
  const added=accepted.filter(([, , , , ,folder])=>folder);
  assert.equal(added.length,118);
  for(const [,id] of added){
    const e=entries.find(v=>v.id===id);
    const image=createPair(e)(e.poster);
    assert.equal(image.sides.length,2,id);
    for(const {pixels} of image.sides){
      const first=pixels.slice(0,4);
      assert.ok(pixels.some((c,i)=>c!==first[i%4]),id);
    }
  }
});

test('the approved long whip retains the recovered sparks in the editor',async()=>{
  const cue=createGuidedCue('pixelfx-melee-whip-crack');
  Object.assign(cue.options,{edition:'braided-whip',length:114,studioScale:2});
  const p=createCatalogCueProject(cue,1);
  const {render}=await import('../tools/remake-39/whip-refined.js');
  const raw=render(14,3,114);
  const f=renderProject(p,14/30,{compiled:compileProject(p),planesOnly:true}).frame;
  const dx=f.w/2+p.layers.upstream.x-60,dy=f.h/2+p.layers.upstream.y-136;
  for(let i=0;i<raw.w*raw.h;i++){
    const x=dx+i%raw.w,y=dy+Math.floor(i/raw.w);
    if(raw.color[i]>>>24||raw.light[i]&0xffffff){
      assert.ok(x>=0&&x<f.w&&y>=0&&y<f.h);
      assert.equal(f.color[y*f.w+x],raw.color[i]);
      assert.equal(f.light[y*f.w+x]&0xffffff,raw.light[i]&0xffffff);
    }
  }
});

for(const [key,source,seed,pose,count] of [
  ['halo','holy/halo',5,5,60],
  ['shield','holy/divine-shield',8,20,72],
  ['sun','holy/sunburst',3,16,120]
])test('remake-40 '+key+' retains the approved loop at its original anchor',async()=>{
  const {render}=await import('../tools/remake-40/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const [entry,...others]=entries.filter(e=>e.source===source);
  assert.deepEqual(others,[]);
  assert.equal(entry.id,accepted.find(r=>r[2]==='series-'+key)[1]);
  assert.equal(entry.frames,count);
  assert.equal(meta.loop,true);
  const f=render(pose);
  assert.deepEqual([f.w,f.h],meta.size.map(x=>x*2));
  assert.ok(f.color.some(c=>c>>>24)&&f.light.some(c=>c&0xffffff));
  assert.deepEqual(render(pose+count,seed),f);
  assert.deepEqual(render(-1,seed),render(count-1,seed));
  render(pose+1,seed+1);
  assert.deepEqual(render(pose,seed),f);
});

for(const [key,source,seed,pose,count,loop] of [
  ['bless','holy/blessing',7,41,90,true],
  ['heal','holy/heal',2,23,57,false],
  ['level','ui/level-up',5,39,96,false]
])test('remake-41 '+key+' keeps the approved timing and separate actor planes',async()=>{
  const {render,halves}=await import('../tools/remake-41/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {over}=await import('../tools/remake-2/quiet-ink.js');
  const [entry,...others]=entries.filter(e=>e.source===source);
  assert.deepEqual(others,[]);
  assert.equal(entry.id,accepted.find(r=>r[2]==='series-'+key)[1]);
  assert.equal(entry.frames,count);
  assert.equal(meta.loop,loop);
  const f=render(pose);
  assert.deepEqual([f.w,f.h],meta.size.map(v=>2*v));
  assert.ok(f.color.some(c=>c>>>24));
  const {back,front}=halves(pose,seed);
  for(let i=0;i<front.color.length;i++){
    const c=front.color[i];
    if(c)over(back.color,i,(c|0xff000000)>>>0,(c>>>24)/255);
  }
  assert.deepEqual(back.color,f.color);
  assert.deepEqual(front.light,f.light);
  assert.ok(!back.light.some(c=>c&0xffffff));
  if(loop){
    assert.deepEqual(render(pose+count,seed),f);
    assert.deepEqual(render(-1,seed),render(count-1,seed));
  }else for(const n of [-1,count]){
    const end=render(n,seed);
    assert.ok(!end.color.some(Boolean)&&!end.light.some(Boolean));
  }
  render(pose+1,seed+1);
  assert.deepEqual(render(pose,seed),f);
});

for(const [key,source,seed,pose,count,folder='remake-42'] of [
  ['leaves','weather/falling-leaves',8,77,300],
  ['blossom','weather/cherry-blossoms',12,114,300],
  ['blossom-refined','weather/cherry-blossoms',12,100,300],
  ['fireflies','weather/fireflies',2,90,360],
  ['rain','weather/rain',4,96,240,'remake-43'],
  ['snow','weather/snow',6,144,360,'remake-43'],
  ['blizzard','weather/blizzard',9,85,240,'remake-43'],
  ['clouds','weather/clouds',7,184,360,'remake-44'],
  ['fog','weather/fog',5,144,360,'remake-44'],
  ['rays','weather/god-rays',3,220,300,'remake-44'],
  ['aurora','weather/aurora',3,144,360,'remake-45'],
  ['aurora-refined','weather/aurora',3,144,360,'remake-45'],
  ['stars','weather/shooting-stars',4,167,300,'remake-45'],
  ['storm','weather/storm',5,91,300,'remake-45']
])test(folder+' '+key+' has the expected registration and wraps at the original duration',async()=>{
  const {render}=await import('../tools/'+folder+'/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const listed=entries.filter(e=>e.source===source);
  assert.equal(listed.length,1);
  if(source==='weather/aurora')assert.equal(listed[0].id,'flowing-curtains');
  if(source==='weather/cherry-blossoms')assert.equal(listed[0].id,'drifting-blossoms');
  assert.equal(listed[0].frames,count);
  assert.equal(meta.loop,true);
  assert.equal(meta.duration*meta.fps,count);
  assert.equal(meta.options.seed,seed);
  const f=render(pose);
  assert.deepEqual([f.w,f.h],meta.size.map(v=>2*v));
  assert.equal(f.color.length,f.w*f.h);
  assert.equal(f.light.length,f.w*f.h);
  assert.ok(f.color.some(c=>c>>>24));
  if(key==='fireflies'||folder==='remake-45')assert.ok(f.light.some(c=>c&0xffffff));
  assert.deepEqual(render(count,seed),render(0,seed));
  assert.deepEqual(render(-1,seed),render(count-1,seed));
  assert.notDeepEqual(render(pose,seed+1).color,f.color);
  assert.deepEqual(render(pose,seed),f);
});

test('remake-43 rain density adjusts the selected rain without changing its palette or seed',()=>{
  const cue=createGuidedCue('pixelfx-weather-rain');
  const draw=density=>{
    const copy=structuredClone(cue);
    Object.assign(copy.options,{edition:'rippling-rain',density});
    const project=createCatalogCueProject(copy,1);
    assert.equal(project.params.upstream.seed,4);
    assert.deepEqual(project.params.upstream.palette,cue.options.palette);
    return renderProject(project,102/30,{compiled:compileProject(project),planesOnly:true}).frame;
  };
  const normal=draw(1);
  for(const value of [.5,1.5]){
    const other=draw(value);
    assert.notDeepEqual(other.color,normal.color);
    assert.notDeepEqual(other.light,normal.light);
  }
  assert.deepEqual(draw(1),normal);
});

for(const [key,source,seed,pose,count] of [
  ['haste','status/haste',4,14,36],
  ['slowed','status/slowed',7,14,72],
  ['electrified','lightning/electrified',5,3,60]
])test('remake-46 '+key+' keeps the approved art with a seamless clock and separate actor planes',async()=>{
  const {render,halves}=await import('../tools/remake-46/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {over}=await import('../tools/remake-2/quiet-ink.js');
  assert.equal(entries.filter(e=>e.source===source).length,1);
  assert.equal(meta.options.seed,seed);
  assert.equal(meta.duration*meta.fps,count);
  assert.ok(meta.loop);
  const f=render(pose);
  assert.deepEqual([f.w,f.h],meta.size.map(n=>2*n));
  assert.ok(f.color.some(c=>c>>>24));
  const {back,front}=halves(pose,seed);
  assert.equal(back.color.length,f.w*f.h);
  assert.equal(front.color.length,back.color.length);
  assert.ok(!back.light.some(c=>c&0xffffff));
  for(let i=0;i<front.color.length;i++){
    const c=front.color[i];
    if(c)over(back.color,i,(c|0xff000000)>>>0,(c>>>24)/255);
  }
  assert.deepEqual(back.color,f.color);
  assert.deepEqual(front.light,f.light);
  assert.deepEqual(render(count,seed),render(0,seed));
  assert.deepEqual(render(-1,seed),render(count-1,seed));
  assert.notDeepEqual(render(pose,seed+1),f);
  assert.deepEqual(render(pose+count,seed),f);
  assert.deepEqual(render(pose,seed),f);
});

for(const [key,source,seed,pose,count,folder,edition] of [
  ['charmed','status/charmed',8,40,72,47,'double-beat'],
  ['rage','status/rage',6,9,36,47,'seething-cracks'],
  ['cursed','status/cursed',9,28,72,47,'coalescing-skull'],
  ['burning','status/burning',3,7,36,48,'flaring-embers'],
  ['poisoned','status/poisoned',5,9,48,48,'clinging-venom'],
  ['bleeding','status/bleeding',5,29,72,48,'pulsing-drops'],
  ['frozen','status/frozen',4,24,60,49,'branching-frost'],
  ['arrival','arcane/blink-in',12,15,42,49,'spiral-arrival'],
  ['departure','arcane/blink-out',11,10,48,49,'shattering-departure'],
  ['respawn','spawn/respawn-beam',12,32,75,50,'restoring-beam'],
  ['disintegrate','spawn/disintegrate',5,30,102,50,'windborne-shards'],
  ['spirit','spawn/soul-rise',27,36,96,50,'rising-spirit'],
  ['scanner','scifi/scanner',22,30,96,51,'scanning-relief'],
  ['glitch','scifi/glitch',7,56,72,51,'torn-signal'],
  ['warp','scifi/warp-out',4,22,78,51,'unspooling-body']
])test('remake-'+folder+' '+key+' keeps its registration status with original timing and separate actor planes',async()=>{
  const {render,halves}=await import('../tools/remake-'+folder+'/'+key+'.js');
  const {meta}=await import('../upstream/src/fx/'+source+'.js');
  const {over}=await import('../tools/remake-2/quiet-ink.js');
  assert.ok(edition);
  assert.deepEqual(entries.filter(e=>e.source===source).map(e=>e.id),edition?[edition]:[]);
  assert.equal(meta.options.seed,seed);
  assert.equal(meta.duration*meta.fps,count);
  assert.equal(meta.loop,source.startsWith('status/')||key==='scanner'||key==='glitch');
  const f=render(pose);
  assert.deepEqual([f.w,f.h],meta.size.map(n=>2*n));
  assert.ok(f.color.some(c=>c>>>24));
  const {back,front}=halves(pose,seed);
  assert.equal(back.color.length,f.w*f.h);
  assert.equal(front.color.length,back.color.length);
  assert.ok(!back.light.some(c=>c&0xffffff));
  for(let i=0;i<front.color.length;i++){
    const c=front.color[i];
    if(c)over(back.color,i,(c|0xff000000)>>>0,(c>>>24)/255);
  }
  assert.deepEqual(back.color,f.color);
  assert.deepEqual(front.light,f.light);
  if(meta.loop){
    assert.deepEqual(render(count,seed),render(0,seed));
    assert.deepEqual(render(-1,seed),render(count-1,seed));
    assert.deepEqual(render(pose+count,seed),f);
  }else for(const n of [-1,count,pose+count]){
    const {back,front}=halves(n,seed);
    for(const layer of [render(n,seed),back,front]){
      assert.ok(!layer.color.some(Boolean)&&!layer.light.some(Boolean));
    }
  }
  assert.notDeepEqual(render(pose,seed+1),f);
  assert.deepEqual(render(pose,seed),f);
});
