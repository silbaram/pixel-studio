// The part of a drawing that is shown, counted from where the original stands: at the
// natural size all that the complete effect reaches, and close to it the place where what
// is new is. `low` is how far below the floor the layer on its own is shown.
import {effects} from './drawings.js';

const own={
  ring:{1:{width:224,left:112,top:92,below:80,low:24},4:{width:216,left:108,top:62,below:22,low:22}},
  pillar:{1:{width:184,left:92,top:232,below:64,low:20},4:{width:112,left:56,top:204,below:-60,low:-60}},
  breath:{1:{width:184,left:32,top:98,below:74,low:24},4:{width:144,left:2,top:64,below:16,low:16}},
  fireball:{1:{width:144,left:104,top:42,below:44,low:16},4:{width:88,left:82,top:20,below:16,low:16}},
  big:{1:{width:360,left:180,top:262,below:38,low:22},4:{width:176,left:88,top:136,below:8,low:8}}
};
export const views=Object.fromEntries(Object.keys(effects).map(name=>[name,own[name.split('-')[0]]]));
