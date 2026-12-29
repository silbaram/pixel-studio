// The one list of individual materials: nothing that could be found before is missing from it, and everything is itself in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createCatalogCueProject,createDefaultCue} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {categories,getMaterial,materialCatalog,roles} from '../src/effects/material-parts/catalog.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {setOption} from '../src/effects/material-options.js';
import {floorRings} from '../src/effects/ground-ring-presets.js';
import {kitEffects} from '../src/effects/kit-materials.js';
import {basicItems,kitItems,plain} from '../studio/materials/library-items.js';
import {alike,cardOf,cardRole,materialCards,namedShape,searchCards,searchShapes,shapeCount,shapeOf} from '../studio/materials/material-cards.js';
import {moreWords,spelled} from '../studio/materials/search-words.js';
import {loadShelf,setFavorite} from '../studio/materials/storage.js';
import {parseProject,projectEntries,projectText} from '../studio/project.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {placeChoice} from '../studio/easy/easy-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {pickMaterial} from '../studio/materials/revisions.js';
import {newBundle} from '../src/effects/material-parts/bundle.js';

const shapes=materialCards.flatMap(c=>c.shapes);
test('every material, shape and part is on one card, once',()=>{
  assert.equal(new Set(shapes.map(s=>s.key)).size,shapes.length);
  assert.equal(shapes.length,shapeCount);
  const listed=new Set(shapes.map(s=>s.key));
  for(const item of [...kitItems,...basicItems]){
    const styles=catalog.materials.find(m=>m.id===item.id)?.options[0].values;
    for(const key of styles?.map(s=>item.id+'/'+s)??[item.id])assert.ok(listed.has(key),key);
  }
  for(const part of materialCatalog)assert.ok(listed.has(part.id),part.id);
  assert.equal(shapeCount,99+materialCatalog.length);
  assert.equal(new Set(materialCards.map(c=>c.id)).size,materialCards.length);
  for(const c of materialCards){assert.ok(c.title&&roles[c.role],c.id);for(const s of c.shapes){assert.ok(s.title&&roles[s.role],s.key);assert.ok(s.kinds.length&&s.kinds.every(k=>categories[k]),s.key);}}
  // The numbers the documents give.
  assert.deepEqual([materialCards.length,materialCards.filter(c=>!c.single).length,shapeCount],[576,51,1989]);
  // a card of parts alone goes by the first of them that is on it, and not by one that lies on the card of a material
  for(const c of materialCards.filter(c=>c.single))assert.ok(c.id===c.shapes[0].id||c.shapes.some(s=>s.id===c.id),c.title);
  assert.deepEqual(['scifi/teleporter-pad#paint','shadow/curse#skull','critters/jellyfish#draw-bell'].map(id=>cardOf(id).title),['전송 발판','두개골','몸체']);
});
test('the pools of water stand together under the name of what they are',()=>{
  const pools=['water/waterfall#pool','water/fountain#pool','water/drip#puddle'],card=cardOf(pools[0]);
  assert.deepEqual([card.title,card.shapes.map(s=>s.id).sort()],['물웅덩이',[...pools].sort()]);
  assert.deepEqual(searchCards({search:'물웅덩이'}).map(r=>r.card),[card]);
  assert.equal(searchCards({search:'분수 물웅덩이'})[0].shown.id,'water/fountain#pool');
  // the light of the same key in the other effects is no water
  assert.ok(searchCards({search:'빛 웅덩이'}).every(r=>r.found.every(s=>!pools.includes(s.id))));
});
test('a name of several words finds what goes by it before what has its words in different names',()=>{
  const first=search=>{const [r]=searchCards({search});return r&&[r.card.id,r.shown.title];};
  for(const name of ['탄 바닥','탄바닥','그을린 바닥','스코치'])assert.deepEqual(first(name),['scorch','눌린 자국'],name);
  // the name of a colour, with and without its spaces: the material that has it, though another one is a snowflake of the plasma explosion and one of the 눈보라
  for(const name of ['보라 플라스마','보라플라스마','푸른 번개'])assert.deepEqual(first(name),['crackle','번개 줄기'],name);
  assert.equal(searchCards({search:'보라 플라스마'}).at(-1).shown.title,'눈송이');
  assert.deepEqual(searchShapes(cardOf('kit-volt-bolt'),{search:'보라 플라스마'}).map(s=>s.id),['kit-volt-bolt','kit-volt-arc','kit-volt-wrap']);
  assert.deepEqual([first('둥근 돌'),first('돌 조각')[0],first('빛 알갱이')[0]],[['stone','튀는 돌멩이'],'stone','motes']);
  // a piece of an effect that goes by the words does not take the place of the material on its card
  assert.deepEqual([first('지나간 길'),first('충격 고리')],[['slash','베기 잔상'],['ring','바닥 충격']]);
  // every name of a form, a movement, a colour, a side and a way
  for(const effect of kitEffects)for(const o of effect.options.filter(o=>o.labels))for(const name of Object.values(o.labels).filter(name=>/\s/.test(name))){
    const [r]=searchCards({search:name}),of=kitEffects.find(e=>e.id===r.shown.id);
    assert.ok([r.shown.title,r.card.title].includes(name)||(' '+r.shown.terms+' ').includes(' '+plain(name)+' ')||of?.options.some(o=>Object.values(o.labels??{}).includes(name)),name+' → '+r.shown.key);
  }
  // one word means what it meant
  assert.deepEqual(searchCards({search:'보라'}).map(r=>r.shown.key).includes('kit-volt-bolt'),false);
});
test('two parts with the same picture stay apart: each keeps its name, its place, its time and its seed',()=>{
  const at={};
  for(const pair of alike){
    const [a,b]=pair.map(id=>{
      const cue=createDefaultCue(partEffectId(getMaterial(id))),project=createCatalogCueProject(cue,42),compiled=compileProject(project),{first}=getMaterial(id);
      at[id]=[cue.placement.pivotX,cue.placement.pivotY,first,cue.options.seed];
      return Array.from({length:Math.round(project.duration*30)},(_,n)=>{
        const {rgba,width,stats:{bounds:box}}=renderProject(project,n/30+1e-4,{compiled});
        if(!box)return '';
        const lines=[box.width+'x'+box.height];
        for(let y=0;y<box.height;y++)lines.push(Buffer.from(rgba.buffer,rgba.byteOffset+((y+box.y)*width+box.x)*4,box.width*4).toString('base64'));
        return lines.join();
      });
    });
    assert.ok(a.some(Boolean));
    assert.equal(a.length,b.length,pair[0]);
    assert.ok(a.every((picture,n)=>picture===b[n]),pair[0]);
    for(const [n,id] of pair.entries()){
      const part=getMaterial(id),other=getMaterial(pair[1-n]),[found]=searchCards({search:id});
      assert.equal(shapeOf(id).part,part);
      assert.deepEqual([found.shown.id,found.exact],[id,true]);
      assert.deepEqual(searchCards({search:part.title+' '+part.label}).flatMap(r=>r.found.map(s=>s.id)),[id]);
      assert.deepEqual(searchCards({favorites:new Set([id])}).flatMap(r=>r.found.map(s=>s.id)),[id]);
      assert.ok(shapeOf(id).note.includes('「'+other.title+'」'));
      // Picked in the list, a part goes into the work as itself.
      const [cue]=placeMaterialBundle(createLayerDocument(),{...newBundle(),layers:[pickMaterial(shapeOf(id).id)]},{type:'add',stage:'impact'}).document.cues;
      assert.equal(cue.effect,partEffectId(part));
      assert.deepEqual([cue.placement.pivotX,cue.placement.pivotY],at[id].slice(0,2));
    }
    assert.equal(cardOf(pair[0]),cardOf(pair[1]));
  }
  assert.deepEqual(at,{
    'lightning/charge-up#sprite':[-12,56,49,4],'lightning/thunderclap#sprite':[0,46,4,6],
    'moves/earth-stomp#paint':[-95,57,6,1],'nature/earth-spike#paint':[0,57,4,5]
  });
});
test('every ID and every old name still finds its material',()=>{
  for(const s of shapes){
    const [first]=searchCards({search:s.id});
    assert.equal(first?.shown.id,s.id,s.key);
    if(s.style)assert.ok(searchCards({search:s.id+' '+s.style}).some(r=>r.shown.key===s.key),s.key);
    else if(s.item)assert.ok(searchCards({search:s.item.title}).some(r=>r.found.includes(s)),s.key);
    else assert.ok(s.terms.includes(plain(s.part.label))&&s.terms.includes(plain(s.part.title)),s.key);
    assert.equal(cardOf(s.id).shapes.includes(s),true);
  }
  // What the buttons said that divided the list before.
  const words=(search,test)=>{const found=searchCards({search}).flatMap(r=>r.found);assert.ok(found.length&&found.every(test),search);return found.length;};
  assert.equal(words('공용 재료',s=>s.item?.shared),64);
  assert.equal(words('분리 재료',s=>s.kind==='kit'),69);
  assert.equal(words('기본 재료',s=>s.kind==='basic'),30);
  assert.equal(words('효과 조각',s=>s.part),materialCatalog.length);
  assert.equal(searchCards({search:'없는 재료 이름'}).length,0);
});
test('roles, kinds and favourites narrow the same list, down to the shapes that fit',()=>{
  const all=searchCards();
  assert.equal(all.length,materialCards.length);
  for(const role of Object.keys(roles))for(const r of searchCards({role}))assert.ok(r.found.length&&r.found.every(s=>s.role===role));
  for(const category of Object.keys(categories))for(const r of searchCards({category}))assert.ok(r.found.every(s=>s.kinds.includes(category)));
  assert.equal(Object.keys(roles).reduce((n,role)=>n+searchCards({role}).reduce((m,r)=>m+r.found.length,0),0),shapeCount);
  const favorites=new Set(['part-smoke','kit-fire-ball','lightning/charge-up#sprite','explosions/nuke#glow']);
  const found=searchCards({favorites}).flatMap(r=>r.found.map(s=>s.id));
  assert.deepEqual([...new Set(found)].sort(),['explosions/nuke#glow','kit-fire-ball','lightning/charge-up#sprite','part-smoke']);
  assert.equal(cardRole('kit-smoke-curl'),'smoke');
});
test('the shapes of one card are searched and narrowed by themselves',()=>{
  const glow=cardOf('explosions/nuke#glow'),find=(search,more)=>searchShapes(glow,{search,...more});
  assert.equal(glow.shapes.length,335);
  assert.deepEqual(find(''),[...glow.shapes]);
  // Each one by its ID, and by the names on its button, in the order of the list.
  for(const card of materialCards.filter(c=>!c.single))for(const s of card.shapes){
    assert.ok(searchShapes(card,{search:s.id}).includes(s),s.key);
    const named=searchShapes(card,{search:[s.source,s.title].join(' ')});
    assert.ok(named.includes(s),s.key);
    assert.deepEqual(named,card.shapes.filter(one=>named.includes(one)),s.key);
  }
  // 「빛」 is said of the card. It keeps to the shapes that go by it, and finds all of them only where none does.
  const light=find('빛');
  assert.ok(light.length&&light.length<glow.shapes.length&&light.every(s=>s.own.includes('빛')));
  assert.deepEqual(find('번지는 빛'),[...glow.shapes]);
  // The kinds are the ones of the shapes. Together with a search both count.
  const seen=new Set();
  for(const category of Object.keys(categories)){
    const kind=find('',{category});
    for(const s of kind)seen.add(s);
    assert.ok(kind.every(s=>s.kinds.includes(category)));
    assert.deepEqual(find('회오리',{category}),find('회오리').filter(s=>s.kinds.includes(category)));
  }
  assert.equal(seen.size,335);
  assert.deepEqual(find('없는 이름'),[]);
});
test('a name in full means the shape of that name, not another one that has it in a longer one',()=>{
  const shown=(search,id)=>searchCards({search}).find(r=>r.card.id===id).shown;
  assert.equal(shown('빙결','glow').source,'빙결');
  assert.equal(shown('서리 파동','ring').source,'서리 파동');
  for(const card of materialCards.filter(c=>!c.single))for(const name of new Set(card.shapes.flatMap(s=>[s.title,s.source]).filter(Boolean))){
    const shape=namedShape(searchShapes(card,{search:name}),name);
    assert.ok([shape.title,shape.source].includes(name),card.title+' '+name);
    assert.ok([shown(name,card.id).title,shown(name,card.id).source].includes(name),card.title+' '+name);
  }
  for(const s of cardOf('explosions/nuke#glow').shapes.filter(s=>s.part))assert.equal(namedShape([...cardOf(s.id).shapes],s.id),s);
  assert.equal(namedShape(cardOf('explosions/nuke#glow').shapes,'빙'),undefined);
});
// Two parts of one effect that lie on one card: what the lamps leave behind and what glows along with the shapes. Both used to be 광원 and 발광.
test('the two lights of one effect are told apart by what they do, and keep their names and their IDs',()=>{
  const shared=[...shapes].filter(s=>s.shown),glow=cardOf('explosions/nuke#glow');
  assert.ok(shared.length>150);
  for(const s of shared){
    const lamp=s.id.endsWith('#lights-draw');
    assert.equal(s.shown,lamp?'꺼지는 광원':'따라가는 발광',s.id);assert.equal(s.title,lamp?'광원':'발광',s.id);
    assert.ok(s.note,s.id);assert.ok(searchShapes(cardOf(s.id),{search:s.shown+' '+s.source}).includes(s),s.id);
  }
  // no two buttons of a card read the same
  for(const card of materialCards.filter(c=>!c.single)){const names=card.shapes.map(s=>[s.source,s.shown??s.title,s.kind].join(' · '));assert.deepEqual(names.filter((n,i)=>names.indexOf(n)!==i),[],card.title);}
  assert.deepEqual(['lightning/thunderclap#lights-draw','lightning/thunderclap#glow'].map(id=>shapeOf(id).shown),['꺼지는 광원','따라가는 발광']);
  assert.ok(glow.shapes.some(s=>s.id==='lightning/thunderclap#glow'));
});
test('the lights are found by their names, by what they are called elsewhere, and stand before the pieces of the card they belong to',()=>{
  for(const [name,id,card] of [['십자 빛','kit-glint-cross','반짝임'],['별빛','kit-glint-star','별 입자'],['꼬리 끄는 빛','kit-glint-mote','떠다니는 빛'],['굵은 반짝임','kit-glint-broad','반짝임'],['바늘빛','kit-glint-needle','섬광']]){
    const row=searchCards({search:name}).find(r=>r.card===cardOf(id));
    assert.deepEqual([row.card.title,row.shown.id],[card,id]);assert.ok(row.card.shapes.length>1);
    assert.ok(row.card.shapes.findIndex(s=>s.id===id)<row.card.shapes.findIndex(s=>s.part),name);
    assert.ok(searchCards({search:'글린트'}).some(r=>r.found.some(s=>s.id===id)),name);
  }
  // the first light of a card still heads it, and the card of the flashes its own piece
  assert.deepEqual(['반짝임','별 입자','떠다니는 빛','섬광'].map(t=>materialCards.find(c=>c.title===t).shapes[0].id),['kit-glint-cross','kit-glint-star','kit-glint-mote','flash']);
});
test('a material that was later found in an effect is there by its name, and takes no place from what a word found before',()=>{
  const read=search=>searchCards({search}).map(c=>[c.card.id,c.shown.title]),of=(search,id)=>read(search).find(([card])=>card===id)?.[1];
  // the whole name of the effect: the material that is in it
  for(const [search,card,title] of [['대지 강타','smoke','알갱이 연기'],['대지 강타','stone','부스러진 돌'],['연속 베기','sparks','튀는 불티'],['돌진 타격','flash','찢어지는 빛'],['moves/meteor-call','blast','찢긴 불'],['연속 마법탄','stone','각진 돌']])assert.equal(of(search,card),title,search);
  // a word of it: what stood for the word still does, and the cards that are new come after all others
  assert.equal(of('베기','sparks'),'칼빛 조각');assert.equal(of('베기','flash'),'섬광');assert.equal(of('운석','stone'),'모래 입자');
  for(const search of ['베기','운석','화살','공용 재료 베기','돌진']){
    const found=searchCards({search}),late=found.map(c=>c.found.every(s=>s.known&&!search.split(' ').every(w=>s.known.includes(w))));
    assert.ok(late.includes(true)&&late.lastIndexOf(false)<late.indexOf(true),search);
  }
});
test('a material that is newer than its card is found by all of its words, and leaves the picture in front to what was there',()=>{
  const read=search=>searchCards({search}).map(c=>[c.card.id,c.shown.id]),of=(search,id)=>read(search).find(([card])=>card===id)?.[1];
  // its name, its ID and the whole ID of an effect it is from ask for it
  for(const search of ['타격 불티','kit-blow-spark','blow.spark','impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit'])assert.equal(of(search,'sparks'),'kit-blow-spark',search);
  // a part of those and a word of its note do not: the card shows what it showed, and has the new one among its shapes
  for(const [search,shown] of [['벽면','impacts/bullet-impact#sim-spark'],['치명','impacts/crit-hit#sim-spark'],['투사체','projectiles/bullet-tracer#spark'],['불티','embers'],
    // by the title of the effect the piece that goes by that title stays in front
    ['타격 불꽃','impacts/hit-spark#debris'],['튕김 궤적','impacts/ricochet#sim-spark'],['벽면 충돌','impacts/bullet-impact#sim-spark'],['치명타','impacts/crit-hit#sim-spark']]){
    assert.equal(of(search,'sparks'),shown,search);assert.ok(searchCards({search}).find(c=>c.card.id==='sparks').found.some(s=>s.id==='kit-blow-spark'),search);
  }
  // The dust is the first material with settings on a card that had none: the pieces of the finished effects stay in front, by a word and by a kind.
  for(const search of ['구르는 먼지','kit-dust-roll','dust.roll','melee/hammer-smash','nature/quake','impacts/heavy-landing','holy/smite'])assert.equal(of(search,'dust'),'kit-dust-roll',search);
  for(const [search,shown] of [['','lightning/lightning-strike#dust'],['먼지','lightning/lightning-strike#dust'],['흙먼지','lightning/lightning-strike#dust'],['내려치기','melee/hammer-smash#sim-dust'],['지진','nature/quake#sim-dust'],['무거운 착지','impacts/heavy-landing#sim-dust']]){
    assert.equal(of(search,'dust'),shown,search);assert.ok(searchCards({search}).find(c=>c.card.id==='dust').found.some(s=>s.id==='kit-dust-roll'),search);
  }
  // Smoke in the air stands behind the pieces of the finished effects too, and is in front only by its own name and by the drawings it came from.
  for(const search of ['엉긴 연기','kit-fume-cloud','fume.cloud','explosions/grenade','explosions/nuke','projectiles/flare','spawn/spawn-portal','scifi/jetpack','shadow/shadow-flames','projectiles/cannonball'])assert.equal(of(search,'smoke'),'kit-fume-cloud',search);
  for(const search of ['연기 띠','kit-fume-band','fume.band'])assert.equal(of(search,'smoke'),'kit-fume-band',search);
  for(const [search,shown] of [['','part-smoke'],['연기','lightning/lightning-strike#smoke'],['말리는 연기','kit-smoke-curl'],['소형 폭발','explosions/grenade#sim-smoke'],['신호 섬광','projectiles/flare#cloud'],['소환문','spawn/spawn-portal#sim-smoke']]){
    assert.equal(of(search,'smoke'),shown,search);if(search!=='말리는 연기')assert.ok(searchCards({search}).find(c=>c.card.id==='smoke').found.some(s=>s.id==='kit-fume-cloud'),search);
  }
  // So does the fire that is one body, on the three cards it came to: by its name, its ID and the drawings it is from it is in front, and without a word everything is as it was.
  for(const [id,card,searches] of [['kit-burn-fork','blast',['갈래 불길','burn.fork','fire/fireball','fire/fire-ring','explosions/grenade','explosions/big-explosion','파이어볼','운석 낙하']],['kit-burn-puff','blast',['식는 불방울','burn.puff','fire/fire-tornado','scifi/jetpack','spawn/summon-rise']],
    ['kit-burn-layer','flame',['겹불꽃','burn.layer','fire/fire-breath','fire/flamethrower']],['kit-burn-log','flame',['장작불','burn.log','fire/brazier','fire/campfire','fire/torch','횃불']],['kit-burn-ember','embers',['깜박이는 불씨','burn.ember','fire/fireball','fire/meteor','projectiles/homing-missile']]])
    for(const search of [id,...searches])assert.equal(of(search,card),id,search);
  for(const [search,card,shown,fresh] of [['','blast','kit-fire-grain','kit-burn-fork'],['불','blast','kit-fire-grain','kit-burn-fork'],['','flame','kit-flame-grain','kit-burn-layer'],['','embers','kit-spark-ember','kit-burn-ember'],['화염 분사','blast','fire/flamethrower#fire-puff','kit-burn-puff'],['불 회오리','flame','fire/fire-tornado#flame-tongue','kit-burn-layer']]){
    assert.equal(of(search,card),shown,search);assert.ok(searchCards({search}).find(c=>c.card.id===card).found.some(s=>s.id===fresh),search);
  }
  // And the stones, behind the three that were there: in front by a name, an ID and the drawings they are from, and otherwise the card is as it was.
  for(const [id,searches] of [['kit-rock-hewn',['깎은 바위','rock.hewn','impacts/ground-slam','impacts/blunt-hit','scifi/tractor-beam','nature/vine-whip']],['kit-rock-pebble',['튀는 돌멩이','rock.pebble','impacts/heavy-landing','holy/smite','explosions/dirt-explosion']]])for(const search of [id,...searches])assert.equal(of(search,'stone'),id,search);
  for(const [search,shown,fresh] of [['','kit-stone-facet','kit-rock-hewn'],['돌','kit-stone-facet','kit-rock-pebble'],['바위','explosions/big-explosion#rocks','kit-rock-hewn'],['지면 강타','impacts/ground-slam#sim-grit','kit-rock-hewn'],['견인 광선','scifi/tractor-beam#rock','kit-rock-hewn'],['덩굴 채찍','nature/vine-whip#sim-grit','kit-rock-hewn'],['무거운 착지','impacts/heavy-landing#sim-grit','kit-rock-pebble'],['둔탁한 타격','impacts/blunt-hit#rock','kit-rock-hewn'],['운석 소환','kit-stone-facet',null]]){assert.equal(of(search,'stone'),shown,search);if(fresh)assert.ok(searchCards({search}).find(c=>c.card.id==='stone').found.some(s=>s.id===fresh),search);}
  // A form that the small stone got later brings it the names of five more drawings. Where nothing of the card was before, it stands for it; where the earth that was put back earlier does, or a piece of the drawing itself, that stays.
  assert.deepEqual(['마름모 조각','얼음 파열','ice/ice-shatter','얼음 가시','ice/ice-spikes','소환문','spawn/spawn-portal','석화','status/petrified','소환 등장','spawn/summon-rise'].map(search=>of(search,'stone')),
    [...Array(7).fill('kit-rock-pebble'),'status/petrified#sim-grit','kit-earth-crumb','spawn/summon-rise#sim-grit','kit-earth-crumb']);
  for(const search of ['석화','status/petrified','소환 등장','spawn/summon-rise'])assert.ok(searchCards({search}).find(c=>c.card.id==='stone').found.some(s=>s.id==='kit-rock-pebble'),search);
  // The last two lights stand on cards that were there. A name, an ID and the drawings they are from put them in front where nothing else did, and the words the card had before leave it as it was.
  for(const [id,card,searches] of [['kit-blow-warmth','glow',['번지는 온기','blow.warmth','impacts/hit-spark','impacts/ricochet','impacts/bullet-impact']],['kit-firework-comet','stars',['늘어지는 불꽃','firework.comet']]])for(const search of [id,...searches])assert.equal(of(search,card),id,search);
  for(const [search,card,shown,fresh] of [['','glow','part-glow','kit-blow-warmth'],['빛','glow','part-glow','kit-blow-warmth'],['벽면 충돌','glow','impacts/bullet-impact#glow','kit-blow-warmth'],['','stars','kit-glint-star','kit-firework-comet'],['별','stars','kit-glint-star','kit-firework-comet'],['둥근 불꽃놀이','stars','explosions/firework-burst#sim-star','kit-firework-comet'],['폭죽','stars','explosions/firework-burst#sim-star','kit-firework-comet']]){
    assert.equal(of(search,card),shown,search);assert.ok(searchCards({search}).find(c=>c.card.id===card).found.some(s=>s.id===fresh),search);
  }
  // A form that a light got later finds it, and is no word that its card goes by: what stood there for a part of it still does.
  assert.deepEqual([of('두 토막','motes'),of('선','motes'),of('가는 빛살','twinkle'),of('마력 폭발','motes'),of('마력 폭발','twinkle')],['kit-glint-mote','arcane/arcane-beam#mote','kit-glint-broad','arcane/mana-burst#sim-mote','arcane/mana-burst#sparkle']);
  // The same for the drop that got a tail, and the cards of the three drawings of water show what they showed.
  assert.deepEqual([['꼬리 달린 구슬','drops'],['','drops'],['물','drops'],['물거품','bubbles'],['거품','bubbles'],['부서지는 파도','stars'],['별','stars'],['','snow'],['눈','snow']].map(a=>of(...a)),['kit-water-drop','kit-water-drop','kit-water-drop','water/bubbles#bubble','water/bubbles#bubble','water/wave-crash#sim-star','kit-glint-star','kit-ice-flake','kit-ice-flake']);
  // Sparks and sand were put back into many effects at once and got a form and a way more. Their names find them, and so does the ID of such an effect; by its title and by any word that was there before, and next to a stone that was taken out of it, the card shows what it showed.
  assert.deepEqual([['곧은 불티','sparks'],['바닥에서 되튐','sparks'],['impacts/shield-block','sparks'],['방어막 충돌','sparks'],['연소 소멸','sparks'],['되튐','sparks'],['불티','sparks'],['모래 알갱이','stone'],['흩어져 바닥에 남음','stone'],['status/petrified','stone'],['석화','stone'],['nature/quake','stone'],['바닥','stone'],['모래','stone']].map(a=>of(...a)),
    ['kit-spark-streak','kit-spark-streak','kit-spark-streak','impacts/shield-block#sim-spark','spawn/dissolve-burn#sim-spark','kit-blow-spark','embers','kit-earth-crumb','kit-earth-crumb','kit-earth-crumb','status/petrified#sim-grit','kit-rock-pebble','kit-rock-pebble','kit-stone-facet']);
  for(const [search,card,id] of [['방어막 충돌','sparks','kit-spark-streak'],['석화','stone','kit-earth-crumb'],['nature/quake','stone','kit-earth-crumb'],['되튐','sparks','kit-spark-streak']])assert.ok(searchCards({search}).find(c=>c.card.id===card).found.some(s=>s.id===id),search);
  const kind=(category,id)=>searchCards({category}).find(c=>c.card.id===id).shown.id;
  assert.deepEqual([['melee','dust'],['impacts','dust'],['explosions','dust'],['projectiles','sparks']].map(a=>kind(...a)),['melee/hammer-smash#sim-dust','impacts/bullet-impact#sim-dust','explosions/big-explosion#dust','projectiles/bullet-tracer#spark']);
  // The light that tears open was there before it was a common one. By the words of the common set the card shows the needle, as it did.
  assert.deepEqual(['공용','공용 재료','찢어지는 빛','kit-light-gash','분리 재료'].map(search=>of(search,'flash')),['kit-glint-needle','kit-glint-needle','kit-light-gash','kit-light-gash','kit-light-gash']);
  assert.ok(searchCards({search:'공용 재료'}).find(c=>c.card.id==='flash').found.some(s=>s.id==='kit-light-gash'));
});

test('a material is found by what it is called elsewhere, without spaces, and while the word is still typed',()=>{
  const glow=cardOf('explosions/nuke#glow'),ids=(search,more)=>searchShapes(glow,{search,...more}).map(s=>s.id).sort();
  assert.deepEqual(ids('토네이도'),['fire/fire-tornado#glow','ice/blizzard-vortex#glow','nature/tornado#glow']);
  for(const [korean,english] of [['메테오','meteor'],['포탈','portal'],['미사일','missile'],['힐','heal'],['폭죽','firework'],['레벨업','level'],['방패','shield']]){
    const found=new Set(searchCards({search:korean}).flatMap(r=>r.found)),there=shapes.filter(s=>new RegExp('\\b'+english+'\\b').test(s.own));
    assert.ok(there.length&&there.every(s=>found.has(s)),korean);
  }
  // What is picked up heads the card of its name, and is there under the words that players have for it.
  for(const [name,id,count,words] of [['동전','kit-loot-coin',5,'코인 금화 골드'],['보석','kit-loot-gem',3,'젬 다이아몬드 보물상자'],['하트','kit-loot-heart',5,'심장']]){
    const [first]=searchCards({search:name});assert.deepEqual([first.card,first.shown.id,first.card.shapes.length],[cardOf(id),id,count],name);
    for(const word of words.split(' '))assert.ok(searchCards({search:word}).some(r=>r.found.some(s=>s.id===id)),word);
  }
  // An English word is a whole one: 「blinking」 is no 「blink」.
  assert.equal(moreWords('blinking slingshot',[]),'');
  assert.equal(moreWords('blink',['순간 이동']),'순간이동');
  assert.deepEqual(ids('불회오리'),ids('불 회오리'));
  // On the way to a word its last syllable takes the next key along.
  for(const [half,word] of [['톤','토네이도'],['토넹','토네이도'],['번ㄱ','번개'],['ㅂ','번개'],['회올','회오리']]){
    assert.ok(spelled(word).startsWith(spelled(half)),half);
    const now=new Set(ids(half,{bySpelling:true}));
    assert.ok(now.size&&ids(word).every(id=>now.has(id)),half);
  }
  assert.deepEqual(ids('톤'),[]);
  assert.equal(spelled('abc 1'),'abc 1');
  assert.ok(searchCards({search:'톤',bySpelling:true}).some(r=>r.found.some(s=>s.id==='nature/tornado#glow')));
});
// The light on the ground, the dome of a blast and the flash of a muzzle are painted by one brush each, in nine, two and three drawings and more. The pieces of those drawings are the material.
test('the lights that one brush paints stand together, are found by what they are, and say what tells them apart',()=>{
  const muzzles=['projectiles/muzzle-pistol#flash','projectiles/muzzle-shotgun#flash','projectiles/muzzle-smg#flash','projectiles/cannonball#flash'],domes=['explosions/big-explosion#dome','explosions/dirt-explosion#dome'];
  for(const id of muzzles)assert.equal(cardOf(id).id,'muzzle');
  for(const id of domes)assert.equal(cardOf(id).id,'flash');
  // the piece that headed the card of the muzzles before still does
  assert.equal(cardOf(muzzles[0]).shapes[0].id,'moves/pistol-shots#cue-muzzle-pistol');
  for(const [card,words] of [['muzzle',['총구 섬광','포구 섬광','포구','총구 화염','발사광']],['floor-light',['바닥에 고이는 빛','고인 빛','바닥에 비친 빛','바닥에 깔린 빛','바닥광']],['flash',['섬광 돔','섬광']]])
    for(const search of words)assert.equal(searchCards({search})[0].card.id,card,search);
  const noted=cardOf('fire/candle#floor-light').shapes.filter(s=>s.note).map(s=>s.id);assert.equal(noted.length,12);
  for(const id of [...noted,...domes,...muzzles]){
    const {note}=shapeOf(id),cue=createDefaultCue(partEffectId(getMaterial(id))),project=createCatalogCueProject(cue,1),compiled=compileProject(project),frames=Math.round(project.duration*30),{width}=project,lit=[];let wide=0;
    for(let k=0;k<frames;k++){
      const {color,light}=renderProject(project,(k+.5)/30,{compiled,planesOnly:true}).frame;let l=width,r=-1,most=0;
      (noted.includes(id)?light:color).forEach((v,i)=>{if(noted.includes(id)?v&0xffffff:v>>>24){l=Math.min(l,i%width);r=Math.max(r,i%width);most=Math.max(most,v&255);}});
      wide=Math.max(wide,r-l+1);lit.push(r<0?0:most);
    }
    const says=+note.match(/(\d+)칸/)[1];assert.ok(Math.abs(wide-says)<=(note.includes('안팎')?says*.25:1),id+' '+wide);
    const lasts=note.match(/모두 ([\d.]+)초/)??note.match(/([\d.]+)초 만에/)??note.match(/([\d.]+)초에 걸쳐/)??note.match(/끝납니다\. ([\d.]+)초/);
    if(lasts)assert.ok(Math.abs(frames/30-lasts[1])<=.05,id+' '+frames/30);
    if(note.includes('계속'))assert.ok(lit.every(Boolean)&&Math.abs(lit[0]-lit.at(-1))<=6,id);
    else if(noted.includes(id)&&!note.includes('닿는 순간'))assert.ok(lit.at(-1)<Math.max(...lit)*.12,id);
  }
});
// The band behind a weapon, the dots on its way and the line on the way of a bolt are painted by one brush each as well, and the pieces of those drawings are the material. What is left has to go the way of what left it.
test('what a weapon and a bolt leave on their way stands with them, is found by what it is, and says how long and how large it is',()=>{
  const weapons=['melee/hammer-smash#smear','melee/heavy-cleave#arc','melee/heavy-cleave#trace','melee/spear-sweep#slash','melee/claw-swipe#trace'],bolts=['lightning/lightning-strike#bolt','lightning/lightning-strike#cooling','lightning/chain-lightning#trace'];
  for(const id of weapons)assert.equal(cardOf(id).id,'slash');
  for(const id of bolts)assert.equal(cardOf(id).id,'crackle');
  for(const [card,words] of [['slash',['무기 자국','무기가 지나간 자국','무기 궤적','휘두른 자국','베기 자국','내려친 자국','창 자국','지나간 길','궤적 점']],['crackle',['지나간 번개','번개 잔광','꺼져 가는 번개','번개 자국','되꽂히는 번개']]])
    for(const search of words)assert.equal(searchCards({search})[0].card.id,card,search);
  // a word for all of them opens the material with settings, a word for one of them that one; and the tail they were beside before still finds them
  for(const [search,id] of [['무기 자국','kit-blade-cut'],['내려친 자국',weapons[0]],['창 자국',weapons[3]],['지나간 번개',bolts[1]],['되꽂히는 번개',bolts[0]]])assert.equal(searchCards({search})[0].shown.id,id,search);
  for(const id of [weapons[2],weapons[4],bolts[2]])assert.ok(searchCards({search:'꼬리'}).some(c=>c.found.some(s=>s.id===id)),id);
  const drawn=(id,seed=1)=>{
    const part=getMaterial(id),cue=createDefaultCue(partEffectId(part));cue.options.seed=seed;
    const project=createCatalogCueProject(cue,1),compiled=compileProject(project),{width}=project,{x=0,y=0}=project.provenance?.renderOffset??{},{pivotX=0,pivotY=0}=cue.placement??{};
    return Array.from({length:Math.round(project.duration*30)},(_,k)=>{const cells=[];renderProject(project,(k+.5)/30,{compiled,planesOnly:true}).frame.color.forEach((v,i)=>{if(v>>>24>16)cells.push([i%width-width/2-x-pivotX,Math.floor(i/width)-project.height/2-y-pivotY]);});return cells;});
  };
  const span=(list,i)=>list.length?Math.max(...list.map(c=>c[i]))-Math.min(...list.map(c=>c[i]))+1:0;
  for(const id of [...weapons,...bolts]){
    const {note}=shapeOf(id),frames=drawn(id),all=frames.flat(),size=note.match(/너비 (\d+)칸, 높이 (\d+)칸/),lands=note.match(/([\d.]+)초 만에 바닥/);
    assert.equal(frames.length,+note.match(/모두 (\d+)장/)[1],id);
    if(size)assert.deepEqual([span(all,0),span(all,1)],size.slice(1).map(Number),id);
    if(lands){const low=frames.map(f=>Math.max(...f.map(c=>c[1]))),at=low.findIndex(v=>v>=Math.max(...low)-2);assert.ok(Math.abs(at-lands[1]*30)<=1.5,id+' '+at);}
  }
  // Every cell of what is left, in the picture it is first in, lies where the bolt was in one of the four pictures before. A bolt of another seed went another way.
  for(const [late,early] of [[bolts[1],bolts[0]],[bolts[2],'lightning/chain-lightning#stroke']]){
    const from=getMaterial(late).first-getMaterial(early).first,on=(a,b)=>{const bolt=drawn(early,b),seen=new Set();let all=0,near=0;
      drawn(late,a).forEach((cells,j)=>{const way=new Set([1,2,3,4].flatMap(i=>bolt[j+from-i]??[]).map(String));if(way.size)for(const c of cells)if(!seen.has(String(c))){seen.add(String(c));all++;near+=[-1,0,1].some(i=>[-1,0,1].some(k=>way.has([c[0]+i,c[1]+k].join())));}});
      return near/all;};
    for(const seed of [1,7,42])assert.equal(on(seed,seed),1,late);
    assert.ok(on(7,42)<1,late);
  }
});
// Small things that two drawings share are in the list already, in a piece or in a material: what melts off the ice, the small cross that thins out and two flames that run into one. The drop of tar was not, and is a material now.
test('what drips, thins out or runs together is found by what it is, and the note of a piece says when its few drops come',()=>{
  const frozen='ice/freeze#bits-draw',nova='ice/frost-nova#bits-draw';
  for(const [search,id] of [['타르','kit-tar-drop'],['먹물','kit-tar-drop'],['끈적한 방울','kit-tar-drop'],['녹는 방울',nova],['얼음물',nova],['옅어지는 십자','kit-glint-star'],['작은 십자','kit-glint-star'],['불길 이음','kit-burn-log'],['합쳐지는 불꽃','kit-burn-log']])assert.equal(searchCards({search})[0].shown.id,id,search);
  assert.ok(searchCards({search:'녹아 떨어지는 방울'}).some(c=>c.shown.id==='kit-water-drop'));
  // a word for the new drop takes no place from the water it stands beside
  for(const search of ['','물방울','방울'])assert.equal(searchCards({search}).find(c=>c.card.id==='drops').shown.id,'kit-water-drop',search);
  const cells=id=>{const project=createCatalogCueProject(createDefaultCue(partEffectId(getMaterial(id))),1),compiled=compileProject(project),{width}=project;return Array.from({length:Math.round(project.duration*30)},(_,k)=>{const at=[];renderProject(project,(k+.5)/30,{compiled,planesOnly:true}).frame.color.forEach((v,i)=>{if(v>>>24)at.push(Math.floor(i/width));});return at;});};
  // it breaks at two seconds, where there was nothing before, and ends as a heap on the floor
  {const all=cells(frozen),floor=Math.max(...all.flat());assert.match(shapeOf(frozen).note,/2초 뒤에/);assert.ok(all[45].length<3&&all[62].length>100&&all[8].length>0&&all[8].length<all[62].length);assert.ok(all[90].every(y=>y>=floor-3));}
  // from 1.6 seconds on hardly anything but drops is left: two cells, one above the other
  {const all=cells(nova),at=Math.round(+shapeOf(nova).note.match(/([\d.]+)초부터는/)[1]*30);assert.ok(all[20].length>60);for(const f of all.slice(at))assert.ok(f.length<=24,String(f.length));assert.ok(all.slice(at).filter(f=>f.length).length>15);}
});
test('the ring of a blow is a shape of the card of the rings, and stands behind all that was found before',()=>{
  const ring=cardOf('part-ring'),floor=ring.shapes.find(s=>s.key==='part-ring/floor-v1');
  assert.equal(ring.title,'지면 고리');
  assert.deepEqual([floor.id,floor.title,floor.kind,floor.changes],['part-ring','바닥 충격','basic',{profile:'floor-v1'}]);
  // by its name, by what it is, and by the link that leads to it
  for(const search of ['바닥 충격','floor-v1'])assert.equal(searchCards({search}).find(r=>r.card===ring)?.shown,floor,search);
  // the whole name of the batch was found before as well, and shows what it showed
  {const {shown,found}=searchCards({search:'바닥 충격 고리'}).find(r=>r.card===ring);assert.equal(shown.id,'explosions/big-explosion#wave');assert.ok(found.includes(floor));}
  assert.equal(searchCards({search:'바닥 충격'})[0].card,ring);
  assert.equal(shapeOf('floor-v1'),floor);
  // The ring itself is what it was: the whole one comes first.
  assert.deepEqual([shapeOf('part-ring').style,searchCards({search:'part-ring'})[0].shown.style],['전체 고리','전체 고리']);
  // Each of the effects that have it in them finds it, and what they found before comes first.
  for(const source of floorRings[0].from){
    const title=materialCatalog.find(p=>p.source===source).title,found=searchCards({search:title}),at=found.findIndex(r=>r.found.includes(floor));
    assert.ok(at>=0,title);assert.notEqual(found[0].shown,floor,title);
    // where the card has the very ring of that effect, its ID still leads to that one
    const own=ring.shapes.find(s=>s.id.startsWith(source+'#')),there=searchCards({search:source}).find(r=>r.card===ring);
    assert.equal(there.shown,own?there.found.find(s=>s.id.startsWith(source+'#')):floor,source);
  }
});
test('a material with settings is a favourite too, in the browser and in a project file',()=>{
  const values=new Map(),storage={get length(){return values.size;},key:i=>[...values.keys()][i],getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const ids=['part-smoke','kit-fire-ball','explosions/nuke#glow'];
  for(const id of ids)setFavorite(storage,id,true);
  assert.deepEqual(loadShelf(storage).favorites,new Set(ids));
  const file=projectText('즐겨찾기',projectEntries(storage));
  assert.ok(parseProject(file).summary.includes('즐겨찾기 3개'));
  assert.throws(()=>parseProject(file.replace('kit-fire-ball','kit-fire-bell')),/즐겨찾기/);
});
test('a shape is added as its card shows it, and the first of a material with its usual values',()=>{
  for(const s of shapes.filter(s=>s.item)){
    const {document:doc,cueId}=placeChoice(createLayerDocument(),{type:'add',stage:'impact'},{effect:s.id,changes:s.changes});
    const cue=doc.cues.find(c=>c.id===cueId),usual=createDefaultCue(s.id);
    assert.equal(cue.effect,s.id);
    if(s.style)assert.equal(cue.options.style,s.style);
    if(!Object.keys(s.changes).length){assert.deepEqual(cue.options,usual.options);continue;}
    const spec=catalog.materials.find(m=>m.id===s.id);
    for(const [key,value] of Object.entries(s.changes))setOption(spec,usual,key,value);
    assert.deepEqual(cue.options,usual.options,s.key);
  }
});
