import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {categories,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {contours} from '../src/effects/material-parts/contour-quality.js';
import {qualityDescription,qualityVersion} from '../src/effects/material-parts/quality.js';
import {newBundle,createBundlePlayer} from '../src/effects/material-parts/bundle.js';
import {composite} from '../upstream/src/core/fx.js';
import {encodePNG} from './png.mjs';

const root='artifacts/material-quality',dir=root+'/touchups';
mkdirSync(dir,{recursive:true});
const gaps=new Map(JSON.parse(readFileSync(root+'/gaps.json','utf8')).map(row=>[row.id,row]));
assert.equal(gaps.size,materialCatalog.length);
const star='arcane/magic-circle-cast#line';
const review=[],csv=[['재료 ID','분류','원본','재료','전체 프레임','빈틈 후보 프레임','한 프레임 최대 후보','판정','근거','비교 원본 F']];
const counts={};
// These passes mix several shapes. Checked at the indicated original frame
// against the complete effect, including the foreground and additive light.
const retained=new Map([
  ['fire/flame-pillar#pixels','24F 기둥 가장자리의 불씨가 떨어지는 간격 유지'],
  ['fire/meteor#pixels','26F 착지하는 불꽃의 본체와 날리는 입자 구분 유지'],
  ['explosions/nuke#pixels','16F 팽창하는 구름과 지면의 빛이 함께 그려져 분리 전까지 유지'],
  ['scifi/laser-grid#pixels','60F 교차점의 순간적인 불꽃과 격자선 구분 유지'],
  ['scifi/tractor-beam#pixels','88F 광선 경계와 안쪽 세로 무늬의 농도 차이 유지'],
  ['scifi/warp-in#pixels','9F 가느다란 선이 나타나는 간격 유지 · 바닥 고리는 별도 보완'],
  ['spawn/spawn-portal#pixels','62F 소환진 주위의 불규칙한 회전 입자 유지 · 고리는 별도 보완'],
  ['arcane/arcane-missiles#pixels','35F 중심의 짧은 섬광 유지 · 궤적과 고리는 별도 보완'],
  ['arcane/spell-charge#pixels','31F 중심으로 흩어져 들어가는 빛 사이의 간격 유지'],
  ['holy/heal-aoe#pixels','29F 고리 위의 작은 십자와 반짝임 유지 · 고리는 별도 보완'],
  ['holy/holy-pillar#pixels','81F 위쪽 광선과 남은 작은 빛의 소멸 유지'],
  ['holy/resurrection#pixels','115F 흩어지는 날개와 빛의 단계적 소멸 유지'],
  ['nature/acid-splash#pixels','73F 지면에 남았다가 사라지는 자국 유지'],
  ['nature/quake#pixels','80F 지면 균열이 닫히는 구간 유지 · 파편 내부만 별도 보완'],
  ['nature/thorns#pixels','63F 지면에 남는 작은 점과 흙먼지의 간격 유지'],
  ['nature/vine-whip#pixels','34F 줄기와 지면의 접촉부에만 남는 작은 빛 유지']
]);
function decide(p,row){
  const description=qualityDescription(p.id);
  if(description)return [contours.has(p.id)||p.id===star?'이번 보완':'기존 개선판',description];
  if(retained.has(p.id))return ['원본 유지',retained.get(p.id)];
  if(p.category==='moves')return ['원본 유지','조합 동작과 하위 원본의 타이밍 유지'];
  if(p.key.startsWith('plane-'))return ['원본 유지','화면 전체를 합성하는 색상·발광 평면'];
  if(p.key.startsWith('sim-')||p.key==='bits-draw')return ['원본 유지','독립 입자 사이의 여백을 유지'];
  if(p.id==='holy/divine-shield#lattice'||p.id==='water/ripples#rings')return ['원본 유지','의도적으로 나뉜 선과 반사점'];
  if(['nature/leaf-storm#swirl','impacts/shield-block#dome','holy/feather-burst#pixels','holy/heal#petal'].includes(p.id))
    return ['원본 유지','뒷선 보완이 앞쪽 반투명 색상에도 영향을 줌'];
  if(['scifi/warp-in#ring','scifi/teleporter-pad#line','scifi/force-field#line','ice/ice-shatter#shape',
    'lightning/ball-lightning#crackle','lightning/spark-arc#crackle','scifi/tractor-beam#line','holy/resurrection#body',
    'status/cursed#icon','nature/tornado#line','pickups/collect-burst#pixels'].includes(p.id))
    return ['원본 유지','대표 시점의 전체 조합에서 보완한 선이 가려짐'];
  if(['ice/ice-lance','fire/fireball','explosions/big-explosion','lightning/lightning-strike','impacts/hit-spark'].includes(p.source))
    return ['원본 유지','전용 렌더러의 기존 출력 보존 · 선 보완 방식 적용 제외'];
  if(!row.hits)return ['원본 유지','검사한 픽셀에서 양쪽 선 사이 한 칸 누락 신호 없음'];
  if(row.hits<2||row.max<3)return ['원본 유지','한 프레임만 감지되거나 프레임당 두 칸 이하'];
  if(['text','draw-word','blob-shadow','scorch','paint','cloud','smoke','flare'].includes(p.key))
    return ['원본 유지','문자·면·그림자·섬광의 농담과 소멸 유지'];
  if(['crackle','arc','trace','tracer','flare-rays','motes','snowflake'].includes(p.key))
    return ['원본 유지','가느다란 빛과 입자가 흩어지는 간격 유지'];
  if(['draw-leaf','leaves','draw-lid','draw-rock','stave','crater','puddle','bubbles','bubble','sphere','sprite'].includes(p.key))
    return ['원본 유지','작은 형체가 보이고 사라지는 동안의 질감 유지'];
  if(['plate','pool','floor','sheet','solid','body','column'].includes(p.key))
    return ['원본 유지','넓은 면의 투명도 변화를 유지'];
  if(['glitch','hologram','burning','frozen','poisoned','rage','haste','stunned','heal','soul-rise','shatter-death','disintegrate','slime'].includes(p.source.split('/')[1]))
    return ['원본 유지','인물과 배경이 섞인 픽셀이나 의도한 점멸 보존'];
  if(p.key==='line')return ['원본 유지','짧은 선과 잔광이 감쇠하는 동안의 원래 간격 유지'];
  if(p.id==='nature/vine-whip#ring')return ['원본 유지','보완 가능한 칸이 한 프레임에만 나타남'];
  if(p.id==='explosions/nuke#ring')return ['원본 유지','팽창하며 사라지는 대형 고리의 기존 농도 보존'];
  if(p.category==='ice')return ['원본 유지','서리와 얼음 가루가 지면에 맺히는 불규칙한 점무늬 유지'];
  if(p.category==='impacts'||p.category==='melee')
    return ['원본 유지','짧은 타격 순간에 고리가 갈라지고 흩어지는 순서 유지'];
  if(['projectiles','pickups','water','ui'].includes(p.category))
    return ['원본 유지','불연속적인 반사점과 얇은 잔광의 간격 유지'];
  if(['explosions/firework-rocket','explosions/implosion','holy/blessing','arcane/arcane-orb','arcane/time-stop','nature/spore-burst'].includes(p.source))
    return ['원본 유지','일부 점광의 작은 농도 차이만 있어 기존 표현 유지'];
  return ['후속 검토','여러 모양이 같은 재료에 섞여 있어 출력을 더 구분한 후 판단 · 원본 유지'];
}

// Crop both sides identically to the native color plane, leaving room for glow.
function preview(part,time){
  const pair=[false,true].map(enhanced=>{
    const row={id:part.id,hidden:false,delay:0};
    if(enhanced)row.quality={version:qualityVersion,strength:100};
    return createBundlePlayer({...newBundle(),timing:'original',layers:[row]}).render(time);
  });
  const [{w,h}]=pair;
  let l=w,r=0,t=h,b=0;
  for(let i=0;i<w*h;i++)if(pair[0].color[i]||pair[1].color[i]){
    const x=i%w,y=Math.floor(i/w);
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
  }
  l=Math.max(0,l-5);r=Math.min(w,r+5);t=Math.max(0,t-5);b=Math.min(h,b+5);
  const width=r-l,height=b-t;
  const images=pair.map(frame=>{
    const rgba=new Uint8ClampedArray(w*h*4),out=new Uint8ClampedArray(width*height*4);
    composite(frame,rgba,0x221710);
    for(let y=t;y<b;y++)out.set(rgba.subarray((y*w+l)*4,(y*w+r)*4),(y-t)*width*4);
    return 'data:image/png;base64,'+Buffer.from(encodePNG(width,height,out)).toString('base64');
  });
  assert.notEqual(images[0],images[1],part.id);
  return {images,width,height};
}

for(const p of materialCatalog){
  const row=gaps.get(p.id);
  assert.equal(row.frames,p.frames,p.id);
  const [state,reason]=decide(p,row),category=categories[p.category];
  counts[state]=(counts[state]??0)+1;
  const time=contours.get(p.id)?.frame??p.poster;
  csv.push([p.id,category,p.title,p.label,p.frames,row.hits,row.max,state,reason,qualityDescription(p.id)?time:'']);
  if(state==='이번 보완')review.push({id:p.id,title:p.title,label:p.label,category,reason,time,...preview(p,time)});
}
const quote=value=>'"'+String(value).replaceAll('"','""')+'"';
const data='\uFEFF'+csv.map(line=>line.map(quote).join(',')).join('\n')+'\n';
writeFileSync(dir+'/REVIEW.csv',data);
if(process.argv.includes('--record'))writeFileSync('docs/archive/quality/REVIEW.csv',data);
const template=readFileSync(new URL('./material-quality/contours.html',import.meta.url),'utf8');
copyFileSync(new URL('./material-quality/contours.js',import.meta.url),dir+'/contours.js');
writeFileSync(dir+'/index.html',template.replace('/*PREVIEWS*/',()=>JSON.stringify(review).replaceAll('<','\\u003c')));
console.log(counts);
