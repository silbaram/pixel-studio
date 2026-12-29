// Five effects in style A beside the drawings that were confirmed first. The page runs on the code of ../remake-64: a drawing keeps its
// number for good, 0 the original, 1 the drawing confirmed first, 3 the draft of this folder. One number twice is one drawing with the
// grey figure on the left and the new one on the right.
// `hits` are the frames on which the original strikes its target; `marks` are the other moments the drawing has to be on time for.
// Two of them were drawn a second time, `revised` with the number 4. That drawing is confirmed and stands in the picker as `edition`,
// beside the one confirmed first. The first drafts and the three other effects are in no list. `span` is the stretch of the second
// drawing that is looked at again and again.
// `moments(seed)` gives the buttons where a moment depends on the seed; `keys` are then those of the seed the page opens with.
// Shared by this comparison, its worker, the approved comparison (the way in from there) and the tests.
import {index} from '../remaining-review/catalog.js';
import {arrivals} from './arrivals.js';
export {pairName} from '../remake-64/catalog.js';

const ref=(id,name)=>({name,href:'../../docs/design-system/catalog.html?id='+id});
const contact=ref('fire.contact','불 명중'),cool=ref('fire.cool','불 잔상 소멸'),flight=ref('fire.flight','불 비행 잔상'),ground=ref('smoke.ground','지면 연막'),burst=ref('smoke.burst','폭발 후 연기'),trail=ref('smoke.trail','이동 연기 흔적'),bolt=ref('lightning.hit','번개 명중'),path=ref('lightning.trail','번개 잔상');
const LIST=[
  {key:'rocket-launcher',edition:'piercing-blast',revised:'remake-69/rocket-launcher-a2.js',span:[30,52],pose:37,hue:'#ff9b5e',hits:[35],marks:[18,179],refs:[contact,cool,flight,trail,burst,ground],
    keys:[[0,'처음'],[17,'발사 직전'],[18,'발사'],[27,'처졌다 가속'],[34,'타격 직전'],[35,'타격 정점'],[37,'뒤로 뚫림'],[41,'식는 중간'],[44,'무거운 파편'],[50,'불이 식음'],[62,'늦은 연기'],[98,'기우는 연기'],[133,'남은 불'],[179,'그을음 해제'],[196,'끝']],
    fix:'로켓 코가 F35에 표적 겉면에 정확히 닿습니다. 불길은 날아온 방향으로 표적을 뚫고 나가고, 일부만 뒤로 되튑니다. 바닥 먼지는 폭압에 먼저 밀려납니다. 무거운 동체 조각과 돌은 늦게 떠서 천천히 돌며 떨어지고, 연기는 불이 식은 뒤 진행 방향으로 기울어 오릅니다.',
    again:'A 확정판은 흰빛을 F35~36 접점에만 두고, F37부터 노랑 · 주황 · 진홍으로 한 장씩 식힙니다. 뒤쪽 불부터 꺼지고, 동체 조각은 달궈진 색으로 튀었다가 불이 꺼질 때 쇠 색으로 돌아옵니다.',
    gap:'기존 확정판은 폭발이 사방으로 고른 별 모양이고, F34에 이미 로켓 코가 표적 가운데까지 들어가 있습니다.',lack:'쇠로 된 로켓과 동체 조각에 맞는 A 기준작은 아직 없습니다.'},
  {key:'earth-stomp',pose:17,hue:'#e0a56c',hits:[15],marks:[2],refs:[ground,burst,cool],
    keys:[[0,'처음'],[1,'발 구름 직전'],[2,'발 구름'],[3,'눌린 지면'],[9,'달리는 지반'],[14,'타격 직전'],[15,'타격 정점'],[17,'솟은 돌'],[24,'떨어지는 돌'],[37,'금의 빛'],[47,'무너짐'],[68,'가라앉음'],[103,'끝']],
    fix:'발이 닿은 F2~3에는 땅이 눌리기만 합니다. 눌린 가장자리가 풀리면서 돌판이 차례로 들리고, 표적에 가까울수록 커집니다. F14까지는 표적 밑이 부풀기만 하고 F15에 돌기둥이 뚫고 나옵니다. 큰 돌은 천천히 돌다 떨어져 먼지를 내고, 잔돌은 높이 튑니다.',
    gap:'기존 확정판은 돌기둥이 F14에 이미 다 솟아 있어 타격이 한 장 먼저 보입니다. 발에서 표적까지 가는 힘은 가는 금으로만 보입니다.',lack:'바위에 맞는 A 기준작은 아직 없습니다. 먼지는 확정한 지면 내리찍기처럼 가장자리가 옅은 연기입니다.'},
  {key:'arcane-beam',pose:21,hue:'#b98cff',hits:[3,21],marks:[],refs:[bolt,path,contact],
    keys:[[0,'처음'],[2,'첫 맥동 직전'],[3,'첫 맥동 정점'],[5,'위로 튕김'],[9,'되밀림'],[16,'둘째 맥동'],[20,'둘째 직전'],[21,'둘째 정점'],[23,'아래로 튕김'],[27,'되밀림'],[35,'이음매']],
    fix:'손에서 표적 겉면까지 한 줄기로 이어지고 끊기지 않습니다. 두 맥동은 줄기를 따라가는 매듭입니다. 매듭 앞은 가늘게 당겨지고 뒤는 느슨해집니다. F3과 F21에 표적에 눌려 납작해진 다음 갈래로 되튕깁니다. 첫 번째는 위로, 더 무거운 두 번째는 아래로 꺾입니다.',
    gap:'기존 확정판은 광선이 늘 같은 굵기로 꼬여 있어 힘이 언제 닿는지 읽기 어렵고, 표적 앞의 흰 빛이 큽니다.',lack:'마력에 맞는 A 기준작은 아직 없습니다. 흰 심이 먼저 꺼지고 색 길이 남는 번개의 순서를 보라색으로 옮긴 해석입니다.'},
  {key:'arcane-missiles',edition:'splintering-darts',revised:'remake-69/arcane-missiles-a2.js',span:[20,46],pose:36,hue:'#c79bff',hits:[24,26,29,33,36],marks:[],refs:[contact,flight,bolt,path],
    keys:[[0,'처음'],[14,'갈라지는 탄'],[23,'1발 직전'],[24,'1발 어깨'],[25,'2발 직전'],[26,'2발 옆구리'],[28,'3발 직전'],[29,'3발 가슴'],[32,'4발 직전'],[33,'4발 허리'],[35,'5발 직전'],[36,'5발 심장'],[38,'되튐'],[44,'여운'],[52,'끝']],
    fix:'다섯 발이 저마다 다른 길로 들어와 다른 자리에 꽂힙니다. 어깨는 위에서, 옆구리는 아래에서, 가슴은 곧게, 허리는 가파르게, 마지막은 높이 돌아 심장에 닿습니다. 닿은 장에 멈춰 조각이 온 길로 튀고, 금 간 자국이 표적과 함께 흔들립니다. 마지막 한 발에 자국 다섯이 다시 켜졌다 터집니다.',
    again:'A 확정판은 길과 맞는 자리가 A 시안과 같습니다. 어느 탄도 맞는 장 전에는 표적에 닿지 않습니다. 닿은 자리는 한 장만 희게 눌리고 온 길로 찢겨 튄 뒤 비워집니다. 옆구리는 좁고 길게, 가슴은 넓고 납작하게, 허리는 가파르게 튑니다. 마지막 발은 두 배 가까이 천천히 식으며 표적 뒤로 뚫고 나가고, 무거운 조각이 바닥에 떨어집니다.',
    gap:'기존 확정판은 다섯 발이 거의 같은 길로 들어와 같은 둥근 섬광을 냅니다. 몇 번 맞았는지 세기 어렵습니다.',lack:'마력에 맞는 A 기준작은 아직 없습니다. 확정한 재료 「뾰족한 마법탄」의 앞이 뾰족하고 뒤로 두 갈래가 감기는 모양을 이었습니다.'},
  {key:'life-steal',pose:31,hue:'#ff6f6a',hits:[1],marks:[48],refs:[cool,contact],
    // the drops of the original and of the confirmed drawing are torn off and come home on other frames, so these say whose they are
    moments:seed=>{const home=arrivals(seed),last=home.at(-1);return [[0,'타격 직전'],[1,'타격 정점'],[3,'매달린 방울'],[11,'A 시안 팽팽한 줄'],[14,'A 시안 끊김과 되튐'],[21,'A 시안 차례로 끊김'],[home[0],'A 시안 첫 도착'],[home[3],'A 시안 넷째 도착'],[last,'A 시안 마지막 도착'],[last+4,'A 시안 반동'],[48,'표적 색 복귀'],[56,'가라앉음'],[65,'끝']];},
    fix:'방울이 표적에 뿌리내린 줄에 매달립니다. 시전자가 당기면 줄이 가늘고 옅게 펴지며 떨리고, 표적의 살갗이 뾰족하게 끌려 나옵니다. 끊어지면 표적 쪽 토막은 상처로 되감기고, 풀린 끝은 방울을 뒤쫓으며 감깁니다. 시전자에게 닿으면 납작하게 눌려 몸 반대편으로 밀려 나가고, 뒤로 갈수록 세집니다.',
    gap:'기존 확정판은 방울이 저절로 떨어져 똑같은 빛줄기 일곱 개로 도착합니다. 표적에서 뽑히는 힘과 시전자의 반동이 약합니다. 방울이 도착하는 장도 판마다 다릅니다. 「A 시안」이 붙은 장면은 A 시안의 장이고, 넷째와 마지막 도착은 시드에 따라 한 장 달라집니다.',lack:'피에 맞는 A 기준작은 아직 없습니다. 다섯 원칙만으로 그린 해석입니다.'},
];
export const studies=LIST.map(s=>{const own=index[s.key];return {...own,...s,keys:s.moments?.(own.seed)??s.keys,draft:'../remake-69/'+s.key+'-a.js',base:'remake-'+own.folder+'/'+s.key+'.js',
  // which numbers stand in the picker, and the newest drawing, which the button of the study shows
  editions:{1:own.approved,...(s.edition?{4:s.edition}:{})},latest:s.revised?4:3,names:['오리지널','기존 확정판','','A 시안','A 확정판'],pairs:['13','013','03','33',...(s.revised?['134','14','34','44','04','014']:[])],
  fix:s.again?s.fix+' '+s.again:s.fix,
  state:s.edition?'A 확정판과 기존 확정판을 모두 완성 효과에서 고를 수 있습니다. A 시안은 등록하지 않았고 이 비교판에만 있습니다.':'기존 확정판만 완성 효과에서 고를 수 있습니다. A 시안은 등록하지 않은 시안입니다.'};});
export const study=Object.fromEntries(studies.map(s=>[s.key,s]));
/** The studies that are still a draft, by the confirmed drawing that stands in the approved comparison. */
export const trials=new Map(studies.filter(s=>!s.edition).map(s=>[s.approved,s]));
/** The two others stand there under both of their confirmed drawings. */
export const byEdition=new Map(studies.filter(s=>s.edition).flatMap(s=>Object.values(s.editions).map(id=>[id,s])));
/** The original beside a confirmed drawing of this page. */
export const settledPair=id=>'0'+Object.entries(byEdition.get(id).editions).find(([,own])=>own===id)[0];
/** The ways in from the approved comparison. Seed, frame and ground are added there. */
export const links=s=>[...(s.revised?[['기존 확정판 · A 시안 · A 확정판 나란히','134'],['기존 확정판과 A 확정판 비교','14']]:[]),['기존 확정판과 A 시안 비교','13'],['원본 · 기존 확정판 · A 시안 나란히','013'],['기존 인물과 새 인물 비교',String(s.latest).repeat(2)]].map(([text,pair])=>({text,href:'../remake-69/index.html?effect='+s.key+'&pair='+pair+'&actor=1'}));
