
const colors=["#e0a654","#77b39b","#80b5d9","#d68c70","#b5b080","#be9cc8"];
const blooms=["Alpenrose","Enzian","Edelweiss","Arnika"];
const foods=["Brot","Käse","Apfel","Tee"];
function box(c,x,y,w,h,color="#234c40",r=12){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function text(c,t,x,y,size=16,color="#fff2d9",align="center"){c.fillStyle=color;c.font="700 "+size+"px Arial";c.textAlign=align;c.fillText(t,x,y);}
function line(c,pts,color,w){c.strokeStyle=color;c.lineWidth=w;c.lineCap="round";c.lineJoin="round";c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function flower(c,x,y,type,r=21){
 c.save();c.translate(x,y);const count=[6,5,9,12][type],col=["#d97c9d","#77a5ed","#edece1","#e9c85f"][type];
 for(let i=0;i<count;i++){c.save();c.rotate(i*Math.PI*2/count);c.fillStyle=col;c.beginPath();c.ellipse(0,-r*.58,r*.24,r*.63,0,0,Math.PI*2);c.fill();c.restore();}
 dot(c,0,0,r*.26,type===3?"#9a682d":"#e2bd64");c.restore();
}
function food(c,x,y,i,size=35){
 c.save();c.translate(x,y);
 if(i===0){box(c,-size/2,-size*.32,size,size*.65,"#c69a5c",size*.28);line(c,[[-8,-7],[-3,6]],"#f4d59d",3);line(c,[[4,-7],[9,6]],"#f4d59d",3);}
 if(i===1){c.fillStyle="#f2ce6e";c.beginPath();c.moveTo(-size/2,size/3);c.lineTo(size/2,size/3);c.lineTo(size/2,-size/3);c.closePath();c.fill();dot(c,8,4,3,"#d7a34c");dot(c,1,9,2,"#d7a34c");}
 if(i===2){dot(c,-5,0,size*.34,"#c95646");dot(c,5,0,size*.34,"#d96e58");line(c,[[0,-10],[3,-23]],"#6c5432",3);c.fillStyle="#92b36a";c.beginPath();c.ellipse(9,-18,8,4,-.6,0,7);c.fill();}
 if(i===3){c.strokeStyle="#e5d7b8";c.lineWidth=4;c.strokeRect(9,-8,13,14);box(c,-15,-14,30,32,"#e5d7b8",5);box(c,-12,-12,24,5,"#84572d",3);line(c,[[-5,-20],[-8,-26],[-4,-32]],"#ddd4b488",2);}
 c.restore();
}
export function drawMini(c,s,images){
 c.save();c.clearRect(0,0,360,420);
 const bg=c.createLinearGradient(0,0,0,420);bg.addColorStop(0,"#214a53");bg.addColorStop(1,"#102b24");c.fillStyle=bg;c.fillRect(0,0,360,420);
 if(images.panorama){c.globalAlpha=.32;c.drawImage(images.panorama,-60,0,480,270);c.globalAlpha=1;}
 const floor=c.createLinearGradient(0,190,0,420);floor.addColorStop(0,"#14382a00");floor.addColorStop(1,"#102b24");c.fillStyle=floor;c.fillRect(0,190,360,230);
 if(s.id==="balance"){
  const x=180+s.tilt*105;line(c,[[0,90],[360,65]],"#d7d5be",3);line(c,[[x,78],[x,145]],"#bbb9a5",5);
  c.save();c.translate(x,200);c.rotate(s.tilt*.15);box(c,-58,-58,116,123,"#091f1b",18);box(c,-54,-55,108,112,"#b9563e",15);box(c,-44,-42,88,49,"#acd0d5",8);line(c,[[0,-42],[0,7]],"#f4e4bd",4);box(c,-40,26,80,8,"#edbe73",3);text(c,"BELLWALD",0,57,11);c.restore();
  box(c,40,331,280,16,"#0d201c",8);box(c,140,331,80,16,"#6ca888",8);dot(c,180+s.tilt*125,339,11,"#f5ca7a");
  text(c,"WIND AUSGLEICHEN",180,302,13);text(c,Math.floor(s.score)+" / "+s.goal,180,383,22);
 }
 if(s.id==="jump"){
  box(c,0,320,360,100,"#637952",0);line(c,[[0,320],[360,320]],"#a5af80",4);
  if(images.tree){c.globalAlpha=.65;c.drawImage(images.tree,255,120,95,180);c.globalAlpha=1;}
  for(const o of s.items){if(images.rock)c.drawImage(images.rock,o.x-24,283,48,37);}
  c.save();c.translate(90,s.y);line(c,[[0,-22],[-12,0]],"#d0b285",8);line(c,[[0,-22],[14,-2]],"#d0b285",8);box(c,-12,-48,24,30,"#dfb75e",6);dot(c,0,-59,12,"#ecd6b2");box(c,-15,-72,30,10,"#204a42",5);c.restore();
  text(c,"DEN RICHTIGEN MOMENT FINDEN",180,65,12);
 }
 if(s.id==="slalom"){
  c.fillStyle="#dce6dc";c.beginPath();c.moveTo(115,0);c.lineTo(245,0);c.lineTo(355,420);c.lineTo(5,420);c.fill();
  for(const o of s.items){const gap=66-s.level*10;for(const sign of [-1,1]){const x=o.x+sign*gap;line(c,[[x,o.y-34],[x,o.y+6]],"#34594b",4);box(c,x+(sign<0?0:-26),o.y-34,26,18,"#c96d4d",2);}}
  line(c,[[s.x-9,320],[s.x-9,353]],"#a6533d",5);line(c,[[s.x+9,320],[s.x+9,353]],"#a6533d",5);dot(c,s.x,324,12,"#e3b958");dot(c,s.x,307,8,"#284e45");
 }
 if(s.id==="marmot"){
  text(c,"MURMELTIERE FOTOGRAFIEREN",180,48,13);
  for(let i=0;i<9;i++){
   const x=70+i%3*110,y=130+Math.floor(i/3)*105;c.fillStyle="#071c17";c.beginPath();c.ellipse(x,y+18,40,17,0,0,7);c.fill();
   if(i===s.hole){
    const fur=c.createRadialGradient(x-9,y-14,4,x,y,37);fur.addColorStop(0,s.owl?"#d2c5a9":"#c3a17a");fur.addColorStop(1,s.owl?"#736a56":"#70543c");
    box(c,x-27,y-25,54,58,fur,24);
    if(s.owl){dot(c,x-13,y-16,15,"#dfd9b8");dot(c,x+13,y-16,15,"#dfd9b8");dot(c,x-13,y-16,5,"#202d24");dot(c,x+13,y-16,5,"#202d24");c.fillStyle="#cda958";c.beginPath();c.moveTo(x-5,y-4);c.lineTo(x+5,y-4);c.lineTo(x,y+5);c.fill();}
    else{dot(c,x-21,y-29,10,"#927351");dot(c,x+21,y-29,10,"#927351");dot(c,x-10,y-12,3,"#131e18");dot(c,x+10,y-12,3,"#131e18");dot(c,x,y+1,7,"#503d2e");line(c,[[x,y+7],[x,y+15]],"#ede0bb",3);}
   }
  }
 }
 if(s.id==="pack"){
  box(c,44,32,272,276,"#8f744e",25);box(c,54,44,252,252,"#0b2722",10);
  for(let i=0;i<16;i++){const x=60+i%4*60,y=50+Math.floor(i/4)*60;box(c,x+2,y+2,56,56,s.board[i]>=0?colors[s.board[i]]:"#264b40",6);}
  s.pieces.forEach((p,i)=>{const x=15+i%3*110,y=320+Math.floor(i/3)*50;box(c,x,y,105,45,p.placed?"#19392f":i===s.selected?"#ad8546":"#355b4d",7);text(c,p.name,x+52,y+16,11,p.placed?"#8ba69a":"#fff4df");
   if(!p.placed)for(const [a,b]of p.cells)box(c,x+40+a*7,y+22+b*7,6,6,colors[i],1);
  });
 }
 if(s.id==="stone"){
  const water=c.createLinearGradient(0,50,0,420);water.addColorStop(0,"#5a9d9f");water.addColorStop(1,"#154e56");c.fillStyle=water;c.fillRect(0,90,360,330);
  c.strokeStyle="#cce7dd25";c.lineWidth=1;for(let i=0;i<13;i++){c.beginPath();for(let x=0;x<=360;x+=10){const y=105+i*24+Math.sin(x/35+s.t+i)*3;if(!x)c.moveTo(x,y);else c.lineTo(x,y);}c.stroke();}
  c.strokeStyle="#f1ce78";c.lineWidth=5;c.beginPath();c.ellipse(s.tx,s.ty,28,18,0,0,7);c.stroke();c.strokeStyle="#edf0db66";c.lineWidth=1;c.beginPath();c.ellipse(s.tx,s.ty,36,23,0,0,7);c.stroke();
  if(s.drag){line(c,[[s.dx,s.dy],[s.x,s.y]],"#f5dfa1",3);dot(c,s.dx,s.dy,6,"#f5dfa1");}
  c.fillStyle="#b2b4a3";c.beginPath();c.ellipse(s.x,s.y,14,9,-.3,0,7);c.fill();text(c,"ZIEHEN. ZIELEN. LOSLASSEN.",180,45,13);
 }
 if(s.id==="bridge"){
  text(c,s.preview?"FOLGE MERKEN":"DEINE FOLGE",180,54,23);text(c,s.preview?"Schau genau hin.":s.index+" / "+s.seq.length+" Tritte",180,82,14);
  line(c,[[30,140],[30,350]],"#bca67b",4);line(c,[[330,140],[330,350]],"#bca67b",4);
  const flash=s.preview&&s.show%s.seq.length<100?Math.floor(s.show/.7):-1;
  const lit=s.preview&&s.show%.7<.5?s.seq[flash]:s.flash>0?s.lit:-1;
  for(let i=0;i<6;i++){const x=80+i%3*100,y=195+Math.floor(i/3)*100;box(c,x-38,y-36,76,76,"#493d2d",8);box(c,x-38,y-40,76,72,i===lit?"#e9bd68":"#9b8058",8);line(c,[[x-28,y-18],[x+28,y-18]],"#352f2433",2);text(c,i+1,x,y+9,27,i===lit?"#253f32":"#f4e8ce");}
 }
 if(s.id==="tune"){
  box(c,35,82,290,263,"#122d28",26);box(c,51,100,258,105,"#aec29b",9);
  const strength=Math.max(0,1-Math.abs(s.p-s.target)*4);for(let i=0;i<12;i++)box(c,64+i*19,183-i*3,12,12+i*3,i/12<strength?"#335e42":"#8a9f7d",2);
  text(c,(87.5+s.p*20).toFixed(1)+" MHz",180,129,23,"#254533");text(c,"EMPFANG",180,229,12);
  line(c,[[40,280],[320,280]],"#728d79",6);dot(c,40+s.p*280,280,22,"#dfb767");box(c,65,316,230*s.hold/2,7,"#8bb89c",3);
  text(c,"SIGNAL ZWEI SEKUNDEN HALTEN",180,379,12);
 }
 if(s.id==="slide"){
  for(let i=0;i<9;i++){const v=s.board[i],x=54+i%3*84,y=60+Math.floor(i/3)*84;box(c,x+2,y+5,80,80,"#0a211a",7);if(v){box(c,x+2,y+1,80,80,"#9d8159",7);
    if(images.chalet){c.save();c.beginPath();c.roundRect(x+4,y+3,76,76,5);c.clip();c.drawImage(images.chalet,((v-1)%3)*images.chalet.width/3,Math.floor((v-1)/3)*images.chalet.height/3,images.chalet.width/3,images.chalet.height/3,x+4,y+3,76,76);c.restore();}
    box(c,x+7,y+7,27,27,"#14362de6",6);text(c,v,x+21,y+27,17);
   }}
  text(c,"1  2  3    /    4  5  6    /    7  8",180,366,17);
 }
 if(s.id==="weather"){
  dot(c,180,140,47,"#efcb7c");for(let i=0;i<7;i++)dot(c,45+i*45,180+Math.sin(i)*14,28,"#b7cdd0");
  box(c,25,277,310,54,"#0e2e26",12);const width=.11-s.level*.022;box(c,25+(s.target-width)*310,279,width*620,50,"#76ae8a",6);
  line(c,[[25+s.p*310,269],[25+s.p*310,338]],"#f9e8ba",5);text(c,"DEIN WETTERFENSTER",180,80,18);text(c,"Im grünen Bereich starten",180,378,15);
 }
 if(s.id==="rope"){
  const r=s.rock;if(images.rock)c.drawImage(images.rock,r.x-5,r.y-8,r.w+10,r.h+12);else box(c,r.x,r.y,r.w,r.h,"#8b9082",20);
  if(s.path.length>1){line(c,s.path,"#433e2f",7);line(c,s.path,"#e6c782",4);}
  s.points.forEach(([x,y],i)=>{dot(c,x,y,24,i<=s.score?"#8cb39a":"#c8ad70");dot(c,x,y,19,"#21473a");text(c,i+1,x,y+7,20);});
  text(c,"GEMEINSAM SICHERN",180,35,13);
 }
 if(s.id==="flowers"){
  box(c,78,15,204,72,"#234b3fe8",14);flower(c,110,51,s.target,22);text(c,blooms[s.target],200,56,17);
  s.field.forEach((v,i)=>flower(c,60+i%4*80,130+Math.floor(i/4)*75,v,24));
 }
 if(s.id==="serve"){
  box(c,25,32,310,149,"#ecdfc0",14);text(c,"PICKNICK "+(s.score+1),180,63,14,"#43513b");
  const gap=64,start=180-(s.order.length-1)*gap/2;s.order.forEach((v,i)=>{food(c,start+i*gap,106,v,34);if(i<s.index)box(c,start+i*gap-19,143,38,5,"#68957b",2);text(c,i+1,start+i*gap,165,11,"#445541");});
  for(let i=0;i<4;i++){const x=92+i%2*176,y=248+Math.floor(i/2)*90;box(c,x-72,y-33,144,76,"#284e40",12);food(c,x-29,y-2,i,36);text(c,foods[i],x+30,y+4,14);}
 }
 if(s.id==="pipes"){
  text(c,"ZULAUF",70,40,12);text(c,"AUSLAUF",278,356,12);line(c,[[25,97],[52,97]],"#77bbc1",8);line(c,[[308,289],[335,289]],"#bfaa78",8);
  for(let i=0;i<16;i++){const x=52+i%4*64,y=65+Math.floor(i/4)*64,xx=x+32,yy=y+32;box(c,x+2,y+2,60,60,"#1d3d33",9);
   const col=s.wet.includes(i)?"#8ac5c7":"#bda578";for(const[bit,dx,dy]of[[1,0,-32],[2,32,0],[4,0,32],[8,-32,0]])if(s.board[i]&bit){line(c,[[xx,yy],[xx+dx,yy+dy]],"#102820",16);line(c,[[xx,yy],[xx+dx,yy+dy]],col,10);}dot(c,xx,yy,7,col);
  }
 }
 if(s.id==="flight"){
  for(const o of s.items){const gap=85-s.level*12;box(c,o.x-22,-20,44,o.y-gap+20,"#7f887b",8);box(c,o.x-22,o.y+gap,44,440-o.y-gap,"#777f71",8);line(c,[[o.x-15,0],[o.x-4,o.y-gap-20]],"#b8bba044",3);}
  c.save();c.translate(90,s.y);c.rotate(s.vy*.0012);const wing=s.held?Math.sin(s.t*15)*8:0;c.fillStyle="#e0cba5";c.beginPath();c.moveTo(-28,-10-wing);c.lineTo(-8,-2);c.lineTo(2,-10);c.lineTo(8,-5);c.lineTo(30,-14-wing);c.lineTo(12,8);c.lineTo(1,3);c.lineTo(-11,9);c.closePath();c.fill();c.restore();
  text(c,"MIT DEM WIND",180,34,13);
 }
 if(s.flash>0&&s.note){box(c,38,389,284,26,s.good?"#204d3dee":"#733c32ee",9);text(c,s.note,180,407,12);}
 c.restore();
}

