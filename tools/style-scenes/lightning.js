import {burst,ring,smooth,tau} from './brush.js';

// Hand-placed corners define the silhouette. Only intermediate joints vary.
// The impact and the second stroke always terminate at the same socket.
const corners=[[16,-99],[-12,-67],[6,-71],[-8,-49],[11,-54],[-9,-25],[6,-29],[0,0]];
// Fixed, hand-pixelled contact spark for comparison with the seeded branches.
const sparkTile=[
  '       +       ',
  '  .    #    .  ',
  '   +  +#+  +   ',
  '    # +++ #    ',
  '  .++#@@@#++.  ',
  '+##+@@@@@@@+##+',
  '   ++#@@@#++   ',
  '    # +++ #    ',
  '   +   #   +   ',
  '  .    +    .  '
];
function stamp(g){
  const {base,lit,hot,spark}=g.roles;
  const tones={'.':base,'+':lit,'#':hot,'@':spark};
  sparkTile.forEach((row,j)=>[...row].forEach((char,i)=>{
    if(tones[char])g.dot(i-7,j-5,tones[char]);
  }));
}
function stroke(g,points,weight,tone,alpha=1){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[xx,yy]=points[i];
    for(let j=-weight;j<=weight;j+=g.step){
      if(Math.abs(x-xx)<Math.abs(y-yy))g.line(x+j,y,xx+j,yy,tone,alpha);
      else g.line(x,y+j,xx,yy+j,tone,alpha);
    }
  }
}

export function lightning(g,{body,impact,age:f},options){
  if(!body&&!impact)return;
  const {base,mid,lit,hot,spark}=g.roles;
  const second=!!impact&&f>=6;
  const active=!!impact&&(f<2||f===6||f===7);
  const fade=body?1:1-smooth((f-9)/10);
  const radius=body?17+f:27+11*smooth(f/8);
  ring(g,0,0,radius,6+radius*.075,fade,f*.2,body ? .6 : .35);
  if(g.fine)ring(g,0,0,radius*.69,5,fade,f*.2,.7);
  if(body||active){
    const channel=corners.map(([x,y],i)=>{
      if(!y||options.hand)return [x,y];
      const offset=g.rand(i,(body?0:second?2:1))*7-3.5;
      return [(second?-x:x)+offset,y];
    });
    if(body)channel.length=Math.min(7,2+Math.floor(f/2));
    const branches=g.fine?[1,2,3,4,5]:[1,3,4];
    for(const i of branches){
      if(i>=channel.length)continue;
      const [x,y]=channel[i],sign=x<0?-1:1;
      const len=options.hand?18:13+g.rand(i,second?5:3)*14;
      const dy=body?Math.min(17,-y-20):19;
      const points=[[x,y],[x+sign*len*.42,y+dy*.55],[x+sign*len*.59,y+dy*.24],
        [x+sign*len,y+dy],[x+sign*(len+6),y+dy-4]];
      if(g.fine)stroke(g,points,1,base);
      stroke(g,points,0,g.fine?hot:lit);
    }
    if(active){
      stroke(g,channel,second?2:4,base);
      stroke(g,channel,second?0:2,lit);
    }else if(g.fine)stroke(g,channel,1,mid);
    stroke(g,channel,0,hot);
    if(active){
      for(const [x,y] of channel.slice(1,-1))g.glow(x,y,17,second ? .33 : .62);
      g.glow(0,0,29,.8);
    }else g.star(...channel.at(-1),2);
  }
  if(body)return;
  const count=g.fine?6:4;
  for(let i=0;i<count;i++){
    const a=tau*(i+.25)/count;
    const d=16+25*g.rand(i,4);
    const x=d*Math.cos(a),y=d*Math.sin(a)*.28;
    const strength=1-smooth((f-8)/(6+i%5));
    if(strength<=0)continue;
    const flip=x>0?1:-1;
    const tip=4+g.rand(i,11)*17;
    const chain=[[x*.3,y*.3],[x,y],[x+8*flip,y-tip*.64],[x+13*flip,y-tip*.46],[x+20*flip,y-tip]];
    if(f>9)chain.shift();
    if(g.fine&&i%2)stroke(g,chain,1,base,strength);
    stroke(g,chain,0,i%2?spark:mid,strength);
    if(g.fine&&f%3===i%3)g.star(x,y,2,strength);
  }
  if(active){
    if(options.hand)stamp(g);
    else burst(g,0,0,second?13:21);
  }
}
