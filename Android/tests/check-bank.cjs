// Independent arithmetic, unit and diagram metadata checks. No third-party runtime.
'use strict';
const assert=require('node:assert/strict');
const bank=require('../app/src/main/assets/bank.json'),{levels,questions,units}=bank;
const names=['快乐购物','问题与运算（一）','乘法和除法','乘法口诀','认识图形（二）','用乘法口诀求商','探索乐园','期末复习',
  '时间在哪里','有余数的除法','测量（一）','生活中的大数','分类（二）','三位数加减','探索乐园','学段复习'];
assert.deepEqual(units.map(u=>u.name),names);
assert.deepEqual(units.map(u=>u.page),[2,10,20,33,50,60,78,82,2,12,23,33,58,64,89,93]);
assert.deepEqual(units.map(u=>u.end),[9,19,32,49,59,77,81,95,11,22,32,57,63,88,92,107]);
assert.deepEqual(units.map(u=>levels.filter(l=>l.unit===u.id).length),[5,5,6,9,5,10,4,5,5,5,4,11,3,11,2,5]);
assert.equal(levels.length,95);assert.equal(questions.length,950);
assert.equal(new Set(questions.map(q=>q.id)).size,950);
const shapes=['圆','三角形','正方形','长方形','平行四边形'];
const readings={109:'一百零九',306:'三百零六',631:'六百三十一',888:'八百八十八',409:'四百零九',
  1030:'一千零三十',3026:'三千零二十六',5260:'五千二百六十',7777:'七千七百七十七',9001:'九千零一'};
const money=x=>`${(x-x%10)/10} 元 ${x%10} 角`;
const quotient=(a,b)=>{assert(b>0);let r=a,n=0;while(r>=b){r-=b;n++}return [n,r]};
const sum=a=>a.reduce((x,y)=>x+y,0);
function numeric(s){
  const m=s.match(/^(\d+) ([×÷＋－]) (\d+)(?: ＝ (\d+))?$/);assert(m,s);
  const [,x,sym,y,z]=m;
  const value={'×':x*y,'÷':x/y,'＋':+x+(+y),'－':x-y}[sym];
  return z===undefined?value:value===Number(z);
}
function perms(values,n){
  if(!n)return [''];
  return values.flatMap(x=>perms(values.filter(y=>x!==y),n-1).map(y=>String(x)+y));
}
function answer(q){
  const [op,a,b,c,e]=q.proof;
  switch(op){
    case 'add':return sum([a,b]);
    case 'sub':assert(a>=b);return a+(-b);
    case 'mul':return sum(Array.from({length:b},()=>a));
    case 'div':{const [v,r]=quotient(a,b);assert.equal(r,0);return v}
    case 'plus3':return sum([a,b,c]);
    case 'pm':return a+(b-c);
    case 'mp':return a+(c-b);
    case 'minus3':return a-(b+c);
    case 'paren':return a+c-b;
    case 'decimal':assert(q.prompt.includes((a/10).toFixed(2)));return money(a);
    case 'price':return `${Math.trunc(a/10)}.${a%10}0 元`;
    case 'change':return money(a-b);
    case 'pay':return Number(String(a)+b);
    case 'repeat':{
      const found=q.choices.filter(x=>{const t=x.split(' ＋ ').map(Number);return t.length===a&&t.every(n=>n===b)});
      assert.equal(found.length,1);return found[0];
    }
    case 'equation':{
      const right=q.choices.filter(x=>numeric(x)===a*b);
      assert.equal(right.length,1);return right[0];
    }
    case 'factor':assert.equal(a[0]*a[1],a[2]);return ['乘数','乘数','积'][b];
    case 'term':assert.equal(a[0],a[1]*a[2]);return ['被除数','除数','商'][b];
    case 'identify':assert(q.diagram.alt.includes(`${b+1} 号`));return shapes[a[b][0]];
    case 'shape':return sum(a.map(([x])=>+(x===b)));
    case 'color':return sum(a.map(([,x])=>+(x===b)));
    case 'both':return sum(a.map(([x,y])=>+(x===b&&y===c)));
    case 'fold':return q.diagram.alt.includes('对角')?'三角形':'长方形';
    case 'foldCount':return Array(a).fill(2).reduce((x,y)=>x*y,1);
    case 'tangram':{
      const large=2,mid=1,small=2,quad=2,all=large+mid+small+quad;
      return [all-quad,large,mid,small,1,1,all,quad,all-large,large+mid][a];
    }
    case 'checking':{
      const correct=q.choices.filter(x=>numeric(x));assert.equal(correct.length,1);return correct[0];
    }
    case 'seq':return shapes[Array(4).fill(a).flat()[b]];
    case 'missingShape':case 'grid':{
      const missing=a.filter(x=>b.indexOf(x)<0);assert.equal(missing.length,1);return op==='grid'?missing[0]:shapes[missing[0]];
    }
    case 'clock':{
      const minutes=a*60+b,hh=Math.trunc(minutes/60)%12||12;
      return hh+':'+String(minutes%60).padStart(2,'0');
    }
    case 'minutes':return sum(Array(a).fill(60))+b;
    case 'rem':case 'quot':case 'up':case 'product':case 'pair':{
      const [qv,r]=quotient(a,b);assert(r>0&&r<b);
      return {rem:r,quot:qv,up:qv+1,product:a-r,pair:qv+' 余 '+r}[op];
    }
    case 'test':assert(c<b);return sum(Array(a).fill(b))+c;
    case 'meters':return Number(a+String(b).padStart(2,'0'));
    case 'read':return readings[a];
    case 'places':return Number([a,b,c,e].join(''));
    case 'value':return Number(String(a).at(-1-b)+'0'.repeat(b));
    case 'abacus':{
      const ds=a.map(([upper,lower])=>{assert(upper===0||upper===1);assert(lower>=0&&lower<=4);return (upper?5:0)+lower});
      return Number(ds.join(''));
    }
    case 'max':case 'min':{
      assert.deepEqual(q.choices.map(Number).sort(),[...a].sort());
      return a.slice().sort((a,b)=>a-b)[op==='max'?3:0];
    }
    case 'rank':return Math.max(...perms(a,3).map(Number));
    case 'chartDiff':return Math.max(...a.flatMap(x=>a.map(y=>Math.abs(y-x))));
    case 'chartSum':return sum(a);
    case 'chart':return a[b];
    case 'step':return sum([a,...Array(c).fill(b)]);
    case 'orders':return new Set(perms(Array.from({length:a},(_,i)=>i),b)).size;
    default:throw Error('Unsupported proof '+op);
  }
}
let images=0;
for(const l of levels){
  const u=units[l.unit],pool=questions.filter(q=>q.topic===l.id);
  assert.equal(pool.length,10);assert.equal(l.book,u.book);assert.equal(l.skill,u.name);
  assert(l.page>=u.page&&l.page<=u.end);
  const unique=new Set();
  for(const q of pool){
    assert.deepEqual(q.options,[0,1,2,3]);assert.equal(new Set(q.choices).size,4);
    assert(q.options.includes(q.answer));assert(q.prompt&&q.solution&&q.hint);
    const expected=answer(q);assert.notEqual(expected,undefined);
    const display=String(expected)+(q.unit?' '+q.unit:'');
    assert.equal(display,q.choices[q.answer],q.id+' '+q.prompt);assert(q.solution.includes(display));
    assert(!/NaN|undefined|[<>]/.test([q.prompt,q.solution,q.hint,...q.choices].join(' ')));
    unique.add(JSON.stringify([q.prompt,q.diagram?.alt,q.choices.slice().sort()]));
    if(q.diagram){
      const {width,height,png,alt}=q.diagram,b=Buffer.from(png,'base64');
      assert(alt&&width>0&&height>0);assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
      assert.equal(b.readUInt32BE(16),width*2);assert.equal(b.readUInt32BE(20),height*2);images++;
    }
  }
  assert.equal(unique.size,10,l.name);
}
console.log('PASS 16 ordered chapters, 95 skills, 950 answers independently computed,',images,'illustrated questions');
