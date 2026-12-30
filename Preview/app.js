const app=document.getElementById('app'),live=document.getElementById('live');
const baseKey='cn.acornmath.jijiao.v2',gradeKey='cn.acornmath.jijiao.grade';
const grades=[2,3,4,5,6],sessions=new Map();
const gradeName=g=>['','','二','三','四','五','六'][g]+'年级';
let grade,game,levels,units,key,state,storageMessage='',saved=null;
function openGrade(g) {
  if(!grades.includes(g))g=2;
  if(grade===g)return false;
  const screen=state?.screen;
  if(screen&&!['map','book','report'].includes(screen))return false;
  if(grade)sessions.set(grade,{state,saved,storageMessage});
  grade=g;
  game=createPractice(school[grade]);({levels,units}=game);
  key=baseKey+(grade===2?'':'.g'+grade);
  const cached=sessions.get(grade);
  if(cached?.storageMessage){
    ({state,saved,storageMessage}=cached);
  }else{
    state=game.fresh();storageMessage='';saved=null;
    try{
      saved=localStorage.getItem(key);
      if(saved!==null) {
        const previous=JSON.parse(saved);
        if(!game.valid(previous))throw Error('old');
        state=previous;
      }
    }catch{
      state=cached?.state||state;
      storageMessage=saved==null?'这个浏览器只能临时练习，关闭或刷新后记录会消失。':'之前的记录无法读取，已保留原记录。本次练习只在当前页面有效。';
    }
  }
  if(screen)game.navigate(state,screen);
  return true;
}
let initialGrade=2;
try{initialGrade=Number(localStorage.getItem(gradeKey));}catch{}
openGrade(initialGrade);
function persist(){
  if(storageMessage)return;
  try{
    const data=JSON.stringify(state);localStorage.setItem(key,data);saved=data;
    if(localStorage.getItem(gradeKey)!==String(grade))localStorage.setItem(gradeKey,String(grade));
  }catch{storageMessage='现在无法保存到浏览器。请保持此页面打开，新的记录暂时只在这里。';}
}
function sync(){
  if(storageMessage)return false;
  try{
    const latest=localStorage.getItem(key);
    if(latest===saved)return false;
    const next=latest==null?game.fresh():JSON.parse(latest);
    if(!game.valid(next))throw Error('bad');
    state=next;saved=latest;paint('已更新另一页的练习进度。');return true;
  }catch{storageMessage='暂时无法同步本机记录，本次练习会保留在当前页面。';return false;}
}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync();});
window.addEventListener('pageshow',()=>sync());
const glyph={
  map:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  book:'<path d="M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2zm0 0v15M5 9h3m8 0h3"/>',
  report:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 16v-4m4 4V8m4 8v-6"/>',
  ask:'<circle cx="12" cy="12" r="9"/><path d="M9 9c0-4 7-4 6 0 0 2-3 2-3 4m0 3h.01"/>',
  flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-5 4-10-4-15 0"/>',
  play:'<path d="M7 4q0-1 1-.5l12 8q.8.5 0 1l-12 8q-1 .5-1-.5Z" fill="currentColor"/>',
  hint:'<path d="M8 15a7 7 0 1 1 8 0l-1 2H9l-1-2zm1 5h6m-4 2h2M9 9q0-3 3-3"/>',
  skip:'<path d="M5 5l10 7-10 7V5zm14 0v14"/>',
  close:'<path d="M6 6l12 12m0-12L6 18"/>',
  tick:'<path d="M5 12l4 4 10-10"/>',
  retry:'<path d="M3 10a9 9 0 1 1 1 7m-1-13v6h6"/>',
  leaf:'<path d="M5 19Q-1 2 21 3q1 22-16 16zm-2 2L15 9"/>',
  medal:'<circle cx="12" cy="10" r="7"/><path d="M7 15l-2 7 7-3 7 3-2-7M9 10l2 2 4-4"/>',
  star:'<path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
  pause:'<path d="M8 5v14m8 0V5"/>',
  shield:'<path d="M12 2l8 3v7c0 5-5 8-8 10-3-2-8-5-8-10V5l8-3Z"/><path d="M8 12l3 3 5-6"/>'
};
function ico(n,size=21){return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${glyph[n]}</svg>`;}
function img(name,cls='',alt=''){return `<img class="${cls}" src="${art[name]}" alt="${alt}" draggable="false">`;}
const labels={map:'闯关地图',book:'错题本',report:'学习报告'};
const tags={open:'待巩固',skipped:'已跳过',solved:'已掌握'};
const rate=value=>value==null?'—':value+'%';
function btn(action,label,cls='primary',extra=''){
  return `<button type="button" class="${cls}" data-action="${action}" data-rev="${state.revision}" ${extra}>${label}</button>`;
}
function begin(topic,kind,label,cls='primary',qid=''){
  return btn('start',label,cls,`data-topic="${topic}" data-kind="${kind}" data-qid="${qid}"`);
}
function heading(title,description=''){
  return `<div class="section-title"><h1 tabindex="-1" id="heading">${title}</h1>${description}</div>`;
}
function navigation(report){
  const count=report.entries.filter(a=>a.tab==='open').length;
  const nav=Object.entries(labels).map(([n,v])=>btn(n,ico(n)+v+(n==='book'&&count?`<span class="count">${count}</span>`:''),'nav-item',(state.screen===n||state.screen==='lessons'&&n==='map')?'aria-current="page"':'')).join('');
  return `<nav class="tabs" aria-label="主导航">${nav}</nav>`;
}
function shell(report) {
  const quiz=state.screen==='play'||state.screen==='summary';
  return `<header><div class="header-wrap">${quiz?
    btn('unit',ico('map')+'回到单元','back',`data-unit="${state.unit}"`):btn('map',img('nut','logo')+'松果数学','brand','aria-label="松果数学，回到闯关地图"')}
    ${quiz?'':navigation(report)}<div class="tools"><span class="score" role="img" aria-label="${bookLabel()}已收集 ${report.all.right} 颗松果">${img('nut')}<strong>${report.all.right}</strong><span>颗松果</span></span>
    ${btn('help',ico('ask',24),'circle','aria-label="玩法与记录说明" aria-haspopup="dialog"')}</div></div></header>
    ${storageMessage?`<div class="storage" role="alert">${storageMessage}</div>`:''}`;
}
const volumeName=()=>state.volume?'下册':'上册';
const bookLabel=()=>gradeName(grade)+volumeName();
const unitOf=l=>units[l.unit];
const skillNumber=l=>levels.filter(a=>a.unit===l.unit&&a.id<=l.id).length;
function gradePicker(){
  if(!['map','book','report'].includes(state.screen))return '';
  const choices=grades.map(g=>btn('grade',gradeName(g),'grade-tab',`data-grade="${g}" aria-pressed="${grade===g}"`));
  return `<div class="grade-picker" role="group" aria-label="切换年级">${choices.join('')}</div>`;
}
function editionNote(){
  if(grade<4||!state.volume)return '';
  const opening=units.find(u=>u.book===1).name;
  return `<p class="edition-note"><strong>版本提示</strong>本册按「${opening}」开篇的冀教版目录编排，修订本可能不同。</p>`;
}
function switcher(){
  return `<div role="group" aria-label="切换教材" class="books">${['上册','下册'].map((title,id)=>btn('volume',gradeName(grade)+title,'book-select',`data-volume="${id}" aria-pressed="${state.volume===id}"`)).join('')}</div>`;
}
function mapPage(m){
  const active=m.next.level;
  const label=m.next.resume?'继续练习':m.badgeCount===m.local.length?'再来一轮':'开始练习';
  return `<section class="hero">
    ${img('forest','sky')}${img('friend','friend')}
    <div class="intro"><div class="grade">${ico('leaf',17)}冀教版 · ${bookLabel()}</div>
    <h1 tabindex="-1" id="heading">森林大冒险</h1>
    <p>${unitOf(active).name} · 每关 5 题</p>
    ${begin(active.id,'stage',ico('play',21)+label,'primary kickoff')}</div>
    </section>
    <div class="directory">${switcher()}
      <div class="progress">${ico('medal',21)}已通关 <b>${m.badgeCount} / ${m.local.length}</b></div></div>
    ${editionNote()}<h2 class="sr">${bookLabel()}教材目录</h2>
    <div class="chapters">${m.sections.map(u=>{
      const current=u.id===active.unit,won=u.won===u.skills.length;
      const label=`<span class="chapter-cap"><span class="lvl-tag">${u.label}</span><span class="page-ref">${u.page?`第 ${u.page} 页`:"同步练习"}</span></span>
        <span class="chapter-face">${img(u.art,'chapter-img')}<span class="chapter-name"><strong>${u.name}</strong>
        <span class="subtle">${u.won?'已通关 '+u.won+' / '+u.skills.length:u.skills.length+' 个练习点'}${won?ico('tick',17):''}</span></span></span>`;
      return btn('unit',label,`chapter card theme${u.id%6} ${current?'suggested':''}`,`data-unit="${u.id}"`);
    }).join('')}</div>`;
}
function lessonsPage(m){
  const u=m.sections.find(x=>x.id===state.unit);
  const reflection=`<details class="reflect"><summary>情感与态度 · 第 ${u.book?103:92} 页</summary><p>哪种方法让你更有信心？找一道原来不会、现在会做的题，把你的办法讲给家人听吧。这一项不用打分。</p></details>`;
  return `<div class="unit-top">${btn('map',ico('map')+'教材目录','soft compact')}<span>${bookLabel()} · ${u.label}${u.page?` · 第 ${u.page}–${u.end} 页`:""}</span></div>
    <div class="unit-heading">${img(u.art)}<div><h1 tabindex="-1" id="heading">${u.name}</h1><p>${u.overview}</p></div></div>
    <div class="map-label"><h2>${ico('flag',23)}选一个知识点</h2><span class="progress">已通关 <b>${u.won} / ${u.skills.length}</b></span></div>
    <div class="lessons-list">${u.skills.map(({level:l,resume,passed},i)=>{
      const group=l.section&&(!i||u.skills[i-1].level.page!==l.page)?`<h3 class="lesson-group">${l.section}<span>第 ${l.page} 页起</span></h3>`:'';
      const label=resume?`继续 ${resume.cursor+1}/5`:passed?'再练一组':'去练习';
      const body=`<span class="ordinal">${passed?ico('tick'):i+1}</span><span class="point-name"><strong>${l.name}</strong><span>${l.section||!l.page?'':'第 '+l.page+' 页起 · '}${passed?'已通关 · ':''}${resume?'已保留进度':'每组 5 题'}</span></span>
        <span class="point-start">${label}${ico('play',14)}</span>`;
      return (grade===2&&u.id%8===7&&i===3?reflection:'')+group+begin(l.id,'stage',body,'point card'+(passed?' won':''));
    }).join('')}</div>`;
}
const modeTitle=r=>r.kind==='stage'?`第 ${skillNumber(levels[r.topic])} 关`:r.kind==='review'?'再练一题':'同类练习';
const format=(n,q)=>q.choices[n];
function diagram(q){
  const a=q.diagram;
  return a?`<img class="math-picture" draggable="false" width="${a.width}" height="${a.height}" src="data:image/png;base64,${a.png}" alt="${a.alt}">`:'';
}
function feedback(q,a,f){
  if(f.done) {
    const title=f.independent?'答对啦！收获 1 颗松果':f.aided?'跟着提示，算对啦！':a.skipped?'先看一看这道题':'一起看看怎么算';
    const note=f.correct?'':`正确答案是 ${format(q.answer,q)}。`;
    return `<div class="note ${f.correct?'success':'explain'}" id="feedback" tabindex="-1"><h2>${ico(f.correct?'tick':'book')}${title}</h2><p>${note}${q.solution}</p></div>`;
  }
  if(a.hinted)return `<div class="note hint" id="feedback" tabindex="-1"><h2>${ico('hint')}栗栗的提示</h2><p>${q.hint}</p></div>`;
  if(a.first!=null)return `<div class="note explain" id="feedback" tabindex="-1"><h2>再想一想，没关系</h2><p>你选了「${format(a.first,q)}」。${levels[q.topic].tip}</p></div>`;
  return '';
}
function quizPage(){
  const f=game.current(state),{r,q,step:a}=f,l=levels[r.topic],wrong=a.first!=null&&!f.done&&!a.hinted;
  const markers=r.ids.map((id,i)=>{
    const status=game.result(r.steps[i],game.byID.get(id));
    return `<i class="${status.correct?'complete':status.done?'tried':r.cursor===i?'active':''}"></i>`;
  }).join('');
  const buttons=q.options.map((n,i)=>{
    const right=f.done&&n===q.answer,chosen=(a.aided??a.first)===n;
    const missed=n===a.first&&n!==q.answer||n===a.aided&&n!==q.answer;
    const label=right?'，正确答案':missed?'，选过的答案':'';
    const attr=(f.done||wrong||missed?'disabled ':'')+`data-value="${n}" aria-label="${format(n,q)}${label}"`;
    return btn('pick',`<span class="letter">${right?ico('tick'):missed?ico('close'):'ABCD'[i]}</span><span>${format(n,q)}</span>`,
      `answer ${right?'right':missed?'missed':''} ${chosen?'chosen':''}`,attr);
  }).join('');
  let actions=f.done?btn('next',r.cursor===r.ids.length-1?'查看结果':'下一题','primary next'):
    wrong?btn('hint',ico('hint')+'看提示再试','primary')+btn('solution','看解法','quiet'):
      (!a.hinted?btn('hint',ico('hint')+'给我提示','soft'):`<span class="used">${ico('hint')}已用提示</span>`)+
      (a.first==null?btn('skip',ico('skip',18)+'跳过','quiet'):'');
  return `<div class="quiz-wrap">
    <div class="question-top">${img(l.art)}<div><span>${bookLabel()} · ${l.skill} · ${modeTitle(r)}</span><h2>${l.name}</h2></div><b>${r.cursor+1} / ${r.ids.length}</b></div>
    <div class="meter" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="${r.ids.length}" aria-valuenow="${r.cursor+1}" aria-valuetext="第 ${r.cursor+1} 题，共 ${r.ids.length} 题">${markers}</div>
    <section class="quiz card ${q.diagram?'illustrated':''}">
    <h1 class="question ${q.prompt.length>14?'story':''}" aria-label="${q.prompt.replaceAll('＋','加').replaceAll('－','减').replaceAll('×','乘').replaceAll('÷','除以').replaceAll('□','方框').replaceAll('＝ ？','等于多少')}" tabindex="-1" id="heading">${q.prompt}</h1>
    ${diagram(q)}<div class="choices ${q.choices.some(c=>c.length>10)?'long':q.choices.some(c=>c.length>4)?'medium':''}" role="group" aria-label="选一个答案">${buttons}</div>
    ${feedback(q,a,f)}
    <div class="controls">${actions}</div></section></div>`;
}
function summaryPage(m){
  const {r}=game.current(state),l=levels[r.topic],s=game.stats([r]);
  const stage=r.kind==='stage',passed=s.correct>=3,next=levels[l.id+1];
  let action=stage?(passed?(next?begin(next.id,'stage',next.book!==l.book?'开启下册':next.unit===l.unit?'进入下一关':'进入下一单元'):btn('map','回到目录')):begin(r.topic,'stage','再试这一关')):btn('book','回错题本');
  const title=stage?(passed?(m.badgeCount===m.local.length?'全册通关啦！':'通关啦！'):'这一关练完啦！'):'练习完成！';
  const detail=stage?(passed?`点亮了「${l.name}」徽章`:'答对 3 题就能点亮徽章，慢慢来。'):'独立答对的错题，会移到「已掌握」。';
  return `<section class="summary card">
    ${img(stage&&passed?l.art:'friend','result-art')}
    <h1 id="heading" tabindex="-1">${title}</h1><p>${detail}</p>
    <div class="tally"><strong>${s.correct} / ${r.ids.length}</strong> 题答对</div>
    <div class="results"><span>首答正确<b>${s.right}</b></span><span>提示后答对<b>${s.withHelp}</b></span><span>跳过<b>${s.skipped}</b></span></div>
    ${stage&&passed&&next?`<p class="coming">下一关 · ${next.book?'下册':'上册'} · ${next.name}</p>`:''}
    <div class="controls">${action}${btn('report','学习报告','soft')}</div></section>`;
}
function bookPage(m){
  const entries=m.entries.filter(e=>e.tab===state.tab);
  const open=m.entries.filter(e=>e.tab==='open').length;
  const skipped=m.entries.filter(e=>e.tab==='skipped').length;
  const buttons=Object.entries(tags).map(([n,label])=>btn('tab',label+' '+m.entries.filter(e=>e.tab===n).length,'filter',`data-tab="${n}" aria-pressed="${n===state.tab}"`)).join('');
  let body=entries.map(({q,wrongValue,attempt,tab})=>{
    const l=levels[q.topic];
    const text=tab==='skipped'?'上回跳过了这道题。':`上次选了 ${format(wrongValue,q)}${attempt.aided===q.answer?'，提示后已改对':''}。`;
    return `<article class="review card"><div class="topic">${img(l.art)}${l.name} · ${l.skill}</div>
      <h2>${q.prompt}</h2>${diagram(q)}<p>${text}</p>
      <details><summary>查看解法</summary><p>${q.solution}</p></details>
      <div class="actions">${begin(q.topic,'review',ico('retry',18)+'再练这题','primary compact',q.id)}
      ${begin(q.topic,'focus','同类练习 · 3 题','soft compact',q.id)}</div></article>`;
  }).join('');
  if(!entries.length){
    const title={open:'暂时没有待巩固的错题',skipped:'没有跳过的题目',solved:'这里会收好你学会的题'}[state.tab];
    const copy={open:'答错的题会收在这里，方便随时回来练。',skipped:'遇到想先放一放的题，可以在这里找回来。',solved:'把错题独立答对，它的记录就会搬过来。'}[state.tab];
    const go=open?btn('tab','去练错题','primary','data-tab="open"'):skipped?btn('tab','练习跳过的题','primary','data-tab="skipped"'):btn('map','去闯关');
    body=`<div class="empty card">${img('friend')}<h2>${title}</h2><p>${copy}</p>${go}</div>`;
  }
  return heading('错题本',switcher())+`<div role="group" aria-label="题目分类" class="filters">${buttons}</div>
    <div class="book-grid">${body}</div>`;
}
function metric(label,value,extra=''){
  return `<div class="metric"><span>${label}</span><b>${value}</b><small>${extra}</small></div>`;
}
function reportPage(m){
  const {all:s,per,target,suggest:i}=m;
  const l=levels[i],pending=m.entries.filter(a=>a.tab==='open').length;
  const advice=target?(target.tab==='open'?'先试试这道错题。':'先试试上次跳过的题。'):(s.first||s.hints?'接着练一练。':'从第一关开始吧！');
  const cta=target?begin(i,'focus','巩固练习 · 3 题','primary compact',target.q.id):
      begin(i,'stage',per[i].resume?'继续闯关':'去闯关','primary compact');
  return heading('学习报告',switcher())+`<div class="report-title"><strong>${bookLabel()} · 本机累计</strong>${btn('book',ico('book',18)+`错题本 · ${pending}`,'soft compact')}</div>`+
    `<div class="metrics card">
    ${metric('首答正确率',rate(s.rate),s.first?`独立答对 ${s.right} / ${s.first}`:'还没有独立作答')}
    ${metric('出现错误',s.wrong+' 题',`待巩固 ${pending} 题`)}
    ${metric('使用提示',s.hints+' 次',`提示后答对 ${s.withHelp} / ${s.aided}`)}
    ${metric('跳过',s.skipped+' 题',`已通关 ${m.badgeCount} / ${m.local.length}`)}
    </div>
    <aside class="advice">${img('friend')}<div><h2>下一步 · ${l.name}</h2><p>${advice}${l.tip}</p></div>${cta}</aside>
    <section class="breakdown card"><h2>单元表现</h2>
    ${m.sections.map(u=>`<details class="by-unit" data-report-unit="${u.id}"><summary>
      ${img(u.art)}<span><strong>${u.name}</strong><small>已通关 ${u.won} / ${u.skills.length}</small></span>
      <b>${u.metrics.first?'首答 '+rate(u.metrics.rate):'未独立作答'}</b></summary>
      ${u.skills.map(({level:l,rate:n,right,first,hints,skipped,wrong})=>`<div class="stat-skill"><div><strong>${l.name}</strong>
        <small>${first?`首答 ${right}/${first} · ${rate(n)}`:'未独立作答'} · 错 ${wrong} · 提示 ${hints} · 跳过 ${skipped}</small></div>
        ${begin(l.id,'stage','练习','soft compact')}</div>`).join('')}</details>`).join('')}</section>
    <details class="method"><summary>这些数字是怎么算的？</summary><p>按上、下册分别统计本机的闯关和复习。首答正确率只算看提示前的第一次选择。先看提示、未选择就跳过的题，都不进分母。提示后的对错另算。</p>
    <p>同一次练习中，一道题答错两次也只记一次错误。错题本按题目去重，重新独立答对后归入已掌握，原有成绩保留。</p></details>`;
}
function dialog(){
  return `<dialog aria-labelledby="help-title"><div class="dialog-top"><h2 id="help-title">怎么玩？</h2>${btn('dismiss',ico('close'),'circle','aria-label="关闭说明" autofocus')}</div>
    <p><strong>先选年级、上下册，再选单元。</strong> 练习按冀教版二至六年级公开目录原创编排。不同印次可能有差异，请按单元名核对。</p>
    <p><strong>选一关，慢慢算。</strong> 每关 5 题，没有倒计时。答对 3 题就获得本关徽章，提示后答对也算。</p>
    <p><strong>收集松果。</strong> 不看提示，一次答对就收获 1 颗。答错了可以看一次提示再试，也可以跳过还没作答的题。</p>
    <p><strong>随时接着练。</strong> 回地图会保留关卡进度。重做错题时，独立答对就会移到「已掌握」。</p>
    <p class="privacy">${ico('shield',24)}<span>这是网页预览，记录仅保存在当前浏览器。清除本机数据可能丢失记录，不会同步到其他设备。</span></p>
    ${btn('dismiss','知道了','primary wide')}</dialog>`;
}
function paint(message='',focus='heading',reset=true) {
  const m=game.summary(state),quiz=['play','summary'].includes(state.screen);
  const body=({map:mapPage,lessons:lessonsPage,play:quizPage,report:reportPage,book:bookPage,summary:summaryPage})[state.screen](m);
  document.body.className=quiz?'playing':'';
  document.title=({map:'闯关地图',lessons:'单元练习',play:'闯关答题',book:'错题本',report:'学习报告',summary:'练习结果'})[state.screen]+' · 松果数学 · 冀教版'+bookLabel();
  app.innerHTML=shell(m)+`<main id="main" tabindex="-1" class="main ${state.screen}">${gradePicker()}${body}</main>`+
    (quiz?'':`<footer>冀教版同步练习 · 网页预览<span>记录仅保存在本机</span></footer>`)+dialog();
  if(reset)window.scrollTo(0,0);
  if(focus){
    const el=document.getElementById(focus)||document.querySelector(focus);
    if(el){
      el.focus({preventScroll:true});
      if(!reset)el.scrollIntoView({block:'nearest'});
      if(focus==='feedback') {
        const controls=document.querySelector('.controls');
        if(controls)controls.scrollIntoView({block:'nearest'});
      }
    }
  }
  live.textContent=message;
}
function closeHelp(){
  const d=app.querySelector('dialog');if(d?.open)d.close();
  app.querySelector('[data-action="help"]').focus({preventScroll:true});
}
let lastInput=-Infinity,lastX=0,lastY=0;
app.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if(!button||button.disabled||!button.isConnected)return;
  const {action,topic,kind,qid,value,tab,rev}=button.dataset;
  if(action==='help'){
    const d=app.querySelector('dialog');if(!d.open)d.showModal();return;
  }
  if(action==='dismiss'){closeHelp();return;}
  // Escape closes the native dialog before the asynchronous close event.
  const help=!!app.querySelector("dialog[open]");
  if(help||sync()||Number(rev)!==state.revision)return;
  const now=performance.now();
  // The first click can replace a control underneath a second tap. Protect the new one, too.
  if(event.detail>1||(event.detail!==0&&now-lastInput<330&&Math.hypot(event.clientX-lastX,event.clientY-lastY)<42))return;
  let changed=false,message='',focus='heading',reset=true;
  if(action==='grade'){
    changed=openGrade(Number(button.dataset.grade));
    focus='.grade-tab[aria-pressed="true"]';message='已切换到'+bookLabel();
  }else if(action==='start')changed=game.start(state,Number(topic),kind,qid||null);
  else if(action==='volume'){
    changed=game.changeVolume(state,Number(button.dataset.volume));
    focus='.book-select[aria-pressed="true"]';message='已切换到'+bookLabel();
  }else if(action==='unit')changed=game.selectUnit(state,Number(button.dataset.unit));
  else if(labels[action]||action==='tab'){
    changed=game.navigate(state,action==='tab'?'book':action,tab);
    if(action==='tab'){focus='.filter[aria-pressed="true"]';message='正在查看'+tags[tab];}
  }else{
    changed=game.act(state,action,Number(value),Number(rev));
    if(changed&&action!=='next'){
      const f=game.current(state);
      message=f.done?(f.correct?'答对了':'请看解法'):f.step.hinted?'可以再选一次':'可以看提示再试';
      focus='feedback';reset=false;
    }
  }
  if(changed){lastInput=now;lastX=event.clientX;lastY=event.clientY;persist();paint(message,focus,reset);}
});
document.addEventListener('keydown',event=>{
  if(event.key==='Tab'&&!event.shiftKey&&document.activeElement?.id==='feedback'&&document.querySelector('.note.hint')){
    const first=app.querySelector('.answer:not(:disabled)');if(first){event.preventDefault();first.focus();return;}
  }
  if(event.repeat&&['Enter',' '].includes(event.key)){event.preventDefault();return;}
  if(app.querySelector('dialog[open]')||event.ctrlKey||event.altKey||event.metaKey||event.repeat||state.screen!=='play')return;
  if(/^[a-dA-D1-4]$/.test(event.key)) {
    const i=/\d/.test(event.key)?Number(event.key)-1:'abcd'.indexOf(event.key.toLowerCase());
    const button=app.querySelectorAll('.answer')[i];if(button&&!button.disabled)button.click();
  }
});
// Reflow for a larger default font, including changes made while this page is open.
const typeProbe=document.createElement('span');
typeProbe.setAttribute('aria-hidden','true');
typeProbe.style.cssText='position:absolute;left:0;top:0;visibility:hidden;width:1rem;height:1px;pointer-events:none';
document.body.appendChild(typeProbe);
const reflow=()=>document.documentElement.classList.toggle('large-text',typeProbe.getBoundingClientRect().width>20);
reflow();
if('ResizeObserver' in window)new ResizeObserver(reflow).observe(typeProbe);
paint('',null);
