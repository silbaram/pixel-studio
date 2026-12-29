// Lays the confirmed drawing of each finished effect beside the common materials and the cards of the library, and writes the table that
// the next batches go by. Texts and lists are read; nothing is drawn. What a person has decided is in verdicts.js.
// Usage: node tools/shared-materials/survey.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs';
import {createDefaultCue} from '../../src/core/guided-authoring.js';
import {categories,materialCatalog} from '../../src/effects/material-parts/catalog.js';
import {defaultEdition} from '../../src/effects/material-parts/defaults.js';
import {editionsFor} from '../../src/effects/material-parts/editions.js';
import {partEffectId} from '../../src/effects/material-parts/stage.js';
import {SHARED_SET,kitEffect,kitEffectId,kitEffects} from '../../src/effects/kit-materials.js';
import {finishedEffects} from '../../studio/materials/library-items.js';
import {cardOf,materialCards,shapeCount} from '../../studio/materials/material-cards.js';
import {drawingOf} from './drawings.mjs';
import {recomposed} from './recompose.mjs';
import {BEAM_PIECES,BLADE_PIECES,BLOW_PIECES,CHIP_PIECES,CLOUD_PIECES,DRIFT_PIECES,DROP_PIECES,DUST_PIECES,FLAME_PIECES,FLASH_PIECES,FLUNG_PIECES,FUME_PIECES,GLYPH_PIECES,HEAP_PIECES,ICE_PIECES,LIGHT_PIECES,LOOT_PIECES,MOVE_PIECES,NEXT,PAIRS,PIECES,PUFF_PIECES,RING_PIECES,ROCK_PIECES,SCORCH_PIECES,SEA_PIECES,SMALL,TRACE_PIECES,UNTRIED,USE_PIECES,VERDICTS,VOLT_PIECES,WATER_PIECES,verdicts} from './verdicts.js';

// An effect that got pieces in two batches is in the list of recompose.mjs once for each: here it is one, in the first of the two, with all that is used in it.
// One that was only put back into another edition than the confirmed one is no such effect: it is told of among the pieces.
const works=[...Map.groupBy(recomposed.filter(r=>!r.edition),r=>r.effect).values()].map(list=>list.length<2?list[0]:{...list.toSorted((a,b)=>(a.batch??1)-(b.batch??1))[0],uses:[...new Set(list.flatMap(r=>r.uses.split(' · ')))].join(' · ')});
const root=new URL('../../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8').replace(/\r\n/g,'\n');
const name=id=>id==='part-ring'?cardOf(id).title:kitEffect(kitEffectId(id)).label;

// ---- functions that several drawings have in them, alike in more than half of their runs of four words. Tools that every drawing needs are left out.
const TOOLS=/^(render|halves|plan|put|make|dice|wrap|rolls|seeded|shine|gleam|glow|warm|add|chance|hash|mark|roll|lot|depth|set|word|cell|cold|hot|poly|each|gleams|seg|out)$/;
function functionsIn(text){
  const out=[];
  for(const m of text.matchAll(/(?:const |,\s*|;\s*)(\w+)=(\([^()]*(?:\([^()]*\)[^()]*)*\)|\w+)=>/g)){
    const from=m.index+m[0].length;let i=from,deep=0;
    for(;i<text.length;i++){const c=text[i];if('({['.includes(c))deep++;else if(')}]'.includes(c)){deep--;if(deep<0)break;if(deep===0&&c==='}'&&text[from]==='{'){i++;break;}}else if(deep===0&&(c===';'||c===','&&text[from]!=='{'))break;}
    out.push([m[1],text.slice(from,i)]);
  }
  for(const m of text.matchAll(/function (\w+)\(/g)){
    const from=text.indexOf('{',text.indexOf(')',m.index));let i=from,deep=0;
    for(;i<text.length;i++)if(text[i]==='{')deep++;else if(text[i]==='}'&&--deep===0){i++;break;}
    out.push([m[1],text.slice(from,i)]);
  }
  return out.filter(([n,body])=>body.length>90&&!TOOLS.test(n));
}
const runs=body=>{const words=body.match(/[A-Za-z_]\w*|\d*\.?\d+|[^\s\w]/g).map(w=>/^[\d.]+$/.test(w)?'#':w),all=new Set();for(let i=0;i+3<words.length;i++)all.add(words.slice(i,i+4).join(' '));return all;};
function sameCode(rows){
  const all=rows.filter(r=>r.file).flatMap(r=>functionsIn(read('tools/'+r.file+'.js')).map(([n,body])=>({id:r.id,n,runs:runs(body)}))),taken=new Set(),groups=[];
  for(const a of all){
    if(taken.has(a))continue;const group=[a];taken.add(a);
    for(const b of all){if(taken.has(b)||b.id===a.id)continue;let both=0;for(const run of a.runs)if(b.runs.has(run))both++;if(both/(a.runs.size+b.runs.size-both)>.55){group.push(b);taken.add(b);}}
    const effects=[...new Set(group.map(g=>g.id))];if(effects.length>1)groups.push({names:[...new Set(group.map(g=>g.n))],effects});
  }
  return groups.sort((a,b)=>b.effects.length-a.effects.length);
}

const everything=finishedEffects.map(e=>{
  const plain=e.id.startsWith('whole-')?null:e.id,edition=plain?defaultEdition(plain):null,parts=materialCatalog.filter(p=>p.source===e.source||p.id.startsWith(e.source+'#'));
  const better=parts.filter(p=>{const o=createDefaultCue(partEffectId(p)).options.edition;return o&&o!=='original';});
  return {id:e.source,title:e.title,family:e.family,edition,label:(edition&&editionsFor(plain).find(x=>x.id===edition)?.label||'').replace('재제작 · ','')||'원본',file:plain?drawingOf(plain,edition):null,
    parts,better,cards:[...new Set(parts.map(p=>cardOf(p.id).title))],assembly:e.assembly,...verdicts[e.source]};
});
const rows=everything.filter(r=>!r.assembly),titles=new Map(everything.map(r=>[r.id,r.title]));
for(const r of rows){if(!r.verdict)throw Error('No verdict for '+r.id);for(const id of r.reuse)if(id!=='part-ring'&&!SHARED_SET.includes(id))throw Error(r.id+': '+id);}
if(rows.length!==241||Object.keys(verdicts).length!==241)throw Error('241 effects are expected');
{const a=rows.filter(r=>r.verdict==='적용').map(r=>r.id).sort().join(),b=works.map(r=>r.effect).sort().join();if(a!==b)throw Error('recompose.mjs has other effects: '+b);}
const groups=sameCode(everything),shares=id=>groups.filter(g=>g.effects.includes(id)).map(g=>g.names.join('/')+' ('+g.effects.filter(e=>e!==id).map(e=>titles.get(e)).join(', ')+')');

const n=v=>v.toLocaleString('en-US'),table=(head,lines)=>['| '+head.join(' | ')+' |','|'+head.map(h=>/효과 수$|재제작$/.test(h)?'---:':'---').join('|')+'|',...lines.map(l=>'| '+l.map(c=>String(c).replaceAll('|','/')).join(' | ')+' |')].join('\n');
const sum=(list,f)=>list.reduce((a,r)=>a+f(r),0),whole=rows.filter(r=>r.file),split=rows.filter(r=>!r.file);
const cell=v=>/[",\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
const csv='\ufeff'+[['ID','이름','분류','확정 기본판','기본판 ID','그림을 만드는 파일','판정','아직 떼지 않은 조각','지금 쓸 수 있는 공용 재료','전용으로 남길 것','같은 코드를 쓰는 다른 효과','조각 수','개선판이 기본인 조각','조각이 있는 카드'],
  ...rows.map(r=>[r.id,r.title,categories[r.family]??r.family,r.label,r.edition??'',r.file?'tools/'+r.file+'.js':'조각을 겹친 그림',r.verdict,r.series.join(', '),r.reuse.map(name).join(', '),r.own,shares(r.id).join('; '),r.parts.length,r.better.map(p=>p.label).join(', '),r.cards.join(', ')])].map(l=>l.map(v=>cell(String(v))).join(',')).join('\r\n')+'\r\n';

// ---- the batches: what was put back in each of them, and which pieces of the later ones are new
const batch=n=>works.filter(r=>(r.batch??1)===n),title=r=>titles.get(r.effect),NEW=['굵은 반짝임','바늘빛'],[WET,VOLT,COLD,AIR]=[WATER_PIECES,VOLT_PIECES,ICE_PIECES,DRIFT_PIECES].map(list=>list.filter(p=>p[1]==='신규').map(p=>p[3])),KEPT=['동전','보석','하트'],WRITTEN=['룬 글자','별꼴 문양','문양 고리'],STOOD=['빛기둥','오르는 고리'],CUT=['검광','베기 잔상','칼빛 조각'],BLOWN=['타격 불티'],DRIVEN=['구르는 먼지'],HUNG=['엉긴 연기','연기 띠'],BURNT=FLAME_PIECES.filter(p=>p[1]==='신규').map(p=>p[3]),CARVED=['깎은 바위','튀는 돌멩이'],LEFT=['늘어지는 불꽃','번지는 온기'],HEAPED=['깎은 먼지'],BOILING=['불 품은 구름'],uses=r=>r.uses.split(' · ');
const again=batch(1).filter(r=>uses(r).some(u=>NEW.includes(u))||r.form),wetAgain=works.filter(r=>r.batch!==3&&r.batch!==18&&uses(r).some(u=>WET.includes(u))),voltAgain=works.filter(r=>r.batch!==4&&uses(r).some(u=>VOLT.includes(u))),driftAgain=works.filter(r=>r.batch!==6&&uses(r).some(u=>AIR.includes(u))),lootAgain=works.filter(r=>r.batch!==7&&uses(r).some(u=>KEPT.includes(u))),glyphAgain=works.filter(r=>r.batch!==8&&uses(r).some(u=>WRITTEN.includes(u))),beamAgain=works.filter(r=>r.batch!==9&&uses(r).some(u=>STOOD.includes(u))),bladeAgain=works.filter(r=>r.batch!==10&&uses(r).some(u=>CUT.includes(u))),moveAgain=works.filter(r=>r.batch!==11&&uses(r).includes('각진 돌')),burnAgain=works.filter(r=>r.batch!==15&&uses(r).some(u=>BURNT.includes(u))),rockAgain=works.filter(r=>r.batch!==16&&uses(r).some(u=>CARVED.includes(u))),warmAgain=works.filter(r=>r.batch!==17&&uses(r).some(u=>LEFT.includes(u))),flungAgain=works.filter(r=>r.batch!==19&&recomposed.some(q=>q.batch===19&&q.effect===r.effect)),ringAgain=works.filter(r=>r.batch!==20&&uses(r).includes('지면 고리')),heapAgain=works.filter(r=>r.batch!==21&&uses(r).some(u=>HEAPED.includes(u))),cloudAgain=works.filter(r=>r.batch!==24&&recomposed.some(q=>q.batch===24&&q.effect===r.effect)),members=who=>Array.isArray(who)?who.map(id=>titles.get(id)):works.filter(r=>uses(r).includes(who)&&(r.batch===2||[...NEW,...WET,...VOLT,...COLD,...AIR,...KEPT,...WRITTEN,...STOOD,...CUT,...BLOWN,...DRIVEN,...HUNG,...BURNT,...CARVED,...LEFT,...HEAPED,...BOILING].includes(who))||r.form===who).map(title);
const pieces=list=>table(['대조한 조각','결과','이유','효과 수','효과'],list.map(([name,what,why,who])=>[name,what,why,members(who).length,members(who).join(', ')]));
const md=`# 완성 효과 241종과 공용 재료 대조

기존 조립 효과 3종(파이어볼 던지기, 로켓 발사와 폭발, 지면 내리찍기)을 뺀 완성 효과 241종의 확정 기본판을 분리 재료 ${kitEffects.length}종, 공용 재료 ${SHARED_SET.length}종, 개별 재료 카드 ${n(materialCards.length)}장의 모양 ${n(shapeCount)}가지와 대조한 표다. 다음 묶음은 이 표에서 이어서 정한다.

- **대조 방법**　그림을 만드는 코드, 조각 이름과 카드, 기본판 설명을 읽었다. 241종을 모두 렌더해 본 것은 아니다. 같은 그림이라고 확인한 것은 「적용」 ${rows.filter(r=>r.verdict==='적용').length}종뿐이다.
- **판정**　사람이 정한 내용은 [verdicts.js](../tools/shared-materials/verdicts.js)에 있다. 나머지 열은 [survey.mjs](../tools/shared-materials/survey.mjs)가 저장소에서 센다.
- **전체 열**　그림 파일, 같은 코드를 쓰는 효과, 조각과 카드는 [SHARED-SURVEY.csv](SHARED-SURVEY.csv)에 있다.

## 결과

${table(['판정','뜻','효과 수'],Object.entries(VERDICTS).map(([k,v])=>[k,v,rows.filter(r=>r.verdict===k).length]))}

241종 가운데 **${whole.length}종은 통째로 다시 그린 그림**이다. 이 효과들의 카드 조각 ${n(sum(whole,r=>r.parts.length))}개 중 개선판이 기본인 것은 ${sum(whole,r=>r.better.length)}개다. 나머지는 원본 조각이라, 지금 보이는 개선판의 재료를 따로 쓰려면 새로 떼어 내야 한다. 조각을 겹쳐 만드는 ${split.length}종은 개선판 조각 ${sum(split,r=>r.better.length)}개가 이미 카드에 있다.

## 다시 끼워 확인한 묶음

확정 기본판의 그림에 공용 재료를 다시 끼워 시드 세 가지의 모든 장에서 칸과 빛이 같음을 확인한 효과만 셌다.

${table(['묶음','다시 끼운 효과 수','효과'],[['빛 첫 묶음',batch(1).length,batch(1).map(title).join(', ')],['빛 둘째 묶음에서 새로 확인',batch(2).length,batch(2).map(title).join(', ')],['물 묶음에서 새로 확인',batch(3).length,batch(3).map(title).join(', ')],['전기 묶음에서 새로 확인',batch(4).length,batch(4).map(title).join(', ')],['얼음 묶음에서 새로 확인',batch(5).length,batch(5).map(title).join(', ')],['흩날리는 조각 묶음에서 새로 확인',batch(6).length,batch(6).map(title).join(', ')],['획득물 묶음에서 새로 확인',batch(7).length,batch(7).map(title).join(', ')],['마법 문양 묶음에서 새로 확인',batch(8).length,batch(8).map(title).join(', ')],['빛기둥 묶음에서 새로 확인',batch(9).length,batch(9).map(title).join(', ')],['베기 자국 묶음에서 새로 확인',batch(10).length,batch(10).map(title).join(', ')],['동작 조합 묶음에서 새로 확인',batch(11).length,batch(11).map(title).join(', ')],['타격 불티 묶음에서 새로 확인',batch(12).length,batch(12).map(title).join(', ')],['바닥 먼지 묶음에서 새로 확인',batch(13).length,batch(13).map(title).join(', ')],['공중의 연기 묶음에서 새로 확인',batch(14).length,batch(14).map(title).join(', ')],['불길과 불덩이 묶음에서 새로 확인',batch(15).length,batch(15).map(title).join(', ')],['깎은 바위 묶음에서 새로 확인',batch(16).length,batch(16).map(title).join(', ')],['남은 빛 묶음에서 새로 확인',batch(17).length,batch(17).map(title).join(', ')],['남은 물 묶음에서 새로 확인',batch(18).length,batch(18).map(title).join(', ')],['곧은 불티와 모래 묶음에서 새로 확인',batch(19).length,batch(19).map(title).join(', ')],['바닥 충격 고리 묶음에서 새로 확인',batch(20).length,batch(20).map(title).join(', ')||'없음'],['깎은 먼지 묶음에서 새로 확인',batch(21).length,batch(21).map(title).join(', ')],['마름모 조각 묶음에서 새로 확인',batch(22).length,batch(22).map(title).join(', ')||'없음'],['탄 바닥 묶음에서 새로 확인',batch(23).length,batch(23).map(title).join(', ')||'없음'],['불덩이와 불붙은 조각 묶음에서 새로 확인',batch(24).length,batch(24).map(title).join(', ')||'없음'],['그림자 방울 묶음에서 새로 확인',batch(25).length,batch(25).map(title).join(', ')],['누적 고유 효과',works.length,'앞 묶음에 이미 든 '+again.length+'종('+again.map(title).join(', ')+')은 빛 둘째 묶음의 조각도, '+wetAgain.length+'종('+wetAgain.map(title).join(', ')+')은 물 조각도, '+voltAgain.length+'종('+voltAgain.map(title).join(', ')+')은 전기 조각도, '+driftAgain.length+'종('+driftAgain.map(title).join(', ')+')은 흩날리는 조각도, '+lootAgain.length+'종('+lootAgain.map(title).join(', ')+')은 동전이나 보석, 하트도, '+glyphAgain.length+'종('+glyphAgain.map(title).join(', ')+')은 문양 고리도, '+beamAgain.length+'종('+beamAgain.map(title).join(', ')+')은 빛기둥이나 오르는 고리도, '+bladeAgain.length+'종('+bladeAgain.map(title).join(', ')+')은 검광이나 칼빛 조각도, '+moveAgain.length+'종('+moveAgain.map(title).join(', ')+')은 각진 돌과 달아오른 균열도, '+burnAgain.length+'종('+burnAgain.map(title).join(', ')+')은 불길과 불씨도, '+rockAgain.length+'종('+rockAgain.map(title).join(', ')+')은 깎은 바위나 튀는 돌멩이도, '+warmAgain.length+'종('+warmAgain.map(title).join(', ')+')은 번지는 온기도, '+flungAgain.length+'종('+flungAgain.map(title).join(', ')+')은 곧은 불티나 모래도, '+ringAgain.length+'종('+ringAgain.map(title).join(', ')+')은 지면 고리도, '+heapAgain.length+'종('+heapAgain.map(title).join(', ')+')은 깎은 먼지도, '+cloudAgain.length+'종('+cloudAgain.map(title).join(', ')+')은 불덩이나 불붙은 조각도 끼웠다. 모두 한 번만 셌다.']])}

### 빛 둘째 묶음에서 대조한 조각

${pieces(PIECES)}

### 물 묶음에서 대조한 조각

${pieces(WATER_PIECES)}

### 전기 묶음에서 대조한 조각

${pieces(VOLT_PIECES)}

### 얼음 묶음에서 대조한 조각

${pieces(ICE_PIECES)}

### 흩날리는 조각 묶음에서 대조한 조각

${pieces(DRIFT_PIECES)}

### 획득물 묶음에서 대조한 조각

${pieces(LOOT_PIECES)}

### 마법 문양 묶음에서 대조한 조각

${pieces(GLYPH_PIECES)}

### 빛기둥 묶음에서 대조한 조각

${pieces(BEAM_PIECES)}

### 베기 자국 묶음에서 대조한 조각

${pieces(BLADE_PIECES)}

### 동작 조합 묶음에서 대조한 조각

조립 효과에서 나온 재료의 붓을 그대로 끼웠다. 새 재료는 만들지 않았다.

${pieces(MOVE_PIECES)}

### 타격 불티 묶음에서 대조한 조각

네 그림의 불티에 있던 재료를 먼저 하나씩 끼워 보고, 같은 그림이 되지 않는 것만 새로 떼었다. 「찢어지는 빛」은 새 재료가 아니라 재분류다.

${pieces(BLOW_PIECES)}

### 바닥 먼지 묶음에서 대조한 조각

먼지 자리에 「알갱이 연기」와 「말리는 연기」를 먼저 끼워 보았다. 같은 그림이 되지 않아 새로 떼었다. 별빛과 나뭇잎, 빛기둥은 이미 있던 재료로 바꿔 끼웠다. 후보 11종 가운데 무거운 착지는 완성 효과의 기본 확장판에 이 먼지가 없어 적용한 효과로 세지 않았다.

${pieces(DUST_PIECES)}

### 공중의 연기 묶음에서 대조한 조각

연기 자리에 「구르는 먼지」, 「알갱이 연기」, 「말리는 연기」를 먼저 끼워 보았다. 덩이를 칠하는 붓은 「구르는 먼지」와 같아 그대로 쓰고, 덩이가 솟고 매달리고 감기는 식만 새로 떼었다. 후보 17종 가운데 어둠 폭발과 독구름, 추진 비행은 저마다의 식이라 전용으로 옮겼다. 지면 폭발과 연막, 포물선 비행은 붓만 바꿔 끼웠다.

${pieces(FUME_PIECES)}

### 불길과 불덩이 묶음에서 대조한 조각

불길 자리에 기존 불 여섯 가지를, 연기 자리에 연기와 먼지 재료를 먼저 끼워 보았다. 연기와 먼지는 이미 있던 재료로 바꿔 끼웠고, 같은 그림이 되지 않은 불만 새로 떼었다. 후보 11종 가운데 몸에 붙은 불은 저만의 식이라 전용으로 옮겼다. 화로와 모닥불, 횃불은 불을 칠하는 붓만 같다.

${pieces(FLAME_PIECES)}

### 깎은 바위 묶음에서 대조한 조각

돌 자리에 「각진 돌」과 「부스러진 돌」을, 모래 자리에 「흙 알갱이」를, 먼지 자리에 연기와 먼지 재료를 먼저 끼워 보았다. 같은 그림이 되지 않은 돌만 새로 떼었다. 후보 4종 가운데 붓과 움직임까지 같은 것은 지면 강타와 둔탁한 타격이고, 견인 광선은 붓만, 무거운 착지는 움직임만 같다. 앞 묶음에서 센 효과의 돌도 함께 바꿔 끼웠지만 다시 세지 않았다. 전용으로 두었던 덩굴 채찍은 흙덩이가 같은 붓이라 적용으로 옮겼다.

${pieces(ROCK_PIECES)}

### 남은 빛 묶음에서 대조한 조각

빛 자리에 별빛, 십자 빛, 꼬리 끄는 빛, 바늘빛, 굵은 반짝임과 불티 재료를, 연기 자리에 먼지와 연기 재료를 먼저 끼워 보았다. 후보 12종 가운데 열하나는 이미 있던 재료로 바꿔 끼운 것이 하나 이상 있다. 획득 섬광은 같은 그림이 된 재료가 없어 전용으로 옮겼다. 앞서 전용으로 미룬 맞은 자리의 온기는 세 그림에서 같아 새 재료로 떼었고, 그 세 효과는 다시 세지 않았다.

${pieces(LIGHT_PIECES)}

### 남은 물 묶음에서 대조한 조각

물 묶음에서 재사용 가능으로 미뤄 둔 셋이다. 조각마다 물방울, 파문, 물 왕관, 물기둥, 포말 그물, 맑은 거품과 연기, 별빛, 눈, 돌 재료를 먼저 끼워 보았다. 새 재료는 없다. 두 그림에서 같은 튀는 구슬만 「물방울」의 모양으로 더했다. 세 효과의 큰 몸은 모두 전용이라, 적용으로 센 것은 끼워 본 조각에 한한다.

${pieces(SEA_PIECES)}

### 곧은 불티와 모래 묶음에서 대조한 조각

두 계열에서 겹친 효과를 빼면 41종이다. 붓과 걸음을 따로 바꿔 끼웠다. 두 붓과 불티의 걸음은 앞 묶음에서 이미 적어 둔 셈이라 새 재료는 만들지 않고, 「튀는 불티」와 「흙 알갱이」에 모양 하나와 움직임 하나씩을 더했다. 38종은 앞 묶음에서 이미 세었다. 새로 센 것은 셋이다. 방어막 충돌과 연소 소멸은 줄로 보이는 불티가, 석화는 네 칸 모래가 실제로 그려진다. 어둠 폭발은 확정 기본판에 두 조각이 없다. 칸 수는 시드 세 가지에서 여섯 장마다 잰 값이고, 모든 칸이 같다는 것은 모든 장에서 확인했다.

${pieces(FLUNG_PIECES)}

### 바닥 충격 고리 묶음에서 대조한 조각

고리 자리에 「파문」과 고리 재료들을 먼저 끼워 보았다. 붓과 퍼지는 셈은 이미 있던 기본 재료 「지면 고리」와 같아 새 재료를 만들지 않았다. 다만 「지면 고리」의 모양 네 가지에는 저마다 마감이 더해져 있어, 마감 없이 그대로 퍼지는 모양 「바닥 충격」 하나를 더했다. 17종은 모두 앞 묶음에서 이미 세어 수는 그대로다. 칸 수는 고리가 보이는 모든 장에서 시드 세 가지로 잰 값이다.

${pieces(RING_PIECES)}

### 깎은 먼지 묶음에서 대조한 조각

덩이 자리에 「구르는 먼지」, 「알갱이 연기」, 「말리는 연기」, 「깎은 바위」를 먼저 끼워 보았다. 같은 그림이 되지 않아 덩이를 깎는 붓만 새로 떼었다. 움직임은 새로 만들지 않고 「구르는 먼지」와 「엉긴 연기」에 있던 것을 쓴다. 여섯은 앞 묶음에서 이미 센 효과이고, 전용으로 두었던 어둠 폭발은 같은 붓이라 적용으로 옮겼다. 비율은 시드 세 가지의 모든 장에서, 그림이 칠하는 칸 가운데 달라지는 칸이다.

${pieces(HEAP_PIECES)}

### 마름모 조각 묶음에서 대조한 조각

조각 자리에 「얼음 부스러기」의 두 모양, 「튀는 돌멩이」의 두 모양, 「각진 돌」, 「부스러진 돌」, 「흙 알갱이」를 먼저 끼워 보았다. 붓은 같은 그림이 되지 않았고, 움직임은 「튀는 돌멩이」와 모두 같았다. 새 재료를 만들지 않고 「튀는 돌멩이」에 모양 「마름모 조각」과 색 「맑은 얼음」을 더했다. 다섯은 모두 앞 묶음에서 이미 센 효과라 누적은 그대로다. 칸 수는 시드 세 가지의 모든 장에서 잰 값이다.

${pieces(CHIP_PIECES)}

### 원으로 칠하는 먼지와 연기에서 대조한 조각

원 자리에 「구르는 먼지」, 「엉긴 연기」, 「깎은 먼지」, 「알갱이 연기」, 「말리는 연기」와 기본 재료 「연기」를 먼저 끼워 보았다. 뺐을 때보다 다른 칸이 줄어드는 재료가 없다. 같은 그림이 되는 것은 파티클의 입자 모양과 카드에 있는 조각이다. 둘 다 이미 고를 수 있어 새 재료나 모양을 만들지 않았다. 27종은 모두 앞 묶음에서 이미 센 효과라 누적은 그대로다. 칸 수는 시드 세 가지의 모든 장에서 잰 값이고, [쓰는 법](SHARED-MATERIALS.md#원으로-칠하는-먼지와-연기)은 따로 적었다.

${pieces(PUFF_PIECES)}

### 탄 바닥 묶음에서 대조한 조각

바닥 자리에 「눌린 자국」의 세 바닥과 「번지는 온기」를 먼저 끼워 보았다. 같은 그림이 되지 않아, 같은 셈으로 식는 부분만 한곳에 적고 「눌린 자국」의 움직임 하나로 더했다. 새 재료는 없다. 후보에 적었던 8종 말고도 운석 낙하와 유도 비행에 같은 셈이 있어 함께 바꿔 끼웠다. 10종은 모두 앞 묶음에서 이미 센 효과라 누적은 그대로다. 「눌린 자국」은 이제 여러 완성 효과가 함께 쓰므로 공용 재료로 옮겼다. 칸 수는 시드 세 가지의 모든 장에서 잰 값이다.

${pieces(SCORCH_PIECES)}

### 불덩이와 불붙은 조각 묶음에서 대조한 조각

네 조각이다. 테가 짙은 불덩이, 불붙은 작은 조각, 불이 든 연기 덩이, 혼이 뱉는 작은 불덩이의 자리에 「식는 불방울」, 「갈래 불길」, 「깜박이는 불씨」, 「튀는 불티」, 「엉긴 연기」, 「깎은 먼지」를 먼저 끼워 보았다. 불이 든 연기 덩이는 대신할 재료가 없어 새 재료 「불 품은 구름」으로 떼었다. 나머지 셋은 있던 재료의 모양으로 더했다. 겹친 효과를 빼면 7종이다. 다섯은 앞 묶음에서 이미 세었고, 전용으로 두었던 떠다니는 해골과 도깨비불은 같은 붓과 걸음이라 적용으로 옮겼다. 칸 수는 시드 세 가지의 모든 장에서 잰 값이다.

${pieces(CLOUD_PIECES)}

### 순간의 빛과 바닥에 고이는 빛에서 대조한 조각

세 빛이다. 바닥에 고이는 빛 9종, 섬광 돔 2종, 총구의 섬광 3종에서 빛의 자리에 있던 재료와 다른 효과의 조각을 먼저 끼워 보았다. 붓은 저마다 하나라 한곳에 적으면 시드 세 가지의 모든 장이 같지만, 그 붓으로 그린 조각이 이미 카드에 있어 새로 떼지 않았다. 조각과 완성 효과는 시간을 재는 자리가 반 장 달라 빛이 255단계 가운데 7까지, 돔의 반지름이 한 칸까지 다르고, 폭발 통의 조각은 한 장 늦게 켜지고 산탄과 포탄의 조각은 한 장 더 남는다. 흙 폭발의 두 조각에 완성 효과와 같은 시각을 넣어 보면 모든 칸이 같다. 겹친 효과를 빼면 12종이고 모두 앞 묶음에서 이미 세어 누적은 그대로다. 대폭발과 대형 구름 폭발은 완성 효과가 이 조각으로 그려진다. 칸 수는 시드 1, 7, 42의 모든 장을 더한 값이다.

${pieces(FLASH_PIECES)}

### 무기와 번개가 지나간 선에서 대조한 조각

무기가 지나간 띠 3종, 그 길의 빛과 점 2종, 번개가 지나간 선 2종에서 「검광」, 「베기 잔상」, 「칼빛 조각」, 「번개 줄기」, 「잔전류」와 다른 효과의 조각을 먼저 끼워 보았다. 붓은 저마다 하나라 한곳에 적으면 시드 세 가지의 모든 장이 같지만, 그 붓으로 그린 조각이 이미 카드에 있어 새로 떼지 않았다. 조각에 완성 효과와 같은 시각을 넣고 보정 강도를 1로 두면 여섯 조각 모두 눈에 띄게 다른 칸이 없다. 처음 넣을 때는 두 가지가 다르다. 조각은 한 장이 시작하는 때를, 완성 효과는 한 장의 가운데를 그려 빠른 무기에서는 반 장만큼 덜 나아간 자리에 있다. 또 「호」, 「베기」, 「자취」의 끊긴 점은 옅게 이어지고 낙뢰의 조각은 밝기가 다시 매겨진다. 겹친 효과를 빼면 5종이고 모두 앞 묶음에서 이미 세어 누적은 그대로다. 칸 수는 시드 1, 7, 42의 모든 장을 더한 값이다.

${pieces(TRACE_PIECES)}

### 방울과 작은 십자, 불길이 만나는 자리에서 대조한 조각

두 효과만 함께 쓰던 네 가지다. 「물방울」, 「십자 빛」, 「별빛」, 「겹불꽃」, 「장작불」과 다른 효과의 조각을 먼저 끼워 보았다. 그림자 방울은 대신할 재료가 없어 새 재료로 떼었고, 십자와 불길 이음은 있던 재료에, 녹는 방울은 있던 조각에 이미 들어 있었다. 전용으로 두었던 그림자 손과 그림자 촉수는 방울을 재료로 바꿔 끼워도 시드 세 가지의 모든 칸이 같아 적용으로 옮겼다. 손과 촉수의 몸과 움직임은 그대로 그 그림의 것이다. 나머지 6종은 앞 묶음에서 이미 세었다. 칸 수는 시드 1, 7, 42의 모든 장에서 두 그림을 더한 값이고, 「눈에 띄는 칸」은 어두운 바탕에서 255단계 가운데 24 넘게 달라지는 칸이다.

${pieces(DROP_PIECES)}

### 이미 있던 재료를 마지막으로 끼워 본 효과

붓이나 움직임이 있던 재료와 같다고 적어 두고 그림은 견주지 않았던 39종이다. 재료마다 나누면 13줄, 78곳이다. 한 줄씩 따로 끼우고, 한 효과에 든 것을 모두 한꺼번에도 끼웠다. 시드 1, 7, 42의 모든 장에서 색과 빛, 자리와 때가 같았다. 재료를 새로 떼거나 모양을 더하지 않았고, 39종은 모두 앞 묶음에서 이미 세어 누적은 그대로다. 붓이 같다는 것과 재료 한 장을 얹어 그 그림이 된다는 것은 다르다. 완성 효과는 저마다의 자리에 저마다의 때로 뿌리므로, 그 모습 그대로 쓰려면 재료보다 그 효과의 조각을 고르는 편이 가깝다. 「겹친다」는 시드 셋에서 한 칸 어긋남까지 봐준 평균이고, 처음 값은 바탕 효과의 한가운데에 그대로 얹은 것이다.

${pieces(USE_PIECES)}

### 아직 그림으로 대조하지 못한 효과

${table(['남은 까닭','효과 수'],[['역할은 맞지만, 같은 그림이 되는지는 보지 않았다. 「재사용」',rows.filter(r=>r.verdict==='재사용').length],['끼워 볼 공용 재료가 아직 없다. 「후보」',rows.filter(r=>r.verdict==='후보').length],['이름은 비슷한데 식이 다르거나 역할이 분명하지 않다. 그림을 나란히 봐야 한다. 「확인」',rows.filter(r=>r.verdict==='확인').length]])}

세 칸이 모두 0이어도 분리가 끝났다는 뜻은 아니다. 적용한 ${works.length}종은 끼워 본 조각만 확인했고, 나머지 조각은 「전용으로 남길 것」 열에 적었다. ${NEXT.length?'셋 이상의 효과에 되풀이되는데 아직 재료로 고를 수 없는 조각은 아래 '+['한','두','세'][NEXT.length-1]+' 계열이다.':'셋 이상의 효과에 되풀이되면서 따로 뗄 만큼 큰 조각은 더 남지 않았'+(SMALL.length?'고, 작은 것은 아래 목록에 적었다.':'다.')} 「전용」 ${rows.filter(r=>r.verdict==='전용').length}종 가운데 ${rows.some(r=>r.verdict==='전용'&&r.series.length)?rows.filter(r=>r.verdict==='전용'&&r.series.length).length+'종('+rows.filter(r=>r.verdict==='전용'&&r.series.length).map(r=>r.title).join(', ')+')에도 이 조각이 있어, 다음 묶음에서 판정이 바뀔 수 있다.':NEXT.length?'이 조각이 있는 것은 없다.':[...UNTRIED,...SMALL,...PAIRS.map(r=>[0,0,r[3]])].some(r=>r[2].some(id=>verdicts[id].verdict==='전용'))?'그 목록에 든 것은 맨 끝에 따로 적었다.':UNTRIED.length+SMALL.length+PAIRS.length?'아래 목록에 든 것은 없다.':'이렇게 되풀이되는 조각이 남은 것은 없다.'}

## 다음 묶음의 순서

확정 기본판에서 그 조각을 실제로 그리는 효과만 셌다. 칸 수는 시드 하나에서 세 장마다 잰 값이라 앞 표의 세 시드 값과 나란히 견줄 수 없다. 레이어를 겹쳐 그리는 효과에서 입자와 파편, 칠하는 함수를 하나씩 빼 보며 찾았다. 하나로 이어 그린 그림에서는 셋 이상이 함께 쓰는 붓이 모두 재료와 이어져 있거나 동물의 몸처럼 그 그림의 것이다. ${NEXT.length?'아직 떼거나 바꿔 끼운 것은 없다. '+(NEXT.length>1?'이 계열들이 걸친 효과는 겹친 것을 빼고':'이 조각이 있는 효과는')+' '+new Set(NEXT.flatMap(f=>f.effects)).size+'종이고, 그중 '+[...new Set(NEXT.flatMap(f=>f.effects))].filter(id=>verdicts[id].verdict==='적용').length+'종은 이미 세었다.':'그렇게 찾은 큰 계열은 모두 떼거나 바꿔 끼웠다. '+(PAIRS.length?'아래에는 대조만 남은 것과 '+(SMALL.length?'작은 것, ':'')+'두 효과만 함께 쓰는 것이 남았다.':'두 효과만 함께 쓰던 것'+(UNTRIED.length||SMALL.length?'도 모두 대조했다. 아래에는 '+(UNTRIED.length?'대조만 남은 것'+(SMALL.length?'과 작은 것':''):'작은 것')+'이 있다.':'과 재료는 있고 대조만 남았던 것까지 모두 대조했다. 이 조사에서 찾은 것 가운데 대조하지 않은 것은 없다.'))}${NEXT.length?'\n\n'+table(['순서','조각','효과 수','기존 재료와 겹칠 가능성','같은 그림이 되는 것','비슷한 재료','먼저 해 볼 일'],NEXT.map((f,i)=>[i+1,f.name,f.effects.length,f.overlap,f.same,f.near,f.do]))+'\n\n'+table(['조각','효과'],NEXT.map(f=>[f.name,members(f.effects).join(', ')])):''}

탄 바닥과 불붙은 조각, 순간의 빛과 바닥의 빛, 무기와 번개가 지나간 선, 녹아 떨어지는 방울은 같은 그림의 효과 조각이 이미 카드에 있었다. ${NEXT.length+UNTRIED.length+SMALL.length+PAIRS.length?'아래 조각들도 그럴 수 있으니, 새로':'마지막으로 끼워 본 붓 77곳도 그 효과의 조각에 들어 있다. 완성 효과가 늘더라도 새로'} 떼기 전에 그 효과의 조각부터 본다.

${UNTRIED.length?`### 재료는 있고 대조만 남은 것

이미 재료인 붓을 같은 식으로 쓰지만, 그 효과에 끼워 그림을 견주지는 않은 것이다. 새로 뗄 것이 아니라 분리 후보에 넣지 않았다.

${table(['재료','모양이나 붓','효과 수','효과'],UNTRIED.map(([m,what,list])=>[m,what,list.length,members(list).join(', ')]))}

`:''}${SMALL.length?`### 셋 이상이 쓰지만 후보에 넣지 않은 것

작거나 색이 없어 따로 뗄 값이 작다고 본 것이다. 아직 끼워 보지는 않았다. 칸 수는 위와 같이 시드 하나에서 세 장마다 잰 값이다.

${table(['조각','잰 값과 이미 있는 재료','효과 수','효과'],SMALL.map(([m,what,list])=>[m,what,list.length,members(list).join(', ')]))}

`:''}${PAIRS.length?`### 두 효과만 함께 쓰고 아직 고를 수 없는 것

레이어를 겹친 그림과 하나로 이어 그린 그림을 모두 보았다. 칸 수는 그 조각을 뺐을 때 달라지는 칸이고 효과의 순서대로 적었다. 「먼저 끼워 볼 재료」는 역할이 가까운 것이고, 끼워 보지는 않았다. 두 그림의 식이 정말 같은지와 이 재료로 대신할 수 있는지를 시드 1, 7, 42의 모든 장에서 보면 정해진다. 산성 튐의 물막, 분노의 갈라지는 금, 생물의 몸, 글자 틀처럼 앞에서 전용으로 정한 것과 선을 긋는 도구 함수는 뺐다.

${table(['조각','잰 값','먼저 끼워 볼 재료','효과'],PAIRS.map(([m,what,near,list])=>[m,what,near,members(list).join(', ')]))}

`:''}${(all=>{if(!all.length)return '분리와 대조를 기다리는 목록은 비어 있다. 완성 효과를 새로 그리거나 더하면 이 도구로 다시 찾는다.';const own=all.filter(id=>verdicts[id].verdict!=='적용');const lists=['','이 목록','두 목록','세 목록','네 목록'][!!NEXT.length+!!UNTRIED.length+!!SMALL.length+!!PAIRS.length];return `${lists==='이 목록'?lists:'여기까지 '+lists}에 걸친 효과는 ${all.length}종이다. `+(own.length?`${all.length-own.length}종은 이미 적용으로 셌다. 전용으로 센 것은 ${members(own).join(', ')}의 ${own.length}종이고, 이 조각들이 재료로 이어질 때만 적용과 전용의 수가 바뀐다.`:'모두 이미 적용으로 셌으므로 이것을 대조해도 적용과 전용의 수는 바뀌지 않는다.');})([...new Set([...NEXT.map(f=>f.effects),...UNTRIED.map(r=>r[2]),...SMALL.map(r=>r[2]),...PAIRS.map(r=>r[3])].flat())])}

## 여러 그림에 되풀이된 코드

그리는 식이 절반 넘게 같은 함수만 셌다. 좌표 계산이나 발광처럼 모든 그림이 쓰는 도구 함수는 뺐다. 이름이 같아도 식이 다르면 묶지 않았다. 대조에서 뺀 3종도 함께 셌다.

${table(['함수','효과 수','효과'],groups.filter(g=>g.effects.length>2).map(g=>['`'+g.names.join('`, `')+'`',g.effects.length,g.effects.map(e=>titles.get(e)).join(', ')]))}

두 효과만 함께 쓰는 함수 ${groups.filter(g=>g.effects.length===2).length}개는 CSV에 있다.

## 효과별 판정

「지금 쓸 수 있는 공용 재료」는 역할이 맞는 재료다. 바꿔 끼웠을 때 그림이 같다는 뜻이 아니다.

${[...new Set(rows.map(r=>r.family))].map(f=>'### '+(categories[f]??f)+'\n\n'+table(['효과','그림','판정','아직 떼지 않은 조각','지금 쓸 수 있는 공용 재료','전용으로 남길 것'],rows.filter(r=>r.family===f).map(r=>[r.title+' `'+r.id+'`',r.file?'['+r.file.replace('remake-','')+'](../tools/'+r.file+'.js)':'조각 '+r.parts.length+'개',r.verdict,r.series.join(', ')||'·',r.reuse.map(name).join(', ')||'·',r.own]))).join('\n\n')}
`;

const check=process.argv.includes('--check');let old=0;
for(const [path,text] of [['docs/SHARED-SURVEY.csv',csv],['docs/SHARED-SURVEY.md',md]]){
  let kept='';try{kept=readFileSync(new URL(path,root),'utf8');}catch{}
  if(kept===text)continue;
  old++;if(check)console.error('out of date:',path);else writeFileSync(new URL(path,root),text);
}
console.log(rows.length+' effects, '+groups.length+' functions in several drawings, '+old+(check?' files out of date':' files written'));
if(check&&old)process.exitCode=1;
