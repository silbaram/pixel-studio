import {aliases} from '../i18n/labels.js';
// The one list of individual materials. A card is one material: its shapes and movements are chosen on it, wherever they were drawn.
// That covers the materials with settings of their own, the ones taken from finished effects and the parts of the 244 originals.
// A part that exists once, such as the picture of a campfire, keeps a card to itself under the name of its effect.
// Only this list knows about cards. Saved works, links, favourites and bundles keep the ID of the shape itself.
import {catalog} from '../../src/core/guided-authoring.js';
import {categories,getMaterial,materialCatalog,roles} from '../../src/effects/material-parts/catalog.js';
import {editionsFor} from '../../src/effects/material-parts/editions.js';
import {has,hasSetting,ownMaterial,phrase,plain,presetItems} from './library-items.js';
import {moreWords} from './search-words.js';
import {baseOf} from './variants.js';
import {josa} from '../josa.js';

// Pictures that are the same to the last cell, in every frame: tests/material-cards.test.mjs renders them. Each is a shape of its own all the
// same: they stand at different places from their point, start at different times of their effect and go by different names.
export const alike=[
  ['lightning/charge-up#sprite','lightning/thunderclap#sprite'],
  ['moves/earth-stomp#paint','nature/earth-spike#paint']
];

// `own` are the materials with settings, the first one heads the card. `takes` are the drawing routines of the originals that make the
// same thing, or the ID of one part. A routine with a role in front of it is taken in that role only. `head` is the part a card without
// own shapes shows first.
// `words` are what else the card is asked for by, where neither its name nor that of a shape says it.
// `fits` are the kinds of effect each of the own shapes goes with, for the filter by kind.
const families=[
  {id:'smoke',title:'연기',role:'smoke',note:'솟고 퍼지고 가라앉는 연기입니다.',
    own:['part-smoke','kit-smoke-grain','kit-smoke-curl','smoke','kit-fume-cloud','kit-fume-band'],takes:'sim-smoke smoke smoke-puff puff cloud smoke:column billow plumes'},
  {id:'sparks',title:'튀는 불티',role:'particle',note:'부딪친 순간 사방으로 튀는 불티입니다.',
    own:['embers','kit-spark-streak','kit-blade-sliver','kit-blow-spark'],takes:'sim-spark spark sparks impacts/hit-spark#debris'},
  {id:'embers',title:'떠오르는 불씨',role:'particle',note:'불이 지나간 뒤에 남아 떠오르는 불씨입니다.',
    own:['kit-spark-ember','kit-burn-ember'],takes:'sim-ember ember embers fire particle:surface'},
  {id:'blast',title:'폭발 불',role:'body',note:'부풀었다가 삭는 폭발의 불입니다.',
    own:['kit-fire-grain','kit-fire-torn','kit-burn-fork','kit-burn-puff','kit-burn-cloud'],takes:'fire-puff plume'},
  {id:'flame',title:'타오르는 불꽃',role:'body',note:'바닥이나 몸에 붙어 타는 불입니다.',
    own:['kit-flame-grain','kit-flame-clean','kit-burn-layer','kit-burn-log'],takes:'flame-tongue tongue blazes lick flame coals ghost-tongue sim-fire'},
  {id:'fireball',title:'불덩이',role:'body',note:'꼬리를 끌며 날아가는 불입니다.',
    own:['fireball','kit-fire-ball'],takes:'fire/fireball#body fire/fireball#core fire/fireball#corona flame-blade moves/fireball-throw#cue-fireball'},
  {id:'jet',title:'뿜는 불줄기',role:'body',note:'한쪽으로 곧게 뿜는 불입니다.',own:['kit-fire-jet'],takes:'projectiles/rocket#jet'},
  {id:'orb',title:'구체와 결정',role:'body',note:'날아가거나 떠 있는 것의 본체입니다.',own:['part-body'],takes:'orb sphere scifi/energy-core#core vortex'},
  {id:'trail',title:'꼬리',role:'trail',note:'지나온 길에 남는 꼬리입니다.',own:['part-trail'],takes:'ribbon wake tail trails tracer stroke-arc'},
  {id:'glow',title:'번지는 빛',role:'light',note:'주위로 번지는 빛입니다.',own:['part-glow','kit-blow-warmth'],takes:'glow lights-draw lights halo aura blazes-draw-back'},
  {id:'flash',title:'섬광',role:'light',note:'한순간 번쩍이는 빛입니다.',own:['flash','kit-light-gash','kit-glint-needle'],takes:'flare flash pop impact flashes flare-rays light:cross light:dome explosions/dirt-explosion#dome'},
  {id:'rays',title:'빛살',role:'light',note:'선을 따라 뻗는 빛입니다.',head:'spawn/egg-hatch#rays',takes:'rays glow-along'},
  {id:'floor-light',title:'바닥에 깔린 빛',role:'light',note:'바닥에 비친 빛입니다.',words:'바닥에 고이는 빛 고인 빛 비친 빛 바닥 조명',takes:'light:pool floor-light glint'},
  {id:'wave',title:'파동',role:'wave',note:'둥글게 퍼지거나 몸을 두르고 올라가는 고리입니다.',own:['part-wave','kit-beam-hoop'],takes:'ring ring-fast rings hoop ring-at shell'},
  {id:'ring',title:'지면 고리',role:'wave',note:'바닥에 누워 퍼지는 고리입니다.',own:['part-ring','kit-water-ring'],takes:'floor-ring wave'},
  {id:'beam',title:'광선',role:'line',note:'한쪽에서 다른 쪽으로 뻗는 광선과 바닥에 서는 빛기둥입니다.',own:['part-beam','kit-beam-shaft'],takes:'laser ray body:column'},
  {id:'crackle',title:'방전',role:'line',note:'튀고 갈라지는 전기입니다.',own:['kit-volt-bolt','kit-volt-arc','kit-volt-wrap'],head:'lightning/lightning-strike#bolt',takes:'crackle stroke static arcs leader bolt cooling explosions/plasma-explosion#arc lightning/chain-lightning#trace'},
  {id:'shards',title:'파편',role:'fragment',note:'깨져 흩어지는 조각입니다.',own:['part-shards','kit-ice-shard','kit-ice-splinter'],takes:'bits-draw shards splinters chip sim-flake nature/tornado#debris'},
  {id:'stone',title:'돌과 흙',role:'fragment',note:'튀어 올랐다가 떨어지는 돌과 흙입니다.',
    own:['kit-stone-facet','kit-stone-chip','kit-earth-crumb','kit-rock-hewn','kit-rock-pebble'],takes:'rock draw-rock rocks grit sim-grit'},
  {id:'brands',title:'불붙은 조각',role:'fragment',note:'타면서 날아가는 조각입니다.',takes:'sim-brand brands'},
  {id:'slab',title:'들리는 돌판',role:'fragment',note:'아래에서 일어서는 바닥 판입니다.',own:['kit-stone-slab']},
  {id:'dust',title:'흙먼지',role:'particle',note:'바닥에서 이는 먼지입니다.',own:['kit-dust-roll','kit-billow-hewn'],takes:'sim-dust dust'},
  {id:'vapour',title:'수증기',role:'smoke',note:'옅게 피어올라 사라지는 김입니다.',takes:'sim-vapour smoke:mist haze'},
  {id:'twinkle',title:'반짝임',role:'particle',note:'그 자리에서 깜박이는 반짝임입니다.',own:['kit-glint-cross','kit-glint-broad'],takes:'sparkle star long-star'},
  {id:'stars',title:'별 입자',role:'particle',note:'흩어지며 반짝이는 작은 별입니다.',own:['kit-glint-star','kit-firework-comet'],head:'explosions/firework-burst#sim-star',takes:'sim-star'},
  {id:'motes',title:'떠다니는 빛',role:'particle',note:'천천히 떠다니는 빛 알갱이입니다.',own:['kit-glint-mote'],takes:'sim-mote mote motes'},
  {id:'streaks',title:'빛줄기 입자',role:'particle',note:'지나온 길을 선으로 남기는 입자입니다.',head:'shadow/dark-explosion#sim-streak',takes:'sim-streak'},
  {id:'slash',title:'베기 자국',role:'trail',note:'무기가 지나간 자리와 늦게 따라오는 잔상, 그 길에 남는 점입니다.',words:'무기 자국 무기가 지나간 자국 무기 궤적 휘두른 자국 휘두르기 스윙',own:['kit-blade-cut','kit-blade-echo'],head:'melee/sword-slash#draw-slash',
    takes:'slash draw-slash smear trace cue-sword-slash cue-double-slash cue-heavy-cleave melee/heavy-cleave#arc'},
  {id:'speed',title:'속도선',role:'trail',note:'빠르기를 보여 주는 선입니다.',takes:'speed-lines lines streaks'},
  {id:'scorch',title:'눌린 자국',role:'shape',note:'바닥에 남아 식는 자국입니다.',words:'탄 바닥 탄바닥 그을린 바닥 스코치',own:['kit-floor-scorch'],takes:'scorch crater'},
  {id:'cracks',title:'달아오른 균열',role:'line',note:'가운데에서 갈라져 나가는 틈입니다.',own:['kit-floor-crack'],takes:'cracks'},
  {id:'hull',title:'쇠 동체',role:'body',note:'날아가는 로켓의 몸입니다.',own:['kit-steel-hull']},
  {id:'hits',title:'타격 불꽃',role:'body',note:'부딪친 자리에서 터지는 불꽃입니다.',takes:'cue-hit-spark cue-crit-hit'},
  {id:'muzzle',title:'발사광',role:'body',note:'쏘는 순간 총구에서 나는 빛입니다.',words:'총구 섬광 총구 화염 포구 섬광 포구 화염 머즐 플래시',head:'moves/pistol-shots#cue-muzzle-pistol',
    takes:'cue-muzzle-pistol cue-muzzle-shotgun projectiles/muzzle-pistol#flash projectiles/muzzle-shotgun#flash projectiles/muzzle-smg#flash projectiles/cannonball#flash'},
  {id:'shadow',title:'바닥 그림자',role:'shape',note:'위에 있는 것이 바닥에 드리운 그림자입니다.',takes:'blob-shadow shadow'},
  {id:'splash',title:'물보라',role:'wave',note:'솟았다가 갈라지는 물입니다.',own:['kit-water-crown','kit-water-stem'],takes:'crown water/splash#jet'},
  {id:'bubbles',title:'거품',role:'particle',note:'떠오르다 터지는 거품입니다.',own:['kit-water-bubble'],takes:'bubble bubbles'},
  {id:'drops',title:'물방울',role:'particle',note:'튀거나 맺혀서 떨어지는 방울입니다.',own:['kit-water-drop','kit-tar-drop'],takes:'drop'},
  {id:'pool',title:'물웅덩이',role:'shape',note:'바닥이나 그릇에 고인 물입니다.',head:'water/waterfall#pool',takes:'water/waterfall#pool water/fountain#pool water/drip#puddle'},
  {id:'foam',title:'포말',role:'wave',note:'물 위에 퍼지는 흰 거품 막입니다.',own:['kit-water-foam'],takes:'foam'},
  {id:'leaves',title:'잎과 꽃잎',role:'particle',note:'바람에 뒤집히며 흩날리는 잎입니다.',own:['kit-drift-leaf','kit-drift-petal'],takes:'draw-leaf leaves petal'},
  {id:'feathers',title:'깃털',role:'particle',note:'공기에 얹혀 기우뚱거리며 내려오는 깃털입니다.',own:['kit-drift-feather']},
  {id:'snow',title:'눈송이와 눈 결정',role:'particle',note:'작게 뭉친 눈과 여섯 갈래로 자란 결정입니다.',own:['kit-ice-flake','kit-drift-snow'],takes:'snowflake'},
  {id:'coins',title:'동전',role:'particle',note:'돌고 튀고 굴러가다 눕는 동전입니다.',own:['kit-loot-coin'],
    takes:'ui/coin-collect#coin pickups/coin-spin#pixels spawn/coin-drop#pixels spawn/coin-drop#sprite'},
  {id:'gems',title:'보석과 결정',role:'particle',note:'면을 깎아 속이 비치는 보석과 결정입니다.',own:['kit-loot-gem'],takes:'pickups/gem-spin#pixels pickups/crystal-shard#pixels'},
  {id:'hearts',title:'하트',role:'particle',note:'두근거리고 떠오르다 사라지는 하트입니다.',own:['kit-loot-heart'],
    takes:'holy/heal#heart pickups/heart-pickup#pixels pickups/heart-pickup#sprite ui/heart-lost#paint'},
  {id:'spikes',title:'솟는 얼음',role:'body',note:'바닥이나 맞은 자리에서 단번에 솟는 얼음입니다.',own:['kit-ice-spike'],takes:'ice/ice-spikes#blade'},
  {id:'frost',title:'서리와 얼음 금',role:'shape',note:'바닥에 번지는 서리와 언 것에 가는 금입니다.',own:['kit-ice-frost','kit-ice-crack']},
  {id:'sigils',title:'문양',role:'shape',note:'바닥이나 공중에 새겨지는 룬, 별과 고리입니다.',own:['kit-glyph-rune','kit-glyph-star','kit-glyph-ring'],takes:'sigil'},
  {id:'icons',title:'아이콘',role:'shape',note:'상태를 알리는 작은 그림입니다.',takes:'icon'},
  {id:'letters',title:'글자',role:'shape',note:'튀어나오는 글자와 숫자입니다.',takes:'draw-word text'}
];
const fits={
  '뭉게연기':'explosions fire','서리 안개':'ice','마력 소용돌이':'arcane','지면 연막':'explosions impacts moves','에너지 구체':'arcane','얼음 결정':'ice','별의 핵':'holy arcane',
  '불꽃 꼬리':'fire projectiles','혜성 입자':'projectiles arcane','나선 리본':'arcane','빛무리':'holy arcane','별빛 광선':'holy','고리 광채':'holy arcane',
  '이중 고리':'impacts explosions','육각 파동':'scifi','회전 파동':'arcane','불꽃 줄기':'fire impacts','얼음 파편':'ice','별가루':'holy arcane',
  'floor-v1':'impacts explosions melee nature fire projectiles',
  '전체 고리':'impacts moves','앞쪽 절반':'impacts moves','뒤쪽 절반':'impacts moves','직선':'scifi','곡선':'lightning arcane','나선':'arcane',
  fireball:'fire projectiles',flash:'impacts explosions',embers:'fire impacts',smoke:'fire explosions',
  'kit-fire-grain':'fire explosions','kit-fire-torn':'fire explosions','kit-flame-grain':'fire','kit-flame-clean':'fire','kit-spark-streak':'fire impacts explosions','kit-spark-ember':'fire explosions',
  'kit-smoke-grain':'fire explosions','kit-smoke-curl':'explosions impacts','kit-stone-facet':'impacts explosions nature','kit-stone-chip':'impacts explosions nature','kit-earth-crumb':'impacts explosions nature',
  'kit-fire-ball':'fire projectiles','kit-fire-jet':'fire projectiles','kit-light-gash':'impacts','kit-stone-slab':'impacts nature','kit-steel-hull':'projectiles','kit-floor-scorch':'explosions impacts','kit-floor-crack':'impacts nature',
  'kit-glint-cross':'holy ui','kit-glint-star':'arcane spawn','kit-glint-mote':'spawn arcane scifi','kit-glint-broad':'transitions holy ui','kit-glint-needle':'impacts melee ui',
  'kit-water-drop':'water nature status','kit-tar-drop':'shadow','kit-water-ring':'water weather','kit-water-crown':'water nature','kit-water-stem':'water','kit-water-foam':'water','kit-water-bubble':'water nature status',
  'kit-volt-bolt':'lightning weather moves','kit-volt-arc':'lightning impacts scifi','kit-volt-wrap':'lightning projectiles status',
  'kit-ice-shard':'ice impacts','kit-ice-splinter':'ice impacts','kit-ice-spike':'ice moves','kit-ice-flake':'ice weather','kit-ice-crack':'ice status','kit-ice-frost':'ice status weather',
  'kit-drift-petal':'nature weather holy','kit-drift-leaf':'nature weather','kit-drift-feather':'holy','kit-drift-snow':'weather ice',
  'kit-loot-coin':'pickups ui spawn','kit-loot-gem':'pickups spawn','kit-loot-heart':'pickups holy status ui',
  'kit-glyph-rune':'arcane shadow spawn','kit-glyph-star':'arcane shadow','kit-glyph-ring':'arcane spawn lightning',
  'kit-beam-shaft':'holy arcane spawn pickups scifi','kit-beam-hoop':'arcane spawn scifi ui',
  'kit-blade-cut':'melee','kit-blade-echo':'melee','kit-blade-sliver':'melee impacts',
  'kit-blow-spark':'impacts melee projectiles','kit-blow-warmth':'impacts projectiles','kit-firework-comet':'explosions',
  'kit-dust-roll':'melee impacts nature explosions','kit-billow-hewn':'impacts weather shadow nature water',
  'kit-fume-cloud':'explosions projectiles spawn scifi shadow','kit-fume-band':'projectiles',
  'kit-burn-fork':'fire explosions projectiles','kit-burn-layer':'fire projectiles','kit-burn-puff':'fire explosions','kit-burn-log':'fire','kit-burn-ember':'fire explosions','kit-burn-cloud':'explosions fire',
  'kit-rock-hewn':'impacts nature water scifi','kit-rock-pebble':'impacts melee explosions nature fire'
};
// What some materials are asked for by, beside their name, their note and their movements.
const calls={
  'kit-tar-drop':'타르 먹물 검은 방울 어둠 방울 끈적한 방울 점액 진액',
  'kit-water-drop':'떨어지는 방울 녹는 방울 녹아 떨어지는 방울 얼음물',
  'kit-glint-star':'작은 십자 옅어지는 십자 십자 반짝임',
  'kit-burn-log':'불길 이음 이어진 불길 합쳐지는 불꽃'
};
// Drawn like a material but a picture of its own: the cloud of the thunderstorm.
const apart=new Set(['lightning/storm-cloud#cloud']);
// The colours a shape starts with. The first of a material has the usual ones, and the halves of a ring those of the whole.
const tints={
  '얼음 결정':{color:'#239fff',accentColor:'#8effff'},'별의 핵':{color:'#9550e7',accentColor:'#ffbae2'},
  '혜성 입자':{color:'#53dcff',accentColor:'#eee2ff'},'나선 리본':{color:'#954ff5',accentColor:'#76edff'},
  '별빛 광선':{color:'#38b4ff',accentColor:'#baffff'},'고리 광채':{color:'#9166ff',accentColor:'#ff8ab9'},
  '육각 파동':{color:'#4fc3ff'},'회전 파동':{color:'#a86bff'},
  '얼음 파편':{color:'#358fea',accentColor:'#afffff'},'별가루':{color:'#f29545',accentColor:'#fff0a4'},
  '서리 안개':{color:'#72aeff',accentColor:'#a8fcff'},'마력 소용돌이':{color:'#aa6dff',accentColor:'#ffa7db'},
  '나선':{color:'#b063ff',coreColor:'#ffe3ff'}
};
// Routines that only say how something was drawn. Such a part goes by the name of its effect.
const plainRoutines=new Set(['pixels','line','solid','paint','plane-color','plane-light','sprite','shape','body','sheet','floor','plate']);

const styles=new Map(catalog.materials.map(m=>[m.id,m.options[0].values])),labels=new Map(catalog.materials.map(m=>[m.id,m.label]));
/** What a shape is found by: `own` is what is said of itself, and `terms` has the words of its card as well. */
const found=(own,names,title='',words='')=>{
  own=[own,aliases(...names),moreWords(own,names.map(plain))].filter(Boolean).join(' ');
  return {own,terms:title?[aliases(title),plain(title),moreWords('',[plain(title)]),plain(words),own].filter(Boolean).join(' '):own};
};
const ownShapes=(id,family)=>{
  const item=ownMaterial(id);
  if(!item)throw Error('Unknown material '+id);
  return [...(styles.get(id)??[null]).map((style,at)=>{
    const title=style??item.title,kinds=(fits[style??id]??'').split(' ');
    const said=terms=>found(plain([terms,...calls[id]?[calls[id]]:[],roles[family.role],...kinds.map(k=>categories[k])].join(' ')),[title],family.title,family.words);
    return Object.freeze({key:style?id+'/'+style:id,id,item,style,changes:at?Object.freeze({style,...tints[style]}):{},kind:item.kind,title,source:'',role:family.role,kinds,
      // By name only the shape that has it. What all shapes of a material share finds all of them.
      ...said(style?[id,item.title,labels.get(id),item.note,'기본 재료',style].join(' '):item.terms),known:item.added?item.known:item.known&&said(item.known).terms,...item.before?{before:said(item.before).terms}:{}});
  }),...presetItems.filter(item=>item.id===id).map(item=>{
    const kinds=fits[item.preset].split(' ');
    return Object.freeze({key:id+'/'+item.preset,id,item,style:null,changes:Object.freeze({profile:item.preset}),kind:item.kind,title:item.title,source:'',role:family.role,kinds,note:item.note,
      ...found(plain([item.terms,roles[family.role],...kinds.map(k=>categories[k])].join(' ')),[item.title],family.title,family.words),known:item.known});
  })];
};
// Two lights of one effect go by nearly the same name, 「광원」 and 「발광」, and look alike in a small picture. What tells them apart is how the
// original draws them: its lamps stay where they were lit and go out there, the other light is drawn anew with the shape it belongs to.
const lit={'lights-draw':['꺼지는 광원','켜진 자리에 머물다가 꺼지는 빛입니다.'],glow:['따라가는 발광','불꽃이나 고리 같은 모양을 따라가는 빛입니다.']};
// Dust, vapour and smoke of the originals are circles that swell and thin. A particle layer paints with the very same brush and has every number open, so
// the window of such a piece says so. tests/round-puffs.test.mjs draws them.
const grain=(what,kind,it)=>what+'입니다. 파티클을 새로 만들고 입자 모양을 「'+kind+'」'+josa(kind,'으로')+' 고르면 '+it+'의 개수와 퍼짐을 바꿀 수 있습니다.';
const puffs={dust:grain('원 하나가 커지며 옅어지는 먼지','먼지','같은 먼지'),vapour:grain('원 하나가 커지며 옅어지는 김','증기','같은 김'),smoke:grain('원 세 장을 겹친 연기','연기','같은 연기')};
const circles={'sim-dust':puffs.dust,dust:puffs.dust,'sim-vapour':puffs.vapour,'sim-smoke':puffs.smoke,'smoke-puff':puffs.smoke,'lightning/spark-arc#puff':puffs.smoke,'lightning/tesla-coil#puff':puffs.smoke,
  // the larger smoke of the original, which a particle layer does not have
  'lightning/thunderclap#sim-smoke':grain('원 세 장을 겹친 크고 짙은 연기','연기','비슷한 연기')};
// Six of them were redrawn, and the circle that is still in the finished effect is not to be had from their card.
const redrawn=kind=>'새로 그린 조각입니다. 완성 효과에 함께 나오는 작은 원은 파티클을 새로 만들고 입자 모양을 「'+kind+'」'+josa(kind,'으로')+' 고르면 만들 수 있습니다.';
const gone=Object.fromEntries(Object.entries({'먼지':['impacts/heavy-landing#sim-dust'],'증기':['explosions/smoke-bomb#sim-vapour'],
  '연기':['explosions/barrel-explosion#sim-smoke','explosions/big-explosion#smoke','explosions/small-explosion#sim-smoke','fire/meteor#sim-smoke']}).flatMap(([kind,ids])=>ids.map(id=>[id,redrawn(kind)])));
const circle=part=>gone[part.id]??(editionsFor(part.id).length?undefined:circles[part.id]??circles[part.key]);
// Lights that one brush paints in many effects. They go by the same name, so the note says what tells them apart: how wide the light is at its widest and how it comes and goes.
// tests/material-cards.test.mjs measures both in the pictures.
const lights={
  'explosions/dirt-explosion#pool':'터질 때 번쩍하고 0.3초 만에 꺼집니다. 너비 110칸입니다.',
  'explosions/smoke-bomb#pool':'터질 때 잠깐 비추고 0.3초 만에 꺼집니다. 너비 90칸입니다.',
  'explosions/grenade#pool':'터질 때 번쩍하고 0.6초에 걸쳐 꺼집니다. 너비 127칸입니다.',
  'explosions/big-explosion#pool':'크게 번쩍한 뒤 옅게 남아 3.6초에 걸쳐 식습니다. 너비 270칸입니다.',
  'explosions/nuke#pool':'1.4초 동안 같은 밝기로 비추다가 천천히 꺼집니다. 모두 3.7초이고 너비 248칸입니다.',
  'explosions/barrel-explosion#pool':'번쩍한 뒤 남은 불이 1초쯤 더 비추다가 꺼집니다. 모두 3.2초이고 너비 166칸입니다.',
  'fire/meteor#floor-light':'떨어지는 것이 다가올수록 넓어지고 밝아지다가 닿는 순간 끝납니다. 0.6초이고 가장 넓을 때 124칸입니다.',
  'fire/fire-tornado#floor-light':'밝기가 변하지 않고 계속 비춥니다. 너비 72칸입니다.',
  'fire/flame-pillar#floor-light':'차올라 1.7초쯤 머물다가 꺼집니다. 모두 4초이고 너비 78칸입니다.',
  'fire/brazier#floor-light':'불이 흔들리는 대로 밝기가 달라지며 계속 비춥니다. 너비 70칸입니다.',
  'fire/campfire#floor-light':'불이 흔들리는 대로 밝기가 달라지며 계속 비춥니다. 너비 84칸입니다.',
  'fire/candle#floor-light':'불이 흔들리는 대로 밝기가 달라지며 계속 비춥니다. 너비 46칸입니다.',
  'explosions/big-explosion#dome':'땅에서 부푼 반구가 한순간 보입니다. 너비 90칸입니다.',
  'explosions/dirt-explosion#dome':'땅에서 부푼 작은 반구가 한순간 보입니다. 「섬광 돔」과 같은 모양이고 색이 더 밝습니다. 너비 32칸입니다.',
  'projectiles/muzzle-pistol#flash':'앞으로 긴 빛 하나에 짧은 빛살이 섞입니다. 너비는 시드에 따라 28칸 안팎입니다.',
  'projectiles/muzzle-shotgun#flash':'앞으로 부채처럼 갈라집니다. 너비는 시드에 따라 37칸 안팎입니다.',
  'projectiles/muzzle-smg#flash':'1초에 열 번 이어서 번쩍입니다. 너비는 시드에 따라 27칸 안팎입니다.',
  'projectiles/cannonball#flash':'비스듬히 위로 크게 뻗습니다. 너비는 시드에 따라 46칸 안팎입니다.'
};
// What a weapon and a bolt leave on the way they went. The names say how it was drawn, so the note says what is seen, how many pictures of it there are and how wide and high all of them are together. The words
// behind it are what one of them is asked for by and no other on its card. tests/material-cards.test.mjs measures the figures and that a bolt and what is left of it go the same way with the same seed.
const marks={
  'melee/hammer-smash#smear':['망치 머리가 지나간 쐐기 모양 자국입니다. 앞은 희고 뒤로 갈수록 가늘어집니다. 0.15초 만에 바닥에 닿고 모두 7장입니다. 너비 49칸, 높이 56칸입니다.','내려친 자국 망치 궤적'],
  'melee/heavy-cleave#arc':['대검이 지나간 두꺼운 호에 가는 호와 번지는 빛이 함께 있습니다. 0.1초 만에 바닥에 닿고 모두 11장입니다. 너비 57칸, 높이 55칸입니다.','내려 벤 자국 대검 자국 무기 빛'],
  'melee/heavy-cleave#trace':['「호」가 걷힌 뒤 날 끝이 지나간 길에 남는 점입니다. 모두 13장이고 너비 56칸, 높이 54칸입니다.','꼬리 지나간 길 경로 점선 궤적 점'],
  'melee/spear-sweep#slash':['창이 바닥 가까이 휩쓴 납작하고 긴 호입니다. 번지는 빛과 지나간 길의 점이 함께 있습니다. 모두 19장이고 너비 99칸, 높이 14칸입니다.','창 자국 휩쓴 자국 무기 빛'],
  'melee/claw-swipe#trace':['발톱 끝이 지나간 길에 남는 점입니다. 모두 17장이고 너비 25칸, 높이 31칸입니다.','꼬리 지나간 길 경로 점선 궤적 점'],
  'lightning/chain-lightning#trace':['번개가 끊긴 뒤 지나간 길에 남아 흐려지는 한 칸짜리 선입니다. 같은 효과의 「선 자국」과 시드를 같게 두면 같은 길에 놓입니다. 모두 13장입니다.','지나간 번개 번개 자국 번개 잔광 번개 잔상 번개 선 식는 번개 꺼져 가는 번개 전류 자취 꼬리'],
  'lightning/lightning-strike#bolt':['세 번 내리꽂히는 줄기와 가지입니다. 다시 꽂히기 전에 가는 선이 같은 길을 위에서 아래로 훑습니다. 모두 22장입니다.','되꽂히는 번개'],
  'lightning/lightning-strike#cooling':['낙뢰가 지나간 길이 식으면서 끊어지는 한 칸짜리 선입니다. 「낙뢰 줄기」와 시드를 같게 두면 같은 길에 놓입니다. 모두 23장입니다.','지나간 번개 번개 자국 번개 잔광 번개 잔상 번개 선 식는 번개 꺼져 가는 번개']
};
// Ice that breaks and what melts off it are on one piece. The note says when the drops come, for they are few. The second has hardly anything else on its last pictures, so it is asked for by them as well.
// tests/material-cards.test.mjs measures both.
const melts={
  'ice/freeze#bits-draw':['언 것이 깨질 때 튀는 얼음 조각입니다. 얼음이 덮일 때 조금 튀고, 2초 뒤에 크게 깨져 바닥에 쌓입니다. 깨지는 동안 녹은 물방울도 몇 개 떨어집니다.'],
  'ice/frost-nova#bits-draw':['솟은 얼음이 깨질 때 튀어 바닥에 쌓이는 얼음 조각입니다. 1.6초부터는 조각이 거의 걷히고 녹은 물방울이 떨어집니다.','녹는 방울 녹아 떨어지는 방울 녹는 얼음 얼음물']
};
const both=new Set(materialCatalog.filter(p=>p.key==='glow'&&getMaterial(p.source+'#lights-draw')).map(p=>p.source));
const partShape=(part,family)=>{
  const named=family||!plainRoutines.has(part.key),like=alike.find(pair=>pair.includes(part.id))?.find(id=>id!==part.id),[shown,what]=both.has(part.source)&&lit[part.key]||[];
  return Object.freeze({key:part.id,id:part.id,part,style:null,kind:'part',title:part.label,shown,source:part.title,named,role:part.role,kinds:[part.category],
    note:like?'그림은 「'+getMaterial(like).title+'」'+josa(getMaterial(like).title,'과')+' 같고, 기준점과 원래 시작 시점이 다릅니다.':what??lights[part.id]??marks[part.id]?.[0]??melts[part.id]?.[0]??circle(part)??'',
    ...found([part.terms,shown,marks[part.id]?.[1],melts[part.id]?.[1],'효과 조각'].filter(Boolean).join(' '),[part.title,part.label],family?.title,family?.words)});
};
// ---- which card a part belongs to
const taken=new Map();
for(const family of families)for(const name of family.takes?.split(' ')??[]){
  if(taken.has(name))throw Error('Taken twice: '+name);
  taken.set(name,family);
}
const familyOf=new Map(materialCatalog.map(p=>[p.id,apart.has(p.id)?undefined:taken.get(p.id)??taken.get(p.role+':'+p.key)??taken.get(p.key)]));
const ring=families.find(f=>f.id==='ring'),wave=families.find(f=>f.id==='wave');
for(const p of materialCatalog){
  // A ring that is seen lying down is one on the ground.
  const [x0,y0,x1,y1]=p.bounds;
  if(familyOf.get(p.id)===wave&&(x1-x0)>=2*(y1-y0))familyOf.set(p.id,ring);
}
const card=(id,title,note,role,shapes,single)=>Object.freeze({id,title,note,role,shapes:Object.freeze(shapes),single});
export const materialCards=[
  ...families.map(f=>card(f.id,f.title,f.note,f.role,[...(f.own??[]).flatMap(id=>ownShapes(id,f)),...materialCatalog.filter(p=>familyOf.get(p.id)===f).sort((a,b)=>(b.id===f.head)-(a.id===f.head)).map(p=>partShape(p,f))],false)),
  ...Object.keys(categories).flatMap(category=>{
    const rest=materialCatalog.filter(p=>!familyOf.get(p.id)&&baseOf(p).category===category),sets=new Map();
    for(const p of rest)(sets.get(baseOf(p))??sets.set(baseOf(p),[]).get(baseOf(p))).push(partShape(p));
    // One whose first is on the card of a material goes by the next, as it stands there: the plate of the teleporter is no pool under a waterfall.
    return [...sets].map(([base,shapes])=>[shapes.some(s=>s.part===base)?base:shapes[0].part,shapes]).map(([base,shapes])=>card(base.id,shapes[0].named?base.label:base.title,'',base.role,shapes,true));
  })
];
export const shapeCount=materialCards.reduce((n,c)=>n+c.shapes.length,0);
const byShape=new Map(materialCards.flatMap(c=>c.shapes.map(s=>[s.id,c])));
/** The card a material or a part is on. */
export const cardOf=id=>byShape.get(id);
export const shapeOf=(id,style)=>{
  const shapes=cardOf(id)?.shapes.filter(s=>s.id===id);
  // A set of values with a place of its own on a card has a name of its own as well, for a link that leads to it.
  return shapes?.find(s=>s.style===style)??shapes?.[0]??materialCards.flatMap(c=>c.shapes).find(s=>s.item?.preset&&s.item.preset===id);
};
export const cardRole=id=>cardOf(id)?.role;

/** The shapes of one card that fit every word and the kind. The words of the card itself, such as 「빛」 of 「번지는 빛」, are on all of them:
    they only count when no shape goes by them. One that is newer than its card is found beside them and hides none of them. */
export function searchShapes(card,{search='',category='',bySpelling=false}={}){
  const fits=has(search,bySpelling),among=card.shapes.filter(s=>!category||s.kinds.includes(category)),set=among.filter(s=>hasSetting(s.id,search)),own=among.filter(s=>fits(s.own)||set.includes(s));
  return own.some(s=>!s.item?.added)||set.length?own:among.filter(s=>fits(s.terms));
}

/** Of the shapes that a search of several words found, those that go by the very name, with its whole words side by side: 「둥근 돌」 is no petal of which one name says 「둥근」
    and another one 「돌」. After them those with a setting of that name, then all of them. A single word has nothing to tell apart. */
export function nearest(found,search){
  const name=phrase(search),said=name.includes(' ')?found.filter(s=>(' '+s.terms+' ').includes(' '+name+' ')):[],set=said.length?[]:found.filter(s=>hasSetting(s.id,search));
  return said.length?{near:said,rank:2}:set.length?{near:set,rank:1}:{near:found,rank:0};
}

/** Of shapes that were found, the one that a search names in full: its ID, its own name or the effect it is from. */
export function namedShape(found,search){
  const typed=plain(search).trim();
  return ['id','title','source'].reduce((shape,name)=>shape??found.find(s=>plain(s[name])===typed||typed&&aliases(s[name])===typed),null);
}

/** Cards with a shape that fits every word and filter, and the shapes that do. `shown` is the one the card stands for. */
export function searchCards({search='',role='',category='',favorites=null,bySpelling=false}={},preferred=''){
  const words=has(search,bySpelling),typed=plain(search).trim(),result=[];
  const fits=s=>(!role||s.role===role)&&(!category||s.kinds.includes(category))&&
    (!favorites||favorites.has(s.id))&&(words(s.terms)||hasSetting(s.id,typed));
  for(const c of materialCards){
    const found=c.shapes.filter(fits);
    if(!found.length)continue;
    // An ID or a name that is typed in full stands for itself, not for the first of its card.
    const exact=found.find(s=>s.key===preferred||s.id===preferred)??found.find(s=>plain(s.id)===typed);
    // A material that goes by the word only for an effect it was later found in is there as well, but does not take the place of what the word
    // stands for without it, on its card or in the list. The whole name of that effect asks for it like any other. One that is newer than its card
    // never takes the place of what was there, whether a word was typed or a kind was chosen.
    // Nor does a set of values that was taken from an effect, on a card that has the very piece of that effect.
    // Nor does one that is only found by the name of a form or a movement it got later, or, next to another one, by an effect it was later put back into:
    // of two that both were, the one that is first on the card stays.
    // Where some go by the very name, the shape that the card stands for is one of them; but a piece of an effect does not take the place of a material.
    const {near:close,rank}=nearest(found,typed),usual=s=>s.item&&!s.item.added,near=rank===1||close.some(usual)||!found.some(usual)?close:found,settled=near.filter(s=>!s.before||words(s.before)),among=settled.length?settled:near,called=near.filter(s=>s.item?.also?.includes(typed)&&!(s.item.preset&&found.some(o=>o.part&&plain(o.id).startsWith(typed+'#')))),older=settled.filter(s=>!s.item?.added),plainly=(older.length?older:among).filter(s=>!s.known||words(s.known)||s.item.also.includes(typed));
    const shown=exact??(typed&&namedShape(found,typed)||called.find(s=>!s.before&&!s.item.back?.includes(typed))||called[0]||plainly[0]||older[0]||among[0]);
    // A card by its own name comes first, then one with a material that goes by the name that was typed, then those where its words stand side by side.
    result.push({card:c,found,shown,exact:!!exact&&plain(exact.id)===typed,first:plain(c.title)===typed||!!typed&&aliases(c.title)===typed,named:!!shown.item&&plain(shown.title)===typed,plainly:!!plainly.length,older:!!older.length,rank});
  }
  return result.sort((a,b)=>b.exact-a.exact||b.first-a.first||b.named-a.named||b.rank-a.rank||b.older-a.older||b.plainly-a.plainly);
}
