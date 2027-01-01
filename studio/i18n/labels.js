// No browser globals are required for imports from CLI, workers or QA.
export const uiText = value => globalThis.studioLocale?.text(value) ?? value;
export const englishLabel = value => globalThis.studioLocale?.english(value) ?? value;
export const confirmUI = message => (globalThis.window?.confirm ? window.confirm(uiText(message)) : globalThis.confirm(uiText(message)));
export const studioURL = href => globalThis.studioLocale?.route(href) ?? href;
export const aliases = (...values) => values.filter(Boolean).flatMap(value=>{
  const label=englishLabel(value);
  return label===value ? [] : [label];
}).join(' ').normalize('NFC').toLowerCase();
