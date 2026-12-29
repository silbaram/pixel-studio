// The cards of the kit: every number a seed decides, dealt for each of the three confirmed drawings in the order in which that drawing
// deals them (../../remake-66/fireball-throw-tone.js, ../../remake-69/rocket-launcher-a2.js, ../../remake-68/ground-pound-a2.js; the
// three plans are taken over word for word). A whole hand is dealt at once, for a fraction of a millisecond, and a module takes only
// its own cards from it. So it never matters which other modules are there: to leave one out moves no number of any other.
import {dice,keep,mix} from '../../remake-1/relief-forge.js';
import {piece,split} from '../../remake-64/style-a.js';
import {block} from '../../remake-65/strike.js';

const {cos,sin,floor,abs,PI}=Math,TAU=PI*2;
// fireball: the ball goes `VX` cells a frame; ground: he leaves the floor at `UP`
const VX=22.67,UP=.9;

const fireball=seed=>{
  const q=dice(seed,617),puff=o=>({u:q()*256,v2:q()*256,...o});
  return {
    draw:Array.from({length:44},(_,i)=>({at:i/44*21+q.in(-1,1),life:q.in(5,10),a:q.in(2.5,6.1),d:q.in(34,92),spin:q.in(.8,2.3)*(q()<.2?-1:1),w:q.in(1.6,4.4),flat:q.in(.72,1)})),
    hoops:[[1,.94,0],[9,.36,.5],[17,.42,-.62]].map(([at,flat,tilt])=>({at,flat,tilt,k:q()*99})),
    shed:Array.from({length:46},(_,i)=>{const b=(i+q.in(0,.9))/46*13.6;return puff({b,v:VX*q.in(.18,.55),vy:q.in(-1.1,1.1),y:q.in(-8,8),r:q.in(6,12.5),life:q.in(8,17),heat:q.in(.8,1.1)});}),
    haze:Array.from({length:44},(_,i)=>{const b=(i+q.in(0,.9))/44*13;return puff({b,v:q.in(1,6),y:q.in(-8,8),up:q.in(.25,.95),r:q.in(9,19),life:q.in(18,34),at:q.in(5,9)});}),
    push:Array.from({length:24},()=>puff({vx:q.in(-3.5,9),r:q.in(6,12),life:q.in(13,25),at:q.in(0,1.6),up:q.in(.05,.4)})),
    fire:Array.from({length:52},(_,i)=>{const a=q.in(-1.75,1.75),v=q.in(2.5,15)*(i<34?1:1.35);return puff({vx:cos(a)*v*.85+1.6,vy:sin(a)*v*.95-1.8,r:i<34?q.in(14,25):q.in(8,14),life:q.in(13,31),at:q.in(0,2),heat:q.in(.86,1.18),spin:q.in(-.6,.6)});}),
    floor:Array.from({length:22},(_,i)=>puff({s:i%3?1:-1,v:q.in(3,13),r:q.in(8,15),life:q.in(12,25),at:q.in(1,4),heat:q.in(.7,1)})),
    drops:Array.from({length:24},(_,i)=>{const a=q.in(-1.15,1.25),v=q.in(8,20);return {vx:cos(a)*v*(i%6?1:-.8),vy:sin(a)*v+4,r:q.in(1.8,4.2),at:q.in(0,1.4),h:6+22*q()**1.7,w:q.in(2.8,6.4),life:q.in(34,108),ph:q()*9};}),
    sparks:Array.from({length:64},()=>{const a=q.in(-2.2,2.2),v=q.in(8,29);return {vx:cos(a)*v,vy:sin(a)*v+4,life:q.in(6,22),at:q.in(0,1.6)};}),
    chips:Array.from({length:22},()=>({vx:q.in(-5,12),vy:q.in(5,16),x:q.in(-14,14),r:q.in(1.6,5),turn:q.in(-.5,.5),ph:q()*TAU,s:floor(q()*99),life:q.in(56,104)})),
    cling:Array.from({length:17},(_,i)=>({x:q.in(-31,31),y:i<6?q.in(0,10):q.in(26,104),h:q.in(16,40),w:q.in(4,7.6),ph:q()*9,at:q.in(1,5),life:q.in(26,60)})),
    smoke:Array.from({length:40},(_,i)=>{const e=i/40;return puff({at:6+e*78+q.in(-2,2),x:q.in(-24,28),y:q.in(26,104),r:q.in(11,23)*(1.1-e*.5),life:q.in(40,66),up:q.in(1.5,2.9),sway:q.in(-1,1)});}),
    embers:Array.from({length:62},()=>({x:q.in(-46,72),y:q.in(4,96),up:q.in(.7,3),vx:q.in(-.6,1.6),at:q.in(1,58),life:q.in(22,62),ph:q()*9})),
  };
};
const rocket=seed=>{
  const q=dice(seed,6071),roll=o=>({key:q()*90,spin:q()<.5?-1:1,turn:q()*TAU,...o});
  return {
    own:q()*90,
    // the smoke of the shot: out of the rear, along the floor, out of the mouth; then what the jet leaves
    rear:Array.from({length:16},(_,i)=>roll({v:[30,24,27,18,21,13,16,9,28,12,19,7,23,15,10,5][i]*q.in(.92,1.08),y:q.in(-1,1)*(3+i*.35),r:[17,21,14,24,16,22,18,25,12,15,20,17,13,19,14,18][i]*q.in(.94,1.06),life:q.in(34,54),at:q.in(0,2.6),up:q.in(.05,.36)})),
    kick:Array.from({length:7},(_,i)=>roll({v:q.in(2,8),y:q.in(-2,1.4),r:q.in(9,15),life:q.in(20,34),at:q.in(0,1.6),up:q.in(.12,.4)})),
    trail:Array.from({length:42},(_,i)=>{const b=17.2*(i/42)**.86;return roll({b,v:-q.in(1,3.6)*(1-b/24),up:q.in(.04,.32),r:(i%3?q.in(10,15):q.in(16,21))*(1.2-b/40),life:46+i*.8+q.in(-4,6),off:q.in(-4,4)});}),
    spit:Array.from({length:22},(_,i)=>{const b=i%3>0,a=(b?PI:0)+q.in(-.3,.3),v=q.in(12,34);return {b,vx:cos(a)*v,vy:-sin(a)*v+1,life:q.in(5,13),at:q.in(0,1.2)};}),
    // the torn mass of the blow: a heart and unlike tongues; the way of the flight has more and longer ones
    petals:Array.from({length:15},(_,i)=>{const a=[-.12,-.62,.16,-1.1,-1.55,-.34,-.86,-2.05,.3,-1.32,-2.6,-.22,-1.8,2.98,-.5][i]+q.in(-.08,.08);return {a,v:[20,18,15,17,14,21,20,11,13,18,9,16,15,8,12][i]*q.in(.92,1.08),r:[31,30,25,29,27,22,21,22,20,19,18,26,17,17,30][i]*q.in(.93,1.07),key:q()*60,heat:q.in(.94,1.1),late:q.in(0,.9)};}),
    cone:[[-.05,1,1],[-.3,.82,.8],[.17,.74,.72],[-.52,.6,.62]].map(([a,l,w])=>({a:a+q.in(-.03,.03),l:l*q.in(.94,1.06),w,key:q()*60})),
    recoil:[[PI-.16,.62,.62],[PI+.24,.8,.7],[PI+.62,.56,.52]].map(([a,l,w])=>({a:a+q.in(-.04,.04),l:l*q.in(.94,1.06),w,key:q()*60})),
    // the pressure that runs along the floor
    sheet:Array.from({length:20},(_,i)=>roll({s:i%5<3?1:-1,d:(i%5<3?q.in(.5,1.1):q.in(.45,1))*(i%5<3?1:.62),r:q.in(12,24)*(i%5<3?1.05:.86),life:q.in(38,62),at:q.in(.8,3.4),up:q.in(.03,.26)})),
    stem:Array.from({length:19},(_,i)=>roll({i,x:[6,-20,34,18,-10,48,-30,26,0,42,12,-18,32,58,4,24,-6,40,16][i]+q.in(-4,4),y:[36,30,34,62,60,58,16,92,88,86,120,112,124,20,148,154,24,172,180][i],r:[37,28,30,36,29,26,20,33,28,24,30,21,22,20,23,18,24,17,15][i]*q.in(.94,1.06),at:7+i*1.15+q.in(0,1),up:q.in(.4,.86),lean:q.in(.34,.8)})),
    wisps:Array.from({length:10},(_,i)=>roll({at:60+i*5.4,x:q.in(-14,20),y:q.in(22,84),r:q.in(8,13),life:q.in(28,36),up:q.in(.8,1.4)})),
    // three weights: blocks and plates, stones, dirt
    heavy:Array.from({length:7},(_,i)=>({P:block(q),s:[12,8.4,10.4,7.6,9.2,11,8][i]*q.in(.94,1.06),vx:[5.5,7.2,3,-6.2,4.3,-3,1.7][i]*q.in(.94,1.06),vy:[12.4,9,17.4,11.6,15,18.8,21][i]*q.in(.95,1.05),x:[16,24,4,-20,28,-8,10][i],late:[2.8,2.1,3.4,2.5,2.2,3.9,3.1][i],turn:q.in(.07,.17)*(q()<.5?-1:1),life:q.in(112,136),key:q()*90,roll:q()*TAU})),
    plates:Array.from({length:7},(_,i)=>({P:piece(q,q.in(1.3,1.8),q.in(.24,.4)),s:[11,8,9.5,7,8.6,6.6,7.6][i],vx:[12,8.4,13.4,5,10.4,-5.6,14][i]*q.in(.95,1.05),vy:[13.6,18.8,9.8,20.6,16.4,15,12.4][i]*q.in(.95,1.05),late:q.in(.2,1.2),turn:q.in(.16,.34)*(q()<.5?-1:1),red:i%3===1,life:q.in(104,130)})),
    stones:Array.from({length:16},(_,i)=>({P:piece(q,q.in(1,1.4),q.in(.65,1)),s:q.in(2.8,5.8),vx:(i%4?1:-.8)*q.in(2,14),vy:q.in(8,20),x:q.in(-18,24),late:q.in(.4,1.8),turn:q.in(.12,.36)*(q()<.5?-1:1),life:q.in(82,118)})),
    dirt:Array.from({length:54},()=>{const u=q.in(-1,1.3),v=q.in(8,25)*(1-.32*abs(u));return {vx:sin(u*.85)*v+2.4,vy:cos(u*.85)*v,x:u*22,late:q.in(.4,1.6),life:q.in(40,96),c:floor(q.in(1,5)),wide:q()<.45};}),
    sparks:Array.from({length:30},(_,i)=>{const a=i%4?q.in(-.5,1.2):PI+q.in(-.7,.3),v=q.in(15,38);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(7,20),late:q.in(0,.6)};}),
    brands:Array.from({length:7},(_,i)=>({far:[118,-74,196,64,264,-128,154][i]*q.in(.92,1.08),vy:q.in(11,17),life:[104,82,118,92,74,66,96][i],h:q.in(17,28),w:q.in(4.4,6.6),ph:q()*9})),
    embers:Array.from({length:16},(_,i)=>({x:q.in(-40,60),y:q.in(4,56),up:q.in(.8,2.4),vx:q.in(-.2,1.5),at:6+i*3.4,life:q.in(28,52),ph:q()*9})),
    cracks:Array.from({length:8},(_,i)=>split(q,(i+q.in(.25,.75))/8*TAU,[112,70,60,54,74,58,66,96][i]*q.in(.94,1.06),.5)),
  };
};
const ground=seed=>{
  const q=dice(seed,683),cloud=o=>({...o,u:q()*256,v2:q()*256});
  return {
    leap:Array.from({length:26},(_,i)=>cloud({s:i&1?1:-1,x:q.in(2,14),v:q.in(1.4,6.4),up:q.in(.1,1),r:q.in(11,18),life:q.in(11,20),at:UP+q.in(-.2,.8)})),
    pull:Array.from({length:14},()=>({x:q.in(-24,24),k:q.in(.3,.96),life:q.in(7,14),at:UP+q.in(0,3.2),long:q.in(12,38)})),
    dive:Array.from({length:18},()=>({x:q.in(-26,26),lag:q.in(66,104),long:q.in(26,96),at:q.in(13.2,15.6),fat:q()<.3?2:1})),
    flee:Array.from({length:16},(_,i)=>cloud({s:i&1?1:-1,x:q.in(8,24),v:q.in(2.5,9),at:q.in(15.6,17.4),r:q.in(8,13),up:q.in(.1,.5),life:q.in(9,15)})),
    cracks:Array.from({length:10},(_,i)=>split(q,(i+q.in(.2,.8))/10*TAU,q.in(56,140)*(i%3?1:1.2),.5)),
    // the floor that the wave lifts: plates side by side round the ring, of unlike breadth and height, each with a broken upper edge
    plates:(()=>{const L=[];let a=q()*.2;while(a<TAU){const d=q.in(.05,.13)+.17*q()**2;L.push({a:a+d/2,half:d*q.in(.4,.62),tall:q.in(.38,.86)+.5*q()**2.2,lean:q.in(.1,.9),skew:q.in(-9,9),out:q.in(-.09,.05),late:q.in(-.5,2.4),top:Array.from({length:5},(_,i)=>q.in(.5,1.1)*(i===0||i===4?.8:1)),foot:q.in(-3,3),fall:q.in(.8,1.3)});a+=d*q.in(.72,1.12);}return L;})(),
    // small stuff that runs in front of the wave and hides its foot
    spill:Array.from({length:40},(_,i)=>({...piece(q,1.3,.7),a:(i+q())/40*TAU,k:q.in(.93,1.1),r:q.in(1.8,4.6),hop:q.in(2,12),turn:q.in(-.5,.5),life:q.in(17,34)})),
    slabs:Array.from({length:9},(_,i)=>{const a=(i+q.in(.1,.9))/9*TAU;return {a,d:q.in(27,42),w:q.in(8,15),lift:q.in(9,21),tip:q.in(.5,1.1),life:q.in(12,19),at:q.in(.9,2.1)};}),
    // the bank that the wave leaves, and the stem where the air runs together. The floor is pressed down first, so both come a little later
    bank:Array.from({length:46},(_,i)=>cloud({a:(i+q())/46*TAU,k:q.in(.62,1.02),r:q.in(15,27),up:q.in(.05,.5),life:q.in(38,70),at:q.in(.7,2.4)})),
    stem:Array.from({length:24},(_,i)=>cloud({x:q.in(-16,16),v:q.in(-1,1),up:q.in(4,11)*(i<14?1:.45),r:q.in(17,29),life:q.in(50,74),at:q.in(1,6)+(i<14?0:4)})),
    suck:Array.from({length:30},(_,i)=>({s:i&1?1:-1,x:q.in(168,226),v:q.in(9,17),y:q.in(2,22),at:q.in(8.6,14.5),long:q.in(16,44),life:q.in(9,15)})),
    rocks:Array.from({length:19},(_,i)=>{const big=i<5,r=big?q.in(6.5,10):q.in(2.2,5),a=q.in(-.6,.6),v=big?q.in(8,11):q.in(11,21)*(1.1-r*.045);return {...(big?block(q):piece(q,1.15,.9)),vx:sin(a)*v*(big?.9:1),vy:cos(a)*v,x:q.in(-16,16),r,turn:q.in(-.5,.5)*(big?.3:1),at:big?q.in(1.4,2.4):q.in(.4,1.4),life:q.in(66,88)};}),
    grit:Array.from({length:64},()=>{const u=q.in(-1,1),v=q.in(6,21)*(1-.35*abs(u));return {vx:sin(u*.75)*v,vy:cos(u*.75)*v,x:u*14,life:q.in(36,84),c:floor(q.in(1,5)),at:q.in(.4,2)};}),
    sparks:Array.from({length:54},(_,i)=>{const low=i<20,s=q()<.5?-1:1,a=low?(s>0?q.in(.05,.5):PI-q.in(.05,.5)):PI/2+q.in(-1.1,1.1),v=low?q.in(12,28):q.in(13,31);return {vx:cos(a)*v,vy:sin(a)*v,life:low?q.in(6,14):q.in(8,19),at:q.in(.5,1.8)};}),
    dash:Array.from({length:18},()=>{const v=q.in(4,14),a=q.in(.05,1.75);return {...piece(q,1.3,.8),vx:cos(a)*v,vy:sin(a)*v+1,r:mix(1.8,6,q()**2),turn:q.in(-.5,.5),at:q.in(0,.8),life:q.in(20,34)};}),
    glows:Array.from({length:22},()=>({a:q()*TAU,d:q.in(12,84),life:q.in(24,60),ph:q()*9})),
  };
};
export const cards={fireball:keep(fireball,6),rocket:keep(rocket,6),ground:keep(ground,6)};
