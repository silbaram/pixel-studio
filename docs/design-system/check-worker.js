import {session,isCombination} from './study-model.js';
import {checkAirBurst} from '../../tools/material-research/burst-checks.js';

// A separate session keeps layer sampling out of the playback cache.
self.onmessage=({data:{seed,axis,reveal,bg}})=>{
  if(!isCombination(axis))throw RangeError('Only aerial burst pairs are supported');
  const view=session('fire',axis,'start',seed,reveal);
  self.postMessage(checkAirBurst(view.read,seed,bg));
};
