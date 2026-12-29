// The haze a firework leaves where it burst, drawn a second time and under review. The
// first drawing closed the burst to a ring of even lobes with an empty middle, and over a
// bright ground that ring was darker than the stars in front of it. Here nothing goes
// around the middle. What was thrown out is torn along its own way into a few pieces that
// lie closer inside and further apart outside, and one way is gone before the other. The
// thread of what climbed is drawn by the first drawing itself, before the burst and after it.
// The function is also exported with the complete effect as text, so it only uses its
// arguments.

// `large` is the size from which a particle was thrown out by the burst, `mild` how opaque
// a piece is, `even` how far the gaps between the ways and how far they get are evened out,
// `last` how unlike the times are at which they are gone, and `veil` how little two pieces
// over each other add up. `pieces` are the parts of one way: how far out, in its length,
// how long and how wide, in the size of the particle, how thick, and how far off the way.
export const openLooks={'explosions/firework-burst':{large:5.5,mild:.42,even:.5,last:.4,veil:.85,pieces:[[.5,.95,.8,.75,0],[.98,.9,.68,.85,.3],[1.42,.58,.42,.6,-.44]]}};
export function createOpenHaze(createThread,drawMasses,birth,tools,first,{large,mild,even,last,veil,pieces}){
  const {VAPOUR,mix,scale,smooth,WHITE}=tools,{min,max,cos,sin,atan2,hypot,PI}=Math,part=x=>x-Math.floor(x),turnOf=a=>a-Math.round(a/(2*PI))*2*PI;
  const thread=createThread(drawMasses,birth,tools,first);
  // Light and shade are close to each other: a haze and no body.
  const tonesOf=c=>[mix(c,WHITE,.16),mix(c,WHITE,.08),c,scale(c,.93),scale(c,.86)];
  return (p,list,now)=>{
    const ways=[],rest=[],masses=[];
    for(const q of list)if(q.k===VAPOUR&&q.size>=large&&!(q.delay>0))ways.push({q,from:birth(q)});else rest.push(q);
    const kept=thread(p,rest,now);
    if(!ways.length)return kept;
    let cx=0,cy=0,lead=0,mean=0;
    for(const {from} of ways){cx+=from.x/ways.length;cy+=from.y/ways.length;}
    for(const m of ways){m.a=atan2(m.from.vy,m.from.vx);m.far=hypot(m.q.x-cx,m.q.y-cy);mean+=m.far/ways.length;}
    // Around the burst in order. The gaps between the ways are evened out a little, so no
    // side is left empty, and not so far that they stand like the petals of a flower.
    ways.sort((m,n)=>m.a-n.a);
    const step=2*PI/ways.length,start=ways[0]?.a;
    ways.forEach((m,i)=>{lead+=turnOf(m.a-start-i*step)/ways.length;});
    ways.forEach((m,i)=>{
      const {q}=m,age=q.max-q.life,o=age/q.max,k=1-o,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9),side=e3<.5?-1:1;
      const own=q.size*(.6+o*.9),a=m.a+even*turnOf(start+lead+i*step-m.a),far=(m.far+(mean-m.far)*even)*(.75+.5*e);
      const come=min(1,.35+age*12)*min(1,max(0,.984-o)*14),stay=1-last*e2,tones=tonesOf(q.col),grown=.7+.3*smooth(0,.35,o);
      pieces.forEach(([out,long,wide,thick,off],j)=>{
        const n=part(e*7.3+j*.618),turn=a+side*off*(.5+n)*(1-.4*o),d=far*out+own*.3*j*smooth(0,.7,o);
        // It is torn open first and thins out later.
        const torn=smooth(stay*(j?.35:.25),min(1.1,stay+.5),o),thin=1-.45*smooth(stay*.6,min(1.1,stay+.5),o);
        masses.push({x:cx+cos(turn)*d,y:cy+sin(turn)*d,rx:own*long*(.8+.4*n)*grown,ry:own*wide*(.8+.4*e3)*grown,tilt:turn,
          spin:side*(j%2?-1:1),turn:e3*6+side*age*(.5+.5*n),key:part(q.seed*3.3)*40+j*13,swirl:1.9-.6*o,rough:1.1+.6*o,tones,
          a:mild*thick*come*thin*min(1,k*(1.5+.6*e)),release:.12+.62*torn,shade:.25-.2*j+.2*(e3-.5)});
      });
    });
    drawMasses(p,masses,{veil,bias:.55});
    return kept;
  };
}
