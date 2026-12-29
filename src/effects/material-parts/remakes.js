import {approvedSeries} from './approved-series.js';
// These versions replace the complete drawing. They have no independently selectable sublayers.
// The original crop and pivot are logical pixels. Both art planes have twice their density.
import {art} from './generated/remake-art.js';
import {upstreamBundles} from '../upstream-bundles.js';

const seriesIds=new Set(approvedSeries.map(r=>r.id));
const choices=new Map([
  ...approvedSeries.map(({id,effect})=>[id,[effect,id]]),
  ['wind-and-stone',['pixelfx-nature-tornado','tornado']],
  ['golden-impact',['pixelfx-impacts-ground-slam','slam']],
  ['runic-pillar',['pixelfx-arcane-magic-circle-cast','magic']],
  ['faceted-fall',['pixelfx-ice-icicle-fall','icicle']],
  ['mist-crown',['pixelfx-water-geyser','geyser-refined']],
  ['curling-void',['pixelfx-shadow-dark-explosion','dark-dissolve']],
  ['petal-light',['pixelfx-nature-healing-bloom','bloom']],
  ['locking-grasp',['pixelfx-shadow-grasping-hands','hands-refined']],
  ['luminous-spores',['pixelfx-nature-spore-burst','spore-refined']],
  ['cascading-foam',['pixelfx-water-waterfall','waterfall']],
  ['forked-storm',['pixelfx-lightning-storm-cloud','storm']],
  ['orbiting-skulls',['pixelfx-shadow-necro-skulls','skulls']],
  ['bursting-oil',['pixelfx-nature-toxic-puddle','toxic']],
  ['tumbling-treasure',['pixelfx-pickups-chest-open','chest']],
  ['iridescent-wings',['pixelfx-critters-butterfly','butterfly']],
  ['refracted-ice',['pixelfx-ice-ice-crystal','crystal']],
  ['springy-slime',['pixelfx-critters-slime','slime']],
  ['drifting-crystals',['pixelfx-ice-snowflake-burst','snowflake']],
  ['inward-void',['pixelfx-shadow-void-orb','orb']],
  ['leaping-catch',['pixelfx-critters-frog','frog']],
  ['sloshing-elixir',['pixelfx-pickups-potion','potion']],
  ['spiral-rebound',['pixelfx-explosions-implosion','implosion-refined']],
  ['moonlit-wings',['pixelfx-critters-bat','bat']],
  ['winding-scales',['pixelfx-critters-snake','snake']],
  ['sprouting-ring',['pixelfx-holy-heal-aoe','heal']],
  ['rippling-sheet',['pixelfx-critters-ghost','ghost']],
  ['fractured-skull',['pixelfx-shadow-curse','curse']],
  ['wick-glow',['pixelfx-fire-candle','candle-refined']],
  ['soaring-feathers',['pixelfx-critters-bird','bird']],
  ['watchful-iris',['pixelfx-critters-eyeball','eyeball']],
  ['scanning-prism',['pixelfx-scifi-hologram','hologram']],
  ['trailing-wisp',['pixelfx-critters-wisp','wisp']],
  ['blazing-skull',['pixelfx-critters-flying-skull','flying-skull']],
  ['shattering-sigil',['pixelfx-shadow-hex-sigil','sigil-refined']],
  ['amber-facets',['pixelfx-pickups-crystal-shard','shard']],
  ['trailing-orb',['pixelfx-pickups-xp-orb','xp']],
  ['sweeping-lasers',['pixelfx-scifi-laser-grid','grid']],
  ['tumbling-coins',['pixelfx-spawn-coin-drop','drop']],
  ['golden-tally',['pixelfx-ui-coin-collect','collect']],
  ['gliding-reflection',['pixelfx-pickups-coin-spin','spin-refined']],
  ['ruby-facets',['pixelfx-pickups-gem-spin','gem']],
  ['silver-glint',['pixelfx-pickups-key-glint','key-refined']],
  ['surging-beacon',['pixelfx-pickups-loot-beam','loot-refined']],
  ['pulsing-heart',['pixelfx-pickups-heart-pickup','heart']],
  ['radiant-star',['pixelfx-pickups-power-star','star']],
  ['twinkling-burst',['pixelfx-pickups-collect-burst','burst']],
  ['silver-shoal',['pixelfx-critters-fish-school','fish']],
  ['pitch-flame',['pixelfx-fire-torch','torch']],
  ['resonant-dome',['pixelfx-scifi-force-field','shield']],
  ['warm-hearth',['pixelfx-campfire','campfire-refined']],
  ['ripple-crown',['pixelfx-water-splash','splash']],
  ['crystal-drain',['pixelfx-shadow-soul-drain','drain']],
  ['tidal-bell',['pixelfx-critters-jellyfish','jelly']],
  ['cracking-shell',['pixelfx-spawn-egg-hatch','hatch']],
  ['converging-rays',['pixelfx-holy-holy-pillar','pillar']],
  ['etching-splash',['pixelfx-nature-acid-splash','acid']],
  ['branching-glass',['pixelfx-lightning-plasma-ball','plasma']],
  ['orbiting-runes',['pixelfx-arcane-rune-circle','rune']],
  ['rolling-miasma',['pixelfx-nature-poison-cloud','poison']],
  ['banked-coals',['pixelfx-fire-brazier','brazier']],
  ['lifting-stones',['pixelfx-scifi-tractor-beam','tractor']],
  ['clear-current',['pixelfx-water-water-orb','orb-refined']],
  ['flickering-soul',['pixelfx-fire-spirit-flame','flame']],
  ['pulse-reactor',['pixelfx-scifi-energy-core','core']],
  ['falling-beads',['pixelfx-water-fountain','fountain']],
  ['thorn-lash',['pixelfx-nature-vine-whip','vine']],
  ['bent-starlight',['pixelfx-shadow-black-hole','blackhole']],
  ['rising-wings',['pixelfx-holy-resurrection','rebirth']],
  ['trailing-stars',['pixelfx-arcane-star-fall','starfall']],
  ['shattered-dial',['pixelfx-arcane-time-stop','clock']],
  ['coiling-tendrils',['pixelfx-shadow-shadow-tendrils','tendrils']],
  ['drifting-feathers',['pixelfx-holy-feather-burst','feathers']],
  ['pearl-corona',['pixelfx-shadow-eclipse','eclipse-radiant']],
  ['inward-spiral',['pixelfx-water-whirlpool','whirlpool-inward']],
  ['spiral-gate',['pixelfx-portal','portal']]
]);
export function isWholeRemake(effect,id){return choices.get(id)?.[0]===effect;}

// Called inside the portable effect. Source time, pivot, opacity and light come from Studio.
function effectLayers(render,meta,fx){
  const {origin:[ox,oy],options:defaults}=meta;
  let lastOptions,colors;
  function palette(o){
    if(o===lastOptions)return colors;
    const swaps=[];
    for(const key of ['palette','leaves','dust','stone']){
      if(!defaults[key])continue;
      const a=[].concat(defaults[key]).map(fx.hex),b=[].concat(o[key]??defaults[key]).map(fx.hex);
      for(let i=0;i<a.length;i++){
        const to=b[Math.round(i*(b.length-1)/Math.max(1,a.length-1))];
        swaps.push([a[i],to]);
      }
    }
    lastOptions=o;
    const cache=new Map();
    colors=swaps.some(([a,b])=>a!==b)?c=>{
      if(!c)return 0;
      if(cache.has(c))return cache.get(c);
      const r=c&255,g=c>>>8&255,b=c>>>16&255;
      let best=Infinity,value=c;
      for(const [a,z] of swaps){
        const dist=(r-(a&255))**2+(g-(a>>>8&255))**2+(b-(a>>>16&255))**2;
        if(dist>=best)continue;
        const ch=s=>Math.max(0,Math.min(255,(c>>>s&255)+(z>>>s&255)-(a>>>s&255)));
        best=dist;value=(c&0xff000000)|ch(0)|(ch(8)<<8)|(ch(16)<<16);
      }
      cache.set(c,value);return value;
    }:null;
    return colors;
  }
  return {layers:[{id:'upstream',name:meta.name,sourceDuration:meta.duration,sourceLoop:meta.loop,draw(p,t,ctx){
    const o=ctx.params.upstream,frame=render(Math.floor(t*30+1e-8),o.seed),recolor=palette(o);
    const {w,h,color,light}=frame;
    const xs=defaults.reach?o.reach/defaults.reach:1,ys=defaults.height?o.height/defaults.height:1;
    // Rasterise in screen space. At 2x each pixel is copied exactly. Resolve the
    // four subpixels in premultiplied space at 1x so thin edges survive.
    const scale=Math.hypot(p.cs,p.sn);
    const samples=Math.max(1,Math.min(4,Math.ceil(2/scale-1e-7)));
    const n=samples*samples;
    const x0=-ox*xs,x1=(w/2-ox)*xs,y0=-oy*ys,y1=(h/2-oy)*ys;
    const X=[],Y=[];
    for(const x of [x0,x1])for(const y of [y0,y1]){X.push(p.toX(x,y));Y.push(p.toY(x,y));}
    const xmin=Math.max(p.ox,Math.floor(Math.min(...X))),xmax=Math.min(p.ox+p.w,Math.ceil(Math.max(...X)));
    const ymin=Math.max(p.oy,Math.floor(Math.min(...Y))),ymax=Math.min(p.oy+p.h,Math.ceil(Math.max(...Y)));
    for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
      let a=0,r=0,g=0,b=0,lr=0,lg=0,lb=0;
      for(let j=0;j<samples;j++)for(let i=0;i<samples;i++){
        const u=x+(i+.5)/samples,v=y+(j+.5)/samples;
        const sx=Math.floor(2*(p.fromX(u,v)/xs+ox)),sy=Math.floor(2*(p.fromY(u,v)/ys+oy));
        if(sx<0||sy<0||sx>=w||sy>=h)continue;
        const k=sy*w+sx,c=recolor?recolor(color[k]):color[k],l=light[k],alpha=c>>>24;
        a+=alpha;r+=alpha*(c&255);g+=alpha*(c>>>8&255);b+=alpha*(c>>>16&255);
        lr+=l&255;lg+=l>>>8&255;lb+=l>>>16&255;
      }
      if(a){
        const c=(Math.round(a/n)<<24)|(Math.round(b/a)<<16)|(Math.round(g/a)<<8)|Math.round(r/a);
        p.put(x,y,c);
      }
      if(lr+lg+lb)p.add(x,y,Math.round(lr/n)|(Math.round(lg/n)<<8)|(Math.round(lb/n)<<16),1);
    }
  }}]};
}

// The reviewed drawing binds its own controls. Only Studio's transform is global.
const seriesLayers=()=>String(effectLayers)
  .replace(/let lastOptions,colors;[\s\S]*?return \{layers:/,'return {layers:')
  .replace('),o.seed),recolor=palette(o)','),o.seed,o,defaults),recolor=null')
  .replace('origin:[ox,oy]','origin:[px,py]')
  .replace('const {w,h,color,light}=frame;', 'const {w,h,color,light}=frame,ox=px+frame.left,oy=py+frame.top;')
  .replace(/const xs=.*;/,'const xs=1,ys=1;');
/** The source of an assembled layer: the same density, pivot and transform as its confirmed drawing, with another one in its place. */
export function assembledSource({name,duration,loop,origin,options},length){
  return 'return ('+seriesLayers()+')(fx.drawAssembly,'+JSON.stringify({name,duration:Math.max(duration,length),loop,origin,options})+',fx);';
}
/** The source of one material of the kit: the same density again. `origin` is the place it hangs by, in pixels of its own board. */
export function kitMaterialSource({name,duration,origin}){
  return 'return ('+seriesLayers()+')(fx.drawKitMaterial,'+JSON.stringify({name,duration,loop:true,origin,options:{}})+',fx);';
}

const cache=new Map();
export function remakeSource(effect,id){
  if(!isWholeRemake(effect,id))return;
  if(cache.has(id))return cache.get(id);
  const [,key]=choices.get(id);
  const {name,duration,loop,origin,options}=upstreamBundles.find(b=>b.id===effect).meta;
  const metadata=JSON.stringify({name,duration,loop,origin,options});
  const lib=key==='magic'?'':'const forge='+art['relief-forge']+';\nconst ink='+art['quiet-ink']+';\n';
  const water=['geyser-refined','hands-refined','waterfall','skulls','tendrils'].includes(key)?"const vapor="+art['vapor-ink']+";\nconst air="+art['refined-air']+";\n":'';
  const shadow=['dark-dissolve','spore-refined'].includes(key)?"const vapor="+art['vapor-ink']+";\nconst air="+art['cloud-air']+";\nconst prior="+art[key==='spore-refined'?'spore':'dark-refined']+";\n":'';
  const mist=(key==='toxic'||key==='feathers'||key==='starfall')?"const vapor="+art['vapor-ink']+";\n":'';
  const storm=key==='storm'?"const vapor="+art['vapor-ink']+";\nconst lightning="+art.lightning+";\n":'';
  // Specialise the portable palette list without changing earlier recipes.
  let layers=key==='storm'?String(effectLayers).replace("'leaves','dust','stone'","'sparks','cloud','rain'"):
    key==='spore-refined'?String(effectLayers).replace("'leaves','dust','stone'","'cap','stem'"):
    key==='bloom'?String(effectLayers).replace("'leaves','dust','stone'","'petal','heart'"):effectLayers;
  if(key==='skulls'||key==='toxic')layers=String(layers).replace("'leaves','dust','stone'",key==='skulls'?"'bone'":"'sheen'");
  if(key==='waterfall'||key==='portal'||key==='toxic')layers=String(layers).replace('defaults.reach?o.reach/defaults.reach','defaults.width?o.width/defaults.width');
  if(key==='waterfall')layers=layers.replace('),o.seed),recolor','),o.seed,o.ledge),recolor');
  if(key==='eclipse-radiant'||key==='feathers')layers=String(layers).replace("'leaves','dust','stone'",key==='feathers'?"'glow'":"'pearl'");
  const lunar=key==='eclipse-radiant'?"const prior="+art.eclipse+";\n":'';
  if(key==='rebirth')layers=String(layers).replace("'leaves','dust','stone'","'ash'");
  const random=key==='starfall'||key==='tractor'?"const starRandom="+art.starRandom+";\n":'';
  if(key==='vine'||key==='blackhole')layers=String(layers).replace("'leaves','dust','stone'",key==='vine'?"'thorn','soil'":"'rock'");
  if(key==='poison')layers=String(layers).replace('defaults.reach?o.reach/defaults.reach','defaults.spread?o.spread/defaults.spread');
  if(key==='brazier'||key==='tractor')layers=String(layers).replace("'leaves','dust','stone'",key==='brazier'?"'iron'":"'hull','stone'");
  if(key==='jelly'||key==='hatch')layers=String(layers).replace("'leaves','dust','stone'",key==='hatch'?"'glow','speckle'":"'glow'");
  // In Splash, stone is a visibility switch, not a palette.
  if(key==='splash')layers=String(layers).replace(",'leaves','dust','stone'","").replace('),o.seed),recolor','),o.seed,o.stone),recolor');
  if(key==='drain')layers=String(layers).replace("'leaves','dust','stone'","'soul'");
  if(key==='slime')layers=String(layers).replace('),o.seed),recolor','),o.seed,o.hop),recolor');
  if(key==='snowflake')layers=String(layers).replace('),o.seed),recolor','),o.seed,o.count),recolor');
  if(key==='bat'||key==='snake')layers=String(layers).replace("'leaves','dust','stone'",key==='bat'?"'eyes'":"'belly'");
  if(key==='heal')layers=String(layers)
    .replace('),o.seed),recolor','),o.seed,o.reach),recolor')
    .replace('xs=defaults.reach?o.reach/defaults.reach:1','xs=1')
    .replace('origin:[ox,oy]','origin:[,oy]').replace('const {w,h,color,light}=frame;', 'const {w,h,color,light}=frame,ox=w/4;');
  if(['candle-refined','bird','eyeball','hologram','wisp','flying-skull','shard','xp','grid','drop','collect','spin-refined','gem','key-refined','loot-refined','heart','star','burst'].includes(key))layers=String(layers)
    .replace(/let lastOptions,colors;[\s\S]*?return \{layers:/,'return {layers:')
    .replace('),o.seed),recolor=palette(o)','),o.seed,o,defaults),recolor=null');
  if(key==='ghost')layers=String(layers).replace('),o.seed),recolor','),o.seed,o.hover),recolor');
  if(key==='curse')layers=String(layers).replace("'leaves','dust','stone'","'bone'");
  if(key==='frog')layers=String(layers).replace("'leaves','dust','stone'","'belly'");
  if(key==='fish')layers=String(layers).replace("'leaves','dust','stone'","'stripe'");
  if(key==='torch')layers=String(layers).replace("'leaves','dust','stone'","'wood','iron'");
  if(key==='shield')layers=String(layers).replace("'leaves','dust','stone'","'sparks'")
    .replace('),o.seed),recolor','),o.seed,o.radius),recolor');
  if(key==='chest')layers=String(layers)
    .replace("'leaves','dust','stone'","'wood'").replace('),o.seed),recolor','),o.seed,o.coins),recolor');
  if(key==='butterfly')layers=String(layers).replace("'leaves','dust','stone'","'spots'");
  if(key==='crystal')layers=String(layers)
    .replace('),o.seed),recolor','),o.seed,o.height),recolor')
    .replace('ys=defaults.height?o.height/defaults.height:1','ys=1');
  if(key==='campfire-refined')layers=String(layers)
    .replace("'leaves','dust','stone'","'wood'").replace('),o.seed),recolor','),o.seed,2*o.height),recolor')
    .replace('ys=defaults.height?o.height/defaults.height:1','ys=1');
  if(key==='pillar')layers=String(layers).replace('),o.seed),recolor','),o.seed,o.shafts),recolor');
  if(key==='plasma')layers=String(layers).replace('),o.seed),recolor','),o.seed,o.tendrils),recolor');
  if(key==='orb-refined')layers=String(layers).replace('),o.seed),recolor','),o.seed,2*o.radius),recolor');
  if(key==='core')layers=String(layers).replace("'leaves','dust','stone'","'metal'");
  if(seriesIds.has(key))layers=seriesLayers();
  const drops=key==='fountain'||key==='drain'||key==='rain-crowns'?"const dropsRandom="+art.dropsRandom+";\n":key==='vine'||key==='splash'?"const vapor="+art['vine-haze']+";\n":'';
  const text=lib+water+shadow+storm+mist+lunar+random+drops+'const drawing='+art[key]+';\nreturn ('+layers+')(drawing.render,'+metadata+',fx);';
  cache.set(id,text);
  return text;
}
