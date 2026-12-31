import {Worker} from 'node:worker_threads';

// Keep simulation, PNG encoding and the largest user-selected effects off
// the relay heartbeat. This worker only receives checked local documents.
export function runCombat(input){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./combat-worker.mjs',import.meta.url),{
      workerData:input,execArgv:[],resourceLimits:{maxOldGenerationSizeMb:256}
    });
    const timer=setTimeout(()=>finish(Error('전투 렌더 시간이 초과됐습니다. count를 줄이세요.')),15000);
    function finish(error,value){
      clearTimeout(timer);
      worker.terminate();
      if(error)reject(error);else resolve(value);
    }
    worker.once('error',()=>finish(Error('전투 렌더러를 시작하거나 실행할 수 없습니다.')));
    worker.once('exit',()=>{clearTimeout(timer);reject(Error('전투 렌더가 중단됐습니다.'));});
    worker.once('message',({error,data,png,animation})=>error?finish(Error(error)):
      finish(null,{data,png:Buffer.from(png),animation:Buffer.from(animation)}));
  });
}
