// Reconstruct the assigned clips and their actual display hashes before counting.
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {prepare} from './trial-frames.js';
import {report} from './trial-plan.js';

function count(map,key){map[key]=(map[key]??0)+1}

export async function collect(files){
  const result={participants:[],excluded:{review:0,exposed:0},held:[],first:{},pairs:{},repeatClips:[]};
  const hashes=new Map(),exposures=new Map();
  async function verify(clip,mode,image){
    const key=[clip.material,clip.shape,clip.version,clip.seed,mode].join('/');
    if(!hashes.has(key))hashes.set(key,(await prepare(clip,mode)).id);
    if(hashes.get(key)!==image)throw Error('표시 영상 불일치 · '+key);
  }
  for(const file of files){
    const {revision,profile,trials,replays}=file;
    const current={loops:0,resumes:0};
    const rebuilt=report({revision,profile,current,responses:trials.map(t=>t.response),replays});
    if(!isDeepStrictEqual(rebuilt,file))throw Error('배정 또는 집계가 원응답과 다릅니다.');
    for(const t of rebuilt.trials)for(const c of t.clips)await verify(c,'mono',c.image);
    for(const r of replays)await verify(rebuilt.trials[r.number-1].clips[0],r.mode,r.image);
    const {cohort,participant,summary}=rebuilt;
    if(cohort!=='first'){result.excluded[cohort]++;continue}
    if(result.participants.includes(participant))throw Error('중복 배정 순번 · '+participant);
    result.participants.push(participant);
    for(const c of summary.first){
      const key=[c.material,c.shape,c.version].join('/');
      const row=result.first[key]??={match:0,other:0,unknown:0,answers:{}};
      row[c.outcome]++;
      count(row.answers,c.answer);
      if(!exposures.has(c.image))exposures.set(c.image,[]);
      exposures.get(c.image).push({participant,key,seed:c.seed});
    }
    if(summary.pairStatus==='hold'){
      result.held.push(participant);
      continue;
    }
    for(const pair of summary.comparisons){
      const key=[pair.material,pair.shape,pair.followup?'inner':'primary'].join('/');
      const row=result.pairs[key]??={detected:{},ratings:{}};
      count(row.detected,pair.answer);
      for(const [axis,answer] of Object.entries(pair.ratings))count(row.ratings[axis]??={},answer);
    }
  }
  result.repeatClips=[...exposures.values()].filter(list=>list.length>1);
  result.participants.sort();
  result.held.sort();
  return result;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const paths=process.argv.slice(2);
  if(!paths.length)throw Error('저장한 5-4 결과 JSON 파일 경로를 지정하세요.');
  const files=await Promise.all(paths.map(async p=>JSON.parse(await readFile(p,'utf8'))));
  console.log(JSON.stringify(await collect(files),null,2));
}
