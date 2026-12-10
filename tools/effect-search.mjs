import {PRESETS} from '../src/effects/presets.js';
import {editableEffectControls} from '../src/core/effect-controls.js';
import {particleCompositionExamples} from '../src/effects/particle-compositions.js';
import {particleEditOptionSpecs} from '../src/effects/particle-lab.js';

const normalize = text => text.normalize('NFKC').toLowerCase().trim();
const words = text => normalize(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

export function searchEffects(query) {
  const terms = [...new Set(words(query))];
  const phrase = terms.join('');
  const entries = [
    ...PRESETS.map(p => ({kind:'preset',id:p.id,name:p.name,description:p.description,
      category:p.category,keywords:p.keywords,editScope:'project',editable:editableEffectControls(p).map(c=>c.key)})),
    ...particleCompositionExamples.map(p => ({kind:'particle',id:p.id,name:p.label,description:p.description,
      editScope:'emitter',editable:particleEditOptionSpecs.map(c=>c.key)}))
  ];
  const matches = [];
  for (const entry of entries) {
    const names = [entry.id, entry.name].map(s=>words(s).join(''));
    const fields = [entry.id,entry.name,entry.description,entry.category??'',entry.keywords??''];
    const tokens = fields.flatMap(words);
    const compactKorean = fields.map(s=>normalize(s).replaceAll(' ',''));
    const matchesTerm = term => tokens.some(word=>word.startsWith(term)) || names.includes(term) ||
      (/^[가-힣]+$/.test(term) && compactKorean.some(field=>field.includes(term)));
    const matchedTerms = terms.filter(matchesTerm);
    if (query.trim() && !matchedTerms.length) continue;
    const rank = names.includes(phrase) ? 0 : names.some(name=>name.includes(phrase)) ? 1 : 2;
    const command = ['node','tools/render.mjs',entry.kind==='preset'?'--preset':'--effect',entry.id];
    matches.push({rank,result:{...entry,matchedTerms,next:{
      describe:[...command,'--describe'],
      compare:[...command,'--compare','--edits','-'],
      scan:[...command,'--compare','--scan','--edits','-'],
      render:[...command,'--edits','-']
    }}});
  }
  matches.sort((a,b)=>b.result.matchedTerms.length-a.result.matchedTerms.length ||
    a.rank-b.rank || a.result.id.localeCompare(b.result.id,'en'));
  const full = matches.filter(match=>match.result.matchedTerms.length===terms.length);
  const results = (full.length ? full : matches).map(match=>match.result);
  let matchMode = 'none';
  if (results.length) matchMode = !terms.length ? 'list' : full.length ? 'all' : 'partial';
  return {schema:'vfx-studio/search@1',query,matchMode,results};
}
