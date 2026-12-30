// Regenerate the four additional grade banks. This is development code only.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const D=require('./pictures.cjs'),{encode}=require('../diagrams.cjs');
const cn='零一二三四五六七八九十';
const tidy=x=>Math.round((x+Math.sign(x)*Number.EPSILON)*1e7)/1e7;
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const fx={floor:n=>Math.floor(tidy(n)),ceil:n=>Math.ceil(tidy(n)),round:n=>Math.floor(tidy(n)+.5),
 abs:Math.abs,gcd,lcm:(a,b)=>a*b/gcd(a,b),max:Math.max,min:Math.min,
 leap:y=>+(y%4===0&&(y%100!==0||y%400===0)),lt:(a,b)=>+(tidy(a)<tidy(b)),eq:(a,b)=>+(tidy(a)===tidy(b)),
 angle:a=>a<90?0:a===90?1:a<180?2:3,day:(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate()};
function calc(s){
 const code=String(s).replaceAll(' ','');
 const tokens=code.match(/\d+(?:\.\d+)?|[a-z]+|[()+*/%,\-]/g)||[];
 assert.equal(tokens.join(''),code);
 let pos=0;
 function atom(){
  const t=tokens[pos++];
  if(t==='-')return -atom();
  if(t==='('){const v=expr();assert.equal(tokens[pos++],')');return v;}
  if(Object.hasOwn(fx,t)){
   assert.equal(tokens[pos++],'(');const args=[expr()];
   while(tokens[pos]===','){pos++;args.push(expr())}
   assert.equal(tokens[pos++],')');return fx[t](...args);
  }
  assert(Number.isFinite(+t),s);return +t;
 }
 function term(){
   let v=atom();
   while(['*','/','%'].includes(tokens[pos])){
    const op=tokens[pos++],b=atom();if(op!=='*')assert.notEqual(b,0,s);
    v=op==='*'?v*b:op==='/'?v/b:v%b;
   }
   return v;
 }
 function expr(){
   let v=term();
   while(['+','-'].includes(tokens[pos])){const op=tokens[pos++],b=term();v+=op==='+'?b:-b}
   return v;
 }
 const v=expr();assert.equal(pos,tokens.length,s);assert(Number.isFinite(v));return v;
}
const out=n=>String(tidy(n)).replace('-','−');
const fraction=(a,b)=>{
 assert(Number.isInteger(a)&&Number.isInteger(b)&&b>0);
 const g=gcd(a,b);return b===g?out(a/g):out(a/g)+'/'+(b/g);
};
const clock=n=>Math.floor(n/60)%24+':'+String(n%60).padStart(2,'0');
const fmt=e=>String(e).replaceAll('*',' × ').replaceAll('/',' ÷ ').replaceAll('-',' − ').replaceAll('+',' ＋ ').replaceAll('(','（').replaceAll(')','）');
const N=(prompt,e,u='',solution='',diagram=null,others=[])=>({prompt,proof:['n',String(e)],u,solution,diagram,others});
const K=(prompt,e,list,solution,diagram=null)=>({prompt,proof:['k',String(e),list],solution,diagram,others:list});
const F=(prompt,a,b,solution,diagram=null)=>({prompt,proof:['f',String(a),String(b)],solution,diagram});
const R=(prompt,a,b,solution)=>({prompt,proof:['r',String(a),String(b)],solution});
const H=(prompt,e,solution,diagram=null)=>({prompt,proof:['h',String(e)],solution,diagram});
const C=(e,hint='')=>({...N(fmt(e)+' ＝ ？',e),hint});
const S=(q,hint)=>({...q,hint});
const dec=(i,f=10)=>tidy(i/f);
const sequence=(a,n)=>Array.from({length:n},(_,i)=>a+i);
const rotate=(array,i)=>array.map((_,j)=>array[(i+j)%array.length]);
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const label=['上册','下册'];
function solution(raw,grade,unit,level,i){
 const {proof:[kind,e,b],prompt,proof,diagram}=raw;
 const id=`G${grade}${unit.book?'B':'A'}-${level.id+1}-${i+1}`,u=raw.u||'';
 assert(typeof prompt==='string'&&prompt.includes('？'),id+' '+prompt);
 const n=calc(e);let answer,wrongs=[];
 function num(t){return (raw.places==null?out(t):tidy(t).toFixed(raw.places).replace('-','−'))+(u?(u==='%'||u==='°'?'':' ')+u:'')}
 if(kind==='n'){
  assert(Math.abs(n-tidy(n))<1e-8&&String(tidy(n)).length<18,id);
  answer=num(n);
  const decimals=(String(tidy(n)).split('.')[1]||'').length;
  const step=raw.places!=null?10**(-raw.places):decimals?10**(-Math.min(decimals,3)):n>1000000?10000:n>5000?100:n>120?10:1;
  const vals=(raw.others||[]).concat([1,-1,2,-2,10,-10,3,5,7,8].map(v=>tidy(n+v*step)));
  wrongs=vals.filter(x=>Number.isFinite(x)&&(n<0||x>=0)&&(!(u==='%'&&n<=100)||x<=100)).map(num);
 }else if(kind==='k'){
  assert(Number.isInteger(n)&&n>=0&&n<b.length&&b.length===4,id+' '+e);
  answer=b[n];wrongs=b.slice();
 }else if(kind==='f'){
  const d=calc(b);answer=fraction(n,d);
  wrongs=[n+1,n-1,n+2,n-2,n+d,n+3,n+4,n+5].filter(v=>v>=0).map(x=>fraction(x,d));
  if(n)wrongs.unshift(fraction(d,n),fraction(n,d+1));
 }else if(kind==='r'){
  const d=calc(b),v=Math.floor(n/d),r=n%d;assert(r>0&&d>r);
  const rem=(x,y)=>x+' 余 '+y;
  answer=rem(v,r);wrongs=[rem(v+1,r),rem(v-1,r),rem(v,(r+1)%d||1),rem(v+2,r)];
 }else if(kind==='h'){
  answer=clock(n);wrongs=[30,-30,60,-60,15].filter(x=>n+x>=0).map(x=>clock(n+x));
 }
 let choices=[...new Set(wrongs)].filter(x=>x!==answer).slice(0,3);
 assert(choices.length===3&&choices.every(v=>typeof v==='string')&&answer,id+' '+prompt+' '+wrongs);
 let seed=(level.id+grade*197)*739+(i+3)*7151;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let j=2;j>0;j--){const k=Math.floor(rand()*(j+1));[choices[k],choices[j]]=[choices[j],choices[k]]}
 const key=[3,0,1,2,1,3,2,0,3,1][(i+level.id*7+grade)%10];
 choices.splice(key,0,answer);
 if(!raw.solution)assert(kind==='n'&&!/[a-z%]/.test(e),id+' missing guide');
 const explain=(raw.solution||fmt(e)+' ＝ ◇。').replaceAll('◇',answer);
 const hint=raw.hint||level.tip;
 assert(explain.includes(answer)&&hint&&hint.length<=105,id+' '+explain+' '+answer);
 assert(!/NaN|undefined|[<>]|◇|\.\d{7,}/.test([prompt,hint,explain,...choices].join('|')),id+' '+prompt+' '+explain);
 assert(prompt.length<=95&&choices.every(x=>x.length<=23),id+' '+prompt);
 return {id,topic:level.id,prompt,choices,answer:key,options:[0,1,2,3],hint,solution:explain,proof,unit:u,...(raw.places==null?{}:{places:raw.places}),...(diagram?{diagram}:{})};
}
function create(grade){
 const bank={grade,edition:'冀教版 · '+cn[grade]+'年级数学',units:[],levels:[],questions:[]};
 let unit=null;
 function U(book,index,name,page,end,overview,art='apple'){
  const id=bank.units.length;
  const label=Number.isInteger(index)?index?'第'+cn[index]+'单元':'综合与实践':index;
  assert(!unit||unit.book===book||unit.book===0&&book===1);
  assert(page<=end);
  unit={id,name,book,page,end,overview,art,label};bank.units.push(unit);
 }
 function L(page,name,tip,make,section=''){
  assert(unit&&page>=unit.page&&page<=unit.end,name+' '+page);
  const level={id:bank.levels.length,book:unit.book,unit:unit.id,skill:unit.name,section,page,name,tip,art:unit.art};
  bank.levels.push(level);
  const seen=new Set();
  for(let i=0;i<10;i++){
   const q=solution(make(i),grade,unit,level,i);
   const key=[q.prompt,q.diagram?.alt,JSON.stringify(q.choices.slice().sort())].join('~');
   assert(!seen.has(key),'repeated '+q.id+' '+name+' '+key);seen.add(key);bank.questions.push(q);
  }
 }
 const ctx={U,L,N,K,F,R,H,S,C,cn,dec,gcd,rotate,out,D,clock,fmt,fraction,letters,sequence};
 for(const v of ['a','b'])require('./g'+grade+v+'.cjs')(ctx);
 assert(bank.units.every(u=>bank.levels.some(l=>l.unit===u.id)));
 return bank;
}
async function generate(grade){
 const bank=create(grade);
 const cache=new Map();
 for(const q of bank.questions)if(q.diagram){
  const raw=q.diagram;assert(raw.alt&&raw.w>0&&raw.h>0&&!/undefined|NaN/.test(raw.body));
  if(!cache.has(raw.body))cache.set(raw.body,await encode(raw));
  q.diagram={...cache.get(raw.body),alt:raw.alt};
 }
 const json=JSON.stringify(bank)+'\n';
 const root=path.resolve(__dirname,'../..');
 fs.writeFileSync(path.join(root,'AcornMath/Core/Bank'+grade+'.json'),json);
 const android=path.join(root,'Android/app/src/main/assets');
 if(fs.existsSync(android))fs.writeFileSync(path.join(android,'bank'+grade+'.json'),json);
 console.log('G'+grade,...['units','levels','questions'].map(k=>bank[k].length),bank.questions.filter(q=>q.diagram).length,'illustrated',Buffer.byteLength(json),'bytes');
}
module.exports={create,calc};
if(require.main===module)(async()=>{for(const g of process.argv.length>2?process.argv.slice(2).map(Number):[3,4,5,6])await generate(g)})().catch(e=>{console.error(e);process.exitCode=1});
