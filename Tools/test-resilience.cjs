'use strict';
const {launch,open,root,url}=require('./ego.cjs');
const {devices}=require('playwright');
const {PNG}=require('pngjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const bank=require('../AcornMath/Core/Bank.json');
const key='cn.acornmath.jijiao.v2';
const stages=[];
const ok=v=>{stages.push(v);console.log('PASS',v)};
const press=async(p,s)=>{await p.waitForTimeout(355);await p.locator(s).first().tap({timeout:3500})};
async function android(b){
 const android={...devices['Pixel 7']};delete android.defaultBrowserType;
 const c=await b.newContext({...android,offline:true,locale:'zh-CN',reducedMotion:'reduce'});
 const p=await c.newPage();p.setDefaultTimeout(4500);
 try{
  await p.goto(url);
  assert(await p.evaluate(()=>/Android/.test(navigator.userAgent)&&navigator.maxTouchPoints>0));
  await press(p,'[data-unit="0"]');await press(p,'[data-topic="4"]');
  for(const q of bank.questions.filter(q=>q.topic===4).slice(0,5)){
    assert.equal(await p.locator('h1').innerText(),q.prompt);
    await press(p,'[data-value="'+q.answer+'"]');
    await press(p,'[data-action=next]');
  }
  await press(p,'[data-action=report]');await p.reload();
  assert.deepEqual(await p.locator('.metric b').allInnerTexts(),['100%','0 题','0 次','0 题']);
  assert.equal(await p.locator('.score strong').innerText(),'5');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),412);
  ok('Pixel 7 / Android 14 profile on Ego · offline shopping stage, five questions, touch, reload and report');
 }finally{await c.close();}
}
async function storage(b){
 for(const mode of ['unavailable','damaged','quota']){
   const c=await b.newContext({offline:true,viewport:{width:390,height:840}});
   try{
     const p=await c.newPage();
     await p.addInitScript(({mode,key})=>{
       if(mode==='unavailable')Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('disabled')}});
       if(mode==='damaged')localStorage.setItem(key,'existing-unreadable-sample');
       if(mode==='quota')Storage.prototype.setItem=()=>{throw Error('quota')};
     },{mode,key});
     await p.goto(url);await p.locator('.kickoff').click();
     await p.waitForTimeout(350);await p.locator('[data-value="2"]').click();
     assert.equal(await p.locator('.score strong').innerText(),'1');
     assert.equal(await p.locator('.storage[role=alert]').count(),1);
     if(mode==='damaged')assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'existing-unreadable-sample');
     ok(mode+' local storage: warning visible, temporary practice still works and source preserved');
   }finally{await c.close()}
 }
}
async function multiTab(b){
 const {page:p,context}=await open(b,900,840,false);
 try{
   await p.locator('.kickoff').click();
   const other=await context.newPage();await other.goto(url);
   await p.waitForTimeout(350);await p.locator('[data-value="2"]').click();
   await other.waitForTimeout(400);await other.reload();
   assert.equal(await other.locator('.score strong').innerText(),'1');
   assert.equal(await other.locator('.answer:enabled').count(),0);
   await other.locator('[data-action=next]').click();await p.reload();
   assert.equal(await p.locator('h1').innerText(),bank.questions[1].prompt);
   ok('same-profile second tab restores answered and next states without adding a score');
 }finally{await context.close()}
}
const luminance=rgb=>rgb.reduce((s,v,i)=>{v/=255;return s+(v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))*[.2126,.7152,.0722][i]},0);
async function contrast(p,src){
 const ranges=await p.evaluate(()=>{
   const tree=document.createTreeWalker(document.querySelector('dialog[open]')||document.body,NodeFilter.SHOW_TEXT);const out=[];
   for(let n;n=tree.nextNode();){
     if(!n.nodeValue.trim()||!n.parentElement||n.parentElement.closest('script,style,.sr,.skip,svg'))continue;
     const st=getComputedStyle(n.parentElement);
     if(st.visibility!=='visible')continue;
     const range=document.createRange();range.selectNodeContents(n);
     for(const rect of range.getClientRects()){
       if(rect.width<2||rect.bottom<0||rect.top>innerHeight)continue;
       const size=parseFloat(st.fontSize),bold=parseInt(st.fontWeight)>=700;
       out.push({name:n.nodeValue.trim().slice(0,24),box:[rect.left,rect.top,rect.right,rect.bottom],rgb:st.color.match(/\d+/g).slice(0,3).map(Number),limit:(size>=24||size>=18.66&&bold)?3:4.5});
     }
   }
   return out;
 });
 const capture=async()=>PNG.sync.read(await p.screenshot({animations:'disabled'}));
 const picture=await capture();
 const s=await p.addStyleTag({content:'*{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'});
 const blank=await capture();await s.evaluate(el=>el.remove());
 let stats=[];
 for(const r of ranges){
  const [x1,y1,x2,y2]=r.box,base=luminance(r.rgb);const ratios=[];
  for(let y=Math.max(Math.floor(y1),0);y<Math.min(y2,picture.height);y++)
   for(let x=Math.max(Math.floor(x1),0);x<Math.min(x2,picture.width);x++){
     const i=(y*picture.width+x)*4;
     const ink=Array.from(picture.data.subarray(i,i+3)),bg=Array.from(blank.data.subarray(i,i+3));
     if(ink.some((n,c)=>Math.abs(n-r.rgb[c])>50)||!ink.some((n,c)=>Math.abs(n-bg[c])>30))continue;
     const back=luminance(bg);ratios.push((Math.max(back,base)+.05)/(Math.min(back,base)+.05));
   }
  if(ratios.length>3){ratios.sort((a,b)=>a-b);stats.push({src,text:r.name,ratio:+ratios[0].toFixed(2),required:r.limit});}
 }
 return stats;
}
async function colors(b){
 const all=[];
 for(const width of [320,390,768,1440]){
  const {page:p,context:c}=await open(b,width,900);
  try{
   const scan=async name=>all.push(...await contrast(p,width+'-'+name));
   const click=async sel=>{await p.waitForTimeout(350);await p.locator(sel).first().click()};
   await scan('map');
   if(width===768||width===320)continue;
   await click('[data-action=help]');await scan('help');await p.keyboard.press('Escape');
   await click('.kickoff');await scan('quiz');await click('[data-value="0"]');await scan('mistake');
   await click('[data-action=hint]');await scan('hint');await click('[data-value="2"]');await scan('corrected');
   await click('[data-action=unit]');await scan('lesson');await click('[data-action=book]');await scan('book');
   await click('[data-action=report]');await scan('report');
  }finally{await c.close()}
 }
 fs.writeFileSync(path.join(root,'QA','contrast.json'),JSON.stringify(all,null,2));
 const failures=all.filter(x=>x.ratio<x.required);
 if(failures.length)console.log(failures.slice(0,14));
 console.log('sampled runs:',all.length,'below target:',failures.length);
 assert.equal(failures.length,0);assert(all.length>80);ok('rendered contrast samples on backgrounds including forest art');
}
(async()=>{
 const b=await launch();
 try{
   console.log('engine',b.version());
   const r=await Promise.allSettled([android(b),storage(b),multiTab(b),colors(b)]);
   for(const x of r)if(x.status==='rejected'){process.exitCode=1;console.error(x.reason)}
   if(!process.exitCode)fs.writeFileSync(path.join(root,'QA','resilience.txt'),stages.join('\n')+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
