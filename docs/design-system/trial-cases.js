// Each choice changes one drawing input on the same native simulation.
export const materials={
  smoke:{name:'연막',length:150,peak:29,end:35,focus:[116,110],ranges:[
    ['팽창',41,83,67],['소멸',84,149,101],['생성',23,67,29],['잔연기',100,144,120]
  ]},
  ice:{name:'얼음 가시',length:90,peak:43,end:47,focus:[141,61],ranges:[
    ['성장',0,14,10],['파쇄',43,66,51],['정지·반사',15,36,30],['떨림',35,42,39],['수증기',55,88,67],['이전 판별',7,51,30]
  ]},
  strike:{name:'낙뢰',length:90,peak:23,end:25,focus:[121,121],ranges:[
    ['방전',14,44,26],['약화',39,72,56],['첫 접촉',12,32,23]
  ]}
};
export const seeds=[5,3,17,73];
export const fps=30;
const choice=(label,options)=>({label,options});
const share=[choice('그늘 50% 공유',{share:.5}),choice('그늘 100% 공유',{share:1})];
const hold=[choice('2장 유지',{hold:2}),choice('3장 유지',{hold:3})];
const tail=[choice('수축',{tail:'shrink'}),choice('분열',{tail:'split'})];
const cases=[];
function add(key,id,name,title,detail,rule,range,options){
  const material=materials[key];
  const p=material.peak;
  const timing=id==='peak'||id==='decay';
  const initial=timing?['정점 전후',p-8,p+12,id==='peak'?p+2:p+1]:material.ranges[range];
  const intervals={
    'smoke-shade':[29,116],'smoke-focus':[29,116],'smoke-tones':[29,116],'smoke-hold':[41,116],
    'smoke-alpha':[84,116],'smoke-fade':[84,116],'smoke-tail':[84,144],
    'ice-shade':[3,66],'ice-edge':[3,66],'ice-density':[3,40],'ice-anchor':[3,40],'ice-tail':[43,88],
    'strike-detail':[23,44],'strike-core':[23,44],'strike-hold':[15,67]
  };
  const [from,to]=intervals[key+'-'+id]??[p,p+1];
  // Some of the usual landmarks intentionally match the original (e.g.
  // the hit itself), or fall between two redraws. Start on a useful sample.
  const marks={
    'smoke-hold':{'팽창':64},'ice-anchor':{'성장':9,'이전 판별':39},
    'strike-hold':{'방전':20,'첫 접촉':20},'strike-core':{'방전':24,'첫 접촉':24}
  }[key+'-'+id];
  const ranges=[initial,...material.ranges.filter(r=>r!==initial&&!(id==='anchor'&&r[0]==='정지·반사'))]
    .map(([name,a,b,n])=>[name,a,b,timing?initial[3]:marks?.[name]??n])
    .filter(([,a,b,n])=>a<=n&&n<=b&&(timing||n>=from&&n<=to));
  ranges.push(['전체 수명',0,material.length-1,ranges[0][3]]);
  cases.push({key,id,slug:key+'-'+id,name,title,detail,rule,ranges,options,timing});
}
function flashes(key){
  const {peak,end}=materials[key];
  add(key,'peak','정점 길이','한 번의 타격이 얼마나 길게 느껴지나요?',
    '첫 정점의 빛을 한 장 또는 세 장 보여 줍니다. 명중과 최대 광량은 같고 세 장 뒤에는 원래 빛으로 돌아갑니다.','timing',0,[choice('정점 3장',{peak:3})]);
  add(key,'decay','감쇠 속도','짧게 터지는 힘과 뒤에 남는 동작을 보세요.',
    peak+'~'+end+'번의 전체 가산광을 같은 시작값과 끝값 사이에서 직선으로 줄입니다. 형태와 이후 재점등은 그대로입니다.','timing',0,[choice('선형 감쇠',{linear:true})]);
}
add('smoke','shade','큰 그늘','한 덩어리로 보이면서 연기의 깊이가 남나요?',
  '작은 구마다 반복되는 밝은 곡선을 보세요. 반경과 겹치는 순서를 유지하고 전체 구름의 빛 방향을 섞었습니다. 팽창과 소멸을 따로 확인하세요.','shade',0,share);
add('smoke','focus','명도 폭','밝은 윗면을 더 드러내면 깊이가 살아나나요?',
  '원본 다섯 색 중 가장 밝은 색만 올렸습니다. 어두운 쪽과 각 구의 음영은 같습니다. 불씨처럼 빛나는지도 보세요.','shade',0,
  [choice('초점 밝기 148',{focus:'#9b8fb3'}),choice('초점 밝기 168',{focus:'#afa3c7'})]);
add('smoke','tones','A/B 명도 단계','잔결을 살린 면과 넓게 묶은 면을 비교하세요.',
  'A/B 가설 중 색 단계만 비교합니다. 같은 가장 밝은 색과 어두운 색 사이에서 연기 몸체의 중간 단계를 묶었습니다.','shade',0,[choice('3단계로 묶기',{retro:true})]);
add('smoke','hold','그림 유지','퍼지는 형태가 안정적인가요, 끊겨 보이나요?',
  '큰 구름만 1·2·3장씩 유지합니다. 연막탄과 도화선, 잔연기, 섬광은 원래 시간에 움직입니다.','hold',0,hold);
add('smoke','alpha','투명도','구름이 옅어지는 속도가 자연스러운가요?',
  '84번부터 각 구의 소멸 투명도만 1·2·3장씩 유지합니다. 외곽과 이동, 실제로 사라지는 시점은 원본과 같습니다.','hold',1,
  [choice('알파 2장 유지',{alphaStep:2}),choice('알파 3장 유지',{alphaStep:3})]);
add('smoke','fade','본체 소멸','큰 구름이 풀릴 때도 연기의 부피가 남나요?',
  '84번부터 원래 옅어지는 곡선에 수축 또는 세 갈래로 갈라지는 모양을 더합니다. 구름의 이동·수명과 잔연기는 그대로입니다.','tail',1,
  [choice('수축',{fade:'shrink'}),choice('분열',{fade:'split'})]);
add('smoke','tail','잔연기','작은 원이 사라질 때도 연기처럼 보이나요?',
  '84번부터 잔연기 입자만 옅어짐·수축·분열로 구분했습니다. 큰 구름과 입자의 중심 궤적, 수명은 그대로입니다.','tail',3,tail);
flashes('smoke');
add('ice','shade','큰 그늘','면을 묶어도 성장과 파쇄가 정교하게 보이나요?',
  '뒤쪽 가시와 그 파편의 면에 무리 전체의 명암을 섞었습니다. 각진 끝과 능선, 반사, 반짝이는 유지합니다.','shade',0,share);
add('ice','edge','경계색','밝은 배경에서 가시 끝이 구분되나요?',
  '선 두께를 그대로 두고 어두운 선을 면의 중간색으로 바꿨습니다. 밝은 배경과 어두운 배경을 번갈아 보세요.','edge',2,[choice('같은 폭 · 중간색',{probe:'rimtone'})]);
add('ice','density','반짝이 밀도','어느 정도의 반짝이가 얼음처럼 보이나요?',
  '원본의 음수 나머지를 보정한 판과 표면의 고정된 점을 끈 판입니다. 움직이는 반사 띠는 유지했습니다.','white',2,
  [choice('음수 나머지 보정',{glitter:'positive'}),choice('고정된 점 끔',{glitter:'off'})]);
add('ice','anchor','무늬 고정','반짝이가 결정 표면 위에서 미끄러져 보이나요?',
  '같은 점 생성 규칙으로 성장 높이와 떨림을 따라가게 했습니다. 면을 따라 좌표가 바뀌므로 실제 점 개수는 장면마다 달라집니다.','hold',3,[choice('결정에 고정',{anchor:true})]);
add('ice','tail','수증기','깨진 얼음의 흔적이 마지막까지 읽히나요?',
  '파쇄부터 수증기 원의 모양만 바꿉니다. 파편과 서리, 입자의 중심 궤적과 수명은 같습니다.','tail',4,tail);
flashes('ice');
add('strike','detail','A/B 작은 결','가는 굴곡을 줄여도 방전의 힘이 남나요?',
  '줄기의 큰 꺾임·양 끝·분기점을 고정하고 그 사이의 작은 꺾임만 펴 봅니다. 가산광과 지면은 유지합니다.','shape',0,
  [choice('잔꺾임 절반',{soften:.5}),choice('잔꺾임 펴기',{soften:1})]);
add('strike','core','흰 중심','가장 밝은 줄기가 주변의 결을 덮나요?',
  '흰 심 반경만 줄이거나 키웁니다. 23번은 몸통도 흰색이라 차이가 가려집니다. 24번에서 번짐 안의 선을 보세요.','white',0,
  [choice('반경 ⅔배',{core:.8}),choice('반경 4/3배',{core:1.6})]);
add('strike','hold','그림 유지','접촉 전후의 도트가 안정적으로 이어지나요?',
  '다가오는 줄기와 식어 가는 줄기를 1·2·3장씩 유지합니다. 첫 접촉부터 마지막 재방전까지와 모든 빛은 정속입니다.','hold',1,hold);
flashes('strike');
export const trials=cases;
export function trialFor(slug){return trials.find(t=>t.slug===slug)??trials[0]}
