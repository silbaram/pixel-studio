import {availableParallelism} from 'node:os';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {materialSources} from '../src/effects/material-parts/index.js';
import {scanSource} from './material-quality/scan.mjs';
import {contributions} from './material-quality/contribution.mjs';
import {previews} from './material-quality/previews.mjs';
import {classify,verifyOriginal,writeReport} from './material-quality/report.mjs';

if (!isMainThread) {
  for (const i of workerData) parentPort.postMessage(await scanSource(materialSources[i]));
} else {
  const out = new URL('../artifacts/material-quality/',import.meta.url);
  mkdirSync(out,{recursive:true});
  const results = new Map();
  const count = Math.min(4,availableParallelism());
  const groups = Array.from({length:count},()=>[]);
  materialSources.forEach((_,i)=>groups[i%count].push(i));
  await Promise.all(groups.map(group=>new Promise((resolve,reject)=>{
    const worker = new Worker(new URL(import.meta.url),{workerData:group});
    worker.on('message',result=>{
      results.set(result.id,result);
      if (results.size%25===0) console.log('Original',results.size,'/',materialSources.length);
    });
    worker.on('error',reject);
    worker.on('exit',code=>code?reject(Error('Quality scan exited '+code)):resolve());
  })));
  if (results.size!==materialSources.length) throw Error('Incomplete source scan');
  const ordered = materialSources.map(source=>results.get(source.id));
  const baseline = readFileSync(new URL('../docs/archive/quality/Original.csv',import.meta.url),'utf8');
  verifyOriginal(ordered.flatMap(source=>source.rows),baseline);
  writeFileSync(new URL('measurements.json',out),JSON.stringify(ordered)+'\n');
  console.log('Original',ordered.length,'sources,',ordered.flatMap(r=>r.rows).length,'materials');
  const pilot = contributions();
  const rows = classify(ordered,pilot);
  writeFileSync(new URL('contributions.json',out),JSON.stringify(pilot)+'\n');
  writeReport(out,rows,previews(rows));
}
