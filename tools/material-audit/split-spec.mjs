// Inclusive source ranges in the pinned pixelfx modules. A part can occur in
// several places, even on both sides of the actor. Never sort by part here.
const part=(key,label,...ranges)=>({key,label,ranges:ranges.map(r=>typeof r==='number'?[r,r]:r)});
const particle=(key,label,kind)=>({...part(key,label),kind});

export const splits=[
  {
    id:'lightning/lightning-strike',title:'낙뢰',backEnd:179,streams:{ps:[177,254],hot:[178,255]},styled:true,
    note:'세 차례 낙뢰가 같은 경로를 따라갑니다. 균열과 지면 방전은 갈라진 지면의 좌표를, 줄기와 흩어지는 빛은 소멸 시점을 공유합니다.',
    parts:[
      part('sigil','예고 문양',158,182),part('veil','화면 암전',[151,157]),
      part('static','충전 전류',[184,191]),part('leader','선행 방전',[193,216]),
      part('bolt','낙뢰 줄기',[220,223],226),part('impact','낙뢰 섬광',[227,234]),
      part('cooling','식어 가는 전류',[236,242]),part('cracks','균열',[162,173]),
      part('arcs','지면 방전',[245,253]),part('scorch','그을음',[174,175]),
      particle('sparks','전기 불티','SPARK'),particle('embers','잔불','EMBER'),
      particle('grit','돌가루','GRIT'),particle('dust','지면 먼지','DUST'),
      particle('smoke','연기','SMOKE'),particle('motes','흩어지는 빛','MOTE'),
      part('lights','낙뢰 발광',256)
    ]
  },
  {
    id:'explosions/big-explosion',title:'대폭발',backEnd:158,streams:{ps:[154,171]},styled:true,
    // This unconnected original has no entry in the original subset manifest.
    hash:'3f0eea9e36abfd9d8c1b15430fc13412c4b18abb55545f5f589e882ad50b4b0a',
    note:'세 번의 폭발이 화염구와 연기 기둥을 밀어 올립니다. 바위가 떨어지면 먼지가 일고 불이 붙습니다. 남은 불에는 지면 광원과 그 자리에서 나온 화염·잔불이 포함됩니다.',
    parts:[
      part('dome','섬광 돔',[163,166]),part('flare','중심 섬광',172),
      part('shell','반구 충격파',[173,177]),part('wave','지면 충격파',[152,153],[160,161]),
      part('flashes','연쇄 섬광',[178,183]),part('rings','연쇄 고리',[184,187]),
      part('plume','화염구',156),part('column','연기 기둥',155),
      part('rocks','바위 파편',169),part('trails','바위 잔상',168),
      part('blazes','남은 불',157),part('scorch','그을음',151),
      particle('fire','불꽃 입자','FIRE'),particle('smoke','연기 입자','SMOKE'),
      particle('sparks','불티','SPARK'),particle('embers','잔불','EMBER'),
      particle('brands','타는 파편','BRAND'),particle('grit','돌가루','GRIT'),
      particle('dust','착지 먼지','DUST'),particle('ash','떨어지는 재','FLAKE'),
      part('pool','지면 반사광',[189,190]),part('lights','폭발 발광',191)
    ]
  },
  {
    id:'fire/fireball',title:'파이어볼',
    note:'불꽃 꼬리와 연기는 같은 입자의 수명과 위치를 사용합니다. 본체·외곽 불꽃·표면 불티·발광은 화염구의 중심을 따라갑니다.',
    parts:[
      part('smoke','연기',69),part('tail','불꽃 꼬리',[70,74]),part('body','불꽃 본체',[77,80]),
      part('corona','외곽 불꽃',[81,85]),part('core','중심 화염구',86),
      part('surface','표면 불티',[89,94]),part('embers','잔불',[96,101]),part('glow','발광',[104,107])
    ]
  },
  {
    id:'ice/ice-lance',title:'얼음 창',
    note:'창과 발광은 움직이는 빛의 위치를 공유합니다. 창의 길이를 바꾸면 잔상과 고리의 위치도 달라집니다.',
    parts:[
      part('wake','서리 잔상',[45,53]),part('mist','냉기 입자',[55,60]),part('shards','결정 파편',[62,72]),
      part('streaks','속도선',[74,77]),part('rings','냉기 고리',[79,88]),part('fins','후면 결정',90),
      part('spear','창 본체',93),part('glow','발광',[94,97])
    ]
  },
  {
    id:'impacts/hit-spark',title:'타격 불꽃',
    note:'십자 섬광과 불티는 같은 난수 순서를 사용합니다. 순간광과 잔광은 별도의 시간과 광원으로 재생할 수 있습니다.',
    parts:[
      part('debris','불티와 파편',75),part('cross','십자 섬광과 중심핵',[76,88]),
      part('pop','순간광',[89,94]),part('lights','잔광',95)
    ]
  }
];
