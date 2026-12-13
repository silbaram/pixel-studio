import {extract} from './material-audit/extract.mjs';

extract();
await import('./material-audit/scan-passes.mjs');
if(process.exitCode)throw Error('Material scan failed');
// Load generated modules only after regeneration, including on a clean build.
await import('./material-audit/publish.mjs');
