const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const root=path.resolve(__dirname,'../public');
 const server=http.createServer((req,res)=>{
  const requested=new URL(req.url,'http://local').pathname;
  const file=path.join(root,requested==='/'?'index.html':requested);
  try{res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}
  catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:650},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const base=process.env.GAME_URL||'http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/?debug=1',{waitUntil:'networkidle'});
  await page.locator('#enter').tap();await page.locator('#play').tap();
  await page.waitForFunction(()=>window.__game?.state.phase==='running');
  const cd=await page.context().newCDPSession(page);
  const touch=async(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]});
  const phase=()=>page.evaluate(()=>__game.state.phase);
  const x0=await page.evaluate(()=>__game.state.x);
  await touch('touchStart',140,410);
  for(let i=1;i<=8;i++){
   await touch('touchMove',140+i*12,410);
   if(i===4)await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
   await page.waitForTimeout(60);
  }
  await page.waitForTimeout(200);
  assert.equal(await phase(),'running','visible window blur must not pause steering');
  assert.ok(await page.evaluate(()=>__game.state.x)>x0+.25,'drag must continue through blur');
  await touch('touchEnd');
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.equal(await phase(),'running','visible blur without a drag must not open pause');
  // Dragging vertically on the game must not scroll the page or open the menu.
  await touch('touchStart',190,350);
  for(let i=1;i<=6;i++){await touch('touchMove',190,350+i*28);await page.waitForTimeout(35);}
  await touch('touchEnd');assert.equal(await phase(),'running');
  assert.equal(await page.evaluate(()=>scrollY),0);
  // A swipe beginning on Pause and returning to it is not a tap.
  const box=await page.locator('#pause').boundingBox(),px=box.x+box.width/2,py=box.y+box.height/2;
  await touch('touchStart',px,py);await touch('touchMove',px,py+65);await touch('touchMove',px,py);await touch('touchEnd');
  await page.waitForTimeout(80);assert.equal(await phase(),'running','swipe on Pause must be rejected');
  // Steering capture owns the gesture, even if it ends on Pause.
  await touch('touchStart',190,350);await touch('touchMove',px,py);await touch('touchEnd');
  await page.waitForTimeout(80);assert.equal(await phase(),'running','steering release over Pause must not click it');
  await touch('touchStart',190,350);await touch('touchCancel');
  await page.locator('#pause').tap();assert.equal(await phase(),'paused','deliberate pause tap still works');
  const d=await page.evaluate(()=>__game.state.distance);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>__game.state.distance),d);
  await page.locator('#resume').tap();assert.equal(await phase(),'running');
  // Real lifecycle signals retain the automatic pause protection.
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await phase(),'paused','hidden app must pause');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await page.locator('#resume').tap();
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));assert.equal(await phase(),'paused');
  await page.locator('#restart').tap();await page.waitForFunction(()=>__game.state.phase==='running');
  await page.evaluate(()=>__game.step(230));await page.waitForTimeout(50);
  if(process.env.REVIEW_IMAGE)await page.screenshot({path:process.env.REVIEW_IMAGE,type:'jpeg',quality:85});
  // Pixel regression: actual tree sprites must contribute pixels ABOVE the horizon.
  const crowns=await page.evaluate(async()=>{
   const {RaceRenderer}=await import('/renderer.js?v=3'),{setup}=await import('/rules.js?v=2');
   const images={};await Promise.all(['panorama','gravel','grass','tree','chalet','rock','cart-rear'].map(name=>new Promise((r,j)=>{const im=new Image();im.onload=()=>{images[name]=im;r();};im.onerror=j;im.src='/assets/'+name+'.webp';})));
   const s={...setup(['p']),distance:130,speed:35},profile={paint:0,settings:{motion:false,ghost:false}};
   const render=()=>{const canvas=document.createElement('canvas');canvas.width=390;canvas.height=650;new RaceRenderer(canvas,images).draw(s,profile,1/60,390,650,[],true);return canvas.getContext('2d').getImageData(0,0,390,Math.floor(650*.37)-3).data;};
   const withTrees=render();const empty=document.createElement('canvas');empty.width=images.tree.width;empty.height=images.tree.height;images.tree=empty;
   const withoutTrees=render();let changed=0;
   for(let i=0;i<withTrees.length;i+=4)if(Math.abs(withTrees[i]-withoutTrees[i])+Math.abs(withTrees[i+1]-withoutTrees[i+1])+Math.abs(withTrees[i+2]-withoutTrees[i+2])>20)changed++;
   return changed;
  });
  assert.ok(crowns>500,'tree crowns above horizon were clipped: '+crowns);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:'passed',viewport:'390x650',treePixelsAboveHorizon:crowns,checks:['steering through blur','vertical drag','pause swipe guard','steering ends over pause','touch cancellation','intentional pause and resume','hidden app pause','pagehide pause','full tree crowns'],errors}));
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

