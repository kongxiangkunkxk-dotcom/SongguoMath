// Generate an original question bank in textbook order. Run from the project root.
// Each proof is a typed, non-executable arithmetic or diagram specification.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=require('./diagrams.cjs');
const bank={edition:'冀教版 · 二年级数学',units:[],levels:[],questions:[]};
const digits='零一二三四五六七八九';
const units=['','十','百','千','万'];
const cn=n=>{
  if(!n)return '零';
  let s='',zero=false;
  for(let j=4;j>=0;j--) {
    const v=Math.floor(n/(10**j))%10;
    if(v){if(zero)s+='零';if(!(j===1&&v===1&&s===''))s+=digits[v];s+=units[j];zero=false;}
    else if(s)zero=true;
  }
  return s;
};
const clockText=(h,m)=>`${(h+Math.floor(m/60)-1)%12+1}:${String(m%60).padStart(2,'0')}`;
const rmb=j=>`${Math.floor(j/10)} 元 ${j%10} 角`;
function solve([op,a,b,c,e]) {
  switch(op){
    case 'add':return a+b;
    case 'sub':return a-b;
    case 'mul':return a*b;
    case 'div':assert.equal(a%b,0);return a/b;
    case 'plus3':return a+b+c;
    case 'minus3':return a-b-c;
    case 'pm':return a+b-c;
    case 'mp':return a-b+c;
    case 'paren':return a-(b-c);
    case 'decimal':return rmb(a);
    case 'price':return (a/10).toFixed(2)+' 元';
    case 'change':return rmb(a-b);
    case 'pay':return a*10+b;
    case 'repeat':return Array(a).fill(b).join(' ＋ ');
    case 'equation':return `${a} ${c} ${b}`;
    case 'term':return b===0?'被除数':b===1?'除数':'商';
    case 'factor':return b===2?'积':'乘数';
    case 'shape':return a.filter(x=>x[0]===b).length;
    case 'color':return a.filter(x=>x[1]===b).length;
    case 'both':return a.filter(x=>x[0]===b&&x[1]===c).length;
    case 'identify':return d.shapes[a[b][0]];
    case 'fold':return ['三角形','长方形','长方形','长方形'][a];
    case 'foldCount':return 2**a;
    case 'tangram':return [5,2,1,2,1,1,7,2,5,3][a];
    case 'seq':return d.shapes[a[b%a.length]];
    case 'missingShape':return d.shapes[a.find(n=>!b.includes(n))];
    case 'grid':return a.find(n=>!b.includes(n));
    case 'clock':return clockText(a,b);
    case 'minutes':return a*60+b;
    case 'rem':return a%b;
    case 'quot':return Math.floor(a/b);
    case 'up':return Math.ceil(a/b);
    case 'product':return Math.floor(a/b)*b;
    case 'pair':return `${Math.floor(a/b)} 余 ${a%b}`;
    case 'test':return a*b+c;
    case 'meters':return a*100+b;
    case 'read':return cn(a);
    case 'value':return Math.floor(a/(10**b))%10*(10**b);
    case 'places':return a*1000+b*100+c*10+e;
    case 'abacus':return a.reduce((s,[u,l])=>s*10+u*5+l,0);
    case 'max':return Math.max(...a);
    case 'min':return Math.min(...a);
    case 'rank':return Number([...a].sort((n,m)=>b?m-n:n-m).join(''));
    case 'chart':return a[b];
    case 'chartDiff':return Math.max(...a)-Math.min(...a);
    case 'chartSum':return a.reduce((x,y)=>x+y,0);
    case 'checking':return `${a} ${c} ${b} ＝ ${e}`;
    case 'step':return a+b*c;
    case 'orders':return a*(a-1)*(b===3?a-2:1);
    default:throw Error(op);
  }
}
// These are the starting pages of textbook sections, not a claim that a
// particular original question is printed on that page.
const groups={
  2:{20:'认识乘法',24:'认识除法'},
  3:{33:'2～5 的乘法口诀',39:'6～9 的乘法口诀'},
  5:{60:'用 2～5 的乘法口诀求商',64:'用 6～9 的乘法口诀求商',77:'数学连环画'},
  11:{33:'1000 以内的数',44:'10000 以内的数',50:'口算加减',57:'掷点写数'},
  13:{64:'加法和减法',72:'加减法验算',76:'用加减法解决问题',87:'参观爱国主义教育基地'}
};
let unit,level;
function section(name,page,end,art,overview){
  const id=bank.units.length,n=id%8,book=Math.floor(id/8);
  unit={id,name,book,page,end,art,overview,label:n?'第'+digits[n]+'单元':'综合与实践'};
  bank.units.push(unit);
}
function lesson(name,page,tip,make){
  level={id:bank.levels.length,unit:unit.id,book:unit.book,name,skill:unit.name,art:unit.art,tip,page,section:groups[unit.id]?.[page]||''};
  assert.ok(page>=unit.page&&page<=unit.end,name);bank.levels.push(level);
  let seen=new Set();
  for(let i=0;i<10;i++){
    const raw=make(i);
    const id=`${unit.book?'B':'A'}${unit.id%8}-${String(level.id+1).padStart(2,'0')}-${i+1}`;
    const {proof,prompt,hint,solution,diagram,unit:suffix='',others=[]}=raw;
    const key=JSON.stringify([prompt,diagram?.alt,['max','min'].includes(proof[0])?proof[1]:null]);
    assert.ok(!seen.has(key),'Repeated within '+name+' '+key);seen.add(key);
    const right=solve(proof);
    if(typeof right==='number')assert.ok(Number.isInteger(right)&&right>=0,'Bad number '+id+right);
    const fmt=v=>String(v)+(suffix?' '+suffix:'');
    let wrong=others.slice();
    if(typeof right==='number'){
      const delta=right>150?[10,-10,100,-100,1,-1]:right>15?[1,-1,10,-10,2,-2]:[1,-1,2,-2,3,4];
      wrong=wrong.concat(delta.map(n=>right+n).filter(x=>x>=0));
    }
    const candidates=[...new Set(wrong.map(fmt))].filter(v=>v!==fmt(right));
    assert.ok(candidates.length>=3,'Need distractors '+id);
    const choices=candidates.slice(0,3);
    // Deterministic option shuffle. No random tracking identifiers.
    let seed=(level.id+113)*9277+(i+17)*1931;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let k=2;k>0;k--){const j=Math.floor(rand()*(k+1));[choices[k],choices[j]]=[choices[j],choices[k]];}
    const answer=[2,0,3,1,2,1,3,0,1,3][(i+level.id*3)%10];
    choices.splice(answer,0,fmt(right));
    const explain=solution.replaceAll('◇',fmt(right));
    assert.ok(explain.includes(fmt(right)),'No answer in explanation of '+id);
    assert.ok(!/undefined|NaN|◇/.test([explain,hint,prompt,...choices].join('')),'Incomplete '+id);
    bank.questions.push({id,topic:level.id,prompt,choices,answer,options:[0,1,2,3],hint,solution:explain,proof,unit:suffix,...(diagram?{diagram}:{})});
  }
}
const ask=(prompt,proof,unit,hint,solution,diagram,others)=>({prompt,proof,unit,hint,solution,diagram,others});
const pick=(prompt,proof,others,hint,solution,diagram)=>ask(prompt,proof,'',hint,solution,diagram,others);
const calc=(a,b,op,hint)=>{
  const sign={add:'＋',sub:'－',mul:'×',div:'÷'}[op],formula=`${a} ${sign} ${b}`;
  return ask(formula+' ＝ ？',[op,a,b],'',hint,formula+' ＝ ◇。');
};
const ctx={section,lesson,ask,pick,calc,d,cn,clockText,rmb,digits};
async function build(){
  require('./upper.cjs')(ctx);require('./lower.cjs')(ctx);
  assert.equal(bank.units.length,16);
  const cache=new Map();
  for(const item of bank.questions)if(item.diagram){
    const spec=item.diagram,key=spec.body;
    if(!cache.has(key))cache.set(key,await d.encode(spec));
    item.diagram={...cache.get(key),alt:spec.alt};
  }
  const file=path.join(__dirname,'../AcornMath/Core/Bank.json');
  const json=JSON.stringify(bank)+'\n';
  fs.writeFileSync(file,json);
  const android=path.resolve(__dirname,'../Android/app/src/main/assets');
  if(fs.existsSync(android))fs.writeFileSync(path.join(android,'bank.json'),json);
  console.log(bank.units.map(u=>[u.label,u.name,bank.levels.filter(l=>l.unit===u.id).length].join(' ')).join('\n'));
  console.log(bank.levels.length,'skills',bank.questions.length,'questions',cache.size,'figures',fs.statSync(file).size,'bytes');
}
build().catch(error=>{console.error(error);process.exitCode=1;});
