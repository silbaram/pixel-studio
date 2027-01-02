import {composite,scaleStage,sceneFigure} from './field.js';
import {parseGuidedDocument,guidedEffect} from '../../src/core/guided-authoring.js';
import {guidedCueWindows} from '../../src/core/stage-routes.js';
import {groundKind} from '../../src/core/stage-view.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {readEditableArchive,readEditableSource,isZipFile} from '../export/editable-source.js';
import {sceneExample} from '../easy/scene-model.js';
import {listSkills,skillPrefix} from '../easy/skill-library.js';
import {composeMaterials,materialRows,materialSets} from '../easy/material-model.js';
import {prepareStage,createStagePlayer,readStageLink,castSequence} from './stage-playback.js';
import {practiceTargets,separation} from '../../src/core/flight-pattern.js';
import {trialTargets} from './target-tracking.js';
import {fireExample} from './fire-example.js';
import {elementExample} from './element-example.js';

const $=id=>document.querySelector('#'+id);

function practiceExample(type){
  if(type.startsWith('element-'))return elementExample(type.slice(8));
  if(type==='fire-enhanced')return fireExample();
  const doc=sceneExample(type);
  if(type!=='projectile')return doc;
  const mode={type:'new',id:'practice-fireball',name:materialSets[0].name};
  const example=composeMaterials(doc,mode,materialRows(doc,mode)).document;
  for(const cue of example.cues)if(cue.attachment==='follow'){
    cue.cycle??=cue.duration;
    cue.untilEnd=true;
  }
  return example;
}

function forecast(doc,run,caption='표적에 사용 시'){
  const end=run.events.at(-1);
  const labels={hit:'명중',expired:'빗나감',cancelled:'중간 취소'};
  const starts=[];
  for(const cue of doc.cues){
    if(!cue.enabled||!['contact','end'].includes(cue.trigger))continue;
    const span=guidedCueWindows(cue,run.events).next().value;
    if(!span||span.start>=span.end)continue;
    starts.push({time:span.start,label:guidedEffect(doc,cue.effect).label});
  }
  starts.sort((a,b)=>a.time-b.time);
  const text=starts.map(({time,label})=>label+' '+time.toFixed(2)+'초').join('  /  ');
  const skip=run.contact?'':'명중 효과 없음';
  const late=doc.cues.some(c=>c.enabled&&c.trigger==='shot'&&c.attachment==='follow'&&c.delay>=end.at);
  const summary=[skip,text,late?'이동 효과가 시작하기 전에 비행이 끝납니다. 거리를 늘리거나 속도를 낮추세요.':''].filter(Boolean).join(' · ');
  $('flight-cues').hidden=!summary;
  $('flight-cues').textContent=summary?'발사 기준 · '+summary:'';
  const short=doc.cues.some(c=>c.enabled&&c.trigger==='shot'&&c.attachment==='follow'&&!c.untilEnd&&c.delay+c.duration<end.at-1e-9);
  $('flight-time').textContent=caption+' '+labels[end.event.reason]+' 예상 '+end.at.toFixed(2)+'초'+
    (short?' · 일부 레이어가 먼저 끝납니다. 스킬 제작에서 종료까지 반복을 선택하세요.':'');
}

export function bindStageController({ctx,origin,target,radius,onHit,wake,onReset}){
  const field=ctx.canvas,skill=$('skill'),option=$('stage-skill'),file=$('stage-file');
  const name=$('stage-name'),status=$('stage-status'),events=$('stage-events');
  const size=$('stage-scale'),example=$('stage-example'),depth=$('stage-depth');
  const distance=$('flight-distance'),speed=$('flight-speed'),outcome=$('flight-result');
  const initialX=target.x;
  const count=$('target-count'),moving=$('target-moving');
  const test=$('track-case'),delay=$('track-delay'),smooth=$('track-smooth');
  let trial=null,started=null,ended=null;
  // The field draws its targets before compositing the asynchronous VFX
  // frame. Present a trial's flashes and score with the frame that hit.
  const reactions=[];
  function present(count){
    const now=performance.now();
    for(const index of reactions.splice(0,count))onHit(now,index);
  }
  function targets(now){
    if($('flight-settings').hidden)return [target];
    if(!trial)return practiceTargets(target,Number(count.value),moving.checked,now/1000);
    // Leave the targets where the last run ended, so its outcome stays readable.
    const t=started===null?0:Math.max(0,((ended??now)-started)/1000);
    return trialTargets(target,Number(count.value),moving.checked,t,trial.mode,trial.distance,trial.speed);
  }
  function receipt({at,mode,lost},reason){
    const label=lost?'표시 만료':{hit:'명중',cancelled:'중간 취소',expired:'빗나감'}[reason];
    $('flight-time').textContent='첫 발 결과 · '+label+' · '+at.toFixed(2)+'초'+(mode==='retry'?' · 재수신':'');
  }
  const timing=()=>({speed:Number(speed.value),outcome:outcome.value});
  const renderer=createRenderClient({timeoutMs:5000});
  let stage=null,player=null,createPlayer=null,frame=null,fronts=null,scale=1,epoch=0,reading=0,pending=false,last=0;
  const saved=$('saved-skills');
  const labels={editor:'편집 중인 작업',example:'테스트 예제',file:'가져온 작업 파일',saved:'내 스킬'};
  let primary=null,stageSource='',savedItems=[],selectedItem=null,editorLink=false;
  const active=()=>skill.value==='stage'||skill.value.startsWith('saved:');
  const splits=()=>depth.checked&&!depth.disabled;
  function reset(){
    onReset(active());
    epoch++;renderer.cancel();frame=null;pending=false;last=0;
    events.textContent='준비';
    events.dataset.event='ready';
    const flight=stage&&active()&&!stage.doc.scene;
    $('flight-settings').hidden=!flight;
    started=ended=null;reactions.length=0;
    trial=flight&&test.value!=='off'?{mode:test.value,delay:Number(delay.value),smooth:smooth.checked,
      distance:Number(distance.value),speed:Number(speed.value)}:null;
    $('track-options').hidden=!trial;
    $('track-lag').hidden=['lost','retry','late'].includes(test.value);
    $('track-help').textContent=trial?({
      normal:'같은 동작으로 다시 시험합니다.',dodge:'첫 표적이 비행 중 위로 피합니다.',
      correct:'관측 위치에 6px 오차를 줍니다.',retry:'8프레임 뒤 한 번만 수신합니다.',
      lost:'확인 없이 표시가 만료됩니다.',late:'만료 뒤 도착한 신호는 무시합니다.'
    })[trial.mode]:'';
    target.x=flight?origin.x+radius+Number(distance.value):initialX;
    const advanced=flight&&(trial||moving.checked||count.value!=='1');
    createPlayer=()=>createStagePlayer(stage,{origin,target,radius,onHit:trial?(_,index)=>reactions.push(index):onHit,
      previousVariant:player?.variantNumber,targets:advanced?targets:undefined,
      trial,onReceipt:receipt,onCast:advanced&&!trial?first=>forecast(stage.doc,first,'이번 사용 · 첫 발'):undefined,...(flight?timing():{})});
    if(stage)player=createPlayer();
    if(flight&&(trial||moving.checked)){
      $('flight-time').textContent=trial?'모의 시험 준비':'이동 표적 · 사용 시점에 도착 시간 계산';
      $('flight-cues').textContent='';
      $('flight-cues').hidden=true;
    }else if(flight){
      const now=performance.now(),options={...timing(),targets:advanced?at=>targets(now+at*1000):undefined};
      const run=castSequence(stage,1,origin,targets(now)[0],target,radius,options);
      forecast(stage.doc,run.first);
    }
    wake();
  }
  for(const control of [speed,distance,outcome,count,moving,test,delay,smooth]){
    control.onchange=()=>{
      if(!control.checkValidity())control.value=control.defaultValue;
      reset();
    };
  }
  function describe(){
    const assembled=active();
    if(!editorLink){
      $('return-editor').href=selectedItem?'easy.html?editSkill='+selectedItem.id:'easy.html';
      $('return-editor').textContent=selectedItem?'이 스킬 편집 →':'스킬 제작으로 돌아가기 →';
    }
    $('skills-mode').href=selectedItem?'skills.html?selected='+selectedItem.id:'skills.html';
    $('stage-kind').dataset.source=assembled?stageSource:'single';
    $('stage-kind').textContent=assembled?labels[stageSource]:'단일 효과 테스트';
    name.classList.toggle('user-label',assembled&&stageSource!=='example');
    name.textContent=assembled?stage.doc.name:globalThis.studioLocale?.source(skill.selectedOptions[0])??skill.selectedOptions[0].textContent;
    size.disabled=$('stage-stop').disabled=!assembled;
    // Only the layers with the view of the scene tell what stands in front.
    depth.disabled=!assembled||!stage.recipe.assets.some(({project})=>groundKind(project));
    $('depth-help').hidden=!assembled||!depth.disabled;
    status.textContent=assembled?stage.type.label+' · '+stage.recipe.bindings.length+'개 효과 · '+
      (stage.doc.scene?'클릭한 위치에서 발동':'클릭한 위치로 이동 · 표적에 닿으면 명중'):
      '다시 스킬을 시험하려면 기술 목록에서 열어 둔 스킬을 선택하세요.';
    if(assembled&&stage.doc.flight){
      const f=stage.doc.flight;
      status.textContent+=' · '+({straight:'직선',curve:'곡선',follow:'유도'}[f.path])+' '+f.count+'발 · 연쇄 '+f.links+'회';
    }
    reset();
  }
  function activate(next,source,item=null){
    stage=next;
    player=null;
    $('variant-choice').hidden=!stage.variantCount;
    $('last-variant').hidden=true;
    const variants=$('cast-variant');
    variants.length=1;
    for(let i=1;i<=stage.variantCount;i++)variants.add(new Option('#'+i,String(i)));
    variants.value='0';
    stageSource=source;
    selectedItem=item;
    count.value=String(1+(stage.doc.flight?.links??0));
    skill.value=item?'saved:'+item.id:'stage';
    size.value=stage.type.id==='area'?'0.5':'1';
    scale=Number(size.value);
    example.value='';
    describe();
  }
  // Saved entries never replace the editor/file slot or its return cursor.
  function install(doc,source='file'){
    const next=prepareStage(doc);
    primary={stage:next,source};
    option.textContent=labels[source]+' · '+(doc.name||'이름 없는 조립');
    if(source!=='example'&&doc.name)option.dataset.userSuffix=doc.name;
    else delete option.dataset.userSuffix;
    option.disabled=false;
    activate(next,source);
  }
  function restorePrimary(){
    if(primary)activate(primary.stage,primary.source);
    else{skill.value='ice';selectedItem=null;describe();}
  }
  function chooseSaved(id){
    const item=savedItems.find(entry=>entry.id===id);
    try{
      if(!item)throw Error('저장한 스킬을 찾을 수 없습니다. 내 스킬에서 목록을 확인하세요.');
      activate(prepareStage(item.document),'saved',item);
    }catch(error){restorePrimary();fail(error);}
  }
  skill.onchange=()=>{
    reading++;
    if(skill.value==='stage')restorePrimary();
    else if(skill.value.startsWith('saved:'))chooseSaved(skill.value.slice(6));
    else{selectedItem=null;describe();}
  };
  function refreshSkills(){
    let library;
    try{library=listSkills(localStorage);}
    catch{$('skill-warning').textContent='내 스킬을 불러올 수 없습니다. 브라우저의 사이트 데이터 설정을 확인하세요.';return;}
    $('skill-warning').textContent=library.unreadable?'읽을 수 없는 내 스킬 '+library.unreadable+'개가 있습니다.':'';
    savedItems=library.items;
    saved.replaceChildren(...savedItems.map(item=>new Option(item.document.name,'saved:'+item.id)));
    saved.hidden=!savedItems.length;
    if(selectedItem){
      const current=savedItems.find(item=>item.id===selectedItem.id);
      if(current?.text===selectedItem.text)skill.value='saved:'+current.id;
      else chooseSaved(selectedItem.id);
    }
  }
  window.addEventListener('storage',event=>{
    if(!event.key||event.key.startsWith(skillPrefix))refreshSkills();
  });
  function fail(error){
    if(!stage){$('stage-kind').textContent='불러오기 실패';name.textContent='예제를 선택하거나 작업 파일을 열어 주세요.';}
    status.textContent='조립을 열지 못했습니다. '+error.message;
  }
  async function load(files){
    if(!files?.length)return;
    const revision=++reading;
    try{
      if(files.length!==1)throw Error('구간 작업 JSON 또는 전체 구간 ZIP 하나를 골라 주세요.');
      const file=files[0];
      const archive=isZipFile(file)?await readEditableArchive(file,{suffixes:['.guided.json']}):null;
      if(archive?.isCuePackage)throw Error('단일 시트 ZIP은 아래 지면 효과 교체에서 선택하세요.');
      const text=archive?.text??await readEditableSource(file,'.guided.json');
      if(revision===reading)install(parseGuidedDocument(text));
    }catch(error){if(revision===reading)fail(error);}
  }
  file.onchange=()=>{
    const files=Array.from(file.files);file.value='';
    return load(files);
  };
  document.addEventListener('dragover',event=>{
    if(event.dataTransfer?.types.includes('Files'))event.preventDefault();
  });
  document.addEventListener('drop',event=>{
    if(!event.dataTransfer?.files.length||event.target.id==='sheet')return;
    event.preventDefault();load(event.dataTransfer.files);
  });
  example.onchange=()=>{
    if(!example.value)return;
    reading++;
    try{install(practiceExample(example.value),'example');}
    catch(error){fail(error);}
  };
  size.onchange=()=>{scale=Number(size.value);frame=null;epoch++;renderer.cancel();pending=false;wake();};
  $('stage-stop').onclick=reset;
  $('stage-open').onclick=()=>file.click();
  window.addEventListener('pagehide',()=>{epoch++;renderer.cancel();pending=false;});
  window.addEventListener('pageshow',e=>{if(e.persisted){refreshSkills();wake();}});
  function start(){
    file.disabled=$('stage-open').disabled=example.disabled=false;
    const query=new URLSearchParams(location.search);
    try{
      if(query.has('stage')){
        const token=query.get('stage'),doc=readStageLink(sessionStorage,token);
        install(doc,'editor');
        editorLink=true;
        const layers=doc.scene?.type==='layers';
        const link='easy.html?'+(layers?'layers=1&':'')+'resume='+encodeURIComponent(token);
        $('return-editor').href=$(layers?'layer-mode':'skill-mode').href=link;
        if(layers)$('return-editor').textContent='VFX 제작으로 돌아가기 →';
      }else{
        const requested=query.get('example')||'projectile';
        const id=requested==='fire-original'?'fire-enhanced':requested;
        if(id==='fire-enhanced'){
          speed.value='200';
          distance.value=query.get('distance')==='60'?'60':'360';
        }
        install(practiceExample(id),'example');
      }
    }catch(error){fail(error);}
    refreshSkills();
    if(query.has('savedSkill'))chooseSaved(query.get('savedSkill'));
  }
  // Every simulated use meets the same target motion. Start over, and carry an
  // aim at a target along to where that target starts. The render worker stays
  // warm: unlike a full reset, a repeat must not lose the first frames.
  function rewind(x,y,now){
    const before=targets(now),index=before.findIndex(p=>separation(p,{x,y})<=radius);
    present(reactions.length);onReset(true);
    epoch++;frame=null;pending=false;last=0;
    started=ended=null;player=createPlayer();
    if(index<0)return {x,y};
    const start=targets(now)[index];
    return {x:x+start.x-before[index].x,y:y+start.y-before[index].y};
  }
  function cast(x,y,now){
    try{
      if(!player)return false;
      if(trial&&started!==null)({x,y}=rewind(x,y,now));
      if(!player.playing){frame=null;last=0;}
      if(trial)started=now;
      if(!player.cast({x,y},now,Number($('cast-variant').value))){
        if(!player.playing)started=null;
        return false;
      }
      if(trial)$('flight-time').textContent='첫 발 확인 대기';
      if(stage.variantCount){
        $('last-variant').textContent='#'+player.variantNumber;
        $('last-variant').hidden=false;
      }
      return true;
    }catch(error){if(!player?.playing)started=null;events.textContent=error.message;return false;}
  }
  function draw(now,people){
    if(!player?.playing)return false;
    let state;
    try{state=player.advance(now);}
    catch(error){reset();status.textContent=error.message;return false;}
    const event=player.last;
    if(event){
      const flight=!stage.doc.scene;
      const expired=trial?.mode==='lost'||trial?.mode==='late'?'표시 만료':'빗나감';
      const text={shot:flight?'발사':'시작',move:'이동',contact:flight?'명중':'발동',
        end:event.reason==='expired'?expired:event.reason==='cancelled'?'중간 취소':event.reason==='hit'?'명중 · 종료':'종료'};
      events.dataset.event=event.type;
      events.textContent=text[event.type]+(player.playing?' · 재생 '+player.count:' · 재생 완료');
    }
    if(!player.playing){
      if(trial){present(reactions.length);ended=now;wake();}
      frame=null;epoch++;pending=false;return false;
    }
    if(!pending&&(!last||now-last>=1000/60)){
      last=now;
      const version=epoch,hitCount=reactions.length;
      pending=true;
      const {bodies,trails,impacts}=state;
      scaleStage(state,scale);
      const options={width:field.width/scale,height:field.height/scale};
      if(splits())options.figures=people.map(p=>sceneFigure(p,scale));
      renderer.renderLive({bodies,trails,impacts},stage.recipe,options)
        .then(result=>{
          if(epoch!==version)return;
          ({frame,fronts}=result);
          if(hitCount)present(hitCount);
        })
        .catch(error=>{if(epoch===version){reset();status.textContent='조립 재생 실패 · '+error.message;}})
        .finally(()=>{if(epoch===version)pending=false;});
    }
    if(frame)composite(ctx,frame,splits()?fronts:null,people);
    return true;
  }
  return {start,cast,draw,targets,get moving(){return !trial&&!$('flight-settings').hidden&&moving.checked;},get active(){return active();}};
}
