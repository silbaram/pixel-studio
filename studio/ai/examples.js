// Three drafts that were put together by hand, to try the way from a draft to a work without a model. They are no answer to what somebody typed and
// the window says so. They go through the same check and are built by the same functions as the plan of a model.
const layer=(id,role,material,motion,when,gap,frames,place,x,y,settings={},more={})=>({id,role,material,motion,when,gap,frames,place,follow:'',x,y,fadeIn:0,fadeOut:0,
  settings:Object.entries(settings).map(([key,value])=>({key,value})),...more});

export const exampleDrafts=[
  {
    id:'fireball',label:'불덩이',prompt:'푸른 불덩이가 1초 동안 날아가 터지고, 2프레임 뒤에 파편이 튀게 해 줘',
    plan:{
      title:'푸른 불덩이와 폭발',summary:'푸른 불덩이가 30장 동안 날아가 터집니다. 접촉 섬광과 불길은 충돌 순간에, 돌 파편은 2장 뒤에 튀고 연기와 그을음이 남습니다.',
      launch:{frame:0,x:-112,y:-18},hit:{frame:30,x:44,y:-18},
      layers:[
        layer('scorch','바닥 그을음','kit-floor-scorch','scorch.cool','hit',2,72,'hit',0,38,{tint:'blue',studioScale:1.4},{fadeOut:24}),
        layer('smoke','남는 연기','kit-smoke-grain','dust.ground','hit',4,0,'hit',0,38,{tint:'blue',spread:.7,amount:.8,life:.8,opacity:.7}),
        layer('halo','본체의 빛','part-glow','','flight',0,0,'path',0,0,{color:'#2f7dff',radius:40,glow:.8,coreDisplay:'숨김'},{follow:'ball',fadeIn:3}),
        layer('tail','꼬리 불길','kit-burn-fork','burn.trail','flight',1,0,'path',-12,0,{tint:'blue',studioScale:1.2},{follow:'ball',fadeIn:4}),
        layer('shed','흘리는 불씨','kit-burn-ember','burn.shed','flight',4,0,'path',-10,2,{tint:'blue'},{follow:'ball'}),
        layer('ball','불덩이 본체','kit-fire-ball','loop','flight',0,0,'path',0,0,{tint:'blue',studioScale:.9},{fadeIn:2}),
        layer('muzzle','발사 섬광','flash','','launch',0,0,'launch',4,0,{palette:'ice',size:14,lifetime:.2}),
        layer('burst','터지는 불길','kit-fire-torn','burst.round','hit',0,0,'hit',0,0,{tint:'blue',studioScale:1.4}),
        layer('debris','튀는 파편','kit-rock-pebble','rock.fling','hit',2,0,'hit',0,38,{tint:'blue',form:'cornered',studioScale:1.5,size:1.3,spread:1.2}),
        layer('sparks','튀는 불티','kit-spark-streak','sparks.fireball','hit',1,0,'hit',0,34,{tint:'blue',studioScale:1.2}),
        layer('contact','접촉 섬광','kit-glint-broad','glint.flash','hit',0,0,'hit',0,0,{tint:'blue',studioScale:1.8,size:1.4})
      ]
    }
  },
  {
    id:'slam',label:'내리찍기',prompt:'무겁게 지면을 내리찍어 돌이 튀고 낮은 먼지가 퍼지게 해 줘',
    plan:{
      title:'무거운 지면 내리찍기',summary:'내려오는 예고 뒤 8장째에 바닥을 찍습니다. 옆으로 눕는 빛과 균열이 먼저, 돌은 1장 뒤에 솟고, 낮은 먼지가 넓게 깔려 오래 남습니다.',
      launch:{frame:0,x:0,y:-60},hit:{frame:8,x:0,y:44},
      layers:[
        layer('press','눌린 바닥','kit-floor-scorch','scorch.ground','hit',0,80,'hit',0,0,{studioScale:1.3},{fadeOut:24}),
        layer('crack','갈라진 바닥','kit-floor-crack','cracks.ground','hit',0,0,'hit',0,0,{studioScale:1.3}),
        layer('ring','바닥 충격 고리','part-ring','','hit',0,14,'hit',0,0,{color:'#e8cfa6',radius:118,width:6,aspect:20,glow:.3}),
        layer('dust','낮게 깔리는 먼지','kit-smoke-grain','dust.ground','hit',2,0,'hit',0,0,{studioScale:1.25,spread:1.1}),
        layer('fall','떨어지는 예고','kit-spark-streak','fall.ground','launch',0,8,'hit',0,0,{studioScale:1.6}),
        layer('rocks','솟는 바위','kit-rock-hewn','rock.heave','hit',1,0,'hit',0,0,{tint:'brown',studioScale:1.5,size:1.2}),
        layer('chips','튀는 돌','kit-stone-facet','stones.ground','hit',1,0,'hit',0,0,{studioScale:1.2}),
        layer('soil','흩어지는 흙','kit-earth-crumb','crumb.ground','hit',2,0,'hit',0,0,{studioScale:1.2}),
        layer('contact','옆으로 눕는 충격','kit-light-gash','strike.ground','hit',0,0,'hit',0,0,{studioScale:1.3})
      ]
    }
  },
  {
    id:'heal',label:'회복',prompt:'몸을 감싸며 천천히 올라가는 부드러운 회복 효과',
    plan:{
      title:'부드러운 회복',summary:'바닥 문양이 그려진 뒤 옅은 빛기둥이 서고, 고리와 빛 알갱이가 시차를 두고 천천히 올라갑니다. 타격이나 섬광은 없습니다.',
      launch:{frame:0,x:0,y:52},hit:{frame:10,x:0,y:52},
      layers:[
        layer('sigil','바닥 문양','kit-glyph-ring','glyph.draw','launch',0,0,'hit',0,0,{tint:'mint',studioScale:1.3}),
        layer('light','옅은 빛기둥','kit-beam-shaft','beam.stand','hit',0,66,'hit',0,0,{tint:'mint',form:'clear',studioScale:1.3,tall:.8,opacity:.45},{fadeIn:14,fadeOut:26}),
        layer('hoop','오르는 고리','kit-beam-hoop','beam.climb','hit',4,0,'hit',0,0,{tint:'mint',studioScale:1.5},{fadeIn:4,fadeOut:10}),
        layer('motes','떠오르는 빛 알갱이','kit-glint-mote','glint.rise','hit',2,0,'hit',0,0,{tint:'mint',studioScale:1.5,spread:1.1}),
        layer('stars','금빛 반짝임','kit-glint-star','glint.rise','hit',10,0,'hit',0,0,{tint:'gold',studioScale:1.4}),
        layer('hearts','떠오르는 하트','kit-loot-heart','loot.rise','hit',12,56,'hit',0,-14,{tint:'pink',studioScale:1.3,amount:.5},{fadeIn:6,fadeOut:14})
      ]
    }
  }
];
