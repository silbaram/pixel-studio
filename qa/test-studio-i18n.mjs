// Static catalog audit. Run with node qa/test-studio-i18n.mjs. No browser, storage or rendering.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const dictionary=read('studio/i18n/en.js');
const messages=JSON.parse(dictionary.slice(dictionary.indexOf('{'),dictionary.lastIndexOf('}')+1));
assert.equal(Object.keys(messages).length,dictionary.split('\n').filter(s=>s.startsWith('  "')).length,'duplicate translation');
function load(search,stored) {
  const ctx={location:{search,href:'http://localhost/demo/pages/easy.html'+search},URL,URLSearchParams,
    document:{documentElement:{}},localStorage:{getItem:()=>stored},MutationObserver:class{}};
  for(const file of [dictionary,read('studio/i18n/ui.js')])runInNewContext(file,ctx);
  return ctx.studioLocale;
}
const locale=load('?lang=en','ko');
const issues=new Set();
function check(value,source) {
  if(!value || !/[가-힣]/.test(value))return;
  if(/[가-힣]/.test(locale.english(value)))issues.add(source+' '+value.trim());
}
for(const [key,value] of Object.entries(messages)){
  assert.ok(value.trim()&&!/[가-힣]/.test(value),key);
}
const pages=['index.html',...readdirSync(new URL('../pages/',import.meta.url)).filter(file=>file.endsWith('.html')).map(file=>'pages/'+file)];
for(const page of pages){
  const html=read(page);
  assert.match(html,/i18n\/en\.js.*i18n\/ui\.js.*navigation\.js/s,page);
  for(const [part] of html.replace(/<!--[\s\S]*?-->|<(script|style|code)\b[^>]*>[\s\S]*?<\/\1>/gi,'').matchAll(/<[^>]+>|[^<]+/g)){
    if(part.startsWith('<')){
      for(const [,attr] of part.matchAll(/\s(?:title|aria-label|placeholder|label|alt|aria-description|aria-valuetext)="([^"]*)"/g))check(attr,page);
    }else check(part,page);
  }
}
assert.equal(load('',undefined).text('내 VFX'),'내 VFX');
assert.equal(load('?lang=ko','en').text('내 VFX'),'내 VFX');
assert.equal(load('?lang=xx','en').text('내 VFX'),'My VFX');
assert.equal(locale.route('easy.html?layers=1&open=example#timeline'),'http://localhost/demo/pages/easy.html?layers=1&open=example&lang=en#timeline');
assert.equal(locale.text('0.5초 (15장)'),'0.5 s (15 fr)');
assert.equal(locale.text('레이어 1개'),'1 layer');
assert.equal(locale.text('레이어 2개'),'2 layers');
assert.equal(locale.text('레이어 1개 · 비행 30장 · 충돌 30장 · 전체 90장(3.00초)'),'1 layer · Flight 30 fr · Impact F30 · 90 fr (3.00 s)');
assert.equal(locale.text('레이어 2개 · 충돌 0장 · 전체 15장(0.50초)'),'2 layers · Impact F0 · 15 fr (0.50 s)');
for(const [label,expected] of [
  ['레이어 1줄','1 layer'],['레이어 2줄','2 layers'],
  ['표적에 사용 시 명중 예상 1.00초','Est. hit on cast: 1.00 s'],
  ['이 재료 스킬 제작으로 →','Use in Create Skill →'],
  ['묶음 2개 스킬 제작으로 →','Use 2 layers in Create Skill →'],
  ['불덩이 요청','Fireball prompt'],['불덩이 초안','Fireball draft'],
  ['pixelfx Particles 네이티브 렌더러를 독립 이미터로 사용합니다.','Use the native pixelfx Particles renderer as a standalone emitter.'],
  ['파이어볼 · 시작 0초 · 종료까지 반복 · 주기 1.2초','Fireball · Start 0 s · Loop to end every 1.2 s'],
  ['「My Fireball」 · 1개 효과로 시작합니다. 현재 작업은 백업됩니다.','Start “My Fireball” with 1 effect. Your current work will be backed up.'],
  ['「불꽃」 · 2개 효과의 모양, 시간, 배치를 유지하고 구간을 새 유형에 맞춥니다.','“불꽃” · 2 effects. Keep the artwork, timing and placement. Update the triggers for the new type.']
])assert.equal(locale.text(label),expected,label);
assert.match(locale.text('표적에 사용 시 명중 예상 1.00초 · 일부 레이어가 먼저 끝납니다. 스킬 제작에서 종료까지 반복을 선택하세요.'),/^Est\. hit on cast: 1\.00 s · Some layers/);
assert.match(locale.text('기존 Studio 프리셋 · Legacy Studio · 원본 pixelfx Fireball: 본체·중심, 화염 꼬리, 불티와 연기. 원본 소스 보존.'),/^Legacy Studio preset · Original pixelfx Fireball/);
const {gameNotices,packageNotices}=await import('../studio/export/game-notices.js');
assert.equal(packageNotices('ko'),gameNotices);
assert.equal(packageNotices(),gameNotices);
const {'GAME-USE-EN.txt':guide,...unchanged}=packageNotices('en');
assert.deepEqual(unchanged,gameNotices);
assert.ok(unchanged['GAME-USE-KO.txt'].includes('pivot'));
for(const term of ['pivot','.skill.json','LICENSE.txt','third-party','original terms'])assert.ok(guide.includes(term));
assert.ok(locale.text('「불꽃」을 내 VFX에서 삭제할까요? 이미 사용한 작업은 유지됩니다.').includes('“불꽃”'));
const {exampleDrafts}=await import('../studio/ai/examples.js');
for(const {prompt,plan,label} of exampleDrafts)
  for(const value of [prompt,label,plan.title,plan.summary,...plan.layers.map(l=>l.role)])check(value,'AI samples');
globalThis.studioLocale=locale;
const {materialCards,searchCards,shapeCount}=await import('../studio/materials/material-cards.js');
const {finishedEffects,searchFinished}=await import('../studio/materials/library-items.js');
const {kitEffects}=await import('../src/effects/kit-materials.js');
const {editionsFor}=await import('../src/effects/material-parts/editions.js');
const {particleCatalog}=await import('../src/effects/particle-lab.js');
for(const card of materialCards){
  check(card.title,'card');
  check(card.note,'card note');
  for(const shape of card.shapes)for(const text of [shape.title,shape.source,shape.shown,shape.note])check(text,'shape');
}
for(const effect of finishedEffects){
  for(const text of [effect.title,effect.familyName,effect.kindName])check(text,'effect');
  for(const art of editionsFor(effect.id)){
    check(art.label,'edition');
    check(art.hint.replaceAll('원본','이전 그림'),'edition hint');
  }
}
for(const effect of kitEffects){
  check(effect.label,'kit');
  check(effect.description,'kit description');
  for(const motion of effect.kit.motions){
    check(motion.name,'motion');
    check(motion.note,'motion note');
  }
  for(const option of effect.options){
    check(option.label,'option');
    for(const label of Object.values(option.labels??{}))check(label,'option value');
  }
}
for(const preset of particleCatalog){
  check(preset.label,'particle');
  check(preset.description,'particle description');
}
const hit=finishedEffects.find(e=>e.source==='impacts/hit-spark');
for(const search of [hit.id,hit.title,locale.english(hit.title)])assert.ok(searchFinished({search}).includes(hit),search);
for(const search of ['얼음 파편','ice shard','kit-ice-shard'])assert.ok(searchCards({search}).length,search);
console.log({pages:pages.length,messages:Object.keys(messages).length,cards:materialCards.length,shapeCount,effects:finishedEffects.length,kits:kitEffects.length,particles:particleCatalog.length,missing:issues.size});
if(issues.size){
  console.error([...issues].slice(0,40).join('\n'));
  process.exitCode=1;
}
