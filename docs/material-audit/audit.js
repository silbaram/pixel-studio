'use strict';
(() => {
  const report=window.materialAudit;
  const {effects,helpers,summary,tile,repository,commit}=report;
  const {el,make,btn,link,join,thumb,download,preview}=window.auditView;
  const byId=new Map(effects.map(r=>[r.id,r]));
  const byHelper=new Map(helpers.map(h=>[h.id,h]));
  const categories={fire:'불',ice:'얼음',water:'물',lightning:'번개',impacts:'타격',explosions:'폭발',
    projectiles:'투사체',arcane:'마법',holy:'신성',shadow:'어둠',nature:'자연',weather:'날씨',
    melee:'근접',moves:'동작 조합',scifi:'SF',spawn:'등장·소멸',status:'상태',pickups:'아이템',
    ui:'UI',transitions:'화면 전환',critters:'생물'};
  const modes={draw:'시간에 따라 그리기',simulation:'상태 갱신',chain:'다른 효과 조합'};
  const particles={spark:'불티',ember:'잔불',fire:'화염',smoke:'연기',star:'별',dust:'먼지',
    grit:'모래알',shard:'조각',chunk:'덩어리',mote:'빛 입자',drip:'방울',brand:'불붙은 파편',
    vapour:'증기',flake:'눈송이',streak:'선',blaze:'화염원',light:'광원'};
  const additional=r=>!r.adapterId&&!r.children.length&&r.stats.kinds.length;
  const splitCount=r=>summary.splitSources[r.id];
  const filters={proof:splitCount,
    new:additional,first:r=>additional(r)&&!r.actor,observed:r=>r.stats.kinds.length,
    manual:r=>!r.stats.kinds.length,chain:r=>r.children.length,actor:r=>r.actor,connected:r=>r.adapterId,unconnected:r=>!r.adapterId};
  const search=el('search'),category=el('category'),scope=el('scope'),detail=el('detail'),list=el('list');
  const fmt=n=>n.toLocaleString('ko-KR');
  const describe=r=>splitCount(r)?'분리 검증':r.children.length?'조합':'후보';
  const hero=[...effects.filter(r=>r.proof),...effects.filter(r=>['lightning/lightning-strike','explosions/big-explosion'].includes(r.id))];
  const pool=[...hero,...effects.filter(r=>!hero.includes(r))];
  const lookup=new Map(effects.map(r=>[r.id,[r.title,r.name,r.id,categories[r.category],...r.candidates,
    ...r.helpers.map(h=>h.name),...r.core,...r.local.map(fn=>fn.name),...Object.keys(r.painter),
    ...Object.keys(r.stats.spawns).flatMap(k=>[k,particles[k]])].join(' ').toLowerCase()]));
  let active=null,shown=[],stop=()=>{},helper=null;

  for(const [key,name] of Object.entries(categories))category.add(new Option(name+' · '+summary.categories[key],key));
  for(const option of scope.options)if(option.value)option.textContent+=' · '+effects.filter(filters[option.value]).length;
  el('overview').textContent=summary.total+'개 원본 · '+fmt(summary.frames)+'프레임 관찰 · '+report.classification.stats.split.parts+'개 구성요소 분리 검증';
  el('totals').textContent='조합 '+summary.modes.chain+'개를 제외한 재료 후보는 중복 포함 '+summary.proposed+'건입니다. 미연결 효과 중 '+summary.additional+'개에서 자체 입자나 파편을 관찰했고, 그중 '+summary.additionalWithoutActor+'개에는 캐릭터 기준점이 없습니다.';
  el('source').append(link('patch-gg/pixelfx ↗',repository+'/tree/'+commit),' · '+commit.slice(0,10)+' · ',
    link('MIT 라이선스','../../upstream/LICENSE'),' · ',link('저작권 고지','../../upstream/NOTICE.md'));
  el('examples').append(make('span','분리 검증 예제'),...hero.map(r=>btn(r.title,()=>jump(r.id))));
  function drawList(){
    const words=search.value.trim().toLowerCase().split(/\s+/);
    shown=pool.filter(r=>(!helper||helper.users.some(u=>u.id===r.id))&&
      (!category.value||category.value===r.category)&&(!scope.value||filters[scope.value](r))&&
      words.every(w=>lookup.get(r.id).includes(w)));
    el('result').textContent=(helper?helper.path.split('/')[2]+' / '+helper.name+' · ':'')+shown.length+'개 효과';
    el('csv').disabled=!shown.length;
    list.replaceChildren();
    for(const r of shown){
      const b=btn('',()=>select(r,true),'item');
      b.dataset.id=r.id;
      b.setAttribute('aria-pressed',String(active===r));
      b.append(thumb(r),join(make('span',null,'caption'),make('strong',r.title),make('small',r.name)),
        make('small',describe(r),r.proof?'green':''));
      list.append(b);
    }
    if(!shown.length)list.append(make('p','조건에 맞는 원본이 없습니다. 검색어를 줄이거나 필터를 초기화하세요.','empty'));
  }
  function reset(){
    search.value=category.value=scope.value='';helper=null;
  }
  function jump(id){
    reset();drawList();select(byId.get(id),true);
    list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
  }
  function filter(){
    drawList();list.scrollTop=0;
    if(!shown.includes(active))select(shown[0]??null);
  }
  for(const input of [category,scope,search])input.oninput=filter;
  el('reset').onclick=()=>{reset();filter();};
  function showShared(h){
    reset();helper=h;filter();
    el('library').scrollIntoView({block:'nearest'});
  }
  function materialLink(r,label,title){
    const a=make('a',title);
    a.href='materials.html?id='+encodeURIComponent(r.id+'#'+label);
    return a;
  }
  function drawProof(r){
    const {proof}=r;
    const player=preview(r,detail);
    stop=player.stop;
    const buttons=make('div',null,'buttons');
    const annotation=make('div',null,'annotation');
    function choose(i){
      const part=proof.layers[i];
      player.choose(i);
      [...buttons.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      const ref=materialLink(r,part.label,'추출 기준 ↗');
      annotation.replaceChildren(make('span',part.visible+'프레임 표시 · '+part.light+'프레임 발광'),
        ref,link('원본 '+part.line+'행 ↗',r.sourceUrl+'#L'+part.line));
    }
    proof.layers.forEach((part,i)=>buttons.append(btn(part.label,()=>choose(i))));
    detail.append(join(make('div',null,'row'),make('h3','분리한 재료 '+proof.layers.length+'개'),
        make('small','재조합 '+proof.exact+'프레임 일치','green')),buttons,annotation,
      make('p',proof.shared,'note'));
    choose(r.id==='fire/fireball'?1:0);
  }
  function group(title,items){
    if(items.length)detail.append(make('h3',title),join(make('div',null,'buttons'),...items));
  }
  function select(r,user=false){
    stop();stop=()=>{};active=r;detail.replaceChildren();
    for(const button of list.children)if(button.dataset.id)button.setAttribute('aria-pressed',String(r?.id===button.dataset.id));
    for(const b of el('examples').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===r?.title));
    if(!r){detail.append(make('p','검색 결과에서 살펴볼 효과를 선택하세요.'));return;}
    if(user){
      if(location.protocol!=='file:')history.replaceState(null,'','#'+r.id);
      if(matchMedia('(max-width: 760px)').matches)detail.scrollIntoView({block:'start'});
    }
    const s=r.stats;
    const meta=categories[r.category]+'  /  '+r.name+'  ·  '+r.duration+'초  ·  '+r.fps+' FPS  ·  '+(r.loop?'반복':'단발');
    detail.append(join(make('div',null,'row'),
      join(make('div'),make('p',meta,'meta'),make('h2',r.title)),link('GitHub 원본 ↗',r.sourceUrl)));
    if(r.proof)drawProof(r);
    else{
      detail.append(join(make('div',null,'preview'),thumb(r,'large'),make('small','대표 프레임 '+(s.peak+1)+' / '+s.frames)));
      if(r.children.length){
        group('불러온 원본',r.children.map(id=>btn(byId.get(id).title+' ↗',()=>jump(id))));
        detail.append(make('p','호출되는 원본별로 열어 보세요. 아래 입자 생성 횟수는 하위 효과를 포함합니다.','note'));
      }else{
        group('재료 후보',r.candidates.map(x=>materialLink(r,x,x+' ↗')));
        if(!splitCount(r))detail.append(make('p','원본 설명을 바탕으로 붙인 후보명입니다. 개별 분리와 재조합은 검증 전입니다.','note'));
      }
    }
    if(splitCount(r)){
      const a=make('a',r.title+' 재료 '+splitCount(r)+'개 분해하고 조합하기 →','live');
      a.href='split.html?source='+r.id;detail.append(a);
    }
    const facts=[['코드 구조',modes[r.mode]],['조립기',r.adapterId?'연결됨':'미연결'],['표시된 프레임',s.visible+' / '+s.frames],['발광 프레임',s.light+' / '+s.frames]];
    detail.append(join(make('div',null,'facts'),...facts.map(([label,value])=>join(make('div'),make('small',label),make('strong',value)))));
    detail.append(make('p',r.size.join(' × ')+' px · 기준점 ('+r.origin.join(', ')+')'+(r.actor?' · 캐릭터 기준점 사용':'')+
      ' · 기존 입자 설정 '+(r.harvest?r.harvest.kinds.length+'종':'수집 대상 밖'),'meta'));
    const spawns=Object.entries(s.spawns);
    if(spawns.length)group('재생 중 생성 요청',spawns.map(([key,n])=>make('span',particles[key]+' × '+fmt(n),'pill')));
    else detail.append(make('p','기본 입자·파편·광원 생성 요청이 없습니다. 직접 그리는 요소는 아래 코드에서 확인하세요.','note'));
    const parents=effects.filter(other=>other.children.includes(r.id));
    group('이 효과를 불러오는 조합',parents.map(x=>btn(x.title+' ↗',()=>jump(x.id))));
    const rows=r.helpers.map(h=>byHelper.get(h.path+'#'+h.name));
    if(rows.length){
      detail.append(make('h3','공통 모듈에서 가져온 항목'),make('p','왼쪽 이름은 정의 위치를 엽니다. 오른쪽 숫자를 누르면 같은 항목을 가져오는 효과만 모아 봅니다.','meta'));
      const grid=make('div',null,'helpers');
      for(const h of rows){
        const def=repository+'/blob/'+commit+'/'+h.path+'#L'+h.line;
        grid.append(join(make('div'),link(h.name+' ↗',def),btn(h.users.length+'개',()=>showShared(h))));
      }
      detail.append(grid);
    }
    group('원본 파일의 함수',r.local.map(x=>link(x.name+' ↗',r.sourceUrl+'#L'+x.line)));
    group('그리기 코드 위치',Object.entries(r.painter).map(([key,line])=>link(key+' ↗',r.sourceUrl+'#L'+line)));
    group('원본 옵션',r.options.map(x=>make('span',x,'pill')));
    detail.append(make('h3','원본 설명'),make('p',r.description,'meta'));
    detail.append(btn('↑ 효과 목록으로',()=>el('library').scrollIntoView(),'back'));
  }
  el('json').onclick=()=>download(JSON.stringify(report,null,2),'application/json','pixelfx-materials.json');
  el('csv').onclick=()=>{
    const rows=[['효과 ID','이름','분류','확인 단계','재료 후보 또는 하위 효과','UI 연결','프레임','발광 프레임','생성 요청','공통 모듈','원본']];
    for(const r of shown)rows.push([r.id,r.title,categories[r.category],describe(r),r.candidates.join(' / '),r.adapterId??'미연결',
      r.stats.frames,r.stats.light,Object.entries(r.stats.spawns).map(([k,v])=>k+' '+v).join(' / '),
      r.helpers.map(h=>h.path+'#'+h.name).join(' / '),r.sourceUrl]);
    const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    download('\ufeff'+csv,'text/csv;charset=utf-8','pixelfx-list.csv');
  };
  const initial=new URLSearchParams(location.search).get('scope');
  if(Object.hasOwn(filters,initial))scope.value=initial;
  drawList();
  const linked=byId.get(location.hash.slice(1));
  if(linked&&!shown.includes(linked)){reset();drawList();}
  select(linked??shown[0]);
  window.addEventListener('hashchange',()=>{if(byId.has(location.hash.slice(1)))jump(location.hash.slice(1));});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
