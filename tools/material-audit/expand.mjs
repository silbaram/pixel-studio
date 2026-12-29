import {boltCalls} from '../../src/effects/material-parts/held-arcs.js';
import {restCalls,restLine} from '../../src/effects/material-parts/short-arcs.js';
import {iceCalls} from '../../src/effects/material-parts/ice-chips.js';
import {airCalls} from '../../src/effects/material-parts/ice-air.js';
import {waterCalls} from '../../src/effects/material-parts/water-forms.js';
import {windCalls} from '../../src/effects/material-parts/wind-forms.js';
import {earthCalls} from '../../src/effects/material-parts/earth-forms.js';
import {energyCalls} from '../../src/effects/material-parts/energy-forms.js';
import {magicCalls} from '../../src/effects/material-parts/magic-forms.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {posix} from 'node:path';
import {inventory,root,commit} from './survey.mjs';
import {splits} from './split-spec.mjs';

// Only calls in the pinned modules whose first argument is their painter.
// Helpers take precedence over generic geometry (an ember can contain a glow).
export const groups={
  body:'firePuff 불꽃덩이|flameBlade 불꽃날|tongue 불길|lick 혓불|ghostTongue 영혼 불꽃|flameTongue 화염 갈래|body 본체|spear 창|core 중심부|drawBarrel 통 본체|dome 반구|orb 구체|sphere 구체 본체|heart 심장|blade 칼날|head 머리|vortex 소용돌이|pod 몸통|shield 방패|candle 양초|jet 분사|bowl 화로|log 장작|stand 받침|coals 숯불|column 기둥|drawSkull 해골|skull 두개골|flame 화염|drawBell 몸체|drawTentacle 촉수|drawArms 팔',
  trail:'ribbon 리본 궤적|tail 꼬리|smear 번짐|streaks 속도선|lines 선 무리|trail 궤적|trails 궤적 무리|trace 자취|slash 베기|drawSlash 베기 흔적|strokeArc 곡선 궤적|tracer 광선 궤적|speedLines 집중선|spiral 나선',
  light:'glow 발광|rays 선형 광원|aura 고리 광원|glowAlong 궤적광|glint 반사광|flare 섬광|flash 순간광|halo 후광|floorLight 바닥광|pool 빛 웅덩이|flareRays 방사광|lights.draw 광원|blazes.drawBack 불씨 광원|eyeFire 눈 불꽃',
  particle:'pixels 픽셀 무늬|spark 불티|ember 잔불|mote 빛 알갱이|motes 부유 입자|sparkle 반짝임|star 별|longStar 긴 별빛|drop 물방울|bubble 거품|bubbles 거품 무리|snowflake 눈 결정|particles 입자|specks 미세 입자|petal 꽃잎|drawLeaf 잎|leaves 잎 무리|sim-spark 불꽃 입자|sim-mote 부유 광점|sim-streak 빛줄기 입자|sim-flake 조각 입자|sim-star 별 입자|sim-ember 잔불 입자|sim-fire 화염 입자|sim-brand 불붙은 조각|sim-dust 먼지 입자|sim-grit 모래 입자',
  fragment:'rock 돌 조각|drawShard 결정 조각|bits.draw 파편|debris 파편 무리|drawRock 암석|chip 부스러기|splinter 뾰족한 파편|splinters 갈라진 파편|stave 나무 조각|drawLid 뚜껑',
  wave:'ring 고리|rings 파문|floorRing 지면 고리|ringFast 확산 고리|hoop 원형 띠|ringAt 고리 파동|crown 물보라|splat 튀는 자국|wave 파동|surface 수면',
  smoke:'smokePuff 연기 뭉치|puff 연무|mist 안개|cloud 구름|haze 아지랑이|billow 피어나는 연기|plumes 연기 기둥|sim-smoke 연기 입자|sim-vapour 수증기 입자',
  line:'line 선과 광선|crackle 방전|ray 광선|cracks 균열|stroke 선 자국|arc 호|rayshape 방사선|laser 레이저|lattice 격자',
  shape:'shape 도형|solid 원과 타원|paint 면 채색|sprite 픽셀 도안|sigil 문양|scorch 그을음|shadow 그림자|blobShadow 바닥 그림자|crater 패인 땅|floor 바닥|ground 지면|sky 하늘|veil 장막|puddle 물웅덩이|icon 아이콘|starburst 별 모양|diamond 마름모|cross 십자|seal 인장|drawCoil 코일|drawTorus 원환|dial 눈금판|coin 동전|medal 메달|plate 판|pedestal 받침대|plinth 기단|bank 둔덕|foam 포말|text 글자|drawWord 문자 도안|sheets 막|sheet 면|swirl 회전 무늬'
};
const primitive=new Set(['pixels','glow','rays','aura','line','ring','solid','paint','shape','sprite','text']);
export const labels={
  'plane-color':{label:'색상과 투명도',role:'shape'},
  'plane-light':{label:'가산 발광',role:'light'},
  ink:{label:'타격 잉크',role:'line'},paper:{label:'타격 배경',role:'shape'}
};
const helpers=new Map();
for(const [role,entries] of Object.entries(groups))for(const entry of entries.split('|')){
  const [name,...words]=entry.split(' ');
  const key=name.replaceAll('.','-').replace(/[A-Z]/g,m=>'-'+m.toLowerCase());
  labels[key]={role,label:words.join(' ')};
  if(!primitive.has(key)&&!key.startsWith('sim-')||name==='ring')helpers.set(name,key);
}
const titles=new Map();
let category;
for(const row of readFileSync(new URL('candidates.txt',import.meta.url),'utf8').trim().split(/\r?\n/)){
  if(row.startsWith('[')){category=row.slice(1,-1);continue;}
  const [slug,title]=row.split('|');
  titles.set(category+'/'+slug,title);
}
// The puffs at the end of the jet are drawn with the same helper as its drops and what the
// nozzle spits out. Their loop is offered as a whole, so a version can tell them apart.
const offers={'fire/flamethrower':['  for (const [u, x, y, q, k] of fire) firePuff(p,','  if (!fire.length || !_offer(p, "fire-puff", "tip", fire, H)) ']};
// Five effects of lightning strike a bolt that a version draws in its own way. It is offered
// with the bolt the original has just made, because making it moves the dice on.
function offerBolt(line,[strike,more]){
  const at=line.indexOf(strike);
  if(at<0)return line;
  const [,bolt,rest]=/^stroke\(p, (.+), ((?:k|BK\[ba\]), C, .+)\);$/.exec(strike);
  return line.slice(0,at)+'{ const _bolt = '+bolt+'; if (!_offer(p, "stroke", "bolt", _bolt, '+rest+', '+more+')) stroke(p, _bolt, '+rest+'); }'+line.slice(at+strike.length);
}
// The small currents of five electric effects are offered in the same way, line by line, and
// so are the splinters, the pieces and the snow of five of ice.
const smallCalls={...restCalls,...iceCalls};
// The shattered block has a second one, for the edges of its pieces, and so has the blizzard, for
// its bands. Four effects of water, two more of wind, five of earth, five of
// magic and four of energy have theirs for each layer.
const callsOf=id=>[smallCalls[id],...Object.entries({...airCalls,...waterCalls,...windCalls,...earthCalls,...magicCalls,...energyCalls}).filter(([part])=>part.startsWith(id+'#')).map(([,call])=>call)].filter(Boolean);
const offerRest=(source,line)=>callsOf(source).reduce((line,call)=>restLine(source,line,'_offer(p, "'+call[0]+'", "'+call[1]+'", ',{[source]:call})??line,line);
const target=new URL('../../src/effects/material-parts/generated/expanded.js',import.meta.url);
export function expand({check=false}={}){
  const libraries=new Map(),chunks=[];
  const audited=readFileSync(new URL('../../docs/material-audit/data.js',import.meta.url),'utf8');
  const hashes=new Map(JSON.parse(audited.slice(audited.indexOf(' = ')+3).trim().slice(0,-1)).effects.map(s=>[s.id,s.sha256]));
  for(const item of inventory()){
    if(splits.some(s=>s.id===item.id))continue;
    const {id,sourcePath,sha256,mode}=item;
    const title=titles.get(id);
    if(!title||hashes.get(id)!==sha256)throw Error('Review material source '+id);
    const lines={},children={};
    const direct=['weather','transitions'].includes(item.category),[loop,offered]=offers[id]??[],bolt=boltCalls[id],rest=callsOf(id).reduce((n,[,,lines])=>n+lines.length,0);
    let taken=0,struck=0,left=0;
    const text=readFileSync(new URL(sourcePath,root),'utf8').split('\n').map((line,i)=>{
      const imported=/^import (.+) from "(.+)";/.exec(line);
      if(imported){
        const [,what,rel]=imported;
        const path=posix.join(posix.dirname(sourcePath),rel);
        if(!libraries.has(path))libraries.set(path,'_dep'+libraries.size);
        const dep=libraries.get(path);
        if(what.startsWith('* as ')){
          const name=what.slice(5),source=path.slice(7,-3);
          children[name]=source;
          return 'const '+name+'='+dep+';';
        }
        const names=what.replaceAll(' as ',': ').replace(/\bParticles\b/g,'Particles: _nativeParticles').replace(/\bchain\b/g,'chain: _nativeChain');
        return 'const '+names+'='+dep+';';
      }
      if(line.trim().startsWith('//'))return line;
      if(id==='impacts/impact-frame'&&line.includes('return v === 1 ? ink')){
        lines.ink=lines.paper=[i+1];
        return '        return v === 1 && o.show("ink","front") ? ink : v === 2 && o.show("paper","front") ? (f < 4 ? paper : PAPER) : 0;';
      }
      if(direct)return line.replace(/^export /,'');
      if(loop&&line.startsWith(loop)){
        taken++;
        line=offered+line.trimStart();
      }
      if(bolt){
        const own=offerBolt(line,bolt);
        if(own!==line)struck++;
        line=own;
      }
      if(rest){
        const own=offerRest(id,line);
        if(own!==line)left++;
        line=own;
      }
      if(mode==='chain'&&line.includes('fx: ')){
        line=line.replace(/\bfx: (\w+)(?=[, }])/g,(match,name)=>{
          if(!children[name])return match;
          const key='cue-'+children[name].split('/')[1];
          labels[key]={label:titles.get(children[name]),role:'body'};
          (lines[key]??=[]).push(i+1);
          return match+', part: "'+key+'"';
        });
      }
      return line.replace(/^export /,'').replace(/(?<![\w.])([\w.]+)\(p(?=[,)])/g,(found,name,offset)=>{
        const key=helpers.get(name);
        if(!key||line.slice(0,offset).endsWith('function ')||line.slice(offset).match(/^[\w.]+\(p[^()]*\)\s*\{/))return found;
        (lines[key]??=[]).push(i+1);
        return name+'(_pass(p,"'+key+'")';
      });
    }).join('\n');
    if(loop&&taken!==1||bolt&&struck!==1||left!==rest)throw Error('Review what is offered in '+id);
    const vars=mode==='chain'||id==='impacts/impact-frame'?'{meta,create}':(direct?'_planes':'_passes')+'({meta,'+(mode==='simulation'?'create':'draw'+(/\bfunction drawBack\(/.test(text)?',drawBack':''))+'})';
    chunks.push('  (()=>{\n'+text+'\nreturn {...'+vars+',source:'+JSON.stringify({id,title,sha256,mode,lines})+'};\n  })()');
  }
  const content='// Generated by npm run extract:materials. MIT (c) 2026 Patch and Hugo Duprez. See upstream/LICENSE and upstream/NOTICE.md.\n'+
    'import {LayerParticles as Particles,cueChain as chain,offer as _offer,pass as _pass,passes as _passes,planes as _planes} from "../passes.js";\n'+
    [...libraries].map(([path,name])=>'import * as '+name+' from "../../../../upstream/'+path+'";').join('\n')+
    '\nexport const expanded=[\n'+chunks.join(',\n')+'\n];\nexport const revision="'+commit+'";\n';
  if(check){
    if(readFileSync(target,'utf8')!==content)throw Error('Regenerate expanded modules');
  }else writeFileSync(target,content);
}
