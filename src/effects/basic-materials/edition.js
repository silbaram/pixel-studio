// The name under which a layer keeps the redrawn basic material, and what the Studio says about it. No drawing is loaded from here.
// A layer without the name keeps the drawing it was saved with; a new one starts with it, see ../material-parts/defaults.js.
export const REDRAWN='a-form';
const LABEL='다시 그린 그림';
// What a new layer starts with where the old default would leave out a part of the drawing.
const starts={body:{glow:.5},trail:{glow:.5},shards:{glow:.5}};
export const startOptions=role=>starts[role]??{};

const words={
  '에너지 구체':'겉면이 끓는 공 가운데를 한쪽으로 치우친 흰 심이 달구고, 굵기가 다른 초승달 셋이 앞뒤로 돕니다.',
  '얼음 결정':'결정이 긴 축으로 흔들리며 면마다 빛을 다르게 받고, 반짝임이 뿌리에서 끝으로 지나갑니다.',
  '별의 핵':'빛의 방향을 지키는 모난 별 뒤로 가는 별이 반대로 돌고, 둘레에서 작은 빛이 켜졌다 꺼집니다.',
  '불꽃 꼬리':'머리는 둥글고 뜨겁고, 뒤로 갈수록 갈래가 찢기며 검붉게 식습니다. 떨어진 불티가 아래로 처집니다.',
  '혜성 입자':'머리가 밝은 큰 조각 몇 개와 가는 조각 여럿이 저마다 다른 빠르기로 뒤처집니다.',
  '나선 리본':'앞에 오는 리본은 넓고 밝고, 뒤로 도는 리본은 좁고 어두워 꼬인 순서가 보입니다.',
  '빛무리':'빛이 테두리 없이 번지고 가운데에는 오목한 별이 남습니다. 작은 반짝임은 차례로 켜집니다.',
  '별빛 광선':'긴 빛살 넷과 짧은 빛살 넷이 번갈아 뻗고 끝으로 갈수록 가늘어집니다.',
  '고리 광채':'한쪽이 두꺼운 고리의 무게와 반짝임이 고리를 따라 돌아갑니다.',
  '이중 고리':'첫 고리가 뜨겁고 두껍게 튀어 나가 느려지고, 늦은 둘째 고리와 함께 한쪽부터 끊어집니다.',
  '육각 파동':'변마다 밝기가 다른 육각 테두리가 변 가운데부터 열리고 모서리의 빛이 끝까지 남습니다.',
  '회전 파동':'앞이 두껍고 뒤가 가는 칼날 넷이 서로를 쫓고, 안쪽 날은 반대로 돕니다.',
  '불꽃 줄기':'무거운 불똥은 굵고 오래 타고 가벼운 불똥은 먼저 꺼집니다. 지나온 휜 길이 식으며 남습니다.',
  '얼음 파편':'두께가 있는 조각이 뒤집히며 날아가고, 사라지기 전에 부스러기로 깨집니다.',
  '별가루':'크기가 다른 별이 날아가는 동안 차례로 밝아졌다가 하나씩 꺼집니다.',
  '뭉게연기':'크고 작은 머리가 말리며 솟고, 큰 덩이에서 작은 연기가 떨어져 나와 한쪽부터 찢어집니다.',
  '서리 안개':'낮고 넓은 안개 층이 서로 미끄러지고, 마루에 서리가 반짝입니다.',
  '마력 소용돌이':'비스듬히 본 소용돌이의 줄기가 가운데로 감기고, 바깥 끝부터 가루로 풀립니다.',
  '전체 고리':'바닥에 누운 띠가 앞쪽에서 두껍고 안쪽에 결을 끌며, 한쪽부터 끊어집니다.',
  '앞쪽 절반':'전체 고리에서 앞쪽만 그립니다. 뒤쪽 절반과 겹치면 전체 고리와 같습니다.',
  '뒤쪽 절반':'전체 고리에서 뒤쪽만 그립니다. 앞쪽 절반과 겹치면 전체 고리와 같습니다.',
  '직선':'흰 심을 따라 힘이 뭉쳐 달리고 겉에서 실이 풀립니다. 끝날 때는 흐려지지 않고 가늘어지다 끊어집니다.',
  '곡선':'휜 길을 따라 힘이 뭉쳐 달리고 겉에서 실이 풀립니다. 끝날 때는 가늘어지다 끊어집니다.',
  '나선':'앞 갈래는 밝고 뒤 갈래는 어두워 감긴 순서가 보이고, 끝날 때는 가늘어지다 끊어집니다.',
  fireball:'끓는 불덩이와 찢긴 꼬리, 꼬리 끝의 작은 연기를 한 불길로 그립니다.',
  flash:'흰빛이 두 장만 번쩍인 뒤 길이가 다른 빛살이 뿌리에서 떨어지고 고리가 한쪽부터 끊어집니다.',
  embers:'무거운 불티는 멀리 날아 떨어지고 가벼운 불티는 곧 느려져 떠오릅니다. 식을수록 검붉어지며 깜빡입니다.',
  smoke:'크고 작은 연기 머리가 겹쳐 부풀고, 흐려지는 대신 한쪽부터 찢어집니다.'
};
const cache=new Map();
/** The redrawn version of one shape, or of a piece by its name. Without a shape it says only what holds for all of them. */
export function redrawnOf(shape){
  let one=cache.get(shape);
  if(!one)cache.set(shape,one=Object.freeze(shape==='지면 연막'?{id:REDRAWN,label:'기준작 그림',hint:'확정한 지면 연막과 같은 그림입니다. 원본과 다르지 않습니다.'}:
    {id:REDRAWN,label:LABEL,hint:(words[shape]?words[shape]+' ':'')+'색, 크기, 길이와 조절값은 원본과 같습니다.'}));
  return one;
}
export const redrawnShapes=Object.freeze(Object.keys(words));
