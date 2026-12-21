// Columns are hand-authored key poses, not equal time steps in an animation.
const scenes=[
  [
    ['발사','발사 +2f','짧은 섬광이 먼저 보이고, 불씨가 오른쪽으로 튀어나옵니다. 이때는 비행 꼬리가 짧습니다.'],
    ['비행','발사 +18f','꼬리의 밝은 줄기가 구체의 중심까지 이어집니다. 바깥 불꽃은 길이와 갈라지는 위치를 다르게 합니다.'],
    ['명중','명중 +2f','부딪힌 지점이 가장 밝습니다. 중심에서 퍼지는 빛과 바깥 파편을 크기로 구분합니다.'],
    ['여운','명중 +17f','연기는 위로 말려 올라가고 불티는 아래로 떨어집니다. 타격점에 두 번째 섬광이 남지 않습니다.']
  ],
  [
    ['예고','성장 시작','작은 결정과 낮은 고리로 얼음이 솟을 자리를 표시합니다.'],
    ['성장','깨지기 직전','높이가 다른 결정들이 한 지점에서 자랍니다. 가장 높은 결정 한쪽 면에 빛을 모읍니다.'],
    ['파쇄','파쇄 직후','중심에서 각진 파편이 갈라집니다. 파편의 밝은 면과 그늘을 함께 남깁니다.'],
    ['낙하','파쇄 뒤','섬광이 먼저 꺼지고 작은 결정들이 높낮이를 달리하며 떨어집니다.']
  ],
  [
    ['전조','방전 직전','가는 줄기가 아래를 향합니다. 표적까지 아직 빈 공간이 남습니다.'],
    ['방전','첫 접촉','가장 굵은 줄기가 지면에 닿고, 옆으로 빠지는 가지는 짧고 가늘게 그립니다.'],
    ['재방전','두 번째 접촉','같은 지점으로 더 가는 줄기가 들어옵니다. 가지의 위치를 바꾸고 섬광을 줄입니다.'],
    ['잔류','방전 뒤','중심선을 끊고 바닥 주변의 짧은 전류부터 차례로 지웁니다.']
  ],
  [
    ['형성','생성 직후','발밑에 고리가 생기고 중앙에 작은 표식이 떠오릅니다.'],
    ['유지','보호 중','외곽의 밝고 어두운 띠로 두께를 보여 줍니다. 안쪽은 캐릭터가 보이도록 비워 둡니다.'],
    ['피격','오른쪽 위 접촉','맞은 부위에만 짧게 빛이 번집니다. 반대편 윤곽은 유지합니다.'],
    ['해제','종료 뒤','테두리가 조각으로 흩어집니다. 바닥 고리는 얇아지며 사라집니다.']
  ],
  [
    ['발생','생성 직후','작은 덩어리가 바닥에 낮게 모입니다. 바닥과 닿는 쪽은 어둡게 둡니다.'],
    ['팽창','첫 확산','한 번에 옆으로 넓어집니다. 뒤쪽에서 밀려 나온 연기가 앞 덩어리 사이로 드러납니다.'],
    ['말림','상승 중','큰 덩어리가 앞으로 말리면서 뒤를 가립니다. 윗면의 밝은 면과 아랫면의 그늘을 묶어 읽습니다.'],
    ['분산','소멸 직전','덩어리들이 나뉘어 올라갑니다. 아래쪽부터 빈 공간이 생깁니다.']
  ]
];

const width=176,height=144;
const styles=[
  ['detail','하이 디테일','촘촘한 명암과 여러 단계의 빛','targets.png'],
  ['retro','레트로','2픽셀 격자와 세 단계의 명암','targets-retro.png'],
  ['toon','카툰','굵은 외곽선과 과장된 곡선','targets-toon.png'],
  ['arcane','아케인','가는 금빛 선과 보석 장식','targets-arcane.png']
];
const $=selector=>document.querySelector(selector);
const links=[...document.querySelectorAll('nav a')];
const zooms=[...document.querySelectorAll('[data-zoom]')];
const reference=$('#reference');
const gallery=$('#gallery');
const matrix=$('#matrix');
const bright=$('#bright');
const title=$('#title');
const note=$('#note');

function image(src){
  const img=new Image();
  img.src=src;
  return img;
}
const sheets=styles.map(style=>image(style[3]));
const fireball=image('fireball-stage3.png');

function crop(canvas,img,col,row){
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,width,height);
  ctx.drawImage(img,col*width,row*height,width,height,0,0,width,height);
}

function label(index){
  const [,name,description]=styles[index];
  return '<b>'+String.fromCharCode(65+index)+'</b>'+name+'<span>'+description+'</span>';
}

const cards=styles.map(([id,name],index)=>{
  const card=document.createElement('a');
  card.className='card '+id;
  card.innerHTML='<div class="label">'+label(index)+'</div>'+
    '<div class="stage"><canvas width="176" height="144" aria-hidden="true"></canvas></div>';
  gallery.append(card);
  return card;
});

// A deep link keeps the scene fixed when opening a single sheet or going back.
const frames=scenes[0].map((_,col)=>{
  const button=document.createElement('button');
  button.onclick=()=>{
    const [effect,,style]=location.hash.split('/');
    const current=links.find(link=>link.hash===effect)??links[0];
    location.hash=current.hash+'/'+(col+1)+(style?'/'+style:'');
  };
  $('#frames').append(button);
  return button;
});

function overview(){
  if(matrix.childElementCount)return;
  const intro=document.createElement('div');
  intro.className='key';
  intro.textContent='대표 장면';
  matrix.append(intro);
  styles.forEach(([id],index)=>{
    const cell=document.createElement('div');
    cell.className='label '+id;
    cell.innerHTML=label(index);
    matrix.append(cell);
  });
  scenes.forEach((scene,row)=>{
    const col=row===4?2:1;
    const href=links[row].hash+'/'+(col+1);
    const text=links[row].textContent+' · '+scene[col][0];
    const link=document.createElement('a');
    link.href=href;
    link.className='key';
    link.textContent=text;
    matrix.append(link);
    styles.forEach(([id,name],index)=>{
      const cell=document.createElement('a');
      cell.href=href+'/'+id;
      cell.setAttribute('aria-label',text+' · '+name);
      cell.className='stage '+id;
      cell.innerHTML='<span>'+name+'</span><canvas width="176" height="144" aria-hidden="true"></canvas>';
      crop(cell.querySelector('canvas'),sheets[index],col,row);
      matrix.append(cell);
    });
  });
}

let preferredZoom=2;
function fit(){
  if(gallery.hidden)return;
  const available=gallery.querySelector('.card:not([hidden]) .stage').clientWidth;
  const zoom=Math.min(preferredZoom,Math.max(1,Math.floor(available/width)));
  for(const button of zooms){
    const scale=Number(button.dataset.zoom);
    button.disabled=scale*width>available;
    button.setAttribute('aria-pressed',scale===zoom);
  }
  gallery.style.setProperty('--zoom',zoom);
}

function show(){
  const [effect,step,style]=location.hash.split('/');
  const row=Math.max(0,links.findIndex(link=>link.hash===effect));
  const all=row===scenes.length;
  const chosen=styles.findIndex(([id])=>id===style);
  const single=chosen>=0;
  const col=/^[1-4]$/.test(step)?Number(step)-1:1;
  document.body.classList.toggle('bright',bright.checked);
  for(const link of links){
    if(link===links[row])link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  gallery.hidden=all;
  matrix.hidden=!all;
  $('#frames').hidden=all;
  $('.zoom').hidden=all;
  $('#detail').hidden=all||!single;
  reference.hidden=!single||row!==0;
  if(all){
    title.textContent='다섯 효과 · 네 화풍';
    note.textContent='효과 이름을 누르면 네 화풍을 함께 보고, 그림을 누르면 선택한 화풍의 장면을 살펴볼 수 있어요.';
    overview();
    return;
  }

  const [name,time,description]=scenes[row][col];
  const scene=links[row].textContent+' · '+name;
  title.textContent=scene;
  frames.forEach((button,i)=>{
    button.setAttribute('aria-pressed',col===i);
    button.textContent=scenes[row][i][0];
  });
  const href=links[row].hash+'/'+(col+1);
  if(single){
    $('#sheet').href=styles[chosen][3];
    $('#back').href=href;
    $('#time').textContent=time+(row===0?'  /  30fps':'');
    if(row===0)crop(reference.querySelector('canvas'),fireball,col,Number(bright.checked));
  }
  gallery.classList.toggle('solo',single&&row!==0);
  gallery.classList.toggle('compare',!single);
  cards.forEach((card,i)=>{
    card.hidden=single&&chosen!==i;
    if(card.hidden)return;
    const [id,styleName]=styles[i];
    card.href=single?href:href+'/'+id;
    card.setAttribute('aria-label',scene+' · '+styleName+(single?' · 네 화풍 비교':' · 자세히 보기'));
    crop(card.querySelector('canvas'),sheets[i],col,row);
  });
  note.textContent=single?description:'그림을 눌러 화풍별로 살펴보세요.'+(row===0?' 기존 태양 불꽃 조합과 나란히 비교할 수 있어요.':'');
  fit();
}

Promise.all([...sheets,fireball].map(img=>img.decode())).then(()=>{
  show();
  window.addEventListener('hashchange',()=>{
    show();
    if(title.getBoundingClientRect().bottom<0)window.scrollTo(0,0);
  });
  window.addEventListener('resize',fit);
  bright.onchange=show;
  for(const button of zooms)button.onclick=()=>{preferredZoom=Number(button.dataset.zoom);fit();};
}).catch(()=>{
  note.textContent='시안을 표시할 수 없습니다. 그림 파일이 모두 같은 폴더에 있는지 확인해 주세요.';
});
