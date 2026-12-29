// Offline code generation. Only reviewed ranges from pinned local files are
// compiled. Runtime selection never evaluates source text or alters upstream.
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {posix} from 'node:path';
import {root,commit,files} from './survey.mjs';
import {splits} from './split-spec.mjs';
import {airCalls} from '../../src/effects/material-parts/ice-air.js';

const target=new URL('../../src/effects/material-parts/generated/',import.meta.url);
const hashes={...files,'src/core/index.js':'ef5966a6365dbbe8a990867b6c7f3fc61922428e5f2e61262a3a430c119bf02d'};
const indent=(body,spaces)=>body.split('\n').map(l=>l?' '.repeat(spaces)+l:'').join('\n');
function checked(path,hash=hashes[path]){
  const bytes=readFileSync(new URL(path,root));
  if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Review changed source: '+path);
  return bytes.toString('utf8');
}

// A single material can omit the entire parent simulation only when it has
// a reviewed setup of its own. Simulation time must still advance at 120 Hz.
function soloSetup(id,key,range){
  if(id==='fire/fireball'){
    if(key==='embers')return {drawSetup:'const S=o.seed, V=o.speed, H=hotFirst(fit(o.palette,9));\nconst SPARKS=[H[1],H[2],H[4],H[5]], EMB=[H[1],H[2],H[4],H[6]];'};
  }else if(id==='ice/ice-lance'){
    if(!['spear','glow'].includes(key))return {drawSetup:range(43)};
  }else if(id==='impacts/hit-spark'){
    const common='const C=fit(o.palette,7), X=0, Y=-o.height, A=o.aim;';
    if(key==='pop')return {setup:common};
    if(key==='lights')return {setup:common+'\nconst lights=new Lights();\n'+range(53,55),update:'lights.update(dt);'};
  }else if(id==='lightning/lightning-strike'){
    const C='const C=fit(o.palette,8);';
    if(key==='veil')return {setup:''};
    if(key==='sigil'||key==='static')return {
      setup:C+'\n'+range(111),front:'const k=charge(), f=Math.floor(t*30+1e-4);'
    };
    if(key==='lights')return {
      setup:C+'\nconst lights=new Lights();\nlet struck=-1;',
      update:range(117,122)+'\n}\nlights.update(dt);'
    };
    if(key==='scorch')return {
      setup:'let struck=-1;\n'+range(112),update:range(117,119)+'\n}',
      back:'if(struck<0)return;\nconst T0=heatAt(), fade=1-smooth(2.3,2.95,t);'
    };
  }else if(id==='explosions/big-explosion'){
    const F='const F=fit(o.palette,8);';
    if(key==='dome'||key==='flare'||key==='shell')return {setup:F};
    if(key==='wave')return {setup:F+'\nconst st=stone(o.stone);'};
    if(key==='scorch')return {setup:F+'\nconst HR=heatRamp(fireRamp(F));'};
    if(key==='plume'||key==='pool')return {
      setup:F+'\nconst FR=fireRamp(F), R=new Rng(o.seed);\n'+range(37,40),update:range(101)
    };
    if(['flashes','rings','lights'].includes(key)){
      const lights=key==='lights';
      const init=lights?'const lights=new Lights(), WARM=mix(F[3],F[6],0.45);':'const flashes=[], rings=[];';
      const spawn=lights?range(50,51):range(key==='flashes'?47:48);
      return {setup:[F,init,'let next=0;',range(45),indent(spawn,2),'};'].join('\n'),
        update:range(100)+'\n'+(lights?'lights.update(dt);':range(120))};
    }
  }
}

// A version of the fireball of the big explosion draws it from the same lobes. Both the
// layer alone and all layers together ask for it at the call of the original.
// The tail of the fireball asks in the same way before it draws its puffs one by one.
const plumeCall='plume.draw(p, FR, SM);',tailLoop='for (const [age, x, y, q] of fire) {';
// The two layers of the air behind the ice lance ask on the lines that ice-air.js names.
const asked=(key,text,id)=>{
  if(airCalls[id+'#'+key]){
    const [layer,name,lines]=airCalls[id+'#'+key];
    return lines.reduce((text,[from,to])=>{
      if(text.split(from.trim()).length!==2)throw Error('Missing call: '+id+' '+key);
      return text.replace(from.trim(),()=>to.trim().replaceAll('OFFER(','offered(p, o, t, "'+layer+'", "'+name+'", '));
    },text);
  }
  if(key!=='plume'&&key!=='tail')return text;
  if(key==='plume'?text!==plumeCall:text.split(tailLoop).length!==2)throw Error('Missing call: '+key);
  return key==='plume'?'drawPlume(p, plume, o, FR, SM);':text.replace(tailLoop,'if (!drawTail(p, fire, o, H, t)) '+tailLoop);
};
const drawTail='\nfunction drawTail(p,fire,o,H,t){\n'+
  '  if(!o.stylePass)return false;\n  const pass=Object.create(p);\n  o.stylePass(pass,"tail",t);\n'+
  '  if(!pass.tail)return false;\n  pass.tail(fire,H);\n  return true;\n}\n';
const drawOffered='\nfunction offered(p,o,t,key,name,...given){\n'+
  '  if(!o.stylePass)return false;\n  const pass=Object.create(p);\n  o.stylePass(pass,key,t);\n'+
  '  if(!pass[name])return false;\n  pass[name](...given);\n  return true;\n}\n';
const drawFires='\nfunction drawFires(p,view,o,FR){\n'+
  '  if(o.stylePass){\n    const pass=Object.create(p);\n    o.stylePass(pass,"fire",view.t);\n'+
  '    if(pass.fires)view.list=pass.fires(view.list,FR);\n  }\n  drawPs(p,view,"front",FR);\n}\n';
const drawPlume='\nfunction drawPlume(p,plume,o,FR,SM){\n'+
  '  if(o.stylePass){\n    const pass=Object.create(p);\n    o.stylePass(pass,"plume",plume.t);\n'+
  '    if(pass.plume)return pass.plume(plume,FR,SM);\n  }\n  plume.draw(p,FR,SM);\n}\n';

function singleModule(part,setup,range,backEnd,id){
  const draw=(back)=>part.ranges.filter(([line])=>(line<=backEnd)===back).map(([a,b])=>asked(part.key,range(a,b),id)).join('\n');
  if(setup.drawSetup)return 'return {meta, draw(p,t,o){\n'+indent(setup.drawSetup+'\n'+draw(false),2)+'\n}};';
  const method=(name,body,start='')=>name+'(p){\n'+indent([start,body].filter(Boolean).join('\n'),2)+'\n}';
  const methods=['update(dt){\n'+indent('t+=dt;'+(setup.update?'\n'+setup.update:''),2)+'\n}'];
  if(draw(true))methods.push(method('drawBack',draw(true),setup.back));
  methods.push(method('draw',draw(false),setup.front));
  const content=['let t=0;',setup.setup,'return {\n'+indent(methods.join(',\n'),2)+'\n};'].filter(Boolean);
  return 'return {meta, create(o){\n'+indent(content.join('\n'),2)+'\n}};';
}

function generate({id,title,note,hash,parts,streams={},backEnd=0,styled}){
  const path='src/fx/'+id+'.js',sha256=hash??files[path];
  const original=checked(path,sha256).split('\n');
  const lines=original.slice(),occupied=new Set(),singles=[],info=[];
  const range=(from,to=from)=>{
    const rows=original.slice(from-1,to);
    const pad=Math.min(...rows.filter(l=>l.trim()).map(l=>l.search(/\S/)));
    return rows.map(l=>l.slice(pad)).join('\n');
  };
  const streamLines=Object.values(streams).flat();
  for(const part of parts){
    const {key,label,ranges,kind}=part;
    const setup=soloSetup(id,key,range);
    if(setup)singles.push('case "'+key+'":\n'+indent(singleModule(part,setup,range,backEnd,id),2));
    const positions=kind?streamLines:ranges.map(([a])=>a);
    const sides=['back','front'].filter(side=>positions.some(n=>(n<=backEnd)===(side==='back')));
    info.push({key,label,solo:!!setup,lines:positions,sides});
    for(const [from,to] of ranges){
      for(let n=from;n<=to;n++){
        if(!lines[n-1]||occupied.has(n))throw Error('Invalid range: '+id+' '+n);
        occupied.add(n);
      }
      const pad=lines[from-1].match(/^ */)[0];
      lines[from-1]=pad+'if (o.show("'+key+'")) {\n'+indent(asked(key,range(from,to),id),pad.length+2)+'\n'+pad+'}';
      lines.fill('',from,to);
    }
  }
  let filter='';
  if(streamLines.length){
    for(const [name,numbers] of Object.entries(streams))for(const n of numbers){
      const find=id==='explosions/big-explosion'?'drawPs(p, ps,':' '+name+'.draw(';
      const replacement=id==='explosions/big-explosion'?'drawPs(p, visibleParticles(ps,o),':' visibleParticles('+name+',o).draw(';
      if(!lines[n-1].includes(find))throw Error('Missing emitter: '+id+' '+n);
      lines[n-1]=lines[n-1].replace(find,replacement);
      // Its front fire is drawn before the other particles. A version asks for it there.
      if(id==='explosions/big-explosion')lines[n-1]=lines[n-1].replace('drawPs(p, visibleParticles(ps,o), "front", FR)','drawFires(p, visibleParticles(ps,o), o, FR)');
    }
    // Use a view with its own list. drawPs temporarily partitions its input.
    // Iteration and occlusion order are the same even with many kinds enabled.
    const kinds=Object.fromEntries(parts.filter(p=>p.kind).map(p=>['[P.'+p.kind+']',p.key]));
    const mapping=Object.entries(kinds).map(([k,v])=>k+': "'+v+'"').join(', ');
    const back=id==='explosions/big-explosion'?'q.flag & PF.BACK ? "blazes" : ':'';
    filter='\nconst kinds = {'+mapping+'};\n'+
      'function visibleParticles(ps,o){\n'+
      '  const view=Object.create(ps);\n'+
      '  view.list=ps.list.filter(q=>o.show('+back+'kinds[q.k]'+(back?', true':'')+'));\n'+(styled?
      '  // A version of a layer can draw some particles itself and hand back the others.\n'+
      '  if(o.stylePass)view.draw=(p,side)=>{\n    const pass=Object.create(p);\n    o.stylePass(pass,"stream",ps.t);\n'+
      '    if(pass.particles)view.list=pass.particles(view.list,side);\n    ps.draw.call(view,p,side);\n  };\n':'')+
      '  return view;\n}\n'+(parts.some(part=>part.key==='plume')?drawFires+drawPlume:'');
  }
  if(parts.some(part=>part.key==='tail'))filter+=drawTail;
  if(parts.some(part=>airCalls[id+'#'+part.key]))filter+=drawOffered;
  const text=lines.filter((l,i)=>l||!occupied.has(i+1)).join('\n').replace(/from "(\..+?)"/g,(_,rel)=>{
    const dep=posix.join(posix.dirname(path),rel);
    checked(dep);
    return 'from "../../../../upstream/'+dep+'"';
  });
  return '// Generated by npm run extract:materials from '+path+'.\n'+
    '// MIT (c) 2026 Patch and Hugo Duprez. See upstream/LICENSE and upstream/NOTICE.md.\n'+text+filter+
    '\nexport const source = '+JSON.stringify({id,title,note,commit,sha256})+';\n'+
    'export const parts = [\n'+info.map(v=>'  '+JSON.stringify(v)).join(',\n')+'\n];\n'+
    '\n// Standalone modules omit unrelated initialization and simulation.\n'+
    'export function single(key){\n  switch(key){\n'+indent(singles.join('\n'),4)+'\n  }\n}\n';
}

export function extract({check=false}={}){
  const modules=splits.map(spec=>[new URL(spec.id.split('/')[1]+'.js',target),generate(spec)]);
  if(!check)mkdirSync(target,{recursive:true});
  for(const [file,content] of modules){
    if(check){
      if(readFileSync(file,'utf8')!==content)throw Error('Regenerate material module '+file.href);
    }else writeFileSync(file,content);
  }
}
