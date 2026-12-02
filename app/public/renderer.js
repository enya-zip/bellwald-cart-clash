
// Perspective renderer: the same world coordinates drive track, vehicle and collisions.
const ROAD_HALF = 3.65;
const PLAYER_SCALE = 3.25;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class RaceRenderer {
 constructor(canvas,images){
  this.canvas=canvas;this.ctx=canvas.getContext("2d");this.images=images;
  this.cameraX=0;this.distance=0;this.W=390;this.H=844;this.heading=0;
  this.p={x:0,y:0,w:0,k:0};this.a={x:0,y:0,w:0,k:0};this.b={x:0,y:0,w:0,k:0};
  this.scenery=[];this.paints=null;this.ready=false;this.textureMatrix=new DOMMatrix();this.pattern=null;this.grassPattern=null;
  for(let i=0;i<400;i++){
   const z=12+i*8.1,side=i%2?1:-1;
   this.scenery.push({z,x:side*(5.5+(i*17%19)*.32),kind:z>1950&&i%7===0?"chalet":"tree",size:z>1950&&i%7===0?6.4:5.6+(i%5)*.38});
  }
 }
 reset(){this.cameraX=0;this.ready=false;}
 center(z){return Math.sin(z/180)*18+Math.sin(z/65)*5;}
 slope(z){return Math.cos(z/180)*.1+Math.cos(z/65)*5/65;}
 project(z,x,out){
  const depth=z-this.distance;
  const q=1/(1+Math.max(.1,depth+5)*.09);
  const k=this.W*.70/ROAD_HALF*q;
  out.x=this.W*.5+(this.center(z)-this.center(this.distance)-this.heading*depth+x-this.cameraX)*k;
  out.y=this.horizon+(this.H-this.horizon)*q;
  out.w=ROAD_HALF*k;out.k=k;return out;
 }
 quad(a,b,wa,wb,color){
  const c=this.ctx;c.fillStyle=color;c.beginPath();
  c.moveTo(a.x-wa,a.y-.6);c.lineTo(a.x+wa,a.y-.6);c.lineTo(b.x+wb,b.y+.6);c.lineTo(b.x-wb,b.y+.6);c.closePath();c.fill();
 }
 sprite(img,x,y,width,alpha=1){
  if(!img)return;const h=width*img.height/img.width;
  if(x+width/2<0||x-width/2>this.W||y-h>this.H||y<0)return;
  const c=this.ctx;c.globalAlpha=alpha;c.drawImage(img,x-width/2,y-h,width,h);c.globalAlpha=1;
 }
 preparePaints(){
  const src=this.images["cart-rear"];if(!src)return;
  this.paints=[src];
  for(const tone of [[.34,.58,.88],[.9,.66,.22]]){
   const cv=document.createElement("canvas");cv.width=src.width;cv.height=src.height;
   const cx=cv.getContext("2d");cx.drawImage(src,0,0);const px=cx.getImageData(0,0,cv.width,cv.height);
   for(let i=0;i<px.data.length;i+=4){
    const r=px.data[i],g=px.data[i+1],b=px.data[i+2];
    if(r>g*1.6&&r>b*1.6&&r>35&&px.data[i+3]){
     const light=Math.max(r,g,b);px.data[i]=light*tone[0];px.data[i+1]=light*tone[1];px.data[i+2]=light*tone[2];
    }
   }
   cx.putImageData(px,0,0);this.paints.push(cv);
  }
 }
 draw(s,profile,dt,W,H,ghost,training){
  this.W=W;this.H=H;this.horizon=H*.37;this.distance=s.distance;
  this.heading=this.slope(s.distance);
  if(!this.ready){this.cameraX=s.x*PLAYER_SCALE*.55;this.ready=true;}
  this.cameraX+=(s.x*PLAYER_SCALE*.55-this.cameraX)*(1-Math.exp(-dt*7));
  if(!this.paints)this.preparePaints();
  if(!this.pattern){this.pattern=this.ctx.createPattern(this.images.gravel,"repeat");this.grassPattern=this.ctx.createPattern(this.images.grass,"repeat");}
  const c=this.ctx;
  c.fillStyle="#aec4cf";c.fillRect(0,0,W,H);
  // Background never tracks the steering input. Only gentle heading parallax.
  const sky=this.images.panorama,bh=H*.46,sourceH=sky.height*.67,bw=Math.max(W+30,bh*sky.width/sourceH);
  c.drawImage(sky,0,0,sky.width,sourceH,(W-bw)/2-this.heading*W*.12,0,bw,bh);
  const fade=c.createLinearGradient(0,this.horizon-H*.055,0,this.horizon+1);
  fade.addColorStop(0,"#87947400");fade.addColorStop(1,"#879474");c.fillStyle=fade;c.fillRect(0,this.horizon-H*.055,W,H*.055+2);
  c.save();c.beginPath();c.rect(0,this.horizon,W,H-this.horizon);c.clip();
  c.fillStyle="#879474";c.fillRect(0,this.horizon,W,H-this.horizon);
  const first=Math.floor((s.distance+520)/3)*3;
  const stage=s.distance<900?0:s.distance<1920?1:2;
  for(let z=first;z>s.distance-4.8;z-=3){
   this.project(z,0,this.a);this.project(Math.max(s.distance-4.8,z-3),0,this.b);
   const a=this.a,b=this.b,h=b.y-a.y;
   const shade=0;
   c.fillStyle=stage===1?"rgb("+Math.round(108+shade)+","+Math.round(128+shade)+",87)":"rgb("+Math.round(126+shade)+","+Math.round(143+shade)+",96)";
   c.fillRect(0,a.y-.5,W,h+1);
   this.quad(a,b,a.w*1.14,b.w*1.14,stage===1?"#7d8361":"#969572");
   this.quad(a,b,a.w,b.w,stage===1?"#b0a38a":"#bdb095");
   if(h>1.0){
    const scale=(a.k+b.k)/128,depth=Math.max(.01,z-Math.max(s.distance-4.8,z-3));
    const m=this.textureMatrix;m.a=scale;m.b=0;m.c=(b.x-a.x)/(-depth*64);m.d=-h/(depth*64);m.e=a.x-m.c*z*64;m.f=a.y-m.d*z*64;
    c.save();c.beginPath();c.rect(0,a.y-.5,W,h+1);c.clip();
    this.grassPattern.setTransform(m);c.globalAlpha=.12;c.fillStyle=this.grassPattern;c.fillRect(0,a.y-1,W,h+2);c.restore();
    c.save();c.beginPath();c.moveTo(a.x-a.w,a.y-.5);c.lineTo(a.x+a.w,a.y-.5);c.lineTo(b.x+b.w,b.y+.5);c.lineTo(b.x-b.w,b.y+.5);c.closePath();c.clip();
    this.pattern.setTransform(m);c.globalAlpha=.12;c.fillStyle=this.pattern;c.fillRect(0,a.y-1,W,h+2);c.restore();
   }
   // Ground detail is projected from world space, so it never swims into the sky.
   if(z-s.distance<150){
    for(let j=0;j<7;j++){
     const hash=Math.sin(z*12.3+j*37.9)*43758.54,n=hash-Math.floor(hash);
     const xx=(j%2?1:-1)*(4.1+n*11),zz=z-1.8;
     this.project(zz,xx,this.p);const k=this.p.k;
     c.fillStyle=j%2?"#71834b":"#a5aa77";c.fillRect(this.p.x,this.p.y,Math.max(.6,k*.08),Math.max(.4,k*.035));
     if(k>8&&j<2){c.strokeStyle="#667b46";c.lineWidth=Math.max(.7,k*.016);c.beginPath();c.moveTo(this.p.x,this.p.y);c.lineTo(this.p.x-k*.03,this.p.y-k*.22);c.stroke();}
    }
   }
  }
  // A narrow atmospheric transition joins terrain and distant landscape.
  const haze=c.createLinearGradient(0,this.horizon,0,this.horizon+H*.035);
  haze.addColorStop(0,"#879474");haze.addColorStop(1,"#87947400");
  c.fillStyle=haze;c.fillRect(0,this.horizon,W,H*.035);
  // Clip only the ground. Trees and other upright objects extend above the horizon.
  c.restore();
  let pi=Math.min(this.scenery.length-1,Math.ceil((s.distance+300-12)/8.1));
  let oi=Math.min(s.objects.length-1,s.cursor+9);
  while(pi>=0||oi>=Math.max(0,s.cursor-1)){
   const prop=pi>=0?this.scenery[pi]:null,obj=oi>=Math.max(0,s.cursor-1)?s.objects[oi]:null;
   if(obj&&(!prop||obj.z>prop.z)){oi--;if(obj.z-s.distance>-4&&obj.z-s.distance<280)this.object(obj,s);}
   else if(prop){
    pi--;if(prop.z-s.distance<-4){pi=-1;continue;}
    if(prop.z-s.distance>280)continue;
    this.project(prop.z,prop.x,this.p);
    const im=this.images[prop.kind],width=prop.size*this.p.k*im.width/im.height;
    c.fillStyle="#25352b18";c.beginPath();c.ellipse(this.p.x,this.p.y,width*.28,width*.04,0,0,Math.PI*2);c.fill();
    this.sprite(im,this.p.x,this.p.y,width,clamp((300-prop.z+s.distance)/75,0,1));
   }else break;
  }
  if(s.goal-s.distance<250)this.finishGate(s.goal);
  if(profile.settings.ghost&&!training&&ghost.length){
   const g=ghost[Math.min(ghost.length-1,Math.floor(s.elapsed*10))];
   if(g&&g.d>s.distance+4&&g.d-s.distance<100){this.project(g.d,g.x*PLAYER_SCALE,this.p);this.sprite(this.paints?.[0],this.p.x,this.p.y,this.p.k*2.2,.22);}
  }
  this.project(s.distance,s.x*PLAYER_SCALE,this.p);
  const carW=Math.min(W*.39,195),groundY=this.p.y;
  const jump=s.jump>0?Math.sin((1.05-s.jump)/1.05*Math.PI)*H*.047:0;
  const carX=this.p.x,carY=groundY-jump;
  c.fillStyle=jump?"#18282022":"#18282044";c.beginPath();c.ellipse(carX,groundY-1,carW*(.45-jump/H*.8),carW*.055,0,0,Math.PI*2);c.fill();
  c.save();c.translate(carX,carY);
  const steer=s.steer||0;
  // A slight lean retains both tyre contact points; the cart never rotates as a flat card.
  c.transform(1,0,profile.settings.motion?-steer*.045:0,1,0,0);
  const art=this.paints?.[profile.paint]||this.images["cart-rear"];
  c.drawImage(art,-carW/2,-carW*art.height/art.width,carW,carW*art.height/art.width);
  if(s.speed>2){
   for(const side of [-1,1]){
    c.save();const cx=side*carW*.406,cy=-carW*.17,rw=carW*.071,rh=carW*.156;
    c.beginPath();c.ellipse(cx,cy,rw,rh,0,0,Math.PI*2);c.clip();
    c.strokeStyle="#abb0a21e";c.lineWidth=Math.max(.7,carW*.009);
    const phase=(s.distance*.23)%1;
    for(let n=0;n<7;n++){const y=cy-rh+((n+phase)/7)*rh*2;c.beginPath();c.moveTo(cx-rw,y);c.quadraticCurveTo(cx,y+carW*.015,cx+rw,y);c.stroke();}
    c.restore();
   }
  }
  c.restore();
  // HUD contrast only, with no speed lines, flashes or animated sky layers.
  const top=c.createLinearGradient(0,0,0,H*.24);top.addColorStop(0,"#152c3d99");top.addColorStop(1,"#152c3d00");
  c.fillStyle=top;c.fillRect(0,0,W,H*.24);
  this.telemetry={carX,carY,groundY,cameraX:this.cameraX,horizon:this.horizon,roadX:this.project(s.distance,0,this.p).x};
 }
 object(o,s){
  this.project(o.z,o.x*PLAYER_SCALE,this.p);const {x,y,k}=this.p,c=this.ctx;
  if(o.kind==="rock"){c.fillStyle="#26312133";c.beginPath();c.ellipse(x,y,k*.55,k*.09,0,0,Math.PI*2);c.fill();this.sprite(this.images.rock,x,y,k*1.25);return;}
  if(o.kind==="coin"){
   const r=Math.max(1.5,k*.25);c.fillStyle="#be8d36";c.beginPath();c.ellipse(x,y-k*.65,r*.75,r,0,0,Math.PI*2);c.fill();
   c.strokeStyle="#f4db8c";c.lineWidth=Math.max(.6,r*.15);c.stroke();return;
  }
  if(o.kind==="ramp"){
   const w=k*.7;c.fillStyle="#876945";c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x+w*.82,y-k*.34);c.lineTo(x-w*.82,y-k*.34);c.closePath();c.fill();
   c.strokeStyle="#bca07c";c.lineWidth=Math.max(.6,k*.025);for(let j=1;j<4;j++){c.beginPath();c.moveTo(x-w*.85,y-k*j*.08);c.lineTo(x+w*.85,y-k*j*.08);c.stroke();}return;
  }
  if(o.kind==="gate"){
   c.strokeStyle="#385d46";c.lineWidth=Math.max(1,k*.06);c.beginPath();c.moveTo(x-k*.7,y);c.lineTo(x-k*.7,y-k*1.7);c.moveTo(x+k*.7,y);c.lineTo(x+k*.7,y-k*1.7);c.stroke();
   c.fillStyle="#d6dcc0";c.fillRect(x-k*.7,y-k*1.7,k*.37,k*.46);c.fillRect(x+k*.33,y-k*1.7,k*.37,k*.46);
  }
 }
 finishGate(z){
  this.project(z,0,this.p);const p=this.p,c=this.ctx,w=p.w;
  c.fillStyle="#253d30";c.fillRect(p.x-w,p.y-4*p.k,.12*p.k,4*p.k);c.fillRect(p.x+w,p.y-4*p.k,.12*p.k,4*p.k);
  c.fillStyle="#ece5d6";c.fillRect(p.x-w,p.y-4*p.k,w*2,p.k*.8);
  c.fillStyle="#254236";c.font="800 "+Math.max(5,p.k*.45)+"px Display";c.textAlign="center";c.fillText("BELLWALD",p.x,p.y-3.45*p.k);
 }
}

