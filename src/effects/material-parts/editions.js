import {approvedSeries} from './approved-series.js';
import {remakeSource} from './remakes.js';
// Redrawn versions of an original effect that a person picks by name. Unlike
// `quality`, nothing here is ever filled in: a layer without `edition` keeps
// the drawing it had, and removing the field brings that drawing back.
import {B,clamp,cycle,ease,fit,mix,noise,noise2,P,PF,rand,Rng,rng,scale,smooth,TAU,tileFbm,tileNoise,WHITE} from '../../../upstream/src/core/index.js';
import {FIRE_RAMP,GRAVITY,SMOKE_RAMP} from '../../../upstream/src/core/sim.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {meta as ball} from '../../../upstream/src/fx/lightning/ball-lightning.js';
import {crackle,zigzag,stroke} from '../../../upstream/src/fx/lightning/_lib.js';
import {strokeArc} from '../../../upstream/src/fx/scifi/_lib.js';
import {bolt,forks} from '../../../upstream/src/core/index.js';
import {meta as pillar} from '../../../upstream/src/fx/fire/flame-pillar.js';
import {meta as jet} from '../../../upstream/src/fx/fire/flamethrower.js';
import {meta as fireBreath} from '../../../upstream/src/fx/fire/fire-breath.js';
import {create as createBomb,meta as bomb} from '../../../upstream/src/fx/explosions/smoke-bomb.js';
import {meta as breath} from '../../../upstream/src/fx/ice/frost-breath.js';
import {meta as shot} from '../../../upstream/src/fx/projectiles/cannonball.js';
import {meta as nova} from '../../../upstream/src/fx/ice/frost-nova.js';
import {meta as freeze} from '../../../upstream/src/fx/ice/freeze.js';
import {meta as shatter} from '../../../upstream/src/fx/spawn/shatter-death.js';
import {meta as warp} from '../../../upstream/src/fx/scifi/warp-in.js';
import {cloud,Smoke} from '../../../upstream/src/fx/projectiles/_lib.js';
import {Panes} from '../../../upstream/src/fx/ice/_lib.js';
import {BACK_LAYERS,flameTongue,hotFirst,LAYERS,noiseFor,pnoise} from '../../../upstream/src/fx/fire/_lib.js';
import {lobe} from '../../../upstream/src/fx/explosions/_lib.js';
import {materialById,styleEditions} from '../material-options.js';
import {redrawnOf} from '../basic-materials/edition.js';
import {createFrostStrands,frostLight} from './frost-strands.js';
import {breathRun,meteorRun,tornadoRun} from './fire-runs.js';
import {burstLooks,createBreathFire,createBurstFire,createFlameMasses,createMeteorFire,createTornadoFire} from './flame-masses.js';
import {createTipFire} from './jet-tip.js';
import {createHeldArcs,heldCall} from './held-arcs.js';
import {createBodySparks,createChargeSparks,createPlasmaArcs,createPulseArcs,createShortArcs,createSparks,createThunderSparks,restCalls} from './short-arcs.js';
import {createPartedArcs,createPlainArcs} from './parted-arcs.js';
import {createHeapedChips,createIceChips,createIcePieces,createSnowClumps,createSnowMist,heapLook,iceCalls,iceLooks} from './ice-chips.js';
import {airCalls,createBlockPieces,createFootChill,createLanceMist,createLanceWake} from './ice-air.js';
import {createFrayedStream,createHollowWave,createNeckedJet,createSurgingColumn,createTornFoam,waterCalls} from './water-forms.js';
import {createCoiledCloud,createLongGusts,createSweptDust,draggedLooks,windCalls} from './wind-forms.js';
import {createBentShell,createFoldedVoid,createRisenVeil,createWoundDisc,energyCalls} from './energy-forms.js';
import {createFloorSurge,createGatheredStrands,createOrbitTrails,createPointedBolt,createTornPulse,magicCalls} from './magic-forms.js';
import {createClosedCloud,createHeapedClods,createLowSurge,createNarrowBolt,createSkimmedDust,skimmedLook} from './second-forms.js';
import {crackLooks,createHeavedSlabs,createOpenCracks,createSplitStones,createThrownClods,earthCalls} from './earth-forms.js';
import {createLitArcs} from './lit-arcs.js';
import {createBurstBolts} from './burst-bolts.js';
import {createBlastSmoke,createBombSmoke,createSmokeMasses} from './smoke-masses.js';
import {createBlastDraft,createBlastFourth,createBlastThird,createBombDraft} from './smoke-drafts.js';
import {createDirtDust,createDustMasses,createGunBall,createGunSmoke} from './shot-dirt.js';
import {createQuickMasses} from './quick-masses.js';
import {Painter} from '../../../upstream/src/core/painter.js';
import {createImpactSmoke,impactLooks} from './impact-smoke.js';
import {airLooks,createAirHaze,createFloorDust,floorLooks} from './role-smoke.js';
import {createScorchHaze,createSpotDust,scorchLook,spotLooks} from './spot-dust.js';
import {createExplosionSmoke,explosionLooks} from './explosion-smoke.js';
import {createShotSmoke,shotLooks} from './shot-smoke.js';
import {shotRun} from './shot-runs.js';
import {createSteadyParticles,createSteadySmoke,steadyLooks} from './steady-smoke.js';
import {closings,createClosingSmoke} from './closing-smoke.js';
import {curl,steadyPuff,steadyRuns,whirl} from './steady-runs.js';
import {blastLooks,createBlastFire,createPlumeFire} from './blast-fire.js';
import {createBreathTongue,createFannedFire,createRingFire,createShedFire,createTailFire} from './fire-tongues.js';
import {pillarRun,ringRun} from './tongue-runs.js';
import {ballsOf,blastRuns} from './blast-runs.js';
import {createOpenHaze,openLooks} from './open-haze.js';
import {burstLooks6,createBurstHaze,createFallenDust,createFloorMist,dustLooks,mistBirth,mistLooks} from './mist-dust.js';
import {builtInLooks,builtInRuns,createBuiltInSmoke,discsOf,shadowColours,shadowPuff,shadowTones} from './built-in-smoke.js';

const heldPath=Object.freeze({
  id:'held-path',label:'경로 유지',
  hint:'구체가 바닥으로 번개를 내리는 네 장 동안 같은 길을 유지하고 심만 가늘어집니다.'
});
const narrowGlow=Object.freeze({
  id:'narrow-glow',label:'좁은 발광',
  hint:'밝은 배경에서 눈꽃의 가지가 더 잘 보입니다. 어두운 배경에서는 후광이 줄어듭니다.'
});
const slimCore=Object.freeze({
  id:'slim-core',label:'좁은 흰 심',
  hint:'기둥 안의 넓은 흰 면을 좁혀 세로로 흐르는 불꽃의 결이 보입니다. 분출하는 순간, 불꽃의 윤곽과 발광은 원본과 같습니다.'
});
const variedTongues=Object.freeze({
  id:'varied-tongues',label:'크고 작은 불끝',
  hint:'줄기 위의 불끝을 굵고 가는 갈래로 나누고 밝은 심을 줄여 밝은 배경에서도 구분됩니다. 분사 줄기, 끊겼다 이어지는 때, 연기와 발광은 원본과 같습니다.',
  room:[1,2,1,2]
});
const rollingLumps=Object.freeze({
  id:'rolling-lumps',label:'크고 작은 덩이',
  hint:'연막을 크기와 말리는 방향이 다른 덩이로 그리고, 옅어질 때 둥근 점 대신 찢긴 결로 흩어집니다. 투척과 착지 섬광, 바닥을 덮는 범위와 옅어지는 때는 원본과 같습니다.',
  room:[0,0,0,1]
});
// The second drawing of it, confirmed as a version of its own next to the first.
const rollingLumps2=Object.freeze({
  id:'rolling-lumps-2',label:'크고 작은 덩이 2차',
  hint:'크고 작은 덩이에서 바닥의 옅은 연기를 더 오래 남겨 연막탄이 일찍 드러나지 않습니다. 늦게 나오는 덩이도 서서히 짙어집니다.',
  room:[0,0,0,1]
});
const curlingSmoke=Object.freeze({
  id:'curling-smoke',label:'말려 오르는 연기',
  hint:'중앙 기둥과 좌우 연기를 크기와 높이가 다른 덩이로 그리고, 불에서 남은 연기를 붉은 기운에서 회색으로 이어 찢긴 결로 모읍니다. 섬광, 충격파, 불꽃, 파편, 불티와 그을음은 원본과 같습니다.'
});
// The fourth drawing of it, confirmed as a version of its own next to the first.
const curlFourth=Object.freeze({
  id:'curling-smoke-4',label:'말려 오르는 연기 4차',
  hint:'말려 오르는 연기에서 기둥 밑과 양쪽 바닥의 먼지를 더 오래 남기고 한쪽 쏠림을 줄였습니다. 바닥의 먼지는 기둥에 이어지고, 기둥이 떠오르면 함께 옅어집니다.'
});
// Its second and third drawing are still under review. No list in the editor
// offers a draft. A document that already names one draws it.
const curlDraft=Object.freeze({
  id:'curling-smoke-2',label:'말려 오르는 연기 2차 · 검토 중',
  hint:'확정된 말려 오르는 연기에서 양쪽의 낮은 먼지를 더 오래 남기고 끝에 남는 조각을 부드럽게 푼 검토안입니다.'
});
const curlThird=Object.freeze({
  id:'curling-smoke-3',label:'말려 오르는 연기 3차 · 검토 중',
  hint:'2차에서 기둥 밑동과 약한 쪽 바닥에 얇은 먼지를 남기고 한쪽으로 쏠린 연기를 덜어 낸 검토안입니다.'
});
// Meant for bright backgrounds. The strands of the frost breath are one layer,
// the light over them two others.
const clearStrands=Object.freeze({
  id:'clear-strands',label:'선명한 갈래',
  hint:'밝은 배경용입니다. 찬 바람의 갈래가 바탕과 더 잘 구분되고, 어두운 배경에서는 둘레의 빛이 줄어듭니다. 전체 효과에는 갈래(픽셀 무늬), 선형 광원, 발광의 세 재료가 함께 바뀝니다. 재료를 따로 쓸 때는 셋 다 이 버전으로 고르세요.'
});
// The gun smoke and the ball of the cannon shot are two layers. The ball is one
// of its circles.
const rollingShot=Object.freeze({
  id:'rolling-gunsmoke',label:'말리는 포연',
  hint:'겹친 원판 대신 크기가 다른 덩이가 말리며 이어지고, 탄에는 밝은 테두리와 뜨거운 꼬리가 생깁니다. 발사 시점, 궤적과 길이는 원본과 같습니다. 재료를 따로 쓸 때는 구름과 탄(원과 타원)을 함께 고르세요.'
});
// Both reach one cell past the original: the cloud below, the ball above and on the right.
const rollingCloud=Object.freeze({...rollingShot,room:[0,0,0,1]}),rollingBall=Object.freeze({...rollingShot,room:[0,1,1,0]});
const risingDirt=Object.freeze({
  id:'rising-dirt',label:'솟는 흙먼지',
  hint:'크고 작은 흙먼지가 구덩이에서 이어져 솟고 바닥으로 번진 뒤 찢기며 걷힙니다. 파편, 섬광, 충격파와 구덩이는 원본과 같습니다.',
  room:[0,0,0,1]
});
// The smoke of three impacts, drawn by one function. The one of the thunderclap
// is still under review.
const windingHaze=Object.freeze({
  id:'winding-haze',label:'감기는 잔연 · 검토 중',
  hint:'방전 뒤에 남은 연기가 바닥에서 풀려 한 줄기로 감겨 오르고, 고리가 지난 자리에는 크고 작은 먼지가 낮게 깔립니다. 번개, 고리, 불티와 그을음은 원본과 같습니다.'
});
const slamDust=Object.freeze({
  id:'slam-dust',label:'눌려 번지는 먼지',
  hint:'맞은 자리에서 먼지가 낮게 밀려 나가고 가운데는 바닥과 이어진 채 솟습니다. 망치 궤적, 섬광, 충격 돔, 고리, 돌과 균열은 원본과 같습니다.'
});
const carriedDust=Object.freeze({
  id:'carried-dust',label:'쏠려 솟는 먼지',
  hint:'바위가 날아온 방향으로 먼지가 길게 끌리고 기둥도 그쪽으로 기웁니다. 바위, 파편, 섬광, 고리와 땅의 자국은 원본과 같습니다.'
});
const version=(id,label,hint,room)=>Object.freeze({id,label,hint,...room&&{room}});
const reviewed=(id,label,...rest)=>version(id,label+' · 검토 중',...rest);
// The first bundle after them: dust thrown up from the floor and haze that a
// discharge leaves in the air.
const struckDust=version('struck-dust','꽂혀 퍼지는 먼지',
  '빛이 꽂힌 자리에서 먼지가 양쪽으로 낮게 밀려나고 구덩이 위에는 작은 더미가 남습니다. 빛기둥, 고리, 균열과 돌은 원본과 같습니다.',[1,0,0,0]);
const cleftDust=version('cleft-dust','갈라 밀리는 먼지',
  '날이 박힌 자리에서 먼지가 베는 방향으로 더 멀리, 낮게 밀립니다. 궤적, 섬광, 균열과 돌은 원본과 같습니다.',[0,0,9,0]);
const skirtingDust=version('skirting-dust','밀려 깔리는 먼지',
  '기둥 밑에서 밀려난 바닥 먼지만 크고 작은 더미로 바뀝니다. 불꽃, 불에서 나온 연기와 돌은 원본과 같습니다.',[0,0,3,0]);
// The core and the dust are two layers. The complete effect holds one version, so
// this one is both.
const slimCoreDust=version('slim-core-dust','좁은 흰 심과 밀려 깔리는 먼지',
  '확정된 좁은 흰 심에 밀려 깔리는 바닥 먼지를 더한 그림입니다. 재료로 나눠 쓸 때는 기둥과 연기 입자에서 따로 고릅니다.');
const spentHaze=version('spent-haze','맴도는 잔연',
  '방전이 끝난 자리에서 옅은 연기가 공중에 맴돌다 풀립니다. 바닥으로 내려오지 않습니다. 구체, 갈래, 고리와 불티는 원본과 같습니다.',[0,2,0,0]);
const contactWisp=version('contact-wisp','풀리는 잔연',
  '맞은 자리에서 가는 연기가 전류가 흐른 쪽으로 풀립니다. 공중에 머물고 바닥으로 내려오지 않습니다. 번개와 그을린 무늬는 원본과 같습니다.',[0,0,2,1]);
const linkWisps=version('link-wisps','마디마다 풀리는 잔연',
  '번개가 옮겨 간 세 자리에서 작은 연기가 따로 풀립니다. 바닥으로 내려오지 않습니다. 번개, 불티와 그을음은 원본과 같습니다.',[0,1,0,1]);
const loosenedDust=version('loosened-dust','풀려 흩어지는 흙먼지',
  '뿌리가 부서질 때 흙먼지가 바깥으로 낮게 흩어지고 회색으로 식습니다. 뿌리, 돌과 속박 중의 먼지는 원본과 같습니다.',[0,0,2,1]);
const settlingDust=version('settling-dust','가라앉는 돌가루',
  '석상이 무너질 때 돌가루가 내려앉아 바닥에 깔립니다. 석상, 파편과 빛은 원본과 같습니다.',[0,0,0,1]);
// The second bundle: ground dust of seven effects that hit several places, or one
// place several times.
const riftDust=version('rift-dust','갈라진 틈의 먼지',
  '땅이 갈라질 때마다 틈이 벌어진 자리에서 먼지가 따로 솟고, 뒤의 진동일수록 더 바깥에서 작게 납니다. 갈라진 틈, 솟는 판, 돌과 불티는 원본과 같습니다.',[1,0,0,0]);
const breachDust=version('breach-dust','뚫고 나온 흙먼지',
  '가시가 땅을 뚫은 자리에서 흙먼지가 양쪽 바닥으로 낮게 밀려나고 가시 뒤에는 옅은 더미가 남습니다. 가시, 파편, 균열과 섬광은 원본과 같습니다.',[0,0,0,2]);
const trailDust=version('trail-dust','가시마다 이는 흙먼지',
  '가시가 솟는 순서대로 가시마다 흙먼지가 따로 일고, 뒤의 큰 가시일수록 크게 납니다. 가시, 잎, 돌과 초록빛은 원본과 같습니다.');
const wakeDust=version('wake-dust','쓸려 가는 먼지',
  '창이 지나간 바닥에 낮은 먼지가 이어지고, 휩쓸기가 끝난 오른쪽에 가장 크게 쌓입니다. 궤적, 섬광, 불꽃과 돌가루는 원본과 같습니다.');
const rollingFront=version('rolling-front','달려 나가는 먼지',
  '가운데에서 먼지 기둥이 솟고, 충격파가 지나간 바닥에서는 크고 작은 먼지가 양쪽 끝까지 이어집니다. 충격파, 균열, 돌과 섬광은 원본과 같습니다.',[0,0,2,0]);
const scorchHaze=version('scorch-haze','그을린 자리의 잔연',
  '세 번의 낙뢰마다 그을린 바닥에서 가는 연기가 풀려 오르고, 먼저 난 것부터 걷힙니다. 번개, 문양, 균열, 불티와 지면 먼지는 원본과 같습니다.',[0,0,8,0]);
const stampedDust=version('stamped-dust','발밑에서 밀려난 먼지',
  '디딘 자리에서 먼지가 바닥을 타고 둥글게 밀려나고 발이 있는 가운데는 옅어집니다. 먼지 고리, 균열, 돌과 섬광은 원본과 같습니다.',[8,0,8,0]);
// The third bundle: the smoke of five explosions. Two of them have no complete effect
// of their own. From here to the seventh, and the three bundles of fires, all were
// confirmed together. What still says `reviewed` is not among them.
const burstSmoke=version('burst-smoke','터지고 말리는 연기',
  '터진 자리에서 연기가 작은 덩이로 말려 오르고 바닥 먼지는 양쪽으로 짧게 밀려납니다. 수류탄, 섬광, 불꽃과 파편은 원본과 같습니다.');
const baseSurge=version('base-surge','바닥을 훑는 폭풍 먼지',
  '폭풍 먼지가 앞뒤로 둥글게 바닥을 훑고, 가운데 먼지는 기둥을 따라 빨려 올라갑니다. 버섯구름, 기둥, 섬광과 충격파는 원본과 같습니다. 바닥 먼지 한 재료만 바뀝니다. 재료 13개를 모두 겹치면 원본도 새 그림도 재생 중에 장이 빠질 수 있습니다.');
const fallingSmoke=version('falling-smoke','꼬리에서 이어지는 연기',
  '떨어진 길을 따라 연기가 꼬리로 이어지고, 부딪친 자리에서는 앞으로 쏠리며 솟습니다. 운석, 불꽃, 돌과 구덩이는 원본과 같습니다.');
const stackedSmoke=version('stacked-smoke','세 번 솟는 연기',
  '세 번의 폭발마다 연기가 층층이 말려 오르고 바닥 먼지는 밀려났다가 다시 빨려 듭니다. 화염구, 연기 기둥, 바위와 남은 불은 원본과 같습니다. 대폭발은 재료 22개 가운데 16개까지 한 파일에 담깁니다. 새 그림을 여럿 함께 쓰면 재생 중에 장이 더 빠질 수 있습니다.');
const oilySmoke=version('oily-smoke','기름 먹은 검은 연기',
  '아래에는 검은 연기가 무겁게 뭉치고 그 위로 불에서 남은 연기가 기둥으로 솟습니다. 통, 뚜껑, 섬광과 바닥의 불은 원본과 같습니다.',[0,0,3,0]);
// The fourth bundle: what three guns, a missile and a flare leave in the air. The haze
// of the gun that fires on and on is left as the original has it, so its version stays a
// draft.
const rollingBlast=version('rolling-blast','밀려 구르는 포연',
  '총구에서 앞으로 밀려난 연기가 위아래로 말리며 한 덩이로 솟고, 총구에는 가는 줄기만 남습니다. 섬광, 산탄, 불티와 탄피는 원본과 같습니다.',[1,4,0,1]);
const hookedWisp=version('hooked-wisp','갈고리로 말리는 연기',
  '총구에서 나온 한 줄기 연기가 끊기지 않고 위로 돌아 총 위로 말립니다. 섬광, 불티와 탄피는 원본과 같습니다.',[1,0,2,0]);
const hangingTrail=version('hanging-trail','궤적에 걸린 연기',
  '날아간 길에 연기가 한 띠로 걸려 굽이치다 토막으로 풀리고, 맞은 자리에서는 덩이로 솟습니다. 미사일, 분사 불꽃, 폭발과 돌은 원본과 같습니다.',[1,5,0,1]);
const litPlume=version('lit-plume','불빛을 머금은 연기',
  '쏘아 올린 길에는 가는 연기 띠가 남고, 별 위로는 붉은 빛을 받은 연기가 이어져 오릅니다. 신호탄, 별빛과 불티는 원본과 같습니다.',[0,4,3,0]);
const driftingHaze=reviewed('drifting-haze','이어지는 연무',
  '쏠 때마다 나온 연기가 총구 앞에서 하나로 이어져 옅게 흘러갑니다. 섬광, 불티와 탄피는 원본과 같습니다.',[6,7,0,0]);
// The first bundle of fires.
const tornFire=version('torn-fire','찢겨 오르는 불길',
  '터진 불이 방향이 다른 불끝으로 찢겨 오르고, 식을수록 가늘게 갈라집니다. 섬광, 고리, 불씨, 지면의 띠와 먼지는 원본과 같습니다.',[0,5,0,0]);
const flungFire=version('flung-fire','한쪽으로 튀는 불꽃',
  '맞은 자리의 불이 길이가 다른 불끝으로 튀어 좌우가 다릅니다. 날아가는 미사일과 분사 불꽃, 연기와 돌은 원본과 같습니다.',[0,0,3,0]);
const streamingFire=version('streaming-fire','꼬리를 끄는 불덩이',
  '꼬리의 불이 날아온 쪽으로 길게 이어지고, 떨어진 자리의 불은 여러 갈래로 찢겨 오릅니다. 돌, 섬광, 충격파 고리와 바닥의 잔불은 원본과 같습니다.',[6,9,0,0]);
const forkedBreath=version('forked-breath','두 겹으로 갈라지는 불길',
  '뿜은 불이 뜨거운 속불과 긴 겉불 두 겹으로 이어지고, 끝에서 위로 갈라져 흩어집니다. 입구의 불길, 줄기, 불티와 연기는 원본과 같습니다.',[0,7,0,0]);
const whirlingFire=version('whirling-fire','감겨 도는 불길',
  '굵기와 높이가 다른 세 가닥 불길이 기둥을 감고 돌다 위에서 풀립니다. 튀어 나간 불, 바닥의 불 고리, 불티와 연기는 원본과 같습니다.');
// A complete effect takes one version, so the fire together with a smoke is one of its own.
const tornFireCurling=version('torn-fire-curling','찢겨 오르는 불길과 말려 오르는 연기',
  '새 불과 확정된 연기 1차를 함께 씁니다. 나머지는 원본과 같습니다.');
const tornFireCurlFourth=version('torn-fire-curling-4','찢겨 오르는 불길과 말려 오르는 연기 4차',
  '새 불과 확정된 연기 4차를 함께 씁니다. 나머지는 원본과 같습니다.');
const flungFireTrail=version('flung-fire-trail','한쪽으로 튀는 불꽃과 궤적에 걸린 연기',
  '새 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
const streamingFireSmoke=version('streaming-fire-smoke','꼬리를 끄는 불덩이와 꼬리에서 이어지는 연기',
  '새 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
// The fifth bundle: smoke that keeps coming, and the soot over the flame pillar, which is
// the other half of the material that has the dust.
const trailingSmoke=version('trailing-smoke','불끝에서 풀리는 연기',
  '불이 꺼진 자리마다 연기가 흐름을 따라 길게 찢기며 이어지고, 식으면서 위로 돌아 오릅니다. 불길, 줄기, 불티와 빛은 원본과 같습니다.');
const curledSmoke=version('curled-smoke','되말리는 매연',
  '줄기 끝에서 검붉은 매연이 위로 말려 뒤로 넘어가고, 분사가 끊길 때 입구에서는 가는 연기 한 줄기가 납니다. 분사 줄기, 불끝, 불티와 빛은 원본과 같습니다.');
const woundSmoke=version('wound-smoke','감겨 풀리는 연기',
  '기둥 꼭대기에서 풀린 연기가 회오리와 같은 방향으로 감기며 넓어집니다. 불기둥, 불 고리, 불티와 빛은 원본과 같습니다.');
const ringedSmoke=version('ringed-smoke','마법진 둘레로 번지는 연기',
  '땅이 갈라질 때 먼지가 양쪽 바닥으로 낮게 밀려나고, 위로 뜬 연기는 바닥에서 이어져 오릅니다. 마법진의 연기는 가는 줄기로 나고, 마법진이 꺼질 때 함께 옅어지며 풀립니다. 괴수, 문양, 돌, 불티와 빛은 원본과 같습니다.');
// The same as it was at first, when it still went out at one stroke with the circle. Only
// kept to compare the end of the two.
const ringedSmokeFirst=reviewed('ringed-smoke-first','마법진 둘레로 번지는 연기 · 1차',
  '끝에서 옅어지기 전의 그림입니다. 마법진이 꺼지는 순간 남은 연기가 한꺼번에 사라집니다. 비교용입니다.');
const portalBreath=version('portal-breath','문이 뱉는 연기',
  '문이 토해 낸 연기가 한 줄기로 휘며 오르고, 튀어 나간 빛은 구슬 대신 이어진 띠를 남깁니다. 문, 빛기둥, 튀는 빛과 불티는 원본과 같습니다.',[0,4,1,1]);
const emberSmoke=version('ember-smoke','타며 풀리는 연기',
  '타 올라가는 불을 따라 연기가 여러 가닥으로 길게 남고, 식으면서 갈라져 흩어집니다. 몸, 불꽃, 재와 불티는 원본과 같습니다.',[7,0,1,0]);
const dyingCharge=version('dying-charge','꺼진 장치의 연기',
  '터진 뒤와 막이 꺼진 뒤에 장치에서 가는 연기가 한 줄기씩 풀려 오릅니다. 막, 전류, 고리, 파편과 빛은 원본과 같습니다.',[3,0,3,1]);
const liftedSoot=version('lifted-soot','기둥 위로 풀리는 그을음',
  '기둥 꼭대기와 옆에서 나온 그을음만 이어진 덩이와 가는 줄기로 바뀝니다. 바닥 먼지, 불꽃과 돌은 원본과 같습니다.');
// These are one version each of the two halves together.
const liftedSootDust=version('lifted-soot-dust','기둥 위로 풀리는 그을음과 밀려 깔리는 먼지',
  '확정된 바닥 먼지에 새 그을음을 더한 그림입니다. 불꽃과 돌은 원본과 같습니다.',[0,0,3,0]);
const slimCoreSoot=version('slim-core-soot','좁은 흰 심과 기둥 위로 풀리는 그을음',
  '확정된 좁은 흰 심에 새 그을음을 더한 그림입니다. 바닥 먼지는 원본과 같습니다.');
const slimCoreSootDust=version('slim-core-soot-dust','좁은 흰 심, 밀려 깔리는 먼지와 풀리는 그을음',
  '확정된 좁은 흰 심과 바닥 먼지에 새 그을음을 더한 그림입니다.');
const forkedBreathSmoke=version('forked-breath-smoke','두 겹으로 갈라지는 불길과 풀리는 연기',
  '새 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
const whirlingFireSmoke=version('whirling-fire-smoke','감겨 도는 불길과 풀리는 연기',
  '새 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
const variedTonguesSmoke=version('varied-tongues-smoke','크고 작은 불끝과 되말리는 매연',
  '확정된 불끝과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
// The second bundle of fires. The fire a blast throws out is one of several
// shapes in its layer, and all the others stay the original's.
const spittingFire=version('spitting-fire','짧게 튀는 불길',
  '터진 불이 길이가 다른 불끝으로 사방에 짧게 튀고 이어 붙은 채 찢겨 꺼집니다. 섬광, 고리, 수류탄, 불티, 파편, 빛과 연기는 원본과 같습니다.',[1,0,0,0]);
const drumFire=version('drum-fire','통에서 솟는 불기둥',
  '터진 기름 불이 아래에서는 한 덩이로 넓게 말리고 위로는 이어진 불기둥으로 솟습니다. 통, 뚜껑, 섬광, 불티, 바닥의 불, 빛과 연기는 원본과 같습니다.');
const rollingFire=version('rolling-fire','한 덩이로 도는 불결',
  '화염구에서 뜨거운 부분의 불결만 구름과 함께 도는 한 덩이 불로 이어집니다. 식은 갓, 반사광, 연기 기둥, 빛과 다른 재료는 원본과 같습니다. 대폭발은 재료 22개 가운데 16개까지 한 파일에 담깁니다. 새 그림을 여럿 함께 쓰면 재생 중에 장이 더 빠질 수 있습니다.');
const spittingFireSmoke=version('spitting-fire-smoke','짧게 튀는 불길과 말리는 연기',
  '새 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
const drumFireSmoke=version('drum-fire-smoke','통에서 솟는 불기둥과 검은 연기',
  '새 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
// The third bundle of fires.
const wavingRing=version('waving-ring','높낮이가 이는 불의 고리',
  '고리를 따라 높은 불과 낮은 불이 번갈아 일고, 밑동은 이어진 채 자리마다 다르게 꺼집니다. 섬광, 바닥의 띠와 그을음, 불씨, 연기와 빛은 원본과 같습니다.',[4,24,1,0]);
const tornColumn=version('torn-column','찢겨 무너지는 불기둥',
  '기둥 옆과 위에서 떨어져 나온 불이 이어진 불길로 찢겨 오르고, 무너질 때도 갈래로 갈라지며 꺼집니다. 기둥, 바닥의 띠, 섬광, 돌, 먼지, 그을음과 빛은 원본과 같습니다.',[0,4,0,0]);
const lickingBreath=version('licking-breath','휘어 오르는 불끝',
  '줄기를 따라 나온 불끝이 저마다 다른 길이로 휘어 오르고 끝이 가늘어지며 꺼집니다. 불덩이, 입구의 불길, 줄기, 불티, 연기와 빛은 원본과 같습니다.',[1,16,0,0]);
const streamingTail=version('streaming-tail','뒤로 풀리는 불꼬리',
  '머리 뒤의 불이 한 줄기로 이어지다가 길이가 다른 가닥으로 갈라지며 식습니다. 머리, 연기, 불티, 자체 발광과 빛은 원본과 같습니다.',[1,0,0,0]);
const fannedFire=version('fanned-fire','사방으로 뻗는 불길',
  '세 번의 폭발이 던진 불이 서로 이어진 불길로 뻗다가 위로 휘어 갈라지며 꺼집니다. 위쪽 화염구, 바닥에 남은 불, 돌, 연기와 빛은 원본과 같습니다. 대폭발은 재료 22개 가운데 16개까지 한 파일에 담깁니다. 새 그림을 여럿 함께 쓰면 재생 중에 장이 더 빠질 수 있습니다.');
// The same fires beside the versions their complete effects already have.
const tornColumnCore=version('slim-core-torn','좁은 흰 심과 찢겨 무너지는 불기둥',
  '확정된 좁은 흰 심에 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const tornColumnDust=version('skirting-dust-torn','밀려 깔리는 먼지와 찢겨 무너지는 불기둥',
  '확정된 바닥 먼지에 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const tornColumnCoreDust=version('slim-core-dust-torn','좁은 흰 심, 밀려 깔리는 먼지와 찢겨 무너지는 불기둥',
  '확정된 흰 심과 바닥 먼지에 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const tornColumnSoot=version('lifted-soot-torn','풀리는 그을음과 찢겨 무너지는 불기둥',
  '새 그을음과 새 불을 함께 씁니다. 나머지는 원본과 같습니다.');
const tornColumnSootDust=version('lifted-soot-dust-torn','풀리는 그을음, 밀려 깔리는 먼지와 찢겨 무너지는 불기둥',
  '확정된 바닥 먼지에 새 그을음과 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const tornColumnCoreSoot=version('slim-core-soot-torn','좁은 흰 심, 풀리는 그을음과 찢겨 무너지는 불기둥',
  '확정된 흰 심에 새 그을음과 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const tornColumnCoreSootDust=version('slim-core-soot-dust-torn','좁은 흰 심, 밀려 깔리는 먼지, 풀리는 그을음과 찢겨 무너지는 불기둥',
  '확정된 흰 심과 바닥 먼지에 새 그을음과 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const forkedLicking=version('forked-licking-breath','두 겹으로 갈라지는 불길과 휘어 오르는 불끝',
  '두 불을 함께 씁니다. 나머지는 원본과 같습니다.');
const lickingSmoke=version('licking-breath-smoke','휘어 오르는 불끝과 풀리는 연기',
  '새 불끝과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
const forkedLickingSmoke=version('forked-licking-breath-smoke','두 겹으로 갈라지는 불길, 휘어 오르는 불끝과 풀리는 연기',
  '두 불과 새 연기를 함께 씁니다. 나머지는 원본과 같습니다.');
// The burning fuel at the end of the jet, under review. The tongues along the stream are
// confirmed and so is the smoke, so the complete effect has one version for each of the
// three ways to have them beside it.
const curlingTip=reviewed('curling-tip','끝에서 말려 넘어가는 불',
  '줄기 끝에 맺히던 불덩이만 흐름을 따라 이어지며 위로 말려 넘어가고, 오래된 쪽부터 찢겨 꺼집니다. 분사 줄기, 불끝, 떨어지는 불방울, 노즐의 불, 불티, 연기와 빛은 원본과 같습니다.');
const tonguesTip=reviewed('varied-tongues-curling-tip','크고 작은 불끝과 끝에서 말려 넘어가는 불',
  '확정된 불끝에 검토 중인 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const smokeTip=reviewed('curled-smoke-curling-tip','되말리는 매연과 끝에서 말려 넘어가는 불',
  '확정된 연기에 검토 중인 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
const tonguesSmokeTip=reviewed('varied-tongues-smoke-curling-tip','크고 작은 불끝, 되말리는 매연과 끝에서 말려 넘어가는 불',
  '확정된 불끝과 연기에 검토 중인 새 불을 더한 그림입니다. 나머지는 원본과 같습니다.');
// The first bundle of lightning, under review: the bolt that strikes stays where it is until
// its discharge is over. The zap has a confirmed smoke, so its complete effect also has a
// version with both.
const grippingArc=reviewed('gripping-arc','물고 놓지 않는 전류',
  '닿은 뒤의 전류가 처음 친 길에 붙어 희게 켜졌다 푸르게 식고, 같은 길에서 다시 켜집니다. 원래 빛이 비켜 간 자리에는 가는 곁전류가 흐릅니다. 날아드는 머리, 바닥에 번지는 자국, 잔전류, 연기와 빛은 원본과 같습니다.');
const grippingArcWisp=reviewed('gripping-arc-contact-wisp','물고 놓지 않는 전류와 풀리는 잔연',
  '확정된 연기에 검토 중인 새 전류를 더한 그림입니다. 나머지는 원본과 같습니다.');
const rootedBolt=reviewed('rooted-bolt','제자리에서 식는 방전',
  '땅으로 내리치는 두 번의 방전만 처음 친 길에 남아 희게 켜졌다 푸르게 식습니다. 고리에서 뻗는 다른 방전, 코일, 떨어진 자리의 섬광과 불티, 그을음, 연기와 빛은 원본과 같습니다.');
const flungBolts=reviewed('flung-bolts','뻗은 길에 남는 번개',
  '사방으로 터진 여덟 줄기가 저마다 처음 뻗은 길에 남아 끝에서부터 푸르게 식고 다시 켜집니다. 줄기마다 치는 때, 충전, 손끝과 원반, 잔전류, 연기와 빛은 원본과 같습니다.');
const clappedBolts=reviewed('clapped-bolts','내리친 길에 남는 번개',
  '손뼉에서 터진 줄기가 저마다 처음 친 길에 남아 푸르게 식고 다시 켜집니다. 치는 때와 순서, 섬광, 바닥 고리, 파편, 잔전류, 연기와 빛은 원본과 같습니다.');
const climbingArc=reviewed('climbing-arc','모양을 이어 오르는 전류',
  '두 막대를 타고 오르는 전류가 매 장 바뀌지 않고, 몇 장 동안 같은 굽이를 지키며 벌어지다가 새로 칩니다. 오르는 빠르기와 휘는 정도, 끊어진 뒤의 잔전류, 막대, 불티와 빛은 원본과 같습니다.');
// The same five once more, beside the first ones: the light of the original is laid on the
// bolt that stays, so no thin current has to run where that light used to be. All of them
// and the zap with its smoke are confirmed.
const litGrip=version('gripping-arc-lit','빛까지 물고 있는 전류',
  '닿은 뒤의 전류가 처음 친 길에 붙어 희게 켜졌다 푸르게 식고, 원래의 빛도 같은 길에 놓입니다. 날아드는 머리, 바닥에 번지는 자국, 잔전류와 연기는 원본과 같습니다.');
const litGripWisp=version('gripping-arc-lit-contact-wisp','빛까지 물고 있는 전류와 풀리는 잔연',
  '확정된 전류와 확정된 연기를 함께 쓰는 그림입니다. 나머지는 원본과 같습니다.');
const litRoot=version('rooted-bolt-lit','빛과 함께 식는 방전',
  '땅으로 내리치는 두 번의 방전만 처음 친 길에 남아 식고, 그 방전의 빛도 같은 길에 놓입니다. 고리에서 뻗는 다른 방전, 코일, 떨어진 자리의 섬광과 불티, 그을음과 연기는 원본과 같습니다.');
const litFlung=version('flung-bolts-lit','빛을 두른 채 뻗는 번개',
  '사방으로 터진 여덟 줄기가 저마다 처음 뻗은 길에 남아 식고, 그 줄기의 빛도 같은 길에 놓입니다. 줄기마다 치는 때, 충전, 손끝과 원반, 잔전류와 연기는 원본과 같습니다.');
// The charge a third time, which was not confirmed. It keeps what the second one does and gives
// the burst back that it had lost beside the original.
const burstFlung=reviewed('flung-bolts-burst','손끝에서 터져 뻗는 번개',
  '사방으로 터진 여덟 줄기가 처음 뻗은 길에 남아 흰 심으로 타다가 끝에서부터 식고, 다시 켜질 때마다 원본만큼 긴 가지가 튀어나옵니다. 가지의 빛은 그 가지에 놓입니다. 줄기마다 치는 때, 충전, 손끝과 원반, 잔전류와 연기는 원본과 같습니다.');
const litClapped=version('clapped-bolts-lit','빛을 두른 채 내리친 번개',
  '손뼉에서 터진 줄기가 저마다 처음 친 길에 남아 식고, 그 줄기의 빛도 같은 길에 놓입니다. 치는 때와 순서, 섬광, 바닥 고리, 파편, 잔전류와 연기는 원본과 같습니다.');
const litClimb=version('climbing-arc-lit','빛을 이고 오르는 전류',
  '두 막대를 타고 오르는 전류가 몇 장 동안 같은 굽이를 지키며 벌어지다가 새로 치고, 그 전류의 빛도 같은 길에 놓입니다. 오르는 빠르기와 휘는 정도, 끊어진 뒤의 잔전류, 막대와 불티는 원본과 같습니다.');
// The small currents of five effects. That of the thunderclap is confirmed, and of the two
// drawings of the plasma's arcs the second one. The others are under review. Of these only the
// pulse and the plasma explosion have a complete effect, and the pulse has a confirmed smoke
// beside them.
const chargeSparks=reviewed('clinging-sparks','손끝에 물리는 잔전류',
  '충전하는 손끝에 감기는 전류와 터진 뒤 손에 남는 전류가 몇 장 동안 붙은 자리를 지키며 희게 켜졌다 푸르게 식습니다. 나오는 장과 꺼지는 장, 빛의 수와 세기, 원반과 번개 줄기, 연기는 원본과 같습니다.');
const thunderSparks=version('fading-sparks','식으며 사그라드는 잔전류',
  '손뼉 뒤 몸 둘레에 남는 짧은 전류가 몇 장 동안 같은 자리에서 희게 켜졌다 푸르게 식습니다. 비는 장과 다시 켜지는 장, 빛의 수와 세기, 번개 줄기, 바닥 고리와 연기는 원본과 같습니다.');
const pulseArcs=reviewed('crawling-arcs','껍질을 타고 식는 전류',
  '충전할 때의 짧은 전류, 터질 때의 별 모양 방전, 돔 표면과 붕괴의 전류가 뾰족하게 꺾이고 끝부터 푸르게 식습니다. 별의 일곱 줄기는 처음 뻗은 방향을 지킵니다. 돔, 파동, 죽은 화소, 연기, 빛의 수와 세기는 원본과 같습니다.');
const pulseArcsHaze=reviewed('crawling-arcs-dying-charge','껍질을 타고 식는 전류와 꺼진 장치의 연기',
  '검토 중인 전류에 확정된 연기를 더한 그림입니다. 나머지는 원본과 같습니다.');
const plasmaArcs=reviewed('relit-plasma','심에서 다시 켜지는 방전',
  '심에서 뻗는 방전과 껍질을 타는 전류가 두세 번 같은 길에서 다시 켜진 뒤 새 길로 옮깁니다. 1초에 18번 치는 박자와 껍질의 크기, 빛의 수와 세기, 공과 파동은 원본과 같습니다.');
const partedArcs=version('parted-plasma','서로 갈라져 뻗는 방전',
  '심에서 뻗는 방전이 서로 엇갈리지 않게 갈라져 뻗고, 껍질을 타는 전류는 한 줄기에만 닿습니다. 1초에 18번 치는 박자와 다시 켜지는 순서, 껍질의 크기, 빛의 수와 세기, 공과 파동은 원본과 같습니다.');
const bodySparks=reviewed('gripping-sparks','몸에 물리는 감전 전류',
  '몸의 두 자리를 잇는 전류와 발밑으로 빠지는 전류가 두 장 동안 같은 길에서 희게 켜졌다 푸르게 식습니다. 닿는 자리, 켜지는 때, 몸의 번쩍임, 불티, 빛의 수와 세기는 원본과 같습니다.');
// Small things of five effects of ice, one layer of each. The pieces of the frozen body, which has
// no complete effect, and the splinters of the shattered block are confirmed, and so are the second
// drawings of the spikes and of the blizzard. Their first ones are not, and the icicle keeps its
// original.
const cutEdges=version('cut-edges','그늘진 단면으로 갈라지는 조각',
  '얼음이 터질 때 조각마다 빛을 받는 날과 짙은 단면만 남아 조각이 하나씩 갈라져 보입니다. 깨지기 전의 흰 예고, 금, 조각의 수와 길, 빛과 부스러기는 원본과 같습니다.');
const bladeSplinters=reviewed('blade-splinters','날이 선 가시 부스러기',
  '가시에서 떨어진 부스러기가 밝은 날과 짙은 면을 번갈아 보이며 구르고, 바닥에 눕고, 작아지며 사라집니다. 나오는 때와 수, 날아가는 길, 큰 조각과 빛은 원본과 같습니다.',[1,1,0,0]);
const snowClumps=reviewed('snow-clumps','휩쓸려 부서지는 눈덩이',
  '회오리 밑과 입구의 흐린 원이 윗면은 희고 아래는 푸른 눈덩이로 바뀌어 돌다가 잘게 부서집니다. 나오는 때와 도는 길, 이음매, 눈발과 빛은 원본과 같습니다.',[1,0,0,0]);
const heapedChips=version('heaped-splinters','모로 서서 쌓이는 가시 부스러기',
  '가시에서 떨어진 부스러기가 구르는 동안에는 밝은 날과 짙은 면을 번갈아 보이고, 바닥에서는 높낮이가 다른 조각으로 섞여 쌓입니다. 그림 영역 끝에 걸린 부스러기도 잘리지 않습니다. 나오는 때와 수, 날아가는 길, 큰 조각과 빛은 원본과 같습니다.',[1,1,1,0]);
const snowMist=version('swept-mist','바람에 감겨 흐르는 눈안개',
  '회오리 밑과 입구의 눈이 바람을 따라 휘는 옅은 띠로 흐르다 알갱이로 흩어집니다. 나오는 때와 도는 길, 이음매, 눈발과 빛은 원본과 같습니다.',[6,0,0,0]);
const cubeChips=version('cube-chips','모서리가 남은 얼음 부스러기',
  '깨진 덩이의 부스러기가 윗면, 옆면, 그늘진 면을 가진 각진 토막으로 구르고 바닥에 앉습니다. 나오는 때와 수, 날아가는 길, 큰 조각과 빛은 원본과 같습니다.');
const icicleStubs=reviewed('icicle-stubs','토막 난 고드름 부스러기',
  '바닥에 꽂혀 부서진 고드름이 흰 끝과 짙은 뒷면을 가진 짧은 토막으로 튀고 눕습니다. 나오는 때와 수, 날아가는 길, 물방울, 큰 조각과 빛은 원본과 같습니다.');
// The second five of the ice: the air behind the lance in two layers, the edges of the pieces of the
// shattered block and the vapour around the frozen body. Both of the lance and the vapour are
// confirmed, the edges are under review, and the large flakes of the snowflake burst keep their
// original. A complete effect holds one version, so the two layers of the lance together and the
// block with both of its drawings are one each. No list offers those two.
const tornWake=version('torn-wake','갈래로 찢겨 흐르는 서리',
  '창 뒤의 서리가 굵기와 길이가 다른 갈래로 뒤로 흐르다 끝에서 끊어집니다. 시작 자리와 길이, 되풀이되는 이음매, 냉기 입자, 창과 빛은 원본과 같습니다.',[11,0,0,0]);
const curledChill=version('curled-chill','말려 떨어지는 냉기',
  '창대에서 벗겨진 냉기가 창 쪽으로 끌린 가는 결을 남기며 말리다 안쪽부터 풀립니다. 나오는 때와 수, 날아가는 길, 잔상, 창과 빛은 원본과 같습니다.',[0,0,1,1]);
const tornWakeChill=reviewed('torn-wake-curled-chill','갈래로 흐르는 서리와 말려 떨어지는 냉기',
  '확정된 잔상에 확정된 냉기를 더한 그림입니다. 나머지는 원본과 같습니다.');
const slabEdges=reviewed('slab-edges','두께가 보이는 얼음 단면',
  '깨진 큰 조각의 테가 저마다 제 면보다 조금 밝거나 어둡게 그려지고, 모로 선 조각은 그늘진 옆면을 가진 얇은 판으로 보입니다. 깨지기 전의 덩이와 금, 조각의 수와 길, 면, 부스러기와 빛은 원본과 같습니다.');
const cubeChipsSlabs=reviewed('cube-chips-slab-edges','모서리가 남은 부스러기와 두께가 보이는 단면',
  '확정된 부스러기에 검토 중인 조각의 테를 더한 그림입니다. 나머지는 원본과 같습니다.');
const footChill=version('foot-chill','발치로 깔리는 냉기',
  '서리가 몰려들 때와 얼음이 터질 때의 냉기가 바닥을 따라 낮게 흐르고, 높이 있던 냉기는 양옆으로 흘러내립니다. 인물과 얼음은 가리지 않습니다. 나오는 때와 수, 사라지는 때, 조각, 부스러기와 빛은 원본과 같습니다.',[0,0,1,0]);
// The first five of the water: the breaking wave and its foam, and the bodies of the geyser, the
// jet after a splash and the water jet. The wave and the water jet are confirmed. The foam is
// confirmed only together with that wave, as a version of the complete effect: by itself it is under
// review, as are the two others.
const hollowWave=version('hollow-wave','속이 파여 말리는 파도',
  '파도의 앞면이 가파르게 서면서 속이 파이고, 떨어지는 물마루 아래로 어두운 물굴이 보입니다. 물마루가 닿으면 물굴이 무너져 앞쪽에서 끓습니다. 오는 때와 자리, 높이, 떨어지는 물마루, 거품, 물방울과 빛은 원본과 같습니다.');
const tornFoam=reviewed('torn-foam','뜯겨 넘어가는 거품',
  '파도가 부서질 때의 거품이 날아가는 쪽으로 늘어난 한 덩어리로 솟았다가 안쪽부터 구멍이 나며 뜯기고, 물에 내려앉은 것은 납작하게 깔립니다. 나오는 때와 수, 날아가는 길, 물방울, 물안개와 빛은 원본과 같습니다.',[2,0,0,0]);
const hollowWaveFoam=version('hollow-wave-torn-foam','속이 파여 말리는 파도와 뜯겨 넘어가는 거품',
  '파도의 앞면은 속이 파인 채 말려 떨어지고, 부서질 때의 거품은 날아가는 쪽으로 늘어난 한 덩어리로 솟았다가 구멍이 나며 뜯깁니다. 두 그림을 함께 쓰는 완성 효과입니다. 오는 때와 자리, 높이, 물방울, 물안개와 빛은 원본과 같습니다.');
const surgingColumn=reviewed('surging-column','갈래로 치솟는 물기둥',
  '기둥이 굵기와 높이가 다른 물갈래로 솟고, 불룩한 물살이 아래에서 위로 지나갑니다. 힘이 빠지면 갈래가 끊어지며 내려앉습니다. 솟는 때와 높이, 꼭대기 거품, 물방울, 김과 빛은 원본과 같습니다.');
const neckedJet=reviewed('necked-jet','목이 잘록한 솟는 물줄기',
  '물이 튄 자리에서 되솟는 줄기가 넓은 밑동과 가는 목, 방울진 끝을 가지고, 내려앉을 때 목이 잘록해지며 끊어집니다. 솟는 때와 높이, 왕관 모양 물벽, 물방울, 파문과 빛은 원본과 같습니다.',[1,0,1,0]);
const frayedStream=version('frayed-stream','끝이 갈라지는 물줄기',
  '곧은 물줄기가 중간부터 세 갈래로 풀려 저마다 뾰족하게 끝나고, 떨어져 나온 물덩이가 앞으로 이어집니다. 뿜는 자리와 휘는 모양, 되풀이되는 이음매, 물방울, 물안개와 빛은 원본과 같습니다.');
// The first of the wind: the dust and the cloud of the tornado, which are under review, and the air
// at the feet in the leaf storm and the bands of the blizzard, which are confirmed. The two of the
// tornado are layers of one effect, and the bands go with the snow that is confirmed there, so each
// pair is a version too. No list offers a pair.
const sweptSkirt=reviewed('swept-skirt','발치에 쓸려 도는 흙먼지',
  '회오리 발치의 흙먼지가 도는 쪽으로 늘어난 한 덩어리로 끌려 돌고, 오래된 것은 결을 따라 찢어집니다. 나오는 때와 수, 도는 길과 크기, 튀는 흙 알갱이, 바람 띠와 빛은 원본과 같습니다.');
const coiledCloud=reviewed('coiled-cloud','감겨 드는 구름 띠',
  '회오리 윗구름이 굵은 두 갈래로 가운데를 향해 감겨 들고, 가장자리에는 짧은 조각이 따라 돕니다. 아래쪽 띠가 깔때기로 이어집니다. 자리와 도는 빠르기, 번쩍이는 때와 빛은 원본과 같습니다.',[5,1,4,2]);
const sweptSkirtCloud=reviewed('swept-skirt-coiled-cloud','발치에 쓸려 도는 흙먼지와 감겨 드는 구름 띠',
  '검토 중인 흙먼지와 윗구름을 함께 쓴 그림입니다. 나머지는 원본과 같습니다.');
const floorEddy=version('floor-eddy','발밑을 쓸고 도는 바람',
  '나뭇잎 폭풍의 발밑에서 바람이 납작하고 길게 이어져 돌고 먼지가 그 길을 따라 끌립니다. 나오는 때와 수, 도는 빠르기, 나뭇잎, 몸을 감는 바람 띠와 빛은 원본과 같습니다.');
const longGusts=version('long-gusts','끊기지 않고 감기는 바람 띠',
  '눈보라의 바람 띠가 넓은 위쪽에서도 끊기지 않고 이어지고, 굵은 띠와 가는 띠가 섞입니다. 꼬리는 조각나며 풀립니다. 도는 길과 때, 수, 눈송이, 눈안개와 빛은 원본과 같습니다.');
const mistGusts=reviewed('swept-mist-long-gusts','바람에 감겨 흐르는 눈안개와 끊기지 않고 감기는 바람 띠',
  '확정된 눈안개에 확정된 바람 띠를 더한 그림입니다. 나머지는 원본과 같습니다.');
// The first of the earth: the stones of two effects, the clods of the dirt explosion and the slabs of
// the quake, which are under review, and the cracks of the ground slam and the heavy landing, which
// are confirmed. The dust that is confirmed in each of the five is a layer of its own, so they go
// together as layers and need no version of both.
const slamStones=reviewed('slam-stones','각지게 깨져 튀는 바위 조각',
  '지면을 칠 때 튀는 바위가 크기와 모양이 다른 각진 조각으로 깨져, 떨어진 면으로 눕고 마지막에는 땅에 묻힙니다. 튀는 때와 수, 나는 길과 도는 빠르기, 균열, 먼지와 빛은 원본과 같습니다.',[0,1,0,0]);
const slamCracks=version('slam-cracks','한가운데서 갈라지는 지면',
  '맞은 자리에서 균열이 갈라져 나가며 가운데는 넓고 끝은 가늘고, 식은 뒤에도 빛을 받은 가장자리로 보입니다. 갈라지는 길과 때, 달아오른 색, 바위, 먼지와 빛은 원본과 같습니다.');
const landingCracks=version('landing-cracks','발밑에서 갈라지는 지면',
  '발이 닿은 자리에서 짧은 균열이 이어져 갈라지고, 빛을 받은 가장자리로 어두운 배경에서도 보입니다. 마지막에는 끝부터 닫힙니다. 갈라지는 길과 때, 패인 땅, 자갈, 먼지와 빛은 원본과 같습니다.',[0,0,0,1]);
const crumblingClods=reviewed('crumbling-clods','부스러지며 떨어지는 흙덩이',
  '흙덩이가 부스러기를 흘리며 날아가고, 떨어지면 낮은 흙더미로 무너집니다. 튀는 때와 수, 나는 길, 구덩이, 흙 알갱이, 먼지와 빛은 원본과 같습니다.',[2,0,4,0]);
const spikeRubble=reviewed('spike-rubble','면이 보이는 바위 파편',
  '돌기둥이 솟고 무너질 때의 파편이 크기와 모양이 다른 각진 조각으로 떨어져 면으로 눕고 마지막에는 땅에 묻힙니다. 튀는 때와 수, 나는 길, 돌기둥, 받침 돌판, 먼지와 빛은 원본과 같습니다.',[0,1,0,0]);
const heavedSlabs=reviewed('heaved-slabs','제각각 솟아 기운 땅 조각',
  '지진에 솟은 땅이 길이와 두께, 기울기가 다른 판으로 깨지고, 판 윗면과 깨진 옆면이 나뉘어 보입니다. 틈이 닫히면 땅속으로 가라앉습니다. 솟는 때와 자리, 흔들림, 틈, 먼지와 빛은 원본과 같습니다.',[1,0,0,0]);
// The first of the magic: what winds into a charged hand, what turns round the orb, the head of a
// bolt and the two waves that are let go. Each is one layer of its effect. What winds into the hand
// and what turns round the orb are confirmed. The wave of the mana burst is confirmed for the complete
// effect, whose clock is the original's: its last trace is on F45 or F46 at most seeds, and a layer
// that starts at once ends on F44, which no list can tell from one in the time of the original. So as
// a layer it stays under review, like the two others.
const gatheredStrands=version('gathered-strands','감겨 모이는 마력 줄기',
  '손으로 닫혀 오던 고른 고리가, 머리는 굵고 밝고 꼬리는 가는 줄기 서너 가닥으로 감겨 들어옵니다. 모이는 때와 빠르기, 기울기, 구체, 흘러드는 빛줄기, 튀는 전류와 빛은 원본과 같습니다.');
const orbitTrails=version('orbit-trails','꼬리를 끄는 궤도',
  '구체를 도는 점선 궤도가, 구슬마다 길게 끄는 꼬리로 바뀝니다. 앞으로 돌아 나올 때 굵고 뒤로 가면 가늘고 어둡습니다. 구슬의 수와 자리, 도는 방향과 빠르기, 구체와 빛은 원본과 같습니다.');
const pointedBolt=reviewed('pointed-bolt','앞이 뾰족한 마법탄',
  '마법탄의 둥근 머리가 날아가는 쪽이 뾰족하고 뒤로 두 갈래 빛이 감기는 탄두로 바뀝니다. 나는 길과 때, 꼬리 리본, 표적, 맞는 순간의 그림과 빛은 원본과 같습니다.');
const tornPulse=version('torn-pulse','찢기며 번지는 파동',
  '고른 원으로 퍼지던 고리가 방향마다 세기가 다른 파동으로 바뀝니다. 앞쪽이 가장 밝고, 식으면서 짧은 조각으로 찢깁니다. 퍼지는 때와 빠르기, 폭, 룬 문자, 섬광과 빛은 원본과 같습니다.',[0,0,0,1]);
const tornPulseLayer=reviewed('torn-pulse','찢기며 번지는 파동',tornPulse.hint,tornPulse.room);
const floorSurge=reviewed('floor-surge','바닥을 훑는 빛 물결',
  '마법진이 발동할 때 바닥에 퍼지던 점선 타원 두 개가, 센 곳은 낮게 솟고 약한 곳은 끊기는 빛의 물결로 바뀝니다. 퍼지는 때와 빠르기, 마법진, 룬 문자, 빛기둥과 빛은 원본과 같습니다.',[0,1,0,1]);
// Second drawings of five that were looked at and not confirmed: the dust and the cloud of the
// tornado, the clods of the dirt explosion, the head of the bolts and the wave of the magic circle.
// Each mends what the review of the first found and keeps its shape and the way it moves. The first
// ones stay as they are. All are under review, and so is the pair of the tornado.
const sweptSkirtSecond=reviewed('swept-skirt-2','발치에 쓸려 도는 흙먼지 2차',
  '회오리 발치의 흙먼지가 바닥에 붙어 끌려 돌고, 위로 갈수록 트여 깔때기 발치가 비쳐 보입니다. 덩어리 대신 결을 따라 밝고 어두운 줄이 갈라집니다. 나오는 때와 수, 도는 길, 튀는 흙 알갱이, 바람 띠와 빛은 원본과 같습니다.');
const coiledCloudSecond=reviewed('coiled-cloud-2','감겨 드는 구름 띠 2차',
  '감겨 드는 두 갈래 사이를 어두운 구름 한 겹이 메워 밝은 배경이 덜 드러납니다. 가장 밝은 줄은 갈래의 앞머리에만 있습니다. 자리와 도는 빠르기, 번쩍이는 때와 빛은 원본과 같습니다.',[5,1,4,2]);
const sweptSkirtCloudSecond=reviewed('swept-skirt-2-coiled-cloud-2','발치에 쓸려 도는 흙먼지 2차와 감겨 드는 구름 띠 2차',
  '검토 중인 흙먼지 2차와 윗구름 2차를 함께 쓴 그림입니다. 나머지는 원본과 같습니다.');
const crumblingClodsSecond=reviewed('crumbling-clods-2','부스러지며 떨어지는 흙덩이 2차',
  '떨어진 흙덩이가 어두운 밑동 위에 넓은 흙더미로 쌓이고 둘레에 부스러기가 깔려, 밝은 배경에서도 잘 보입니다. 튀는 때와 수, 나는 길, 구덩이, 흙 알갱이, 먼지와 빛은 원본과 같습니다.',[2,0,8,0]);
const pointedBoltSecond=reviewed('pointed-bolt-2','앞이 뾰족한 마법탄 2차',
  '흰 심이 앞쪽의 가는 한 줄로 줄어, 여러 발이 가까이 날아도 서로 나뉘어 보입니다. 뾰족한 앞과 뒤로 감기는 두 갈래 빛은 그대로입니다. 나는 길과 때, 꼬리 리본, 표적, 맞는 순간의 그림과 빛은 원본과 같습니다.');
const floorSurgeSecond=reviewed('floor-surge-2','바닥을 훑는 빛 물결 2차',
  '흰빛은 물마루의 맨 앞줄에만 남고, 물마루가 양쪽으로 비스듬히 낮아집니다. 퍼지는 때와 빠르기, 마법진, 룬 문자, 빛기둥과 빛은 원본과 같습니다.',[0,1,0,1]);
// The first of the fields of energy: one pressed together, one that takes a blow, one that turns and
// one that rises. Each is one layer of its effect. The one that takes a blow is confirmed. The one
// that rises is confirmed for the complete effect alone: its layer holds the beam and the lights of
// the pad as well, so by itself it is under review, like the two others.
const foldedVoid=reviewed('folded-void','접히며 눌리는 어두운 장',
  '안으로 무너지는 납작한 어두운 원이, 가장자리에서 가운데로 감겨 드는 주름진 장으로 바뀝니다. 눌릴수록 주름이 더 감기고 밝아집니다. 줄어드는 때와 크기, 고리, 빨려드는 빛줄기와 티끌, 흰 중심, 터지는 순간과 빛은 원본과 같습니다.');
const bentShell=version('bent-shell','눌려 휘는 방어막',
  '한 색 그물이던 막이 둥글게 명암이 지는 판으로 바뀝니다. 맞은 자리에서 좁고 밝은 앞줄이 번지고 바로 뒤가 어둡게 눌립니다. 사라질 때는 판마다 안쪽으로 오그라듭니다. 막의 크기와 자리, 판이 꺼지는 순서, 튀는 불꽃, 바닥 선과 빛은 원본과 같습니다.');
const woundDisc=reviewed('wound-disc','휘감아 도는 원반',
  '흰 톱니 원반이, 앞날만 희고 등은 어두운 날과 안에서 밖으로 휘감기는 세 갈래 팔로 바뀝니다. 도는 방향과 빠르기, 크기와 날의 수, 테두리 고리, 전류, 불티, 속도선과 빛은 원본과 같습니다.',[2,2,2,2]);
const risenVeil=version('risen-veil','걷혀 오르는 빛 막',
  '발판에서 떠오르던 고른 고리가, 윗단이 밝고 아래로 길이가 다른 빛줄기가 늘어지는 막으로 바뀝니다. 오르면서 약한 곳부터 끊깁니다. 떠오르는 때와 빠르기, 폭, 발판, 빛기둥, 반짝임과 빛은 원본과 같습니다.',[0,1,0,0]);
const risenVeilLayer=reviewed('risen-veil','걷혀 오르는 빛 막',risenVeil.hint,risenVeil.room);
// Two smokes that are drawn inside another layer. They count as smoke, not as fire.
const drivenSmoke=version('driven-smoke','아래로 밀려 퍼지는 연기',
  '분사에 밀린 연기가 두 줄기로 길게 내려가다 느려지면서 양옆으로 말려 퍼집니다. 분사 불꽃, 불티, 장비와 빛은 원본과 같습니다.');
const violetWisps=version('violet-wisps','감겨 오르는 보랏빛 연기',
  '뒤쪽 연기만 이어진 가닥으로 서로 감기며 오르다 찢겨 흩어집니다. 보라색과 아래쪽 반사, 검은 중심, 불꽃, 불씨와 빛은 원본과 같습니다.');
// The sixth and the seventh bundle: the vapour of five effects and the dust that falls in
// two. Where another layer of the same effect has a version, the complete effect also has
// one version of both.
const creepingFrost=version('creeping-frost','바닥을 기는 냉기',
  '얼음이 뻗는 방향으로 냉기가 낮게 밀려 깔리고, 녹을 때는 가는 김이 갈라져 오릅니다. 눈꽃, 얼음, 눈가루, 불티와 빛은 원본과 같습니다.',[4,5,0,0]);
const narrowGlowFrost=version('narrow-glow-frost','좁은 발광과 바닥을 기는 냉기',
  '확정된 눈꽃의 좁은 발광에 새 냉기를 더한 그림입니다. 나머지는 원본과 같습니다.');
const brokenChill=version('broken-chill','깨지며 빠지는 냉기',
  '몸이 깨질 때 갇혔던 냉기가 양쪽 바닥으로 빠지고, 남은 조각에서는 가는 김이 한 가닥씩 오릅니다. 몸, 조각, 먼지, 불티와 빛은 원본과 같습니다.',[1,0,0,0]);
const petalHaze=reviewed('petal-haze','꽃잎처럼 번지는 연무',
  '터진 자리에서 연무가 꽃잎처럼 둥글게 밀려나며 안쪽부터 비고, 오르던 자리에는 가는 줄 하나가 남습니다. 불꽃, 불티와 빛은 원본과 같습니다.',[1,0,1,0]);
const petalHazeOpen=version('petal-haze-2','꽃잎처럼 번지는 연무 2차',
  '터진 자리의 연무가 고리로 이어지지 않고 저마다 나아간 쪽으로 옅게 찢기며 흩어집니다. 오르던 자리에는 가는 줄 하나가 남습니다. 불꽃, 불티와 빛은 원본과 같습니다.',[3,4,2,0]);
const hungHaze=version('hung-haze','하늘에 걸린 연무',
  '높이 터진 자리에 둥근 연무가 걸려 안쪽부터 비고, 로켓이 지난 길에는 가는 연기 줄이 흔들리며 끊어집니다. 로켓, 불꽃, 불티와 빛은 원본과 같습니다.',[5,5,4,0]);
const partedMist=version('parted-mist','좌우로 갈라지는 냉기',
  '바닥의 냉기가 빛기둥으로 빨려 들었다가 내려꽂힐 때 좌우로 낮게 밀려납니다. 가운데 인물은 가리지 않습니다. 빛기둥, 고리, 인물, 불티와 빛은 원본과 같습니다.',[7,0,2,0]);
const landingDust=version('landing-dust','떨어진 자리마다 이는 흙먼지',
  '흙덩이가 떨어진 자리마다 먼지가 낮게 튀어 양쪽으로 깔립니다. 구덩이, 흙덩이, 돌, 솟는 먼지와 빛은 원본과 같습니다.',[0,0,4,0]);
const risingDirtLanding=version('rising-dirt-landing','솟는 흙먼지와 떨어진 자리마다 이는 흙먼지',
  '확정된 솟는 흙먼지에 떨어진 자리의 흙먼지를 더한 그림입니다. 나머지는 원본과 같습니다.');
const sunkenDust=version('sunken-dust','가라앉는 흙먼지',
  '가시가 땅으로 들어간 자리마다 흙먼지가 주저앉으며 넓게 깔립니다. 가시, 잎, 돌 파편, 솟을 때의 먼지와 빛은 원본과 같습니다.',[0,0,5,0]);
const trailDustSunken=version('trail-dust-sunken','가시마다 이는 흙먼지와 가라앉는 흙먼지',
  '확정된 솟을 때의 먼지에 가라앉는 먼지를 더한 그림입니다. 나머지는 원본과 같습니다.');
// Whole redraws are offered only on the finished effect.
const windAndStone=version('wind-and-stone','재제작 · 잎과 돌을 감아 올리는 회오리','가벼운 잎이 높이 휘돌고 돌은 낮게 들렸다가 바깥으로 떨어집니다.');
const goldenImpact=version('golden-impact','재제작 · 바위를 깨뜨리는 금빛 충격파','낮은 충격파를 따라 돌이 솟아 떨어지고 먼지가 걷힙니다.');
const straightPillar=version('runic-pillar','재제작 · 룬에서 솟는 직선 빛기둥','룬 여덟 개가 켜지며 마법진에서 곧은 빛기둥이 솟습니다.');
const facetedFall=version('faceted-fall','재제작 · 결을 따라 부서지는 고드름','매달린 고드름이 흔들리다 떨어지며 날카로운 얼음 조각과 서리로 흩어집니다.');
const mistCrown=version('mist-crown','재제작 · 물마루와 흩어지는 김','꼬여 솟는 물줄기가 갈라지고 물방울이 떨어진 자리에 파문이 남습니다. 가는 김과 웅덩이가 차츰 사라집니다.');
const curlingVoid=version('curling-void','재제작 · 말리며 흩어지는 어둠','검은 구체가 무너진 뒤 검보라 연기가 안쪽부터 갈라지고 작은 소용돌이를 그리며 걷힙니다.');
const petalLight=version('petal-light','재제작 · 금빛 꽃술과 흩날리는 꽃잎','분홍 꽃잎 여섯 장이 벌어지며 치유의 빛이 번집니다. 꽃잎은 차례로 떨어져 바람을 타고 떠오릅니다.');
const lockingGrasp=version('locking-grasp','재제작 · 움켜쥐고 끌어내리는 손','손가락을 활짝 펼쳤다가 엄지까지 감아 쥡니다. 잠시 버틴 뒤 주먹을 쥔 채 늪으로 끌어내립니다.');
const luminousSpores=version('luminous-spores','재제작 · 갓 위로 퍼지는 포자','버섯이 움츠렸다 튀어 오르며 포자가 퍼집니다. 섬광 사이로 분홍 갓과 주름이 보입니다.');
const cascadingFoam=version('cascading-foam','재제작 · 바위 사이로 쏟아지는 폭포','물줄기가 아래로 갈수록 가늘어지고 수면에서는 물안개와 포말이 퍼집니다.');
const forkedStorm=version('forked-storm','재제작 · 먹구름 아래 갈라지는 번개','겹쳐진 먹구름 속에서 빛이 번지고 번개가 땅에 떨어지며 빗물이 튑니다.');
const tumblingTreasure=version('tumbling-treasure','재제작 · 쏟아지는 금화와 보석','쇠띠를 두른 나무 상자가 열립니다. 금화는 모서리로 구르고 보석은 낮게 튄 뒤 멈춥니다.');
const iridescentWings=version('iridescent-wings','재제작 · 빛깔이 바뀌는 날개','앞날개를 따라 뒷날개가 접힙니다. 기울기에 따라 푸른빛이 변하고 날개 끝에서 빛가루가 떨어집니다.');
const refractedIce=version('refracted-ice','재제작 · 빛이 꺾이는 얼음','육각 결정이 서서히 돌아가며 안쪽에 빛이 굴절됩니다. 서리가 앞뒤를 감돌고 바닥에 빛무늬가 비칩니다.');
const springySlime=version('springy-slime','재제작 · 늘었다 돌아오는 슬라임','도약할 때 몸이 실처럼 늘어납니다. 착지하면 옆으로 튄 방울이 몸으로 돌아옵니다.');
const driftingCrystals=version('drifting-crystals','재제작 · 흩날리는 눈결정','서리가 여섯 갈래로 갈라집니다. 큰 결정은 뒤집히며 내려와 바닥에서 녹고 잔눈은 천천히 흩어집니다.');
const inwardVoid=version('inward-void','재제작 · 어둠으로 감기는 빛','보라색 띠와 빛점이 둥근 중심을 감아 돕니다. 두 번의 흡입에 맞춰 바닥의 파편이 끌려 올라갑니다.');
const silverShoal=version('silver-shoal','재제작 · 물결을 타는 은빛 무리','앞선 물고기가 속도를 올리면 가까운 물고기부터 뒤따릅니다. 수면에 모인 빛이 은빛 등 위를 지나갑니다.');
const pitchFlame=version('pitch-flame','재제작 · 송진이 흐르는 횃불','천 심지를 타고 오른 불길이 두 갈래로 나뉩니다. 불티가 떠오르고 송진 방울은 쇠받침을 스쳐 떨어집니다.');
const resonantDome=version('resonant-dome','재제작 · 파동이 번지는 유리 돔','강한 충격에는 유리판이 밀리며 균열이 번집니다. 두 번째 가벼운 충격에는 잔물결과 불꽃이 튑니다.');
const leapingCatch=version('leaping-catch','재제작 · 파리를 낚아채는 도약','뒷다리를 펴고 뛰어올라 혀로 파리를 낚아챕니다. 앞발로 착지한 뒤 눈을 감고 꿀꺽 삼킵니다.');
const sloshingElixir=version('sloshing-elixir','재제작 · 유리병 속 출렁이는 물약','기울어진 유리병을 따라 분홍빛 수면이 한 박자 늦게 흔들립니다. 작은 기포가 떠오르며 터집니다.');
const spiralRebound=version('spiral-rebound','재제작 · 나선 흡입과 반동','보라색 기류와 파편이 한 점으로 빨려 듭니다. 잠시 멈춘 뒤 긴 십자 섬광과 두 겹의 충격파가 퍼집니다.');
const moonlitWings=version('moonlit-wings','재제작 · 달빛을 받는 날개','8자 경로로 급강하하고 활공합니다. 날개를 접을 때 손목에 이어 손끝이 휘어지고 붉은 눈빛이 따라옵니다.');
const windingScales=version('winding-scales','재제작 · 물결치는 비늘','고개를 들고 혀를 내밀며 몸의 굽이를 따라 마름모 비늘이 꼬리까지 흐릅니다. 배가 바닥을 밀 때 먼지가 일어납니다.');
const sproutingRing=version('sprouting-ring','재제작 · 새싹이 돋는 치유 고리','중앙에 빛기둥이 솟고 연둣빛 고리가 퍼집니다. 고리가 닿은 자리에 새싹이 돋고 치유 표식이 떠오릅니다.');
const ripplingSheet=version('rippling-sheet','재제작 · 물결치는 천 자락','고개를 돌리며 손을 흔듭니다. 떠오르고 내려앉는 몸을 따라 푸른 천 자락이 한 박자 늦게 말렸다 풀립니다.');
const soaringFeathers=version('soaring-feathers','재제작 · 활공하는 날개','날개를 네 번 쳐서 몸을 띄우고 꼬리를 펼칩니다. 떨어진 깃털과 솜털은 다른 속도로 흔들리며 내려옵니다.');
const watchfulIris=version('watchful-iris','재제작 · 시선을 좇는 홍채','각막 아래 홍채가 시선을 옮기고 눈꺼풀이 공을 감쌉니다. 아래의 신경과 가는 혈관은 한 박자 늦게 흔들립니다.');
const scanningPrism=version('scanning-prism','재제작 · 빛으로 읽는 결정','푸른 결정의 면을 빛이 훑고 데이터 고리가 앞뒤로 돕니다. 신호가 어긋나도 바닥의 영사기는 제자리를 지킵니다.');
const pulsingHeart=version('pulsing-heart','재제작 · 두 번 뛰는 하트','붉은 하트가 크게 한 번, 작게 한 번 뛰며 하트 모양의 파동과 작은 하트를 내보냅니다.');
const radiantStar=version('radiant-star','재제작 · 빛이 도는 금별','금빛 별이 부풀며 광선이 뻗고 다섯 꼭짓점이 차례로 반짝입니다.');
const twinklingBurst=version('twinkling-burst','재제작 · 두 고리와 별빛','분홍빛 고리가 잇달아 퍼지고 휘어 나간 별빛이 느려질 때 중앙에서 작은 빛이 떠오릅니다.');
const rubyFacets=version('ruby-facets','재제작 · 빛을 머금은 루비','루비 안에서 빛이 꺾이고 회전하는 면을 따라 반사가 옮겨 갑니다.');
const silverGlint=version('silver-glint','재제작 · 모서리를 타는 은빛','고리에서 달려온 은빛이 열쇠 이빨의 두 모서리를 따라 엇갈리며 사라집니다.');
const surgingBeacon=version('surging-beacon','재제작 · 맥동하는 전리품 광선','바닥의 빛이 접히면서 기둥을 따라 두 차례 파동이 솟습니다.');
const glidingReflection=version('gliding-reflection','재제작 · 금빛 반사광','별 양각을 새긴 금화가 돌며 옆면의 홈을 드러냅니다. 얇은 금빛이 그림자를 가로질러 흐릅니다.');
const tumblingCoins=version('tumbling-coins','재제작 · 튀고 구르는 금화','말리는 연기 속에서 나온 금화가 각기 다른 높이로 튑니다. 모로 구르거나 팽이처럼 돌다 누운 뒤 차례로 사라집니다.');
const goldenTally=version('golden-tally','재제작 · 쌓이는 금화','솟아오른 금화가 금빛 호를 그리며 카운터로 들어갑니다. 금화가 닿을 때마다 숫자가 오르고 아래 눈금이 켜집니다.');
const amberFacets=version('amber-facets','재제작 · 금이 빛나는 호박석','갈라진 면을 따라 빛이 올라가고, 불씨는 솟고 부스러기는 떨어집니다. 세 조각이 서로 다른 높이와 속도로 돕니다.');
const trailingOrb=version('trailing-orb','재제작 · 꼬리가 휘는 구슬','연두색 구슬이 8자를 돌 때 안쪽 핵이 살짝 밀리고, 빛의 꼬리가 지나온 굽이를 따라갑니다.');
const sweepingLasers=version('sweeping-lasers','재제작 · 교차하는 탐색광','철제 기둥을 따라 광선 세 줄이 움직입니다. 두 탐색광이 바닥을 훑으며 불똥과 열 자국을 남깁니다.');
const shatteringSigil=version('shattering-sigil','재제작 · 부서지는 칠각별','칠각별이 번쩍일 때 교차선과 룬이 짙은 보라색으로 드러납니다. 깨진 문양이 바닥에 튀고 가벼운 연기 가닥은 말려 올라갑니다.');
const trailingWisp=version('trailing-wisp','재제작 · 바람을 타는 불꼬리','먼저 시선을 돌리고, 8자를 그리며 날아갑니다. 청록빛 불꼬리가 한 박자 늦게 방향을 바꿉니다.');
const blazingSkull=version('blazing-skull','재제작 · 불숨을 뿜는 해골','고개를 돌리며 이를 맞부딪치고, 턱을 크게 벌려 불을 뿜습니다. 가벼운 불티는 솟고 무거운 불똥은 바닥에서 튑니다.');
const wickGlow=version('wick-glow','재제작 · 은은한 심지 빛','푸른 밑불에서 금빛 불꽃이 기울고, 촛농이 흐르는 동안 불빛이 황동 접시와 밀랍에 비칩니다.');
const fracturedSkull=version('fractured-skull','재제작 · 갈라지는 해골 각인','해골에서 보랏빛이 번져 몸을 감쌉니다. 이마의 금을 따라 뼈가 갈라지고 파편이 바닥에 튑니다.');
const warmHearth=version('warm-hearth','재제작 · 장작 사이 금빛 불심','장작 사이로 도톰한 불심이 솟습니다. 숯이 달아오르며 불길에 맞춰 바닥의 주황빛도 일렁입니다.');
const rippleCrown=version('ripple-crown','재제작 · 왕관처럼 솟는 물막','돌이 물에 닿으면 얇은 물막이 찢어지고 물기둥이 솟습니다. 방울이 다시 떨어진 자리에 파문이 번집니다.');
const crystalDrain=version('crystal-drain','재제작 · 영혼을 끌어당기는 수정','푸른 영혼이 꼬리를 길게 끌며 보라색 수정으로 빨려 들어갑니다. 수정에 닿을 때마다 빛의 고리가 퍼집니다.');
const tidalBell=version('tidal-bell','재제작 · 맥을 따라 빛나는 해파리','반투명한 몸통이 오므라들면 보랏빛 주름이 펴지고 긴 촉수 끝이 뒤따라 흔들립니다.');
const crackingShell=version('cracking-shell','재제작 · 금빛이 새는 알껍질','세 번 흔들릴 때마다 금이 번집니다. 큰 껍질은 낮게 구르고 작은 조각과 금빛 가루가 흩어집니다.');
const convergingRays=version('converging-rays','재제작 · 한 점에 모이는 금빛 기둥','태양 주위에서 펼쳐진 빛줄기가 바닥 문양에 모입니다. 빛이 걷힌 뒤에 깃털이 천천히 내려옵니다.');
const etchingSplash=version('etching-splash','재제작 · 파고드는 산성 방울','부딪친 산 방울이 왕관처럼 솟았다가 흩어지고, 바닥이 패인 자리에 증기만 남습니다.');
const branchingGlass=version('branching-glass','재제작 · 유리를 타고 갈라지는 전류','보라색 방전이 구체 안에서 휘어지고 갈라집니다. 유리에 닿은 빛이 표면을 따라 움직입니다.');
const orbitingRunes=version('orbiting-runes','재제작 · 빛이 도는 열두 룬','열두 룬과 안쪽 사각형이 반대로 회전합니다. 두 점광이 스치면 룬이 떠오르고 밝아집니다.');
const rollingMiasma=version('rolling-miasma','재제작 · 낮게 말리는 독구름','바닥을 타고 흐르는 연두색 독기 위로 보랏빛 연무가 겹겹이 말려 올라갑니다. 2배에서 퍼짐을 최대로 키우면 양끝이 잘릴 수 있어요.');
const bankedCoals=version('banked-coals','재제작 · 불씨가 튀는 화로','주철 그릇에서 숯이 달아오르고 불길이 갈라집니다. 무거운 불티는 테를 넘어 바닥에서 튑니다.');
const liftingStones=version('lifting-stones','재제작 · 돌을 끌어올리는 광선','가벼운 돌부터 지면을 떠납니다. 빛의 고리 사이로 돌이 회전하며 우주선 아래로 빨려 들어갑니다.');
const clearCurrent=version('clear-current','재제작 · 맑은 물 구체','뒤쪽 물결이 맑은 중심으로 비치고, 표면에 감긴 물살이 짧게 빛납니다. 떨어진 방울 아래로 파문이 번집니다.');
const flickeringSoul=version('flickering-soul','재제작 · 일렁이는 영혼불','청록빛 심 주위로 얇은 불꽃이 감겨 올라가고, 갈라진 끝에서 가벼운 불씨가 흩어집니다.');
const pulseReactor=version('pulse-reactor','재제작 · 맥동하는 에너지 코어','두 궤도가 분홍빛 핵을 감아 돕니다. 핵이 크게 뛸 때 전극으로 전류가 튀고 작은 여진이 뒤따릅니다.');
const fallingBeads=version('falling-beads','재제작 · 물방울이 번지는 분수','물줄기가 포물선을 그리며 잘게 갈라지고, 젖은 돌 수반 안에 방울이 떨어진 자리마다 파문이 번집니다.');
const thornLash=version('thorn-lash','재제작 · 가시 덩굴 채찍','가시가 돋은 세 줄기 덩굴이 끝부터 말렸다가 지면을 내리칩니다. 무거운 수액이 먼저 떨어지고 잎이 뒤따라 흩날립니다.');
const bentStarlight=version('bent-starlight','재제작 · 휘어지는 별빛','가운데의 검은 구멍을 감아 도는 빛이 뒤에서 위로 휘어지고, 파편이 밝은 고리 안으로 빨려듭니다.');
const risingWings=version('rising-wings','재제작 · 황금 날개의 부활','무릎 꿇은 인물이 일어서며 금빛 날개를 펼치고, 크게 날갯짓한 뒤 깃털이 흩어집니다. 인물까지 포함된 그림입니다.');
const trailingStars=version('trailing-stars','재제작 · 꼬리를 끄는 별똥별','열한 개의 별이 보랏빛 꼬리를 끌며 떨어지고 착지한 자리에서 두 겹의 파문과 불티가 퍼집니다.');
const shatteredDial=version('shattered-dial','재제작 · 얼어붙는 시계','여덟 번 움직인 초침이 멎으면 보라색 시계가 얼어붙고 눈금이 새겨진 유리 조각으로 깨집니다.');
const coilingTendrils=version('coiling-tendrils','재제작 · 휘감는 그림자 촉수','밑동에서 시작한 움직임이 촉수 끝까지 전해지며 굵은 팔과 가는 채찍이 서로 다른 박자로 휘감깁니다.');
const driftingFeathers=version('drifting-feathers','재제작 · 흩날리는 깃털','접힌 깃이 빛 속에서 벌어지고, 큰 깃이 돌며 내려온 뒤 가벼운 솜털이 천천히 가라앉습니다.');
const pearlCorona=version('pearl-corona','재제작 · 일식의 진주빛 후광','검은 달 뒤로 진주빛과 보랏빛 광선이 넓게 번졌다가 잦아듭니다. 어두운 배경에서 가장 선명합니다.');
const orbitingSkulls=version('orbiting-skulls','재제작 · 불길을 도는 망령 해골','불꽃을 따라 해골 다섯이 고개를 돌리고 턱을 여닫으며 얽힌 연무를 남깁니다.');
const burstingOil=version('bursting-oil','재제작 · 터지고 가라앉는 독액','얇아진 기름막이 터지며 파문이 번지고, 솟아오른 방울이 가라앉은 뒤에 증기가 남습니다.');
const inwardSpiral=version('inward-spiral','재제작 · 안으로 감기는 물살','반시계로 휘는 물결을 따라 거품이 가운데로 모여 곡면을 타고 사라집니다.');
const spiralGate=version('spiral-gate','재제작 · 별빛을 빨아들이는 차원문','보랏빛 띠가 차원문 안으로 말려들고 발밑에 잔물결이 번집니다.');
const editions=new Map([
  // An effect can have more than one of these. They stand in the order in which they were confirmed.
  ...approvedSeries.filter((r,i)=>approvedSeries.findIndex(o=>o.effect===r.effect)===i).map(({effect})=>
    [effect,approvedSeries.filter(r=>r.effect===effect).map(({id,label,hint})=>version(id,'재제작 · '+label,hint))]),
  ['pixelfx-water-waterfall',[cascadingFoam]],
  ['pixelfx-lightning-storm-cloud',[forkedStorm]],
  ['pixelfx-pickups-chest-open',[tumblingTreasure]],
  ['pixelfx-critters-butterfly',[iridescentWings]],
  ['pixelfx-ice-ice-crystal',[refractedIce]],
  ['pixelfx-critters-slime',[springySlime]],
  ['pixelfx-ice-snowflake-burst',[driftingCrystals]],
  ['pixelfx-shadow-void-orb',[inwardVoid]],
  ['pixelfx-critters-fish-school',[silverShoal]],
  ['pixelfx-fire-torch',[pitchFlame]],
  ['pixelfx-scifi-force-field',[resonantDome]],
  ['pixelfx-critters-frog',[leapingCatch]],
  ['pixelfx-pickups-potion',[sloshingElixir]],
  ['pixelfx-explosions-implosion',[spiralRebound]],
  ['pixelfx-critters-bat',[moonlitWings]],
  ['pixelfx-critters-snake',[windingScales]],
  ['pixelfx-holy-heal-aoe',[sproutingRing]],
  ['pixelfx-critters-ghost',[ripplingSheet]],
  ['pixelfx-shadow-curse',[fracturedSkull]],
  ['pixelfx-fire-candle',[wickGlow]],
  ['pixelfx-critters-wisp',[trailingWisp]],
  ['pixelfx-critters-flying-skull',[blazingSkull]],
  ['pixelfx-shadow-hex-sigil',[shatteringSigil]],
  ['pixelfx-pickups-crystal-shard',[amberFacets]],
  ['pixelfx-pickups-xp-orb',[trailingOrb]],
  ['pixelfx-scifi-laser-grid',[sweepingLasers]],
  ['pixelfx-spawn-coin-drop',[tumblingCoins]],
  ['pixelfx-ui-coin-collect',[goldenTally]],
  ['pixelfx-pickups-coin-spin',[glidingReflection]],
  ['pixelfx-pickups-gem-spin',[rubyFacets]],
  ['pixelfx-pickups-key-glint',[silverGlint]],
  ['pixelfx-pickups-loot-beam',[surgingBeacon]],
  ['pixelfx-pickups-heart-pickup',[pulsingHeart]],
  ['pixelfx-pickups-power-star',[radiantStar]],
  ['pixelfx-pickups-collect-burst',[twinklingBurst]],
  ['pixelfx-critters-bird',[soaringFeathers]],
  ['pixelfx-critters-eyeball',[watchfulIris]],
  ['pixelfx-scifi-hologram',[scanningPrism]],
  ['pixelfx-campfire',[warmHearth]],
  ['pixelfx-water-splash',[rippleCrown]],
  ['pixelfx-shadow-soul-drain',[crystalDrain]],
  ['pixelfx-critters-jellyfish',[tidalBell]],
  ['pixelfx-spawn-egg-hatch',[crackingShell]],
  ['pixelfx-holy-holy-pillar',[convergingRays]],
  ['pixelfx-nature-acid-splash',[etchingSplash]],
  ['pixelfx-lightning-plasma-ball',[branchingGlass]],
  ['pixelfx-arcane-rune-circle',[orbitingRunes]],
  ['pixelfx-nature-poison-cloud',[rollingMiasma]],
  ['pixelfx-fire-brazier',[bankedCoals]],
  ['pixelfx-scifi-tractor-beam',[liftingStones]],
  ['pixelfx-water-water-orb',[clearCurrent]],
  ['pixelfx-fire-spirit-flame',[flickeringSoul]],
  ['pixelfx-scifi-energy-core',[pulseReactor]],
  ['pixelfx-water-fountain',[fallingBeads]],
  ['pixelfx-nature-vine-whip',[thornLash]],
  ['pixelfx-shadow-black-hole',[bentStarlight]],
  ['pixelfx-holy-resurrection',[risingWings]],
  ['pixelfx-arcane-star-fall',[trailingStars]],
  ['pixelfx-arcane-time-stop',[shatteredDial]],
  ['pixelfx-shadow-shadow-tendrils',[coilingTendrils]],
  ['pixelfx-holy-feather-burst',[driftingFeathers]],
  ['pixelfx-shadow-eclipse',[pearlCorona]],
  ['pixelfx-shadow-necro-skulls',[orbitingSkulls]],
  ['pixelfx-nature-toxic-puddle',[burstingOil]],
  ['pixelfx-water-whirlpool',[inwardSpiral]],
  ['pixelfx-portal',[spiralGate]],
  ['pixelfx-shadow-grasping-hands',[lockingGrasp]],
  ['pixelfx-nature-spore-burst',[luminousSpores]],
  ['pixelfx-nature-healing-bloom',[petalLight]],
  ['pixelfx-shadow-dark-explosion',[curlingVoid]],
  ['pixelfx-water-geyser',[mistCrown]],
  ['pixelfx-ice-icicle-fall',[facetedFall]],
  ['pixelfx-nature-tornado',[windAndStone]],
  ['pixelfx-arcane-magic-circle-cast',[straightPillar]],
  ['extracted-ball-lightning-stroke',[heldPath]],
  ['lightning/ball-lightning#stroke',[heldPath]],
  ['pixelfx-ball-lightning',[heldPath]],
  ['extracted-frost-nova-snowflake',[narrowGlow]],
  ['ice/frost-nova#snowflake',[narrowGlow]],
  ['pixelfx-ice-frost-nova',[narrowGlow,creepingFrost,narrowGlowFrost]],
  // The strands of the frost breath and the two lights over them.
  ['extracted-frost-breath-pixels',[clearStrands]],
  ['ice/frost-breath#pixels',[clearStrands]],
  ['extracted-frost-breath-glow',[clearStrands]],
  ['ice/frost-breath#glow',[clearStrands]],
  ['extracted-frost-breath-rays',[clearStrands]],
  ['ice/frost-breath#rays',[clearStrands]],
  ['pixelfx-ice-frost-breath',[clearStrands]],
  ['extracted-flame-pillar-column',[slimCore]],
  ['fire/flame-pillar#column',[slimCore]],
  ['pixelfx-fire-flame-pillar',[slimCore,skirtingDust,slimCoreDust,liftedSoot,liftedSootDust,slimCoreSoot,slimCoreSootDust,tornColumn,tornColumnCore,tornColumnDust,tornColumnCoreDust,tornColumnSoot,tornColumnSootDust,tornColumnCoreSoot,tornColumnCoreSootDust]],
  ['extracted-flamethrower-flame-tongue',[variedTongues]],
  ['fire/flamethrower#flame-tongue',[variedTongues]],
  ['pixelfx-fire-flamethrower',[variedTongues,curledSmoke,variedTonguesSmoke]],
  // The cloud and the wisps it sheds are two layers of the smoke bomb.
  ['extracted-smoke-bomb-sim-vapour',[rollingLumps,rollingLumps2]],
  ['explosions/smoke-bomb#sim-vapour',[rollingLumps,rollingLumps2]],
  ['extracted-smoke-bomb-pixels',[rollingLumps,rollingLumps2]],
  ['explosions/smoke-bomb#pixels',[rollingLumps,rollingLumps2]],
  ['pixelfx-smoke-bomb',[rollingLumps,rollingLumps2]],
  ['extracted-small-explosion-sim-smoke',[curlingSmoke,curlFourth]],
  ['explosions/small-explosion#sim-smoke',[curlingSmoke,curlFourth]],
  ['pixelfx-small-explosion',[curlingSmoke,curlFourth,tornFire,tornFireCurling,tornFireCurlFourth]],
  ['extracted-cannonball-cloud',[rollingCloud]],
  ['projectiles/cannonball#cloud',[rollingCloud]],
  ['extracted-cannonball-solid',[rollingBall]],
  ['projectiles/cannonball#solid',[rollingBall]],
  ['pixelfx-projectiles-cannonball',[rollingShot]],
  ['extracted-dirt-explosion-sim-smoke',[risingDirt]],
  ['explosions/dirt-explosion#sim-smoke',[risingDirt]],
  ['pixelfx-explosions-dirt-explosion',[risingDirt,landingDust,risingDirtLanding]],
  ['extracted-hammer-smash-sim-smoke',[slamDust]],
  ['melee/hammer-smash#sim-smoke',[slamDust]],
  ['pixelfx-melee-hammer-smash',[slamDust]],
  ['extracted-boulder-sim-smoke',[carriedDust]],
  ['nature/boulder#sim-smoke',[carriedDust]],
  ['pixelfx-nature-boulder',[carriedDust]],
  ['extracted-smite-sim-smoke',[struckDust]],
  ['holy/smite#sim-smoke',[struckDust]],
  ['pixelfx-holy-smite',[struckDust]],
  ['extracted-heavy-cleave-sim-smoke',[cleftDust]],
  ['melee/heavy-cleave#sim-smoke',[cleftDust]],
  ['pixelfx-melee-heavy-cleave',[cleftDust]],
  ['extracted-flame-pillar-sim-smoke',[skirtingDust,liftedSoot,liftedSootDust]],
  ['fire/flame-pillar#sim-smoke',[skirtingDust,liftedSoot,liftedSootDust]],
  ['extracted-zap-hit-sim-smoke',[contactWisp]],
  ['lightning/zap-hit#sim-smoke',[contactWisp]],
  ['pixelfx-lightning-zap-hit',[contactWisp,litGrip,litGripWisp]],
  ['extracted-chain-lightning-sim-smoke',[linkWisps]],
  ['lightning/chain-lightning#sim-smoke',[linkWisps]],
  ['pixelfx-lightning-chain-lightning',[linkWisps]],
  ['extracted-root-snare-sim-smoke',[loosenedDust]],
  ['nature/root-snare#sim-smoke',[loosenedDust]],
  ['pixelfx-nature-root-snare',[loosenedDust]],
  // These two have no complete effect of their own.
  ['extracted-charge-up-sim-smoke',[spentHaze]],
  ['lightning/charge-up#sim-smoke',[spentHaze]],
  ['extracted-petrified-sim-smoke',[settlingDust]],
  ['status/petrified#sim-smoke',[settlingDust]],
  ['extracted-quake-sim-smoke',[riftDust]],
  ['nature/quake#sim-smoke',[riftDust]],
  ['pixelfx-nature-quake',[riftDust]],
  ['extracted-earth-spike-sim-smoke',[breachDust]],
  ['nature/earth-spike#sim-smoke',[breachDust]],
  ['pixelfx-nature-earth-spike',[breachDust]],
  ['extracted-thorns-sim-smoke',[trailDust]],
  ['nature/thorns#sim-smoke',[trailDust]],
  ['pixelfx-nature-thorns',[trailDust,sunkenDust,trailDustSunken]],
  ['extracted-spear-sweep-sim-smoke',[wakeDust]],
  ['melee/spear-sweep#sim-smoke',[wakeDust]],
  ['pixelfx-melee-spear-sweep',[wakeDust]],
  ['extracted-ground-slam-sim-smoke',[rollingFront]],
  ['impacts/ground-slam#sim-smoke',[rollingFront]],
  ['pixelfx-impacts-ground-slam',[rollingFront,slamCracks,goldenImpact]],
  ['extracted-lightning-strike-smoke',[scorchHaze]],
  ['lightning/lightning-strike#smoke',[scorchHaze]],
  ['pixelfx-lightning-lightning-strike',[scorchHaze]],
  ['extracted-heavy-landing-sim-dust',[stampedDust]],
  ['impacts/heavy-landing#sim-dust',[stampedDust]],
  ['pixelfx-impacts-heavy-landing',[stampedDust,landingCracks]],
  ['extracted-grenade-sim-smoke',[burstSmoke]],
  ['explosions/grenade#sim-smoke',[burstSmoke]],
  ['pixelfx-explosions-grenade',[burstSmoke,spittingFire,spittingFireSmoke]],
  ['extracted-grenade-solid',[spittingFire]],
  ['explosions/grenade#solid',[spittingFire]],
  // The cloud explosion and the big explosion have no complete effect of their own.
  ['extracted-nuke-sim-smoke',[baseSurge]],
  ['explosions/nuke#sim-smoke',[baseSurge]],
  ['extracted-meteor-sim-smoke',[fallingSmoke]],
  ['fire/meteor#sim-smoke',[fallingSmoke]],
  ['pixelfx-fire-meteor',[fallingSmoke,streamingFire,streamingFireSmoke]],
  ['extracted-big-explosion-smoke',[stackedSmoke]],
  ['explosions/big-explosion#smoke',[stackedSmoke]],
  ['extracted-barrel-explosion-sim-smoke',[oilySmoke]],
  ['explosions/barrel-explosion#sim-smoke',[oilySmoke]],
  ['pixelfx-explosions-barrel-explosion',[oilySmoke,drumFire,drumFireSmoke]],
  ['extracted-barrel-explosion-solid',[drumFire]],
  ['explosions/barrel-explosion#solid',[drumFire]],
  ['extracted-big-explosion-plume',[rollingFire]],
  ['explosions/big-explosion#plume',[rollingFire]],
  ['extracted-big-explosion-fire',[fannedFire]],
  ['explosions/big-explosion#fire',[fannedFire]],
  ['extracted-jetpack-solid',[drivenSmoke]],
  ['scifi/jetpack#solid',[drivenSmoke]],
  ['pixelfx-scifi-jetpack',[drivenSmoke]],
  ['extracted-shadow-flames-solid',[violetWisps]],
  ['shadow/shadow-flames#solid',[violetWisps]],
  ['pixelfx-shadow-shadow-flames',[violetWisps]],
  ['extracted-muzzle-shotgun-cloud',[rollingBlast]],
  ['projectiles/muzzle-shotgun#cloud',[rollingBlast]],
  ['pixelfx-projectiles-muzzle-shotgun',[rollingBlast]],
  ['extracted-muzzle-pistol-cloud',[hookedWisp]],
  ['projectiles/muzzle-pistol#cloud',[hookedWisp]],
  ['pixelfx-projectiles-muzzle-pistol',[hookedWisp]],
  ['extracted-homing-missile-cloud',[hangingTrail]],
  ['projectiles/homing-missile#cloud',[hangingTrail]],
  ['pixelfx-projectiles-homing-missile',[hangingTrail,flungFire,flungFireTrail]],
  ['extracted-flare-cloud',[litPlume]],
  ['projectiles/flare#cloud',[litPlume]],
  ['pixelfx-projectiles-flare',[litPlume]],
  ['extracted-small-explosion-sim-fire',[tornFire]],
  ['explosions/small-explosion#sim-fire',[tornFire]],
  ['extracted-homing-missile-sim-fire',[flungFire]],
  ['projectiles/homing-missile#sim-fire',[flungFire]],
  ['extracted-meteor-pixels',[streamingFire]],
  ['fire/meteor#pixels',[streamingFire]],
  ['extracted-fire-ring-flame-tongue',[wavingRing]],
  ['fire/fire-ring#flame-tongue',[wavingRing]],
  ['pixelfx-fire-fire-ring',[wavingRing]],
  ['extracted-flame-pillar-pixels',[tornColumn]],
  ['fire/flame-pillar#pixels',[tornColumn]],
  ['extracted-fireball-tail',[streamingTail]],
  ['fire/fireball#tail',[streamingTail]],
  ['pixelfx-fireball',[streamingTail]],
  ['extracted-fire-breath-flame-tongue',[lickingBreath]],
  ['fire/fire-breath#flame-tongue',[lickingBreath]],
  ['extracted-fire-breath-fire-puff',[forkedBreath]],
  ['fire/fire-breath#fire-puff',[forkedBreath]],
  ['pixelfx-fire-fire-breath',[forkedBreath,trailingSmoke,forkedBreathSmoke,lickingBreath,forkedLicking,lickingSmoke,forkedLickingSmoke]],
  ['extracted-fire-tornado-pixels',[whirlingFire]],
  ['fire/fire-tornado#pixels',[whirlingFire]],
  ['pixelfx-fire-fire-tornado',[whirlingFire,woundSmoke,whirlingFireSmoke]],
  ['extracted-fire-breath-smoke-puff',[trailingSmoke]],
  ['fire/fire-breath#smoke-puff',[trailingSmoke]],
  ['extracted-flamethrower-smoke-puff',[curledSmoke]],
  ['fire/flamethrower#smoke-puff',[curledSmoke]],
  ['extracted-fire-tornado-smoke-puff',[woundSmoke]],
  ['fire/fire-tornado#smoke-puff',[woundSmoke]],
  ['extracted-summon-rise-sim-smoke',[ringedSmoke]],
  ['spawn/summon-rise#sim-smoke',[ringedSmoke]],
  ['pixelfx-spawn-summon-rise',[ringedSmoke]],
  ['extracted-spawn-portal-sim-smoke',[portalBreath]],
  ['spawn/spawn-portal#sim-smoke',[portalBreath]],
  ['pixelfx-spawn-spawn-portal',[portalBreath]],
  // Another one without a complete effect.
  ['extracted-dissolve-burn-sim-smoke',[emberSmoke]],
  ['spawn/dissolve-burn#sim-smoke',[emberSmoke]],
  ['extracted-emp-blast-sim-smoke',[dyingCharge]],
  ['scifi/emp-blast#sim-smoke',[dyingCharge]],
  ['pixelfx-scifi-emp-blast',[dyingCharge]],
  ['extracted-frost-nova-sim-vapour',[creepingFrost]],
  ['ice/frost-nova#sim-vapour',[creepingFrost]],
  // Nor have these three: the shattered one, the rocket and the one that is beamed in.
  ['extracted-shatter-death-sim-vapour',[brokenChill]],
  ['spawn/shatter-death#sim-vapour',[brokenChill]],
  ['extracted-firework-rocket-sim-vapour',[hungHaze]],
  ['explosions/firework-rocket#sim-vapour',[hungHaze]],
  ['extracted-warp-in-sim-vapour',[partedMist]],
  ['scifi/warp-in#sim-vapour',[partedMist]],
  ['extracted-firework-burst-sim-vapour',[petalHazeOpen]],
  ['explosions/firework-burst#sim-vapour',[petalHazeOpen]],
  ['pixelfx-explosions-firework-burst',[petalHazeOpen]],
  ['extracted-dirt-explosion-sim-dust',[landingDust]],
  ['explosions/dirt-explosion#sim-dust',[landingDust]],
  ['extracted-thorns-sim-dust',[sunkenDust]],
  ['nature/thorns#sim-dust',[sunkenDust]],
  // Five bolts. The thunderclap and the charge have no complete effect of their own.
  ['extracted-zap-hit-stroke',[litGrip]],
  ['lightning/zap-hit#stroke',[litGrip]],
  ['extracted-tesla-coil-stroke',[litRoot]],
  ['lightning/tesla-coil#stroke',[litRoot]],
  ['pixelfx-lightning-tesla-coil',[litRoot]],
  ['extracted-thunderclap-stroke',[litClapped]],
  ['lightning/thunderclap#stroke',[litClapped]],
  ['extracted-charge-up-stroke',[litFlung]],
  ['lightning/charge-up#stroke',[litFlung]],
  // The small current that is left round the caster of the thunderclap, a layer beside its bolt.
  ['extracted-thunderclap-crackle',[thunderSparks]],
  ['lightning/thunderclap#crackle',[thunderSparks]],
  // The arcs of the plasma explosion, and the complete effect that holds them.
  ['extracted-plasma-explosion-arc',[partedArcs]],
  ['explosions/plasma-explosion#arc',[partedArcs]],
  ['pixelfx-plasma-explosion',[partedArcs]],
  // The pieces of the frozen body, which is another one without a complete effect, and the
  // splinters of the shattered block.
  ['extracted-freeze-line',[cutEdges]],
  ['ice/freeze#line',[cutEdges]],
  ['extracted-ice-shatter-bits-draw',[cubeChips]],
  ['ice/ice-shatter#bits-draw',[cubeChips]],
  ['pixelfx-ice-ice-shatter',[cubeChips]],
  // The splinters of the spikes and the snow of the blizzard, each the second drawing.
  ['extracted-ice-spikes-bits-draw',[heapedChips]],
  ['ice/ice-spikes#bits-draw',[heapedChips]],
  ['pixelfx-ice-ice-spikes',[heapedChips]],
  ['extracted-blizzard-vortex-solid',[snowMist]],
  ['ice/blizzard-vortex#solid',[snowMist]],
  ['pixelfx-ice-blizzard-vortex',[snowMist,longGusts]],
  ['extracted-spark-arc-stroke',[litClimb]],
  ['lightning/spark-arc#stroke',[litClimb]],
  ['pixelfx-lightning-spark-arc',[litClimb]],
  // Eleven of ice, water, wind, earth, magic and energy. Where another layer of the effect has a
  // version, the complete effect offers each by itself, and as layers they go together. The frozen
  // body is the one without a complete effect.
  ['extracted-ice-lance-wake',[tornWake]],
  ['ice/ice-lance#wake',[tornWake]],
  ['extracted-ice-lance-mist',[curledChill]],
  ['ice/ice-lance#mist',[curledChill]],
  ['pixelfx-ice-ice-lance',[tornWake,curledChill]],
  ['extracted-freeze-sim-vapour',[footChill]],
  ['ice/freeze#sim-vapour',[footChill]],
  ['extracted-wave-crash-body',[hollowWave]],
  ['water/wave-crash#body',[hollowWave]],
  ['pixelfx-water-wave-crash',[hollowWave,hollowWaveFoam]],
  ['extracted-water-jet-pixels',[frayedStream]],
  ['water/water-jet#pixels',[frayedStream]],
  ['pixelfx-water-water-jet',[frayedStream]],
  ['extracted-leaf-storm-swirl',[floorEddy]],
  ['nature/leaf-storm#swirl',[floorEddy]],
  ['pixelfx-nature-leaf-storm',[floorEddy]],
  ['extracted-blizzard-vortex-streaks',[longGusts]],
  ['ice/blizzard-vortex#streaks',[longGusts]],
  ['extracted-ground-slam-line',[slamCracks]],
  ['impacts/ground-slam#line',[slamCracks]],
  ['extracted-heavy-landing-line',[landingCracks]],
  ['impacts/heavy-landing#line',[landingCracks]],
  ['extracted-arcane-orb-ring',[orbitTrails]],
  ['arcane/arcane-orb#ring',[orbitTrails]],
  ['pixelfx-arcane-orb',[orbitTrails]],
  ['extracted-shield-block-dome',[bentShell]],
  ['impacts/shield-block#dome',[bentShell]],
  ['pixelfx-impacts-shield-block',[bentShell]],
  // Four more. One is offered wherever it belongs, the wave with its foam and these two only as
  // complete effects. Their layers are among the drafts below.
  ['extracted-spell-charge-ring-at',[gatheredStrands]],
  ['arcane/spell-charge#ring-at',[gatheredStrands]],
  ['pixelfx-arcane-spell-charge',[gatheredStrands]],
  ['pixelfx-arcane-mana-burst',[tornPulse]],
  ['pixelfx-scifi-teleporter-pad',[risenVeil]]
]);
// What no list offers. The smoke of the thunderclap, the gun that fires on and on, the new end of
// the flamethrower's jet, the third drawing of the bolts of the charge and the splinters of the icicle
// were not confirmed. Three small currents are still under review, and so are thirteen drawings of
// ice, water, wind, earth, magic and energy wherever they belong, and the layers of two more whose
// complete effect is confirmed. A pair for a complete effect stays here even where both of its layers
// are confirmed, unless it was confirmed itself, as that of the wave was. The others are what a
// confirmed one was before, the first drawings of the plasma's arcs, of the splinters of the ice
// spikes and of the snow of the blizzard among them.
const drafts=new Map([
  ['extracted-small-explosion-sim-smoke',[curlDraft,curlThird]],
  ['explosions/small-explosion#sim-smoke',[curlDraft,curlThird]],
  ['pixelfx-small-explosion',[curlDraft,curlThird]],
  ['extracted-zap-hit-stroke',[grippingArc]],
  ['lightning/zap-hit#stroke',[grippingArc]],
  ['pixelfx-lightning-zap-hit',[grippingArc,grippingArcWisp]],
  ['extracted-tesla-coil-stroke',[rootedBolt]],
  ['lightning/tesla-coil#stroke',[rootedBolt]],
  ['pixelfx-lightning-tesla-coil',[rootedBolt]],
  ['extracted-charge-up-stroke',[flungBolts,burstFlung]],
  ['lightning/charge-up#stroke',[flungBolts,burstFlung]],
  ['extracted-thunderclap-stroke',[clappedBolts]],
  ['lightning/thunderclap#stroke',[clappedBolts]],
  ['extracted-spark-arc-stroke',[climbingArc]],
  ['lightning/spark-arc#stroke',[climbingArc]],
  ['pixelfx-lightning-spark-arc',[climbingArc]],
  ['extracted-charge-up-crackle',[chargeSparks]],
  ['lightning/charge-up#crackle',[chargeSparks]],
  ['extracted-emp-blast-stroke-arc',[pulseArcs]],
  ['scifi/emp-blast#stroke-arc',[pulseArcs]],
  ['pixelfx-scifi-emp-blast',[pulseArcs,pulseArcsHaze]],
  ['extracted-plasma-explosion-arc',[plasmaArcs]],
  ['explosions/plasma-explosion#arc',[plasmaArcs]],
  ['pixelfx-plasma-explosion',[plasmaArcs]],
  ['extracted-electrified-crackle',[bodySparks]],
  ['lightning/electrified#crackle',[bodySparks]],
  ['extracted-ice-spikes-bits-draw',[bladeSplinters]],
  ['ice/ice-spikes#bits-draw',[bladeSplinters]],
  ['pixelfx-ice-ice-spikes',[bladeSplinters]],
  ['extracted-blizzard-vortex-solid',[snowClumps]],
  ['ice/blizzard-vortex#solid',[snowClumps]],
  ['pixelfx-ice-blizzard-vortex',[snowClumps,mistGusts]],
  ['extracted-icicle-fall-bits-draw',[icicleStubs]],
  ['ice/icicle-fall#bits-draw',[icicleStubs]],
  ['pixelfx-ice-icicle-fall',[icicleStubs]],
  ['pixelfx-ice-ice-lance',[tornWakeChill]],
  ['extracted-ice-shatter-line',[slabEdges]],
  ['ice/ice-shatter#line',[slabEdges]],
  ['pixelfx-ice-ice-shatter',[slabEdges,cubeChipsSlabs]],
  ['extracted-wave-crash-billow',[tornFoam]],
  ['water/wave-crash#billow',[tornFoam]],
  ['pixelfx-water-wave-crash',[tornFoam]],
  ['extracted-geyser-column',[surgingColumn]],
  ['water/geyser#column',[surgingColumn]],
  ['pixelfx-water-geyser',[surgingColumn]],
  ['extracted-splash-jet',[neckedJet]],
  ['water/splash#jet',[neckedJet]],
  ['pixelfx-water-splash',[neckedJet]],
  ['extracted-tornado-solid',[sweptSkirt,sweptSkirtSecond]],
  ['nature/tornado#solid',[sweptSkirt,sweptSkirtSecond]],
  ['extracted-ground-slam-rock',[slamStones]],
  ['impacts/ground-slam#rock',[slamStones]],
  ['pixelfx-impacts-ground-slam',[slamStones]],
  ['extracted-dirt-explosion-rock',[crumblingClods,crumblingClodsSecond]],
  ['explosions/dirt-explosion#rock',[crumblingClods,crumblingClodsSecond]],
  ['pixelfx-explosions-dirt-explosion',[crumblingClods,crumblingClodsSecond]],
  ['extracted-earth-spike-draw-rock',[spikeRubble]],
  ['nature/earth-spike#draw-rock',[spikeRubble]],
  ['pixelfx-nature-earth-spike',[spikeRubble]],
  ['extracted-quake-draw-rock',[heavedSlabs]],
  ['nature/quake#draw-rock',[heavedSlabs]],
  ['pixelfx-nature-quake',[heavedSlabs]],
  ['extracted-arcane-missiles-head',[pointedBolt,pointedBoltSecond]],
  ['arcane/arcane-missiles#head',[pointedBolt,pointedBoltSecond]],
  ['pixelfx-arcane-arcane-missiles',[pointedBolt,pointedBoltSecond]],
  ['extracted-mana-burst-ring',[tornPulseLayer]],
  ['arcane/mana-burst#ring',[tornPulseLayer]],
  ['extracted-magic-circle-cast-pixels',[floorSurge,floorSurgeSecond]],
  ['arcane/magic-circle-cast#pixels',[floorSurge,floorSurgeSecond]],
  ['pixelfx-arcane-magic-circle-cast',[floorSurge,floorSurgeSecond]],
  ['extracted-implosion-solid',[foldedVoid]],
  ['explosions/implosion#solid',[foldedVoid]],
  ['pixelfx-explosions-implosion',[foldedVoid]],
  ['extracted-energy-disc-paint',[woundDisc]],
  ['projectiles/energy-disc#paint',[woundDisc]],
  ['pixelfx-projectiles-energy-disc',[woundDisc]],
  ['extracted-teleporter-pad-pixels',[risenVeilLayer]],
  ['scifi/teleporter-pad#pixels',[risenVeilLayer]],
  ['extracted-tornado-crown',[coiledCloud,coiledCloudSecond]],
  ['nature/tornado#crown',[coiledCloud,coiledCloudSecond]],
  ['pixelfx-nature-tornado',[sweptSkirt,coiledCloud,sweptSkirtCloud,sweptSkirtSecond,coiledCloudSecond,sweptSkirtCloudSecond]],
  ['extracted-thunderclap-sim-smoke',[windingHaze]],
  ['lightning/thunderclap#sim-smoke',[windingHaze]],
  ['extracted-muzzle-smg-cloud',[driftingHaze]],
  ['projectiles/muzzle-smg#cloud',[driftingHaze]],
  ['pixelfx-projectiles-muzzle-smg',[driftingHaze]],
  ['extracted-flamethrower-fire-puff',[curlingTip]],
  ['fire/flamethrower#fire-puff',[curlingTip]],
  ['pixelfx-fire-flamethrower',[curlingTip,tonguesTip,smokeTip,tonguesSmokeTip]],
  ['extracted-summon-rise-sim-smoke',[ringedSmokeFirst]],
  ['spawn/summon-rise#sim-smoke',[ringedSmokeFirst]],
  ['pixelfx-spawn-summon-rise',[ringedSmokeFirst]],
  ['extracted-firework-burst-sim-vapour',[petalHaze]],
  ['explosions/firework-burst#sim-vapour',[petalHaze]],
  ['pixelfx-explosions-firework-burst',[petalHaze]]
]);
// The four pieces of the first Studio have no shapes.
for(const id of ['fireball','flash','embers','smoke'])editions.set(id,[redrawnOf(id)]);
// A basic material offers its versions per shape, so those also need the shape.
export function editionsFor(id,style){
  const spec=materialById(id);
  return spec?styleEditions(spec,style):editions.get(id)??[];
}
export const draftsFor=id=>drafts.get(id)??[];
const known=(id,style)=>[...editionsFor(id,style),...draftsFor(id)];
export function validateEdition(id,value,style){
  if(!known(id,style).some(e=>e.id===value))throw Error('재료의 그림 버전을 확인하세요.');
  return value;
}
// How many cells a version reaches past its original on the left, top, right
// and bottom, measured with the default seed that frames a material's preview.
export const editionRoom=(id,edition)=>known(id).find(e=>e.id===edition)?.room??[0,0,0,0];
export function setEdition(options,id){
  if(id)options.edition=id;
  else delete options.edition;
}

// Exported with the complete effect as text, so it only uses its arguments.
// The original strikes on F62–65 of its 120 frames and draws a new bolt on
// each of them. This one keeps the bolt of F62, bends and forks included.
export function createHeldBolt(zigzag,stroke,rng){
  const fps=30,first=62;
  // White core about 3, 2, 1 and 0 px wide. `light` times `size` follows the
  // original beat of 1, .6, .9, .4, which the flash on the floor still has.
  const steps=[
    {power:1,size:.7,light:.5,hero:true},
    {power:.8,size:.62,light:.3,core:.72},
    {power:.6,size:.7,light:.45},
    {power:.3,size:.62,light:.2,stubs:.45}
  ];
  // The ball's wandering path and radius, as the original computes them.
  const at=t=>{
    const a=t/4*Math.PI*2;
    return [38*Math.sin(a)+9*Math.sin(2*a+1),-42+13*Math.sin(2*a+.4)+6*Math.sin(3*a+.5)];
  };
  const underside=(seed,t,frame)=>{
    const [x,y]=at(t);
    return [x,y+(5.2+.6*Math.sin(t*9)+.4*rng(seed,1,frame).range(-1,1))];
  };
  return (p,C,seed,t,frame,strike=0)=>{
    const step=steps[frame-first];
    if(!step)return;
    const from=underside(seed,first/fps,first),to=underside(seed,t,frame);
    const floor=at(first/fps)[0]+rng(seed,3).range(-10,10);
    // Another strike takes another of the four bolts the original draws.
    const bolt=zigzag(rng(seed,4,first+strike%4),from[0],from[1],floor,0,.28,.4);
    // Follow the ball at the top and stay on the same spot of the floor.
    const paths=bolt.paths.map(({pts,w})=>({w,pts:pts.map(([x,y])=>{
      const height=y/from[1];
      return [x+(to[0]-from[0])*height,to[1]*height];
    })}));
    // The forks draw back to where they split off before the bolt goes out.
    if(step.stubs)for(const {pts,w} of paths)if(w<1){
      const end=Math.ceil((pts.length-1)*step.stubs);
      for(let i=0;i<end;i++)p.line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],C[3]);
    }
    stroke(p,{paths},step.power,C,step.size,{hero:step.hero,core:step.core,light:step.light/step.power});
  };
}
const heldBolt=createHeldBolt(zigzag,stroke,rng);
const heldArc=createHeldArcs(stroke,rng),litArc=createLitArcs(stroke,rng),burstArc=createBurstBolts(stroke);
// The original light reaches about four times as far as the arms. A quarter of
// its radius ends where they do on F9–12, and still grows on the same beat.
const glowWidth=.25;

// Exported with the complete effect as text, so it only uses its arguments.
// Which of the eight colours a cell of the flame pillar takes, `q` being how far
// it is from the middle of the column in shares of its half-width. The original
// is white up to .12, cream up to .26 and yellow up to .42, so its hotter strands
// disappear in the middle. These three narrow and the gold around them reaches
// further in. From gold outwards every cell stays, and so do F17 and F18, the
// two white-hot frames of the eruption. The core has its new width on F24.
export function pillarStep(q,t){
  const x=Math.max(0,Math.min(1,(t-.6)/.18)),k=x*x*(3-2*x);
  return q<.12-.08*k?0:q<.26-.17*k?1:q<.42-.25*k?2:q<.56?3:q<.7?4:q<.84?5:q<.96?6:7;
}

// Exported with the complete effect as text, so it only uses its arguments.
// The original's 13 tongues sit almost evenly along the jet, grow with the
// distance from the nozzle and have a white and yellow heart that disappears in
// the light around them. Here five of different sizes lead, each with a shorter
// one beside it and three more in between, and gold is their brightest colour.
// They ride at the same speed and flicker on the same noise, the tallest rise
// three cells higher, and the gap of the sputter still cuts them off.
export function createJetTongues(flameTongue,rand){
  const lead=[1.25,.9,1.15,.85,1.05],count=lead.length;
  const layers=[[1,1,6],[.8,.9,5],[.6,.76,4],[.36,.5,3]];
  return (p,t,{S,L,V,D,N,H,cy,width,flow})=>{
    const between=(a,b,i,k)=>a+(b-a)*rand(S,i,k),turn=Math.floor(rand(S,71)*count);
    for(let i=0;i<13;i++){
      const group=i%count,role=Math.floor(i/count),size=lead[(group+turn)%count];
      let at=group/count+between(-.045,.045,group,72),tall=size;
      if(role===1){
        at+=(rand(S,group,75)<.7?1:-1)*between(.03,.055,i,73);
        tall=size*between(.7,.95,i,74);
      }else if(role===2){
        at+=.5/count+between(-.025,.025,i,73);
        tall=between(.85,1.1,i,74);
      }
      const n=(S*3+i)*19,ph=(at+1+t/D)%1,x=10+ph*(L-14),k=flow(t-x/V);
      if(k<.35)continue;
      const h=tall*(2+11*(x/L))*(.55+.6*(.5+.5*N(5,n+1)))*k*Math.min(1,(1-ph)*6);
      flameTongue(p,x,cy(x)-width(x)*.6,h,(1.1+1.6*(x/L))*(role?1.4:1.9),-h*between(.4,.75,i,76),N,n,H,layers);
    }
  };
}
const jetTongues=createJetTongues(flameTongue,rand);
const frostStrands=createFrostStrands(tileFbm,clamp);
const drawMasses=createSmokeMasses();
const bombSmoke=createBombSmoke(drawMasses,smooth,TAU,P.VAPOUR);
const bombDraft=createBombDraft(createBombSmoke,drawMasses,smooth,TAU,P.VAPOUR);
// The fire keeps its own colours under every palette, so its smoke does too.
const ember=mix(FIRE_RAMP[7],FIRE_RAMP[8],.5);
const blastTools={SMOKE:P.SMOKE,BIG:PF.BIG,ramp:SMOKE_RAMP,ember,mix,scale,smooth,WHITE};
const blastSmoke=createBlastSmoke(drawMasses,blastTools),blastDraft=createBlastDraft(createBlastSmoke,drawMasses,blastTools);
const blastThird=createBlastThird(createBlastDraft,createBlastSmoke,drawMasses,blastTools);
const blastFourth=createBlastFourth(createBlastThird,createBlastDraft,createBlastSmoke,drawMasses,blastTools);

const gunSmoke=createGunSmoke(drawMasses,{smooth,mix}),gunBall=createGunBall(smooth,mix);
const dustMasses=createDustMasses(),dustTools={SMOKE:P.SMOKE,BIG:PF.BIG,mix,scale,smooth,WHITE};
const dirtDust=createDirtDust(dustMasses,dustTools);
const impactSmoke=Object.fromEntries(Object.entries(impactLooks).map(([source,look])=>[source,createImpactSmoke(dustMasses,dustTools,look)]));
const roleTools={...dustTools,ramp:SMOKE_RAMP};
const roleSmoke=Object.fromEntries([
  ...Object.entries(floorLooks).map(([source,look])=>[source,createFloorDust(createImpactSmoke,dustMasses,roleTools,look)]),
  ...Object.entries(airLooks).map(([source,look])=>[source,createAirHaze(dustMasses,roleTools,look)])
]);
const spotTools={...roleTools,DUST:P.DUST};
const spotDust=Object.fromEntries(Object.entries(spotLooks).map(([source,look])=>[source,createSpotDust(createImpactSmoke,dustMasses,spotTools,look)]));
spotDust['lightning/lightning-strike']=createScorchHaze(createAirHaze,dustMasses,roleTools,scorchLook);
// These two are played as works of sixteen and thirteen layers and have no text of their own.
const quickMasses=createQuickMasses(dustMasses,Painter),layered=new Set(['explosions/big-explosion','explosions/nuke']);
const explosionSmoke=Object.fromEntries(Object.entries(explosionLooks).map(([source,look])=>
  [source,createExplosionSmoke(createImpactSmoke,layered.has(source)?quickMasses:dustMasses,{...roleTools,ember},look)]));

const shotSmoke=Object.fromEntries(Object.entries(shotLooks).map(([source,look])=>
  [source,createShotSmoke(createImpactSmoke,dustMasses,dustTools,look)]));

const steadyTools={...roleTools,ember},steadySmoke=Object.fromEntries(Object.entries(steadyLooks).map(([source,look])=>[source,createSteadySmoke(createImpactSmoke,dustMasses,steadyTools,look)]));
const steadyParticles=Object.fromEntries(Object.keys(steadyLooks).filter(source=>!steadyRuns[source]).map(source=>
  [source,createSteadyParticles(steadySmoke[source],steadyTools,steadyLooks[source])]));
const closedParticles=Object.fromEntries(Object.entries(closings).map(([source,end])=>[source,createSteadyParticles(
  createClosingSmoke(draw=>createSteadySmoke(createImpactSmoke,draw,steadyTools,steadyLooks[source]),dustMasses,smooth,end),steadyTools,steadyLooks[source])]));

const flameMasses=createFlameMasses();
const burstFire=Object.fromEntries(Object.entries(burstLooks).map(([source,look])=>[source,createBurstFire(flameMasses,{FIRE:P.FIRE,BACK:PF.BACK,ramp:FIRE_RAMP},look)]));
const meteorFire=createMeteorFire(flameMasses,{FIRE:P.FIRE,BACK:PF.BACK}),breathFire=createBreathFire(flameMasses),tornadoFire=createTornadoFire(pnoise);
const blastFire=Object.fromEntries(Object.entries(blastLooks).map(([source,look])=>[source,createBlastFire(flameMasses,look)])),plumeFire=createPlumeFire(lobe,clamp);
const tailFire=createTailFire(flameMasses),tipFire=createTipFire(flameMasses),breathTongue=createBreathTongue(flameMasses,clamp),ringFire=createRingFire(flameMasses,noise),shedFire=createShedFire(flameMasses,{FIRE:P.FIRE,BACK:PF.BACK}),fannedFlames=createFannedFire(flameMasses,{FIRE:P.FIRE,BACK:PF.BACK});
const builtInSmoke=(source,tools)=>createBuiltInSmoke(createSteadySmoke,dustMasses,{...steadyTools,...tools},builtInLooks[source]);
const jetSmoke=createSteadyParticles(builtInSmoke('scifi/jetpack'),steadyTools,builtInLooks['scifi/jetpack']);
const mistTools={VAPOUR:P.VAPOUR,mix,scale,smooth,WHITE},mistMeta={'ice/frost-nova':nova,'ice/freeze':freeze,'spawn/shatter-death':shatter,'scifi/warp-in':warp};
const floorMist=Object.fromEntries(Object.entries(mistLooks).map(([source,look])=>[source,createFloorMist(createImpactSmoke,dustMasses,mistBirth,mistTools,look)]));
floorMist['ice/freeze']=createFootChill(dustMasses,mistBirth,mistTools);
const burstHaze=Object.fromEntries(Object.entries(burstLooks6).map(([source,look])=>[source,createBurstHaze(dustMasses,mistBirth,mistTools,look)]));
const openHaze=Object.fromEntries(Object.entries(openLooks).map(([source,look])=>[source,createOpenHaze(createBurstHaze,dustMasses,mistBirth,mistTools,burstLooks6[source],look)]));
const fallenDust=Object.fromEntries(Object.entries(dustLooks).map(([source,look])=>[source,createFallenDust(dustMasses,{DUST:P.DUST,mix,scale,smooth,WHITE},look)]));
// Some shapes of the pass that all solid ones share are drawn anew, and the others stay.
// `scene` says for the time `t` which ones, by their place and size, and what is drawn for
// them. It goes where the original asks for the first, whether or not that one leaves a cell.
function amongSolids(side,scene){
  return (view,key,t)=>{
    if(key!=='solid'||view.layer!==side)return;
    const [taken,draw]=scene(t),cells={each:view.each.bind(view),put:view.put.bind(view),blendPx:view.blendPx.bind(view)};
    let drawn=false;
    for(const name of ['circle','disc']){
      const shape=view[name];
      view[name]=(x,y,r,c,a)=>{
        if(!taken(name,x,y,r))return shape.call(view,x,y,r,c,a);
        if(!drawn){drawn=true;draw(cells);}
      };
    }
  };
}
const placesOf=(list,shapes)=>{
  const places=new Set(list.flatMap(q=>shapes(q).map(String)));
  return (name,...shape)=>places.has(String(shape));
};
function builtInStyle(source,settings){
  const at=builtInRuns[source](settings);
  if(source==='scifi/jetpack')return amongSolids('front',t=>{
    const smoke=at(t);
    return [placesOf(smoke,discsOf),p=>jetSmoke(p,smoke,t)];
  });
  // Behind the shadow flames nothing but the smoke is drawn as discs.
  const smoke=builtInSmoke(source,shadowColours(settings));
  return amongSolids('back',t=>[name=>name==='disc',p=>smoke(p,at(t),t)]);
}
// These arrive cell by cell in a pass of their own. The new fire is drawn once and the
// cells are kept silent. The meteor's ring of dust comes as dots. `when` says at what
// point of the effect: with the first cell, or as soon as the pass of that name opens.
// The breath opens its own with its first puff and the meteor that of its particles right
// after its last one, whether or not those puffs still leave a cell. That is where the
// complete effect draws them.
function cellStyle(wanted,draw,when){
  return (view,key,t)=>{
    if(view.layer==='back'||key!==wanted&&key!==when)return;
    const put=view.put.bind(view),cell=(x,y,c,a=1)=>{if(a>0)put(view.cellX(x,y),view.cellY(x,y),c,a);};
    let drawn=!!when;
    const now=()=>draw({each:view.each.bind(view),put,cell},t),once=()=>{if(!drawn){drawn=true;now();}};
    if(key===when)now();
    if(key!==wanted)return;
    for(const name of ['put','px','blend','blendPx'])view[name]=once;
    view.dot=cell;
  };
}
// The layer of an effect that holds its fire. The smoke beside it has versions of its own.
const fireLayer={'explosions/grenade':'solid','explosions/barrel-explosion':'solid','explosions/big-explosion':'plume','explosions/small-explosion':'sim-fire','projectiles/homing-missile':'sim-fire',
  'fire/meteor':'pixels','fire/fire-breath':'fire-puff','fire/fire-tornado':'pixels'};
// The fires of the third bundle and the end of the jet. The breath and the big explosion have
// one beside the fire above.
const tongueLayer={'fire/flamethrower':'fire-puff','fire/fireball':'tail','fire/fire-breath':'flame-tongue','fire/fire-ring':'flame-tongue','fire/flame-pillar':'pixels','explosions/big-explosion':'fire'};
// The tongue the original draws for one puff of its breath.
const coolLick=[[1,1,7],[.72,.82,6],[.44,.58,5]];
function firstLick(p,[age,x,y,q],H,N){
  const u=age/q.fl,edge=Math.abs(q.e),size=q.s*(.75+1.6*u),tear=clamp((u-.32)/.2);
  if(!tear)return;
  const heat=Math.min(.999,Math.pow(u,1.5)*(.85+.2*edge)+.3*edge*edge),n=Math.floor(q.f*1e5),h=size*(1.5+.5*N(4,n))*(1.2-heat*.6)*tear;
  flameTongue(p,x,y+size*.3,h,size*.5*(1.1-heat*.5),-h*.4+N(2.5,n+1)*2,N,n,H,heat<.45?LAYERS:heat<.72?BACK_LAYERS:coolLick);
}
function tonguesStyle(source,settings){
  const key=tongueLayer[source];
  if(source==='fire/fireball')return (view,pass)=>{
    if(pass===key)view.tail=(fire,H)=>tailFire(view,fire,H);
  };
  // The drops of the jet and what its nozzle spits out are in the same layer. Only the list
  // at its end is taken over.
  if(source==='fire/flamethrower')return (view,pass)=>{
    if(pass===key)view.tip=(fire,H)=>tipFire(view,fire,H);
  };
  if(source==='explosions/big-explosion')return (view,pass)=>{
    if(pass===key)view.fires=(list,FR)=>fannedFlames(view,list,FR);
  };
  if(source==='fire/fire-breath'){
    // Between two tongues the original draws the round part of the next puff. Its cells come
    // one by one, so count how many each tongue has: that says when it is another's turn.
    const at=breathRun(settings),noiseAt=noiseFor(fireBreath.duration);
    return (view,pass,t)=>{
      if(pass!==key)return;
      const {fire,H}=at(t),p=cellsOf(view),N=(rate,seed=0,off=0)=>noiseAt(t,rate,seed,off),starts=[];
      let cells=0,seen=0,next=0;
      for(const puff of fire){
        starts.push(cells);
        firstLick({px:()=>{cells++;}},puff,H,N);
      }
      const upTo=n=>{while(next<fire.length&&starts[next]<=n)breathTongue(p,fire[next++],H);};
      view.px=()=>upTo(seen++);
      return ()=>upTo(cells);
    };
  }
  if(source==='fire/flame-pillar'){
    // Its layer also holds the ring of dots on the floor, which stays.
    const at=pillarRun(settings);
    return cellStyle(key,(p,t)=>{const {list,H}=at(t);shedFire(p,list,H);},'stream');
  }
  // The far half of the ring and the near one, each where the original draws its own.
  const at=ringRun(settings);
  return (view,pass,t)=>{
    if(pass!==key)return;
    const {list,H,reach,flat}=at(t,view.layer==='back');
    ringFire(cellsOf(view),list,H,t,{reach,flat});
    view.px=()=>{};
  };
}
// The operations of a pass a new drawing uses, before the original's are kept silent.
const cellsOf=view=>({each:view.each.bind(view),put:view.put.bind(view)});
function fireStyle(source,settings){
  if(burstFire[source])return burstStyle(burstFire[source]);
  if(blastRuns[source]){
    const at=blastRuns[source](settings);
    return amongSolids('front',t=>{
      const {fires,ramp}=at(t);
      return [placesOf(fires,ballsOf),p=>blastFire[source](p,fires,ramp)];
    });
  }
  const key=fireLayer[source];
  // The fireball of the big explosion asks for its drawing in both of the ways it is run.
  if(source==='explosions/big-explosion')return (view,pass)=>{
    if(pass===key)view.plume=(plume,FR,SM)=>plumeFire(view,plume,FR,SM);
  };
  if(source==='fire/meteor'){
    const at=meteorRun(settings);
    return cellStyle(key,(p,t)=>{const {list,H,t:now}=at(t);meteorFire(p,list,H,now);},'stream');
  }
  if(source==='fire/fire-breath'){
    const at=breathRun(settings);
    return cellStyle(key,(p,t)=>{const {fire,H}=at(t);breathFire(p,fire,H);},key);
  }
  const at=tornadoRun(settings);
  return cellStyle(key,(p,t)=>{const {H,...column}=at(t);tornadoFire(p,H,column);});
}
// Two versions in one effect. Each hands on the particles it does not draw, and may have
// something left for the end.
function together(...styles){
  return (view,key,t)=>{
    const last=[],hands=styles.flatMap(style=>{
      delete view.particles;
      const done=style(view,key,t);
      if(done)last.push(done);
      return Object.hasOwn(view,'particles')?[view.particles]:[];
    });
    if(hands.length)view.particles=(list,side)=>hands.reduce((rest,take)=>take(rest,side),list);
    if(last.length)return ()=>last.forEach(done=>done());
  };
}
function burstStyle(fire){
  return (view,key)=>{
    if(key==='stream')view.particles=(list,side)=>side==='back'?list:fire(view,list);
  };
}
// The bolts of the first bundle are offered to the version that draws them.
const boltLayer=Object.fromEntries(['zap-hit','tesla-coil','charge-up','thunderclap','spark-arc'].map(name=>['lightning/'+name,'stroke']));
const litArcs=new Set([litGrip,litRoot,litFlung,litClapped,litClimb].map(e=>e.id));
function arcStyle(source,settings,edition){
  const strike=edition===burstFlung.id?burstArc:litArcs.has(edition)?litArc:heldArc;
  return (view,key)=>{
    if(key==='stroke')view.bolt=(...bolt)=>strike(view,...bolt);
  };
}
// So are the small currents of the second one. Each takes its own over, and nothing else.
const shortArcs=createShortArcs(),sparks=createSparks(shortArcs,crackle);
const restDrawings={
  'lightning/charge-up':createChargeSparks(shortArcs,sparks,zigzag,rng),
  'lightning/thunderclap':createThunderSparks(shortArcs,sparks,zigzag,rng),
  'lightning/electrified':createBodySparks(sparks,zigzag,rng),
  'scifi/emp-blast':createPulseArcs(shortArcs,strokeArc,bolt,Rng),
  'explosions/plasma-explosion':createPlasmaArcs(shortArcs,bolt,forks,rng),
  'ice/freeze':createIcePieces(Panes.prototype.draw),
  'ice/blizzard-vortex':createSnowClumps(),
  ...Object.fromEntries(Object.entries(iceLooks).map(([source,look])=>[source,createIceChips(B.SHARD,look)]))
};
// Two of the ice have a second one, on the same lines.
const secondDrawings={[heapedChips.id]:createHeapedChips(B.SHARD,heapLook),[snowMist.id]:createSnowMist()};
// The air of the lance and the edges of the block. Each of these is a layer of its own beside those
// above, so it can be taken together with them.
const ownCalls={...airCalls,...waterCalls,...windCalls,...earthCalls,...magicCalls,...energyCalls};
const airDrawings={'ice/ice-lance#wake':createLanceWake(),'ice/ice-lance#mist':createLanceMist(),'ice/ice-shatter#line':createBlockPieces(Panes.prototype.draw),
  'water/wave-crash#body':createHollowWave(noise2),'water/wave-crash#billow':createTornFoam(noise2),'water/geyser#column':createSurgingColumn(noise2),
  'water/splash#jet':createNeckedJet(),'water/water-jet#pixels':createFrayedStream(tileNoise),
  ...Object.fromEntries(Object.entries(draggedLooks).map(([part,look])=>[part,createSweptDust(cycle,rng,look)])),
  'nature/tornado#crown':createCoiledCloud(rng,mix),'ice/blizzard-vortex#streaks':createLongGusts(cycle),
  'impacts/ground-slam#rock':createSplitStones(),'nature/earth-spike#draw-rock':createSplitStones(),
  'explosions/dirt-explosion#rock':createThrownClods(GRAVITY),'nature/quake#draw-rock':createHeavedSlabs(createSplitStones()),
  ...Object.fromEntries(Object.entries(crackLooks).map(([part,look])=>[part,createOpenCracks(look)])),
  'arcane/spell-charge#ring-at':createGatheredStrands(),'arcane/arcane-orb#ring':createOrbitTrails(),
  'arcane/arcane-missiles#head':createPointedBolt(),'arcane/mana-burst#ring':createTornPulse(),
  'arcane/magic-circle-cast#pixels':createFloorSurge(),
  'explosions/implosion#solid':createFoldedVoid(),'impacts/shield-block#dome':createBentShell(),
  'projectiles/energy-disc#paint':createWoundDisc(),'scifi/teleporter-pad#pixels':createRisenVeil()};
// The five that were drawn a second time, on the same lines as the first.
const secondAir={[sweptSkirtSecond.id]:createSkimmedDust(cycle,rng,skimmedLook),[coiledCloudSecond.id]:createClosedCloud(rng,mix),
  [crumblingClodsSecond.id]:createHeapedClods(GRAVITY),[pointedBoltSecond.id]:createNarrowBolt(),[floorSurgeSecond.id]:createLowSurge()};
function airStyle(part,edition){
  const [layer,name]=ownCalls[part],draw=secondAir[edition]??airDrawings[part];
  return (view,key)=>{
    if(key===layer)view[name]=(...current)=>draw(view,...current);
  };
}
const smallCalls={...restCalls,...iceCalls};
const restLayer=Object.fromEntries(Object.entries(smallCalls).map(([source,[key]])=>[source,key]));
// The second drawing of the plasma's arcs moves some of them. In a bundle of layers the line
// repair fills single cells of the shock rings, which the complete effect does not. Under an
// arc of the original that was not to be seen, so where such a cell lies bare now it is not
// filled, or the two would differ in places where they did not before: one of the far half of
// the ring, which is finished by then, is emptied again, and an empty one holds a colour
// without opacity until the pass is over.
const partedDrawing=createPartedArcs(shortArcs,bolt,forks,rng),plainArcs=createPlainArcs(bolt,forks,rng),unseen=0xffffff;
function partedStyle(){
  let behind;
  return (view,key)=>{
    const {C}=view;
    if(key==='pixels'&&view.layer==='back')behind=C.slice();
    if(key!=='arc')return;
    const bare=[];
    view.arcs=(...current)=>{
      const covered=new Uint32Array(C.length),before=C.slice();
      partedDrawing(view,...current);
      plainArcs(Object.create(view,{C:{value:covered},glowLine:{value(){}}}),...current);
      for(let i=0;i<C.length;i++)if(covered[i]&&C[i]===before[i]&&(!C[i]||behind&&!behind[i]&&C[i]>>>24<255)){
        C[i]=unseen;
        bare.push(i);
      }
    };
    return ()=>{
      for(const i of bare)if(C[i]===unseen)C[i]=0;
      behind=null;
    };
  };
}
function restStyle(source,settings,edition){
  if(edition===partedArcs.id)return partedStyle();
  const [layer,name]=smallCalls[source],draw=secondDrawings[edition]??restDrawings[source];
  return (view,key)=>{
    if(key===layer)view[name]=(...current)=>draw(view,...current);
  };
}
export function editionStyle(source,layers,settings,strike){
  const keys=new Map(layers.filter(l=>l.edition).map(l=>[l.id.slice(source.length+1),l.edition]));
  if(!keys.size)return;
  const flames=[];
  for(const [{[source]:layer},style] of [[fireLayer,fireStyle],[tongueLayer,tonguesStyle],[boltLayer,arcStyle],[restLayer,restStyle]])if(keys.has(layer)){
    flames.push(style(source,settings,keys.get(layer)));
    keys.delete(layer);
  }
  for(const layer of [...keys.keys()])if(airDrawings[source+'#'+layer]){
    flames.push(airStyle(source+'#'+layer,keys.get(layer)));
    keys.delete(layer);
  }
  if(!keys.size)return flames.length>1?together(...flames):flames[0];
  const smoke=smokeStyle(source,keys,settings,strike);
  return flames.length?together(smoke,...flames):smoke;
}
function smokeStyle(source,keys,settings,strike){
  // The small particles have a version of their own beside that of the smoke, or of the
  // snowflake, in the same effect.
  const small=smallStyle(source,keys,settings);
  if(small){
    const others=new Map([...keys].filter(([key])=>key!==small.key));
    return others.size?together(smokeStyle(source,others,settings,strike),small.style):small.style;
  }
  if(source==='fire/flame-pillar'){
    const core=coreStyle(keys,settings),wanted=keys.get('sim-smoke'),dust=dustStyle(keys,roleSmoke[source]),soot=steadyStyle(steadyParticles[source]);
    // The smoke of the pillar has two halves, so its version says which of them are new.
    return together(core,...wanted===liftedSoot.id?[]:[dust],...wanted===liftedSoot.id||wanted===liftedSootDust.id?[soot]:[]);
  }
  if(source==='fire/flamethrower')return together(...keys.has('flame-tongue')?[tongueStyle(keys,settings)]:[],...keys.has('smoke-puff')?[puffStyle(source,settings)]:[]);
  if(steadyRuns[source])return puffStyle(source,settings);
  if(builtInRuns[source])return builtInStyle(source,settings);
  if(closedParticles[source]&&keys.get('sim-smoke')!==ringedSmokeFirst.id)return steadyStyle(closedParticles[source]);
  if(steadyParticles[source])return steadyStyle(steadyParticles[source]);
  if(source==='ice/frost-breath')return breathStyle(keys,settings);
  if(source==='explosions/smoke-bomb')return bombStyle(keys,settings);
  if(source==='explosions/small-explosion')return blastStyle(keys);
  if(source==='projectiles/cannonball')return shotStyle(keys,settings);
  if(source==='explosions/dirt-explosion')return dustStyle(keys,dirtDust);
  if(Object.hasOwn(impactSmoke,source))return dustStyle(keys,impactSmoke[source]);
  if(Object.hasOwn(roleSmoke,source))return dustStyle(keys,roleSmoke[source]);
  if(Object.hasOwn(spotDust,source))return spotStyle(spotDust[source]);
  if(Object.hasOwn(explosionSmoke,source))return explosionStyle(explosionSmoke[source]);
  if(Object.hasOwn(shotSmoke,source))return cloudStyle(shotSmoke[source],shotRun(source,settings));
  return source==='ice/frost-nova'?glowStyle(keys):boltStyle(keys,settings,strike);
}
function smallStyle(source,keys,settings){
  const vapour=floorMist[source]??(keys.get('sim-vapour')===petalHazeOpen.id?openHaze:burstHaze)[source],key=vapour?'sim-vapour':'sim-dust',draw=vapour??fallenDust[source];
  if(!draw||!keys.has(key))return;
  // The light the original gives around its vapour has the colour of its own palette.
  const C=floorMist[source]&&fit(resolveOptions(mistMeta[source],settings).palette,8);
  return {key,style:(view,pass,t)=>{
    if(pass==='stream')view.particles=(list,side)=>side==='back'?draw(view,list,C?C[5]:t,C):list;
  }};
}
// The snowflake's pass has one glow. Its colour, strength and centre stay.
function glowStyle(keys){
  return (view,key)=>{
    if(!keys.has(key))return;
    const {glow}=view;
    view.glow=(x,y,r,c,k)=>glow.call(view,x,y,r*glowWidth,c,k);
  };
}
// Only the gust blends single cells: give each its new step and opacity. The
// lights keep their colour and strength and are told apart by their radius.
function breathStyle(keys,settings){
  const o=resolveOptions(breath,settings),C=fit(o.palette,8);
  return (view,key,t)=>{
    if(!keys.has(key))return;
    const {blendPx,glow,glowLine}=view;
    if(key==='pixels')view.blendPx=(sx,sy)=>{
      const [step,a]=frostStrands.cell(view.fromX(sx+.5,sy+.5),view.fromY(sx+.5,sy+.5),t,o);
      blendPx.call(view,sx,sy,C[step],a);
    };
    if(key==='rays')view.glowLine=(x0,y0,x1,y1,r,c,k)=>r===24?
      glowLine.call(view,x0,y0,...frostLight.end,frostLight.beam,c,k):glowLine.call(view,x0,y0,x1,y1,frostLight.core,c,k);
    if(key==='glow')view.glow=(x,y,r,c,k)=>
      glow.call(view,x,y,r===24?frostLight.mouth:r===9?frostLight.heart:r,c,k);
  };
}
// The column is drawn cell by cell. Pass each one on in its new colour.
function coreStyle(keys,settings){
  const {palette,seed,height}=resolveOptions(pillar,settings),H=hotFirst(fit(palette,9));
  return (view,key,t)=>{
    if(!keys.has(key))return;
    const cells=coreCells(seed,height,Math.round(t*30)),{px}=view;
    view.px=(x,y,c)=>{
      const cell=cells.get(x+','+y);
      px.call(view,x,y,cell&&c===H[cell[0]]?H[cell[1]]:c);
    };
  };
}
// The cells whose colour changes on one frame, with the original step and the
// new one. Shape, sway, strands and pulses are computed as the original does.
export function coreCells(seed,top,frame){
  const cells=new Map(),S=seed*13,start=.55,fall=1.95,gone=2.45;
  // The simulation adds up its time in steps of 1/120 s, and a pulse can turn
  // on exactly at such a sum.
  let t=0;
  for(let i=0;i<frame*4;i++)t+=1/30/4;
  const h=t<start?0:t<start+.12?top*ease.outCubic((t-start)/.12):
    t<fall?top*(1+.05*noise(t*3,S)):top*(1-ease.inQuad(clamp((t-fall)/(gone-fall))));
  const w=t<start?0:t<fall?12*(1+.45*Math.exp(-(t-start)*7))*(.94+.06*noise(t*9,S+1)):
    12*(1-smooth(fall,gone,t))+1.5*(1-smooth(gone-.1,gone,t));
  if(h<1||w<.3)return cells;
  const strands=Array.from({length:7},(_,i)=>{
    const o=(rand(i,S,1)-.5)*1.4,wide=.05+rand(i,S,2)*.06,f=1+rand(i,S,3)*2;
    return {at:o+.06*Math.sin(t*f*3+o*9),wide};
  });
  for(let y=0;y>=-h;y--){
    const v=-y/h,cx=noise(-y*.04+t*1.6,S+2)*1.6*v;
    const base=w*(1+.7*Math.max(0,1- -y/12)**2)*(1-smooth(.82,1,v)*.7);
    const [left,right]=[3,4].map(n=>base*(1+.65*Math.max(0,noise(y*.2+t*8,S+n))**1.5));
    const pulse=(-y*.032+t*3.6)%1<.09?1:0;
    for(let x=Math.floor(cx-left);x<=Math.ceil(cx+right);x++){
      const dx=x+.5-cx,q=Math.abs(dx)/(dx<0?left:right),from=pillarStep(q,0),to=pillarStep(q,t);
      if(from===to)continue;
      const hotter=pulse+strands.filter(s=>Math.abs(dx/w-s.at)<s.wide).length;
      if(from>hotter||to>hotter)cells.set(x+','+y,[Math.max(0,from-hotter),Math.max(0,to-hotter)]);
    }
  }
  return cells;
}
// All tongues share one pass, which opens at the first of them. Draw the new
// ones there, then keep the original ones silent. The jet's centre line, width
// and sputter are computed as the original does.
function tongueStyle(keys,settings){
  // A layer's own `speed` is its playback speed, not the 280 px/s of the jet.
  const {palette,seed:S}=resolveOptions(jet,settings),{reach:L,speed:V}=jet.options,H=hotFirst(fit(palette,9));
  const D=jet.duration,noiseAt=noiseFor(D),cough=.55;
  const flow=te=>{
    const u=((te%D)+D)%D;
    return 1-smooth(cough,cough+.04,u)*(1-smooth(cough+.1,cough+.16,u))+.25*Math.exp(-(((u-cough-.2)/.05)**2));
  };
  return (view,key,t)=>{
    if(!keys.has(key))return;
    const N=(rate,seed=0,off=0)=>noiseAt(t,rate,seed,off);
    const cy=x=>5*(x/L)**2+N(1.2,S+9,x*.02)*2.2*(x/L)**1.5;
    const width=x=>(2.1+5*Math.pow(x/L,.7))*flow(t-x/V);
    jetTongues(view,t,{S,L,V,D,N,H,cy,width,flow});
    view.px=()=>{};
  };
}
// A pass opens right where the original is about to draw its bolt. Draw there,
// under the same floor flash and sparks, then keep the original one silent.
function boltStyle(keys,settings,strike){
  const {palette,seed}=resolveOptions(ball,settings);
  return (view,key,t)=>{
    if(!keys.has(key))return;
    const frame=Math.floor(t*30+1e-6)%120;
    heldBolt(view,fit(palette,8),seed,frame/30,frame,strike);
    for(const name of ['glow','px','dot'])view[name]=()=>{};
  };
}

// All particles share one pass. Take the smoke out of it, behind everything.
function blastStyle(keys){
  const smoke={[curlDraft.id]:blastDraft,[curlThird.id]:blastThird,[curlFourth.id]:blastFourth}[keys.get('sim-smoke')]??blastSmoke;
  return (view,key)=>{
    if(key==='stream'&&keys.has('sim-smoke'))
      view.particles=(list,side)=>side==='back'?smoke(view,list,1):list;
  };
}
function dustStyle(keys,dust){
  return (view,key)=>{
    if(key==='stream'&&keys.has('sim-smoke'))
      view.particles=(list,side)=>side==='back'?dust(view,list):list;
  };
}
// The dust of the second bundle also needs the time, and the heavy landing draws its
// particles without telling a side.
function spotStyle(dust){
  return (view,key,t)=>{
    if(key==='stream')view.particles=(list,side)=>side==='front'?list:dust(view,list,t,view.layer);
  };
}
// The smoke of the third bundle also needs the time.
function explosionStyle(smoke){
  return (view,key,t)=>{
    if(key==='stream')view.particles=(list,side)=>side==='back'?smoke(view,list,t):list;
  };
}
// The smoke of the fifth bundle as well. Its clock is the one of its particles.
function steadyStyle(smoke){
  return (view,key,t)=>{
    if(key==='stream')view.particles=(list,side)=>side==='back'?smoke(view,list,t):list;
  };
}
// Three fires draw their puffs in a pass of their own, which opens at the first of them
// whether that one can still be seen or not. Draw the new smoke there and keep the
// original silent. The cough at the nozzle is the last thing the flamethrower draws.
function puffStyle(source,settings){
  const at=steadyRuns[source](settings);
  return (view,key,t)=>{
    if(key!=='smoke-puff')return;
    const cells={each:view.each.bind(view),blendPx:view.blendPx.bind(view)},all=at(t),last=all.filter(q=>q.last);
    steadySmoke[source](cells,all.filter(q=>!q.last),t);
    view.blend=view.blendPx=()=>{};
    if(last.length)return ()=>steadySmoke[source](cells,last,t);
  };
}
// The smoke arrives as one finished field, and the ball as three circles on the
// same spot. Draw the new ones at the first call and keep the original silent.
function shotStyle(keys,settings){
  const o=resolveOptions(shot,settings),F=fit(o.palette,9),SM=fit(o.smoke,7),IR=fit(o.iron,4);
  const WR=[SM[0],mix(F[1],SM[1],.5),mix(F[2],SM[2],.45),F[3],F[4],F[6],F[7]],at=gunShot(o);
  return (view,key,t)=>{
    if(!keys.has(key))return;
    if(key==='cloud'){
      const cells={each:view.each.bind(view),blendPx:view.blendPx.bind(view)};
      view.each=()=>{
        const {smoke}=at(Math.round(t*30)),heat=.2+1.3*Math.exp(-(t+.008)/.06),all=smoke.list;
        gunSmoke(cells,all,{SM,WR,heat,t});
        smoke.list=all.filter(q=>!q.warm);
        cloud(cells,smoke.puffs(),SM,WR,{dens:1.35,max:.86,lit:1.3});
        smoke.list=all;
      };
    }
    if(key==='solid'){
      const {circle}=view;
      view.circle=(x,y,r,c,a)=>{
        if(r===3.2)gunBall({circle:circle.bind(view)},{...at(Math.round(t*30)).ball,x,y},t,IR,F);
        else if(r!==2.6&&r!==1.8)circle.call(view,x,y,r,c,a);
      };
    }
  };
}
// The smoke of the fourth bundle arrives in the same way.
function cloudStyle(smoke,run){
  return (view,key,t)=>{
    if(key!=='cloud')return;
    const cells={each:view.each.bind(view),blendPx:view.blendPx.bind(view)};
    view.each=()=>{
      const {puffs,shades,...scene}=run(t);
      smoke(cells,puffs,shades,scene);
    };
  };
}
// The original keeps its smoke and its ball to itself, so run both beside it.
// The sparks and embers of the shot draw their numbers first.
export function gunShot({seed,height}){
  const ang=-.32,ca=Math.cos(ang),sa=Math.sin(ang),right=shot.size[0]-shot.origin[0]-3,top=3-shot.origin[1];
  let state;
  function start(){
    const R=new Rng(seed),smoke=new Smoke(R),ball={x:4,y:-height,vx:ca*330,vy:sa*330,out:false};
    for(let i=0;i<16+(22+10+8)*4;i++)R.next();
    for(let i=0;i<34;i++){
      const a=ang+R.range(-.4,.35),sp=R.range(40,260)*(i<12?1.1:.75);
      smoke.add({x:6+R.range(0,6),y:-height+R.range(-2,2),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r0:R.range(3,4.5),r1:R.range(9,16),
        life:R.range(2.7,3.5),a:R.range(.6,.75),b:R.range(.9,1),drag:R.range(2.2,3.2),rise:R.range(7,13),grow:R.range(1.5,2.4),
        curl:R.range(-1.2,.4),warm:1,delay:R.range(0,.05)});
    }
    state={R,smoke,ball,t:0,wisp:0,frame:0};
  }
  function step(dt){
    const {R,smoke,ball}=state;
    state.t+=dt;
    const t=state.t;
    if(!ball.out){
      const x0=ball.x,y0=ball.y;
      ball.vy+=260*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
      for(state.wisp+=Math.hypot(ball.x-x0,ball.y-y0)/2;state.wisp>1;state.wisp--){
        const f=R.next(),x=x0+(ball.x-x0)*f,y=y0+(ball.y-y0)*f;
        if(x<right-8&&x>24&&t<.6)smoke.add({x:x-3,y,vx:-ball.vx*.04,vy:-ball.vy*.04,r0:1,r1:R.range(2.5,3.6)*(1-t),
          life:R.range(.7,1.1),a:.5*(1-t),b:.95,drag:2,rise:5,grow:2});
      }
      if(ball.x>right||ball.y<top)ball.out=true;
    }
    smoke.update(dt);
  }
  return goal=>{
    if(!state||goal<state.frame)start();
    for(;state.frame<goal;state.frame++)for(let i=0;i<4;i++)step(1/30/4);
    return state;
  };
}
// The lobes are drawn cell by cell in the pass that also has the fuse and the
// cap of the canister. Draw all of one side at the first of those cells, then
// keep the original ones silent.
function bombStyle(keys,settings){
  const options=resolveOptions(bomb,settings),C=fit(options.palette,7),SM=[C[5],C[4],C[3],C[2],C[1]];
  const lobesAt=keys.has('pixels')&&bombLobes(options);
  const smoke=key=>keys.get(key)===rollingLumps2.id?bombDraft:bombSmoke;
  return (view,key,t)=>{
    if(key==='stream'&&keys.has('sim-vapour'))
      view.particles=(list,side)=>side==='back'?smoke(key).wisps(view,list,C):list;
    if(key!=='pixels'||!lobesAt)return;
    const {blendPx}=view;
    let drawn=false;
    view.blendPx=()=>{
      if(drawn)return;
      drawn=true;
      const cells={each:view.each.bind(view),blendPx:blendPx.bind(view)};
      smoke(key).cloud(cells,lobesAt(Math.round(t*30),view.layer),SM);
    };
  };
}
// The original keeps its lobes to itself. Run it beside the layer and read
// where it draws them. What never changes in a lobe comes from the same seed.
// How dark a lobe is shows only in its colour. A palette may hold a colour
// twice, also when a short one is filled up to seven, so this run has seven
// different colours of its own. None of them is ever drawn.
const markPalette=Array.from({length:7},(_,i)=>'#00000'+i),marks=fit(markPalette,7),markSteps=[5,4,3,2,1].map(i=>marks[i]);
function bombLobes(options){
  let effect,frame,t,lobes,found,cell;
  const skip=()=>{},probe=new Proxy({
    each(x0,y0,x1,y1,visit){
      const x=(x0+x1)/2,y=(y0+y1)/2;
      cell=null;
      visit(x,y,0,0);
      if(cell)found.push({x,y,r:(x1-x0)/2,...cell});
    },
    blendPx(sx,sy,c,a){cell={c,a};}
  },{get:(target,name)=>target[name]??skip});
  const thin=b=>smooth(2.5+b.f,3.9+b.f*.6,t);
  const radius=b=>(b.r0+(b.r1-b.r0)*(1-Math.exp(-b.age/.28)))*(1+.05*Math.sin(t*3+b.wob))*(1+.35*thin(b));
  function start(){
    const R=new Rng(options.seed);
    effect=createBomb({...options,palette:markPalette});frame=t=0;
    lobes=Array.from({length:52},(_,i)=>{
      const kind=[0,0,1,1,2,3][i%6],side=R.sign();
      const angle=kind===0||kind===3?(side>0?-R.range(0,.25):Math.PI+R.range(0,.25)):-Math.PI/2+R.range(-.6,.6);
      const speed=[[70,170],[0,25],[45,95],[20,60]].map(range=>R.range(...range))[kind];
      const r1=[[12,17],[16,22],[13,18],[14,19]].map(range=>R.range(...range))[kind];
      const t0=kind===3?.95+R.range(.45,1.5):.95+.6*Math.pow(i/51,1.6)+R.range(0,.03);
      const vx=Math.cos(angle)*speed;
      return {kind,t0,vx,d:R.range(-1,1),r0:R.range(5,8),r1,f:R.range(-.45,.4),wob:R.range(0,TAU),age:0};
    });
  }
  return (goal,side)=>{
    if(!effect||goal<frame)start();
    for(;frame<goal;frame++)for(let i=0;i<4;i++){
      const dt=1/30/4;
      t+=dt;effect.update(dt);
      for(const b of lobes)if(t>=b.t0)b.age+=dt;
    }
    found=[];
    if(side==='back')effect.drawBack(probe);
    else effect.draw(probe,t);
    // Both lists are in drawing order. A radius tells which lobe is meant.
    const alive=lobes.filter(b=>b.age).sort((a,b)=>a.d-b.d);
    return found.flatMap(({x,y,r,c,a})=>{
      const b=alive.find(b=>Math.abs(radius(b)-r)<1e-6);
      if(!b)return [];
      const k=thin(b),step=markSteps.indexOf(c)-1-(b.d<-.35?1:0);
      return {b,x,y,r,a,k,dark:step-(k>.6?1:0)};
    });
  };
}

// Swap the one call a version redraws. Everything else in the packaged original
// stays as it is, and a changed original fails instead of drawing both.
const clock='const FPS = 30, N = 120, P = 4, ZAP = 62;';
const call='stroke(p, zigzag(rng(o.seed, 4, f), x, y + R0, gx, 0, 0.28, 0.4), k, C, 0.7, { hero: za === 0 });';
const flakeGlow='p.glow(x, y, 10 + L * 3, C[5], 0.35 + 0.5 * k);';
const eruption='const ERUPT = 0.55, RISE = 0.12, FALL = 1.95, GONE = 2.45,';
const steps='let lvl = q < 0.12 ? 0 : q < 0.26 ? 1 : q < 0.42 ? 2 : q < 0.56 ? 3 : q < 0.7 ? 4 : q < 0.84 ? 5 : q < 0.96 ? 6 : 7;';
// The effect itself does not use `rand`, so take it from the packaged core.
const core='const {clamp,smooth}=m2;',sputter='const COUGH = 0.55;';
const tongues=`for (let i = 0; i < 13; i++) {
    const n = (S * 3 + i) * 19, ph = ((i * 0.618 + t / D) % 1), x = 10 + ph * (L - 14), k = flow(t - x / V);
    if (k < 0.35) continue;
    const h = (2 + 11 * (x / L)) * (0.55 + 0.6 * (0.5 + 0.5 * N(5, n + 1))) * k * Math.min(1, (1 - ph) * 6);
    flameTongue(p, x, cy(x) - width(x) * 0.6, h, 1.1 + 1.6 * (x / L), -h * 0.55, N, n, H, LAYERS);
  }`;
const bombStart='const POP = 0.95,',vapour='ps.draw(p, "back");';
const onLobes='const on = lobes.filter((b) => b.on);';
const oneLobe=`lobe(p, b.x, y, r, SM, SM, 0, 0, a, b.d, Math.min(2, shade + (k > 0.6 ? 1 : 0)), 1);
    }`;
const breathStart='const SINK = 9;',breathCell='p.blendPx(sx, sy, d > 0.72 ? C[7] : d > 0.52 ? C[6] : d > 0.32 ? C[5] : C[4], Math.min(0.78, d * 0.95) * clamp((d - 0.08) / 0.3));';
const breathLights=[['p.glowLine(4, 0, 120, 6, 24,','p.glowLine(4, 0, '+frostLight.end.join(', ')+', '+frostLight.beam+','],
  ['p.glowLine(2, 0, 50, 1, 9,','p.glowLine(2, 0, 50, 1, '+frostLight.core+','],
  ['p.glow(2, 0, 24,','p.glow(2, 0, '+frostLight.mouth+','],['p.glow(2, 0, 9,','p.glow(2, 0, '+frostLight.heart+',']];
const blastCore='const {Particles,Bits,Lights,Blazes,P,PF,B,band}=m1;',soot='const SOOT = hex("#0d0a12"),';
const swaps={
  'held-path':['번개',[clock,clock+'\nconst heldBolt=('+createHeldBolt+')(zigzag,stroke,rng);'],
    [call,'heldBolt(p, C, o.seed, t, f);']],
  'narrow-glow':['서리 파동',[flakeGlow,flakeGlow.replace('10 + L * 3','(10 + L * 3) * '+glowWidth)]],
  'clear-strands':['냉기 숨결',[breathStart,'const frostStrands=('+createFrostStrands+')(tileFbm,clamp);\n'+breathStart],
    [breathCell,'const [step, a] = frostStrands.cell(x, y, t, o);\n    p.blendPx(sx, sy, C[step], a);'],...breathLights],
  'slim-core':['화염 기둥',[eruption,'const pillarStep=('+pillarStep+');\n'+eruption],[steps,'let lvl = pillarStep(q, t);']],
  'varied-tongues':['화염 분사',[core,core.replace('smooth','smooth,rand')],[sputter,sputter+'\nconst jetTongues=('+createJetTongues+')(flameTongue,rand);'],
    [tongues,'jetTongues(p, t, { S, L, V, D, N, H, cy, width, flow });']],
  'rolling-lumps':['연막',
    [bombStart,'const bombSmoke=('+createBombSmoke+')(('+createSmokeMasses+')(),smooth,TAU,P.VAPOUR);\n'+bombStart],
    [vapour,'const all = ps.list;\n      ps.list = bombSmoke.wisps(p, all, C);\n      '+vapour+'\n      ps.list = all;'],
    [onLobes,onLobes+'\n    const cloud = [];'],
    [oneLobe,'cloud.push({ b, x: b.x, y, r, a, k, dark: shade });\n    }\n    bombSmoke.cloud(p, cloud, SM);']],
  'curling-smoke':['지면 폭발',[blastCore,blastCore.replace('B,band','B,band,FIRE_RAMP,SMOKE_RAMP')],
    [soot,'const blastSmoke=('+createBlastSmoke+')(('+createSmokeMasses+')(),{SMOKE:P.SMOKE,BIG:PF.BIG,ramp:SMOKE_RAMP,ember:mix(FIRE_RAMP[7],FIRE_RAMP[8],.5),mix,scale,smooth,WHITE});\n'+soot],
    [vapour,'const all = ps.list;\n      ps.list = blastSmoke(p, all, S);\n      '+vapour+'\n      ps.list = all;']]
};
// The cannon shot keeps the thread behind the ball, the dirt explosion the rest
// of its particles.
const shotTools='const {Rng,clamp}=m2;',shotTimes='const ANG = -0.32, F1 = 1 / 30;',dirtColors='const {fit,WHITE,hex,mix,rgb}=m3;';
const gunCloud='cloud(p, list, SM, [SM[0], mix(F[1], SM[1], 0.5), mix(F[2], SM[2], 0.45), F[3], F[4], F[6], F[7]], { dens: 1.35, max: 0.86, lit: 1.3 });';
const ironBall=`p.circle(x, y, 3.2, IR[0]);
        p.circle(x, y, 2.6, IR[1]);
        p.circle(x - 0.7, y - 0.7, 1.8, IR[2]);`;
const dirtMeta='const meta = {\n  name: "Dirt explosion",',dirtBack='drawDirt(p, ps, "back");';
swaps[rollingShot.id]=['포물선 비행',[shotTools,shotTools.replace('clamp','clamp,smooth')],
  [shotTimes,shotTimes+'\nconst gunSmoke=('+createGunSmoke+')(('+createSmokeMasses+')(),{smooth,mix});\nconst gunBall=('+createGunBall+')(smooth,mix);'],
  [gunCloud,`const WR = [SM[0], mix(F[1], SM[1], 0.5), mix(F[2], SM[2], 0.45), F[3], F[4], F[6], F[7]], all = smoke.list;
      gunSmoke(p, all, { SM, WR, heat: 0.2 + pop * 1.3, t });
      smoke.list = all.filter((q) => !q.warm);
      cloud(p, smoke.puffs(), SM, WR, { dens: 1.35, max: 0.86, lit: 1.3 });
      smoke.list = all;`],
  [ironBall,'gunBall(p, ball, t, IR, F);']];
swaps[risingDirt.id]=['흙 폭발',[dirtColors,dirtColors.replace('mix','mix,scale')],
  [dirtMeta,'const dirtDust=('+createDirtDust+')(('+createDustMasses+')(),{SMOKE:P.SMOKE,BIG:PF.BIG,mix,scale,smooth,WHITE});\n'+dirtMeta],
  [dirtBack,'const all = ps.list;\n      ps.list = dirtDust(p, all);\n      '+dirtBack+'\n      ps.list = all;']];
// The hammer and the boulder hit where the effect says, also at another size.
const impactSwap=(source,name,colors,more,start,at)=>[name,[colors,colors.replace('}=m3',more+'}=m3')],
  [start,'const impactSmoke=('+createImpactSmoke+')(('+createDustMasses+')(),{SMOKE:P.SMOKE,BIG:PF.BIG,mix,scale,smooth,WHITE},'+JSON.stringify(impactLooks[source])+');\n'+start],
  [vapour,'const all = ps.list;\n      ps.list = impactSmoke(p, all, '+at+');\n      '+vapour+'\n      ps.list = all;']];
swaps[slamDust.id]=impactSwap('melee/hammer-smash','내려치기','const {fit,hex,WHITE}=m3;',',mix,scale','const meta = {\n  name: "Hammer smash",','X');
swaps[carriedDust.id]=impactSwap('nature/boulder','바위 낙하','const {fit,WHITE,hex,mix}=m3;',',scale','const meta = {\n  name: "Boulder",','xHit');
// The packaged modules all call the particles, the numbers and the colours of the
// core m1, m2 and m3, so what the bundle needs is taken from there.
const roleSwap=(source,name,title,at,draw=vapour)=>{
  const start='const meta = {\n  name: "'+title+'",',look=floorLooks[source],own=JSON.stringify(look??airLooks[source]);
  const masses='('+createDustMasses+')()',tools='{SMOKE:m1.P.SMOKE,BIG:m1.PF.BIG,ramp:m1.SMOKE_RAMP,mix:m3.mix,scale:m3.scale,smooth:m2.smooth,WHITE:m3.WHITE}';
  return [name,[start,'const smokeTools='+tools+';\nconst roleSmoke='+(look?
    '('+createFloorDust+')('+createImpactSmoke+','+masses+',smokeTools,'+own+')':
    '('+createAirHaze+')('+masses+',smokeTools,'+own+')')+';\n'+start],
    [draw,'const all = ps.list;\n      ps.list = roleSmoke(p, all, '+at+');\n      '+draw+'\n      ps.list = all;']];
};
swaps[struckDust.id]=roleSwap('holy/smite','천벌','Smite','0');
swaps[cleftDust.id]=roleSwap('melee/heavy-cleave','강한 베기','Heavy cleave','X');
swaps[skirtingDust.id]=roleSwap('fire/flame-pillar','화염 기둥','Flame pillar','0','simDraw(p, ps, H, "back");');
swaps[slimCoreDust.id]=[...swaps[slimCore.id],...swaps[skirtingDust.id].slice(1)];
swaps[contactWisp.id]=roleSwap('lightning/zap-hit','전기 타격','Zap hit','0');
swaps[linkWisps.id]=roleSwap('lightning/chain-lightning','연쇄 번개','Chain lightning','0');
swaps[loosenedDust.id]=roleSwap('nature/root-snare','뿌리 속박','Root snare','0');
// The second bundle: every system of particles is drawn with its own time.
const spotSwap=(source,name,title,systems=[['ps',vapour]])=>{
  const start='const meta = {\n  name: "'+title+'",',look=spotLooks[source];
  const tools='{SMOKE:m1.P.SMOKE,DUST:m1.P.DUST,BIG:m1.PF.BIG,ramp:m1.SMOKE_RAMP,mix:m3.mix,scale:m3.scale,smooth:m2.smooth,WHITE:m3.WHITE}';
  const make=look?'('+createSpotDust+')('+createImpactSmoke:'('+createScorchHaze+')('+createAirHaze;
  return [name,[start,'const spotDust='+make+',('+createDustMasses+')(),'+tools+','+JSON.stringify(look??scorchLook)+');\n'+start],
    ...systems.map(([ps,draw])=>[draw,'const all = '+ps+'.list;\n      '+ps+'.list = spotDust(p, all, '+ps+'.t);\n      '+draw+'\n      '+ps+'.list = all;'])];
};
swaps[riftDust.id]=spotSwap('nature/quake','지진','Quake');
swaps[breachDust.id]=spotSwap('nature/earth-spike','대지 가시','Earth spike');
swaps[trailDust.id]=spotSwap('nature/thorns','가시 지대','Thorns');
swaps[wakeDust.id]=spotSwap('melee/spear-sweep','하단 휩쓸기','Spear sweep');
swaps[rollingFront.id]=spotSwap('impacts/ground-slam','지면 강타','Ground slam');
swaps[scorchHaze.id]=spotSwap('lightning/lightning-strike','낙뢰','Lightning strike');
swaps[stampedDust.id]=spotSwap('impacts/heavy-landing','무거운 착지','Heavy landing',[['back','back.draw(p);'],['front','front.draw(p);']]);
// The third bundle. The grenade goes off where it has rolled to.
const explosionSwap=(source,name,title,draw,at)=>{
  const start='const meta = {\n  name: "'+title+'",';
  const tools='{SMOKE:m1.P.SMOKE,BIG:m1.PF.BIG,ramp:m1.SMOKE_RAMP,ember:m3.mix(m1.FIRE_RAMP[7],m1.FIRE_RAMP[8],.5),mix:m3.mix,scale:m3.scale,smooth:m2.smooth,WHITE:m3.WHITE}';
  return [name,[start,'const explosionSmoke=('+createExplosionSmoke+')('+createImpactSmoke+',('+createDustMasses+')(),'+tools+','+JSON.stringify(explosionLooks[source])+');\n'+start],
    [draw,'const all = ps.list;\n      ps.list = explosionSmoke(p, all, ps.t, '+at+');\n      '+draw+'\n      ps.list = all;']];
};
swaps[burstSmoke.id]=explosionSwap('explosions/grenade','소형 폭발','Grenade','drawPs(p, ps, "back", FR);','bx');
swaps[fallingSmoke.id]=explosionSwap('fire/meteor','운석 낙하','Meteor','simDraw(p, ps, H, "back");','0');
swaps[oilySmoke.id]=explosionSwap('explosions/barrel-explosion','폭발 통','Barrel explosion','drawPs(p, ps, "back", FR);','0');
// The fourth bundle. The smoke is drawn by one call. Only the missile has dust on the
// floor, and the burst computes its puffs on the spot, so there they are given the
// age the simulation of the others keeps.
const shotSwap=(source,name,title,call,puffs,at,more=[],[math,color]=['m2','m3'])=>{
  const start='const meta = {\n  name: "'+title+'",',look=shotLooks[source],[draw,lights]=call;
  const tools='{mix:'+color+'.mix,scale:'+color+'.scale,smooth:'+math+'.smooth,WHITE:'+color+'.WHITE}';
  return [name,[start,'const shotSmoke=('+createShotSmoke+')('+(look.parts.some(o=>o.as==='floor')?createImpactSmoke:null)+',('+createDustMasses+')(),'+tools+','+JSON.stringify(look)+');\n'+start],
    [draw,'shotSmoke(p, '+puffs+', { SM, WR'+(lights?': '+lights:'')+', t, at: '+at+' });'],...more];
};
const shotWarm='[SM[0], mix(F[1], SM[1], 0.5), mix(F[2], SM[2], 0.4), F[3], F[4], F[5], F[7]]',blastWarm=shotWarm.replace('F[5]','F[6]');
const cloudCall=(list,warm,rest,lights=warm)=>['cloud(p, '+list+', SM, '+warm+', { '+rest+' });',lights];
swaps[rollingBlast.id]=shotSwap('projectiles/muzzle-shotgun','넓은 발사광','Shotgun blast',cloudCall('list',shotWarm,'dens: 1.4, max: 0.86, lit: 1.4'),'smoke.list, list','[2, MY]');
swaps[hookedWisp.id]=shotSwap('projectiles/muzzle-pistol','짧은 발사광','Pistol shot',cloudCall('list',shotWarm,'dens: 1.5, max: 0.8, lit: 1.4'),'smoke.list, list','[2, MY]');
swaps[hangingTrail.id]=shotSwap('projectiles/homing-missile','유도 비행','Homing missile',cloudCall('list',blastWarm,'dens: 1.4, max: 0.82, lit: 1.4'),'smoke.list, list','[0, -6]');
swaps[litPlume.id]=shotSwap('projectiles/flare','신호 섬광','Signal flare',cloudCall('list','WR','dens: 1.4, max: 0.8, lit: 1.3',''),'smoke.list, list','star(RISE)');
const hazePuff='w: pop * Math.exp(-Math.hypot(x - MX, y - MY) / 9) });';
swaps[driftingHaze.id]=shotSwap('projectiles/muzzle-smg','연속 발사광','SMG burst',cloudCall('puffs',shotWarm,'dens: 1.4, max: 0.7, lit: 1.3'),'puffs, puffs','[2, MY]',
  [[hazePuff,hazePuff.replace(' });',', age: a, life, seed: s * 8 + j, warm: port ? 0 : 1 });')]],['m1','m2']);
// A later drawing goes where the first one goes, with one more step in between.
swaps[rollingLumps2.id]=swaps['rolling-lumps'].map(change=>change[0]===bombStart?[bombStart,
  'const bombSmoke=('+createBombDraft+')('+createBombSmoke+',('+createSmokeMasses+')(),smooth,TAU,P.VAPOUR);\n'+bombStart]:change);
const blastStep=make=>swaps['curling-smoke'].map(change=>change[0]===soot?[soot,
  'const blastSmoke=('+make+',('+createSmokeMasses+')(),{SMOKE:P.SMOKE,BIG:PF.BIG,ramp:SMOKE_RAMP,ember:mix(FIRE_RAMP[7],FIRE_RAMP[8],.5),mix,scale,smooth,WHITE});\n'+soot]:change);
swaps[curlDraft.id]=blastStep(createBlastDraft+')('+createBlastSmoke);
swaps[curlThird.id]=blastStep(createBlastThird+')('+createBlastDraft+','+createBlastSmoke);
swaps[curlFourth.id]=blastStep(createBlastFourth+')('+createBlastThird+','+createBlastDraft+','+createBlastSmoke);
// The fire of the first bundle, and the same fire together with a smoke. The packaged
// modules number the core differently, so each says where its colours come from.
const fireSwap=(name,title,make,changes)=>{
  const start='const meta = {\n  name: "'+title+'",';
  return [name,[start,'const flameDrawing=('+createFlameMasses+')();\n'+make+'\n'+start],...changes];
};
const newList=(draw,call)=>[[draw,'const all = ps.list;\n      ps.list = '+call+';\n      '+draw+'\n      ps.list = all;']];
const burstSwap=(source,name,title,draw)=>fireSwap(name,title,'const burstFire=('+createBurstFire+')(flameDrawing,{FIRE:m1.P.FIRE,BACK:m1.PF.BACK,ramp:m1.FIRE_RAMP},'+JSON.stringify(burstLooks[source])+');',newList(draw,'burstFire(p, all)'));
swaps[tornFire.id]=burstSwap('explosions/small-explosion','지면 폭발','Explosion','ps.draw(p, "front");');
swaps[flungFire.id]=burstSwap('projectiles/homing-missile','유도 비행','Homing missile','ps.draw(p);');
swaps[streamingFire.id]=fireSwap('운석 낙하','Meteor','const meteorFire=('+createMeteorFire+')(flameDrawing,{FIRE:m1.P.FIRE,BACK:m1.PF.BACK});',newList('simDraw(p, ps, H, "front");','meteorFire(p, all, H, t, true)'));
swaps[forkedBreath.id]=fireSwap('화염 숨결','Fire breath','const breathFire=('+createBreathFire+')(flameDrawing);',[
  ['fire.sort((a, b) => b[0] - a[0]);','fire.sort((a, b) => b[0] - a[0]);\n  breathFire(p, fire, H, true);'],
  ['firePuff(p, x, y, 1 - heat, size * (1 - 0.55 * tear), q.f, H, 0.1, -0.5, -0.86);\n    ','']]);
const column='const fl = 0.85 + 0.15 * N(7, S + 1);';
swaps[whirlingFire.id]=['화염 회오리',['const meta = {\n  name: "Fire tornado",','const tornadoFire=('+createTornadoFire+')(pnoise);\nconst meta = {\n  name: "Fire tornado",'],
  [column,column+'\n  tornadoFire({ cell: (x, y, c) => p.px(x, y, c) }, H, { S, HT, ph, cx, rad, spin, fl });'],['\n      p.px(x, y, col);','']];
// The second bundle of fires. The blast is where its fires get their mark, and they are
// drawn among those before and after them, as the original does. Each still gives its light.
const markFires=call=>[call,call.replace(/(\w+\(\));$/,(_,run)=>`{
          const from = ps.list.length;
          ${run};
          for (const q of ps.list.slice(from)) if (q.k === P.FIRE) q.main = true;
        }`)];
const frontFires='drawPs(p, ps, "front", FR);';
const blastSwap=(source,name,title,call,flash)=>fireSwap(name,title,'const blastFire=('+createBlastFire+')(flameDrawing,'+JSON.stringify(blastLooks[source])+');',[markFires(call),
  [frontFires,`const all = ps.list, main = (q) => q.main && q.k === P.FIRE, first = blown && t - BLOW >= ${flash} ? all.findIndex((q) => main(q) && q.delay <= 0) : -1;
      if (first < 0) ${frontFires}
      else {
        ps.list = all.slice(0, first).filter((q) => q.k === P.FIRE);
        ${frontFires}
        blastFire(p, all.filter((q) => main(q) && q.delay <= 0), FR, true);
        ps.list = all.filter((q, i) => !main(q) && (i > first || q.k !== P.FIRE));
        ${frontFires}
        ps.list = all;
      }`]]);
swaps[spittingFire.id]=blastSwap('explosions/grenade','소형 폭발','Grenade','if (t >= BLOW) blast();','0.07');
swaps[drumFire.id]=blastSwap('explosions/barrel-explosion','폭발 통','Barrel explosion','if (t >= BLOW) blow();','0.08');
// The fifth bundle. What it needs of the core are numbers, so it does not matter how the
// packaged modules are numbered except for the colours and the arithmetic.
const steadyStart=(title,[math,color],source)=>{
  const start='const meta = {\n  name: "'+title+'",',look=steadyLooks[source],floors=look.groups.some(o=>o.as==='floor');
  const tools='{mix:'+color+'.mix,scale:'+color+'.scale,smooth:'+math+'.smooth,WHITE:'+color+'.WHITE,ramp:'+JSON.stringify(SMOKE_RAMP)+',ember:'+ember+'}';
  return [start,'const steadySmoke=('+createSteadySmoke+')('+(floors?createImpactSmoke:null)+',('+createDustMasses+')(),'+tools+','+JSON.stringify(look)+');\n'+start];
};
const steadyLoop=(source,name,title,tools,changes)=>{
  const [start,text]=steadyStart(title,['m2','m1'],source);
  return [name,[start,text.replace(start,()=>'const steadyPuff='+steadyPuff+';\n'+tools+start)],...changes];
};
swaps[trailingSmoke.id]=steadyLoop('fire/fire-breath','화염 숨결','Fire breath','',[
  ['smoke.push([sa, sx, sy, q]);','smoke.push(steadyPuff(sx, sy, sa, q.sl, q.s * 1.1, SMOKE, 1, q.f * 100, (s) => drift(x, y, vx * 0.5, vy * 0.6 - 8, sa - s, 0, -26, 1.8, 1.2)));'],
  ['for (const [sa, x, y, q] of smoke) smokePuff(p, x, y, 1 - sa / q.sl, q.s * 1.1, SMOKE, true, 0.7);','steadySmoke(p, smoke, t);']]);
swaps[curledSmoke.id]=steadyLoop('fire/flamethrower','화염 분사','Flamethrower','const curl='+curl+';\n',[
  ['smoke.push([(age - q.fl) / q.sl, x - (age - q.fl) * 6, y - (age - q.fl) * 16, q]);','smoke.push(steadyPuff(...curl(q, x0, y0, age), age - q.fl, q.sl, q.s * 1.2, SMOKE, 1, q.f * 100, (s) => curl(q, x0, y0, age - s)));'],
  ['for (const [u, x, y, q] of smoke) smokePuff(p, x, y, 1 - u, q.s * 1.2, SMOKE, true, 0.85);','steadySmoke(p, smoke, t);'],
  ['smokePuff(p, 8 + a * 20, -a * 18, 1 - a / 0.7, 3, SMOKE, false, 0.8);','steadySmoke(p, [steadyPuff(8 + a * 20, -a * 18, a, 0.7, 3, SMOKE, 0, 0.5, (s) => [8 + (a - s) * 20, -(a - s) * 18])], t);']]);
const rimStart='looped(t, D, 20, S + 300,',rimPuff=`const R = rad(1) * (0.8 + age * 0.5), a = q.a + age * 3, x = cx(1, t - age) + Math.cos(a) * R, y = -HT - 2 + q.vy * age + Math.sin(a) * R * 0.25;
    smokePuff(p, x, y, 1 - age / q.life, q.s, SMOKE);
  });`;
swaps[woundSmoke.id]=steadyLoop('fire/fire-tornado','화염 회오리','Fire tornado','const whirl='+whirl+';\n',[
  [rimStart,'const smoke = [];\n  '+rimStart],
  [rimPuff,`const at = (s) => whirl(q, cx(1, t - age), rad(1), HT, age - s);
    smoke.push(steadyPuff(...at(0), age, q.life, q.s, SMOKE, 0, q.a * 15.9, at));
  });
  steadySmoke(p, smoke, t);`]]);
// Those that keep their smoke as particles.
const steadySwap=(source,name,title,draw=vapour,first='all')=>{
  const [start,text]=steadyStart(title,['m2','m3'],source);
  return [name,[start,text.replace(start,()=>'const steadyParticles=('+createSteadyParticles+')(steadySmoke,{SMOKE:m1.P.SMOKE,BIG:m1.PF.BIG},'+JSON.stringify({groups:steadyLooks[source].groups.map(({col})=>({col}))})+');\n'+start)],
    [draw,'const all = ps.list;\n      ps.list = steadyParticles(p, '+first+', ps.t);\n      '+draw+'\n      ps.list = all;']];
};
swaps[ringedSmokeFirst.id]=steadySwap('spawn/summon-rise','소환 등장','Summon rise');
swaps[ringedSmoke.id]=(()=>{
  // The same text, with the masses handed through the end.
  const [name,[start,text],draw]=swaps[ringedSmokeFirst.id],end=closings['spawn/summon-rise'];
  const make='const steadySmoke=('+createSteadySmoke+')('+createImpactSmoke+',('+createDustMasses+')(),';
  return [name,[start,text.replace(make,()=>'const steadySmoke=('+createClosingSmoke+')(draw=>('+createSteadySmoke+')('+createImpactSmoke+',draw,').replace(','+JSON.stringify(steadyLooks['spawn/summon-rise'])+');',tail=>tail.slice(0,-1)+',('+createDustMasses+')(),m2.smooth,'+JSON.stringify(end)+');')],draw];
})();
swaps[portalBreath.id]=steadySwap('spawn/spawn-portal','소환문','Spawn portal');
swaps[dyingCharge.id]=steadySwap('scifi/emp-blast','전자기 파동','EMP blast');
// The soot of the pillar by itself, over the confirmed dust, and both with the confirmed
// core. The dust is drawn first, as where it is chosen alone.
const pillarBack='simDraw(p, ps, H, "back");';
swaps[liftedSoot.id]=steadySwap('fire/flame-pillar','화염 기둥','Flame pillar',pillarBack);
swaps[liftedSootDust.id]=(()=>{
  const [name,[start,dust]]=swaps[skirtingDust.id],[,[,soot],draw]=steadySwap('fire/flame-pillar','화염 기둥','Flame pillar',pillarBack,'roleSmoke(p, all, 0)');
  // Both draw with the same masses, so the text holds those once.
  const masses='('+createDustMasses+')()',both=dust.replace(start,()=>soot);
  return [name,[start,'const dustMasses='+masses+';\n'+both.replaceAll(masses,'dustMasses')],draw];
})();
swaps[slimCoreSoot.id]=[...swaps[slimCore.id],...swaps[liftedSoot.id].slice(1)];
swaps[slimCoreSootDust.id]=[...swaps[slimCore.id],...swaps[liftedSootDust.id].slice(1)];
swaps[variedTonguesSmoke.id]=[...swaps[variedTongues.id],...swaps[curledSmoke.id].slice(1)];
// The two smokes that are drawn inside another layer.
const builtInStart=(title,source,colours)=>{
  const start='const meta = {\n  name: "'+title+'",',look=builtInLooks[source],own=JSON.stringify(look);
  const make='('+createBuiltInSmoke+')(('+createSteadySmoke+'),builtInMasses,{mix:m3.mix,scale:m3.scale,smooth:m2.smooth,'+(colours??'WHITE:m3.WHITE,ramp:'+JSON.stringify(SMOKE_RAMP)+',ember:'+ember)+'},'+own+')';
  return [start,text=>'const builtInMasses=('+createDustMasses+')();\n'+text(make)+'\n'+start];
};
const jetBack='g.draw(p, "back");',[jetStart,jetTools]=builtInStart('Jetpack','scifi/jetpack');
swaps[drivenSmoke.id]=['추진 불꽃',[jetStart,jetTools(make=>'const jetSmoke=('+createSteadyParticles+')('+make+',{SMOKE:m1.P.SMOKE,BIG:m1.PF.BIG},{groups:[{}]});')],
  [jetBack,'const all = g.list;\n  g.list = jetSmoke(p, all, t);\n  '+jetBack+'\n  g.list = all;']];
const violetCycle='cycle(t, D, 14, S + 1, (r) => r.range(1.2, 1.9), (age, L, r) => {',violetDiscs=`
    const u = age / L, x = r.range(-6, 6) + Math.sin(u * 4 + r.range(0, 6)) * 5 * u, y = -30 - u * r.range(36, 52), rad = 3 + u * 6;
    const a = Math.min(1, u * 6) * (1 - u) * 0.7;
    p.disc(x, y, rad, mix(mix(C[3], C[2], 0.5), C[1], u), a);
    p.disc(x - rad * 0.2, y - rad * 0.3, rad * 0.5, C[3], a * 0.4);
    p.disc(x, y + rad * 0.45, rad * 0.55, C[5], a * 0.45 * (1 - u));
  });`,[violetStart,violetTools]=builtInStart('Shadow flames','shadow/shadow-flames','...shadowTones(C,m3.mix)');
swaps[violetWisps.id]=['그림자 불꽃',[violetStart,violetTools(make=>'const shadowPuff='+shadowPuff+';\nconst shadowTones='+shadowTones+';\nconst violetSmoke=C=>'+make+';')],
  [violetCycle+violetDiscs,'const smoke = [];\n  '+violetCycle.replace('{','smoke.push(shadowPuff(age, L, r)));\n  violetSmoke(C)(p, smoke, t);')]];
// The third bundle of fires. Each goes where the original draws its own.
const flameOne='const flameDrawing=('+createFlameMasses+')();\n';
swaps[wavingRing.id]=fireSwap('불의 고리','Fire ring','const ringFire=('+createRingFire+')(flameDrawing,noise);',[
  ['const NZ = (rate, seed = 0, off = 0) => noise(t * rate + off, seed);\n    for (const s of sites) {','const burning = [];\n    for (const s of sites) {'],
  ['flameTongue(p, s.x, s.y, h, s.w * (0.6 + 0.4 * fade), NZ(2.2, s.n + 40) * 1.5 - s.x * 0.02, NZ, s.n, H, L);\n    }','burning.push({ ...s, age, rise });\n    }\n    ringFire(p, burning, H, t, { reach: REACH, flat: SY });']]);
swaps[tornColumn.id]=fireSwap('화염 기둥','Flame pillar','const shedFire=('+createShedFire+')(flameDrawing,{FIRE:m1.P.FIRE,BACK:m1.PF.BACK});',newList('simDraw(p, ps, H, "front");','shedFire(p, all, H, true)'));
const breathLick=`const n = Math.floor(q.f * 1e5), h = size * (1.5 + 0.5 * N(4, n)) * (1.2 - heat * 0.6) * tear;
      flameTongue(p, x, y + size * 0.3, h, size * 0.5 * (1.1 - heat * 0.5), -h * 0.4 + N(2.5, n + 1) * 2, N, n, H, heat < 0.45 ? LAYERS : heat < 0.72 ? BACK_LAYERS : COOL_LAYERS);`;
swaps[lickingBreath.id]=fireSwap('화염 숨결','Fire breath','const breathTongue=('+createBreathTongue+')(flameDrawing,clamp);',[[breathLick,'breathTongue(p, [age, x, y, q], H);']]);
const tailPuffs=`for (const [age, x, y, q] of fire) {
    const u = age / q.fl;
    firePuff(p, x, y, 1 - u, q.s * (1 + 1.3 * u), q.f, H, 0.07, -0.86, -0.5);
  }`;
swaps[streamingTail.id]=fireSwap('화염구','Fireball','const tailFire=('+createTailFire+')(flameDrawing);',[[tailPuffs,'tailFire(p, fire, H);']]);
// The bolts of the first bundle of lightning.
const arcSwap=(source,name,title,strike=createHeldArcs)=>{
  const start='const meta = {\n  name: "'+title+'",';
  return [name,[start,'const heldArc=('+strike+')(stroke,rng);\n'+start],heldCall(source)];
};
swaps[grippingArc.id]=arcSwap('lightning/zap-hit','전기 타격','Zap hit');
swaps[rootedBolt.id]=arcSwap('lightning/tesla-coil','전기 코일','Tesla coil');
swaps[climbingArc.id]=arcSwap('lightning/spark-arc','상승 전류','Spark arc');
swaps[litGrip.id]=arcSwap('lightning/zap-hit','전기 타격','Zap hit',createLitArcs);
swaps[litRoot.id]=arcSwap('lightning/tesla-coil','전기 코일','Tesla coil',createLitArcs);
swaps[litClimb.id]=arcSwap('lightning/spark-arc','상승 전류','Spark arc',createLitArcs);
// The small currents of the second one. Only two of them have a complete effect.
const shortStart='('+createShortArcs+')()';
const restSwap=(source,name,title,make)=>{
  const start='const meta = {\n  name: "'+title+'",';
  return [name,[start,'const restArcs=('+make+';\n'+start],...smallCalls[source][2].map(([from,to])=>[from,to.replaceAll('OFFER(','restArcs(p, ')])];
};
swaps[pulseArcs.id]=restSwap('scifi/emp-blast','전자기 파동','EMP blast',createPulseArcs+')('+shortStart+',strokeArc,bolt,Rng)');
swaps[plasmaArcs.id]=restSwap('explosions/plasma-explosion','플라스마 폭발','Plasma explosion',createPlasmaArcs+')('+shortStart+',bolt,forks,rng)');
swaps[partedArcs.id]=restSwap('explosions/plasma-explosion','플라스마 폭발','Plasma explosion',createPartedArcs+')('+shortStart+',bolt,forks,rng)');
// The splinters, the pieces and the snow of the ice, in the same way.
for(const [version,source,name,title] of [[bladeSplinters,'ice/ice-spikes','얼음 가시','Ice spikes'],[cubeChips,'ice/ice-shatter','얼음 파열','Ice shatter'],[icicleStubs,'ice/icicle-fall','고드름 낙하','Icicle fall']])
  swaps[version.id]=restSwap(source,name,title,createIceChips+')(B.SHARD,'+JSON.stringify(iceLooks[source])+')');
swaps[snowClumps.id]=restSwap('ice/blizzard-vortex','눈보라 소용돌이','Blizzard vortex',createSnowClumps+')()');
swaps[heapedChips.id]=restSwap('ice/ice-spikes','얼음 가시','Ice spikes',createHeapedChips+')(B.SHARD,'+JSON.stringify(heapLook)+')');
swaps[snowMist.id]=restSwap('ice/blizzard-vortex','눈보라 소용돌이','Blizzard vortex',createSnowMist+')()');
// The second five, each under a name of its own, so two of them go into one text.
const airSwap=(part,name,title,tool,make)=>{
  const start='const meta = {\n  name: "'+title+'",';
  return [name,[start,'const '+tool+'=('+make+';\n'+start],...ownCalls[part][2].map(([from,to])=>[from,to.replaceAll('OFFER(',tool+'(p, ')])];
};
swaps[tornWake.id]=airSwap('ice/ice-lance#wake','얼음 창','Ice lance','frostWake',createLanceWake+')()');
swaps[curledChill.id]=airSwap('ice/ice-lance#mist','얼음 창','Ice lance','frostWisps',createLanceMist+')()');
swaps[slabEdges.id]=airSwap('ice/ice-shatter#line','얼음 파열','Ice shatter','blockPieces',createBlockPieces+')(Panes.prototype.draw)');
// The five of the water, in the same way.
swaps[hollowWave.id]=airSwap('water/wave-crash#body','부서지는 파도','Wave crash','hollowWave',createHollowWave+')(noise2)');
swaps[tornFoam.id]=airSwap('water/wave-crash#billow','부서지는 파도','Wave crash','tornFoam',createTornFoam+')(noise2)');
swaps[surgingColumn.id]=airSwap('water/geyser#column','간헐천','Geyser','surgingColumn',createSurgingColumn+')(noise2)');
swaps[neckedJet.id]=airSwap('water/splash#jet','물 튀김','Splash','neckedJet',createNeckedJet+')()');
swaps[frayedStream.id]=airSwap('water/water-jet#pixels','물 분사','Water jet','frayedStream',createFrayedStream+')(tileNoise)');
// The four of the wind, in the same way.
const dustSwap=(part,name,title,tool)=>airSwap(part,name,title,tool,createSweptDust+')(cycle,rng,'+JSON.stringify(draggedLooks[part])+')');
swaps[sweptSkirt.id]=dustSwap('nature/tornado#solid','회오리바람','Tornado','sweptSkirt');
swaps[floorEddy.id]=dustSwap('nature/leaf-storm#swirl','나뭇잎 폭풍','Leaf storm','floorEddy');
swaps[coiledCloud.id]=airSwap('nature/tornado#crown','회오리바람','Tornado','coiledCloud',createCoiledCloud+')(rng,mix)');
swaps[longGusts.id]=airSwap('ice/blizzard-vortex#streaks','눈보라 소용돌이','Blizzard vortex','longGusts',createLongGusts+')(cycle)');
// The six of the earth. The slabs draw the pieces that fly with the stones.
for(const [version,part,name,title,tool] of [[slamStones,'impacts/ground-slam#rock','지면 강타','Ground slam','slamStones'],[spikeRubble,'nature/earth-spike#draw-rock','대지 가시','Earth spike','spikeRubble']])
  swaps[version.id]=airSwap(part,name,title,tool,createSplitStones+')()');
for(const [version,part,name,title,tool] of [[slamCracks,'impacts/ground-slam#line','지면 강타','Ground slam','slamCracks'],[landingCracks,'impacts/heavy-landing#line','무거운 착지','Heavy landing','landingCracks']])
  swaps[version.id]=airSwap(part,name,title,tool,createOpenCracks+')('+JSON.stringify(crackLooks[part])+')');
swaps[crumblingClods.id]=airSwap('explosions/dirt-explosion#rock','흙 폭발','Dirt explosion','crumblingClods',createThrownClods+')('+GRAVITY+')');
swaps[heavedSlabs.id]=airSwap('nature/quake#draw-rock','지진','Quake','heavedSlabs',createHeavedSlabs+')(('+createSplitStones+')())');
// The five of the magic.
for(const [version,part,name,title,tool,make] of [
  [gatheredStrands,'arcane/spell-charge#ring-at','주문 충전','Spell charge','gatheredStrands',createGatheredStrands],
  [orbitTrails,'arcane/arcane-orb#ring','마력 구체','Arcane orb','orbitTrails',createOrbitTrails],
  [pointedBolt,'arcane/arcane-missiles#head','연속 마법탄','Arcane missiles','pointedBolt',createPointedBolt],
  [tornPulse,'arcane/mana-burst#ring','마력 폭발','Mana burst','tornPulse',createTornPulse],
  [floorSurge,'arcane/magic-circle-cast#pixels','마법진 발동','Magic circle cast','floorSurge',createFloorSurge]
])swaps[version.id]=airSwap(part,name,title,tool,make+')()');
// The five that were drawn a second time.
for(const [version,part,name,title,tool,make] of [
  [sweptSkirtSecond,'nature/tornado#solid','회오리바람','Tornado','skimmedDust',createSkimmedDust+')(cycle,rng,'+JSON.stringify(skimmedLook)+')'],
  [coiledCloudSecond,'nature/tornado#crown','회오리바람','Tornado','closedCloud',createClosedCloud+')(rng,mix)'],
  [crumblingClodsSecond,'explosions/dirt-explosion#rock','흙 폭발','Dirt explosion','heapedClods',createHeapedClods+')('+GRAVITY+')'],
  [pointedBoltSecond,'arcane/arcane-missiles#head','연속 마법탄','Arcane missiles','narrowBolt',createNarrowBolt+')()'],
  [floorSurgeSecond,'arcane/magic-circle-cast#pixels','마법진 발동','Magic circle cast','lowSurge',createLowSurge+')()']
])swaps[version.id]=airSwap(part,name,title,tool,make);
// The four of the energy.
for(const [version,part,name,title,tool,make] of [
  [foldedVoid,'explosions/implosion#solid','내파','Implosion','foldedVoid',createFoldedVoid],
  [bentShell,'impacts/shield-block#dome','방어막 충돌','Shield block','bentShell',createBentShell],
  [woundDisc,'projectiles/energy-disc#paint','에너지 원반','Energy disc','woundDisc',createWoundDisc],
  [risenVeil,'scifi/teleporter-pad#pixels','전송 발판','Teleporter pad','risenVeil',createRisenVeil]
])swaps[version.id]=airSwap(part,name,title,tool,make+')()');
const tipPuffs='for (const [u, x, y, q, k] of fire) firePuff(p, x, y, 1 - u, q.s * (0.8 + 1.1 * u) * k, q.f, H, 0.1);';
swaps[curlingTip.id]=fireSwap('화염 분사','Flamethrower','const tipFire=('+createTipFire+')(flameDrawing);',[[tipPuffs,'tipFire(p, fire, H);']]);
for(const [both,smoke,fire,short] of [[spittingFireSmoke,burstSmoke,spittingFire,true],[drumFireSmoke,oilySmoke,drumFire,true],[tornFireCurling,curlingSmoke,tornFire],[tornFireCurlFourth,curlFourth,tornFire],[flungFireTrail,hangingTrail,flungFire],[streamingFireSmoke,fallingSmoke,streamingFire],
  [forkedBreathSmoke,trailingSmoke,forkedBreath],[whirlingFireSmoke,woundSmoke,whirlingFire],
  [tornColumnCore,slimCore,tornColumn],[tornColumnDust,skirtingDust,tornColumn],[tornColumnCoreDust,slimCoreDust,tornColumn],[tornColumnSoot,liftedSoot,tornColumn],
  [tornColumnSootDust,liftedSootDust,tornColumn],[tornColumnCoreSoot,slimCoreSoot,tornColumn],[tornColumnCoreSootDust,slimCoreSootDust,tornColumn],
  [forkedLicking,forkedBreath,lickingBreath],[lickingSmoke,trailingSmoke,lickingBreath],[forkedLickingSmoke,forkedBreathSmoke,lickingBreath],
  [tonguesTip,variedTongues,curlingTip],[smokeTip,curledSmoke,curlingTip],[tonguesSmokeTip,variedTonguesSmoke,curlingTip],[grippingArcWisp,contactWisp,grippingArc],[litGripWisp,contactWisp,litGrip],[pulseArcsHaze,dyingCharge,pulseArcs],[tornWakeChill,curledChill,tornWake],[cubeChipsSlabs,cubeChips,slabEdges],[hollowWaveFoam,hollowWave,tornFoam],[sweptSkirtCloud,sweptSkirt,coiledCloud],[sweptSkirtCloudSecond,sweptSkirtSecond,coiledCloudSecond],[mistGusts,snowMist,longGusts]]){
  // Both put their tools in front of the same line. The first change of the fire keeps it.
  const [name,...changes]=swaps[smoke.id],[,[start,tools],...more]=swaps[fire.id],shared=changes.findIndex(([from])=>from===start);
  if(shared<0)changes.push([start,tools]);
  // Two fires share the painter that is there already.
  else changes[shared]=[start,changes[shared][1].replace(start,()=>changes[shared][1].includes(flameOne)?tools.replace(flameOne,''):tools)];
  // Two large drawings over a large original: a text may be no longer than a composition
  // takes, so what these two hold in front of it goes in without its comments and margins.
  if(short)changes[shared]=[start,changes[shared][1].split(start)[0].replace(/^\s*\/\/.*\n/gm,'').replace(/^ +/gm,'')+start];
  swaps[both.id]=[name,...changes,...more];
}
// The sixth and the seventh bundle. A combination hands the particles from one drawing to
// the other, and both draw with the same masses, so the text holds those once.
const smallStart=(title,make)=>{
  const start='const meta = {\n  name: "'+title+'",';
  return [start,'const smallTools={VAPOUR:m1.P.VAPOUR,DUST:m1.P.DUST,mix:m3.mix,scale:m3.scale,smooth:m2.smooth,WHITE:m3.WHITE};\n'+make+'\n'+start];
};
const smallMasses='('+createDustMasses+')()';
const handOn=(draw,call)=>[draw,'const all = ps.list;\n      ps.list = '+call+';\n      '+draw+'\n      ps.list = all;'];
swaps[creepingFrost.id]=['서리 파동',smallStart('Frost nova','const floorMist=('+createFloorMist+')('+createImpactSmoke+','+smallMasses+','+mistBirth+',smallTools,'+JSON.stringify(mistLooks['ice/frost-nova'])+');'),
  handOn(vapour,'floorMist(p, all, ps.haze)')];
swaps[narrowGlowFrost.id]=[...swaps[creepingFrost.id],...swaps[narrowGlow.id].slice(1)];
swaps[petalHaze.id]=['불꽃놀이',smallStart('Firework burst','const burstHaze=('+createBurstHaze+')('+smallMasses+','+mistBirth+',smallTools,'+JSON.stringify(burstLooks6['explosions/firework-burst'])+');'),
  handOn(vapour,'burstHaze(p, all, ps.t)')];
swaps[petalHazeOpen.id]=['불꽃놀이',smallStart('Firework burst','const burstHaze=('+createOpenHaze+')('+createBurstHaze+','+smallMasses+','+mistBirth+',smallTools,'+JSON.stringify(burstLooks6['explosions/firework-burst'])+','+JSON.stringify(openLooks['explosions/firework-burst'])+');'),
  swaps[petalHaze.id][2]];
const fallenSwap=(source,name,title,draw,first='all')=>[name,smallStart(title,'const fallenDust=('+createFallenDust+')('+smallMasses+',smallTools,'+JSON.stringify(dustLooks[source])+');'),
  handOn(draw,'fallenDust(p, '+first+')')];
swaps[landingDust.id]=fallenSwap('explosions/dirt-explosion','흙 폭발','Dirt explosion',dirtBack);
swaps[sunkenDust.id]=fallenSwap('nature/thorns','가시 지대','Thorns',vapour);
for(const [both,big,small] of [
  [risingDirtLanding,risingDirt,fallenSwap('explosions/dirt-explosion','흙 폭발','Dirt explosion',dirtBack,'dirtDust(p, all)')],
  [trailDustSunken,trailDust,fallenSwap('nature/thorns','가시 지대','Thorns',vapour,'spotDust(p, all, ps.t)')]
]){
  const [name,...changes]=swaps[big.id],[,[start,text],draw]=small,shared=changes.findIndex(([from])=>from===start);
  changes[shared]=[start,'const dustMasses='+smallMasses+';\n'+changes[shared][1].replace(start,()=>text).replaceAll(smallMasses,'dustMasses')];
  swaps[both.id]=[name,...changes.filter(([from])=>from!==draw[0]),draw];
}
export function editionSource(effectId,source,edition){
  validateEdition(effectId,edition);
  const remake=remakeSource(effectId,edition);
  if(remake)return remake;
  const [name,...changes]=swaps[edition];
  if(changes.some(([from])=>source.split(from).length!==2))throw Error('원본 '+name+'의 그리기 코드가 달라졌습니다.');
  return changes.reduce((text,[from,to])=>text.replace(from,()=>to),source);
}
