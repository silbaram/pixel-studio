// Common renderer parameters and any extra controls declared by the effect.
export const rendererControls = Object.freeze([
  {key:'intensity',label:'발광 강도',unit:'×',min:0,max:3,step:.05,default:1},
  {key:'scale',label:'크기',unit:'×',min:.1,max:3,step:.05,default:1},
  {key:'angle',label:'회전 각도',unit:'°',min:-36000,max:36000,step:1,default:0}
].map(Object.freeze));

export function editableEffectControls(project) {
  return [...rendererControls,...(project.effectControls??[])];
}

// Code projects may expose a small set of named, numeric source parameters.
export function validateEffectControls(project) {
  const specs = project.effectControls;
  if (specs === undefined) return;
  if (!Array.isArray(specs) || specs.length > 24) throw Error('Expected at most 24 effect controls');
  const keys = new Set(['prototype', ...rendererControls.map(spec=>spec.key)]);
  for (const spec of specs) {
    if (!spec || typeof spec.key !== 'string' || !/^[a-z][a-zA-Z0-9_]{0,39}$/.test(spec.key) ||
        keys.has(spec.key) || spec.key in Object.prototype) throw Error('Invalid or duplicate effect control key');
    keys.add(spec.key);
    if (typeof spec.label !== 'string' || !spec.label.length || spec.label.length > 80 ||
        typeof spec.unit !== 'string' || spec.unit.length > 12) throw Error('Invalid effect control label or unit');
    const {min,max,step} = spec;
    if (![min,max,step,spec.default].every(Number.isFinite) || min >= max || step <= 0 ||
        spec.default < min || spec.default > max) throw Error('Invalid range for '+spec.key);
    checkValue(spec, project.params?.[spec.key]);
  }
}

function checkValue(spec, value) {
  if (!Number.isFinite(value) || value < spec.min || value > spec.max)
    throw Error(spec.key+' must be between '+spec.min+' and '+spec.max);
}

export function applyEffectEdits(project, edits) {
  if (!edits || typeof edits !== 'object' || Array.isArray(edits)) throw Error('Expected a JSON object of effect parameters');
  const controls = editableEffectControls(project);
  for (const [key, value] of Object.entries(edits)) {
    const spec = controls.find(control => control.key === key);
    if (!spec) throw Error('Unknown effect parameter: '+key);
    checkValue(spec,value);
  }
  project.params = {...project.params,...edits};
}
