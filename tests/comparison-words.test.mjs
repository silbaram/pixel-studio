// The comparison pages say which picture is which. What stands on the left is not always
// the original, and a file that is called the original has to be it. Here the words are
// held against the versions that are really in the work files, for every effect of every page.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftsFor,editionsFor} from '../src/effects/material-parts/editions.js';
import {serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {area,mass} from '../tools/impact-smoke/drawings.js';
import {faint,fileName,leftName,standing} from '../tools/impact-smoke/words.js';

const pages={};
for(const page of ['impact-smoke','smoke-batch','smoke-batch-2','smoke-batch-3','smoke-batch-4','smoke-batch-5','smoke-batch-6','fire-batch','fire-batch-2','fire-batch-3','jet-tip','bolt-batch-1','bolt-batch-1-lit','charge-bolts','bolt-batch-2','plasma-arcs','ice-batch-1','ice-second','ice-batch-2','water-batch-1','wind-batch-1','earth-batch-1','magic-batch-1','energy-batch-1','second-batch-1']){
  const drawings=await import('../tools/'+page+'/drawings.js'),review=await import('../tools/'+page+'/review.js');
  pages[page]={effects:drawings.effects,pairs:drawings.pairs,drawing:drawings.impactDrawing,work:review.impactDocument??review.fireDocument??review.boltDocument??review.iceDocument??review.waterDocument??review.windDocument??review.earthDocument??review.magicDocument??review.energyDocument??review.secondDocument,file:review.impactFile??review.fireFile??review.boltFile??review.iceFile??review.waterFile??review.windFile??review.earthFile??review.magicFile??review.energyFile??review.secondFile};
}
const all=Object.entries(pages).flatMap(([page,p])=>Object.keys(p.effects).map(name=>({page,name,effect:p.effects[name],...p})));
const versions=document=>document.cues.map(cue=>cue.options.edition).filter(Boolean);

// Written down by hand: every comparison whose left side is not the original through and
// through, what the page calls it, and what is in its files.
const lefts=`
smoke-batch/pillar-core | 좁은 흰 심 | 확정판 ‘좁은 흰 심’ 포함
smoke-batch-5/breath-fire | 확정 불 · 원본 연기 | 확정판 ‘두 겹으로 갈라지는 불길’ 포함
smoke-batch-5/jet-tongues | 확정 불끝 · 원본 연기 | 확정판 ‘크고 작은 불끝’ 포함
smoke-batch-5/tornado-fire | 확정 불 · 원본 연기 | 확정판 ‘감겨 도는 불길’ 포함
smoke-batch-5/summon-first | 1차 · 끝에서 한꺼번에 사라짐 | 검토판 ‘마법진 둘레로 번지는 연기 · 1차’ 포함
smoke-batch-5/soot-dust | 확정 먼지 · 원본 그을음 | 확정판 ‘밀려 깔리는 먼지’ 포함
smoke-batch-5/soot-core | 확정 흰 심 · 원본 그을음 | 확정판 ‘좁은 흰 심’ 포함
smoke-batch-5/soot-core-dust | 확정 흰 심과 먼지 · 원본 그을음 | 확정판 ‘좁은 흰 심과 밀려 깔리는 먼지’ 포함
smoke-batch-6/frost-glow | 확정 좁은 발광 · 원본 냉기 | 확정판 ‘좁은 발광’ 포함
smoke-batch-6/burst-first | 1차 · 속이 빈 고리 | 검토판 ‘꽃잎처럼 번지는 연무’ 포함
smoke-batch-6/dirt-rising | 확정 솟는 흙먼지 · 원본 떨어지는 먼지 | 확정판 ‘솟는 흙먼지’ 포함
smoke-batch-6/sunken-trail | 확정 솟을 때 흙먼지 · 원본 가라앉는 먼지 | 확정판 ‘가시마다 이는 흙먼지’ 포함
fire-batch/blast-1 | 원본 불 · 연기 1차 | 확정판 ‘말려 오르는 연기’ 포함
fire-batch/blast-4 | 원본 불 · 연기 4차 | 확정판 ‘말려 오르는 연기 4차’ 포함
fire-batch/missile-trail | 원본 불 · 확정 연기 | 확정판 ‘궤적에 걸린 연기’ 포함
fire-batch/meteor-smoke | 원본 불 · 확정 연기 | 확정판 ‘꼬리에서 이어지는 연기’ 포함
fire-batch-2/grenade-smoke | 원본 불 · 확정 연기 | 확정판 ‘터지고 말리는 연기’ 포함
fire-batch-2/barrel-smoke | 원본 불 · 확정 연기 | 확정판 ‘기름 먹은 검은 연기’ 포함
fire-batch-2/big-smoke | 원본 불결 · 확정 연기 | 확정판 ‘세 번 솟는 연기’ 포함
fire-batch-3/pillar-core | 원본 불 · 확정 흰 심 | 확정판 ‘좁은 흰 심’ 포함
fire-batch-3/pillar-dust | 원본 불 · 확정 먼지 | 확정판 ‘밀려 깔리는 먼지’ 포함
fire-batch-3/pillar-core-dust | 원본 불 · 확정 흰 심, 확정 먼지 | 확정판 ‘좁은 흰 심과 밀려 깔리는 먼지’ 포함
fire-batch-3/pillar-soot | 원본 불 · 확정 그을음 | 확정판 ‘기둥 위로 풀리는 그을음’ 포함
fire-batch-3/pillar-soot-dust | 원본 불 · 확정 먼지와 그을음 | 확정판 ‘기둥 위로 풀리는 그을음과 밀려 깔리는 먼지’ 포함
fire-batch-3/pillar-core-soot | 원본 불 · 확정 흰 심, 확정 그을음 | 확정판 ‘좁은 흰 심과 기둥 위로 풀리는 그을음’ 포함
fire-batch-3/pillar-core-soot-dust | 원본 불 · 확정 흰 심, 확정 먼지와 그을음 | 확정판 ‘좁은 흰 심, 밀려 깔리는 먼지와 풀리는 그을음’ 포함
fire-batch-3/breath-forked | 원본 불끝 · 확정 불길 | 확정판 ‘두 겹으로 갈라지는 불길’ 포함
fire-batch-3/breath-smoke | 원본 불끝 · 확정 연기 | 확정판 ‘불끝에서 풀리는 연기’ 포함
fire-batch-3/breath-forked-smoke | 원본 불끝 · 확정 불길, 확정 연기 | 확정판 ‘두 겹으로 갈라지는 불길과 풀리는 연기’ 포함
fire-batch-3/big-plume | 원본 불길 · 확정 불결 | 확정판 ‘한 덩이로 도는 불결’ 포함
fire-batch-3/big-smoke | 원본 불길 · 확정 연기 | 확정판 ‘세 번 솟는 연기’ 포함
fire-batch-3/big-plume-smoke | 원본 불길 · 확정 불결, 확정 연기 | 확정판 ‘한 덩이로 도는 불결’, 확정판 ‘세 번 솟는 연기’ 포함
jet-tip/tip-tongues | 원본 끝의 불 · 확정 불끝 | 확정판 ‘크고 작은 불끝’ 포함
jet-tip/tip-smoke | 원본 끝의 불 · 확정 연기 | 확정판 ‘되말리는 매연’ 포함
jet-tip/tip-both | 원본 끝의 불 · 확정 불끝, 확정 연기 | 확정판 ‘크고 작은 불끝과 되말리는 매연’ 포함
bolt-batch-1/zap-smoke | 원본 번개 · 확정 연기 | 확정판 ‘풀리는 잔연’ 포함
bolt-batch-1/charge-smoke | 원본 번개 · 확정 연기 | 확정판 ‘맴도는 잔연’ 포함
bolt-batch-1-lit/zap-smoke | 원본 번개 · 확정 연기 | 확정판 ‘풀리는 잔연’ 포함
bolt-batch-1-lit/charge-smoke | 원본 번개 · 확정 연기 | 확정판 ‘맴도는 잔연’ 포함
charge-bolts/charge-smoke | 원본 번개 · 확정 연기 | 확정판 ‘맴도는 잔연’ 포함
bolt-batch-2/charge-bolt | 원본 잔전류 · 확정 줄기 | 확정판 ‘빛을 두른 채 뻗는 번개’ 포함
bolt-batch-2/charge-smoke | 원본 잔전류 · 확정 연기 | 확정판 ‘맴도는 잔연’ 포함
bolt-batch-2/charge-both | 원본 잔전류 · 확정 줄기, 확정 연기 | 확정판 ‘맴도는 잔연’, 확정판 ‘빛을 두른 채 뻗는 번개’ 포함
bolt-batch-2/thunder-bolt | 원본 잔전류 · 확정 줄기 | 확정판 ‘빛을 두른 채 내리친 번개’ 포함
bolt-batch-2/pulse-smoke | 원본 전류 · 확정 연기 | 확정판 ‘꺼진 장치의 연기’ 포함
ice-batch-2/lance | 확정된 잔상 | 확정판 ‘갈래로 찢겨 흐르는 서리’ 포함
ice-batch-2/chips | 확정된 부스러기 | 확정판 ‘모서리가 남은 얼음 부스러기’ 포함
ice-batch-2/cuts | 확정된 조각 | 확정판 ‘그늘진 단면으로 갈라지는 조각’ 포함
water-batch-1/both | 확정된 파도 몸통 | 확정판 ‘속이 파여 말리는 파도’ 포함
wind-batch-1/twister | 흙먼지 검토판 | 검토판 ‘발치에 쓸려 도는 흙먼지’ 포함
wind-batch-1/snow | 확정된 눈안개 | 확정판 ‘바람에 감겨 흐르는 눈안개’ 포함
earth-batch-1/slam | 확정된 먼지와 균열 | 확정판 ‘달려 나가는 먼지’, 확정판 ‘한가운데서 갈라지는 지면’ 포함
earth-batch-1/landed | 확정된 먼지 | 확정판 ‘발밑에서 밀려난 먼지’ 포함
earth-batch-1/blast | 확정된 먼지 | 확정판 ‘솟는 흙먼지’, 확정판 ‘떨어진 자리마다 이는 흙먼지’ 포함
earth-batch-1/pierced | 확정된 먼지 | 확정판 ‘뚫고 나온 흙먼지’ 포함
earth-batch-1/rift | 확정된 먼지 | 확정판 ‘갈라진 틈의 먼지’ 포함
second-batch-1/blast | 확정된 먼지 | 확정판 ‘솟는 흙먼지’, 확정판 ‘떨어진 자리마다 이는 흙먼지’ 포함
`;

test('the left side is called the original, and what is in use, only where its files are the original',()=>{
  const said=[];
  for(const {page,name,effect,work} of all){
    const files=['smoke','whole'].map(kind=>[kind,work(name,kind,17,'original')]),words=standing(files[1][1]);
    for(const [kind,document] of files)assert.equal(leftName(effect,kind)==='원본',!versions(document).length,page+'/'+name+' '+kind);
    assert.equal(words==='지금 쓰이는 그림'&&leftName(effect,'whole')==='원본',files.every(([,document])=>!versions(document).length),page+'/'+name);
    if(leftName(effect,'whole')==='원본')continue;
    // Confirmed or under review is what the lists of the studio say.
    for(const [,document] of files)for(const cue of document.cues)if(cue.options.edition){
      const confirmed=editionsFor(cue.effect).some(e=>e.id===cue.options.edition);
      assert.ok(confirmed||draftsFor(cue.effect).some(e=>e.id===cue.options.edition));
      assert.ok(words.includes(confirmed?'확정판':'검토판'),page+'/'+name);
    }
    said.push([page+'/'+name,leftName(effect,'whole'),words].join(' | '));
  }
  assert.deepEqual(said,lefts.trim().split('\n'));
});

test('no two files that hold different pictures are offered under one name',()=>{
  const known=new Map(),content=document=>{const {id,name,...rest}=JSON.parse(serializeGuidedDocument(document));return JSON.stringify(rest);};
  for(const {page,name,pairs,effect,work,file} of all)for(const seed of [17,34]){
    const forms=['smoke','whole'].flatMap(kind=>['original','candidate'].map(form=>[kind,form]));
    // A page with files of two layers has one for each choice of the two versions.
    const both=typeof pairs==='function'?(effect.fire||page==='bolt-batch-2')&&Object.keys(pairs(name)):pairs&&(page==='ice-batch-1'||(page==='fire-batch'?effect.whole:['fire-batch-3','jet-tip','bolt-batch-1','bolt-batch-1-lit','charge-bolts'].includes(page)?effect.beside:effect.smoke))&&Object.keys(pairs);
    for(const form of both||[])forms.push(['pair',form]);
    for(const [kind,form] of forms){
      const called=file(name,kind,seed,form),document=work(name,kind,seed,form),held=content(document);
      assert.match(called,/^[a-z0-9-]+-seed\d+\.guided\.json$/);
      assert.ok(called.endsWith('-seed'+seed+'.guided.json'));
      if(known.has(called))assert.equal(known.get(called)[0],held,called+' '+page+'/'+name+' and '+known.get(called)[1]);
      else known.set(called,[held,page+'/'+name]);
      if(kind!=='pair'&&form==='original')assert.equal(/-original-(smoke|whole)-seed/.test(called),!versions(document).length,called);
    }
  }
  assert.ok(known.size>200,known.size);
  const {file}=pages['smoke-batch-5'];
  for(const kind of ['smoke','whole'])assert.deepEqual(['summon','summon-first'].map(name=>file(name,kind,34,'original')),['ringed-smoke-original-'+kind+'-seed34.guided.json','ringed-smoke-first-'+kind+'-seed34.guided.json']);
  assert.equal(pages['fire-batch-2'].file('big-smoke','whole',11,'original'),'original-with-stacked-smoke-whole-seed11.guided.json');
});

test('the big explosion with the new smoke is not called the original, and the file of both originals is',()=>{
  const {effects,work,pairs}=pages['fire-batch-2'],of=(kind,form)=>work('big-smoke',kind,11,form),chosen=document=>Object.fromEntries(document.cues.filter(c=>c.options.edition).map(c=>[c.effect.split('-').at(-1),c.options.edition]));
  assert.deepEqual([['whole','original'],['whole','candidate'],['pair','none'],['pair','fire'],['pair','smoke'],['pair','both']].map(([kind,form])=>chosen(of(kind,form))),
    [{smoke:'stacked-smoke'},{plume:'rolling-fire',smoke:'stacked-smoke'},{},{plume:'rolling-fire'},{smoke:'stacked-smoke'},{plume:'rolling-fire',smoke:'stacked-smoke'}]);
  assert.equal(leftName(effects['big-smoke'],'whole'),'원본 불결 · 확정 연기');
  assert.equal(pairs.none,'둘 다 원본');
  // The layer alone is the fire, and that one is the original.
  assert.equal(leftName(effects['big-smoke'],'smoke'),'원본');
  assert.deepEqual(chosen(of('smoke','original')),{});
});

test('a trace of smoke and an empty frame are not the same',()=>{
  const {drawing}=pages['smoke-batch-5'];
  for(const seed of [9,34,2,17,53,75,77])for(const [name,form] of [['summon','original'],['summon-first','original'],['summon','candidate']]){
    const smoke=drawing(name,'smoke',seed,form);
    let f=smoke.read(124);
    const cells=area(f,1),amount=mass(f).toFixed(1),words=faint(f),dense=area(f,40);
    assert.ok(cells>0&&words.includes('색이 있는 칸 '+cells+'개, 모두 더해 '+amount+'칸의 양')&&!words.includes('걷혔'),seed+' '+words);
    assert.equal(words.includes('짙은 칸 없음'),!dense);
    // The version of now is down to a trace. The two others are not.
    assert.equal(!dense,form==='candidate',seed+' '+name+' '+form);
    f=smoke.read(125);
    assert.equal(mass(f),0);
    assert.match(faint(f),/^색이 있는 칸이 없습니다/);
  }
  // One cell of the least there is still counts, and light alone is no smoke.
  const f={w:2,h:1,color:new Uint32Array([0,0]),light:new Uint32Array([0xffffffff,0])};
  assert.match(faint(f),/^색이 있는 칸이 없습니다/);
  f.color[1]=0x01000000;
  assert.match(faint(f),/^아주 옅습니다 .* 색이 있는 칸 1개/);
  f.color[1]=0xff000000;
  assert.match(faint(f),/^조금만 보입니다 · 짙은 칸 1개/);
});

test('every page takes these words, and none has some of its own',()=>{
  for(const page of Object.keys(pages)){
    const html=readFileSync(new URL('../tools/'+page+'/compare.html',import.meta.url),'utf8'),code=readFileSync(new URL('../tools/'+page+'/compare.js',import.meta.url),'utf8');
    if(page==='impact-smoke')assert.ok(!all.some(e=>e.page===page&&leftName(e.effect,'whole')!=='원본'));
    else assert.match(html,/<b id="base">원본<\/b> <span id="based">지금 쓰이는 그림<\/span>/,page);
    assert.match(code,/work:(impact|fire|bolt|ice|water|wind|earth|magic|energy|second)Document,save:/,page);
    assert.ok(!/다 걷혔|다 사라졌|다 꺼졌/.test(code),page);
  }
  assert.equal(fileName({edition:'new'},'whole',3,'original'),'new-original-whole-seed3.guided.json');
});
