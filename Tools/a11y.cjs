'use strict';
const fs=require('node:fs'),path=require('node:path');
const {root,launch,open,snap}=require('./ego.cjs');
const src=fs.readFileSync(process.env.AXE_SCRIPT||path.join(root,'QA/axe.min.js'),'utf8');
async function check(browser,width,height) {
  const {context,page:p,errors}=await open(browser,width,height);
  try{
    await p.addScriptTag({content:src});
    const results=[];
    async function scan(name){
      const a=await p.evaluate(async()=> {
        const results=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});
        return {pass:results.passes.length,violations:results.violations.map(r=>({id:r.id,n:r.nodes.length,node:r.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])})),manual:results.incomplete.map(r=>r.id)};
      });
      results.push({name,...a});
      if (a.violations.length)console.log(width,name,JSON.stringify(a.violations));
    }
    const click=async selector=>{await p.waitForTimeout(350);await p.locator(selector).first().click()};
    await scan('home');await click('[data-action=help]');await scan('help');await p.keyboard.press('Escape');
    await click('.kickoff');await scan('question');await click('[data-value="0"]');await scan('incorrect');
    await click('[data-action=hint]');await scan('hint');await click('[data-value="2"]');await scan('corrected');
    await click('[data-action=unit]');await scan('lessons');await click('[data-action=book]');await scan('workbook');
    await click('[data-kind=review]');await click('[data-value="2"]');await click('[data-action=next]');await scan('summary');
    await click('[data-action=report]');await scan('report');await click('.by-unit summary');await scan('expanded');await click('[data-volume="1"]');await scan('lower-report');
    await click('[data-grade="3"]');await scan('grade3-report');
    await click('.tabs [data-action=map]');await click('[data-volume="1"]');await scan('grade3-lower');
    await click('[data-grade="4"]');await click('[data-volume="1"]');await scan('grade4-lower');
    await click('[data-unit="8"]');await scan('grade4-lessons');await click('[data-topic="47"]');await scan('grade4-cubes');
    await click('[data-action=unit]');await click('.tabs [data-action=map]');await click('[data-grade="5"]');await scan('grade5');
    await click('[data-grade="6"]');await scan('grade6');await click('[data-unit="6"]');await click('[data-topic="30"]');await scan('grade6-circle');
    await click('[data-action=unit]');await click('.tabs [data-action=map]');await click('[data-volume="1"]');await click('[data-unit="15"]');await scan('grade6-recap');
    await click('.tabs [data-action=map]');await click('[data-grade="2"]');
    await click('.tabs [data-action=map]');await click('[data-unit="8"]');await click('[data-topic="49"]');await scan('clock');await click('[data-action=unit]');await click('[data-action=report]');await p.addStyleTag({content:'html{font-size:200%!important}'});await snap(p,'big-report-'+width);
    const overflow=async()=>p.evaluate(()=>({vw:innerWidth,sw:document.documentElement.scrollWidth}));
    const report=await overflow();await click('.tabs [data-action=map]');const map=await overflow();await snap(p,'big-map-'+width);
    await click('[data-unit="8"]');await click('[data-topic="49"]');const quiz=await overflow();await snap(p,'big-quiz-'+width);
    console.log(width,'passes',results.map(r=>r.pass).join('/'),'violations',results.reduce((s,r)=>s+r.violations.length,0),'manual checks',Array.from(new Set(results.flatMap(r=>r.manual))).join(','));
    console.log('200% widths',width,report,map,quiz);
    fs.writeFileSync(path.join(root,'QA','axe-'+width+'.json'),JSON.stringify(results,null,2));
    if(results.some(x=>x.violations.length)||errors.length||[report,map,quiz].some(a=>a.sw>a.vw+1))process.exitCode=1;
    if(errors.length)console.log(errors);
  }finally{await context.close()}
}
(async()=>{
  const b=await launch();
  try{await Promise.all([check(b,1440,900),check(b,390,844),check(b,320,568)])}
  finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
