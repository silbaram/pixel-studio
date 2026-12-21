// Fifth research paint for the ice spikes: the planes, white tips and
// fragments of the fourth paint, with the reflection strength of the Gemini
// sculpt. The white core and pale band on the lit face are taller, the
// reflection also whitens the inner half of the shadow face beside the ridge,
// the far echo is longer, and the lit side of the point flashes once as the
// reflection reaches it. The native renderer still sets when each blade's
// reflection starts and how fast it climbs.
import {paintSpikes} from './ice-spike-fourth.js';
import {studySeed} from './ice-analysis.js';

export const fifthWave={lit:[2.6,4.4],inner:[1.85,3.5],far:[1.1,2.2],tip:true};

export function spikeFifth(seed=studySeed,matchPalette=false){
  return paintSpikes(seed,matchPalette,fifthWave);
}
