import {results} from './results.js';
import {materialCatalog} from '../../src/effects/material-parts/catalog.js';
import {ringPresets} from '../../src/effects/ground-ring-presets.js';
const $=selector=>document.querySelector(selector);
const el=(tag,content)=>{
  const node=document.createElement(tag);
  if(content)node.textContent=content;
  return node;
};
const link=(name,href)=>Object.assign(el('a',name),{href});
const nav=$('nav'),rows=$('#rows'),search=$('input'),role=$('select');
const labels=['수동 전환','보완 후 재검토','독립 유지','전체'];
const size=20;
let all=[],page=0,selection=labels[0];

function row(r){
  const id=r['재료 ID'],decision=r['전환 판정'],preset=r['대응 프리셋'];
  const item=el('article'),title=el('div'),result=el('div'),actions=el('div');
  title.append(el('h2',r['원본']+' · '+r['재료']),el('small',id));
  result.append(el(decision===labels[0]?'b':'small',r['역할']+' · '+decision),el('div',r['근거']));
  if(+r['대조 설정 수']&&decision===labels[2]){
    result.append(el('small','설정 '+r['대조 설정 수']+'개 · 대표 프레임 최소 차이 '+Number(r['대표 F 최소 차이 px']).toLocaleString('ko-KR')+'px'));
  }
  actions.className='actions';
  if(preset){
    title.append(el('small','비교 프리셋 · '+preset.name));
    actions.append(link('비교 재생','../ground-rings/index.html#'+encodeURIComponent(preset.id)));
  }
  actions.append(link('제작에서 보기 ↗','../../pages/easy.html?layers=1&material='+encodeURIComponent(id)));
  item.append(title,result,actions);
  return item;
}
function show(index=0){
  const terms=search.value.normalize('NFC').trim().toLowerCase().split(/\s+/);
  const list=all.filter(r=>(selection===labels[3]||r['전환 판정']===selection)&&(!role.value||r['역할']===role.value)&&
    terms.every(t=>[r['원본'],r['재료'],r['재료 ID'],r['대응 프리셋']?.name,r['대응 프리셋']?.id]
      .some(s=>s?.toLowerCase().includes(t))));
  const pages=Math.max(1,Math.ceil(list.length/size));
  page=Math.max(0,Math.min(index,pages-1));
  for(const btn of nav.children)btn.setAttribute('aria-pressed',String(btn.value===selection));
  rows.replaceChildren(...list.slice(page*size,(page+1)*size).map(row));
  $('output').textContent='결과 '+list.length.toLocaleString('ko-KR')+'개';
  if(!list.length)rows.append(el('p','현재 판정과 역할에 맞는 재료가 없습니다. 전체를 선택하거나 검색어를 바꿔 보세요.'));
  $('#prev').disabled=!page;
  $('#next').disabled=page===pages-1;
  $('#page').textContent=(page+1)+' / '+pages;
}
try{
  const decisions=new Map();
  for(const {reason,decision,parts} of results)for(const [id,match] of Object.entries(parts)){
    decisions.set(id,{'근거':reason,'전환 판정':decision,'대조 설정 수':match?.[0],'대표 F 최소 차이 px':match?.[1]});
  }
  all=materialCatalog.map(p=>({'원본':p.title,'재료':p.label,'재료 ID':p.id,'역할':p.roleName,
    '대응 프리셋':ringPresets.find(d=>d.reference===p.id),...decisions.get(p.id)}));
  for(const label of labels){
    const count=label===labels[3]?all.length:all.filter(r=>r['전환 판정']===label).length;
    const btn=el('button',label);
    btn.value=label;
    btn.append(el('strong',count.toLocaleString('ko-KR')));
    btn.onclick=()=>{selection=label;show();};
    nav.append(btn);
  }
  for(const name of new Set(all.map(r=>r['역할'])))role.add(new Option(name,name));
  search.oninput=role.onchange=()=>show();
  $('#prev').onclick=()=>{show(page-1);nav.scrollIntoView();};
  $('#next').onclick=()=>{show(page+1);nav.scrollIntoView();};
  show();
}catch(error){rows.textContent=error.message;}
