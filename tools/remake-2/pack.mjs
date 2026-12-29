import {approvedSeries} from '../../src/effects/material-parts/approved-series.js';
import {packSeries} from './pack-series.mjs';
// Pack the approved drawings, including their local helpers, for standalone Studio recipes.
// Run node tools/remake-2/pack.mjs [--check] after changing the drawings.
import {readFileSync,writeFileSync} from 'node:fs';
import {hash,Rng,rng,rand} from '../../upstream/src/core/math.js';
import {zigzag} from '../../upstream/src/fx/lightning/_lib.js';
const base=import.meta.url;
const file=name=>readFileSync(new URL(name+'.js',base),'utf8').replace(/\r\n/g,'\n');
const target=new URL('../../src/effects/material-parts/generated/remake-art.js',base);
// Pick the dye by material before compositing. Amber light, brass and wax
// share many tones, so nearest-colour replacement after compositing bleeds.
function tintCandle(tones,from,to,hex){
  if(!from||!to||!to.length||from.length===to.length&&from.every((x,i)=>x===to[i]))return tones;
  const a=from.map(hex),b=to.map(hex);
  return tones.map((c,i)=>{
    const t=i/(tones.length-1);
    function sample(p,shift){
      const x=t*(p.length-1),j=Math.floor(x),k=Math.ceil(x);
      return (1-x+j)*(p[j]>>>shift&255)+(x-j)*(p[k]>>>shift&255);
    }
    function channel(shift){
      return Math.min(255,Math.max(0,Math.round((c>>>shift&255)+sample(b,shift)-sample(a,shift))));
    }
    return (0xff000000|channel(0)|channel(8)<<8|channel(16)<<16)>>>0;
  });
}
const art={};
art.dropsRandom=['(()=>{',String(hash),'const rand='+rand+';','return {rand};','})()'].join('\n').replace(/\r\n/g,'\n');
// Keep the older storm bundle intact. Star fall only needs the seeded stream.
art.starRandom=['(()=>{',String(hash),String(Rng),'return {Rng};','})()'].join('\n').replace(/\r\n/g,'\n');
const helpers={'relief-forge':'forge','quiet-ink':'ink','vapor-ink':'vapor','refined-air':'air','dark-refined':'prior','spore':'prior','eclipse':'prior','math':'lightning','_lib':'lightning'};
// Only pack the original bolt path and its seeded generator, not the other effects.
const boltNotice=file('../../upstream/src/fx/lightning/_lib').split('\n').slice(0,3).join('\n');
art.lightning=['(()=>{',boltNotice,String(hash),String(Rng),'const rng='+rng+';',String(zigzag),'return {rng,zigzag};','})()'].join('\n').replace(/\r\n/g,'\n');
for(const name of ['../remake-1/relief-forge','quiet-ink','tornado','slam','magic','../remake-3/icicle','../remake-3/vapor-ink','../remake-3/refined-air','../remake-3/geyser-refined','../remake-3/dark-refined','../remake-3/dark-dissolve','../remake-4/bloom','../remake-4/hands-refined','../remake-4/spore','../remake-4/spore-refined','../remake-5/waterfall','../remake-5/storm','../remake-5/portal','../remake-6/skulls','../remake-6/toxic','../remake-6/whirlpool-inward','../remake-7/tendrils','../remake-7/feathers','../remake-7/eclipse','../remake-7/eclipse-radiant','../remake-8/rebirth','../remake-8/starfall','../remake-8/clock','../remake-9/fountain','../remake-9/vine','../remake-9/blackhole','../remake-10/flame','../remake-10/core','../remake-10/orb-refined','../remake-11/poison','../remake-11/brazier','../remake-11/tractor','../remake-12/acid','../remake-12/plasma','../remake-12/rune','../remake-13/jelly','../remake-13/hatch','../remake-13/pillar','../remake-14/splash','../remake-14/drain','../remake-14/campfire-refined','../remake-15/chest','../remake-15/butterfly','../remake-15/crystal','../remake-16/slime','../remake-16/snowflake','../remake-16/orb','../remake-17/fish','../remake-17/torch','../remake-17/shield','../remake-18/frog','../remake-18/potion','../remake-18/implosion-refined','../remake-19/bat','../remake-19/snake','../remake-19/heal','../remake-20/ghost','../remake-20/curse','../remake-20/candle-refined','../remake-21/bird','../remake-21/eyeball','../remake-21/hologram','../remake-22/wisp','../remake-22/flying-skull','../remake-22/sigil-refined','../remake-23/shard','../remake-23/xp','../remake-23/grid','../remake-24/drop','../remake-24/collect','../remake-24/spin-refined','../remake-25/gem','../remake-25/key-refined','../remake-25/loot-refined','../remake-26/heart','../remake-26/star','../remake-26/burst']){
  let source=file(name);
  if(name.endsWith('/orb-refined')){
    // The comparison uses a fixed 38-cell radius. Studio exposes its radius in 1x units.
    // Keep the ground, pivot and drops independent of the size of the sphere.
    if(!source.includes('const R=38,DRIP=')||!source.includes('function render(n,seed=2){'))throw Error('Check the water orb radius binding');
    source=source.replace('const R=38,DRIP=', 'const DRIP=').replace('function render(n,seed=2){','function render(n,seed=2,R=38){');
  }
  if(name.endsWith('/plasma')){
    // The reviewed 9-stream preset schedules 17 short discharges per loop.
    // Include the count in the memoization key for the editable Studio version.
    if(!source.includes('const LIVES=17;\nconst plan=keep(seed=>{')||!source.includes('function render(n,seed=6){')||!source.includes('S=plan(seed)'))throw Error('Check plasma stream binding');
    source=source.replace('const LIVES=17;\nconst plan=keep(seed=>{',
      "const plan=keep(key=>{\n  const [seed,LIVES]=key.split(':').map(Number);")
      .replace('function render(n,seed=6){','function render(n,seed=6,tendrils=9){')
      .replace('S=plan(seed)',"S=plan(seed+':'+Math.max(1,Math.round(17*tendrils/9)))");
  }
  if(name.endsWith('/campfire-refined')){
    // Editor height changes the tongues. Leave the crossed logs and hearth at their native scale.
    if(!source.includes('TALL=44,CROSS=')||!source.includes('function render(n,seed=3){'))throw Error('Check campfire height binding');
    source=source.replace('TALL=44,CROSS=','CROSS=').replace('function render(n,seed=3){','function render(n,seed=3,TALL=44){');
  }
  if(name.endsWith('/slime')||name.endsWith('/snowflake')){
    // Keep the review drawings independent of the controls on the Studio versions.
    const bind=(a,b)=>{
      if(source.split(a).length!==2)throw Error('Check '+name+' binding: '+a);
      source=source.replace(a,()=>b);
    };
    if(name.endsWith('/slime')){
      // The jump and drops move in the same 2x coordinate space. The puddle stays put.
      bind('HOP=48,WIDE=', 'WIDE=');
      bind('const raise=t=>','const raise=(t,HOP)=>');
      bind('shape=t=>','shape=(t,HOP)=>');
      bind('foot=raise(t)','foot=raise(t,HOP)');
      bind('function render(n,seed=1){','function render(n,seed=1,hop=24){\n  const HOP=2*clamp(hop,12,36);');
      bind('B=shape(t)','B=shape(t,HOP)');
      bind('h0=raise(at)','h0=raise(at,HOP)');
      // High jumps also need the eight-row fade above the crown.
      bind('for(let d=0;d<8;d++){','for(const top of HOP>48?[true,false]:[false])for(let d=0;d<8;d++){');
      bind('i=(H-1-d)*W,end=', 'i=(top?d:H-1-d)*W,end=');
    }else{
      // Keep the first nine paths in their original order. Stagger extra flakes between them.
      bind('const plan=keep(seed=>{',"const plan=keep(key=>{\n  const [seed,count]=key.split(':').map(Number);\n"+
        "  const paths=count<=9?NINE.slice(0,count):NINE.concat(NINE.slice(0,count-9).map(([size,way,far,z,glide])=>[size,way+19,far*.86,-z,-glide]));");
      bind('flakes=NINE.map','flakes=paths.map');
      bind('length:9},(_,i)=>({who:i%9','length:count},(_,i)=>({who:i');
      bind('at:gleams.in(13,24)+i*5.2','at:gleams.in(13,24)+i*5.2*(9/max(9,count))');
      bind('function render(n,seed=8){','function render(n,seed=8,count=9){');
      bind('=plan(seed),CX',"=plan(seed+':'+clamp(round(count),1,18)),CX");
    }
  }
  if(name.endsWith('/shield')){
    // Reproject the shell, cracks, and emitters for the selected radius. The
    // incoming shots still start at the right edge of the same frame.
    const bind=(a,b)=>{
      if(source.split(a).length!==2)throw Error('Check shield binding: '+a);
      source=source.replace(a,()=>b);
    };
    bind('R=88,tilt=', 'tilt=');
    bind('const view=', 'const byRadius=keep(R=>{\nconst view=');
    bind('cos(a)*90,y=Y+sin(a)*12','cos(a)*(R+2),y=Y+sin(a)*(12*R/88)');
    bind('cos(a)*82,Y+sin(a)*10','cos(a)*(R-6),Y+sin(a)*(10*R/88)');
    bind('cos(a)*89,y=Y+sin(a)*12','cos(a)*(R+1),y=Y+sin(a)*(12*R/88)');
    bind('glow(f,X,Y,108,','glow(f,X,Y,R+20,');
    bind('export function render(n,seed=5){','return function draw(n,seed){');
    source+="\n},2);\nexport function render(n,seed=5,radius=44){return byRadius(2*clamp(radius,22,66))(n,seed);}\n";
  }
  if(name.endsWith('/chest')){
    // Editor count of the coins that fly out. The reviewed twelve coins and four stones are always thrown first, in the
    // reviewed order of the seeded stream, so that the stones, the hoard and the rays stay as they are for every count.
    // Fewer coins are left out afterwards, more are thrown from what follows in the stream. The count is in the plan key.
    const bind=(from,to)=>{if(source.split(from).length!==2)throw Error('Check chest coin binding: '+from.slice(0,40));source=source.replace(from,()=>to);};
    bind('const plan=keep(seed=>{',"const plan=keep(key=>{\n  const [seed,coins]=key.split(':').map(Number);");
    bind('  for(let i=0;i<16;i++){\n    const gem=i>=12,','  const toss=i=>{\n    const from=puffs.length,hit=taps.length,gem=i>=12&&i<16,');
    bind('\n  }\n  [...loot].sort((p,q)=>abs(q.x)-abs(p.x)).forEach((it,k)=>it.pop=COLLECT+k*1.2+roll()*.6);\n  for(const it of loot)it.sparks=',
      '\n    for(const p of [...puffs.slice(from),...taps.slice(hit)])p.by=i;\n  };\n  for(let i=0;i<16;i++)toss(i);\n'+
      '  const outside=list=>[...list].sort((p,q)=>abs(q.x)-abs(p.x));\n  outside(loot).forEach((it,k)=>it.pop=COLLECT+k*1.2+(it.late=roll()*.6));\n  const burst=it=>it.sparks=');
    bind('\n  const hoard=[];','\n  loot.forEach(burst);\n  const hoard=[];');
    bind('  return {loot,puffs,taps,hoard,buried,rays,motes,leaks,shafts,u:roll()*256,v:roll()*256,ash:null};\n',
      '  const all={loot,puffs,taps,hoard,buried,rays,motes,leaks,shafts,u:roll()*256,v:roll()*256,ash:null};\n  if(coins!==12){\n'+
      '    for(let i=16;i<coins+4;i++){toss(i);loot[i].late=roll()*.6;burst(loot[i]);}\n'+
      '    const stays=i=>!(i<12&&i>=coins);all.loot=loot.filter((_,i)=>stays(i));all.puffs=puffs.filter(p=>stays(p.by));all.taps=taps.filter(p=>stays(p.by));\n'+
      '    outside(all.loot).forEach((it,k)=>it.pop=COLLECT+k*1.2+it.late);\n  }\n  return all;\n');
    bind('function render(n,seed=3){','function render(n,seed=3,coins=12){');
    bind('S=plan(seed)',"S=plan(seed+':'+clamp(round(coins),1,24))");
  }
  // Set the colour of each material before its translucent layers meet.
  const inks={
    'candle-refined':{seed:2,channels:{FIRE:'palette',BLUE:'root',WAX:'wax',HOT:'wax',WARM:'wax',BRASS:'brass'}},
    bird:{seed:1,channels:{BLUE:'palette',UNDER:'palette',PALE:'palette',RUST:'breast'}},
    eyeball:{seed:1,channels:{WHITE:'palette',FLESH:'flesh',IRIS:'iris'}},
    wisp:{seed:1,channels:{COLD:'palette',HEART:'palette'}},
    'flying-skull':{seed:1,channels:{FIRE:'palette',BONE:'bone',WARM:'bone'}},
    'heart':{seed:4,channels:{RED:'palette'}},
    'star':{seed:9,channels:{GOLD:'palette'}},
    'burst':{seed:3,channels:{berry:'palette'}},
    'gem':{seed:6,channels:{RED:'palette'}},
    'key-refined':{seed:7,channels:{STEEL:'palette'}},
    'loot-refined':{seed:4,channels:{violet:'palette'}},
    'spin-refined':{seed:3,channels:{GOLD:'palette'}},
    drop:{seed:23,channels:{GOLD:'palette',SMOKE:'smoke'}},
    collect:{seed:4,channels:{gold:'palette'}},
    shard:{seed:8,channels:{AMBER:'palette'}},
    xp:{seed:2,channels:{LIME:'palette'}},
    grid:{seed:31,channels:{steel:'metal',red:'palette'}},
    hologram:{seed:21,channels:{blue:'palette',steel:'metal',split:'split'}}
  }[name.split('/').pop()];
  if(inks){
    const {channels,seed}=inks;
    if(name.endsWith('/eyeball')){
      // A suspended nerve has to turn sideways as it approaches the ground.
      // This bend is zero at the approved height, even at the bottom of the bob.
      if(!source.includes('HIGH=96')||!source.includes('OY-by+R-5+s]'))throw Error('Check eye height');
      source=source.replace('HIGH=96','HIGH=2*clamp(o.hover??48,24,72)')
        .replace('return [OX+bx+x0-g*turn','const excess=max(0,s-by+R+10),bend=excess-7*(1-Math.exp(-excess/7));return [OX+bx+x0+bend-g*turn')
        .replace('OY-by+R-5+s]','OY-by+R-5+s-bend]')
        .replace('gleam(f,cx,cy,84,84,','gleam(f,cx,cy,84,min(84,cy-2),');
    }
    if(name.endsWith('/wisp')){
      if(!source.includes('72+20*sin(2*a)'))throw Error('Check the wisp path');
      source=source.replace('72+20*sin(2*a)','2*clamp(o.hover??36,18,54)+20*sin(2*a)');
    }
    if(name.endsWith('/flying-skull')){
      // Disabling the ground also disables bouncing sparks, as in the original.
      for(const part of ['HIGH=80','  for(let j=-10;j<=11;', '  for(let j=-4;j<=4;', '  for(const p of S.sparks){','  gleam(f,cx,OY,74,20,']){
        if(source.split(part).length!==2)throw Error('Check the skull drawing: '+part);
        source=source.replace(part,part==='HIGH=80'?'HIGH=2*clamp(o.hover??40,20,60)':'  if(o.floor!==false)'+part.trimStart());
      }
    }
    // Preserve the seven-coin plate exactly. Other counts reuse the same launch
    // fan, extending the seven types of landing and fitting the last glints in 90 frames.
    if(name.endsWith('/drop')){
      const bind=(a,b)=>{
        if(source.split(a).length!==2)throw Error('Check '+name+' binding: '+a);
        source=source.replace(a,()=>b);
      };
      bind('const plan=keep(seed=>{','const amount=clamp(round(o.coins??7),1,14);\nconst plan=keep(seed=>{');
      bind('i=0;i<7;i++','i=0;i<amount;i++');
      bind('i=1;i<7;i++','i=1;i<amount;i++');
      bind('(i/6-.5)*1.6','(amount>1?i/(amount-1)-.5:0)*1.6');
      bind('i*.07+S(0,.1)','i*.07*(amount>7?6/(amount-1):1)+S(0,.1)');
      bind('TEMPER[order[i]]','TEMPER[order[i%7]]');
      bind('[-2,3,0,-3,2,-1,4][i]','[-2,3,0,-3,2,-1,4][i%7]');
    }
    const first='const '+Object.keys(channels)[0]+'=';
    const header='export function render(n,seed='+seed+(name.endsWith('/collect')?',count=10,from=12':'')+'){';
    if(!source.includes(first)||!source.includes(header))throw Error('Check the renderer '+name);
    const tint=name.endsWith('/candle-refined')?'tintCandle':'tintRamp';
    for(const [ink,key] of Object.entries(channels)){
      const re=new RegExp(ink+"=(ramp\\('[^']+'\\))");
      if(!re.test(source))throw Error('Missing colour ramp '+ink);
      const args=key==='split'?'[defaults.split||"#ff4fd8"],[o.split||"#ff4fd8"]':'defaults.'+key+',o.'+key;
      source=source.replace(re,ink+'='+tint+'($1,'+args+',forge.hex)');
    }
    const start=name.endsWith('/eyeball')||name.endsWith('/flying-skull')?'const W=192,':first;
    const settings=[...new Set(Object.values(channels))];
    if(/\/(eyeball|wisp|flying-skull)$/.test(name))settings.push('hover');
    if(name.endsWith('/flying-skull'))settings.push('floor');
    if(name.endsWith('/drop'))settings.push('coins');
    if(name.endsWith('/collect'))settings.push('count','from');
    source=source.replace(start,String(tintCandle).replace('tintCandle',tint)+'\nfunction inkSet(o,defaults){\n'+start)
      .replace(header,name.endsWith('/collect')?'function paint(n,seed,count=o.count??10,from=o.from??12){':'function paint(n,seed){')
      +`
return paint;
}
let last,paint;
function render(n,seed=${seed},o={},defaults={}){
  const key=[${settings.map(k=>'o.'+k).join(',')}].join('|');
  if(key!==last){paint=inkSet(o,defaults);last=key;}
  return paint(n,seed);
}
`;
  }
  if(name.endsWith('/ghost')){
    // Set the same height for the fabric and the delayed trail samples. The ground stays put.
    if(!source.includes('const drift=t=>')||!source.includes('28+6*sin(2*a+.8)')||!source.includes('function render(n,seed=1){'))throw Error('Check the floating height binding');
    source=source.replace('const drift=t=>','const atHeight=keep(hover=>{\nconst drift=t=>')
      .replace('28+6*sin(2*a+.8)','2*hover+6*sin(2*a+.8)')
      .replace('function render(n,seed=1){','function paint(n,seed){')
      +'\nreturn paint;\n});\nfunction render(n,seed=1,hover=14){return atHeight(clamp(hover,7,21))(n,seed);}\n';
  }
  if(name.endsWith('/heal')){
    // Put each sign on the new wavefront without stretching the signs or the central column.
    const size='const W=512,H=272,X=256,Y=208,R=208,TAU=PI*2;';
    if(!source.includes(size)||!source.includes('function render(n,seed=6){'))throw Error('Check the healing radius binding');
    source=source.replace(size,'const atRadius=keep(R=>{\nconst X=Math.max(256,R+48),Y=208,W=2*X,H=Math.max(272,Y+Math.ceil(.2*R)+24),TAU=PI*2;')
      .replace('function render(n,seed=6){','function paint(n,seed){')
      +'\nreturn paint;\n});\nfunction render(n,seed=6,reach=104){return atRadius(Math.round(2*clamp(reach,52,156)))(n,seed);}\n';
  }
  if(name.endsWith('/crystal')){
    // The floating height comes in 1x units. Only the middle of the stone moves; the ground and its size do not.
    if(!source.includes('function render(n,seed=21){')||source.split('cy=Y-68+bob').length!==2)throw Error('Check crystal height binding');
    source=source.replace('function render(n,seed=21){','function render(n,seed=21,height=34){').replace('cy=Y-68+bob','cy=Y-2*clamp(height,17,51)+bob');
  }
  if(name.endsWith('/pillar')){
    // The comparison is the seven-shaft preset. Keep the outside angle when the count changes.
    if(!source.includes('side:(i-3)/3,tilt:i===3')||!source.includes('layout=plan(seed)')||!source.includes('length:7}'))throw Error('Check the holy pillar ray binding');
    source=source.replace('const plan=keep(seed=>{',"const plan=keep(key=>{\n  const [seed,count]=key.split(':').map(Number),mid=(count-1)/2;")
      .replace('length:7}', 'length:count}')
      .replace('side:(i-3)/3,tilt:i===3','side:(i-mid)/mid,tilt:i===mid')
      .replace('function render(n,seed=3){','function render(n,seed=3,shafts=7){')
      .replace('layout=plan(seed)',"layout=plan(seed+':'+Math.max(3,shafts|0))");
  }
  const code=source.replace(/^import \{([^}]+)\} from '([^']+)';$/gm,
    (_,names,path)=>{
      const id=(name.endsWith('/fountain')||name.endsWith('/drain'))&&path.endsWith('/math.js')?'dropsRandom':(name.endsWith('/starfall')||name.endsWith('/tractor'))&&path.endsWith('/math.js')?'starRandom':helpers[path.split('/').pop().slice(0,-3)];
      if(!id)throw Error('Missing dependency '+path);
      return 'const {'+names.replace(/\s+as\s+/g,':')+'}='+id+';';
    })
    .replace(/^export /gm,'');
  if(/^(?:import|export) /m.test(code))throw Error('Unexpected module reference in '+name);
  const output=name.endsWith('relief-forge')?'block,chain,turn,Relief,clamp,dice,glow,grain,hex,keep,mix,smooth':
    name==='quiet-ink'?'dot,leaf,line,over,ramp':
    name.endsWith('vapor-ink')?'soften':name.endsWith('refined-air')?'breathe,settle':'render';
  if(name.endsWith('vapor-ink'))art['vine-haze']='(()=>{\n'+code+'\nreturn {haze};\n})()';
  // Keep the water recipe byte-identical when packing the other air helper.
  if(name.endsWith('refined-air'))art['cloud-air']='(()=>{\n'+code+'\nreturn {crowd};\n})()';
  art[name.split('/').pop()]='(()=>{\n'+code+'\nreturn {'+output+'};\n})()';
}
for(const row of approvedSeries){
  if(Object.hasOwn(art,row.id))throw Error('Duplicate artwork '+row.id);
  art[row.id]=packSeries(row,file('../remake-'+row.folder+'/'+row.file),path=>file(path.replace(/^\.\//,'../remake-'+row.folder+'/').replace(/\.js$/,'')));
}
const text='// Generated by tools/remake-2/pack.mjs. Approved artwork from tools/remake-1 through tools/remake-69.\nexport const art='+JSON.stringify(art,null,2)+';\n';
if(process.argv.includes('--check')){
  if(readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==text)throw Error('Refresh the approved artwork with node tools/remake-2/pack.mjs');
}else writeFileSync(target,text);
