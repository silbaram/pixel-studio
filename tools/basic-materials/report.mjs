// Writes the correspondence between the earlier list of materials and the one list as a table, and prints the counts.
// node tools/basic-materials/report.mjs <out.csv>
import {writeFileSync} from 'node:fs';
import {correspondence,counts} from './correspondence.js';

const cell=value=>/[",\n]/.test(value)?'"'+value.replaceAll('"','""')+'"':value;
const table=[['이전 카드','이전 구분','ID','통합 목록의 카드','카드 ID','그 안의 모양'],
  ...correspondence.map(r=>[r.name,r.source,r.ids.join(' '),r.cards.join(' / '),r.cardIds.join(' '),r.shapes])];
if(process.argv[2])writeFileSync(process.argv[2],'\ufeff'+table.map(row=>row.map(cell).join(',')).join('\n')+'\n');
console.log(JSON.stringify(counts,null,1));
