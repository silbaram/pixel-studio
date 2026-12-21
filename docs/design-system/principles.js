// The rule is portable. The two observations are specific to the native
// lightning strike. Never use the frame numbers or pixel counts as targets.
export const principles=[
  {
    id:'form',name:'형태와 세부',title:'작은 결을 가려도 흐름이 보이나?',
    rule:'본체의 시작점과 진행 방향을 잡는다. 붙어 있는 결은 본체를 따라가고 떨어지는 조각은 그 순간의 속도를 이어받는다.',
    evidence:'줄기만 남겨도 지면을 향한 굴곡이 이어진다. 작은 가지는 본줄기에서 갈라지고 끝으로 갈수록 가늘어진다.',
    review:'실제 크기와 정속에서 큰 외곽과 움직임을 먼저 본다. 내부의 명암과 결이 앞뒤 가림이나 방향을 더 잘 보여 주는지 비교한다.',
    samples:[['all',23],['channel',23]],focus:'channel'
  },
  {
    id:'light',name:'색과 빛',title:'어디가 빛나고 어디가 가려지나?',
    rule:'빛을 내는 곳과 빛을 받는 면을 나눠 본다. 색으로 앞뒤와 그늘을 정하고 빛이 번지는 범위를 따로 조절한다.',
    evidence:'24번과 26번은 줄기의 색과 불투명도가 모두 같다. ‘빛만’을 누르면 26번에서 번짐이 강해진다.',
    review:'가산광이 없으면 밝은 면과 가려진 면을 비교한다. 빛을 더했을 때 경계가 뭉개지면 광원의 반경과 세기를 확인한다.',
    samples:[['channel',24],['channel',26]],focus:'channel'
  },
  {
    id:'energy',name:'강약과 변화',title:'강한 순간과 약한 순간은 어떻게 다른가?',
    rule:'밝기만 달라지는 구간과 형태까지 변하는 구간을 구분한다. 힘이 약해질 때 무엇이 먼저 사라지고 무엇이 남는지 정한다.',
    evidence:'25번에는 가는 가지와 흰 중심이 사라진다. 전류가 지나간 푸른 길은 끊기지 않는다.',
    review:'강한 순간과 약한 순간을 비교한다. 빛이 일정해도 움직이는 속도나 폭, 뭉치고 흩어지는 정도가 달라지는지 살핀다.',
    samples:[['channel',23],['channel',25]],focus:'channel'
  },
  {
    id:'response',name:'주변 반응',title:'반응은 언제 어디서 시작되나?',
    rule:'충돌이 있는 효과는 접촉 지점과 시점을 공유한다. 그 자리에서 빛과 파편이 각자의 속도로 퍼진다.',
    evidence:'재방전 직전, 지면에는 첫 타격이 만든 균열이 남아 있다. 다음 전류도 그 길을 따라 흐른다.',
    review:'예고와 충돌을 구분하고 접촉 전후를 본다. 접촉이 없는 효과는 주변의 빛이나 입자가 본체의 이동을 따르는지 살핀다.',
    samples:[['all',30],['ground',30]],focus:'ground'
  },
  {
    id:'decay',name:'소멸과 여운',title:'무엇이 먼저 사라지고 무엇이 남나?',
    rule:'무엇이 먼저 식고 무엇이 남는지 정한다. 남은 부분은 자신이 생긴 위치와 움직임을 이어 간다.',
    evidence:'마지막 방전 뒤에 줄기는 구간마다 끊어진다. 72번에는 지면의 그을음과 작은 입자만 남는다.',
    review:'한 번 재생하면 종료 후 색과 빛이 모두 비는지 본다. 반복 효과는 주기가 바뀔 때 밝기와 이동 방향이 튀는지 확인한다.',
    samples:[['all',45],['all',72]],focus:'particles'
  }
];

// Count changes at source resolution. RGB in the light plane occupies the
// low three bytes. Count the colour plane with its alpha intact.
export function comparePlanes(a,b){
  if(a.w!==b.w||a.h!==b.h||a.ox!==b.ox||a.oy!==b.oy)
    throw RangeError('Compare frames at the same size and origin');
  let color=0,light=0,coverage=0;
  for(let i=0;i<a.color.length;i++){
    if(a.color[i]!==b.color[i])color++;
    if((a.light[i]^b.light[i])&0xffffff)light++;
    if((a.color[i]>>>24)!==(b.color[i]>>>24))coverage++;
  }
  return {color,light,coverage};
}
