// Run with a locally installed Chromium-based browser and Playwright. Uses only isolated, offline contexts.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {open,snap,launch,root}=require('./ego.cjs');
const {questions,levels,units}=require('../AcornMath/Core/Bank.json');
const log=[];
const say=s=>{console.log('PASS',s);log.push(s)};
const qAt=(topic,i)=>questions.filter(q=>q.topic===topic)[i];
const action=(p,n)=>p.locator('[data-action="'+n+'"]').first();
const option=(p,n)=>p.locator('button.answer[data-value="'+n+'"]');
const heading=p=>p.locator('#heading').innerText();
const txt=p=>p.locator('main').innerText();
const jump=async(p,l,mobile=true)=>{await p.waitForTimeout(350);await l[mobile?'tap':'click']()};
async function audit(p,label){
  const trace=await p.evaluate(()=>{
    const result=[];
    if(document.documentElement.scrollWidth>innerWidth+1)result.push('overflow '+document.documentElement.scrollWidth+'/'+innerWidth);
    const targets=[...document.querySelectorAll('button,summary')].filter(n=>n.getClientRects().length>0);
    for(const b of targets){
      const r=b.getBoundingClientRect(),name=b.getAttribute('aria-label')||b.textContent;
      if(!name.trim())result.push('missing name');
      if(r.width<43.9||r.height<43.9)result.push([name,'small hit area',r.width,r.height]);
      if(r.x<-.1||r.right>innerWidth+.1)result.push([name,'out of viewport']);
    }
    if(document.querySelectorAll('main h1').length!==1)result.push('h1 count');
    if(!document.querySelector('[role=status][aria-live=polite]'))result.push('live region');
    if(document.documentElement.lang!=='zh-CN')result.push('language');
    if(document.querySelectorAll('img:not([alt])').length)result.push('image alternative');
    return result;
  });
  assert.deepEqual(trace,[],label+': '+JSON.stringify(trace));
}
const key='cn.acornmath.jijiao.v2';
const tab=(p,n)=>p.locator('.tabs [data-action="'+n+'"]');
const unit=(p,n)=>p.locator('.chapter[data-unit="'+n+'"]');
const volume=(p,n)=>p.locator('[data-volume="'+n+'"]');
const lesson=(p,n)=>p.locator('.point[data-topic="'+n+'"]');
const keypress=async(l)=>l.press('Enter');
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
async function checkMobile(browser){
  const {context,page:p,errors}=await open(browser,390,844);
  const tap=l=>jump(p,l);
  try {
    await p.evaluate(()=>localStorage.setItem('cn.acornmath.practice.v1','old-test-value'));
    assert(await p.evaluate(()=>navigator.maxTouchPoints>0));
    await audit(p,'home');await snap(p,'mobile');
    assert.equal(await p.locator('.chapter').count(),8);
    await tap(unit(p,0));await audit(p,'lessons');await snap(p,'lessons');
    await tap(lesson(p,0));await audit(p,'question');
    let q=qAt(0,0);assert.equal(await heading(p),q.prompt);
    const wrong=q.options.find(n=>n!==q.answer);
    await tap(option(p,wrong));await audit(p,'mistake');
    assert.equal(await p.locator('.answer:enabled').count(),0);
    assert((await txt(p)).includes(q.choices[wrong]));
    await p.reload();await tap(action(p,'hint'));await snap(p,'mistake-hint');
    assert.equal(await action(p,'hint').count(),0);
    assert.equal(await option(p,wrong).isEnabled(),false);
    await tap(option(p,q.answer));assert.match(await txt(p),/跟着提示/);
    await tap(action(p,'next'));await tap(action(p,'skip'));assert.match(await txt(p),/正确答案/);
    await tap(action(p,'next'));await tap(action(p,'hint'));
    q=qAt(0,2);await tap(option(p,q.answer));await tap(action(p,'next'));
    q=qAt(0,3);const point=await option(p,q.answer).boundingBox();
    const x=point.x+point.width/2,y=point.y+point.height/2;
    await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y);
    assert.equal(await p.locator('.score strong').innerText(),'1');
    assert.equal(await heading(p),q.prompt);
    await tap(action(p,'next'));await tap(option(p,qAt(0,4).answer));await tap(action(p,'next'));
    await audit(p,'summary');await snap(p,'mixed-summary');
    assert.match(await txt(p),/通关啦/);assert.match(await txt(p),/4 \/ 5/);
    await tap(action(p,'report'));await p.reload();
    await audit(p,'report');await snap(p,'mixed-report');
    assert.deepEqual(await p.locator('.metric b').allInnerTexts(),['67%','1 题','2 次','1 题']);
    assert((await p.locator('.metric small').allInnerTexts())[2].includes('2 / 2'));
    await tap(p.locator('details.by-unit summary').first());await audit(p,'expanded-report');
    assert((await p.locator('.stat-skill').first().innerText()).includes('2/3'));
    await tap(volume(p,1));assert.deepEqual(await p.locator('.metric b').allInnerTexts(),['—','0 题','0 次','0 题']);
    await tap(tab(p,'book'));assert.equal(await p.locator('.review').count(),0);
    await tap(volume(p,0));await audit(p,'book');await snap(p,'workbook');
    assert.equal(await p.locator('.review').count(),1);await tap(p.locator('button[data-tab=skipped]'));
    assert((await txt(p)).includes(qAt(0,1).prompt));
    await tap(p.locator('button[data-tab=open]'));await tap(p.locator('[data-kind=focus]'));
    assert.equal(await heading(p),qAt(0,0).prompt);
    const records=await saved(p),r=records.rounds.at(-1);
    assert.equal(r.ids.length,3);
    for(const id of r.ids){
      q=questions.find(q=>q.id===id);assert.equal(q.topic,0);assert.equal(await heading(p),q.prompt);
      await tap(option(p,q.answer));await tap(action(p,'next'));
    }
    await tap(action(p,'book'));await tap(p.locator('button[data-tab=solved]'));await p.reload();
    assert((await txt(p)).includes(qAt(0,0).prompt));
    await tap(tab(p,'map'));await tap(volume(p,1));await snap(p,'lower-mobile');
    await tap(unit(p,8));await tap(lesson(p,49));await audit(p,'clock');await snap(p,'clock');
    assert((await p.locator('.math-picture').getAttribute('alt')).includes('短针'));
    for(let i=0;i<5;i++){
      q=qAt(49,i);assert.equal(await heading(p),q.prompt);await tap(option(p,q.answer));await tap(action(p,'next'));
      if(i===1){await p.reload();await tap(action(p,'unit'));await tap(lesson(p,49));}
    }
    await tap(action(p,'report'));await p.reload();
    assert.deepEqual(await p.locator('.metric b').allInnerTexts(),['100%','0 题','0 次','0 题']);
    assert.equal(await p.evaluate(()=>localStorage.getItem('cn.acornmath.practice.v1')),'old-test-value');
    await tap(volume(p,0));assert.deepEqual(await p.locator('.metric b').allInnerTexts(),['83%','1 题','2 次','1 题']);
    assert.deepEqual(errors,[]);say('390 touch · wrong / hint / skip / rapid tap / topic review / two volume totals / resume / old storage preserved');
  }finally{await context.close()}
}
async function fullPath(browser){
  const {context,page:p,errors}=await open(browser,1366,768,false);
  try{
    await audit(p,'desktop');await snap(p,'desktop');
    await p.keyboard.press('Tab');assert.equal(await p.locator('.skip').evaluate(el=>document.activeElement===el),true);
    await keypress(action(p,'help'));assert(await p.locator('dialog').isVisible());
    await p.keyboard.press('Escape');
    await keypress(p.locator('.kickoff'));
    const seen=new Set();
    for(const l of levels){
      for(let i=0;i<5;i++){
        const q=qAt(l.id,i);
        assert.equal(await heading(p),q.prompt);
        assert.deepEqual(await p.locator('.answer').evaluateAll(x=>x.map(el=>el.getAttribute('aria-label'))),q.choices);
        if(q.diagram)assert(await p.locator('.math-picture').evaluate(el=>el.complete&&el.naturalWidth>0));
        if(i===0)await audit(p,'skill '+l.id);
        assert(!seen.has(q.id));seen.add(q.id);
        await p.keyboard.press(String(q.answer+1));assert(await p.locator('.success').isVisible());
        assert((await p.locator('.success').innerText()).includes(q.solution));
        await keypress(action(p,'next'));
      }
      assert.equal(await p.locator('.tally strong').innerText(),'5 / 5');
      if(l.id===48||l.id===94)assert.match(await heading(p),/全册/);
      if(l.id<94)await keypress(p.locator('.summary [data-kind=stage]'));
      if(l.id===48){assert.equal(await p.locator('.score strong').innerText(),'0');say('upper 49 skills / 245 answers, manual book transition');}
    }
    await keypress(action(p,'report'));await p.reload();
    assert.equal(await p.locator('.score strong').innerText(),'230');
    assert.equal(await p.locator('.by-unit').count(),8);
    await keypress(volume(p,0));assert.equal(await p.locator('.score strong').innerText(),'245');
    assert.deepEqual(errors,[]);assert.equal(seen.size,475);say('offline keyboard · both volumes · 95 stages · 475 answers and feedback · two complete badges · reload');
  }finally{await context.close()}
}
async function sizes(browser,w,h){
  const {context,page:p,errors}=await open(browser,w,h);
  try{
    await audit(p,'home '+w);
    for(let b of [0,1]){
      if(b)await keypress(volume(p,b));
      const current=units.filter(u=>u.book===b);
      assert.deepEqual(await p.locator('.chapter-name strong').allTextContents(),current.map(u=>u.name));
      for(const u of current){
        await keypress(unit(p,u.id));
        assert.equal(await heading(p),u.name);await audit(p,'unit '+u.id+' '+w);
        assert.deepEqual(await p.locator('.point-name strong').allTextContents(),levels.filter(l=>l.unit===u.id).map(l=>l.name));
        await keypress(tab(p,'map'));
      }
    }
    for(let id of [1,10,25,29,42,49,56,60,66,73,75,76,81,89,93]){
      const l=levels[id];await keypress(volume(p,l.book));await keypress(unit(p,l.unit));await keypress(lesson(p,id));
      await audit(p,'figure '+id+' '+w);
      if(w===390)await snap(p,'figure-'+id);
      await keypress(action(p,'unit'));await keypress(tab(p,'map'));
    }
    assert.deepEqual(errors,[]);say(`${w}x${h} · 16 directories in order · 15 representative topics · names, 44px targets, alt text and overflow`);
  }finally{await context.close()}
}
(async()=>{
  const b=await launch();
  try{
    console.log('Ego engine',b.version());
    const work=[checkMobile(b),fullPath(b),(async()=>{for(const [w,h] of [[320,568],[390,844],[412,915],[768,1024],[1440,900]])await sizes(b,w,h)})()];
    await Promise.all(work.map(p=>p.catch(e=>{console.error(e);process.exitCode=1})));
    if(!process.exitCode)fs.writeFileSync(path.join(root,'QA','browser.txt'),log.join('\n')+'\n');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
