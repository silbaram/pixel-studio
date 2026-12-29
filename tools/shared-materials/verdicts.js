// What was found when the confirmed drawing of each finished effect was laid beside the common materials: read, not drawn.
// survey.mjs puts these lines together with what it counts by itself and writes docs/SHARED-SURVEY.md and docs/SHARED-SURVEY.csv.
//
//   effect | verdict | what of it is no material yet, by the names in NEXT | common materials (and part-ring) that already do a part of it | what stays its own
//
//   적용   a shared material is back in the confirmed drawing and every cell is the same (recompose.mjs)
//   재사용 the common materials there are can take a role of it. Told from its parts and its text, not from a picture.
//   후보   it holds something that others hold too and that no common material does yet
//   전용   its shape is its own: a figure, a thing, a screen, a background
//   확인   something of it looks alike by name, but the drawings differ or the role is not clear. To be looked at before anything is taken out.
export const VERDICTS={적용:'공용 재료를 다시 끼운 효과',재사용:'기존 공용 재료로 역할 일부를 맡을 수 있는 효과',후보:'새 공용 재료가 나올 효과',전용:'전용으로 둘 효과',확인:'더 확인할 효과'};
/** What stands in three finished effects or more and is no material yet, in the order it is best taken: {name, overlap, same, near, do, effects}. Found by leaving out every particle, every kind of debris and every
 *  function that paints, one at a time, in all the effects that are laid together from layers. The last of them, the ball of fire with the dark rim, was taken in batch 24: what is left is in the lists below. */
export const NEXT=[];
/** And what is a material already, in effects that it was not yet laid into: [the material, what of it, the effects]. The last thirteen rows of it are USE_PIECES now. */
export const UNTRIED=[];
/** The pieces that were laid beside the materials there were, batch by batch: [piece, what became of it, why, drawings it is in]. The last is counted
 *  where it can be: see `form`, `uses` and `batch` in recompose.mjs. */
export const PIECES=[
  ['바늘빛','신규','끝이 뾰족한 빛살은 공용 재료에 없었습니다. 칸을 채우는 방식은 셋으로 갈렸지만 뿌리에서 끝까지 가늘어지는 식은 하나로 모였습니다.','바늘빛'],
  ['굵은 반짝임 · 화면 전환','신규','여덟 갈래에 굵기가 있고 도는 반짝임입니다. 여덟 그림의 코드가 글자까지 같았습니다.','굵은 반짝임'],
  ['굵은 반짝임 · 아이템','기존 재료의 모양','네 갈래를 세 단계 색으로 채운 별입니다. 「별빛」의 「속이 찬 별」로 넣었습니다.','속이 찬 별'],
  ['네모 별','기존 재료의 모양','「별빛」과 같은 네 갈래이고 색이 두 단계입니다. 「별빛」의 「네모 별」로 넣었습니다.','네모 별'],
  ['빛줄기 꼬리','기존 재료의 조절','「꼬리 끄는 빛」의 선과 같은 식이고 길이만 다릅니다. 「꼬리 길이」로 넣었습니다.','꼬리 끄는 빛'],
  ['베기 끝의 어두운 테','기존 재료의 조절','바늘 둘레에 두르던 한 칸짜리 선입니다. 모든 빛의 「어두운 테」로 넣었습니다.',['melee/dagger-flurry','melee/scythe-reap','melee/whip-crack']],
  ['별똥별의 머리와 꼬리, 착지 빛살','전용','머리는 네 꼭짓점의 곡면이고 꼬리는 결을 따라 해집니다. 같은 식을 쓰는 다른 그림이 없습니다.',['arcane/star-fall']],
  ['점멸 등장의 세로로 서는 빛','전용','이름은 바늘이지만 세로 타원입니다. 뾰족한 빛살과 식이 다릅니다.',['arcane/blink-in']]
];
/** The same for the third batch, the water. */
export const WATER_PIECES=[
  ['튀는 물방울','신규','지나온 쪽으로 늘어나고 뒤가 오므라드는 방울입니다. 다섯 그림이 같은 모양을 저마다 셈했습니다. 두 칸짜리 잔방울은 세 그림이 같아 함께 넣었습니다.','물방울'],
  ['물 위에 눕는 물결','신규','끊어진 선과, 골이 뒤따르는 물결 두 가지였습니다. 한 재료의 「물결 모양」으로 넣었습니다.','파문'],
  ['둥글게 서는 물막','신규','타원 위에 물기둥을 촘촘히 세워 끝을 뾰족하게 만드는 식이 같았습니다. 높이와 기울기만 저마다 다릅니다.','물 왕관'],
  ['솟는 물줄기','신규','넓은 밑동에서 위로 가늘어지는 기둥을 한 줄씩 채우는 식이 같았습니다.','물기둥'],
  ['물 위의 거품 막','신규','바깥으로 흐르는 결의 가운데만 남겨 그물을 만드는 식이 같았습니다.','포말 그물'],
  ['둥근 거품','신규','한 칸짜리 테 안에 물이 비치는 원입니다. 걸쭉한 액체의 거품은 「거품 모양」으로 넣었습니다.','맑은 거품'],
  ['물거품의 기운 거품','뒤 묶음에서 바꿔 끼움','기울기와 속이 빈 아랫면이 한 식에 들어 있어 전용으로 두었습니다. 남은 물 묶음에서 그 둘이 없는 거품과 네 칸 거품을 바꿔 끼웠습니다.',['water/bubbles']],
  ['목이 끊기는 방울','전용','맺힌 방울과 떨어질 방울을 한 덩어리로 녹여 붙이는 식입니다. 이 그림에만 있습니다.',['water/drip']],
  ['분수의 포물선 물줄기','전용','분수대에 맞춘 궤도와 붙어 있습니다.',['water/fountain']],
  ['부푼 포말 덩어리','뒤 묶음에서 바꿔 끼움','높낮이가 있는 덩어리로 그렸고, 물마루와 바위에 맞닿은 자리가 저마다 달라 전용으로 두었습니다. 깎은 먼지 묶음에서 덩이를 깎는 붓이 같음을 확인해 「깎은 먼지」로 바꿔 끼웠습니다. 놓이는 자리는 그대로 전용입니다.',['water/geyser','water/waterfall']],
  ['물 분사와 파도의 물줄기','뒤 묶음에서 바꿔 끼움','조각을 겹친 그림이고, 다시 그린 물줄기와 파도 본체를 카드에서 이미 고를 수 있습니다. 남은 물 묶음에서 튀는 구슬과 물결, 눈송이 붓을 바꿔 끼웠습니다.',['water/water-jet','water/wave-crash']],
  ['안으로 감기는 물살과 거품','전용','물살의 소용돌이 좌표로 그립니다. 바깥으로 퍼지는 포말과 방향도 식도 다릅니다.',['water/whirlpool']]
];
/** And for the fourth, electricity. */
export const VOLT_PIECES=[
  ['굵은 번개 줄기','신규','꺾인 길 위에 흰 심과 색 테를 겹쳐 놓는 식이 같았습니다. 길은 마디를 반씩 꺾어 만들고, 굵기와 색은 저마다 다릅니다.','번개 줄기'],
  ['맞은 자리에 남아 튀는 전류','신규','굵은 줄기와 같은 길을 쓰지만 짧고, 몇 장 만에 식어 다른 자리에서 다시 튑니다. 따로 쓰는 일이 많아 재료를 나누었습니다.','잔전류'],
  ['겉을 타고 옮겨 가는 전류','신규','겉에서 떴다가 다시 붙는 활 모양이 같았습니다. 둥근 핵과 사람의 윤곽은 저마다의 것입니다.','감싸는 전류'],
  ['유리구 안을 더듬는 길과 닿는 발','전용','유리 안쪽 면을 따라 깊이가 있는 길입니다. 달아오른 빛을 칠하는 붓만 함께 씁니다. 움직임은 「더듬으며 뻗음」으로 옮겼습니다.',['lightning/plasma-ball']],
  ['분노의 갈라지는 바닥 금','전용','꺾이는 식은 번개와 같지만 빛나는 줄기가 아니라 파인 금입니다. 다시 끼운 수에 넣지 않았습니다.',['status/rage']],
  ['파동 고리','기존 조각','천둥 파동과 플라스마 폭발의 고리는 조각으로 이미 「파동」 카드에 있습니다. 전류와 다른 식이라 새로 떼지 않았습니다.',['lightning/thunderclap','explosions/plasma-explosion']]
];
/** And for the fifth, ice. */
export const ICE_PIECES=[
  ['깨져 나온 조각','신규','납작한 판이 돌며 폭이 줄고, 빛을 받는 모서리만 밝아집니다. 네 그림의 셈이 같았습니다. 「각진 돌」은 두께가 있는 덩이라 식이 다릅니다.','얼음 조각'],
  ['잔 부스러기','신규','끝이 흰 바늘과 두 면의 마름모 두 가지였습니다. 한 재료의 「부스러기 모양」으로 넣었습니다.','얼음 부스러기'],
  ['솟는 날','신규','등날을 사이에 두고 받는 면과 깊은 면으로 나뉘며 끝으로 가늘어지는 식이 같았습니다. 턱이 진 칼날과 깎인 결정은 「얼음 날 모양」입니다.','솟는 얼음'],
  ['눈결정','신규','여섯 갈래에 곁가지가 붙는 식이 같았습니다. 두께가 있는 판과 가는 가지는 「결정 모양」입니다.','눈결정'],
  ['얼음 속을 달리는 금','신규','비틀거리며 뻗다가 갈라지고, 때린 자리에서부터 드러나는 식이 같았습니다. 전류처럼 빛나거나 튀지 않습니다.','얼음 금'],
  ['바닥에 돋는 서리','신규','바닥 한 칸마다 위로 돋는 서릿발과 아래로 스미는 색을 세우는 식이 같았습니다. 높이와 번지는 때만 저마다 다릅니다.','바닥 서리'],
  ['두께가 있는 덩이','기존 재료의 모양','「각진 돌」의 붓을 얼음색으로 씁니다. 「얼음 조각」의 「두께가 있는 덩이」로 넣고 붓을 새로 만들지 않았습니다.',['moves/ice-lance-throw']],
  ['얼음 창이 남기는 냉기','기존 재료','「말리는 연기」와 같은 결입니다. 다만 한 칸짜리 실오라기를 걸러 내지 않아, 끼우면 연기 칸의 9%쯤이 다릅니다. 거의 같은 모양이라 새 재료로 떼지 않았습니다.',['moves/ice-lance-throw']],
  ['창 몸체, 매달린 고드름, 얼음 덩어리','전용','크기와 깨질 자리가 그 효과의 순서와 붙어 있습니다. 부서져 나온 뒤의 조각만 함께 씁니다.',['ice/ice-lance','ice/icicle-fall','ice/ice-shatter','ice/freeze']],
  ['숨결의 갈래와 감기는 바람 띠','전용','흐르는 방향을 따라 결을 만드는 식이 저마다 다릅니다. 짧게 깔리는 안개는 「서리 안개」가 이미 맡습니다.',['ice/frost-breath','ice/blizzard-vortex']],
  ['몸을 덮는 서리와 고사리 무늬','전용','사람의 윤곽을 따라 번집니다. 바닥에 서는 서리와 좌표가 다릅니다.',['status/frozen']]
];
/** And for the sixth, what drifts. */
export const DRIFT_PIECES=[
  ['꽃잎','신규','얇은 판을 휘고 돌려 앞면, 뒷면, 옆면으로 보이게 하는 붓은 벚꽃비와 낙엽이 같았고, 뿌리에서 끝까지 결을 따라 누이는 붓은 치유의 꽃과 치유가 같았습니다. 둘은 「꽃잎 모양」으로 고릅니다.','꽃잎'],
  ['나뭇잎','신규','휘어진 잎은 벚꽃잎과 같은 붓에 네 가지 윤곽을 줍니다. 날리며 뒤집히는 작고 납작한 잎은 회오리바람과 나뭇잎 폭풍의 식이 같았습니다. 「잎 모양」으로 고릅니다.','나뭇잎'],
  ['깃털','신규','깃대 양옆으로 깃가지를 한 올씩 누이는 식이 같았습니다. 던진 힘이 다한 뒤 공기에 얹혀 기우뚱거리며 내려오는 셈도 같았습니다. 길게 뻗은 날개깃은 「깃털 모양」입니다.','깃털'],
  ['작은 눈송이','신규','몇 칸으로 뭉치고 오른쪽 아래가 어두운 점입니다. 칸 수와 색만 저마다 다릅니다. 네 방향으로 한 칸씩 뻗은 것은 「눈 모양」의 「별 모양 눈」입니다.','눈송이'],
  ['결정이 보이는 앞쪽의 큰 눈','기존 재료','「눈결정」의 여섯 갈래를 그대로 끼워 같았습니다. 새로 떼지 않았습니다.',['weather/snow']],
  ['눈송이 폭발의 결정과 부스러기','기존 재료','얼음 묶음에서 이미 나눈 「눈결정」과 「얼음 부스러기」뿐이고, 작은 눈송이는 없습니다.',['ice/snowflake-burst']],
  ['회오리에 실린 돌','뒤 묶음에서 바꿔 끼움','두께를 깎아 내는 입체 붓이라 「각진 돌」로는 같은 그림이 되지 않습니다. 깎은 바위 묶음에서 「깎은 바위」로 바꿔 끼웠습니다.',['nature/tornado']],
  ['종이와 리본','전용','접히며 미끄러지는 종이와 마디로 이어진 리본은 축하 꽃가루에만 있습니다. 두 효과 이상이 쓰지 않으므로 떼지 않았습니다.',['ui/confetti']],
  ['온전한 벚꽃 송이, 솜깃 뭉치, 날개의 짜임','전용','저마다 한 그림에만 있습니다. 부활의 날개는 깃을 한 장씩 공용 깃털로 그리고, 펼치고 접는 순서만 전용입니다.',['weather/cherry-blossoms','holy/feather-burst','holy/resurrection']],
  ['회오리 기둥과 나뭇가지, 도는 바람 띠','전용','바람을 그리는 식이 셋 다 다르고, 나뭇가지는 회오리바람에만 있습니다.',['nature/tornado','nature/leaf-storm','ice/blizzard-vortex']],
  ['눈보라의 눈덩이와 눈안개, 바닥의 눈 둔덕','전용','배경과 붙어 있고 한 그림에만 있습니다.',['weather/blizzard','weather/snow']],
  ['날리고 떨어지는 길','전용','언제 바람을 받고 어디에 내려앉는지는 그림마다 다른 표입니다. 그림에 그대로 남겼습니다. 공용 재료의 움직임은 같은 셈으로 재질마다 무게와 바람 반응을 따로 적어 새로 만들었습니다.',['weather/cherry-blossoms','weather/falling-leaves','weather/snow','weather/blizzard','holy/feather-burst','holy/resurrection','nature/healing-bloom','nature/tornado','nature/leaf-storm']]
];
/** And for the seventh, what is picked up. */
export const LOOT_PIECES=[
  ['두께가 있는 동전','신규','옆면이 있는 원판을 공간에서 돌려 앞면, 뒷면, 톱니 난 옆면이 보이게 하는 식이 같았습니다. 새긴 별을 깎는 식도 같습니다. 크기에 따라 쓰는 음영은 저마다의 것을 그대로 씁니다.','동전'],
  ['바닥에 비친 빛','신규','도는 동전과 도는 보석이 바닥에 던지는 납작한 빛의 식이 같았습니다. 「떠서 돎」의 「바닥 반응」으로 넣고 따로 떼지 않았습니다.',['pickups/coin-spin','pickups/gem-spin']],
  ['깎은 보석','신규','평면 여러 장으로 깎은 덩어리에 시선이 닿는 면을 찾는 식이 셋 다 같았습니다. 돌로 들어가 뒷면에서 꺾이는 빛은 도는 루비와 호박석이 같은 식을 씁니다. 깎은 모양은 「깎은 모양」으로 고릅니다.','보석'],
  ['통통한 하트','신규','부푼 하트의 겉면을 찾는 식이 회복 하트와 매혹에서 같았습니다. 뛰는 하트가 내는 하트 모양 파동의 테두리도 같은 식에서 나옵니다.',['pickups/heart-pickup','status/charmed']],
  ['납작한 하트','신규','하트의 안쪽 깊이를 재는 식이 하트 감소, 체력 감소, 치유에서 같았습니다. 「하트 모양」의 「납작하게 깎은 하트」입니다.',['ui/heart-lost','ui/health-bar-hit','holy/heal']],
  ['획득한 순간의 반짝임','기존 재료','「별빛」의 「속이 찬 별」과 「네모 별」, 「바늘빛」을 그대로 끼워 같았습니다. 새로 떼지 않았습니다.',['status/charmed','ui/coin-collect','pickups/chest-open','pickups/crystal-shard','pickups/xp-orb']],
  ['빨려 드는 동전','전용','동전 획득의 동전은 두께를 납작하게 눌러 그리는 다른 식이라 끼우면 칸이 달라집니다. 함께 쓴 것은 동전이 닿을 때의 바늘빛뿐입니다.',['ui/coin-collect']],
  ['상자와 그 안에 쌓인 동전','전용','상자의 동전은 다섯 겹의 원판을 쌓아 그립니다. 도는 동전의 식과 달라 끼우지 않았습니다. 상자와 빛살도 한 그림에만 있습니다.',['pickups/chest-open']],
  ['꼬리가 휘는 경험치 구슬','전용','구슬과 알맹이, 휘는 꼬리는 한 그림에만 있습니다. 함께 쓴 것은 구슬의 반짝임뿐입니다.',['pickups/xp-orb']],
  ['갈라지는 하트의 두 조각과 빈칸','전용','금이 가고 벌어지는 순서가 한 그림에만 있습니다.',['ui/heart-lost']],
  ['호박석의 금과 깨지는 빛','전용','몸을 가르는 금의 길이 정해져 있고 한 그림에만 있습니다. 튀는 조각은 보석과 같은 식입니다.',['pickups/crystal-shard']],
  ['떨어지고 구르는 길, 뛰는 박자','전용','언제 떨어져 몇 번 튀는지, 언제 뛰는지는 그림마다 다른 표입니다. 그림에 그대로 남겼습니다. 공용 재료의 움직임은 같은 셈으로 재질마다 무게를 따로 적어 새로 만들었습니다.',['spawn/coin-drop','pickups/coin-spin','pickups/gem-spin','pickups/chest-open','pickups/heart-pickup','status/charmed']]
];
/** And for the eighth, what is written. */
export const GLYPH_PIECES=[
  ['룬 글자','신규','글자를 획의 목록으로 두고 한 획씩 바닥이나 공중에 옮겨 긋는 식이 네 그림에서 같았습니다. 세워 쓰는 자리는 마법진 발동과 룬 마법진이, 고리에 눕혀 쓰는 자리는 저주 문양과 소환 등장이 같습니다. 글자 24자는 그림마다 다르므로 「글자 모양」 네 벌로 그대로 옮겼습니다.','룬 글자'],
  ['별꼴 문양','신규','고리 위의 점을 몇 칸씩 건너 잇는 식이 같았습니다. 육각별, 사각 문양, 칠각별은 점의 수와 건너뛰는 수만 다릅니다.','별꼴 문양'],
  ['앞에서 양쪽으로 그려지는 고리','신규','고리의 한 점이 맨 앞에서 얼마나 떨어졌는지 재는 식이 같았습니다. 이 값으로 고리가 앞에서 시작해 뒤에서 만납니다. 번개 소환의 부르는 원도 같은 식입니다.','문양 고리'],
  ['마주 보며 도는 두 빛','신규','고리의 반 바퀴씩 떨어져 달리는 두 빛과 꼬리의 식이 같았습니다. 「문양 고리」의 움직임 「천천히 돎」에 넣고 따로 떼지 않았습니다.',['arcane/magic-circle-cast','arcane/rune-circle']],
  ['글자와 별 끝의 반짝임','기존 재료','역할은 「별빛」이 맡습니다. 새 재료 세 가지도 「별빛」의 붓을 불러 씁니다. 세 그림 속 반짝임은 가로세로 비율이 저마다 달라 바꾸지 않고 그대로 두었습니다.',['arcane/magic-circle-cast','arcane/rune-circle','shadow/hex-sigil']],
  ['퍼지며 사라지는 바닥 고리','기존 재료','이미 있는 「지면 고리」의 모양들이 맡습니다. 퍼지는 충격 고리라, 자리를 지키며 그려지는 「문양 고리」와 역할도 식도 다릅니다. 합치거나 바꾸지 않았습니다.',['arcane/magic-circle-cast','shadow/hex-sigil']],
  ['원본 조각 「문양」 3개','기존 모양','낙뢰의 예고 문양, 마력 폭발의 흩어지는 글자, 신성 기둥의 바닥 고리입니다. 바닥 고리 둘은 「문양 고리」와 역할이 가깝지만 색과 크기, 시간이 그 효과의 원본에 고정돼 있습니다. 지우거나 합치지 않고 같은 「문양」 카드 안에 그대로 두었습니다.',['lightning/lightning-strike','arcane/mana-burst','holy/holy-pillar']],
  ['솟는 빛기둥과 그 뿌리','빛기둥 묶음에서 정함','다른 여섯 효과와 나란히 본 뒤 「빛기둥」과 「오르는 고리」로 떼었습니다. 아래 빛기둥 묶음의 표에 있습니다.',['arcane/magic-circle-cast']],
  ['돌에 박힌 듯한 넓은 바닥 고리','전용','안쪽과 바깥쪽 색이 다른 넓은 띠를 통째로 칠합니다. 한 그림에만 있습니다.',['arcane/rune-circle']],
  ['유리처럼 갈라져 흩어지는 획','전용','다 그려진 저주가 깨지는 순서와 붙어 있습니다. 획의 자리만 함께 쓰고, 두께와 깨짐은 그림에 남겼습니다.',['shadow/hex-sigil']],
  ['솟아오르는 괴물과 구멍, 바닥의 균열','전용','몸이 솟는 차례와 구멍이 한 그림에만 있습니다.',['spawn/summon-rise']],
  ['글자와 별이 나타나는 차례','전용','언제 어느 글자가 켜지고 어디서 터지는지는 그림마다 다른 표입니다. 그림에 그대로 남겼습니다. 공용 재료의 세 움직임은 같은 식 위에 새로 적었습니다.',['arcane/magic-circle-cast','arcane/rune-circle','shadow/hex-sigil','spawn/summon-rise','moves/lightning-call']],
  ['신성 기둥의 바닥 고리','빛기둥 묶음에서 정함','270개의 점을 찍는 식은 다르지만, 고리의 한 점이 맨 앞에서 얼마나 먼지 재는 식은 「문양 고리」와 같았습니다. 그 부분만 바꿔 끼웠고 결과가 같습니다.',['holy/holy-pillar']]
];
/** The seven effects with a shaft of light, laid side by side. */
export const BEAM_PIECES=[
  ['바닥에 서는 빛기둥','신규','기둥을 한 줄씩 훑으며 칸마다 가운데에서 벽까지 어디쯤인지 재고, 벽 밖으로 번지는 칸까지 함께 채우는 식이 여섯 그림에서 같았습니다. 색 단계와 폭, 때는 그림마다 다릅니다. 「기둥 모양」 네 가지로 나누었습니다.','빛기둥'],
  ['차례로 올라가는 고리','신규','고리가 같은 간격으로 하나씩 바닥을 떠나 제 수명만큼 올라가는 식이 같았습니다. 고리의 생김새는 셋이 달라 「고리 모양」 세 가지로 옮겼습니다.','오르는 고리'],
  ['칠 때 굵어졌다가 끝에서 가늘어지는 폭','신규','맞는 순간 넓어졌다가 식으며 제 굵기로 돌아오는 식이 같았습니다. 「빛기둥」의 움직임에 넣고 따로 떼지 않았습니다.',['arcane/magic-circle-cast','ui/level-up','spawn/respawn-beam']],
  ['두세 장 만에 끝까지 솟는 높이','신규','높이를 정하는 식이 같았습니다. 움직임 「바닥에서 솟음」이 됩니다.',['arcane/magic-circle-cast','ui/level-up']],
  ['밑에서부터 들려 올라가는 끝','신규','바닥을 천천히 떠나 점점 빨라지는 식이 같았습니다. 움직임 「내리꽂힘」의 끝이 됩니다.',['ui/level-up','spawn/respawn-beam','holy/holy-pillar']],
  ['앞에서 양쪽으로 그려지는 바닥 고리','기존 재료','신성 기둥의 바닥 고리도 맨 앞에서 얼마나 먼지 재는 식이 「문양 고리」와 같아 그 부분을 바꿔 끼웠습니다. 새 재료를 만들지 않았습니다.',['holy/holy-pillar']],
  ['휘거나 꼬이는 광선','기존 모양','기본 재료 「광선」의 직선, 곡선, 나선은 한쪽에서 다른 쪽으로 이어진 힘입니다. 바닥에 닿는 밑동도, 솟거나 내리꽂히는 때도 없어 역할이 다릅니다. 합치지 않고 같은 카드 안에 나란히 두었습니다.',['arcane/magic-circle-cast','ui/level-up']],
  ['원본 조각 「기둥」과 「광선」','기존 모양','마법진 발동, 레벨 상승, 전리품 광선의 「기둥」과 태양광의 「광선」입니다. 색과 크기, 시간이 그 효과에 고정돼 있어 지우거나 합치지 않고 「광선」 카드 안에 그대로 두었습니다.',['arcane/magic-circle-cast','holy/sunburst','ui/level-up','pickups/loot-beam']],
  ['퍼지며 사라지는 바닥 고리','기존 재료','「지면 고리」가 맡습니다. 마법진 발동, 레벨 상승, 전리품 광선의 충격 고리는 저마다 두께와 색을 정하는 식이 달라 바꾸지 않고 그대로 두었습니다.',['arcane/magic-circle-cast','ui/level-up','pickups/loot-beam']],
  ['물기둥','기존 재료','한 줄씩 채우는 생각은 같지만 물은 벽에서 끝나고 빛은 벽 밖으로 번집니다. 기울고 흔들리는 축도 필요해 「물기둥」의 붓에 합치지 않았습니다.',['water/splash','water/fountain']],
  ['도는 햇살','전용','가운데에서 부채꼴로 뻗어 도는 빛살입니다. 바닥에 선 기둥이 아니고 한 그림에만 있습니다. 태양광에서 새로 바꿔 끼운 조각은 없습니다.',['holy/sunburst']],
  ['몸을 그리며 올라가는 고리','전용','고리가 지나간 줄부터 몸이 한 줄씩 나타나는 차례와 붙어 있습니다. 고리만 쓰고 싶을 때는 「오르는 고리」의 「몸을 훑고 지나감」이 그 역할을 맡습니다.',['spawn/respawn-beam']],
  ['기울어 모이는 부채꼴과 해','전용','여러 갈래가 해에서 갈라져 한 점으로 모이는 축과, 해와 깃털은 한 그림에만 있습니다. 각 갈래를 채우는 식만 함께 씁니다.',['holy/holy-pillar']],
  ['내려오기 전의 창과 점선, 솟기 전의 가는 선','전용','예고의 길이와 순서가 그림마다 다릅니다.',['spawn/respawn-beam','arcane/magic-circle-cast']],
  ['글자, 검, 수정, 발판','전용','그 효과가 무엇인지 말해 주는 그림이라 남겼습니다.',['ui/level-up','pickups/loot-beam','scifi/teleporter-pad']]
];
/** The two of this batch and the five others that throw the same slivers, laid beside what there was. */
export const BLADE_PIECES=[
  ['날이 지나간 자국','신규','휘는 길을 따라 결을 눕히고, 바깥 테는 희게 남기고 안쪽부터 벌어지며 풀리는 식이 세 그림에서 같았습니다. 길은 그림마다 다른 표라 식과 나뉩니다. 「베는 길」 다섯 가지로 옮겼습니다.','검광'],
  ['늦게 와서 남는 두 겹의 결','신규','검광보다 늦게 따라와 더 오래 남는 넓은 결과 실오라기의 식이 두 그림에서 같았습니다. 검광 아래에 겹치거나 그것만 쓸 수 있어 재료를 나누었습니다.','베기 잔상'],
  ['돌면서 깜박이는 가는 조각','신규','곧게 날아가며 돌아서 얇아졌다가 다시 빛나는 식이 여섯 그림에서 같았습니다. 「칼빛 조각」의 「도는 조각」입니다.',['melee/sword-slash','melee/double-slash','melee/spin-slash','melee/dagger-flurry','melee/claw-swipe','melee/thrust']],
  ['빠를수록 길게 뻗는 불티','신규','빠르기만큼 길어지고 느려지면 짧아지는 식이 일곱 그림에서 같았습니다. 「칼빛 조각」의 「뻗는 불티」입니다. 「튀는 불티」는 무게를 받아 떨어지는 점이라 식이 다릅니다.','칼빛 조각'],
  ['벤 끝의 반짝임','기존 재료','초승달 베기의 끝에서 피는 빛도 「바늘빛」을 그대로 끼워 같았습니다. 새로 떼지 않았습니다.',['melee/sword-slash','melee/double-slash','melee/dagger-flurry','melee/spin-slash']],
  ['원본 조각 「베기 자국」','기존 모양','열세 가지 원본 초승달입니다. 한 덩이로 나타났다가 사라지고, 흰 날과 결, 잔상이 나뉘지 않습니다. 합치지 않고 같은 카드 안에 나란히 두었습니다.',['melee/sword-slash','melee/double-slash','melee/dagger-flurry','melee/claw-swipe','melee/uppercut']],
  ['불꽃 꼬리, 혜성 꼬리, 띠 잔상','기존 모양','기본 재료 「잔상」입니다. 날아가는 것 뒤에 붙는 꼬리라 칼이 지나간 길을 따라 눕지 않습니다. 역할이 다릅니다.',['melee/sword-slash','melee/double-slash']],
  ['끊긴 틈과 달아오른 가장자리, 네 갈래 섬광','전용','두 자국이 만나는 자리와 한 식에 들어 있습니다. 교차 베기에만 있습니다.',['melee/double-slash']],
  ['허리를 도는 고리 자국','전용','앞뒤가 있는 기울어진 고리 위에 칠하고, 겹치는 칸은 밝은 쪽이 이기는 다른 식입니다.',['melee/spin-slash']],
  ['낫의 넓은 자락, 두 끝이 실로 끝나는 발톱 자국, 만화 붓 자국','전용','자락은 천처럼 뒤로 처지고, 발톱은 날이 아니라 찢은 틈이며, 올려치기는 먹선과 평평한 색입니다. 검광과 결이 다릅니다.',['melee/scythe-reap','melee/claw-swipe','melee/uppercut']],
  ['칼날이 쓸고 간 면','전용','칼을 쥔 사람의 자세 사이를 메우는 면입니다. 사람과 떼면 뜻이 없습니다.',['moves/sword-combo']],
  ['베는 때와 순서, 자국이 놓이는 자리','전용','몇 번째 장에 맞고 어느 획이 앞에 오는지는 그림마다 다른 표입니다. 그림에 그대로 남겼습니다.',['melee/sword-slash','melee/double-slash','melee/dagger-flurry']]
];
/** The four of this batch and the five others that load the same brushes, with the pieces of the assembly kit put into them. */
export const MOVE_PIECES=[
  ['뭉게뭉게 퍼지는 먼지','기존 재료','대지 강타가 따로 적어 둔 연기 함수가 「알갱이 연기」와 같았습니다. 통째로 다시 그린 177종 가운데 이 연기를 쓰는 것은 대지 강타뿐입니다.',['moves/earth-stomp']],
  ['튀어 구르는 부스러기','기존 재료','표에는 「각진 돌」로 적었지만 실제로는 「부스러진 돌」과 같은 식이었습니다. 각진 돌을 끼우면 다른 그림이 됩니다.',['moves/earth-stomp']],
  ['돌면서 떨어지는 조각','기존 재료','돌, 쇳조각, 자루 조각, 나뭇조각, 마력 조각이 모두 「각진 돌」이고 색만 다릅니다.',['moves/meteor-call','moves/dash-strike','moves/pistol-shots','moves/arrow-shot','moves/sword-combo','moves/holy-smite','moves/lightning-call','arcane/arcane-missiles']],
  ['한 칸짜리 흙','기존 재료','「흙 알갱이」와 같은 식에 숫자만 다릅니다. 달아올라 있는 장 수, 사라지는 장 수, 둘째 칸의 색을 밖에서 줄 수 있게 했습니다. 재료의 기본값은 그대로입니다.',['moves/earth-stomp','moves/meteor-call']],
  ['바닥에 깔리는 먼지와 총연기','기존 재료','표에는 「알갱이 연기」로 적었지만 실제로는 「말리는 연기」였습니다. 알갱이 연기를 끼우면 다른 그림이 됩니다.',['moves/dash-strike','moves/pistol-shots','moves/arrow-shot','moves/sword-combo']],
  ['거르지 않은 연기','전용','「말리는 연기」와 결은 같지만 한 칸짜리 실오라기를 걸러 내는 마지막 단계가 없습니다. 끼우면 연기 칸의 4~9%가 다릅니다. 거의 같은 재료가 둘이 되므로 떼지 않고 그림에 남겼습니다.',['moves/meteor-call','moves/holy-smite','moves/lightning-call','moves/ice-lance-throw']],
  ['터지고 솟는 불','기존 재료','「찢긴 불」을 그대로 끼워 같습니다. 운석은 「알갱이 불」로 적어 두었지만 그 붓은 쓰지 않습니다.',['moves/meteor-call','moves/pistol-shots']],
  ['떨어진 자리에 남는 작은 불','기존 재료','「매끈한 불꽃」을 그대로 끼워 같습니다.',['moves/meteor-call','moves/sword-combo']],
  ['맞은 자리에서 튀는 불티','기존 재료','「튀는 불티」를 그대로 끼워 같습니다.',['moves/dash-strike','moves/pistol-shots','moves/arrow-shot','moves/sword-combo']],
  ['맞은 자리에서 길게 눕는 빛','기존 재료','「찢어지는 빛」을 그대로 끼워 같습니다. 지면 내리찍기에만 있는 줄 알았던 재료입니다.',['moves/dash-strike','moves/pistol-shots','moves/arrow-shot','moves/sword-combo']],
  ['바닥의 달아오른 금','기존 재료','「달아오른 균열」을 그대로 끼워 같습니다.',['moves/meteor-call','moves/sword-combo','moves/holy-smite','moves/lightning-call']],
  ['대지 강타의 균열과 불티','전용','균열은 식는 빠르기와 굵기를 정하는 식이 「달아오른 균열」과 다릅니다. 불티는 흙빛을 띠는 다른 색 단계입니다.',['moves/earth-stomp']],
  ['운석의 불티','전용','「튀는 불티」와 같은 선이지만 끝이 한 단계 더 어둡습니다. 끼우면 불티 끝의 색이 달라집니다.',['moves/meteor-call']],
  ['땅에 닿으면 식는 흙','전용','떠 있는 동안에만 달아오른다는 조건이 하나 더 있습니다. 「흙 알갱이」는 시간으로만 식습니다.',['moves/sword-combo']],
  ['솟는 돌기둥과 밀려 올라가는 바닥 판','전용','기둥은 금을 따라 갈라지고 판은 달려가는 물결을 따라 들립니다. 「들리는 돌판」과 식이 다릅니다.',['moves/earth-stomp']],
  ['운석 몸체, 하늘의 틈, 구덩이와 둘레의 판','전용','면과 금이 그 돌에 맞춰져 있고 떨어지는 길과 붙어 있습니다.',['moves/meteor-call']],
  ['칼이 쓸고 간 면, 바닥을 긋는 선, 뒤에 끌리는 공기','전용','달려가는 사람의 자세와 속도에 맞춘 그림입니다.',['moves/dash-strike']],
  ['탄피, 지푸라기, 눌린 자루의 테','전용','총과 표적이 무엇인지 말해 주는 그림입니다.',['moves/pistol-shots']],
  ['던지는 길과 무게, 순서, 자리, 색, 시드','전용','그림마다 다른 표입니다. 그대로 남기고 칠하는 붓만 바꿔 끼웠습니다. 같은 흙도 공용 재료의 궤도로 던지면 칸이 달라집니다.',['moves/earth-stomp','moves/meteor-call','moves/dash-strike','moves/pistol-shots']]
];
/** The four blows of this batch and the parry beside them, with what the library had put into them one piece at a time (the counts are of three seeds and every frame), and what went to the common set. */
export const BLOW_PIECES=[
  ['휘어 튀는 불티','신규','지금 자리에서 한두 장 앞 자리까지 제가 온 길을 되짚어 칸마다 한 번씩 칠하고, 그 아래에 어두운 줄을 까는 식이 네 그림에서 같았습니다. 길이 휘거나 바닥을 튀면 줄기도 따라 휩니다. 걸음 수와 식는 빠르기, 길은 그림이 밖에서 줍니다.','타격 불티'],
  ['맞은 자리에서 뻗는 별의 살','기존 재료의 조절','뿌리에서 끝으로 가늘어지는 「바늘빛」입니다. 칸을 모서리가 아니라 가운데로 재는 것만 달라 그 조절을 붓에 더했습니다. 바늘빛의 모양과 기본값은 그대로입니다. 치명타를 꿰뚫는 긴 빛과 튕겨내기의 별도 같은 식이었습니다.',['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit','impacts/parry']],
  ['뜨거운 모양을 두르는 어두운 테','기존 재료의 조절','밝은 칸과 맞닿은 빈칸에 긋는 한 칸짜리 선입니다. 빛 묶음의 「어두운 테」와 같습니다. 짙기와 단계는 그림마다 다릅니다.',['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit','impacts/parry']],
  ['뒤늦게 피는 작은 반짝임','기존 재료의 모양','「별빛」의 「네모 별」을 옅어지지 않게 쓰면 같습니다.',['impacts/crit-hit']],
  ['맞은 자리에서 길게 눕는 빛','공용으로 재분류','지면 내리찍기에서 떼어 둔 「찢어지는 빛」입니다. 앞 묶음에서 다른 네 효과에도 끼워 같음을 확인해, 전용 재료에서 공용 재료로 옮겼습니다. 새 재료가 아닙니다.',['moves/ground-pound','moves/dash-strike','moves/pistol-shots','moves/arrow-shot','moves/sword-combo']],
  ['「튀는 불티」와 「칼빛 조각」을 불티 자리에','끼워 보니 다름','둘 다 곧은 선이라 휘지 않고, 줄기의 길이를 정하는 식도 다릅니다. 색과 어두운 줄까지 맞춰도 네 그림의 불티 칸이 달라졌습니다. 두 재료의 식을 바꾸지 않고 따로 두었습니다.',['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit']],
  ['튕겨내기의 금빛 조각','전용','길이가 따로 정해진 곧은 조각입니다. 「타격 불티」도 「칼빛 조각」도 같은 그림이 되지 않습니다.',['impacts/parry']],
  ['멈춘 자리에서 떠오르는 잔불','전용','점 하나와 그 옆 칸, 아래 어두운 칸을 찍는 것이 전부입니다. 불티가 언제 잔불이 되고 언제 깜박이는지는 치명타에만 있습니다. 「타격 불티」의 「흩어져 잔불로 남음」이 그 역할을 맡습니다.',['impacts/crit-hit']],
  ['끝에서 세 갈래로 터지는 불티','전용','쇠가 타며 터지는 갈래입니다. 한 그림에만 있습니다.',['impacts/hit-spark']],
  ['섬광의 심','전용','마름모, 납작한 원, 둥근 심으로 그림마다 모양이 다릅니다.',['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit']],
  ['파인 홈과 긁힌 줄, 꺾이는 탄환 꼬리와 달궈진 공기','전용','홈은 밀려 올라온 테와 식는 순서가 한 식에 있고, 꼬리는 바닥에서 꺾인 길을 따라 눕습니다. 「달아오른 균열」을 끼우면 홈이 아니라 금이 됩니다.',['impacts/ricochet']],
  ['바닥에서 튄 부스러기와 앞으로 밀린 먼지','전용','「각진 돌」과 「말리는 연기」를 끼우면 면과 결이 모두 달라집니다. 무게와 궤도는 그대로 두었습니다.',['impacts/ricochet']],
  ['벽에서 떨어지는 돌','뒤 묶음에서 바꿔 끼움','입체 붓으로 깎은 돌입니다. 「각진 돌」은 평평한 면을 칠하는 다른 식입니다. 깎은 바위 묶음에서 돌과 떨어지는 길을 「깎은 바위」로 바꿔 끼웠습니다.',['impacts/bullet-impact']],
  ['벽의 탄흔과 금, 흘러내리는 가루, 뿜는 먼지','전용','탄흔은 벽에만 있고, 먼지는 모든 덩이의 두께를 더한 뒤 네 단계로 칠합니다. 「알갱이 연기」를 끼우면 같은 두께가 나오지 않습니다.',['impacts/bullet-impact']],
  ['세 조각으로 찢기는 별과 일곱 갈래 고리, 면이 넷인 쇳조각','전용','별은 살을 모두 그린 뒤 통째로 찢고, 고리는 갈라지는 초승달 일곱 개입니다. 쇳조각에 「각진 돌」을 끼우면 돌이 됩니다.',['impacts/crit-hit']],
  ['맞은 자리에 칠하는 온기','뒤 묶음에서 바꿔 끼움','튕김 궤적과 벽면 충돌은 식까지 같고, 불꽃 타격도 같은 식입니다. 남은 빛 묶음에서 「번지는 온기」로 떼어 세 그림에 바꿔 끼웠습니다. 크기와 때는 그림이 밖에서 줍니다.',['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact']],
  ['맞는 점, 들어오고 나가는 각도, 무게, 남는 길이, 자리와 때, 시드','전용','그림마다 다른 표입니다. 그대로 남기고 칠하는 붓만 바꿔 끼웠습니다.',['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit']]
];
/** The eleven dusts of this batch, with what the library had put into them one piece at a time (the counts are of three seeds and every frame). */
export const DUST_PIECES=[
  ['충격에 밀려 바닥을 구르는 먼지','신규','크기가 다른 덩이가 구르고, 무거운 덩이가 작은 덩이를 끌고 가며, 겉에서부터 찢겨 사라지는 식이 열 그림에서 같았습니다. 남은 흙 폭발도 덩이를 칠하는 붓이 같습니다. 자리와 방향, 무게와 때, 머무는 시간은 그림이 밖에서 줍니다.','구르는 먼지'],
  ['무거운 착지의 먼지','확장판에서만 같음','완성 효과의 기본 확장판은 바닥을 가르는 그림이고, 그 먼지는 원본의 둥근 먼지 그대로입니다. 「구르는 먼지」는 낱개 먼지 조각의 기본판과 완성 효과의 다른 확장판에 있어, 거기에 끼워 같음을 확인했습니다. 적용한 효과로는 세지 않았습니다. 기본 확장판은 그대로 두기로 정했으므로 새 먼지를 합치지 않습니다. 기본판은 깎은 바위 묶음에서 돌의 움직임만 같음을 확인했고, 먼지 확장판과는 따로 셉니다.',['impacts/heavy-landing']],
  ['줄기 끝의 네 갈래 반짝임','기존 재료의 모양','「별빛」의 「속이 찬 별」과 같은 식입니다. 팔이 여섯 칸을 넘을 때 바깥 모서리를 한 칸 더 채우는 것만 달라, 그 값을 밖에서 줄 수 있게 했습니다. 별빛의 모양과 기본값은 그대로입니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','melee/spear-sweep','nature/earth-spike','nature/thorns','nature/root-snare','holy/smite']],
  ['날리는 잎','기존 재료의 모양','「나뭇잎」의 납작한 잎과 같습니다.',['nature/thorns','nature/root-snare']],
  ['천벌의 가는 빛줄기','기존 재료','「빛기둥」과 같은 식입니다. 양 끝을 둥글게 두면 모든 칸이 같습니다.',['holy/smite']],
  ['「알갱이 연기」와 「말리는 연기」를 먼지 자리에','끼워 보니 다름','먼지를 아예 뺀 그림보다도 달라지는 칸이 많았습니다. 내려치기는 뺐을 때 264,543칸, 알갱이 연기로는 272,844칸, 말리는 연기로는 270,057칸이 다릅니다. 둘은 가장자리가 옅어지거나 가운데부터 뚫리고, 이 먼지는 겉에서부터 찢깁니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','melee/spear-sweep','impacts/heavy-landing','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare','holy/smite','explosions/dirt-explosion']],
  ['날거나 튀면서 흘리는 단색 원 먼지','다음 후보','색 하나로 채운 원 한 장이 옅어지는 원본의 입자입니다. 「알갱이 연기」와 「말리는 연기」를 끼우면 뺐을 때보다 조금 더 달라집니다. 저만의 모양이 없고 낱개 조각이 이미 「흙먼지」 카드에 있어 새로 떼지 않았습니다. 기본판 열여덟이 같은 식을 씁니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','nature/quake','nature/earth-spike','nature/root-snare']],
  ['「흙 알갱이」를 모래 자리에','끼워 보니 다름','한 칸짜리는 같지만 네 칸짜리 알갱이와 식는 순서가 달라 절반쯤이 달라집니다. 지진은 모래 16,390칸 가운데 7,269칸이 다릅니다. 같은 모래를 기본판 스무 개가 쓰므로 다음에 따로 봅니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','melee/spear-sweep','impacts/heavy-landing','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare','holy/smite']],
  ['「튀는 불티」와 「타격 불티」를 불티 자리에','끼워 보니 다름','줄기의 길이와 어두워지는 순서가 다릅니다. 불티를 뺐을 때와 비슷하게 달라졌습니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','melee/spear-sweep','nature/quake','nature/earth-spike','holy/smite','explosions/dirt-explosion']],
  ['「각진 돌」과 「부스러진 돌」을 돌 자리에','뒤 묶음에서 바꿔 끼움','면을 나누는 식이 다릅니다. 깎은 바위 묶음에서 「튀는 돌멩이」로 바꿔 끼웠습니다. 돌을 그리는 함수는 셋이었습니다. 둥근 돌, 모난 돌, 그리고 무거운 착지만의 돌입니다. 앞서 무거운 착지도 둥근 돌로 적은 것은 틀린 기록이라 바로잡았습니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','impacts/heavy-landing','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare','holy/smite','explosions/dirt-explosion']],
  ['바닥에 눕는 충격 고리','바닥 충격 고리 묶음에서 정함','기본판 열일곱이 같은 함수로 그립니다. 그 함수는 「지면 고리」의 붓이라 그대로 바꿔 끼웠습니다.',['melee/hammer-smash','nature/boulder','melee/heavy-cleave','impacts/heavy-landing','holy/smite','explosions/dirt-explosion']],
  ['「검광」과 「베기 잔상」을 칼자국 자리에','전용','두께가 한쪽으로 쏠린 원본 초승달입니다. 자국을 뺀 것보다 더 달라집니다.',['melee/heavy-cleave','melee/spear-sweep']],
  ['「달아오른 균열」을 균열 자리에','전용','바닥의 원근과 식는 순서가 그림마다 다릅니다. 균열을 뺀 것보다 더 달라집니다.',['melee/hammer-smash','melee/heavy-cleave']],
  ['「십자 빛」을 반짝임 자리에','전용','가운데가 둥글고 팔이 따로 늘어나는 원본 반짝임입니다.',['holy/smite']],
  ['세 번 이어지는 흔들림, 가시의 줄, 발밑을 도는 자리, 흙기둥과 두 팔과 낮은 자락','전용','먼지가 어디서 언제 일어 어디로 가는지는 그림마다 다른 표입니다. 그대로 남기고 칠하는 붓과 구르는 식만 바꿔 끼웠습니다.',['nature/quake','nature/thorns','impacts/heavy-landing','explosions/dirt-explosion']]
];
/** And for the fourteenth, smoke in the air. The figures are of seeds 1, 7 and 42, every eighth frame. */
export const FUME_PIECES=[
  ['터진 자리에서 솟고, 옆으로 뿜기고, 끊임없이 흘러나오는 연기','신규','한 덩어리로 매달려 솟으며 식는 식은 네 폭발이, 기둥으로 빨려 오르는 식은 대폭발과 대형 구름 폭발이, 입구에서 밀려 나와 구르는 식은 발사광 둘과 유도 비행, 신호 섬광이, 끊이지 않고 흐르는 식은 소환문과 추진 불꽃, 그림자 불꽃이 같았습니다. 한 재료의 「움직임」으로 넣었습니다. 지면 폭발과 연막, 포물선 비행은 붓만 같습니다.','엉긴 연기'],
  ['지나간 길에 남아 감기는 연기','신규','길을 따라 한 줄로 걸려 넓어지고, 끝이 돌아 감기고, 덩어리째 풀리는 식이 네 그림에서 같았습니다. 솟는 덩이와 달리 길이 있어야 하므로 재료를 나누었습니다.','연기 띠'],
  ['덩이를 칠하는 붓','기존 재료의 붓','「구르는 먼지」의 붓을 그대로 끼워 모든 장이 같았습니다. 붓을 새로 만들지 않았습니다.',['explosions/grenade','explosions/barrel-explosion','explosions/big-explosion','explosions/nuke','projectiles/muzzle-shotgun','projectiles/muzzle-pistol','projectiles/homing-missile','projectiles/flare','spawn/spawn-portal','scifi/jetpack','shadow/shadow-flames','explosions/small-explosion','explosions/smoke-bomb','projectiles/cannonball']],
  ['폭발과 유도 비행이 바닥에 일으키는 먼지','기존 재료','「구르는 먼지」의 구르고 머무는 식과 같습니다.',['explosions/grenade','explosions/barrel-explosion','explosions/big-explosion','explosions/nuke','projectiles/homing-missile']],
  ['신호 섬광과 소환문의 네 갈래 반짝임','기존 재료의 모양','「별빛」의 「속이 찬 별」과 같습니다. 같은 함수가 다른 열 그림에도 들어 있지만 그려지는 장이 없어 세지 않았습니다.',['projectiles/flare','spawn/spawn-portal']],
  ['「알갱이 연기」와 「말리는 연기」를 연기 자리에','끼워 보니 다름','열일곱 그림 모두 다릅니다. 소형 폭발은 57,918칸 가운데 알갱이 연기로 47,682칸, 말리는 연기로 49,041칸이 다릅니다. 연기를 아예 뺐을 때는 46,768칸입니다. 둘은 한 덩이씩 옅어지고, 이 연기는 덩이끼리 매달려 접힌 자리에 불빛이 남습니다.',['explosions/grenade','explosions/barrel-explosion','explosions/big-explosion','explosions/nuke','explosions/small-explosion','explosions/smoke-bomb','projectiles/muzzle-shotgun','projectiles/muzzle-pistol','projectiles/homing-missile','projectiles/flare','projectiles/cannonball','spawn/spawn-portal','scifi/jetpack','shadow/shadow-flames','shadow/dark-explosion','nature/poison-cloud','projectiles/rocket']],
  ['어둠 폭발의 말리는 어둠','뒤 묶음에서 바꿔 끼움','입체로 깎은 덩이입니다. 「구르는 먼지」의 붓을 끼우면 1,781,811칸 가운데 555,324칸이 다릅니다. 같은 식을 쓰는 다른 그림이 없다고 적었던 것은 틀린 기록입니다. 덩이를 깎는 붓이 다른 여섯 그림과 같아 깎은 먼지 묶음에서 바꿔 끼웠습니다.',['shadow/dark-explosion']],
  ['독구름의 낮은 독안개','전용','소용돌이가 감아 가는 넓은 막 세 장입니다. 덩이가 아니라서 어느 붓을 끼워도 모든 장이 다릅니다.',['nature/poison-cloud']],
  ['추진 비행의 분사 연기','전용','잡음이 휘젓는 뭉치 일흔둘을 한 장의 두께로 녹인 그림입니다. 어느 붓을 끼워도 모든 장이 다릅니다.',['projectiles/rocket']],
  ['지면 폭발과 연막, 포물선 비행의 연기 자리','전용','땅을 타고 번지는 연기, 통에서 새어 방을 채우는 연기, 포구에서 풀리는 연기입니다. 덩이가 어디서 나와 어디로 가는지는 저마다 다른 표라 그림에 남겼습니다.',['explosions/small-explosion','explosions/smoke-bomb','projectiles/cannonball']],
  ['「튀는 불티」와 「타격 불티」를 불티 자리에','끼워 보니 다름','줄기의 길이와 어두워지는 순서가 다릅니다. 원본의 곧은 불티라 바닥 먼지 묶음과 같은 결과입니다.',['explosions/grenade','explosions/barrel-explosion','explosions/small-explosion','explosions/smoke-bomb','projectiles/muzzle-shotgun','projectiles/muzzle-pistol','projectiles/homing-missile','projectiles/flare','projectiles/cannonball','spawn/spawn-portal','scifi/jetpack']],
  ['「흙 알갱이」를 모래 자리에','끼워 보니 다름','네 칸짜리 알갱이와 식는 순서가 다릅니다.',['explosions/grenade','explosions/barrel-explosion','explosions/small-explosion','explosions/smoke-bomb','projectiles/homing-missile']],
  ['「부스러진 돌」을 돌 자리에','뒤 묶음에서 바꿔 끼움','면을 나누는 식이 다릅니다. 깎은 바위 묶음에서 「튀는 돌멩이」로 바꿔 끼웠습니다.',['explosions/small-explosion']],
  ['단색 원 먼지','다음 후보','색 하나로 채운 원이 옅어지는 원본의 입자입니다. 바닥 먼지 묶음에서 본 것과 같습니다.',['explosions/grenade','explosions/barrel-explosion','explosions/small-explosion','explosions/smoke-bomb','projectiles/homing-missile','spawn/spawn-portal']]
];
/** And for the fifteenth, fire that is one body. The figures are of seeds 1, 7 and 42, every eighth frame. */
export const FLAME_PIECES=[
  ['가까운 불혀끼리 한 몸으로 붙는 불길','신규','불혀의 거리를 모두 합쳐 한 덩이로 붙이고, 끝을 길이가 다른 갈래로 찢는 식이 열 그림에서 같았습니다. 식는 빠르기와 가늘어지는 정도도 같은 식입니다. 불혀가 놓이는 자리와 뻗는 쪽, 때는 그림마다 다릅니다.','갈래 불길'],
  ['색이 층층이 겹친 불혀','신규','검붉은 테 안에 주황, 노랑, 흰색을 차례로 겹치는 식이 여섯 그림에서 같았습니다. 바닥에 서는 것과 길을 따라 눕는 것은 셈이 하나입니다.','겹불꽃'],
  ['둥근 불방울','신규','부풀었다 줄어드는 크기와 식는 색, 어두운 테와 꼭지를 정하는 식이 일곱 그림에서 같았습니다.','식는 불방울'],
  ['장작에 뿌리를 둔 불','신규','화로와 모닥불, 횃불이 같은 붓으로 칠합니다. 갈래를 놓는 자리와 흔들리는 박자, 연기와 받침은 저마다의 것입니다.','장작불'],
  ['깜박이다 꺼지는 불씨','신규','작은 십자나 점이 식고, 꺼지기 전에 깜박이는 식이 같았습니다. 공기에 실려 떠도는 식도 같습니다. 원본 입자의 작은 불씨라 낙뢰와 천벌 같은 다른 효과에서도 뒤에 다시 끼워 확인했습니다.','깜박이는 불씨'],
  ['바닥에 남은 불이 약해지는 식','같은 식만 함께 씀','운석 낙하, 폭발 통, 대폭발, 지면 폭발이 남은 불의 세기를 같은 식으로 줄입니다. 폭발 통은 이 불을 엉긴 연기의 색과 불씨로만 보여 주므로 「식는 불방울」을 쓴 것으로 세지 않았습니다.',['fire/meteor','explosions/barrel-explosion','explosions/big-explosion','explosions/small-explosion']],
  ['불길 위로 흘러나오는 연기','기존 재료','「엉긴 연기」의 끊임없이 흐르는 식과 같습니다. 붓은 「구르는 먼지」의 것입니다. 운석 낙하만 흐르지 않고 한 덩이로 매달리는 식이고, 떨어지는 길에 남는 연기는 저만의 것으로 두었습니다.',['fire/fire-breath','fire/fire-tornado','fire/flamethrower','fire/flame-pillar','fire/meteor']],
  ['화염 기둥과 운석 낙하가 바닥에 일으키는 먼지','기존 재료','「구르는 먼지」의 구르고 머무는 식과 같습니다.',['fire/flame-pillar','fire/meteor']],
  ['「찢긴 불」, 「알갱이 불」, 「매끈한 불꽃」, 「알갱이 불꽃」, 「뿜는 불줄기」, 「끓는 불공」을 불길 자리에','끼워 보니 다름','여섯 가지 모두 불길을 아예 뺀 그림만큼, 또는 그보다 더 달라졌습니다. 파이어볼은 뺐을 때 그림의 35%가, 「알갱이 불」로는 32%, 「매끈한 불꽃」으로는 50%가 다릅니다. 기존 불은 저마다 한 덩이로 그려져, 서로 다른 쪽으로 누운 불혀가 한 몸으로 붙지 않습니다.',['fire/fireball','fire/fire-breath','fire/fire-ring','fire/flame-pillar','fire/meteor','fire/brazier','fire/campfire','fire/torch','status/burning']],
  ['「찢긴 불」, 「매끈한 불꽃」, 「알갱이 불꽃」, 「뿜는 불줄기」를 겹친 불혀 자리에','끼워 보니 다름','뺐을 때보다 더 달라졌습니다. 화염 분사는 뺐을 때 3.8%, 끼웠을 때 5.3~9.5%가 다릅니다.',['fire/fireball','fire/fire-breath','fire/fire-tornado','fire/flamethrower','fire/flame-pillar','fire/meteor']],
  ['「끓는 불공」, 「알갱이 불」, 「찢긴 불」을 둥근 불방울 자리에','끼워 보니 다름','화염 분사는 뺐을 때 16.0%, 끼웠을 때 14.8~17.7%가 다릅니다.',['fire/fire-ring','fire/fire-tornado','fire/flamethrower','fire/meteor']],
  ['「떠오르는 불씨」를 불씨 자리에','끼워 보니 다름','한 칸짜리 불티라 어두운 테와 깜박임이 없습니다. 뺐을 때보다 조금 더 달라집니다.',['fire/fireball','fire/fire-breath','fire/fire-ring','fire/flame-pillar','fire/meteor']],
  ['원본의 곧은 불티','뒤 묶음에서 바꿔 끼움','「튀는 불티」와 길이와 모양, 나는 길이 같고 식는 색의 차례만 다릅니다. 곧은 불티와 모래 묶음에서 「튀는 불티」의 모양 「곧은 불티」로 넣고 기본판 37종에 바꿔 끼웠습니다.',['fire/fireball','fire/fire-breath','fire/fire-ring','fire/flamethrower','fire/flame-pillar','fire/meteor']],
  ['파이어볼과 불의 고리의 둥근 연기','전용','원본의 둥근 연기 원입니다. 「구르는 먼지」, 「알갱이 연기」, 「말리는 연기」를 끼우면 뺐을 때와 같은 만큼 달라집니다. 운석 낙하에도 같은 원이 조금 있어 그대로 두었습니다.',['fire/fireball','fire/fire-ring','fire/meteor']],
  ['화로와 모닥불, 횃불의 연기와 불씨, 불티','전용','연기를 두께로 더해 칠하는 식이 셋 다 다릅니다. 「구르는 먼지」를 끼우면 뺐을 때보다 더 달라집니다. 모닥불은 뺐을 때 19%, 끼웠을 때 60%가 다릅니다.',['fire/brazier','fire/campfire','fire/torch']],
  ['몸에 붙은 불','전용','몸의 윤곽을 따라 열을 쌓아 올리는 저만의 식입니다. 기존 불과 연기, 불씨를 모두 끼워 보았지만 같은 칸이 나오지 않았고, 같은 식을 쓰는 다른 그림도 없습니다.',['status/burning']],
  ['「부스러진 돌」과 「흙 알갱이」를 돌과 모래 자리에','뒤 묶음에서 바꿔 끼움','화염 기둥과 운석 낙하의 돌은 여덟 그림이 함께 쓰는 둥근 돌입니다. 깎은 바위 묶음에서 「튀는 돌멩이」로 바꿔 끼웠습니다. 모래는 바닥 먼지 묶음과 같은 결과라 그대로 두었습니다.',['fire/flame-pillar','fire/meteor']],
  ['불덩이의 머리, 불 회오리의 가닥, 화염 분사의 곧은 속심, 화염 기둥의 가는 심, 고리가 번지는 차례','전용','불마다 이끄는 모양과 순서입니다. 무게와 비행 방향, 때리는 때, 폭발과 잔불, 연기의 앞뒤도 그림마다 다른 표라 그대로 두었습니다.',['fire/fireball','fire/fire-tornado','fire/flamethrower','fire/flame-pillar','fire/fire-ring','fire/fire-breath','fire/meteor']]
];
/** The stones, with what the library had put into them one piece at a time (the counts are of three seeds and every frame). */
export const ROCK_PIECES=[
  ['두께가 있는 바위','신규','여러 면을 공간에서 돌리고, 면마다 결과 금을 넣고, 깨진 모서리에 빛을 얹는 붓이 여덟 그림에서 같았습니다. 지면 강타와 둔탁한 타격, 견인 광선을 새로 세고, 나머지 가운데 벽면 충돌과 회오리, 폭포, 물튀김은 앞 묶음에서 이미 센 효과입니다.','깎은 바위'],
  ['던져졌다가 낮게 한 번 튀고 눕는 길','같은 식만 함께 씀','솟는 빠르기와 무게, 되튐과 미끄러짐의 값만 다르고 식이 같습니다. 붓과 움직임까지 공용인 것은 이 셋뿐입니다. 「깎은 바위」의 두 움직임에 넣었습니다.',['impacts/ground-slam','impacts/blunt-hit','impacts/bullet-impact']],
  ['끌려 오르는 돌, 회오리에 실린 돌, 덩굴이 파낸 흙덩이, 폭포의 바위, 물에 떨어지는 조약돌','붓만 같음','돌을 깎는 붓은 같지만 가는 길은 저마다의 것입니다. 견인 광선은 감기며 렌즈로 올라가고, 폭포의 바위는 움직이지 않습니다. 덩굴 채찍은 전용으로 두었던 효과인데 흙덩이의 모든 칸이 같아 적용으로 옮겼습니다.',['scifi/tractor-beam','nature/tornado','nature/vine-whip','water/waterfall','water/splash']],
  ['어두운 테를 두른 둥근 돌','신규','밝은 쪽과 어두운 쪽을 가르고 테를 두르는 식이 여덟 그림에서 같았습니다. 천벌의 돌 조각만 납작한 정도와 밝기를 가르는 값이 달라, 그 값을 밖에서 줍니다.',['melee/hammer-smash','melee/heavy-cleave','fire/flame-pillar','fire/meteor','explosions/small-explosion','explosions/dirt-explosion','holy/smite','projectiles/homing-missile']],
  ['쐐기마다 빛을 받는 모난 돌','신규','꼭짓점 사이의 쐐기마다 빛을 따로 받는 식이 다섯 그림에서 글자까지 같았습니다. 「튀는 돌멩이」의 「모난 돌」로 고릅니다.',['nature/boulder','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare']],
  ['날다가 바닥에서 튀고 멈추는 식','신규','떨어지며 돌고, 세게 닿으면 되튀며 도는 힘을 잃고, 약하게 닿으면 눕는 식이 열네 그림에서 같았습니다. 가시 지대와 뿌리 속박은 문턱과 줄어드는 값만 다릅니다.','튀는 돌멩이'],
  ['무거운 착지의 돌','움직임만 같음','날고 튀고 눕는 식은 같습니다. 칠하는 붓은 안쪽에 밝은 윗면을 따로 그리는 이 그림만의 식이라 남겼습니다. 「둥근 돌」을 끼우면 6.6%, 「각진 돌」을 끼우면 13.4%, 돌을 빼면 14.0%가 다릅니다. 기본 확장판은 그대로이고, 먼지를 바꾼 확장판과는 따로 봅니다.',['impacts/heavy-landing']],
  ['「각진 돌」과 「부스러진 돌」을 바위 자리에','끼워 보니 다름','돌을 아예 뺀 그림만큼, 또는 그보다 더 달라졌습니다. 지면 강타는 뺐을 때 6.10%, 각진 돌로 8.07%, 부스러진 돌로 6.29%입니다. 둔탁한 타격은 3.96%, 5.82%, 4.52%, 견인 광선은 2.81%, 3.18%, 2.85%입니다.',['impacts/ground-slam','impacts/blunt-hit','scifi/tractor-beam','impacts/bullet-impact','nature/tornado','nature/vine-whip','water/waterfall','water/splash']],
  ['「각진 돌」과 「부스러진 돌」을 작은 돌 자리에','끼워 보니 다름','뺐을 때와 거의 같은 만큼 달라집니다. 지진은 뺐을 때 8.9%, 끼웠을 때 10.1%, 흙 폭발은 5.3%와 5.0%입니다. 둥근 돌과 모난 돌을 서로 바꿔 끼워도 같은 그림이 되지 않습니다.',['melee/hammer-smash','melee/heavy-cleave','fire/flame-pillar','fire/meteor','explosions/small-explosion','explosions/dirt-explosion','holy/smite','projectiles/homing-missile','nature/boulder','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare','impacts/heavy-landing']],
  ['「흙 알갱이」를 모래 자리에','끼워 보니 다름','뺐을 때보다는 늘 가깝지만 같지 않습니다. 무거운 착지는 뺐을 때 1.42%, 끼웠을 때 0.72%입니다. 모래는 한 칸이나 네 칸을 그대로 찍은 것이라 저만의 모양이 없어 새로 떼지 않았습니다.',['impacts/heavy-landing','nature/quake','nature/earth-spike','fire/meteor']],
  ['「알갱이 연기」, 「말리는 연기」, 「구르는 먼지」를 지면 강타와 벽면 충돌의 먼지 자리에','끼워 보니 다름','입체 덩이를 깎는 다른 붓이라 뺐을 때만큼, 또는 더 달라집니다. 지면 강타는 뺐을 때 17.6%, 끼웠을 때 17.6~18.7%입니다. 그 붓은 깎은 먼지 묶음에서 「깎은 먼지」로 떼었습니다. 덩굴 채찍에도 있다고 적었던 것은 다시 보니 아니었습니다.',['impacts/ground-slam','impacts/bullet-impact']],
  ['견인 광선의 빛과 오르는 고리','기존 재료','「빛기둥」의 줄을 채우는 식, 「오르는 고리」의 차례와 때와 같습니다. 폭과 일렁임, 빛깔은 그림이 밖에서 줍니다.',['scifi/tractor-beam']],
  ['지면 강타가 닿는 순간의 빛살','기존 재료','「바늘빛」을 돌려 채운 모양과 같습니다.',['impacts/ground-slam']],
  ['지면 강타의 들리는 돌판','움직임은 전용','붓은 「깎은 바위」와 같아 함께 바꿔 끼웠습니다. 둘레에서 기울었다가 가라앉는 움직임은 이 그림의 것입니다. 「각진 돌」을 끼우면 13.2%로, 뺐을 때의 7.5%보다 더 달라집니다.',['impacts/ground-slam']],
  ['마름모로 도는 작은 조각','뒤 묶음에서 바꿔 끼움','소환문과 소환 등장, 얼음 파열의 조각이 같은 함수입니다. 마름모 조각 묶음에서 얼음 가시와 석화까지 다섯을 「튀는 돌멩이」의 모양으로 바꿔 끼웠습니다. 이 셋과 폭발 통의 조각도 위의 튀고 멈추는 식을 씁니다.',['spawn/spawn-portal','spawn/summon-rise','ice/ice-shatter']],
  ['초승달 충격파, 바닥의 균열, 무거운 착지의 두 먼지 고리, 둔탁한 타격의 쐐기와 가루, 견인 광선의 렌즈와 감기는 티끌','전용','한 그림에만 있거나 그 그림의 때와 자리에 묶여 있습니다. 어디서 떨어져 나와 어느 쪽으로 가는지, 앞뒤 어느 쪽에 놓이는지도 그대로 두었습니다.',['impacts/ground-slam','impacts/heavy-landing','impacts/blunt-hit','scifi/tractor-beam']]
];
/** What was left of the lights, with what the library had put into them one piece at a time (the counts are of three seeds and every frame). */
export const LIGHT_PIECES=[
  ['터지는 순간과 끝에서 빛나는 네 갈래 별','기존 재료의 모양','「별빛」의 「속이 찬 별」과 같습니다. 바깥 모서리를 채우는 문턱만 그림이 밖에서 줍니다. 별을 빼면 둥근 불꽃놀이는 40,604칸, 마력 폭발은 4,766칸이 달라집니다.',['arcane/arcane-orb','arcane/mana-burst','arcane/spell-charge','explosions/firework-burst','explosions/firework-rocket','scifi/warp-in']],
  ['가운데가 밝은 네모 반짝임','기존 재료의 모양','「별빛」의 「네모 별」과 같습니다. 옅어지는 끝점은 그림이 밖에서 줍니다.',['weather/fireflies','weather/shooting-stars','nature/spore-burst']],
  ['지나온 길에 남는 짧은 줄','기존 재료','「꼬리 끄는 빛」의 줄을 긋는 붓과 같습니다. 유성은 그 붓에 칸 수를 하나 더하고, 끝으로 갈수록 옅어지는 값을 밖에서 줍니다.',['projectiles/magic-missile','weather/fireflies','weather/shooting-stars','nature/spore-burst']],
  ['마법탄이 닿을 때의 빛살','기존 재료의 조절','뿌리에서 끝으로 가늘어지는 「바늘빛」입니다. 끝을 넘겨 채우지 않는 것만 달라 그 조절을 붓에 더했습니다. 바늘빛의 모양과 기본값은 그대로입니다.',['projectiles/magic-missile']],
  ['치유 고리에서 솟는 빛줄기와 몸이 나타나는 빛기둥','기존 재료','「빛기둥」의 줄을 채우는 식과 같습니다. 폭과 빛깔, 솟는 때는 그림이 밖에서 줍니다. 전송 등장은 이것을 빼면 652,503칸이 달라집니다.',['holy/heal-aoe','scifi/warp-in']],
  ['터진 자리에 남는 옅은 연기와 발밑 먼지','기존 재료','「구르는 먼지」의 덩이를 깎고 칠하는 붓과 같습니다. 이는 자리와 때는 그림의 것이라 붓만 바꿔 끼웠습니다.',['explosions/firework-burst','explosions/firework-rocket','scifi/warp-in']],
  ['흰 촉을 앞세우고 점선으로 끝나는 줄기','기존 재료에 모양 추가','세 그림에서 글자까지 같은 원본 조각입니다. 옅어지는 꼬리로 끼우면 마력 폭발은 뺐을 때 2,999칸, 끼웠을 때 1,821칸이 다릅니다. 쓰임이 「꼬리 끄는 빛」과 같아 새 재료 대신 「흰 촉과 점선」 모양으로 넣었습니다.',['arcane/mana-burst','arcane/spell-charge','scifi/warp-in']],
  ['제자리에서 떠돌며 깜박이는 두 토막 빛','기존 재료에 모양 추가','네 그림에서 같은 원본 조각입니다. 있는 재료로는 주문 충전이 뺐을 때 6,900칸, 가장 가까운 것을 끼웠을 때 1,310칸 다릅니다. 「꼬리 끄는 빛」의 「두 토막」 모양으로 넣었습니다.',['arcane/arcane-orb','arcane/mana-burst','arcane/spell-charge','scifi/warp-in']],
  ['여덟 갈래로 뻗는 가는 빛살','기존 재료에 모양 추가','긴 살과 짧은 살이 번갈아 나고 굵기가 한 칸입니다. 「바늘빛」과 「굵은 반짝임」은 살에 굵기가 있어 다릅니다. 둥근 불꽃놀이는 뺐을 때 1,117칸, 끼웠을 때 1,320칸 이상 다릅니다. 「굵은 반짝임」의 「가는 빛살」 모양으로 넣었습니다.',['arcane/mana-burst','explosions/firework-burst','explosions/firework-rocket']],
  ['공기에 막혀 멈추고 처지는 불꽃과 식어 가는 꼬리','신규','날아가는 한 걸음, 지나온 길을 기억하는 것, 식으며 성겨지는 꼬리의 식이 두 그림에서 같았습니다. 줄 수와 굵기만 달라 「꼬리 모양」으로 고릅니다. 「꼬리 끄는 빛」, 「타격 불티」, 「튀는 불티」를 끼우면 뺐을 때보다 더 달라집니다. 둥근 불꽃놀이는 90,470칸과 93,915칸, 야자수 불꽃놀이는 133,188칸과 166,173칸입니다.','늘어지는 불꽃'],
  ['맞은 자리에 칠하는 온기','신규','둘레로 갈수록 옅어지는 타원의 식이 세 그림에서 같았습니다. 빛만 더하는 기존 재료를 끼우면 칠한 칸이 모두 다릅니다. 크기와 놓이는 곳만 달라 「번지는 곳」으로 고릅니다. 세 그림은 앞 묶음에서 이미 센 효과입니다.','번지는 온기'],
  ['치유의 십자와 둥근 반짝임, 돋는 새싹, 번지는 고리','전용','십자는 팔이 둥근 더하기 모양이고 고리는 결이 따로 흐릅니다. 「십자 빛」을 끼우면 십자 자리가 뺐을 때 390,596칸, 끼웠을 때 375,717칸 다르고, 반짝임 자리는 뺀 것보다 더 달라집니다. 새싹에 「나뭇잎」을 끼울 때도 더 달라집니다.',['holy/heal-aoe']],
  ['구체를 도는 꼬리, 찢기는 파동, 핵으로 감기는 줄기','전용','셋 다 저마다의 길을 따라 휘는 띠입니다. 「꼬리 끄는 빛」이나 「파동 조각」을 끼우면 뺀 것과 비슷하게, 감기는 줄기는 더 달라집니다.',['arcane/arcane-orb','arcane/mana-burst','arcane/spell-charge']],
  ['마법탄의 별과 감기는 빛, 갓 위의 솜털 연무','전용','별은 면이 갈라진 몸이고 솜털은 결이 다른 덩이입니다. 연무에 연기와 먼지 재료를 끼우면 뺀 것보다 더 달라집니다.',['projectiles/magic-missile','nature/spore-burst']],
  ['획득 섬광의 별빛 조각, 두 고리, 날아간 자국','전용','셋을 한 식으로 그립니다. 조각은 뺐을 때 46,803칸, 있는 재료를 끼우면 53,328칸 이상 다릅니다. 자국은 19,808칸과 23,260칸 이상, 고리는 41,625칸과 40,000칸입니다. 바꿔 끼운 것이 없어 전용으로 옮겼습니다.',['pickups/collect-burst']],
  ['원본의 곧은 불티','뒤 묶음에서 바꿔 끼움','불길 묶음에서 한곳에 옮겨 둔 셈을 넣으면 네 그림도 모든 칸이 같습니다. 곧은 불티와 모래 묶음에서 「튀는 불티」의 모양으로 넣었습니다.',['arcane/mana-burst','explosions/firework-burst','explosions/firework-rocket','scifi/warp-in']]
];
/** What was left of the water: the three effects that had been put off as "a common material can take a part". The counts are of three seeds and every picture. */
export const SEA_PIECES=[
  ['흰 심과 꼬리를 끌고 튀는 구슬','기존 재료에 모양 추가','물 분사와 파도에서 글자까지 같은 원본 조각입니다. 「물방울」의 세 모양을 끼우면 물 분사는 4.35~4.99%, 파도는 1.84~2.11%가 다르고, 빼면 4.70%와 1.98%입니다. 던져져 떨어지는 역할이 「물방울」과 같아 새 재료 대신 「꼬리 달린 구슬」 모양으로 넣었습니다.',['water/water-jet','water/wave-crash']],
  ['네 칸짜리 작은 거품','기존 재료의 붓','「물방울」의 네 칸 방울을 찍는 붓과 모든 칸이 같습니다. 「맑은 거품」을 끼우면 34,720칸이 다르고, 빼면 11,976칸입니다.',['water/bubbles']],
  ['기울지 않은 거품의 몸','기존 재료의 붓','「맑은 거품」의 막을 칠하는 붓과 모든 칸이 같습니다. 빼면 27,130칸이 다릅니다. 색을 고르는 식은 그림이 밖에서 줍니다.',['water/bubbles']],
  ['기울었지만 아랫면이 차 있는 거품','기존 재료의 붓','「물방울」의 기운 타원에서 뒤가 오므라드는 정도만 0으로 두면 모든 칸이 같습니다. 빼면 119,866칸이 다릅니다.',['water/bubbles']],
  ['거품이 떠오르는 움직임','움직임만 같음','빨라지다 일정해지는 오름, 좌우 흔들림, 위로 갈수록 자라고 부푸는 식이 「맑은 거품」의 「떠오르다 터짐」과 같아 한곳의 셈을 씁니다. 어디서 언제 떠나고 수면에서 몇 장 쉬는지는 그림의 표입니다.',['water/bubbles']],
  ['파도가 닿은 자리에 눕는 물결','기존 재료의 붓','「파문」의 끊어진 물결선을 놓는 붓과 모든 칸이 같습니다. 재료를 그대로 끼우면 3.38%, 빼면 2.48%가 다릅니다. 언제 번지고 몇 번 도는지는 그림의 것입니다.',['water/wave-crash']],
  ['물보라 속 반짝임','기존 재료의 모양','「별빛」의 「속이 찬 별」과 모든 칸이 같습니다. 다른 별은 0.11~0.27%, 빼면 0.37%가 다릅니다.',['water/wave-crash']],
  ['바람에 날리는 물보라 알갱이','기존 재료의 붓','「눈송이」의 뭉친 눈을 찍는 붓과 모든 칸이 같습니다. 빼면 1.11%가 다릅니다. 같은 알갱이가 다른 확정 기본판 일곱에도 있습니다.',['water/wave-crash']],
  ['기울고 아랫면이 파인 큰 거품과 수면에서 찢기는 막','전용','파인 아랫면이 몸과 한 식에 들어 있습니다. 거품 전체에 「맑은 거품」을 끼우면 346,893칸으로 뺐을 때의 310,667칸보다 더 달라집니다. 찢기는 막도 「맑은 거품」의 터짐으로는 11,658칸, 빼면 2,378칸입니다. 막이 찢긴 자리에서 튀는 방울은 「물방울」로 4,504칸 이상, 빼면 4,453칸입니다.',['water/bubbles']],
  ['물속 돌 더미, 티끌, 빛살과 수면','전용','돌 더미는 물결 빛이 얹힌 한 덩이입니다. 「튀는 돌멩이」의 둥근 돌은 299,591칸, 모난 돌은 267,454칸, 빼면 289,727칸이 다릅니다. 티끌에 별빛을 끼우면 20,382칸 이상, 빼면 7,206칸입니다.',['water/bubbles']],
  ['세 가닥으로 갈라지는 물줄기와 끝의 물덩이','전용','누운 물줄기에 「물기둥」을 끼우면 58.0%, 「빛기둥」은 61.6%, 빼면 58.7%가 다릅니다. 물덩이는 「물방울」로 6.7~8.1%, 빼면 6.6%입니다. 뿜는 방향과 수압, 끝이 처지는 곡선이 모두 이 식에 있습니다.',['water/water-jet']],
  ['속이 빈 물마루, 던져지는 마루 끝, 찢어진 포말','전용','마루가 앞으로 말려 떨어지고 바닥에서 부서지는 차례가 한 식입니다. 물마루를 빼면 25.6%가 다르고, 같은 역할의 재료가 없습니다. 포말에 연기와 거품 재료를 끼우면 8.2~9.5%, 빼면 8.1%입니다. 남는 포말 줄에 「포말 그물」의 결을 넣으면 1.1%, 빼면 0.5%입니다.',['water/wave-crash']],
  ['노즐의 흰 빛과 떠도는 물안개','전용','노즐 빛에 별빛을 끼우면 2.9~3.1%, 빼면 3.2%입니다. 안개는 원본의 옅은 원이고, 연기 재료를 끼우면 물 분사 42.2~43.5%, 파도 32.1~32.5%로 뺀 것(42.6%, 32.0%)과 비슷합니다.',['water/water-jet','water/wave-crash']]
];
/** And for the nineteenth, the straight sparks and the sand of the original effects. Nothing of it is a new material. The counts are those of every sixth picture of three seeds. */
const SPARKED=['arcane/mana-burst','explosions/barrel-explosion','explosions/big-explosion','explosions/dirt-explosion','explosions/firework-burst','explosions/firework-rocket','explosions/grenade','explosions/nuke','explosions/small-explosion','explosions/smoke-bomb','fire/fire-ring','fire/flame-pillar','fire/meteor','holy/smite','ice/ice-shatter','impacts/shield-block','lightning/chain-lightning','lightning/charge-up','lightning/lightning-strike','lightning/thunderclap','melee/hammer-smash','melee/heavy-cleave','melee/spear-sweep','nature/boulder','nature/earth-spike','nature/quake','projectiles/cannonball','projectiles/flare','projectiles/homing-missile','projectiles/muzzle-pistol','projectiles/muzzle-shotgun','scifi/emp-blast','scifi/jetpack','scifi/warp-in','spawn/dissolve-burn','spawn/spawn-portal','spawn/summon-rise'],
  SANDED=['explosions/barrel-explosion','explosions/big-explosion','explosions/grenade','explosions/nuke','explosions/small-explosion','explosions/smoke-bomb','fire/flame-pillar','fire/meteor','holy/smite','impacts/heavy-landing','lightning/lightning-strike','lightning/thunderclap','melee/hammer-smash','melee/heavy-cleave','melee/spear-sweep','nature/boulder','nature/earth-spike','nature/quake','nature/root-snare','nature/thorns','projectiles/homing-missile','spawn/summon-rise','status/petrified'];
export const FLUNG_PIECES=[
  ['곧은 불티의 붓','기존 재료의 모양','뜨거운 머리와 식은 꼬리를 두 토막으로 잇습니다. 불길 묶음에서 옮겨 둔 셈을 넣으면 37종의 모든 칸과 빛이 같습니다. 「튀는 불티」의 원래 모양은 15,447칸, 점 하나는 35,810칸, 빼면 48,324칸이 다릅니다. 「튀는 불티」의 「불티 모양」으로 넣었습니다.',SPARKED],
  ['불티가 바닥에서 되튀는 걸음','기존 재료의 움직임','같은 묶음에서 옮겨 둔 셈과 같습니다. 「튀는 불티」가 나는 식으로 바꾸면 39,163칸, 바닥에서 튀지 않게 하면 7,200칸이 다릅니다. 「바닥에서 되튐」으로 넣었습니다. 추진 불꽃은 불티를 그리는 붓만 같고, 나는 셈은 따로 있어 세지 않았습니다.',SPARKED.filter(id=>id!=='scifi/jetpack')],
  ['모래 알갱이의 붓','기존 재료의 모양','한 칸이거나, 아래로 갈수록 어두운 네 칸입니다. 네 칸은 「물방울」의 가장 작은 방울과 같은 붓입니다. 「흙 알갱이」의 원래 모양은 16,059칸, 점 하나는 15,714칸, 빼면 29,841칸이 다릅니다. 「흙 알갱이」의 「알갱이 모양」으로 넣었습니다.',SANDED],
  ['모래가 떨어져 눕는 걸음','기존 재료의 움직임','제 무게로 떨어집니다. 세게 떨어진 것은 열에 넷쯤 한 번 더 튀고, 누운 것은 반 초 안에 사라집니다. 한곳에 적은 셈과 같고, 바닥에 눕지 않게 하면 18,974칸이 다릅니다. 「흩어져 바닥에 남음」으로 넣었습니다.',[...SANDED,'explosions/dirt-explosion','spawn/dissolve-burn']],
  ['불티 자리에 다른 불티와 빛을','끼워 보니 다름','37종 모두 다릅니다. 「타격 불티」는 28,193칸, 「꼬리 끄는 빛」은 20,970칸, 「물방울」의 꼬리 달린 구슬은 30,450칸이 다릅니다.',SPARKED],
  ['모래 자리에 다른 알갱이를','끼워 보니 다름','「흙 알갱이」를 굵게 하면 30,891칸으로 뺐을 때보다 더 다르고, 「튀는 돌멩이」의 둥근 돌은 25,554칸이 다릅니다.',SANDED],
  ['연소 소멸의 한 칸 모래','세지 않음','118알이 모두 한 칸이라 점 하나를 찍어도 같은 그림입니다. 적용으로 센 것은 줄로 보이는 불티뿐입니다.',['spawn/dissolve-burn']],
  ['흙 폭발의 길게 늘어난 모래','전용','빠른 알갱이를 어두운 꼬리가 달린 줄로 칠합니다. 떨어져 눕는 걸음은 같지만 붓이 달라 모래로 세지 않았습니다.',['explosions/dirt-explosion']]
];
/** The band that runs along the ground from a blow. Every number is a count of cells over all pictures of three seeds with the ring in. */
const RINGED=['explosions/barrel-explosion','explosions/dirt-explosion','explosions/grenade','explosions/plasma-explosion','explosions/small-explosion','fire/fire-ring','fire/flame-pillar','fire/meteor','holy/smite','ice/frost-nova','impacts/heavy-landing','melee/hammer-smash','melee/heavy-cleave','nature/boulder','projectiles/homing-missile','scifi/emp-blast','spawn/spawn-portal'],
  LED=RINGED.filter(id=>!['fire/fire-ring','ice/frost-nova','impacts/heavy-landing'].includes(id));
export const RING_PIECES=[
  ['바닥 고리의 붓','기존 재료','바닥에 눕힌 띠를 채우고, 앞끝을 밝게, 안쪽을 어둡게 칠하고, 사라질 때 성글게 뜯습니다. 「지면 고리」의 붓을 그대로 넣으면 17종의 모든 칸과 빛이 같습니다. 빼면 167,933칸이 다릅니다.',RINGED],
  ['앞이 빠르고 끝이 느린 퍼짐','기존 재료의 움직임','시작 크기에서 끝 크기까지, 남은 시간의 세제곱만큼 덜 갑니다. 「지면 고리」의 셈으로 바꿔 끼워도 모든 칸이 같습니다. 불의 고리는 불길을, 무거운 착지는 먼지를 따라가고, 서리 파동은 빠르기가 달라 붓만 끼웠습니다.',LED],
  ['돌 빛 두 색과 불빛 두 색의 고리','기존 재료의 모양','「지면 고리」의 모양 「바닥 충격」으로 넣었습니다. 지면 폭발과 유도 비행은 같은 칸에 놓으면 통째로 같습니다. 운석 낙하는 77칸, 화염 기둥은 204칸이 다르고 모두 앞끝이 흰 장입니다. 폭발 통과 소형 폭발은 돌 빛 한 색만 다릅니다.',['explosions/small-explosion','projectiles/homing-missile','fire/meteor','fire/flame-pillar','explosions/barrel-explosion','explosions/grenade']],
  ['고리 자리에 「지면 고리」의 있던 네 모양을','끼워 보니 다름','붓은 같지만 불빛 보정이나 빈틈 잇기가 더해지고 정해진 장으로만 움직입니다. 서리 파동에 「서리 폭발」을 끼우면 6,643칸이 다르고, 나머지 열다섯은 고리가 덮는 칸보다 많이 다릅니다. 소환문은 고리가 셋 넘게 겹쳐 이 비교에서 뺐습니다.',RINGED],
  ['고리 자리에 다른 고리와 물결을','끼워 보니 다름','「파문」의 끊어진 선을 겹쳐 끼우면 자리는 같지만 색이 30,410칸 다릅니다. 앞끝과 안쪽의 밝기 차이와 돌 빛이 없기 때문입니다. 선 하나는 101,147칸, 「이중 고리」는 153,854칸, 「다시 그린 지면 고리」는 218,208칸, 「문양 고리」는 286,282칸, 「오르는 고리」는 353,669칸이 다릅니다.',RINGED],
  ['시작 크기와 기울기, 중심과 때','전용','처음 보이는 반지름은 0에서 22px, 납작한 정도는 0.16에서 0.304, 고리 하나가 퍼지는 시간은 10장에서 25장까지 저마다 다릅니다. 고리의 가운데는 맞은 자리를 따르고, 바닥 뒤쪽 절반은 몸 뒤에 놓입니다. 효과마다 제 값을 그대로 둡니다.',RINGED],
  ['저마다의 고리 색','전용','흙, 플라스마, 전기, 빛, 얼음, 소환문의 색입니다. 「바닥 충격」의 색을 바꾸면 비슷해지지만 같은 색 묶음은 아닙니다.',['explosions/dirt-explosion','explosions/plasma-explosion','scifi/emp-blast','holy/smite','ice/frost-nova','spawn/spawn-portal','impacts/heavy-landing','melee/hammer-smash','melee/heavy-cleave','nature/boulder']]
];
/** The twenty-first batch, dust that is cut out of a depth. Every figure is of every frame of seeds 1, 7 and 42: how many of the cells that the picture draws are another colour. */
export const HEAP_PIECES=[
  ['깊이에서 깎은 먼지 덩이','신규','접힌 머리를 깊이로 빚고, 면마다 빛을 받고, 뒤에 놓인 것에 그늘을 지우고, 가장자리부터 해지는 붓이 일곱 그림에서 같습니다. 덩이를 길을 따라 이어 붙인 줄기도 같은 붓입니다. 「깎은 먼지」의 붓을 끼우면 1,836장의 모든 칸과 빛이 같습니다.','깎은 먼지'],
  ['어둠 폭발의 말리는 어둠','전용에서 적용으로 옮김','앞에서 전용으로 둔 까닭은 같은 식을 쓰는 다른 그림이 없다는 것이었습니다. 다시 읽으니 지면 강타의 먼지, 폭풍 구름과 같은 붓입니다. 62번째 장까지 쓰는 앞 그림과 그 뒤의 그림에 모두 끼워 342장의 모든 칸이 같습니다. 이 붓을 빼면 6,467,226칸 가운데 5,027,323칸(77.7%)이 달라져 곁가지가 아니라 몸입니다. 붓만 같은 덩굴 채찍을 적용으로 센 것과 같은 기준입니다.',['shadow/dark-explosion']],
  ['밀려 나갔다가 느려지는 걸음','기존 재료의 움직임','「구르는 먼지」의 셈을 끼워도 지면 강타 288장, 어둠 폭발 342장의 모든 칸이 같습니다. 새 움직임은 만들지 않았습니다.',['impacts/ground-slam','shadow/dark-explosion']],
  ['「구르는 먼지」, 「알갱이 연기」, 「말리는 연기」를 덩이 자리에','끼워 보니 다름','대개 뺀 것만큼, 또는 더 다릅니다. 지면 강타의 잿빛 먼지는 뺐을 때 46.3%, 끼웠을 때 38.1~48.3%입니다. 회오리의 구름 고리는 35.5%와 31.5~37.4%, 어둠 폭발은 77.7%와 77.4~88.1%, 간헐천의 물가닥은 24.0%와 25.9~29.1%, 폭포의 포말은 5.6%와 4.7~6.1%, 벽면 충돌은 1.1%와 1.1~1.4%입니다. 폭풍 구름은 91.8%에서 78.0~82.2%로 줄지만 여전히 다른 그림입니다.',['water/geyser','water/waterfall','lightning/storm-cloud','impacts/bullet-impact','impacts/ground-slam','shadow/dark-explosion','nature/tornado']],
  ['「깎은 바위」를 덩이 자리에','끼워 보니 다름','같은 깊이에서 깎지만 면이 평평해 먼지가 돌이 됩니다. 지면 강타는 44.1%, 회오리의 구름 고리는 37.0%, 폭풍 구름은 69.4%, 어둠 폭발은 80.8%가 다릅니다.',['water/geyser','water/waterfall','lightning/storm-cloud','impacts/bullet-impact','impacts/ground-slam','shadow/dark-explosion','nature/tornado']],
  ['덩이가 어디서 나와 어디로 가는지','전용','바닥에서 솟는 먼지 기둥, 떠 있는 구름 더미, 회오리를 감고 도는 고리, 물기둥을 타고 휘는 물가닥, 바위에 부딪혀 머무는 포말입니다. 걸음도 무게도 때도 저마다의 식이라 그림에 남겼습니다.',['impacts/ground-slam','lightning/storm-cloud','nature/tornado','water/geyser','water/waterfall']],
  ['어둠 폭발의 소용돌이와 말린 꼬리','전용','62번째 장부터 덩이마다 느린 소용돌이에 붙들려 돌고, 꼬리를 끌다 놓입니다. 이 그림에만 있습니다. 검은 구체와 별, 어둠 조각과 빛도 그대로 두었습니다.',['shadow/dark-explosion']],
  ['떨어진 돌이 일으키는 두 덩이의 먼지','전용','벽면 충돌과 지면 강타에 모두 있지만 퍼지는 폭과 사라지는 때를 셈하는 식이 다릅니다. 붓만 바꿔 끼웠습니다.',['impacts/bullet-impact','impacts/ground-slam']],
  ['덩이의 여섯 색','전용','잿빛 먼지, 보랏빛 어둠, 먹구름, 은빛 구름, 물빛 포말로 그림마다 다릅니다. 「깎은 먼지」의 색 묶음으로는 고를 수 있지만, 완성 그림은 제 색을 그대로 씁니다.',['water/geyser','water/waterfall','lightning/storm-cloud','impacts/bullet-impact','impacts/ground-slam','shadow/dark-explosion','nature/tornado']]
];
/** The twenty-second batch, the rhombus of the original's debris. Every figure is a count of cells over every picture of seeds 1, 7 and 42, of 2,578,994 that the five draw. */
const CHIPPED=['ice/ice-shatter','ice/ice-spikes','spawn/spawn-portal','spawn/summon-rise','status/petrified'];
export const CHIP_PIECES=[
  ['네 면으로 도는 마름모 조각','기존 재료의 새 모양','네 면의 밝기가 조각과 함께 돌고 어두운 테를 두르는 붓이 다섯 그림에서 글자까지 같습니다. 있던 붓으로는 같은 그림이 되지 않아 「튀는 돌멩이」의 모양 「마름모 조각」으로 더했습니다. 끼우면 1,545장의 모든 칸과 빛이 같고, 빼면 63,337칸이 다릅니다.',CHIPPED],
  ['떨어지고, 돌고, 느려지고, 튀고, 눕는 움직임','기존 재료의 움직임','「튀는 돌멩이」의 셈을 넣으면 모든 칸과 빛이 같습니다. 떨어지는 빠르기, 도는 빠르기, 공기에 느려지는 정도, 튀는 정도는 값으로 들어갑니다. 돌지 않게만 해도 52,095칸이 다릅니다. 새 움직임은 만들지 않았습니다.',CHIPPED],
  ['「얼음 부스러기」를 조각 자리에','끼워 보니 다름','「두 면의 마름모」는 뒤가 더 길고, 면이 둘이고, 어두운 테가 없어 57,251칸이 다릅니다. 「끝이 흰 바늘」은 58,715칸입니다. 둘 다 뺐을 때와 비슷합니다.',CHIPPED],
  ['「튀는 돌멩이」의 있던 두 모양을','끼워 보니 다름','「둥근 돌」은 134,920칸, 「모난 돌」은 93,774칸이 다릅니다. 「둥근 돌」은 밝은 쪽과 어두운 쪽 둘로만 나뉩니다. 「모난 돌」에 같은 네 모서리를 주어도 71,666칸입니다. 돌이 돌아도 빛이 늘 왼쪽 위에서 오기 때문입니다.',CHIPPED],
  ['「각진 돌」, 「부스러진 돌」, 「흙 알갱이」를','끼워 보니 다름','각각 76,232칸, 68,625칸, 62,031칸이 다릅니다. 작은 조각이라 칸 하나나 둘을 찍어도 뺀 것보다 조금 나을 뿐입니다.',CHIPPED],
  ['「깎은 바위」의 솟구침으로 움직임을','끼워 보니 다름','한 번 튀고 미끄러져 멈추는 다른 식이라 660,314칸이 다릅니다. 소환문과 소환 등장, 석화는 조각이 멈추는 때에 먼지를 일으켜 조각 밖의 칸까지 달라집니다.',CHIPPED],
  ['얼마나, 어디서, 언제 던지는지','전용','얼음 덩어리가 깨지는 순간, 가시가 솟는 차례, 소환문이 열리는 때, 괴물이 바닥을 뚫는 때, 돌이 된 몸이 부서지는 때에 맞춰 저마다 던집니다. 크기는 1에서 3.4px, 머무는 시간은 0.7초에서 1.9초입니다. 멈춘 조각이 일으키는 먼지도 그림에 남겼습니다.',CHIPPED],
  ['저마다의 조각 색과 명암의 폭','전용','얼음 둘은 얼음 여덟 색에서 다섯, 석화는 돌 여덟 색에서 다섯, 소환문과 소환 등장은 제 돌빛 다섯을 씁니다. 완성 그림은 그 값을 그대로 씁니다. 「튀는 돌멩이」에는 얼음 두 그림에 맞는 「맑은 얼음」 색을 더했습니다.',CHIPPED]
];
/** The round puffs of the original. Nothing was taken out: whoever wants them has them already. Every figure is a count of cells over every picture of seeds 1, 7 and 42. */
const DUSTED=['explosions/barrel-explosion','explosions/big-explosion','explosions/grenade','explosions/small-explosion','explosions/smoke-bomb','fire/flame-pillar','fire/meteor','ice/ice-shatter','impacts/heavy-landing','lightning/lightning-strike','melee/hammer-smash','melee/heavy-cleave','nature/boulder','nature/earth-spike','nature/quake','nature/root-snare','projectiles/homing-missile','spawn/shatter-death','spawn/spawn-portal','spawn/summon-rise','status/petrified'],
  STEAMED=['explosions/grenade','explosions/nuke','explosions/smoke-bomb','ice/ice-shatter','ice/ice-spikes'],
  SMOKED=['explosions/barrel-explosion','explosions/big-explosion','explosions/small-explosion','fire/fire-ring','fire/meteor','lightning/spark-arc','lightning/tesla-coil','lightning/thunderclap'],PUFFED=[...new Set([...DUSTED,...STEAMED,...SMOKED])];
export const PUFF_PIECES=[
  ['커지며 옅어지는 원 한 장, 먼지','기존 재료','파티클의 입자 모양 「먼지」와 붓이 같습니다. 끼우면 2,643장의 모든 칸이 같고, 빼면 431,156칸이 다릅니다. 반지름은 열에 아홉이 넉 칸보다 작습니다.',DUSTED],
  ['같은 원을 더 옅게 칠한 김','기존 재료','입자 모양 「증기」와 붓이 같습니다. 끼우면 1,428장의 모든 칸이 같고, 빼면 695,777칸이 다릅니다.',STEAMED],
  ['원 세 장을 겹친 연기','기존 재료','입자 모양 「연기」와 붓이 같습니다. 천둥 파동을 뺀 일곱 종은 끼우면 2,097장의 모든 칸이 같고, 빼면 504,303칸이 다릅니다. 천둥 파동의 연기는 더 크고 짙은 갈래라 끼우면 157,672칸이 다릅니다. 이 연기는 그 효과의 조각으로 고릅니다.',SMOKED],
  ['효과가 뿌린 그대로의 원','기존 조각','「흙먼지」, 「수증기」, 「연기」 카드의 모양입니다. 34곳 가운데 28곳은 카드의 조각이 완성 효과의 원과 같은 자리, 크기, 색입니다. 여섯 곳은 조각을 새로 그려 원만 따로 나오지 않습니다. 무거운 착지의 먼지, 연막의 김, 폭발 통과 대폭발, 지면 폭발, 운석 낙하의 연기입니다. 이 여섯은 파티클로 고릅니다.',PUFFED],
  ['「구르는 먼지」, 「엉긴 연기」, 「깎은 먼지」를 원 자리에','끼워 보니 다름','빼면 1,845,414칸이 다른데 끼우면 저마다 1,847,354칸, 1,969,918칸, 1,964,069칸입니다. 원이 작아 이 재료들의 결과 그늘이 들어갈 칸이 없습니다. 무거운 착지처럼 먼지가 주인공이면 「구르는 먼지」로 바꾸는 편이 더 낫지만, 같은 그림은 아닙니다.',PUFFED],
  ['「알갱이 연기」, 「말리는 연기」, 기본 재료 「연기」를','끼워 보니 다름','저마다 1,859,392칸, 1,850,098칸, 1,845,735칸이 다릅니다. 「말리는 연기」는 반지름이 두 칸보다 작으면 아무것도 그리지 않습니다.',PUFFED],
  ['뿌려진 뒤 느려지고 떠오르는 걸음','기존 재료','먼지와 김은 저항 4, 중력 -5인 파티클과 같은 식입니다. 재는 간격이 달라 초속 25칸으로 뿌리면 0.3칸, 120칸이면 1.4칸까지 어긋납니다. 연기는 좌우로 흔들리는 셈이 파티클에 없습니다.',PUFFED],
  ['언제, 어디서, 얼마나 뿌리는지와 저마다의 색','전용','바위가 닿는 곳, 돌이 멈춘 곳, 가시가 솟는 차례, 불이 꺼진 자리마다 뿌립니다. 수와 세기, 수명, 색도 그림마다 다릅니다. 그림에 그대로 남겼습니다.',PUFFED]
];
/** The floor that a blast or a bolt has burnt. Every number is a count of cells over all pictures of three seeds: 3,591 of them, and it is painted in 3,113. */
const BURNT=['explosions/barrel-explosion','explosions/big-explosion','explosions/grenade','explosions/small-explosion','fire/meteor','lightning/chain-lightning','lightning/lightning-strike','lightning/tesla-coil','lightning/thunderclap','projectiles/homing-missile'],
  VEINED=['explosions/barrel-explosion','explosions/big-explosion','explosions/grenade'];
export const SCORCH_PIECES=[
  ['납작한 타원의 칸과 저마다의 결','기존 재료의 움직임','다섯 가지로 적혀 있던 글이 한 식입니다. 가운데가 1, 테가 0인 납작한 타원에서 앞쪽 줄만 칠하고, 칸마다 제 결을 끝까지 지닙니다. 한곳에 적은 셈을 끼우면 3,591장의 모든 칸과 빛이 같고, 빼면 289,486칸이 다릅니다. 「눌린 자국」의 움직임 「알알이 식음」으로 넣었습니다.',BURNT],
  ['칸마다 따로 식는 발광','기존 재료의 움직임','자국 전체의 열에서 자리와 결만큼 덜 뜨겁게 셈해, 흰빛에서 그을음까지 하나씩 꺼집니다. 식지 않게 하면 315,685칸, 처음부터 식어 있으면 100,828칸이 다릅니다. 폭발은 1.4제곱, 운석 낙하는 1.3제곱으로 식고, 번개는 열을 밖에서 받습니다.',BURNT],
  ['네 칸마다 하나씩 놓는 빛','기존 재료의 움직임','한 줄의 네 칸마다 옅은 빛을 놓습니다. 빼면 색은 같고 빛이 766,614칸 다릅니다. 유도 비행에는 이 빛이 없습니다.',BURNT.filter(id=>id!=='projectiles/homing-missile')],
  ['식은 뒤의 그을음과 옅어짐','기존 재료의 움직임','안쪽은 짙고 테에서는 결만큼 성글어집니다. 마지막에 함께 옅어지는 정도는 그림이 줍니다. 사라지지 않게 하면 38,884칸이 다릅니다.',BURNT],
  ['두 배 오래 달아 있는 칸','기존 재료의 움직임','여덟 칸에 하나쯤이 금처럼 늦게 식습니다. 폭발 셋에만 있습니다. 없으면 색 13,726칸, 빛 401,135칸이 다릅니다. 같은 셈에서 켜고 끕니다.',VEINED],
  ['효과가 남긴 그대로의 자국','기존 조각','「눌린 자국」 카드의 「그을음」 여덟과 「패인 땅」 하나입니다. 일곱은 완성 효과의 자국과 2,007장에서 자리, 색, 빛이 모두 같고, 대폭발과 천둥 파동은 완성 효과가 이 조각으로 그려집니다. 때와 자리, 크기가 그 효과의 것이라 색과 속도만 고칠 수 있습니다. 유도 비행에는 이런 조각이 없습니다.',BURNT.filter(id=>id!=='projectiles/homing-missile')],
  ['「눌린 자국」의 있던 세 바닥을','끼워 보니 다름','같은 자리와 색으로 놓아도 「그을린 자국」은 196,389칸, 「넓게 파인 그을음」은 237,769칸, 「눌린 바닥」은 259,275칸이 다릅니다. 셋은 패인 몸 하나로 테부터 식어, 칸마다 꺼지는 결이 없습니다.',BURNT],
  ['「번지는 온기」를','끼워 보니 다름','285,972칸이 달라 뺀 것과 거의 같습니다. 둘레로 갈수록 옅어질 뿐 식는 색도 그을음도 없습니다.',BURNT],
  ['유도 비행의 색과 그을음','전용','뜨거운 칸의 색을 다르게 고르고, 그을음의 테가 성글지 않습니다. 이 그림에서는 칸과 열을 재는 셈만 바꿔 끼웠습니다.',['projectiles/homing-missile']],
  ['운석 구덩이의 턱','전용','바닥에서 솟은 달아오른 테입니다. 탄 바닥 위에 따로 그립니다.',['fire/meteor']],
  ['크기, 깊이, 맞은 때와 식는 시간, 색과 앞뒤','전용','반폭은 7px에서 52px까지, 줄 수는 둘에서 다섯까지입니다. 연쇄 번개와 전기 코일은 줄기가 닿은 곳마다 따로 달아오릅니다. 모두 그림의 값을 그대로 씁니다.',BURNT]
];
/** The balls of fire, what is thrown out burning and the clouds that carry fire, each without it and with what there was in its place. Every number is a count of cells over all pictures of three seeds: 1,926 for the balls, 2,052 for
 *  what is thrown, 1,458 for the clouds and 504 for the two spirits. */
const RIMMED=['explosions/barrel-explosion','explosions/big-explosion','explosions/nuke'],HURLED=['fire/meteor','explosions/big-explosion','explosions/barrel-explosion','explosions/small-explosion'],LOBED=['explosions/big-explosion','explosions/nuke'],SPIRITS=['critters/flying-skull','critters/wisp'];
export const CLOUD_PIECES=[
  ['불길이 뭉친 덩이의 테','기존 재료의 모양','가장 뜨거운 세 단계의 테가 한 단계 더 짙은 것만 「식는 불방울」과 다릅니다. 「식는 불방울」을 그대로 끼우면 색 22,780칸이 다르고 빛은 같습니다. 빼면 360,187칸, 「갈래 불길」은 484,083칸, 「깜박이는 불씨」는 440,832칸이 다릅니다. 붓이 테의 짙기를 밖에서 받게 하면 모든 칸과 빛이 같아 「불방울 모양」의 「테가 짙은 덩이」로 넣었습니다.',RIMMED],
  ['튀어 나가는 불붙은 조각','기존 재료의 모양과 움직임','작은 원 하나가 식고, 꺼지기 전에 깜박입니다. 빼면 11,956칸이 다릅니다. 「식는 불방울」은 8,872칸, 「깜박이는 불씨」의 십자는 11,521칸, 「튀는 불티」는 15,261칸이 다릅니다. 깜박이지 않게 하면 776칸이 다릅니다. 붓은 「불씨 모양」의 「불붙은 조각」으로, 조각이 불을 흘리며 나는 길은 「식는 불방울」의 움직임 「날아가는 조각에서 흘림」으로 넣었습니다.',HURLED],
  ['불을 품고 끓는 연기 덩이','신규','덩이마다 제 음영이 있고, 아래쪽 틈으로 속불이 비치고, 겹치는 자리에 어두운 테가 집니다. 빼면 10,376,486칸이 다릅니다. 「엉긴 연기」는 10,361,571칸, 「깎은 먼지」는 11,916,291칸, 「식는 불방울」은 17,936,562칸이 달라 대신할 재료가 없습니다. 「엉긴 연기」는 식은 뒤의 잿빛 몸은 비슷하지만 덩이로 나뉜 불과 붉은 밑면이 없습니다. 속불을 끄면 528,588칸, 이어지는 띠를 빼면 305,927칸이 다릅니다.','불 품은 구름'],
  ['두 구름의 명암','신규 재료의 두 모양','대폭발은 밝기가 부드럽게 이어지고, 대형 구름 폭발은 층으로 나뉩니다. 서로의 명암으로 바꾸면 4,885,241칸이 다릅니다. 「연기 명암」의 두 모양으로 넣었습니다.',LOBED],
  ['위로 감기는 셈과 기둥의 자리','신규 재료의 움직임','갓이 바깥으로 말려 제 밑으로 들어가는 식과, 고리 하나가 따라 도는 식이 두 그림에서 같습니다. 「말려 오르며 식음」과 「기둥으로 이어 오름」으로 넣었습니다. 처음의 크기와 빠르기는 그림마다 다릅니다.',LOBED],
  ['혼이 뱉는 작은 불덩이','기존 재료의 모양','알갱이 결에 따라 테가 뜯긴 작은 원입니다. 빼면 6,994칸이 다릅니다. 「식는 불방울」은 7,430칸, 「갈래 불길」은 7,324칸, 「깜박이는 불씨」는 7,066칸이 달라, 어느 것도 뺀 것보다 가깝지 않습니다. 식은 하나인데 결의 크기와 식는 정도의 수치가 달라, 서로의 수치로 바꾸면 8,061칸이 다릅니다. 「불방울 모양」의 「뜯긴 덩이」로 넣었습니다. 지름이 2칸에서 5칸이라 실제 크기에서는 다른 모양과 가려 보기 어렵습니다.',SPIRITS],
  ['작은 불덩이가 뒤로 밀려나는 걸음','기존 재료','느려지며 가는 거리를 재는 셈이 「구르는 먼지」의 것과 같습니다. 두 그림에서 이 셈으로 바꿔도 모든 칸이 같습니다.',SPIRITS],
  ['효과가 남긴 그대로의 조각','기존 조각','불붙은 조각은 폭발 통과 지면 폭발, 운석 낙하의 조각 「불붙은 조각」으로, 큰 불덩이와 연기 기둥은 대폭발의 조각으로 이미 고를 수 있습니다. 때와 자리, 크기는 그 효과의 것입니다. 해골과 도깨비불의 「불꽃덩이」 조각은 다시 그리기 전의 원본이라 지금 보이는 그림과 다릅니다.',['explosions/barrel-explosion','explosions/small-explosion','fire/meteor','explosions/big-explosion',...SPIRITS]],
  ['덩이가 놓이는 자리와 차례, 크기, 뜨거움','전용','몇 덩이가 어디서 언제 나오는지, 얼마나 크고 뜨거운지는 그림마다 다른 표입니다. 조각을 던지는 쪽과 수도 그림의 값을 그대로 씁니다.',[...new Set([...RIMMED,...HURLED])]],
  ['해골과 턱의 움직임, 도깨비불의 몸과 꼬리','전용','불을 언제 어디서 뱉는지와 푸른 불의 색 차례도 그림의 것입니다. 몸은 다른 그림에 없습니다.',SPIRITS]
];
/** 순간의 빛과 바닥에 고이는 빛: one brush each, and the pieces of the finished effects hold them. Nothing was taken out. */
const POOLED=['explosions/dirt-explosion','explosions/smoke-bomb','explosions/grenade','explosions/big-explosion','explosions/nuke','explosions/barrel-explosion','fire/meteor','fire/fire-tornado','fire/flame-pillar'],DOMED=['explosions/dirt-explosion','explosions/big-explosion'],FIRED=['projectiles/muzzle-pistol','projectiles/muzzle-shotgun','projectiles/cannonball'];
export const FLASH_PIECES=[
  ['바닥에 고이는 빛','기존 조각','아홉 그림의 붓이 하나입니다. 납작한 타원 안에 빛만 더하고, 가운데에서 테로 갈수록 두 배로 빠르게 옅어집니다. 빼면 빛 5,305,688칸이 다릅니다. 넓이를 맞춘 「번지는 빛」은 5,979,628칸, 바닥에 깐 「번지는 온기」는 5,454,614칸과 색 2,749,437칸, 「지면 고리」는 21,465,378칸이 달라 어느 것도 맡지 못합니다. 카드 「바닥에 깔린 빛」에 있는 이 효과들의 「빛 웅덩이」, 「바닥광」, 「지면 반사광」이 같은 그림입니다.',POOLED],
  ['땅에서 부푼 섬광 돔','기존 조각','흰 속과 두 색의 띠, 한 칸 테로 칠한 반구입니다. 빼면 색 34,144칸이 다릅니다. 「섬광」은 40,392칸, 「찢어지는 빛」은 44,156칸, 「바늘빛」은 36,264칸, 「식는 불방울」은 49,454칸이 달라 모두 뺀 것보다 멉니다. 대폭발의 「섬광 돔」과 흙 폭발의 「반구」가 같은 그림이고, 두 조각을 「섬광」 카드에 모았습니다. 서로 바꾸면 14,188칸이 다른데, 대폭발의 그림에는 색을 다시 칠하는 보강이 있기 때문입니다.',DOMED],
  ['총구의 섬광','기존 조각','빛살 여럿을 뾰족한 옆모습으로 겹치고 한 칸씩 결을 준 그림입니다. 빼면 색 5,992칸이 다릅니다. 「찢어지는 빛」은 7,727칸, 「바늘빛」은 8,372칸, 「섬광」은 8,966칸, 「뿜는 불줄기」는 12,163칸이 달라 모두 뺀 것보다 멉니다. 세 효과의 「순간광」이 같은 그림이고, 연속 발사광의 것과 함께 「발사광」 카드로 옮겼습니다.',FIRED],
  ['빛이 켜지고 꺼지는 때, 너비와 세기','전용','번쩍하고 꺼지는 것, 옅게 남는 것, 다가올수록 밝아지는 것, 그대로 이어지는 것이 저마다 다릅니다. 조각은 그 때를 그대로 지니고, 색과 크기, 속도, 불투명도만 바꿉니다.',POOLED],
  ['총구마다 빛살의 수와 길이, 벌어진 각','전용','권총은 앞으로 긴 심에 짧은 빛살을 섞고, 산탄은 부채로 벌리고, 포신은 18도 위로 뻗습니다. 다른 총의 조각을 끼우면 6,981칸이 달라 뺀 것보다 멉니다.',FIRED]
];
/** 무기와 번개가 지나간 선: the band, the dots and the light on the way of a weapon, and the line on the way of a bolt. One brush each, and the pieces of the finished effects hold them. Nothing was taken out. */
const SWUNG=['melee/hammer-smash','melee/heavy-cleave','melee/spear-sweep'],STRUCK=['lightning/lightning-strike','lightning/chain-lightning'];
export const TRACE_PIECES=[
  ['무기가 지나간 띠','기존 조각','세 그림의 붓이 하나입니다. 휘두른 길을 따라 안팎 두 반지름 사이를 칸마다 칠합니다. 빼면 색 26,110칸이 다릅니다. 자리, 크기, 방향, 시작, 빠르기, 색을 가장 가깝게 맞춰도 「검광」은 39,329칸, 「베기 잔상」은 44,310칸, 「칼빛 조각」은 39,872칸, 다른 무기의 조각은 41,270칸이 달라 모두 뺀 것보다 멉니다. 내려치기의 「번짐」, 강한 베기의 「호」, 하단 휩쓸기의 「베기」가 같은 그림이고 「베기 자국」 카드에 있습니다.',SWUNG],
  ['무기가 지나간 길의 빛과 점','기존 조각','점은 날 끝의 길을 0.6칸마다 찍어 옅어질수록 성기고, 빛은 띠의 가운데를 따라 번집니다. 빼면 빛 139,039칸과 색 1,087칸이 다릅니다. 「베기 잔상」은 색 6,370칸, 「칼빛 조각」은 6,487칸, 「검광」은 19,715칸이 달라 뺀 것보다 멀고, 앞의 둘에는 빛도 없습니다. 강한 베기의 점은 「자취」로 따로 고를 수 있습니다. 빛은 「호」 안에, 창의 빛과 점은 「베기」 안에 띠와 함께 있고 따로 고를 수는 없습니다.',SWUNG.slice(1)],
  ['번개가 지나간 가는 선','기존 조각','번개의 가운데 길을 한 칸 두께로 잇는 선입니다. 낙뢰에서는 다시 꽂히기 전에 그 길을 훑고, 연쇄 번개에서는 끊긴 뒤 0.35초 동안 흐려집니다. 빼면 색 4,993칸이 다릅니다. 「번개 줄기」는 39,073칸, 「잔전류」는 37,647칸, 다른 번개의 조각은 18,966칸이 달라 모두 뺀 것보다 멉니다. 같은 식으로 길만 뒤집어 그려도 9,320칸이 다릅니다. 낙뢰의 선은 「낙뢰 줄기」 안에 있고, 연쇄 번개의 「자취」는 「방전」 카드로 옮겼습니다. 낙뢰가 식는 「식어 가는 전류」는 다른 식으로 칠하지만 같은 길 위에 있습니다.',STRUCK],
  ['무기의 궤도와 박자, 띠를 칠하는 식','전용','망치는 0.15초에 떨어지는 쐐기, 대검은 0.2초 들었다가 0.135초에 내려오는 두 겹의 호, 창은 0.13초에 바닥을 휩쓰는 납작한 호입니다. 궤도를 그대로 두고 흔한 초승달의 칠을 넣으면 창은 707칸만 다르지만 망치는 2,572칸, 대검은 6,632칸이 다릅니다. 망치 옆의 속도선과 머리의 빛도 그 그림의 것입니다.',SWUNG],
  ['번개의 길과 가지, 켜지는 차례','전용','낙뢰는 한 길에 세 번 꽂히며 첫 번째에만 큰 가지가 있고, 연쇄 번개는 이어진 동안 길을 1초에 15번 새로 고릅니다. 남는 선은 마지막에 켜진 길을 따라야 하므로 줄기와 같은 시드를 씁니다. 시드 1, 7, 42에서 남는 선의 모든 칸이 바로 전 줄기의 자리에 있습니다.',STRUCK]
];
/** 방울과 작은 십자, 불길이 만나는 자리: what exactly two drawings painted in one way and nobody had tried. The drop of tar was taken out; the other three were there already, in a material or in a piece. */
const TARRY=['shadow/grasping-hands','shadow/shadow-tendrils'],CROSSED=['holy/feather-burst','holy/resurrection'],MELTING=['ice/freeze','ice/frost-nova'],MERGED=['fire/campfire','fire/torch'];
export const DROP_PIECES=[
  ['그림자 방울','신규','빛이 통하지 않는 덩이를 부조로 파고 왼쪽 위에서 빛을 준 방울입니다. 두 그림의 셈이 같고 끝이 뭉툭한지 가는지만 다릅니다. 빼면 색 120,092칸이 다르고 그중 72,659칸이 눈에 띕니다. 「물방울」의 네 모양에 같은 보랏빛을 넣어 끼우면 가장 가까운 것도 111,602칸이 다르고 눈에 띄는 칸은 89,161칸이라, 뺀 것보다 눈에 더 띕니다. 속이 비치는 밝은 구슬이 되기 때문입니다. 밝은 칸이 원래 방울은 28~34%인데 보랏빛 「물방울」은 65~86%입니다. 자리는 근거가 되지 않습니다. 방울이 튀는 곳이 시드마다 달라 가장 가깝게 맞춰도 「물방울」은 18~24%, 새 재료도 14~22%만 겹칩니다. 두 효과의 옛 조각은 웅덩이의 점과 한 장이라 방울만 고를 수 없습니다.',TARRY],
  ['튀어 올랐다 떨어지는 걸음과 바닥에 마르는 자국','신규 재료의 움직임','공기에 막혀 옆으로 덜 가고 무게로 떨어지는 셈이 두 그림에서 같고 무게만 0.36과 0.40으로 다릅니다. 손에서 흘러 떨어지는 방울과 촉수에서 떨어지는 방울, 촉수가 웅덩이 옆에 남기는 자국까지 한곳에서 그립니다. 「웅덩이에서 튀어 오름」과 「쥔 곳에서 흘러 떨어짐」으로 고릅니다.',TARRY],
  ['옅어지는 작은 십자','기존 재료','가운데 한 칸에서 네 팔이 옅어지는 십자입니다. 빼면 색 8,258칸이 다르고 7,176칸이 눈에 띕니다. 「별빛」의 「끝이 옅은 별」 붓을 끼우면 11,902칸 가운데 3,965칸이 눈에 띄는데, 팔의 길이를 반올림하지 않고 내리면 343칸만 남습니다. 「십자 빛」의 붓은 5,552칸이 눈에 띕니다. 생김새가 「별빛」에 이미 있어 새로 떼지 않았습니다.',CROSSED],
  ['녹아 떨어지는 방울','기존 조각','떨어지는 칸 하나와 그 위의 흐린 칸 하나입니다. 빼면 색 707칸이 다릅니다. 가장 작은 「물방울」을 한 톤 낮춰 끼워도 558칸이 다르고, 두 효과의 「파편」 조각에는 같은 방울이 이미 들어 있습니다. 빙결은 모든 칸이 같고, 서리 파동은 같은 때에 견주면 조각이 끝난 뒤의 한 장 2칸만 다릅니다. 서리 파동의 조각은 끝의 0.7초가 거의 이 방울뿐이라 따로 쓸 수 있습니다. 방울만 필요하면 「물방울」의 「맺혔다가 떨어짐」이 가깝습니다.',MELTING],
  ['불길이 만나는 자리','기존 재료','두 불꽃의 테가 가까우면 사이를 녹여 붙이는 셈입니다. 이음을 빼고 겹치기만 하면 색 75,898칸이 다릅니다. 「장작불」이 같은 셈을 두 그림의 값 그대로 지니고 있어 끼우면 모든 칸이 같습니다. 「넓게 모여 탐」이 모닥불, 「좁고 길게 탐」이 횃불의 값입니다. 두 값을 서로 바꾸면 23,858칸이 다릅니다.',MERGED],
  ['움켜쥐는 손과 뻗어 감기는 촉수, 웅덩이와 고리, 어두운 보랏빛','전용','손가락이 굽고 쥐는 걸음, 촉수가 휘는 걸음, 웅덩이의 물결과 테의 빛, 어느 때 어디서 몇 방울이 튀는지는 그 그림의 것입니다. 방울만 재료로 바꾸고 나머지는 그대로 두었습니다.',TARRY],
  ['십자가 떠오르는 자리와 때, 얼음이 녹는 때, 불길의 수와 키','전용','깃털과 날개를 따라 떠오르는 차례, 얼음마다 방울이 맺히는 때, 장작과 심지에서 솟는 불길의 짜임입니다. 재료 한 장을 얹어 맞추면 십자는 40%까지, 녹는 방울은 43%까지만 겹치고 불길은 81~86%가 겹칩니다.',[...CROSSED,...MELTING,...MERGED]]
];
/** The materials there were already, in the 39 effects whose picture had not been compared: 78 places, thirteen rows. Each brush was laid in by itself, seeds 1, 7, 42, every picture, and then all of an effect at once. The figures are cells
 *  over all those pictures; `laid` is how much of the mark a layer of the material covers, as it comes and as well as it can be fitted. */
const STARRED=['status/petrified','ice/freeze','lightning/lightning-strike','lightning/thunderclap','impacts/shield-block','ice/frost-nova','lightning/chain-lightning','lightning/charge-up','spawn/shatter-death','ice/ice-shatter','explosions/plasma-explosion','scifi/emp-blast','scifi/teleporter-pad','ice/ice-spikes'],
  HALVED=['holy/smite','melee/hammer-smash','status/petrified','lightning/lightning-strike','explosions/grenade','melee/spear-sweep','lightning/charge-up','nature/root-snare','explosions/plasma-explosion','scifi/emp-blast','scifi/teleporter-pad','nature/thorns','spawn/spawn-portal'],
  RUSHED=['melee/heavy-cleave','ice/freeze','lightning/thunderclap','ice/frost-nova','lightning/chain-lightning','fire/fire-ring','scifi/emp-blast','ice/ice-spikes','spawn/spawn-portal'],
  RAYED=['explosions/smoke-bomb','fire/meteor','ice/freeze','lightning/thunderclap','explosions/grenade','ice/frost-nova','lightning/charge-up','explosions/big-explosion','projectiles/flare','ice/ice-shatter','explosions/barrel-explosion','explosions/plasma-explosion','spawn/spawn-portal'],
  GLOWED=['holy/smite','spawn/dissolve-burn','melee/heavy-cleave','projectiles/muzzle-pistol','lightning/lightning-strike','projectiles/muzzle-shotgun','projectiles/cannonball','nature/quake','explosions/nuke'],
  SNOWED=['spawn/dissolve-burn','ice/freeze','ice/frost-nova','explosions/big-explosion','ice/ice-shatter','explosions/plasma-explosion','ice/ice-spikes'],
  RINGED_LATER=['scifi/warp-in','lightning/thunderclap','explosions/big-explosion','explosions/nuke'],
  ROUNDED=['explosions/big-explosion'],
  ZAPPED=['lightning/tesla-coil','lightning/spark-arc','lightning/ball-lightning'],
  BURNT_AWAY=['spawn/dissolve-burn'],CHILLED=['status/petrified','explosions/grenade'];
export const USE_PIECES=[
  ['「별빛」의 속이 찬 별','기존 재료 · 붓','별의 붓을 끼우면 모든 칸과 빛이 같습니다. 빼면 51,815칸이 다릅니다. 어디서 몇 개가 언제 빛나는지는 그림의 것이라, 재료 한 장은 맞춰도 평균 11%만 겹칩니다. 그 자리 그대로 쓰려면 「별 입자」와 「반짝임」 카드에서 그 효과의 조각을 고릅니다. 낙뢰의 별은 「낙뢰 섬광」, 전송 발판의 별은 발판 전체 조각에 다른 그림과 함께 들어 있습니다.',STARRED],
  ['「꼬리 끄는 빛」의 두 토막 꼬리','기존 재료 · 붓','머리와 꼬리를 두 토막으로 긋는 붓이 같습니다. 빼면 72,066칸이 다릅니다. 떠다니는 길은 원본 입자의 셈이고 재료의 움직임은 따로 쓴 것입니다. 재료 한 장은 맞춰도 평균 9%만 겹칩니다. 「떠다니는 빛」 카드의 효과 조각은 같은 때에 견주면 96% 넘게 같은 칸입니다. 전송 발판만 고리와 한 조각입니다.',HALVED],
  ['「꼬리 끄는 빛」의 흰 촉과 점선','기존 재료 · 붓','흰 촉에서 점점 성글어지는 선이 같습니다. 빼면 12,798칸이 다릅니다. 튀어 나가며 빨라지는 걸음은 원본 입자의 셈입니다. 재료 한 장은 맞춰도 평균 10%만 겹칩니다. 효과 조각은 「빛줄기 입자」 카드에 있습니다.',RUSHED],
  ['「굵은 반짝임」의 가는 빛살','기존 재료 · 붓','여덟 갈래 빛살의 붓이 같습니다. 빼면 9,912칸이 다릅니다. 처음 값은 평균 12%, 자리와 크기와 빠르기를 맞추면 평균 43%가 겹칩니다. 대폭발은 64%까지 갑니다. 빛살이 커지고 꺼지는 때와 색은 그림의 것입니다. 효과 조각은 「섬광」 카드에 있고, 신호 섬광은 불꽃 전체 조각에 들어 있습니다.',RAYED],
  ['「깜박이는 불씨」의 붓과 흔들려 오르는 걸음','기존 재료 · 붓과 움직임','십자와 점으로 깜박이는 붓도, 바람에 흔들리며 오르는 셈도 같습니다. 붓을 빼면 31,731칸과 빛 802,650칸이 다르고, 흔들림을 끄면 53,820칸이 다릅니다. 튀는 자리와 수가 달라 재료 한 장은 맞춰도 평균 10%만 겹칩니다. 효과 조각은 「떠오르는 불씨」 카드에 있고 같은 때에 견주면 99% 넘게 같습니다.',GLOWED],
  ['「눈송이」의 다섯 칸 눈','기존 재료 · 붓','한 칸이나 십자 다섯 칸으로 찍는 붓이 같습니다. 빼면 37,334칸이 다릅니다. 같은 붓이 얼음에서는 조각, 연소 소멸과 대폭발에서는 재입니다. 흩날리는 셈은 원본 입자의 것입니다. 재료 한 장은 연소 소멸에서 39%, 다른 여섯은 평균 8%까지 겹칩니다. 효과 조각은 「파편」과 「떨어지는 재」 카드에 있습니다.',SNOWED],
  ['「지면 고리」의 바닥 충격','기존 재료 · 붓과 퍼지는 셈','띠를 칠하는 붓은 넷이 모두 같고, 퍼지는 셈은 전송 등장, 대폭발, 대형 구름 폭발이 같습니다. 천둥 파동은 번개의 앞머리를 따라갑니다. 붓을 빼면 175,195칸이 다릅니다. 재료 한 장을 맞추면 대폭발 87%, 천둥 파동 82%, 대형 구름 폭발 73%가 겹치고, 고리가 여럿이고 서 있는 전송 등장은 13%입니다.',RINGED_LATER],
  ['「튀는 돌멩이」의 달아오른 둥근 돌','기존 재료 · 붓과 움직임','둥근 돌의 명암과 튀며 구르는 셈이 같습니다. 붓을 빼면 235,816칸이 다릅니다. 가운데의 달아오른 빛과 던지는 때는 대폭발의 것입니다. 재료 한 장은 맞춰도 평균 37%가 겹칩니다. 효과 조각은 「돌과 흙」 카드의 「바위 파편」입니다.',ROUNDED],
  ['「튀는 불티」의 곧은 불티','기존 재료 · 붓과 움직임','입자로 뿌리지 않고 때마다 자리를 다시 세어 긋지만, 긋는 식과 떨어져 튀는 셈이 같습니다. 붓을 빼면 12,780칸과 빛 39,431칸이 다릅니다. 코일과 구체의 어디서 몇 개가 튀는지는 그림의 것입니다. 재료 한 장은 맞추면 구형 번개 32%, 상승 전류 12%, 전기 코일 4%가 겹칩니다. 효과 조각은 「튀는 불티」 카드에 있고 같은 때에 견주면 모든 칸이 같습니다.',ZAPPED],
  ['「식는 불방울」의 붓과 솟는 걸음','기존 재료 · 붓과 움직임','식어 가는 불방울과 빠르게 솟는 셈이 같습니다. 붓을 빼면 9,507칸과 빛 31,469칸이 다릅니다. 재료 한 장은 맞춰도 평균 30%가 겹칩니다. 효과 조각은 「타오르는 불꽃」 카드의 「화염 입자」입니다.',BURNT_AWAY],
  ['「흙 알갱이」의 모래와 가라앉는 걸음','기존 재료 · 붓과 움직임','작은 모래 칸과 떨어져 멎는 셈이 같습니다. 빼면 560칸이 다릅니다. 재료의 「흩어져 바닥에 남음」을 맞추면 평균 52%가 겹칩니다. 효과 조각은 「돌과 흙」 카드의 「모래 입자」입니다.',BURNT_AWAY],
  ['「얼음 부스러기」의 끝이 흰 바늘','기존 재료 · 붓','짧은 선 끝에 흰 칸을 찍는 붓이 같습니다. 빼면 9,237칸이 다릅니다. 석화에서는 돌가루, 소형 폭발에서는 쇳조각이고 색은 그림의 것입니다. 재료 한 장은 맞춰도 평균 19%가 겹칩니다. 효과 조각은 「파편」 카드에 있고 석화는 돌 조각도 함께 나옵니다.',CHILLED],
  ['「깎은 바위」의 한 번 튀고 눕는 걸음','기존 재료 · 움직임만','쇳조각이 떨어져 한 번 튀고 미끄러져 눕는 셈이 같습니다. 이 그림의 값을 넣으면 81장의 모든 칸과 빛이 같고, 「맞은 곳에서 떨어져 나옴」의 처음 값이면 10,836칸, 조각을 빼면 50,338칸이 다릅니다. 튀기 전에 공기에 느려지는 것과 쇳조각을 칠하는 붓은 치명타의 것이라, 바위를 얹으면 돌로 보입니다.',['impacts/crit-hit']]
];
const S='smoke.grain',C='smoke.curl',K='spark.streak',M='spark.ember',F='fire.grain',T='fire.torn',P='flame.clean',L='flame.grain',R='stone.facet',H='stone.chip',E='earth.crumb',X='glint.cross',V='glint.star',B='glint.mote',G='glint.broad',N='glint.needle',
  drop='water.drop',ring='water.ring',crown='water.crown',stem='water.stem',foam='water.foam',bubble='water.bubble',bolt='volt.bolt',arc='volt.arc',wrap='volt.wrap',
  shard='ice.shard',splinter='ice.splinter',spike='ice.spike',flake='ice.flake',crack='ice.crack',frost='ice.frost',
  petal='drift.petal',leaf='drift.leaf',feather='drift.feather',snow='drift.snow',
  coin='loot.coin',gem='loot.gem',heart='loot.heart',
  rune='glyph.rune',star='glyph.star',circle='glyph.ring',shaft='beam.shaft',hoop='beam.hoop',cut='blade.cut',echo='blade.echo',sliver='blade.sliver',spark='blow.spark',gash='light.gash',D='dust.roll',heap='billow.hewn',U='fume.cloud',J='fume.band',
  fork='burn.fork',tongue='burn.layer',blob='burn.puff',log='burn.log',glow='burn.ember',smoky='burn.cloud',hewn='rock.hewn',chip='rock.pebble',warmth='blow.warmth',comet='firework.comet',tar='tar.drop';
const line=(verdict,reuse,own)=>({verdict,series:[],reuse:[].concat(reuse||[]),own});
const done=(own,reuse)=>line('적용',reuse,own),keeps=(own,reuse)=>line('전용',reuse,own);
export const verdicts={
  'fire/fireball':done('불덩이의 머리와 둥근 연기',[fork,tongue,glow]),'fire/brazier':done('화로와 받침, 연기와 불티',[log]),'fire/campfire':done('장작과 돌, 연기와 불티',[log]),'fire/candle':keeps('양초, 심지 불꽃'),
  'fire/fire-breath':done('부채꼴로 벌어지는 불길의 자리',[fork,tongue,glow,U]),'fire/fire-ring':done('고리가 번지는 차례와 둥근 연기',[fork,blob,glow,K,B]),'fire/fire-tornado':done('감겨 도는 불길의 가닥',[tongue,blob,U]),'fire/flame-pillar':done('불기둥의 가는 심과 깨지는 바닥',[fork,tongue,glow,D,U,chip,K,E]),
  'fire/flamethrower':done('곧게 뿜는 속심과 불끝의 자리',[tongue,blob,U]),'fire/meteor':done('떨어지는 운석과 구덩이, 낙하 길의 연기',[fork,tongue,blob,glow,D,U,chip,K,E,G]),'fire/spirit-flame':keeps('일렁이는 영혼불'),'fire/torch':done('횃불대, 흐르는 송진과 연기',[log]),
  'water/bubbles':done('기울고 아랫면이 파인 큰 거품과 찢기는 막, 돌 더미와 수면',[drop,bubble]),'water/drip':done('목이 끊기는 방울',[crown]),'water/fountain':done('분수대와 포물선 물줄기',[ring,stem]),'water/geyser':done('물마루와 포말이 놓이는 자리, 물가닥이 휘는 길',[drop,ring,foam,C,heap]),'water/rain-splash':done('빗줄기의 간격',[drop,stem]),'water/ripples':done('수면',[V,B,stem]),
  'water/splash':done('갈라지는 물막',[drop,stem,bubble,hewn]),'water/water-jet':done('세 가닥으로 갈라지는 물줄기와 떨어져 나가는 물덩이',[drop]),'water/water-orb':done('물 구체',[drop,ring,bubble]),'water/waterfall':done('쏟아지는 물줄기와 포말이 놓이는 자리',[drop,ring,foam,hewn,heap]),'water/wave-crash':done('속이 빈 물마루와 찢어진 포말',[drop,ring,V,snow]),'water/whirlpool':keeps('안으로 감기는 물살과 거품'),
  'ice/ice-lance':done('창 몸체',[spike,splinter]),'ice/blizzard-vortex':done('감기는 바람 띠',[frost,snow]),'ice/freeze':done('대상을 덮는 얼음',[shard,splinter,crack,frost,V,B,G,snow]),'ice/frost-breath':done('숨결의 갈래',[splinter]),'ice/frost-nova':done('얼음 고리의 빠르기와 색',[spike,splinter,flake,frost,V,B,G,snow]),
  'ice/ice-crystal':keeps('빛이 꺾이는 결정'),'ice/ice-shatter':done('깨지는 덩어리',[shard,crack,frost,V,K,chip,G,snow]),'ice/ice-spikes':done('줄지어 솟는 차례와 앞뒤',[spike,shard,frost,V,chip,B,snow]),'ice/icicle-fall':done('매달려 떨어지는 고드름',[shard,frost,V]),'ice/snowflake-burst':done('결정이 피고 녹는 순서',[flake,splinter,V]),
  'lightning/lightning-strike':done('내리꽂히는 자리',[bolt,arc,C,K,E,V,B,glow]),'lightning/ball-lightning':done('도는 핵과 떠도는 길',[bolt,arc,K]),'lightning/chain-lightning':done('대상 사이의 경로',[bolt,arc,C,K,V,B]),'lightning/charge-up':done('모이는 핵',[bolt,arc,V,B,K,G]),'lightning/electrified':done('몸 윤곽을 타는 경로',[bolt,arc,wrap]),
  'lightning/plasma-ball':done('유리구와 그 안을 더듬는 길',[bolt]),'lightning/spark-arc':done('오르는 두 기둥',[bolt,K]),'lightning/storm-cloud':done('구름 더미가 놓이는 자리와 번개가 치는 때',[bolt,arc,heap]),'lightning/tesla-coil':done('코일',[bolt,arc,K]),'lightning/thunderclap':done('파동 고리',[bolt,arc,V,K,E,B,G]),'lightning/zap-hit':done('맞은 자리',[bolt,C]),
  'explosions/big-explosion':done('겹치는 폭발의 순서와 자리',[smoky,blob,U,D,fork,glow,K,E,G,snow,chip]),'explosions/barrel-explosion':done('폭발 통과 불이 번지는 자리',[U,D,fork,blob,glow,K,E,G]),'explosions/cartoon-pow':done('만화 별과 글자',[V]),'explosions/dirt-explosion':done('흙을 던지는 순서와 줄로 늘어나는 모래',[D,chip,K]),
  'explosions/firework-burst':done('솟는 폭죽과 꽃잎처럼 번지는 두 겹',[comet,V,G,D,K]),'explosions/firework-rocket':done('솟는 로켓과 야자수 모양의 궤도',[comet,V,G,D,K]),'explosions/grenade':done('짧은 폭발의 순서',[U,D,fork,glow,K,E,B,G,splinter]),'explosions/implosion':keeps('나선 흡입과 반동',B),
  'explosions/nuke':done('버섯 갓과 기둥이 자라는 순서와 크기',[smoky,blob,U,D,K,E,glow]),'explosions/plasma-explosion':done('플라스마 구',[bolt,arc,V,B,G,snow]),'explosions/small-explosion':done('지면을 타는 불길과 연기의 자리',[U,fork,blob,glow,chip,K,E]),'explosions/smoke-bomb':done('연막탄과 퍼지는 순서',[U,K,E,G]),
  'impacts/hit-spark':done('섬광의 심과 갈라지는 쇳가지',[spark,N,gash,warmth]),'impacts/blunt-hit':done('쐐기로 터지는 섬광과 여섯 갈래 가루',[hewn]),'impacts/bullet-impact':done('벽의 균열과 탄흔, 뿜는 먼지',[spark,N,S,hewn,warmth,heap]),'impacts/crit-hit':done('찢기는 별과 고리, 쇳조각',[spark,N,V,hewn]),'impacts/ground-slam':done('초승달 충격파와 균열, 들리는 돌판의 움직임, 먼지가 솟는 자리와 때',[hewn,N,heap,D]),
  'impacts/heavy-landing':done('갈라지는 지면과 두 먼지 고리, 돌을 칠하는 붓',[chip,E]),'impacts/hit-flash':keeps('맞은 몸의 점멸'),'impacts/impact-frame':keeps('화면을 채우는 획'),'impacts/parry':done('맞물리는 두 칼날과 금빛 조각',[N,sliver]),'impacts/ricochet':done('탄환과 파인 홈, 부스러기',[spark,N,warmth]),'impacts/shield-block':done('휘는 방어막',[K,V]),
  'arcane/arcane-beam':done('빛의 밧줄',[B]),'arcane/arcane-missiles':done('다섯 발의 궤도와 화살촉',[R,B]),'arcane/arcane-orb':done('구체와 그 둘레를 도는 꼬리',[V,B]),'arcane/blink-in':done('나선으로 모이는 몸, 세로로 서는 빛',[V,B]),'arcane/blink-out':done('파편이 되는 잔상',[V]),
  'arcane/magic-circle-cast':done('발동하는 차례와 퍼지는 충격 고리',[rune,star,circle,shaft,hoop,V]),'arcane/mana-burst':done('찢기는 파동과 흩어지는 글자',[V,B,G,K]),'arcane/portal':keeps('차원문',B),'arcane/rune-circle':done('넓은 바닥 고리와 도는 차례',[rune,star,V]),'arcane/spell-charge':done('마력 핵과 감기는 줄기',[V,B]),
  'arcane/star-fall':keeps('별의 머리와 해진 꼬리, 착지하는 빛살',B),'arcane/time-stop':keeps('시계'),
  'holy/blessing':done('빛 원뿔과 바닥 고리',[X]),'holy/divine-shield':done('구면 보호막',[X]),'holy/feather-burst':done('깃털이 터지는 순서와 솜깃',[feather,X,V]),'holy/halo':done('도는 금고리',[X]),'holy/heal':done('발밑의 꽃',[X,petal,heart]),
  'holy/heal-aoe':done('새싹과 치유 고리, 치유의 십자와 둥근 반짝임',[shaft]),'holy/holy-pillar':done('해와 기울어 모이는 부채꼴',[shaft,circle,X,feather]),'holy/resurrection':done('펼쳐지는 날개의 짜임',[feather,X,V]),'holy/smite':done('내리꽂히는 빛',[D,V,shaft,chip,K,E,B,glow]),'holy/sunburst':done('도는 햇살',[X]),
  'shadow/black-hole':keeps('휘는 별빛'),'shadow/curse':keeps('해골 각인'),'shadow/dark-explosion':done('소용돌이와 말린 꼬리, 검은 구체와 별, 어둠 조각',[heap,D]),'shadow/eclipse':keeps('일식'),'shadow/grasping-hands':done('움켜쥐는 손과 손가락, 웅덩이와 고리',[tar]),'shadow/hex-sigil':done('유리처럼 깨지는 획',[rune,star]),
  'shadow/life-steal':done('피가 돌아오는 경로',[V,B,drop]),'shadow/necro-skulls':keeps('해골'),'shadow/shadow-flames':done('보랏빛 불꽃',[U]),'shadow/shadow-tendrils':done('뻗어 감기는 촉수, 웅덩이와 고리',[tar]),'shadow/soul-drain':keeps('수정과 영혼 줄기',B),'shadow/void-orb':keeps('공허 구체'),
  'nature/acid-splash':done('산성 물막과 파이는 바닥',[drop]),'nature/boulder':done('떨어지는 바위',[D,V,chip,K,E]),'nature/earth-spike':done('솟는 바위 가시',[D,V,chip,K,E]),'nature/healing-bloom':done('꽃이 피는 순서와 꽃술',[petal,B]),'nature/leaf-storm':done('도는 바람',[leaf]),
  'nature/poison-cloud':keeps('낮게 깔리는 독구름'),'nature/quake':done('갈라지는 틈과 세 번의 흔들림',[D,chip,K,E,glow]),'nature/root-snare':done('뿌리',[D,V,leaf,chip,E,B]),'nature/spore-burst':done('버섯갓과 솜털 연무',[V,B]),'nature/thorns':done('가시와 줄지어 솟는 차례',[D,V,leaf,chip,E,B]),
  'nature/tornado':done('회오리 기둥과 구름 고리가 도는 길, 나뭇가지',[leaf,H,hewn,heap]),'nature/toxic-puddle':done('독 웅덩이',[crown,stem,bubble]),'nature/vine-whip':done('덩굴과 가시, 파이는 바닥',[hewn]),
  'weather/aurora':keeps('빛의 장막 배경'),'weather/blizzard':done('바람에 밀리는 배경과 눈덩이',[snow]),'weather/cherry-blossoms':done('바람 배경과 온전한 꽃송이',[petal]),'weather/clouds':keeps('구름 배경'),'weather/falling-leaves':done('돌풍 배경',[leaf]),
  'weather/fireflies':done('풀밭과 반딧불이가 도는 길',[V,B]),'weather/fog':keeps('안개 배경'),'weather/god-rays':keeps('빛내림 배경'),'weather/rain':done('비 배경',[ring,crown]),'weather/shooting-stars':done('밤하늘과 유성의 머리',[V,B]),'weather/snow':done('눈 배경과 둔덕',[snow,flake]),'weather/storm':done('폭풍 배경',[ring,bolt]),
  'spawn/coin-drop':done('구르는 경로',[V,coin]),'spawn/disintegrate':done('몸이 조각나는 순서',[V,B]),'spawn/dissolve-burn':done('타서 사라지는 몸과 한 칸짜리 모래',[M,K,glow,snow,blob,E]),'spawn/egg-hatch':keeps('알',B),'spawn/poof':done('아래부터 비는 연기',[V,S]),
  'spawn/respawn-beam':done('몸을 그리는 고리와 되살아나는 몸',[shaft,V,B]),'spawn/shatter-death':done('얼어 깨지는 몸',[spike,splinter,frost,V]),'spawn/soul-rise':done('물결치는 영혼',[V,B]),'spawn/spawn-portal':done('소환문',[U,V,K,chip,B,G]),'spawn/summon-rise':done('솟는 괴물과 구멍',[rune,circle,blob,glow,C,S,K,E,chip]),
  'moves/arrow-shot':done('사람과 활, 화살과 지푸라기',[C,R,K,gash]),'moves/dash-strike':done('사람과 돌진 자세, 칼이 쓸고 간 면',[C,R,K,gash]),'moves/earth-stomp':done('사람과 솟는 돌기둥, 번지는 균열',[S,H,E]),'moves/holy-smite':done('사람과 빛의 망치, 거르지 않은 연기',[R,X,C]),'moves/ice-lance-throw':done('사람과 얼음 창',[spike,flake,R,C]),
  'moves/lightning-call':done('사람과 부르는 자세, 거르지 않은 연기',[bolt,arc,circle,R]),'moves/meteor-call':done('운석 몸체와 구덩이, 거르지 않은 연기',[R,E,T,P,C,K]),'moves/pistol-shots':done('사람과 권총, 탄피와 지푸라기',[C,R,K,T,gash]),'moves/sword-combo':done('사람과 세 번의 베기, 솟는 불기둥',[C,R,K,P,gash]),
  'melee/claw-swipe':done('세 발톱 자국',[sliver]),'melee/dagger-flurry':done('여섯 획의 순서',[N,cut,sliver]),'melee/double-slash':done('끊긴 틈과 네 갈래 섬광',[N,cut,echo,sliver]),'melee/hammer-smash':done('망치와 타격면, 균열',[D,V,chip,K,E,B]),'melee/heavy-cleave':done('큰 칼자국과 균열',[D,V,chip,K,E,B,glow]),
  'melee/scythe-reap':done('낫의 궤도',[N,C]),'melee/spear-sweep':done('창의 궤도와 자국',[D,V,K,E,B]),'melee/spin-slash':done('도는 칼자국',[N,sliver]),'melee/sword-slash':done('베는 때와 자국이 놓이는 자리',[cut,echo,sliver,N]),'melee/thrust':done('찌르는 창과 고리',[sliver]),'melee/uppercut':done('올려치는 자국과 별',[sliver]),'melee/whip-crack':done('채찍의 궤도',[N]),
  'projectiles/arrow':keeps('화살'),'projectiles/bullet-tracer':keeps('탄두와 금빛 선'),'projectiles/cannonball':done('포탄과 포구에서 풀리는 연기의 자리',[U,K,glow]),'projectiles/energy-disc':done('도는 원반',[B]),'projectiles/flare':done('신호탄',[U,J,V,K,G]),'projectiles/homing-missile':done('미사일과 궤도',[U,J,D,fork,glow,chip,K,E]),
  'projectiles/laser-bolt':keeps('감기는 빛띠'),'projectiles/magic-missile':done('마법탄의 별과 감기는 빛',[N,B]),'projectiles/muzzle-pistol':done('총구 불꽃',[U,J,K,glow]),'projectiles/muzzle-shotgun':done('넓은 총구 불꽃',[U,J,K,glow]),'projectiles/muzzle-smg':done('세 번의 총구 불꽃',[B,S]),
  'projectiles/plasma-shot':done('녹색 핵',[wrap]),'projectiles/rocket':keeps('추진체와 마름모 불꽃, 휘저어진 분사 연기'),
  'scifi/emp-blast':done('꺼지는 장치',[bolt,arc,C,K,V,B]),'scifi/energy-core':keeps('에너지 코어'),'scifi/force-field':keeps('유리 돔. 안쪽 반사는 십자 빛이 아닙니다'),'scifi/glitch':keeps('화면 오류'),'scifi/hologram':keeps('홀로그램'),'scifi/jetpack':done('추진 불꽃',[U,blob,glow,K]),
  'scifi/laser-grid':keeps('광선 격자'),'scifi/scanner':keeps('판독선'),'scifi/teleporter-pad':done('금속 발판과 빛 우물',[shaft,hoop,B,V]),'scifi/tractor-beam':done('감겨 오르는 길과 렌즈, 돌에 비치는 빛',[hewn,shaft,hoop]),'scifi/warp-in':done('빛줄기로 나타나는 몸',[V,B,shaft,D,K]),'scifi/warp-out':done('빛줄기로 풀리는 몸',[B,V]),
  'status/bleeding':done('맥박에 맺히는 상처',[drop,crown,stem]),'status/burning':keeps('몸을 타는 불길과 연기'),'status/charmed':done('두 번 뛰는 박자와 도는 길',[heart,V]),'status/confused':done('물음표와 나선',[N]),'status/cursed':keeps('해골 연기'),'status/frozen':done('몸을 덮는 서리',[splinter]),
  'status/haste':keeps('몸의 잔상'),'status/petrified':done('돌이 되는 몸',[H,E,chip,V,B,splinter]),'status/poisoned':done('몸에서 늘어지는 독',[bubble]),'status/rage':keeps('열기와 갈라지는 바닥'),'status/sleep':keeps('글자'),'status/slowed':keeps('유리 시계'),'status/stunned':keeps('도는 별과 새'),
  'ui/achievement':keeps('금메달과 글자'),'ui/coin-collect':done('빨려 드는 동전과 쌓이는 숫자',[N]),'ui/combo-counter':done('숫자와 막대',[N]),'ui/confetti':done('종이와 리본',[B]),'ui/countdown':keeps('숫자와 고리'),'ui/crit-number':done('숫자',[N]),
  'ui/damage-number':keeps('숫자'),'ui/exclamation':keeps('느낌표'),'ui/health-bar-hit':done('체력 칸',[N,heart]),'ui/heart-lost':done('갈라지는 하트 칸',[N,heart]),'ui/level-up':done('글자와 바닥으로 모여드는 빛',[shaft,hoop,X,N]),'ui/quest-complete':keeps('도장과 천'),
  'pickups/chest-open':done('상자와 쌓인 동전',[gem,V]),'pickups/coin-spin':done('도는 박자',[V,coin]),'pickups/collect-burst':keeps('한 식으로 그리는 별빛 조각과 두 고리, 날아간 자국'),'pickups/crystal-shard':done('호박석의 금과 깨지는 빛',[gem,V,N]),'pickups/gem-spin':done('도는 박자',[V,gem]),'pickups/heart-pickup':done('뛰는 박자와 작은 하트',[V,heart]),
  'pickups/key-glint':done('열쇠',[V]),'pickups/loot-beam':done('수정과 검, 옆으로 새는 빛살',[shaft,B]),'pickups/potion':keeps('유리병'),'pickups/power-star':done('도는 별',[V]),'pickups/xp-orb':done('꼬리가 휘는 구슬',[V]),
  'transitions/blinds':done('화면을 덮는 나무판',[G]),'transitions/burn-away':keeps('화면을 태우는 가장자리',M),'transitions/crt-off':done('접히는 화면',[G]),'transitions/diamond-wipe':done('화면을 덮는 보석',[G]),'transitions/glitch-wipe':keeps('화면을 덮는 신호 띠'),
  'transitions/iris':done('조리개',[G,B]),'transitions/pixel-dissolve':done('화면을 덮는 칸',[G]),'transitions/shatter-wipe':done('화면을 덮는 유리',[G,B]),'transitions/slash-wipe':done('화면을 가르는 절단면',[G,B]),'transitions/star-iris':done('화면을 여닫는 별',[G]),
  'critters/bat':keeps('박쥐'),'critters/bird':keeps('새'),'critters/butterfly':keeps('나비',B),'critters/eyeball':keeps('눈알'),'critters/fish-school':keeps('물고기'),'critters/flying-skull':done('해골과 턱의 움직임, 불을 뱉는 때',[blob]),'critters/frog':keeps('개구리',S),'critters/ghost':keeps('유령'),
  'critters/jellyfish':keeps('해파리'),'critters/slime':keeps('슬라임'),'critters/snake':keeps('뱀'),'critters/wisp':done('도깨비불의 몸과 꼬리, 불을 흘리는 때',[blob])
};
// the band on the ground is no kit material: it is in the library as the basic material part-ring
for(const id of [...RINGED,...RINGED_LATER])verdicts[id].reuse.push('part-ring');
for(const id of BURNT)verdicts[id].reuse.push('floor.scorch');
// what is left belongs to one of the batches to come
for(const {name,effects} of NEXT)for(const id of effects)verdicts[id].series.push(name);

/** What three drawings or more paint in one way and is still no candidate: small, or without a cell of colour. What was seen of it, and what there is for its part. */
export const SMALL=[];
/** What exactly two drawings paint in one way and nobody can choose yet. Left out one at a time, seed 1, every third picture; the figures are in the order of the effects. */
export const PAIRS=[];
