import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {createProject, buildAtlas} from '../src/core/index.js';
import {buildExportPackage} from '../studio/export/export-package.js';
import {encodePNG} from './png.mjs';
import {protectInputs, writeBundle} from './render-output.mjs';

const {values:args} = parseArgs({options:{
  project:{type:'string'}, preset:{type:'string',default:'electric-impact'},
  out:{type:'string',default:'artifacts/event-kit'}, 'trust-source':{type:'boolean'}
}});
if (args.project!==undefined && !args['trust-source'])
  throw Error('Review executable source before using --project with --trust-source');
const project = args.project===undefined ? createProject(args.preset) : JSON.parse(await readFile(args.project,'utf8'));
const out = resolve(args.out);
const checkOutput = await protectInputs(args.project===undefined ? [] : [args.project]);
const reports = await writeBundle(out, async stage => {
  const {entries,summary} = await buildExportPackage(project,{
    kind:'event-kit',columns:null,padding:2,client:{atlas:buildAtlas},
    pngEncoder:atlas=>encodePNG(atlas.width,atlas.height,atlas.rgba)
  });
  for (const [name,contents] of Object.entries(entries)) {
    const path = join(stage,name);
    await mkdir(dirname(path),{recursive:true});
    await writeFile(path,contents);
  }
  return summary.reports.filter(report=>report.pass==='composite');
},checkOutput);
console.log(JSON.stringify({
  out, roles:reports.map(report=>report.role),
  clipped:Object.fromEntries(reports.map(report=>[report.role,report.clippedFrames]))
},null,2));
