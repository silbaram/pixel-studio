import {materialSources} from './index.js';
import {partFrames} from './generated/frames.js';

export const roles={
  body:'본체',trail:'잔상',particle:'파티클',fragment:'파편',light:'발광',
  wave:'파동',smoke:'연기',line:'선',shape:'형태'
};
const sourceTags={
  'lightning/lightning-strike':'번개 전기 전격 방전 lightning strike thunder',
  'explosions/big-explosion':'폭발 폭파 화염 explosion blast',
  'fire/fireball':'불 화염구 불꽃 투사체 fireball projectile',
  'ice/ice-lance':'서리 냉기 빙결 얼음창 투사체 ice lance frost',
  'impacts/hit-spark':'충돌 타격 명중 스파크 hit spark impact'
};
export const categories={
  fire:'불',water:'물',ice:'얼음',lightning:'번개',explosions:'폭발',impacts:'타격',
  arcane:'마법',holy:'신성',shadow:'어둠',nature:'자연',weather:'날씨',spawn:'소환',
  moves:'동작 조합',melee:'근접',projectiles:'투사체',scifi:'SF',status:'상태',
  ui:'인터페이스',pickups:'아이템',transitions:'화면 전환',critters:'생물'
};
// Bind by source and key. The same word can refer to a different material in
// another source. The 30 occurrences from the original survey retain its roles.
const labels={
  'lightning/lightning-strike':{
    sigil:'shape 마법진 표식 예고 ring',veil:'shape 어둠 배경 dim',
    static:'line 충전 스파크',leader:'line 전조 전류 리더',bolt:'line 벼락 줄기 줄 번개',
    impact:'light 광원 섬광 flash',cooling:'line 냉각 소멸',cracks:'line 갈라짐 지면 crack',
    arcs:'line 아크 지면 균열',scorch:'shape 바닥 흔적 지면',
    sparks:'particle 스파크 불꽃',embers:'particle 불씨',grit:'fragment 모래 돌 조각',
    dust:'particle 흙 먼지',smoke:'smoke 안개',motes:'particle 광점 부유',lights:'light 빛 광원 glow'
  },
  'explosions/big-explosion':{
    dome:'light 반구 시작 flash',flare:'light 빛 반짝임',shell:'wave 충격파 반원 shockwave',
    wave:'wave 바닥 충격파 shockwave',flashes:'light 연속 섬광',rings:'wave 원형 링 파문',
    plume:'body 구름 버섯 불덩이',column:'smoke 구름 기둥',rocks:'fragment 돌 암석 잔해',
    trails:'trail 궤적 꼬리',blazes:'body 잔불 화염',scorch:'shape 흔적 바닥 지면',
    fire:'particle 화염',smoke:'smoke 구름',sparks:'particle 스파크',
    embers:'particle 불씨 불티',brands:'fragment 불씨 조각',grit:'fragment 모래 돌 조각',
    dust:'particle 흙 먼지',ash:'particle 재 낙하',pool:'light 반사 빛 바닥',lights:'light 빛 광원 glow'
  },
  'fire/fireball':{
    smoke:'smoke 연무',tail:'trail 꼬리 화염',body:'body 불길',corona:'body 외곽 테두리',
    core:'body 불덩이 핵',surface:'particle 스파크 불씨',embers:'particle 불씨',glow:'light 빛 광원'
  },
  'ice/ice-lance':{
    wake:'trail 꼬리 궤적',mist:'particle 안개 입자',shards:'fragment 유리 조각',
    streaks:'line 속도 강조선',rings:'wave 원형 링 파문',fins:'body 결정 깃',
    spear:'body 빙창 창',glow:'light 빛 광원'
  },
  'impacts/hit-spark':{
    debris:'fragment 입자 불꽃 조각',cross:'light 십자 섬광 핵 flash',
    pop:'light 빛 flash',lights:'light 빛 광원 glow'
  }
};

export const materialCatalog=materialSources.flatMap(s=>s.parts.map(p=>{
  const id=s.id+'#'+p.key;
  const [role,...tags]=labels[s.id]?.[p.key]?.split(' ')??[p.role,...(s.meta.tags??[])];
  const stats=partFrames[id];
  if(!stats||!roles[role])throw Error('Missing catalog entry '+id);
  return {...p,...stats,id,source:s.id,title:s.title,role,roleName:roles[role],
    category:s.id.split('/')[0],fps:s.meta.fps,frames:Math.ceil(s.meta.duration*s.meta.fps-1e-9),size:s.meta.size,origin:s.meta.origin,
    terms:[id,s.title,s.meta.name,p.label,roles[role],categories[s.id.split('/')[0]],sourceTags[s.id],...tags,p.solo?'독립 실행':'계산 공유']
      .join(' ').normalize('NFC').toLowerCase()};
}));
const index=new Map(materialCatalog.map(p=>[p.id,p]));
export const getMaterial=id=>index.get(id);

// Start with a variety of forms and scales. No saved document uses this order.
const featured=['lightning-strike#bolt','big-explosion#fire','ice-lance#spear','hit-spark#cross',
  'campfire#flame-tongue','heal#heart','sword-slash#draw-slash','waterfall#sheet',
  'fireball#tail','lightning-strike#sigil','big-explosion#plume','ice-lance#rings',
  'frost-nova#snowflake','portal#paint','fireball-throw#cue-fireball','splash#crown',
  'big-explosion#shell','fireball#body','lightning-strike#arcs','big-explosion#rocks',
  'ice-lance#shards','big-explosion#wave','fireball#embers','big-explosion#flare'];
const order=new Map(featured.map((slug,i)=>[slug,i]));
const rank=p=>order.get(p.id.split('/')[1])??featured.length;

export function searchMaterials({search='',role='',source='',category='',mode='',sort='featured',favorites=null}={}){
  const tokens=search.normalize('NFC').trim().toLowerCase().split(/\s+/);
  const result=materialCatalog.filter(p=>
    (!role||p.role===role)&&(!source||p.source===source)&&(!category||p.category===category)&&
    (!mode||mode===(p.solo?'solo':'shared'))&&(!favorites||favorites.has(p.id))&&
    tokens.every(term=>p.terms.includes(term)));
  if(sort==='name')result.sort((a,b)=>a.label.localeCompare(b.label,'ko'));
  if(sort==='short')result.sort((a,b)=>(a.last-a.first)-(b.last-b.first));
  if(sort==='featured')result.sort((a,b)=>rank(a)-rank(b));
  return result;
}
