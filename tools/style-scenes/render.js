import {brush} from './brush.js';
import {fireball,smoke} from './fire.js';
import {ice} from './ice.js';
import {lightning} from './lightning.js';
import {shield} from './shield.js';

const draw={fireball,ice,lightning,shield,smoke};
export function renderStudy(state,style,options={}){
  const g=brush(state.id,style,state.seed);
  draw[state.id](g,state,options);
  return g.finish();
}
