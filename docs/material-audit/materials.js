'use strict';
(() => {
  const {el,make,btn,link,join,thumb,download,preview}=window.auditView;
  const {effects,classification,repository,commit}=window.materialAudit;
  const {roles,families,records,groups,probes,stats}=classification;
  const sources=new Map(effects.map(r=>[r.id,r]));
  const statusNames={independent:'독립 검증',shared:'계산 공유',bundle:'묶음 유지',emitter:'입자 단서',review:'코드 검토 전'};
  const options={length:'길이',height:'높이',radius:'반경',speed:'속도',aim:'방향',seed:'시드',palette:'팔레트'};
  const names=new Map(),searchText=new Map(),byId=new Map();
  const detail=el('detail'),list=el('list'),search=el('search'),role=el('role'),family=el('family'),repeat=el('repeat');
  const query=new URLSearchParams(location.search);
  const limit=30;
  let page=0,active=null,filtered=[],stop=()=>{},exact=query.get('label')||'';
  let status=Object.hasOwn(statusNames,query.get('status'))?query.get('status'):'';
  const sorted=Object.keys(statusNames).flatMap(k=>records.filter(r=>r.status===k));
  const groupTitle=r=>roles[r.role]+' / '+families[r.family].name;
  function materialThumb(r){
    const src=sources.get(r.source);
    if(!r.test)return thumb(src);
    const {cols,stride,layers,image}=src.proof;
    const index=r.test.index,frame=layers[index].peak;
    const rows=(layers.length+1)*stride,row=(index+1)*stride+Math.floor(frame/cols);
    const part=make('span');
    part.style.aspectRatio=src.size.join(' / ');
    part.style.backgroundImage='url('+image+')';
    part.style.backgroundSize=cols*100+'% '+rows*100+'%';
    part.style.backgroundPosition=frame%cols/(cols-1)*100+'% '+row/(rows-1)*100+'%';
    return join(make('span',null,'thumb isolated'),part);
  }
  for(const r of sorted){
    byId.set(r.id,r);
    if(!names.has(r.label))names.set(r.label,[]);
    names.get(r.label).push(r);
    const src=sources.get(r.source);
    searchText.set(r.id,[r.label,groupTitle(r),r.source,src.title,src.name,r.group&&groups[r.group].name,
      ...(r.hints??[]).flatMap(h=>[h.kind,h.preset])].join(' ').toLowerCase());
  }
  const count=n=>n.toLocaleString('ko-KR');
  const marked=stats.byStatus.independent+stats.byStatus.shared+stats.byStatus.bundle;
  el('overview').textContent=Object.keys(roles).length+'가지 역할 · '+Object.keys(families).length+'개 세부 분류 · '+stats.names+'개 이름';
  el('summary').textContent='후보 '+marked+'개 개별 대조 · 원본 '+stats.split.sources+'개의 재료 '+stats.split.parts.toLocaleString('ko-KR')+'개 재생 가능';
  el('duplicates').textContent=stats.repeated+'개 이름이 둘 이상의 원본에 나옵니다. 원본별로 모두 보존했습니다. 기존 입자 프리셋 '+stats.presets.total+'개의 기본 설정 중 중복은 '+stats.presets.equivalenceGroups.length+'그룹입니다. 재료 이름은 중복 판정에 쓰지 않습니다.';
  for(const [k,label] of [['','전체'],...Object.entries(statusNames)]){
    const b=btn('',()=>{status=k;filter();});
    b.dataset.status=k;b.append(label,make('b',k?stats.byStatus[k]:stats.total));
    el('statuses').append(b);
  }
  role.add(new Option('모든 역할',''));
  for(const [id,name] of Object.entries(roles))role.add(new Option(name+' · '+stats.byRole[id],id));
  function fillFamilies(){
    family.replaceChildren(new Option('모든 세부 분류',''));
    for(const [key,f] of Object.entries(families))if(!role.value||f.role===role.value)
      family.add(new Option(f.name+' · '+stats.byFamily[key],key));
  }
  function clear(){
    status=search.value=role.value=exact='';repeat.checked=false;fillFamilies();
  }
  function sync(){
    if(location.protocol==='file:')return;
    const q=new URLSearchParams();
    for(const [k,v] of Object.entries({status,role:role.value,family:family.value,label:exact,
      q:search.value,repeat:repeat.checked?'1':'',id:active?.id}))if(v)q.set(k,v);
    history.replaceState(null,'',location.pathname+(q.size?'?'+q:''));
  }
  function updateList(){
    const pages=Math.ceil(filtered.length/limit);
    el('prev').disabled=page<=0;el('next').disabled=page+1>=pages;
    el('page').textContent=(pages?page+1:0)+' / '+pages;
    list.replaceChildren();
    for(const r of filtered.slice(page*limit,(page+1)*limit)){
      const src=sources.get(r.source);
      const b=btn('',()=>{select(r);if(matchMedia('(max-width: 900px)').matches)detail.scrollIntoView();},'item');
      b.dataset.id=r.id;
      b.append(materialThumb(r),join(make('span',null,'caption'),make('strong',r.label),make('small',src.title)),
        make('span',roles[r.role],'role'),make('span',statusNames[r.status],'badge '+r.status));
      list.append(b);
    }
    if(!filtered.length)list.append(make('p','조건에 맞는 재료가 없습니다. 검색하거나 필터를 초기화하세요.','empty'));
    list.scrollTop=0;
  }
  function filter(target){
    for(const b of el('statuses').children)b.setAttribute('aria-pressed',String(b.dataset.status===status));
    const terms=search.value.toLowerCase().trim().split(/\s+/);
    filtered=sorted.filter(r=>(!status||status===r.status)&&(!role.value||r.role===role.value)&&
      (!family.value||r.family===family.value)&&(!repeat.checked||names.get(r.label).length>1)&&
      (!exact||r.label===exact)&&terms.every(w=>searchText.get(r.id).includes(w)));
    el('result').textContent=filtered.length+'건';
    el('exact').hidden=!exact;
    el('exact').textContent='이름 일치 · '+exact+'  ×';
    el('csv').disabled=filtered.length===0;
    const index=Math.max(0,filtered.indexOf(target));
    page=Math.floor(index/limit);
    updateList();select(filtered[index]);
    const chosen=list.querySelector('[aria-pressed=true]');
    if(chosen)list.scrollTop=chosen.offsetTop;
  }
  function changePage(step){
    page+=step;updateList();select(filtered[page*limit]);
  }
  function jump(r){
    if(!filtered.includes(r)){clear();filter(r);}
    else{page=Math.floor(filtered.indexOf(r)/limit);updateList();select(r);}
    list.scrollTop=list.querySelector('[aria-pressed=true]').offsetTop;
    if(detail.getBoundingClientRect().top<0)detail.scrollIntoView();
  }
  el('prev').onclick=()=>changePage(-1);
  el('next').onclick=()=>changePage(1);
  el('reset').onclick=()=>{clear();filter();};
  el('exact').onclick=()=>{exact='';filter();};
  role.oninput=()=>{fillFamilies();filter();};
  search.oninput=family.oninput=repeat.oninput=()=>filter();

  function measured(r,src){
    const test=r.test;
    const player=preview(src,detail);player.choose(test.index);stop=player.stop;
    const group=groups[r.group];
    if(test.exact){
      const cases=probes[r.source].variants;
      detail.append(make('strong',cases+'개 설정 · '+test.exact+'프레임 색상과 발광 일치','green'));
    }
    if(r.note)detail.append(make('p',r.note,'note'));
    if(group){
      detail.append(join(make('div',null,'row'),make('h3',group.name),link('계산 '+group.line+'행 ↗',src.sourceUrl+'#L'+group.line)),
        make('p',group.reason,'explain'));
      const peers=group.labels.filter(l=>l!==r.label).map(l=>byId.get(r.source+'#'+l));
      detail.append(join(make('div',null,'buttons'),...peers.map(p=>btn(p.label+' →',()=>jump(p)))));
    }
    const grid=make('div',null,'metrics');
    for(const [key,n] of Object.entries(test.changes)){
      const proposed=probes[r.source].options[key];
      const value=Array.isArray(proposed)?'교체':proposed;
      grid.append(join(make('div'),make('small',options[key]+' '+value),
        make('strong',n+' / '+src.stats.frames,n?'':'muted')));
    }
    detail.append(make('h3','옵션별로 픽셀이 바뀐 프레임'),grid,
      make('p','기본값에서 한 번에 하나씩 바꿨습니다. 0은 이 설정에서 변화가 없었다는 뜻입니다.','meta'));
  }

  function select(r){
    stop();stop=()=>{};active=r;
    detail.replaceChildren();sync();
    for(const b of list.children)if(b.dataset.id)b.setAttribute('aria-pressed',String(b.dataset.id===r?.id));
    if(!r){detail.append(make('p','표시할 재료가 없습니다.'));return;}
    const src=sources.get(r.source);
    const url=src.sourceUrl+(r.split?'#L'+r.split.lines[0]:'');
    detail.append(join(make('div',null,'row'),make('span',groupTitle(r),'meta'),make('span',statusNames[r.status],'badge '+r.status)),
      join(make('div',null,'row'),make('h2',r.label),link(src.title+' 원본 ↗',url)));
    if(r.split){
      const a=make('a',r.label+' 단독 재생 및 조합 →','live');
      a.href='split.html?source='+r.source+'&parts='+r.split.key;detail.append(a);
      const library=make('a','라이브러리에서 보기 ↗','switch');
      library.href='../../pages/materials.html?part='+encodeURIComponent(r.source+'#'+r.split.key);
      detail.append(library);
    }else{
      const library=make('a',src.title+'에서 분리한 재료 보기 ↗','switch');
      library.href='../../pages/materials.html?source='+encodeURIComponent(r.source);
      detail.append(library);
    }
    if(r.test)measured(r,src);
    else if(r.split){
      detail.append(join(make('div',null,'preview'),thumb(src,'large'),make('small','원본 전체 · '+src.title)),
        make('p',r.note,'note'),make('h3','재료 분해 결과'),
        make('p','기본 설정에서 '+r.split.visible+'프레임 표시 · '+(r.split.exact?
          '독립 실행 '+r.split.exact+'프레임 일치':'원본의 상태를 유지해 개별 재생'),'explain'));
    }else{
      detail.append(join(make('div',null,'preview'),thumb(src,'large'),make('small','원본 전체 · '+src.title)),
        make('p',r.hints?'원본에서 분류와 연관된 입자 종류를 관찰했습니다. 해당 재료를 실제로 그리는 위치와 수명 계산을 대조해야 합니다.':
          '원본 설명에서 정리한 후보입니다. 그리기 구간을 찾아 공유 상태와 좌표를 확인한 뒤 단독 재생과 재조합을 검사해야 합니다.','note'));
      if(r.hints)for(const h of r.hints)detail.append(make('p',h.kind+' · '+(h.preset??'기존 프리셋 없음'),'path'));
      detail.append(make('h3','원본에서 확인할 조건'),make('p',[
        src.actor?'캐릭터 기준점 사용':'원본 좌표 기준',src.mode==='simulation'?'상태 갱신':'시간으로 직접 그리기',
        src.loop?'반복':'단발',src.duration+'초',src.adapterId?'원본 연결됨':'원본 미연결'].join(' · '),'explain'));
      const peers=records.filter(other=>other.source===r.source&&other!==r);
      detail.append(make('h3','같은 원본의 다른 후보'),
        join(make('div',null,'buttons'),...peers.map(p=>btn(p.label,()=>jump(p)))));
    }
    const same=names.get(r.label);
    const more=make('div',null,'buttons');
    const browse=(key)=>{
      clear();
      if(key==='label')exact=r.label;
      else {role.value=r.role;fillFamilies();family.value=r.family;}
      filter(r);
      if(matchMedia('(max-width: 900px)').matches)el('library').scrollIntoView();
    };
    if(same.length>1)more.append(btn('같은 이름 '+same.length+'건',()=>browse('label')));
    more.append(btn('같은 분류 '+stats.byFamily[r.family]+'건',()=>browse('family')));
    const ref=make('a','원본별 분석 →');ref.href='index.html#'+src.id;
    more.append(ref);
    detail.append(make('h3','비교하기'),more);
    if(same.length>1){
      const examples=same.filter(row=>row!==r).slice(0,5);
      for(const other of examples){
        const o=sources.get(other.source);
        const shared=o.helpers.filter(h=>h.use&&h.type==='function'&&src.helpers.some(v=>v.use&&v.path===h.path&&v.name===h.name));
        const b=btn('',()=>jump(other),'related');
        b.append(materialThumb(other),join(make('span'),make('strong',o.title+' · '+groupTitle(other)),
          make('small',shared.length?'원본 공통 함수 · '+shared.map(h=>h.name).join(', '):'분류별 공통 함수 없음')));
        detail.append(b);
      }
      detail.append(make('p','두 원본에서 참조한 같은 모듈의 함수만 비교합니다. 이름이나 함수가 같아도 재료는 각각 보관합니다.','meta'));
    }
    detail.append(btn('↑ 재료 목록으로',()=>el('library').scrollIntoView(),'back'));
  }

  el('json').onclick=()=>download(JSON.stringify({repository,commit,...classification},null,2),'application/json','classification.json');
  el('csv').onclick=()=>{
    const rows=[['재료 ID','원본','재료','역할','세부 분류','같은 이름 건수','추출 판단','공유 계산','독립 일치 프레임','입자 단서','검토 근거','출처']];
    for(const r of filtered){
      const src=sources.get(r.source),g=groups[r.group];
      rows.push([r.id,src.title,r.label,roles[r.role],families[r.family].name,names.get(r.label).length,
        statusNames[r.status],g?.name??'',r.split?.exact||'',(r.hints??[]).map(h=>h.preset??h.kind).join(' / '),
        [r.note,g?.reason].filter(Boolean).join(' '),src.sourceUrl+(r.split?'#L'+r.split.lines[0]:'')]);
    }
    download('\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8','materials.csv');
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  role.value=query.get('role')||'';fillFamilies();
  family.value=query.get('family')||'';
  search.value=query.get('q')||'';repeat.checked=query.get('repeat')==='1';
  filter(byId.get(query.get('id')));
})();
