// The part of a drawing that is shown, counted from where the nozzle stands: at the natural
// size all that the complete effect reaches, and close to it the end of the jet. `low` is
// how far below the nozzle the layer on its own is shown, where the drops fall.
import {effects} from './drawings.js';

const own={1:{width:208,left:40,top:72,below:56,low:44},4:{width:140,left:2,top:66,below:18,low:18}};
export const views=Object.fromEntries(Object.keys(effects).map(name=>[name,own]));
