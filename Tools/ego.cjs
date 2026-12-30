// Optional development-only visual QA. Uses a separate, empty browser profile.
const {chromium}=require('playwright'), path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
fs.mkdirSync(path.join(root,'QA'),{recursive:true});
const browserPath=process.env.BROWSER_BIN||'C:\\Program Files\\Citro Labs\\ego lite\\Application\\ego.exe';
const url=pathToFileURL(path.join(root,'松果数学.html')).href;
async function open(browser,w,h,mobile=w<=700,src=url) {
  const context=await browser.newContext({isMobile:mobile,hasTouch:mobile,viewport:{width:w,height:h},locale:'zh-CN',reducedMotion:'reduce',deviceScaleFactor:1,offline:true});
  const page=await context.newPage();
  const errors=[];
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',c=>{if(c.type()==='error')errors.push(c.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External network request')});
  await page.goto(src);
  await page.locator('#heading').waitFor();
  return {context,page,errors};
}
function snap(p,name) {return p.screenshot({path:path.join(root,'QA',name+'.png'),animations:'disabled',fullPage:false});}
const launch=()=>chromium.launch({executablePath:browserPath,headless:true,timeout:20000});
module.exports={open,snap,launch,root,url};
if(require.main===module)(async()=>{
  const browser=await launch();try{
    console.log('Browser engine '+browser.version());
    for(const [w,h] of [[1440,900],[1280,720],[390,844],[320,640],[768,1024]]){
      const {context,page:p,errors}=await open(browser,w,h);
      console.log(w,h,await p.title(),await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]),errors);
      await snap(p,'map'+w);
      if([390,1440].includes(w)){
        await p.locator('.kickoff').click();await snap(p,'q'+w);
        await p.waitForTimeout(350);await p.locator('[data-action=hint]').click();await snap(p,'hint'+w);
      }
      await context.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
