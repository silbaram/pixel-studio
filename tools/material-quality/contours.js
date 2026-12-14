const data=JSON.parse(document.querySelector('#data').textContent);
const find=s=>document.querySelector(s),select=find('select'),input=find('input');
const el=(parent,name,text='')=>{const n=document.createElement(name);n.textContent=text;parent.append(n);return n};
for(const category of [...new Set(data.map(item=>item.category))].sort((a,b)=>a.localeCompare(b,'ko')))
  select.add(new Option(category,category));
const cards=[];
for(const item of data){
  const {id,title,label,category,reason,time,images,width,height}=item;
  const card=el(find('aside'),'article'),head=el(card,'header');
  el(head,'h2',title+' · '+label);
  if(location.protocol!=='file:'){
    const link=el(head,'a','재생 화면 열기 ↗');
    link.href='../../../pages/materials.html?adjust=1&part='+encodeURIComponent(id);
    link.target='_blank';link.rel='noopener';
  }
  el(card,'small',category+' · 원본 '+time+'F · '+id);
  el(card,'p',reason);
  const pair=el(card,'section'),scale=Math.max(1,Math.min(10,Math.floor(448/width),Math.floor(236/height)));
  for(const [i,src] of images.entries()){
    const side=el(pair,'figure');
    el(side,'figcaption',i?'개선판 100%':'원본');
    const img=el(el(side,'div'),'img');
    img.width=width*scale;img.alt=title+' '+label+(i?' 개선판':' 원본');img.src=src;
  }
  cards.push({card,category,terms:[title,label,id,category].join(' ').toLowerCase()});
}
function filter(){
  let count=0;
  for(const {card,category,terms} of cards){
    card.hidden=!!select.value&&category!==select.value||!terms.includes(input.value.trim().toLowerCase());
    if(!card.hidden)count++;
  }
  find('output').textContent=count+' / '+cards.length+'개';
}
input.oninput=select.onchange=filter;
filter();
