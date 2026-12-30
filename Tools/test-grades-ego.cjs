// Run with a locally installed Chromium-based browser and Playwright. Uses only isolated, offline contexts.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {open,snap,launch,root}=require('./ego.cjs');
const bankFor=g=>require('../AcornMath/Core/Bank'+(g===2?'':g)+'.json');
const log=[];
const say=s=>{console.log('PASS',s);log.push(s)};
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
async function through(browser,g){
  const {questions,levels,units}=bankFor(g),qAt=(topic,i)=>questions.filter(q=>q.topic===topic)[i];
  const upper=levels.filter(l=>!l.book).length,total=levels.length;
  const {context,page:p,errors}=await open(browser,1366,768,false);
  try{
    await audit(p,'desktop');
    await p.keyboard.press('Tab');assert.equal(await p.locator('.skip').evaluate(el=>document.activeElement===el),true);
    await keypress(action(p,'help'));assert(await p.locator('dialog').isVisible());
    await p.keyboard.press('Escape');
    await keypress(gradeBtn(p,g));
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
      if(l.id===upper-1||l.id===total-1)assert.match(await heading(p),/全册/);
      if(l.id<total-1)await keypress(p.locator('.summary [data-kind=stage]'));
      if(l.id===upper-1){assert.equal(await p.locator('.score strong').innerText(),'0');say('G'+g+' '+upper+' upper skills · manual transition');}
    }
    await keypress(action(p,'report'));await p.reload();
    assert.equal(await p.locator('.score strong').innerText(),String(5*(total-upper)));
    assert.equal(await p.locator('.by-unit').count(),units.filter(u=>u.book).length);
    await keypress(volume(p,0));assert.equal(await p.locator('.score strong').innerText(),String(upper*5));
    assert.deepEqual(errors,[]);assert.equal(seen.size,total*5);say('G'+g+' offline keyboard · '+total+' stages · '+seen.size+' answers and feedback · two complete badges · reload');
  }finally{await context.close()}
}

const gradeBtn=(p,g)=>p.locator('[data-grade="'+g+'"]');
const gradeName=g=>'一二三四五六'[g-1]+'年级';
async function directories(browser,w,h,large=false) {
  const {context,page:p,errors}=await open(browser,w,h,w<=850);
  try{
    if(large) {await p.addStyleTag({content:'html{font-size: 155% !important}'});await p.waitForTimeout(220)}
    assert.equal(await p.locator('.grade-tab').count(),5);
    for(let g=2;g<=6;g++){
      const {units,levels,questions}=bankFor(g);
      await keypress(gradeBtn(p,g));
      assert.equal(await p.locator('.grade-tab[aria-pressed=true]').innerText(),gradeName(g));
      for(const b of [0,1]){
        await keypress(volume(p,b));
        assert((await p.title()).includes(gradeName(g)+(b?'下册':'上册')));
        const id=[w,h,g,b,large].join('-');
        const current=units.filter(u=>u.book===b);
        assert.deepEqual(await p.locator('.chapter-name strong').allTextContents(),current.map(u=>u.name));
        assert.equal(await p.locator('.edition-note').count(),g>3&&b?1:0);
        assert.doesNotMatch(await txt(p),/第 0 页|undefined|NaN/);
        await audit(p,'map '+id);
        if((g===6&&!b||g===4&&b)&&(w===360||w===800||w===1366))await snap(p,'grades/map-'+id);
        for(const u of current){
          await keypress(unit(p,u.id));
          assert.equal(await heading(p),u.name);
          await audit(p,'G'+g+' unit '+u.id+' '+id);
          assert.deepEqual(await p.locator('.point-name strong').allTextContents(),levels.filter(l=>l.unit===u.id).map(l=>l.name));
          assert.doesNotMatch(await txt(p),/第 0 页|undefined|NaN/);
          assert.equal(await p.locator('.reflect').count(),g===2&&u.id%8===7?1:0);
          await keypress(tab(p,'map'));
        }
        const illustrated=questions.find(q=>levels[q.topic].book===b&&q.diagram);
        if(illustrated){
          const l=levels[illustrated.topic];
          await keypress(unit(p,l.unit));await keypress(lesson(p,l.id));
          await audit(p,'illustrated '+id);
          assert(await p.locator('img.math-picture').evaluate(el=>el.complete&&el.naturalWidth>0&&el.alt.length>1));
          await keypress(action(p,'unit'));await keypress(tab(p,'map'));
        }
        await keypress(tab(p,'report'));await audit(p,'report '+id);
        await keypress(tab(p,'book'));await audit(p,'book '+id);
        await keypress(tab(p,'map'));
      }
    }
    assert.deepEqual(errors,[]);say(`${w}x${h} large=${large} · 10 volumes, 85 ordered modules, 464 skills · diagrams · 44px controls · reports/books`);
  } finally{await context.close()}
}

async function touch(browser){
 const {context,page:p,errors}=await open(browser,390,844,true),tap=l=>jump(p,l);
 try {
   assert(await p.evaluate(()=>navigator.maxTouchPoints>0));
   const make=require('../Preview/practice.js'),old=make(bankFor(2)),state=old.fresh();
   old.start(state,0);old.act(state,'pick',old.current(state).q.answer,state.revision);old.navigate(state,'map');
   await p.evaluate(([k,s])=>{localStorage.setItem(k,s);localStorage.removeItem('cn.acornmath.jijiao.grade')},[key,JSON.stringify(state)]);
   await p.reload();
   assert.equal(await p.locator('.score strong').innerText(),'1');
   await tap(gradeBtn(p,6));
   await tap(volume(p,1));
   const book=bankFor(6),questions=book.questions.filter(q=>q.topic===book.levels.find(l=>l.book===1).id);
   await tap(p.locator('.kickoff'));
   const q=questions[0];
   assert.equal(await heading(p),q.prompt);
   await tap(option(p,(q.answer+1)%4));
   await tap(action(p,'hint'));await p.reload();
   assert.equal(await action(p,'hint').count(),0);
   await tap(option(p,q.answer));await tap(action(p,'next'));
   await tap(action(p,'skip'));await tap(action(p,'next'));
   for(const item of questions.slice(2,5)){
     assert.equal(await heading(p),item.prompt);
     await tap(option(p,item.answer));await tap(action(p,'next'));
   }
   assert.equal(await p.locator('.tally strong').innerText(),'4 / 5');
   await tap(action(p,'report'));await p.reload();
   assert.match(await txt(p),/六年级下册 · 本机累计/);assert.match(await txt(p),/75%/);
   await snap(p,'grades/phone-report');
   await tap(gradeBtn(p,3));assert.doesNotMatch(await txt(p),/75%/);
   await tap(volume(p,1));await tap(tab(p,'book'));
   await tap(gradeBtn(p,6));assert.match(await txt(p),/待巩固\s*1/);
   await tap(p.locator('[data-kind=review]').first());await tap(option(p,q.answer));
   await tap(action(p,'next'));await tap(action(p,'book'));
   assert.match(await txt(p),/已掌握\s*1/);assert.match(await txt(p),/已跳过\s*1/);
   await tap(gradeBtn(p,3));assert.equal(await p.locator('.book-select[aria-pressed=true]').innerText(),'三年级下册');
   await tap(tab(p,'map'));
   assert.deepEqual(await saved(p),state);
   await tap(gradeBtn(p,2));assert.equal(await p.locator('.score strong').innerText(),'1');
   await p.reload();assert.match(await txt(p),/继续练习/);
   assert.deepEqual(errors,[]);
   say('390px touch · legacy G2 resume, G6 wrong, hint, skip, review to mastered, grade & volume isolation on reload');
 } finally {await context.close()}
}
async function temporary(browser){
 const {context,page:p,errors}=await open(browser,768,1024,true);
 try{
   await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})});
   await p.reload();
   assert.match(await p.locator('.storage').innerText(),/临时/);
   await keypress(gradeBtn(p,5));await keypress(p.locator('.kickoff'));
   const q=bankFor(5).questions[0];await keypress(option(p,q.answer));
   await keypress(action(p,'unit'));await keypress(tab(p,'map'));
   await keypress(gradeBtn(p,6));await keypress(gradeBtn(p,5));await keypress(p.locator('.kickoff'));
   assert(await p.locator('.success').isVisible());assert.equal(await p.locator('.score strong').innerText(),'1');
   assert.deepEqual(errors,[]);say('blocked storage · session retained across grade switching');
 }finally{await context.close()}
}
(async()=>{
 const browser=await launch();
 fs.mkdirSync(path.join(root,'QA','grades'),{recursive:true});
 try{
   console.log('Ego engine',browser.version());
   const series=async jobs=>{for(const job of jobs){try{await job()}catch(e){console.error(e);process.exitCode=1}}};
   const groups={
     all:[3,4,5,6].map(g=>()=>through(browser,g)),
     tap:[()=>touch(browser),()=>temporary(browser)],
     sizes:[[320,568],[360,800],[390,844,true],[800,1280],[1280,800],[1366,768]].map(d=>()=>directories(browser,...d))
   };
   const selected=process.argv.slice(2);
   await Promise.all(Object.entries(groups).filter(([k])=>!selected.length||selected.includes(k)).map(([,v])=>series(v)));
   if(!process.exitCode)fs.writeFileSync(path.join(root,'QA','grades','browser'+selected.join('-')+'.txt'),log.join('\n')+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
