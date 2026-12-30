// The same state transitions are implemented by AcornMath/Core/Practice.swift.
// No timestamps, names, cookies or network calls. All IDs are local.
function createPractice(bank) {
  'use strict';
  const {levels,questions,units}=bank;
  const byID=new Map(questions.map(q=>[q.id,q]));
  const pools=levels.map(l=>questions.filter(q=>q.topic===l.id).map(q=>q.id));
  if (byID.size!==questions.length || ![0,1].every(b=>units.some(u=>u.book===b))||units.some((u,i)=>u.id!==i||![0,1].includes(u.book)||(i>0&&u.book<units[i-1].book))||levels.some((l,i)=>l.id!==i||units[l.unit]?.book!==l.book)||pools.some(p=>p.length!==10)||questions.some(q=>q.choices.length!==4||new Set(q.choices).size!==4||!q.options.includes(q.answer))) throw Error('bank');
  const blank=()=>({order:0,first:null,hinted:false,aided:null,skipped:false,revealed:false});
  const fresh=()=>({schema:2,volume:0,unit:0,rounds:[],screen:'map',current:null,tab:'open',revision:0});
  function result(step,q) {
    const independent=step.first===q.answer, aided=step.aided===q.answer;
    const wrong=(step.first!=null&&!independent)||(step.aided!=null&&!aided);
    const done=independent||step.aided!=null||step.skipped||step.revealed;
    return {independent,aided,correct:independent||aided,wrong,done};
  }
  function current(s) {
    const r=s.rounds[s.current];if(!r)return {};
    const q=byID.get(r.ids[r.cursor]),step=r.steps[r.cursor];
    return q?{r,q,step,...result(step,q)}:{r};
  }
  function valid(s) {
    if(!s||s.schema!==2||![0,1].includes(s.volume)||!Number.isInteger(s.unit)||units[s.unit]?.book!==s.volume||!Array.isArray(s.rounds)||!Number.isSafeInteger(s.revision)||s.revision<0||s.revision>1000000000||
       !['map','lessons','play','book','report','summary'].includes(s.screen)||!['open','solved','skipped'].includes(s.tab)) return false;
    for(const [i,r] of s.rounds.entries()){
      if(!r||r.id!==i||!levels[r.topic]||!Array.isArray(r.ids)||!Array.isArray(r.steps)||
         !Number.isInteger(r.touched)||r.touched<0||r.touched>s.revision||!Number.isInteger(r.cursor)||r.cursor<0||r.cursor>r.ids.length||
         !['stage','review','focus'].includes(r.kind)||r.ids.length!==({stage:5,review:1,focus:3})[r.kind]||
         r.steps.length!==r.ids.length||new Set(r.ids).size!==r.ids.length)return false;
      for(const [j,id] of r.ids.entries()){
        const q=byID.get(id),a=r.steps[j];
        if(!q||q.topic!==r.topic||!a||!Number.isSafeInteger(a.order)||a.order<0||a.order>s.revision||![a.hinted,a.revealed,a.skipped].every(b=>typeof b==='boolean')||
            ![a.first,a.aided].every(n=>n===null||q.options.includes(n))||
            (a.first===q.answer&&(a.hinted||a.revealed))||
            (a.aided!=null&&(!a.hinted||a.aided===a.first))||(a.skipped&&(a.first!=null||a.aided!=null))||
            (a.revealed&&(a.first==null||a.aided!=null||a.hinted))||
            (j<r.cursor&&!result(a,q).done)||(j>r.cursor&&(a.first!=null||a.hinted||a.skipped)))return false;
      }
    }
    const r=s.rounds[s.current];
    if (s.current!==null&&(!r||!Number.isInteger(s.current)||levels[r.topic].unit!==s.unit))return false;
    if (s.screen==='play') return !!r&&r.cursor<r.ids.length;
    if (s.screen==='summary') return !!r&&r.cursor===r.ids.length;
    return true;
  }
  function stats(rounds) {
    let m={first:0,right:0,hints:0,aided:0,withHelp:0,skipped:0,wrong:0,finished:0};
    for(const r of rounds)for(let i=0;i<r.ids.length;i++) {
      const a=r.steps[i],q=byID.get(r.ids[i]),f=result(a,q);
      m.first+=Number(a.first!=null);m.right+=Number(f.independent);
      m.hints+=Number(a.hinted);m.aided+=Number(a.aided!=null);m.withHelp+=Number(f.aided);
      m.skipped+=Number(a.skipped);m.wrong+=Number(f.wrong);m.finished+=Number(f.done);
    }
    m.rate=m.first?Math.round(m.right*100/m.first):null;
    m.correct=m.right+m.withHelp;
    return m;
  }
  function book(s){
    const items=new Map();
    const steps=[];
    for(const r of s.rounds)r.steps.forEach((a,j)=>{if(a.first!=null||a.aided!=null||a.skipped)steps.push({a,q:byID.get(r.ids[j])});});
    steps.sort((x,y)=>x.a.order-y.a.order);
    for(const {a,q} of steps){
      const f=result(a,q),prev=items.get(q.id);
      if(f.wrong){
        items.set(q.id,{q,tab:'open',wrongValue:a.first??a.aided,attempt:a,order:a.order});
      }else if(f.independent&&prev){
        if(prev.wrongValue!=null)items.set(q.id,{...prev,tab:'solved',order:a.order});
        else items.delete(q.id);
      }else if(a.skipped&&prev?.tab!=='open'){
        items.set(q.id,{q,tab:'skipped',attempt:a,order:a.order,wrongValue:prev?.wrongValue});
      }
    }
    return [...items.values()].sort((a,b)=>b.order-a.order);
  }
  function summary(s) {
    const mine=r=>levels[r.topic].book===s.volume;
    const all=stats(s.rounds.filter(mine)),entries=book(s).filter(e=>mine(e.q));
    const per=levels.map(l=>{
      const rounds=s.rounds.filter(r=>r.topic===l.id);
      const stage=rounds.filter(r=>r.kind==='stage');
      const resume=stage.find(r=>r.cursor<r.ids.length);
      const passed=stage.some(r=>r.cursor===r.ids.length&&stats([r]).correct>=3);
      return {...stats(rounds),passed,resume,level:l};
    });
    const local=per.filter(p=>p.level.book===s.volume);
    const sections=units.filter(u=>u.book===s.volume).map(u=>{
      const skills=local.filter(p=>p.level.unit===u.id);
      const won=skills.filter(p=>p.passed).length;
      const metrics=stats(s.rounds.filter(r=>levels[r.topic].unit===u.id));
      return {...u,skills,won,metrics};
    });
    const badgeCount=local.filter(p=>p.passed).length;
    const next=local.filter(p=>p.resume).sort((a,b)=>b.resume.touched-a.resume.touched)[0]||
      local.find(p=>!p.passed)||[...local].sort((a,b)=>(a.rate??-1)-(b.rate??-1))[0];
    const target=entries.find(e=>e.tab==='open')||entries.find(e=>e.tab==='skipped');
    const suggest=target?.q.topic??(local.find(p=>p.hints>0&&p.right<p.hints)?.level.id??next.level.id);
    return {all,entries,per,sections,local,badgeCount,next,suggest,target};
  }
  function start(s,topic,kind='stage',qid=null) {
    if(!levels[topic]||!['stage','review','focus'].includes(kind)|| (qid!=null&&byID.get(qid)?.topic!==topic) || (kind==='review'&&!qid))return false;
    const previous=s.rounds.filter(r=>r.topic===topic&&r.kind===kind);
    let r=previous.find(r=>r.cursor<r.ids.length&&(!qid||r.ids[0]===qid));
    if(!r){
      const pool=pools[topic],count=kind==='stage'?5:kind==='review'?1:3;
      const ids=qid?[qid]:[];
      const offset=kind==='stage'?previous.length*5:previous.length*3+5;
      for(let j=0;ids.length<count&&j<pool.length;j++){
        const id=pool[(offset+j)%pool.length];
        if(!ids.includes(id))ids.push(id);
      }
      r={id:s.rounds.length,topic,kind,ids,steps:ids.map(blank),cursor:0,touched:s.revision+1};
      s.rounds.push(r);
    }
    s.volume=levels[topic].book;s.unit=levels[topic].unit;
    s.current=r.id;s.screen='play';r.touched=++s.revision;return true;
  }
  function act(s,action,value,token) {
    const {r,q,step,done}=current(s);
    if(s.screen!=='play'||!q||token!==s.revision)return false;
    if(action==='next'&&done) {
      if(++r.cursor===r.ids.length)s.screen='summary';
    }else if(done)return false;
    else if(action==='hint'&&!step.hinted){step.hinted=true;}
    else if(action==='pick'&&q.options.includes(value)){
      if(step.hinted&&step.aided==null&&value!==step.first)step.aided=value;
      else if(!step.hinted&&step.first==null)step.first=value;
      else return false;
    }else if(action==='skip'&&step.first==null)step.skipped=true;
    else if(action==='solution'&&step.first!=null&&!step.hinted)step.revealed=true;
    else return false;
    r.touched=++s.revision;
    if(action!=='next'&&action!=='hint')step.order=s.revision;
    return true;
  }
  function changeVolume(s,volume){
    if(![0,1].includes(volume)||!['map','book','report','lessons'].includes(s.screen))return false;
    if(s.volume===volume)return false;
    s.volume=volume;s.unit=units.find(u=>u.book===volume).id;s.current=null;s.tab='open';
    if(s.screen==='lessons')s.screen='map';
    s.revision++;return true;
  }
  function selectUnit(s,id){
    if(!Number.isInteger(id)||units[id]?.book!==s.volume)return false;
    s.unit=id;s.current=null;s.screen='lessons';s.revision++;return true;
  }
  function navigate(s,name,tab){
    if(!['map','book','report'].includes(name))return false;
    if(name==='book')s.tab=['open','skipped','solved'].includes(tab)?tab:'open';
    s.screen=name;s.revision++;return true;
  }
  return {fresh,valid,byID,levels,units,changeVolume,selectUnit,start,act,stats,summary,current,navigate,result};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createPractice;
