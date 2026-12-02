
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const root=path.resolve(__dirname,'../public');const server=http.createServer((req,res)=>{const f=path.join(root,new URL(req.url,'http://local').pathname);const file=f.endsWith('/')?f+'index.html':f;try{res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:650},hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const base=process.env.GAME_URL||'http://127.0.0.1:'+server.address().port;
  await p.goto(base+'/?debug=1',{waitUntil:'networkidle'});await p.locator('#enter').tap();await p.screenshot({path:'/tmp/bellwald-mini-menu.jpg',type:'jpeg',quality:82});
  assert.ok(await p.locator('#arcade-play').isVisible());await p.locator('#arcade-play').tap();
  assert.equal(await p.locator('[data-game]').count(),16);await p.screenshot({path:'/tmp/bellwald-mini-library.jpg',type:'jpeg',quality:82});
  const ids=await p.evaluate(()=>__mini.games.map(g=>g.id));
  for(const id of ids){
   await p.locator('[data-game="'+id+'"]').tap();assert.equal(await p.evaluate(()=>__mini.mode),'brief');
   assert.ok((await p.locator('.mini-brief-copy p').innerText()).length>50);
   await p.locator('[data-do="start"]').tap();await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>__mini.mode),'playing');
   if(id==='balance'){
    const cd=await p.context().newCDPSession(p);const b=await p.locator('[data-do="pause"]').boundingBox();const x=b.x+b.width/2,y=b.y+b.height/2;
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+65}]});
    await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await p.evaluate(()=>__mini.mode),'playing','pause rejects a swipe');
   }
   const cv=await p.locator('#mini-board').boundingBox();assert.ok(cv.height>200,id+' board too small');
   await p.screenshot({path:'/tmp/bellwald-mini-'+id+'.jpg',type:'jpeg',quality:78});
   await p.locator('[data-do="pause"]').tap();const t=await p.evaluate(()=>__mini.state.time);await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>__mini.state.time),t);
   await p.locator('[data-do="resume"]').tap();await p.waitForTimeout(60);
   await p.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await p.evaluate(()=>__mini.mode),'playing');
   await p.locator('[data-do="pause"]').tap();await p.locator('.mini-modal [data-do="library"]').tap();
  }
  // Win a round through actual canvas taps and verify its persisted result.
  await p.locator('[data-game="flowers"]').tap();await p.locator('[data-do="start"]').tap();
  for(let i=0;i<8;i++){
   const a=await p.evaluate(()=>{const s=__mini.state,idx=s.field.indexOf(s.target),r=document.querySelector('#mini-board').getBoundingClientRect(),k=Math.min(r.width/360,r.height/420);return {x:r.left+(r.width-360*k)/2+(60+idx%4*80)*k,y:r.top+(r.height-420*k)/2+(130+Math.floor(idx/4)*75)*k};});
   await p.touchscreen.tap(a.x,a.y);
  }
  assert.equal(await p.evaluate(()=>__mini.mode),'result');assert.equal(await p.evaluate(()=>__mini.records.flowers.won),true);
  await p.locator('[data-do="next"]').tap();assert.equal(await p.evaluate(()=>__mini.state.id),'serve');
  await p.reload({waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>__mini.records.flowers.won),true);
  await p.locator('#enter').tap();await p.locator('#arcade-play').tap();await p.locator('[data-filter="Köpfchen"]').tap();assert.equal(await p.locator('[data-game]').count(),4);
  await p.locator('[data-do="exit"]').tap();await p.locator('#play').tap();await p.waitForFunction(()=>__game.state.phase==='running');assert.ok(await p.locator('#race').isVisible());
  await p.locator('#pause').tap();await p.locator('#quit').tap();await p.setViewportSize({width:320,height:568});await p.locator('#arcade-play').tap();await p.locator('[data-filter="Alle"]').tap();await p.locator('[data-game="pack"]').tap();await p.locator('[data-do="start"]').tap();
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);
  await p.screenshot({path:'/tmp/bellwald-mini-small.jpg',type:'jpeg',quality:82});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'passed',games:ids.length,checks:['16 catalog entries','15 playable boards','instructions','pause and resume','blur safety','real touch win','saved record survives reload','next game','category filter','original cart race','320x568 layout'],errors}));
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

