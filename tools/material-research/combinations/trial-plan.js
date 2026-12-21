import {Rng} from '../../../upstream/src/core/math.js';
import {materials,shapes,descriptor,fps} from './forms.js';
import {studyShape} from './contrasts.js';

export const revision='material-review-v6';
export const firstCount=12;
export const display={w:176,h:144,fps,gap:6,background:'#161616',mode:'mono',light:false,scale:1};
export const groups=[
  ['fire','ice'],['electric','smoke'],
  ['fire','electric'],['ice','smoke'],
  ['fire','smoke'],['ice','electric']
];
export const answers=Object.keys(materials);
export const choices=['left','right','tie','unsure'];
const types=['same','different','unsure'];
const count=n=>Number.isSafeInteger(n)&&n>=0;
const requireValue=(value,what)=>{if(!value)throw Error('Invalid study '+what)};

export function cohort({role,prior}){
  requireValue(['maker','external'].includes(role)&&['yes','no','unsure'].includes(prior),'profile');
  return role==='maker'?'review':prior==='no'?'first':'exposed';
}

function shuffle(values,rng){
  const list=values.slice();
  for(let i=list.length-1;i>0;i--){
    const j=rng.int(0,i);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

export function schedule(profile){
  cohort(profile);
  const {slot,orderSeed}=profile;
  requireValue(count(slot)&&slot>=1&&slot<=groups.length&&count(orderSeed)&&orderSeed<=0xffffffff,'assignment');
  const rng=new Rng(orderSeed),group=Math.floor((slot-1)/2);
  const seed=[53,5,79][group];
  const clip=(material,shape,version='base')=>({material,shape,version,seed,frames:descriptor(shape,material).frames});
  const first=[];
  for(const material of answers)for(const shape of Object.keys(shapes)){
    const changed=studyShape(material)===shape&&groups[slot-1].includes(material);
    first.push({kind:'first',clips:[clip(material,shape,changed?'primary':'base')]});
  }
  // Independently counterbalance the position of the unmodified clip.
  const pair=(kind,a,b,flip)=>({kind,clips:flip?[b,a]:[a,b]});
  const pairs=answers.map((m,i)=>{
    const s=studyShape(m);
    return pair('compare',clip(m,s),clip(m,s,'primary'),(i+group+slot)%2===0);
  });
  const same=clip('smoke','burst');
  pairs.push(pair('same',same,same,false));
  pairs.push(pair('check',clip('electric','trail'),clip('fire','trail'),slot%2===0));
  const inner=pair('followup',clip('fire','trail'),clip('fire','trail','inner'),slot%2===0);
  return {main:[...shuffle(first,rng),...shuffle(pairs,rng)],inner};
}

export function itinerary(plan,responses){
  const fire=plan.main.findIndex(t=>t.kind==='compare'&&t.clips[0].material==='fire');
  return responses[fire]?.answer==='different'?[...plan.main,plan.inner]:plan.main;
}

export function questions(trial){
  return trial.clips[0].shape==='trail'?['natural','direction']:['natural','position','timing'];
}

export function validateResponse(trial,row){
  const first=trial.kind==='first';
  requireValue(row&&(first?[...answers,'unsure']:types).includes(row.answer),'answer');
  requireValue(count(row.loops)&&row.loops>0&&count(row.resumes),'viewing');
  requireValue(Array.isArray(row.images)&&row.images.length===trial.clips.length&&
    row.images.every(id=>typeof id==='string'&&/^[0-9a-f]{64}$/.test(id)),'images');
  if(!first)requireValue((row.images[0]===row.images[1])===(trial.kind==='same'),'pair');
  const fields=row.answer==='different'?questions(trial):[];
  for(const key of ['natural','direction','position','timing']){
    requireValue(fields.includes(key)?choices.includes(row[key]):row[key]===undefined,'rating');
  }
  requireValue(typeof row.note==='string'&&row.note.length<=160&&(!row.note||fields.length),'note');
}

export function validateSession(state){
  requireValue(state?.revision===revision&&Array.isArray(state.responses),'session');
  const plan=schedule(state.profile);
  const list=itinerary(plan,state.responses);
  requireValue(state.responses.length<=list.length,'length');
  state.responses.forEach((row,i)=>validateResponse(list[i],row));
  requireValue(count(state.current?.loops)&&count(state.current?.resumes),'progress');
  requireValue(Array.isArray(state.replays)&&(!state.replays.length||list.length===state.responses.length),'replays');
  for(const entry of state.replays){
    requireValue(Number.isInteger(entry.number)&&entry.number>=1&&entry.number<=firstCount&&
      ['mono','color','light'].includes(entry.mode)&&/^[0-9a-f]{64}$/.test(entry.image)&&Array.isArray(entry.observations),'replay');
    const n=entry.number-1;
    if(entry.mode==='mono')requireValue(entry.image===state.responses[n].images[0],'replay image');
    for(const {answer,still,loops} of entry.observations){
      requireValue([...answers,'unsure'].includes(answer)&&count(loops)&&
        (still===null||count(still)&&still<list[n].clips[0].frames),'observation');
    }
  }
  return list;
}

function normalized(trial,response,key){
  const side=response[key];
  if(!['left','right'].includes(side))return side;
  return trial.clips[side==='left'?0:1].version;
}

// Keep raw answers for both controls. A failed control affects interpretation
// of the pairs only, never the twelve independent identification answers.
export function report(state){
  const list=validateSession(state);
  requireValue(list.length===state.responses.length,'incomplete session');
  const {profile,responses}=state,group=cohort(profile);
  const seen=new Map();
  const trials=list.map((trial,i)=>{
    const response=responses[i];
    const clips=trial.clips.map((c,j)=>{
      const image=response.images[j],prior=seen.get(image)??0;
      return {...c,image,previousPlays:prior};
    });
    // Simultaneous copies in the identical pair count as one presentation.
    for(const c of clips)seen.set(c.image,c.previousPlays+response.loops);
    return {number:i+1,kind:trial.kind,clips,response};
  });
  const same=trials.find(t=>t.kind==='same').response.answer;
  const check=trials.find(t=>t.kind==='check').response.answer;
  const usable=same==='same'&&check==='different';
  const first=trials.slice(0,firstCount).map(({clips:[c],response:{answer}})=>({
    ...c,answer,outcome:answer==='unsure'?'unknown':answer===c.material?'match':'other'
  }));
  const comparisons=trials.filter(t=>['compare','followup'].includes(t.kind)).map(t=>{
    const {answer}=t.response;
    const ratings={};
    if(usable&&answer==='different')for(const key of questions(t))ratings[key]=normalized(t,t.response,key);
    return {number:t.number,material:t.clips[0].material,shape:t.clips[0].shape,followup:t.kind==='followup',answer,ratings};
  });
  return {revision,cohort:group,participant:group==='first'?profile.slot:null,profile,display,trials,replays:state.replays,
    summary:{first,controls:{same,check},pairStatus:usable?'usable':'hold',comparisons}};
}
