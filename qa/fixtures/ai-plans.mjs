// Answers for the stand-in of a language model in qa/mock-model.mjs. They were written by hand for the checks: no model made them, and none of them is
// one of the example drafts of the Studio. A second one for the same request stands for 다시 만들기.
const layer=(id,role,material,motion,when,gap,frames,place,x,y,settings={},more={})=>({id,role,material,motion,when,gap,frames,place,follow:'',x,y,fadeIn:0,fadeOut:0,
  settings:Object.entries(settings).map(([key,value])=>({key,value})),...more});

export const fireball={
  title:'푸른 화염구',summary:'왼쪽 손끝에서 떠난 푸른 불덩이가 30장 뒤 터지고, 2장 뒤에 돌 파편이 튀며 낮은 연기가 남습니다.',
  launch:{frame:4,x:-116,y:-22},hit:{frame:34,x:52,y:-10},
  layers:[
    layer('scorch','바닥 자국','kit-floor-scorch','scorch.cool','hit',3,64,'hit',0,34,{tint:'blue',studioScale:1.3},{fadeOut:20}),
    layer('smoke','낮은 연기','kit-smoke-grain','dust.ground','hit',5,0,'hit',0,34,{tint:'blue',spread:.6,amount:.7,opacity:.65}),
    layer('gather','손끝에 모이는 빛','kit-glint-mote','glint.gather','launch',-4,10,'launch',0,0,{tint:'blue',studioScale:.8}),
    layer('halo','본체의 빛무리','part-glow','','flight',0,0,'path',0,0,{color:'#3a86ff',radius:36,glow:.7},{follow:'ball',fadeIn:2}),
    layer('tail','불길 꼬리','kit-burn-fork','burn.trail','flight',1,0,'path',-14,0,{tint:'blue',studioScale:1.3},{follow:'ball',fadeIn:3}),
    layer('ball','불덩이','kit-fire-ball','loop','flight',0,0,'path',0,0,{tint:'blue'},{fadeIn:2}),
    layer('blast','터지는 불길','kit-burn-fork','burn.burst','hit',0,0,'hit',0,24,{tint:'blue',studioScale:1.4}),
    layer('flames','둥근 폭발','kit-fire-grain','burst.round','hit',0,0,'hit',0,0,{tint:'blue',studioScale:1.2}),
    layer('debris','돌 파편','kit-rock-pebble','rock.fling','hit',2,0,'hit',0,34,{tint:'grey',form:'cornered',studioScale:1.4,spread:1.3}),
    layer('contact','접촉 섬광','kit-glint-broad','glint.flash','hit',0,0,'hit',0,0,{tint:'blue',studioScale:1.7,size:1.3})
  ]
};
export const fireballAgain={
  title:'푸른 혜성탄',summary:'별의 핵 같은 본체가 불씨를 흘리며 날아가 충격 고리와 함께 터지고, 2장 뒤 파편이 넓게 흩어집니다.',
  launch:{frame:0,x:-120,y:-40},hit:{frame:30,x:40,y:0},
  layers:[
    layer('wave','퍼지는 고리','part-wave','','hit',0,16,'hit',0,0,{color:'#8ad4ff',radius:78,width:3}),
    layer('trail','혜성 꼬리','part-trail','','flight',0,0,'path',-6,0,{style:'혜성 입자',color:'#3f8cff',length:84},{follow:'core',fadeIn:3}),
    layer('shed','흘리는 불씨','kit-burn-ember','burn.shed','flight',2,0,'path',-8,0,{tint:'blue'},{follow:'core'}),
    layer('core','푸른 본체','part-body','','flight',0,0,'path',0,0,{style:'별의 핵',color:'#4aa3ff',radius:12,glow:.8},{fadeIn:2}),
    layer('blast','찢기는 폭발','kit-fire-torn','burst.round','hit',0,0,'hit',0,0,{tint:'blue',studioScale:1.5}),
    layer('debris','튀는 파편','part-shards','','hit',2,26,'hit',0,0,{style:'얼음 파편',color:'#bfe6ff',count:22,range:72,gravity:18}),
    layer('sparks','불티','kit-spark-streak','sparks.fireball','hit',1,0,'hit',0,30,{tint:'blue',studioScale:1.3}),
    layer('flash','접촉 섬광','flash','','hit',0,0,'hit',0,0,{palette:'ice',size:30,lifetime:.2})
  ]
};
export const slam={
  title:'대지 내리찍기',summary:'6장째에 바닥을 찍습니다. 빛과 균열이 먼저 터지고 돌이 솟은 뒤 부드러운 먼지가 낮게 깔립니다.',
  launch:{frame:0,x:0,y:-70},hit:{frame:6,x:0,y:46},
  layers:[
    layer('crack','바닥 균열','kit-floor-crack','cracks.ground','hit',0,0,'hit',0,0,{studioScale:1.4}),
    layer('ring','충격 고리','part-ring','','hit',0,12,'hit',0,0,{color:'#f0d9b0',radius:126,width:5,aspect:20}),
    layer('dust','낮은 먼지','kit-smoke-grain','dust.ground','hit',2,0,'hit',0,0,{studioScale:1.4,spread:1.1}),
    layer('fall','내려오는 결','kit-spark-streak','fall.ground','launch',0,6,'hit',0,0,{studioScale:1.6}),
    layer('rocks','솟는 바위','kit-rock-hewn','rock.heave','hit',1,0,'hit',0,0,{tint:'brown',studioScale:1.6,size:1.2}),
    layer('stones','잔돌','kit-stone-facet','stones.ground','hit',2,0,'hit',0,0,{studioScale:1.3}),
    layer('contact','바닥을 찢는 빛','kit-light-gash','strike.ground','hit',0,0,'hit',0,0,{studioScale:1.5})
  ]
};
export const heal={
  title:'잔잔한 회복',summary:'옅은 문양 위로 고리가 천천히 오르고, 민트빛 알갱이와 꽃잎이 시차를 두고 떠오르다 사라집니다.',
  launch:{frame:0,x:0,y:50},hit:{frame:8,x:0,y:50},
  layers:[
    layer('ring','바닥 문양','kit-glyph-ring','glyph.draw','launch',0,0,'hit',0,0,{tint:'mint',form:'broken',studioScale:1.4}),
    layer('glow','은은한 빛','part-glow','','hit',0,64,'hit',0,-34,{color:'#57e0b0',radius:58,glow:.45,coreDisplay:'숨김'},{fadeIn:16,fadeOut:28}),
    layer('hoops','오르는 고리','kit-beam-hoop','beam.flow','hit',2,58,'hit',0,0,{tint:'mint',form:'veil',studioScale:1.5,opacity:.7},{fadeIn:12,fadeOut:20}),
    layer('motes','떠오르는 알갱이','kit-glint-mote','glint.rise','hit',4,0,'hit',0,0,{tint:'mint',studioScale:1.6}),
    layer('stars','작은 별빛','kit-glint-cross','glint.rise','hit',14,0,'hit',0,0,{tint:'gold',studioScale:1.3,amount:.7})
  ]
};
/** Something that asks for what is not there, in every way that the Studio has to notice. */
export const broken={
  ...slam,layers:[
    {...slam.layers[0],material:'kit-dragon-breath',motion:'loop'},
    {...slam.layers[1],settings:[{key:'radius',value:9000}]},
    {...slam.layers[2],follow:'ghost'},
    {...slam.layers[4],id:'a',follow:'b'},{...slam.layers[5],id:'b',follow:'a'},
    {...slam.layers[6],source:"fetch('https://example.com')"}
  ]
};
/** The answer for a request. `again` is whether the request says what an earlier draft was made of. */
export function planFor(prompt,again){
  if(/회복|치유|힐/.test(prompt))return heal;
  if(/내리찍|지면|바닥/.test(prompt))return slam;
  return again?fireballAgain:fireball;
}
