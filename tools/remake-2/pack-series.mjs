import {seriesRoom} from '../../src/effects/material-parts/series-room.js';

// Keep the exact reviewed drawings at their defaults. Tint separate materials before
// composition, so changing gold does not recolour steel, ash or rock.
const materials={
  disintegrate:{VIOLET:'accent'},
  burning:{CHAR:'char',SMOKE:'smoke'},poisoned:{VEIN:'veins'},
  rage:{HEAT:'heat',STEAM:'steam'},
  haste:{DUST:'dust'},electrified:{SPARK:'sparks'},
  aurora:{VIOLET:'upper'},stars:{SKY:'sky'},storm:{BOLT:'bolt'},
  fireflies:{GRASS:'grass'},
  ricochet:{STONE:'stone'},wall:{STONE:'stone',MIST:'stone'},
  arrow:{WOOD:'wood',STEEL:'steel',WIND:'wind'},
  tracer:{SMOKE:'smoke'},rocket:{STEEL:'metal',LINE:'metal',PAINT:'paint',SMOKE:'smoke',LIT:'smoke'},
  crescent:{HOT:'sparks'},cross:{HOT:'sparks'},spin:{HOT:'sparks'},thrust:{HOT:'sparks'},
  upper:{INK:'outline'},achievement:{BLUE:'ribbon'},countdown:{GREEN:'go'},
  stun:{BLUE:'birds',BEAK:'beak'},
  blunt:{warm:'warm',DUST:'dust',HEAT:'warm'},whip:{FIRE:'sparks'},
  quest:{RED:'ribbon'},confused:{GOLD:'marks'},
  'muzzle-smg':{BRASS:'brass',SMOKE:'smoke'},poof:{GOLD:'stars'},
  'glitch-wipe':{SPLIT:'split'},'slash-wipe':{SPARK:'sparks'}
};
const fixed={
  blossom:['HEART','CUP'],fireflies:['SHIELD','WING'],whip:['DUST'],bubbles:['ROCK'],drip:['ROCK'],wall:['SOOT'],ricochet:['SOOT'],
  achievement:['DARK','STEEL'],heart:['STEEL'],health:['STEEL','AMBER'],countdown:['GOLD'],
  confetti:['CONE','GILT','SMOKE'],'burn-away':['SCORCH','ASH']
};
function recolor(tones,from,to){
  if(!Array.isArray(from))from=[from];
  if(!Array.isArray(to))to=[to];
  if(from.length===to.length&&from.every((c,i)=>c===to[i]))return tones;
  const a=from.map(forge.hex),b=to.map(forge.hex);
  return tones.map((c,i)=>{
    const t=tones.length===1?.5:i/(tones.length-1);
    function sample(p,s){
      const x=t*(p.length-1),j=Math.floor(x),k=Math.ceil(x);
      return (1-x+j)*(p[j]>>>s&255)+(x-j)*(p[k]>>>s&255);
    }
    const channel=s=>Math.min(255,Math.max(0,Math.round((c>>>s&255)+sample(b,s)-sample(a,s))));
    return (0xff000000|channel(0)|channel(8)<<8|channel(16)<<16)>>>0;
  });
}
export function packSeries({key,id,seed,source:original},source,sibling){
  const helpers={'relief-forge':'forge','quiet-ink':'ink','math':'dropsRandom'};
  const kits={'style-a':'brushes','strike':'blows','edge':'rims'},parts=new Map();
  const plain=text=>{
    const out=text.replace(/^import \{([^}]+)\} from '([^']+)';$/gm,(_,names,path)=>{
      const file=path.split('/').pop().slice(0,-3);
      // The brushes of style A lie beside the drawing. They go into the artwork that uses them, once, and no other one changes.
      const kit=kits[file];
      if(kit){
        if(!parts.has(file)){
          // what a set of brushes needs itself is laid down before it
          const shared=sibling(path),given=[...shared.matchAll(/^export (?:function|const) (\w+)/gm)].map(m=>m[1]),body=plain(shared);
          parts.set(file,'const '+kit+'=(()=>{\n'+body+'\nreturn {'+given+'};\n})();');
        }
        return 'const {'+names+'}='+kit+';';
      }
      const lib=helpers[file];
      if(!lib)throw Error('Unexpected dependency '+path);
      return 'const {'+names+'}='+lib+';';
    }).replace(/^export /gm,'');
    if(/^(?:import|export) /m.test(out))throw Error('Unexpected import in '+id);
    return out;
  };
  source=plain(source);
  const bind=(a,b)=>{
    if(source.split(a).length!==2)throw Error('Check '+id+' binding for '+a);
    source=source.replace(a,()=>b);
  };
  source=source.replace(/(\w+)=(ramp\('[^']+'\))/g,(m,k,tones)=>{
    // The originals of the moves declare a seed and no colours.
    if(fixed[key]?.includes(k)||original.startsWith('moves/'))return m;
    const name=materials[key]?.[k]??(k==='COVER'?'color':'palette');
    return k+'=tint('+tones+',"'+name+'")';
  });
  // Each species uses its own autumn palette. Derive back faces after tinting.
  if(key==='leaves')bind('].map(ramp);', '].map((colors,i)=>tint(ramp(colors),["palette","reds","golds"][i]));');
  // Where the review uses the same ramp for metal and sparks, split just the spark pass.
  if(['upper','claw','flurry'].includes(key)){
    const rampName={upper:'FIRE',claw:'HEAT',flurry:'VIO'}[key];
    const tones=source.split(rampName+"=tint(ramp('")[1].split("'")[0];
    const start=source.indexOf('  for(const s of P.sparks){'),end=source.indexOf('\n  }',start);
    if(!tones||start<0||end<0)throw Error('Check sparks '+id);
    const def="  const sparks=tint(ramp('"+tones+"'),'sparks'),sparkTone=v=>sparks[clamp(round(v),0,sparks.length-1)];\n";
    source=source.slice(0,start)+def+source.slice(start,end).replaceAll(rampName.toLowerCase()+'(','sparkTone(')+source.slice(end);
  }
  const dimensions=source.match(/const W=(\d+),H=(\d+),/);
  if(!dimensions)throw Error('Check dimensions '+id);
  bind(dimensions[0],'const W='+dimensions[1]+'+2*(left+right),H='+dimensions[2]+'+2*(top+bottom),');
  if(key==='respawn'){
    bind('WIDE=30','WIDE=2*o.width');
    bind('wide=t<8?0:b<0?18:', 'wide=t<8?0:b<0?WIDE*.6:');
    bind('x:q.in(14,30)','x:q.in(14*WIDE/30,WIDE)');
  }
  if(key==='disintegrate')bind('gale=q.in(.62,1.3)','gale=o.wind*q.in(.62,1.3)');
  if(key==='spirit'){
    bind('FEET=252','FEET=252+2*top');
    bind('TOP=176','TOP=176+2*top');
    bind('risen=t=>100*ease(', 'risen=t=>2*o.height*ease(');
  }
  if(key==='blunt'){
    bind('OY=144','OY=144+2*top');
    bind('HIGH=44','HIGH=o.height*2');
    const stone=source.match(/\{ramp:(ramp\('[^']+'\)),lamp:warm/);
    if(!stone)throw Error('Missing stone ramp for '+id);
    bind(stone[1],"tint("+stone[1]+",'clod')");
    // Preserve the reviewed low-intensity light when changing the warm hue.
    bind('const heat=[.95', 'const flash=forge.hex(o.warm);\n  const heat=[.95');
    bind('round(56*k)|round(18*k)<<8|round(2*k)<<16',
      'round(56*k*(flash&255)/255)|round(18*k*(flash>>>8&255)/201)<<8|round(2*k*(flash>>>16&255)/138)<<16');
  }
  if(key==='drip'){
    bind('HEIGHT=62,SOURCE=true','HEIGHT=o.height,SOURCE=o.source');
    bind('OY=156','OY=156+2*top');
  }
  if(['splitting-sparks','cleaved-star','rebounding-blades','chipped-wall'].includes(id)){
    source=source.replace(/OX=(\d+),OY=(\d+)/,'OX=$1+2*left,OY=$2+2*top')
      .replace(/HIGH=\d+/,'HIGH=2*o.height').replace(/AIM=\.[0-9]+/,'AIM=o.aim');
  }
  if(key==='missile'){
    bind('HY=156,TX=272','HY=208+2*top-2*o.height,TX=HX+2*o.reach');
    bind('HX+224*','HX+2*o.reach*');
  }
  if(key==='bolt')bind('LONG=88','LONG=Math.round(2*o.length+8)');
  if(key==='tracer'){
    bind('NOSE=384','NOSE=384+2*left');
    bind('LONG=236','LONG=Math.round(o.length*2-4)');
    bind('X0-e*7','X0-e*7*flowRate');
    bind('13*age-(13-s.first)*held','(13*age-(13-s.first)*held)*flowRate');
  }
  if(key==='plasma'){
    bind('R=14','R=Math.round(2*o.size+2)');
    bind('age*11','age*11*flowRate');
  }
  if(key==='rocket'){
    // The age lookup and the moving smoke must use the same advection speed.
    // At 2x the centred Studio crop starts at x=32. Dissipate the faster
    // exhaust before that edge, leaving the original speed untouched.
    bind('smooth(3,64,i+X0-6)','smooth(flowRate>1?31:3,64,i+X0-6)');
    bind('if(x<24||','if(x<(flowRate>1?38:24)||');
    source=source.replaceAll('8*age','8*flowRate*age').replace('e/(8+s.vx','e/(8*flowRate+s.vx');
  }
  // The original lists its sparks from light to dark, the drawing from dark to light.
  if(key==='slash-wipe')source=source.replace(/tint\((ramp\('[^']+'\)),"sparks"\)/,'recolor($1,[...d.sparks].reverse(),[...o.sparks].reverse())');
  if(key==='impact-frame')bind('MANY=64','MANY=o.lines');
  if(key==='hit-flash'){
    bind('length:7},', 'length:o.lines},');
    bind('/7*(PI+.6)','/o.lines*(PI+.6)');
    bind('HX=104','HX=CX+24*o.side');
    bind('return {vx:cos(a)*v','return {vx:o.side*cos(a)*v');
    bind('const c=cos(p.a),s=sin(p.a)*.92,L=p.long*big*(c<-.2?.72:1)','const c=o.side*cos(p.a),s=sin(p.a)*.92,L=p.long*big*(c*o.side<-.2?.72:1)');
    bind('round(-9*exp(','round(-9*o.side*exp(');
  }
  if(key==='muzzle-smg')bind('MY=80,FLOOR=132','FLOOR=132+2*top,MY=FLOOR-2*o.height');
  if(key==='energy-disc'){
    bind('R=18,TEETH=8','R=2*o.size,TEETH=o.teeth');
    // Whole teeth pass in one round of the loop, less than half a tooth in a frame. Eight teeth turn exactly like the arms.
    bind('ph=wrap((th-turn)/seg,1)','ph=wrap((th-t/LOOP*TAU*(min(7,round(.75*TEETH))/TEETH))/seg,1)');
    bind('t*(s<0?12:16)','t*((s<0?60:80)*round(3*flowRate)/LOOP)');
    bind('t*(256/LOOP)*2','t*(256/LOOP)*round(2*flowRate)');
    bind('g*p.v,y=','g*p.v*flowRate,y=');
    bind('-9.6*(v-s*.5)','-9.6*flowRate*(v-s*.5)');
  }
  if(key==='thrust')bind('TX=OX+150','TX=HX+o.reach*2');
  if(key==='spin'){
    bind('OX=208,OY=168','OX=208+2*left,OY=168+2*top');
    bind('const R=92,','const R=o.radius*2,');
  }
  if(key==='crescent'){
    bind('OX=88,OY=184','OX=88+2*left,OY=184+2*top');
    for(const r of [84,69,55])bind(','+r+',.',','+r+'*(o.radius/42),.');
  }
  const params=id==='rippling-rain'?',o.density':{shield:',o.radius',sun:',o.rays',whip:',o.length',combo:',o.count',countdown:',o.from',health:',o.from,o.to'}[key]??'';
  // Cached state is scoped to this portable source and all adjustable fields except the seed.
  return [
    '(()=>{',String(recolor),String(seriesRoom),...parts.values(),
    'function prepare(o,d){',
    'const {left,top,right,bottom}=seriesRoom("'+id+'",o,d);',
    'const flowRate=d.speed?o.speed/d.speed:1;',
    'const tint=(p,k)=>recolor(p,d[k],o[k]);',
    source,
    'return (n,seed)=>{const frame=render(n,seed'+params+');frame.left=left;frame.top=top;return frame;};',
    '}',
    'let last,paint;',
    'return {render(n,seed='+seed+',options,defaults){',
    '  const values={...defaults,...options};',
    '  const signature=JSON.stringify(values);',
    '  if(signature!==last){paint=prepare(values,defaults);last=signature;}',
    '  return paint(n,seed);',
    '}};',
    '})()'
  ].join('\n').replace(/\r\n/g,'\n');
}
