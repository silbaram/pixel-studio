// Static, deterministic pixel art. Draw once on a small, fixed-resolution canvas.
(() => {
  const canvas = document.querySelector('#landscape');
  const ctx = canvas.getContext('2d');
  const {width:w, height:h} = canvas;
  let seed = 812;
  const rand = () => (seed = seed*16807 % 2147483647) / 2147483647;
  function rect(x,y,width,height,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(width),Math.ceil(height));
  }
  function glow(x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function star(x,y,r,color) {
    rect(x-r,y,r*2+1,1,color);
    rect(x,y-r,1,r*2+1,color);
    if(r>2)rect(x-1,y-1,3,3,color);
  }
  const sky=ctx.createLinearGradient(0,0,0,h);
  for(const [t,c] of [[0,'#101632'],[.34,'#283675'],[.59,'#755cb7'],[.72,'#ef96ab'],[1,'#433571']])sky.addColorStop(t,c);
  rect(0,0,w,h,sky);
  glow(408,104,126,'#637af9aa');
  for(let i=0;i<300;i++) {
    const x=rand()*w, y=rand()*105;
    star(x,y,rand()>.94?1:0,rand()>.7?'#dafbff':'#b5ccfa70');
  }
  for (const [x,y] of [[289,37],[338,74],[505,48],[470,16],[368,20]]) {
    glow(x,y,9,'#8190ffbb');
    star(x,y,2,'#faf3ff');
  }
  for (const [x,y] of [[328,43],[482,33],[273,66]]) {
    for(let i=0;i<32;i++)rect(x+i,y-i/2,2,1,'rgba(184,212,255,'+(1-i/32)*.8+')');
    star(x,y,1,'#f2f9ff');
  }
  for(let i=0;i<55;i++){
    const x=rand()*w,y=63+rand()*55;
    rect(x,y,5+rand()*48,1+rand()*2,'#bb94ff24');
    rect(x+5,y-2,5+rand()*14,2,'#eea3f31c');
  }
  function ridge(points,color,roughness) {
    let noise=0;
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i];
      for(let j=x;j<u;j++){
        noise=noise*.84+(rand()-.5)*roughness;
        const top=Math.floor(y+(v-y)*(j-x)/(u-x)+noise);
        rect(j,top,1,h-top,color);
      }
    }
  }
  ridge([[0,84],[242,92],[300,59],[335,104],[360,85],[398,121],[438,112],[480,77],[492,88],[529,54],[560,74]],'#433c86',3);
  ridge([[0,112],[231,102],[272,68],[292,105],[323,80],[368,125],[409,119],[458,130],[515,78],[560,94]],'#2f346f',3.6);
  ridge([[0,145],[269,115],[311,100],[392,158],[459,145],[539,94],[560,83]],'#222657',3);
  function pine(x,y,size,c) {
    rect(x-1,y-size,2,size,c);
    for(let d=0;d<size*.92;d+=2) {
      const half=Math.floor((d*.24+1)*(.5+(d%(size/5))/(size/5)*.6+rand()*.16));
      rect(x-half,y-size+d,half*2+1,2,c);
      if(d>5)rect(x-half-1,y-size+d+2,half*2+3,1,c);
    }
  }
  for(const [level,color,scale] of [[138,'#1c2049',25],[160,'#121936',48],[179,'#0c1127',82]]) {
    for(let i=0;i<80;i++) {
      const x=210+rand()*360, side=Math.min(1,Math.abs(x-416)/120);
      if(side<.43)continue;
      pine(x,level+15-side*26,(.25+rand())*scale*side,color);
    }
  }
  // Stone platform with illuminated grass along its upper edge.
  ridge([[0,149],[287,126],[353,155],[365,145],[469,145],[500,157],[560,120]],'#090f23',2);
  for(let i=0;i<6;i++) {
    const x=381-i*6,y=125+i*5,width=78+i*11;
    rect(x,y,width,6,'#101a3a');
    rect(x,y,width,1,i<2?'#678ed7':'#424a8c');
    for(let j=2;j<width;j+=9+Math.floor(rand()*15)) {
      rect(x+j,y+1,6+rand()*8,3,'#242960');
      rect(x+j,y,2+rand()*7,1,'#838ffe');
    }
  }
  for(let i=0;i<430;i++){
    const x=290+rand()*268;
    const side=Math.abs(x-420);
    if(side<44)continue;
    const y=152+rand()*19-Math.max(0,(side-78)*.41);
    rect(x,y,1+rand()*3,rand()*5,rand()>.7?'#353572':'#151b40');
    if(rand()>.89)rect(x,y,2,1,'#6688db');
  }
  const cx=420;
  function ring(y,rx,ry,color,phase=0) {
    for(let i=0;i<rx*10;i++){
      const t=i/(10*rx)*Math.PI*2;
      if(phase && Math.sin(t*5+phase)<-.55)continue;
      rect(cx+Math.cos(t)*rx,y+Math.sin(t)*ry,1,1,color);
    }
  }
  glow(cx,86,87,'#2a68ff');
  glow(cx,93,51,'#00deffcc');
  glow(cx,124,39,'#2fd9ffd9');
  for(let i=0;i<13;i++){
    const x=cx-30+rand()*60;
    rect(x,95+rand()*20,1,16,'#65ebff44');
  }
  ring(123,35,5,'#61dfff');
  ring(123,27,4,'#befffe');
  ring(123,21,3,'#4afbff');
  for(const [rx,ry,phase] of [[50,9,1],[41,7,3],[36,6,2]])ring(88,rx,ry,'#6af4ffcc',phase);
  // Facets of the floating crystal, with hard pixel edges at every scale.
  for(let i=0;i<=74;i++) {
    const y=33+i;
    const half=Math.floor((i<42?i/42:(74-i)/32)*23);
    for(let dx=-half;dx<=half;dx++) {
      const edge=Math.abs(dx)===half, front=dx+5;
      const seam=42+(dx<0?dx*.17:-dx*.34);
      let color;
      if(i<seam)color=front<-i*.19?'#459dff':front<0?'#8ffcff':dx<i*.27?'#d4ffff':'#6bd9ff';
      else color=dx<-(74-i)*.27?'#3179ef':dx<0?'#36e7ff':dx<(74-i)*.27?'#61adff':'#4647dd';
      if(edge||Math.abs(i-seam)<.7||dx===Math.ceil(-i*.12))color='#edffff';
      rect(cx+dx,y,1,1,color);
    }
  }
  glow(cx-3,69,19,'#edffffbd');
  for(let i=0;i<70;i++){
    const x=cx-69+rand()*138,y=38+rand()*87;
    if(Math.abs(x-cx)<25)continue;
    rect(x,y,rand()>.8?2:1,1+rand()*2,'#55def8');
  }
  for(const [x,y,r] of [[389,65,3],[445,46,4],[398,96,2],[465,75,2],[423,34,2],[412,59,4],[451,108,1]]){
    glow(x,y,11,'#64fbfe');
    star(x,y,r,'#f5ffff');
  }
})();
