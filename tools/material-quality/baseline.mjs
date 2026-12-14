// Build a reference for offline pixel checks without exposing another
// practice skill or version switch in the Studio.
export function withoutAdjustments(example){
  const doc=structuredClone(example);
  doc.id=doc.id.replace(/-enhanced$/,'')+'-original';
  doc.name+=' · 원본';
  for(const cue of doc.cues)delete cue.options.quality;
  return doc;
}
