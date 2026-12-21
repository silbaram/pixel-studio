// Only the selection and camera belong here. Each scene reads its original study.
import {materialStudy,fireTrailViews} from './material-cases.js';
import {session} from './study-model.js';
import {references} from './fire-end-guide.js';
import {thirdEndingStudy} from '../../tools/material-research/fire-end-third.js';
import {volleyStudy} from '../../tools/material-research/fire-volley.js';
import {hearthStudy} from '../../tools/material-research/fire-hearth.js';
import {fireZones,floorReference,last as zoneLast} from '../../tools/material-research/fire-zones.js';
import {fireJet,last as jetLast} from '../../tools/material-research/fire-jet.js';
import {source} from '../../tools/material-research/combinations/forms.js';

export const groups=[
  ['구체와 비행',['orb','flight']],
  ['파이어볼 종료',['contact','drift','pull','cool']],
  ['불길과 폭발',['flame','burst','single','repeat']],
  ['지속하는 불',['camp','torch','floor','wall','jet']]
];

function ending(id,label,marks,extra,more=[]){
  const ref=references[id],rate=ref.volley?'&rate='+ref.rate:'';
  return {label,title:ref.title,status:'기준작',rule:ref.question,detail:extra,marks,
    links:[['상세 가이드','fire-end.html?view='+id+rate],
      ['이전 시안 비교','fire-end.html?view='+ref.compare+rate+(id==='cool'?'&reason=expire':'')],...more]};
}
export const examples={
  orb:{label:'불 구체',title:'빛의 띠와 휘는 불꽃',status:'두 표현 선호',
    rule:'왼쪽은 둥근 중심 둘레로 빛이 돌고, 오른쪽은 아랫면을 둥글게 유지하며 불끝만 엽니다.',
    detail:'5-4 원본과 불꽃형 2차를 모두 남깁니다. 충전용과 비행용으로 쓰임새를 고정하지 않았습니다.',
    marks:[[0,'시작'],[12,'열기'],[35,'반복 직전']],
    links:[['두 구체 비교','materials.html#fire'],['단독·비행 연구','orb.html?compare=original&mode=color']]},
  flight:{label:'비행과 잔상',title:'비행 잔상 2차',status:'기준작',
    rule:'불꽃은 머리 가까이에서 짧게 휘고, 잔상은 구체가 지나온 길에서 식습니다.',
    detail:'구체 뒤를 넓게 감싸고 끝으로 갈수록 가늘어집니다. 기준작은 잔상 2차입니다. 두 구체의 용도는 열어 둡니다.',
    links:[['1·2차 비교','materials.html?axis=trail2&orb=flow#fire'],
      ['원본과 1차','materials.html?axis=trail&orb=flow#fire'],['명중·만료·취소','fire-end.html?view=guide']]},
  contact:ending('contact','명중',[[35,'직전'],[36,'접촉'],[37,'정점'],[54,'불씨'],[72,'연기']],
    '흰 중심을 두 장 잇고, 접촉 다음 장에 가장 밝아집니다. 여기서는 단발용 폭발을 연결했습니다.',
    [['종료 세 가지','fire-end.html?view=guide']]),
  drift:ending('drift','만료',[[35,'직전'],[36,'만료'],[42,'감속'],[48,'남은 잔상']],
    '섬광 없이 남은 열만 마지막 속도를 물려받습니다. 12장 안에 둥근 윤곽이 풀리고 잔상은 제자리에서 식습니다.'),
  pull:ending('pull','취소',[[35,'직전'],[36,'수축 시작'],[38,'수축 끝'],[39,'소멸']],
    '비행을 즉시 멈춥니다. 오래된 끝부터 식히는 규칙보다 구체와 잔상의 동시 수축이 우선입니다.'),
  cool:ending('cool','잔상 소멸',[[35,'직전'],[36,'공급 중단'],[43,'냉각'],[51,'소멸']],
    '만료 장면입니다. 36번부터 구체의 잔열은 앞으로 나아가고, 잔상은 지나온 자리에서 15장 동안 식습니다. 명중은 11장, 취소는 3장입니다.'),
  flame:{label:'불길 단독',title:'새 불길과 불씨',status:'단독 선호',
    rule:'비대칭 갈래를 빠르게 벌리고 안쪽 결을 흘립니다. 틈이 열리면서 불끝부터 식습니다.',
    detail:'A-5에서 선호한 불길입니다. 연기와 가산광을 빼고 흰 중심과 불씨가 어떻게 남는지 확인합니다.',
    marks:[[2,'중심'],[7,'갈래'],[13,'갈라짐'],[19,'불씨']],
    links:[['불길 비교','study.html?axis=flame#fire'],['갈래','study.html?axis=flame-rim#fire'],['안쪽 결','study.html?axis=flame-flow#fire']]},
  burst:{label:'공중 폭발',title:'불길과 잔열의 연결',status:'조합 선호',
    rule:'불이 있던 곳에서 연기가 생깁니다. 안쪽에 온기가 남다가 불씨가 사그라지면 회갈색으로 식습니다.',
    detail:'A-5에서 선호한 60장 조합입니다. 파이어볼 명중에서는 이 조합에 충돌 순간의 흰 중심과 잔상을 연결합니다.',
    marks:[[2,'섬광'],[9,'팽창'],[18,'잔열'],[36,'연기']],
    links:[['잔열 전후','study.html?axis=cooling&delay=0&rise=14#fire'],['연기 연결','study.html?axis=combine#fire']]},
  single:ending('single','단발·강공격',[[36,'명중'],[54,'불씨'],[70,'연기'],[96,'소멸']],
    '한 번의 충격을 2초 동안 보여 줍니다. 같은 곳을 빠르게 다시 맞히면 남은 연기가 다음 탄을 가릴 수 있습니다.'),
  repeat:ending('repeat','연사용',[[36,'첫 명중'],[43,'중심 비움'],[46,'다음 명중'],[66,'네 번째 명중']],
    '초당 3발로 네 번 맞힙니다. 가로 틈을 수정한 개선판은 +7장부터 중심과 다음 탄 쪽을 비웁니다. 기존 24장 후보는 비교용입니다.',
    [['틈 수정 전후','fire-end.html?view=seams'],['초당 2발','fire-end.html?view=repeat&rate=2']]),
  camp:{label:'모닥불',title:'모닥불 2차 · 탑뷰 보완판',status:'기준작',
    rule:'넓은 밑동 앞에 숯을 남깁니다. 위에서 볼수록 불길과 불티가 낮아지고 지면의 범위가 드러납니다.',
    detail:'60°를 넘으면 숯을 따라 밑동이 둥글어지고 연기가 위로 퍼집니다. 소화 장면은 120번부터 불끝이 낮아지고 141번에 숯이 식습니다.',
    marks:[[0,'시작'],[45,'유지'],[53,'밑동'],[89,'반복 직전']],
    links:[['상세 가이드','fire-hearth.html?view=campGuide'],
      ['탑뷰 보완 전후','fire-hearth.html?view=campPlus&angle=90&mode=mono&frame=53'],
      ['소화 보완 전후','fire-hearth.html?view=campPlusEnd&angle=90&frame=138&backdrop=light'],
      ['파이어볼 대비','fire-hearth.html?view=contrast'],['시점·접지 1·2차','fire-hearth.html?view=camp2'],
      ['소화 1·2차','fire-hearth.html?view=campEnd&frame=130'],['밑동 폭','fire-hearth.html?view=width'],['원본 비교','fire-hearth.html?view=camp']]},
  torch:{label:'횃불',title:'움직이는 횃불 2차',status:'기준작',
    rule:'좁은 밑동이 발생점을 따라가고, 위쪽은 뒤로 휘었다가 멈추면 다시 섭니다.',
    detail:'120번부터 불끝이 낮아지고 밑동에 마지막 열이 남습니다. 불티와 연기는 분리 순간의 위치와 속도를 이어받습니다.',
    marks:[[30,'출발'],[57,'이동'],[84,'정지'],[120,'소화'],[130,'밑동'],[146,'연기']],
    links:[['상세 가이드','fire-hearth.html?view=guide'],['이동·소화 1·2차','fire-hearth.html?view=torch2'],['정지와 이동','fire-hearth.html?view=move'],['원본 비교','fire-hearth.html?view=torch']]},
  floor:{label:'불바닥',title:'불바닥 3차 · 불결 보완 2차',status:'기준작',
    rule:'위험 영역을 중심까지 태우고 숯 사이에서 밝은 결을 낮은 불끝 쪽으로 흘립니다.',
    detail:'3차 밝기 보완판에 명암과 형태 보완 2차를 적용한 45° 예시입니다. 30°에서는 겹침을 줄이고 55~75°에서는 표면의 밝기를 지킵니다. 90°는 이전과 같습니다.',
    marks:[[8,'점화'],[102,'안쪽 결'],[179,'유지 끝'],[180,'공급 중단'],[202,'잔열']],
    links:[['상세 가이드','fire-zones.html?view=floorGuide&angle=45'],['이전 밝기 보완','fire-zones.html?view=floorPlus&angle=45'],['불결 1차와 기준작','contrast.html?view=floor&step=second&angle=45&range=focus'],['탑뷰 비교','fire-zones.html?view=floorPlus&angle=90&frame=102']]},
  wall:{label:'화염 장벽',title:'화염 장벽 3차',status:'기준작',
    rule:'밑동을 한 줄로 잇고 높이가 다른 불끝을 옆으로 흘립니다. 끌 때는 위부터 내려앉습니다.',
    detail:'30° 예시입니다. 시점이 높아질수록 불길과 불티가 낮아집니다. 위에서 봐도 좁은 차단선의 두께와 그늘을 남깁니다.',
    marks:[[20,'확산'],[113,'양끝'],[180,'공급 중단'],[190,'불끝'],[202,'잔열']],
    links:[['상세 가이드','fire-zones.html?view=guide&angle=30'],['2·3차 비교','fire-zones.html?view=wall3&angle=30'],['면과 선 비교','fire-zones.html?view=standards&angle=90']]},
  jet:{label:'화염방사기',title:'화염방사기 2차',status:'기준작',
    rule:'분출구에서 좁고 밝게 출발해 부채꼴로 퍼집니다. 조준을 바꿔도 이미 나간 불길은 원래 방향으로 나아갑니다.',
    detail:'공급을 끄면 남은 열이 결을 따라 갈라지고 연기가 남습니다. 고정된 조준 경로를 재생하는 연구 예시입니다.',
    marks:[[6,'점화'],[120,'유지'],[239,'하향 전환'],[264,'공급 중단'],[278,'잔열'],[296,'연기']],
    links:[['상세 가이드','fire-jet.html?view=guide&segment=full'],['1·2차 비교','fire-jet.html?view=second&segment=full'],['원본과 1차','fire-jet.html?view=original&segment=full']]}
};

export function fireExample(id,seed,route='normal',phase='hold'){
  if(!Object.hasOwn(examples,id))throw RangeError('Unknown fire example');
  if(id==='orb'||id==='flight'){
    const study=materialStudy('fire',seed,id==='orb'?'orb':'trail2',route);
    if(id==='orb')return {length:study.length,read:n=>study.read(n)};
    if(route!=='normal'&&route!=='bend')throw RangeError('Invalid flight route');
    return {length:study.length,read:n=>[study.read(n,'trail2','flow','compare')[1]],
      marks:fireTrailViews[route].marks.map(([label,n])=>[n,label]),
      x:n=>study.point(n).x-213,y:n=>study.point(n).y-(route==='bend'?107:135)};
  }
  if(id==='flame'||id==='burst'){
    const study=session('fire',id==='flame'?'flame':'cooling','start',seed);
    return {length:study.len,read:n=>[study.read(n,'all').frames[1]]};
  }
  if(id==='torch'){
    const study=hearthStudy(seed,'guide');
    return {length:study.length,once:true,read:n=>study.read(n)};
  }
  if(id==='camp'){
    const once=phase==='end',view=once?'campGuideEnd':'campGuide';
    const study=hearthStudy(seed,view);
    return {length:study.length,once,view,read:(n,layer,angle=30)=>study.read(n,angle,layer),
      marks:once?[[0,'시작'],[90,'반복'],[120,'공급 중단'],[130,'밑동'],[138,'숯'],[141,'연기'],[175,'종료']]:examples.camp.marks};
  }
  if(id==='floor'||id==='wall'){
    const study=fireZones(seed);
    return {length:zoneLast+1,read:n=>[id==='floor'?study.read(n,45,floorReference,'all'):study.read(n,30,'wall3','all')]};
  }
  if(id==='jet'){
    const study=fireJet(seed);
    return {length:jetLast+1,read:n=>[study.read(n,'all','second')]};
  }
  const ref=references[id];
  if(ref.volley){
    const study=volleyStudy(seed,'normal','flow',ref.rate);
    const length=id==='repeat'?study.stop+study.starts.at(-1)+25:study.length;
    return {length,target:study.target,read:n=>[study.sample(n,ref.kinds[0],'all').frame]};
  }
  const study=thirdEndingStudy(seed);
  // Both cooling views use the same expiry timeline (middle panel in the detail guide).
  const reason=id==='cool'?'expire':ref.reasons[0];
  const length=id==='contact'?study.length:study.stop+17;
  const end=study.states.hit[study.stop].x;
  return {length,x:n=>study.states.hit[n].x-(end+source.x)/2,
    read:(n,layer='all')=>[reason==='cancel'?study.readThird(n,reason,'all'):study.readSecond(n,reason,id==='cool'?layer:'all')]};
}
