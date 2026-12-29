// Reproducible packaging of trusted, pinned upstream modules. No user source is bundled.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../upstream/',import.meta.url));
export const upstreamReports=new URL('../artifacts/research/',import.meta.url);
const commit='a84159688af3ca37a4be05a0d422b94451b2e24e';
export const originalPaths=["fire/fireball", "fire/campfire", "arcane/portal", "arcane/arcane-orb", "lightning/ball-lightning", "explosions/small-explosion", "explosions/plasma-explosion", "explosions/smoke-bomb", "ice/ice-lance", "ice/frost-nova", "ice/ice-spikes", "ice/ice-shatter", "ice/frost-breath", "ice/snowflake-burst", "lightning/zap-hit", "lightning/lightning-strike", "lightning/spark-arc", "melee/sword-slash", "melee/double-slash", "melee/spin-slash", "melee/thrust", "melee/heavy-cleave", "melee/scythe-reap", "impacts/hit-spark", "impacts/crit-hit", "impacts/parry", "impacts/ground-slam", "impacts/shield-block", "impacts/blunt-hit", "arcane/spell-charge", "arcane/arcane-beam", "arcane/mana-burst", "holy/heal-aoe", "holy/sunburst", "shadow/dark-explosion", "shadow/void-orb", "nature/earth-spike", "nature/quake", "nature/poison-cloud", "water/water-orb", "water/drip", "projectiles/energy-disc", "scifi/emp-blast"];
const legacyPaths=new Set(["fire/fireball", "fire/campfire", "arcane/portal", "arcane/arcane-orb", "lightning/ball-lightning", "explosions/small-explosion", "explosions/plasma-explosion", "explosions/smoke-bomb"]);
const core=['math','color','particles','shapes','sim','poses','font','painter','fx','chain'];
const providers={};for(const name of core){const mod=await import(pathToFileURL(resolve(root,`src/core/${name}.js`)));for(const key of Object.keys(mod))providers[key]=`src/core/${name}.js`;}
export async function bundle(entry){const ids=new Map(),chunks=[],hashes={};async function visit(path){if(ids.has(path))return ids.get(path);const id=`m${ids.size}`;ids.set(path,id);const raw=await readFile(path,'utf8');hashes[relative(root,path).replaceAll('\\','/')]=createHash('sha256').update(raw).digest('hex');let prefix='';const re=/^import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["'];?\s*$/gm;for(const m of raw.matchAll(re)){const names=m[1].split(',').map(s=>s.trim()).filter(Boolean);const target=resolve(dirname(path),m[2]);if(target===resolve(root,'src/core/index.js')){const groups={};for(const name of names){const imported=name.split(/\s+as\s+/)[0];if(!providers[imported])throw Error(`Unmapped core ${name}`);(groups[providers[imported]]??=[]).push(name.replace(/\s+as\s+/,':'));}for(const [provider,keys] of Object.entries(groups))prefix+=`const {${keys.join(',')}}=${await visit(resolve(root,provider))};\n`;}else prefix+=`const {${names.map(n=>n.replace(/\s+as\s+/,':')).join(',')}}=${await visit(target)};\n`;}
// A move is a chain of complete effects, each one a module of its own.
const whole=/^import\s*\*\s*as\s+(\w+)\s+from\s*["']([^"']+)["'];?\s*$/gm;for(const m of raw.matchAll(whole))prefix+=`const ${m[1]}=${await visit(resolve(dirname(path),m[2]))};\n`;
const exports=Object.keys(await import(pathToFileURL(path)));const body=raw.replace(/^export\s*\{[^}]+\};?\s*$/gm,'').replace(re,'').replace(whole,'').replace(/^export /gm,'');if(/\bimport\s|^export /m.test(body))throw Error('Unsupported module syntax '+path);chunks.push(`const ${id}=(()=>{\n${prefix}${body}\nreturn {${exports.join(',')}};})();`);return id;}
const id=await visit(resolve(root,entry));return {code:chunks.join('\n'),id,hashes};}
const keepNotice=text=>/licen[cs]e|copyright|spritefusion|sprite fusion|adapted/i.test(text)?text:'';
// Moves and transitions place painters of their own, which know nothing of the Studio scale, opacity and glow. Unchanged,
// they draw straight into the layer. Otherwise they draw once at their native size, and that picture takes the transform.
const stagedDraw=({size:[w,h],origin:[x,y]},room)=>`const direct=(p.scale??1)===1&&p.cs===1&&p.sn===0&&p.fade===1&&p.lightK===1;
const wide=${w+2*room},high=${h+2*room},left=${-x-room},top=${-y-room};
const q=direct?p:new p.constructor({w:wide,h:high,ox:left,oy:top,color:new Uint32Array(wide*high),light:new Uint32Array(wide*high)}).placeScaled(0,0,1);
if(impl.drawBack){q.layer='back';impl.drawBack(q,tt,o);}q.layer='front';impl.draw(q,tt,o);
if(!direct)p.each(left,top,left+wide,top+high,(x,y,sx,sy)=>{
const u=Math.floor(x)-left,v=Math.floor(y)-top;if(u<0||v<0||u>=wide||v>=high)return;
const i=v*wide+u;p.put(sx,sy,q.C[i]);if(q.L[i]&0xffffff)p.add(sx,sy,q.L[i]);
});`;
export async function bundleEffect(path){const entry=`src/fx/${path}.js`,original=await import(pathToFileURL(resolve(root,entry))),{code,id,hashes}=await bundle(entry),meta=original.meta;
// These effects need the stock actor for their silhouette or head position.
// Keep it self-contained and leave all other actor-dependent sources excluded.
let actorSource='',actorOption='';
if(['holy/resurrection','shadow/curse','status/stunned','status/confused','status/sleep','holy/halo','holy/divine-shield','holy/blessing','holy/heal','ui/level-up','status/haste','status/slowed','lightning/electrified',
    'status/charmed','status/rage','status/cursed',
    'status/burning','status/poisoned','status/bleeding',
    'status/frozen','arcane/blink-in','arcane/blink-out',
    'spawn/respawn-beam','spawn/disintegrate','spawn/soul-rise',
    'scifi/scanner','scifi/glitch','scifi/warp-out','impacts/hit-flash','shadow/life-steal'].includes(path)&&meta.actor===2){
 const stock=await bundle('src/core/actor.js');
 Object.assign(hashes,stock.hashes);
 actorSource='const stockBody=(()=>{\n'+stock.code+'\nreturn '+stock.id+'.stockActor(2);})();\n';
 actorOption='o.actor=stockBody;\n';
}else if(/\bo\.actor\b/.test(await readFile(resolve(root,entry),'utf8')))throw Error('Actor-dependent original excluded '+path);
// The pinned chest also pulls in the scratch painter and actor modules. Strip only leading
// indentation in this bundle to stay within the 100k limit, retaining the MIT notices.
// A move carries every effect of its chain. The three largest also leave out comments that hold no notice.
const move=path.startsWith('moves/'),staged=move||path.startsWith('transitions/');
let packed=path==='pickups/chest-open'||move?code.replace(/^[ \t]+/gm,''):code;
if(move&&packed.length>98000)packed=packed.replace(/(?:^\/\/.*\n)+/gm,keepNotice).replace(/^\/\*\*[\s\S]*?\*\/\n/gm,keepNotice);
const source=`// patch-gg/pixelfx ${commit}, MIT. Module packaging only; original bodies preserved.\n${packed}\n${actorSource}const original=${id};\nreturn {layers:[{id:'upstream',name:${JSON.stringify(meta.name)},sourceDuration:${meta.duration},sourceLoop:${meta.loop},draw(p,t,ctx){\nconst o={...original.meta.options,...ctx.params.upstream};\n// Match upstream resolveOptions: variable-length ramps are resampled to declared length.\nfor(const [key,def] of Object.entries(original.meta.options))if(Array.isArray(def)&&Array.isArray(o[key])&&def.length!==o[key].length)o[key]=fx.fit(o[key],def.length).map(fx.toHex);\n${actorOption}const impl=original.create?original.create(o):original;\n// Canonical upstream 30 Hz playback, each update subdivided to 120 Hz.\nconst frames=Math.floor(t*30+1e-9);let elapsed=0;for(let f=0;f<frames;f++){elapsed+=1/30;if(impl.update)for(let j=0;j<4;j++)impl.update(1/120,o);}const remainder=t-elapsed;if(remainder>1e-9){elapsed+=remainder;const n=Math.max(1,Math.ceil(remainder*120-1e-9));if(impl.update)for(let i=0;i<n;i++)impl.update(remainder/n,o);}\nconst tt=original.meta.loop?elapsed%original.meta.duration:Math.min(elapsed,original.meta.duration);\n${staged?stagedDraw(meta,move?64:0):"if(impl.drawBack){p.layer='back';impl.drawBack(p,tt,o);}p.layer='front';impl.draw(p,tt,o);"}\n}}]};`;
if(source.length>100000)throw Error('Source limit '+path);return {id:'pixelfx-'+(legacyPaths.has(path)?path.split('/').at(-1):path.replaceAll('/','-')),category:path.split('/')[0],meta,source,provenance:{repository:'https://github.com/patch-gg/pixelfx',commit,path:entry,paths:Object.keys(hashes),hashes,license:'MIT',adaptation:'Module packaging only; original function bodies retained. Simulation replay follows upstream canonical 30 Hz playback, subdivided to 120 Hz, plus a final fractional-frame step.'}};
}
export async function writeBundles(effects){
await writeFile(new URL('../src/effects/upstream-bundles.js',import.meta.url),'// Generated by tools/build-upstream-options.mjs; do not edit.\nexport const upstreamBundles='+JSON.stringify(effects)+';\n');
const manifest=Object.assign({},...effects.map(e=>e.provenance.hashes));
await mkdir(upstreamReports,{recursive:true});
await writeFile(new URL('generated-SHA256-MANIFEST.json',upstreamReports),JSON.stringify({repository:'https://github.com/patch-gg/pixelfx',commit,license:'MIT',files:manifest},null,2)+'\n');
}
export async function approvedPaths(){try{return JSON.parse(await readFile(new URL('./upstream-approved.json',import.meta.url),'utf8'));}catch(e){if(e.code==='ENOENT')return originalPaths;throw e;}}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const effects=[];for(const path of await approvedPaths())effects.push(await bundleEffect(path));await writeBundles(effects);console.log('Bundled',effects.map(e=>[e.id,e.source.length]));}
