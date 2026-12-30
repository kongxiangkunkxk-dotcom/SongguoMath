"""Verify authored lessons with exact rational arithmetic, separate from the JS generator.
Python standard library only. No evaluation of arbitrary code from the bank.
"""
from pathlib import Path
from fractions import Fraction as Q
from collections import Counter
import ast,operator,math,re,calendar,json,sys,base64,struct,zlib,hashlib
ROOT=Path(__file__).resolve().parents[2]
CORE=ROOT/'AcornMath'/'Core'
ANDROID=ROOT/'Android'/'app'/'src'/'main'/'assets'
if not CORE.is_dir():CORE=ANDROID if ANDROID.is_dir() else ROOT/'app'/'src'/'main'/'assets'
assert __debug__
expected={
 2:(8,8,49,46,184),3:(7,10,43,48,120),4:(8,10,47,45,130),
 5:(9,9,46,45,160),6:(10,6,49,46,160)}
outlines={
 3:'称量物体|倍的认识|多位数乘一位数|线和角|多位数除以一位数|探索乐园|期末复习|年、月、日的奥秘|问题与运算（二）|观察物体|多位数乘法|测量（二）|数据收集和整理|生活中的小数|图形的运动（一）|探索乐园|期末复习',
 4:'度量衡的故事|除数是两位数的除法|多边形的认识|认识更大的数|周长|平均数|探索乐园|期末复习|观察物体（二）|用字母表示数|三位数乘两位数|多边形的认识|分数的意义和性质|小数的认识|复式条形统计图|小数加法和减法|探索乐园|整理与评价',
 5:'激情奥运|小数的认识与加减法|图形的运动（二）|小数乘法和除法|随机现象发生的可能性|小数应用问题|多边形的面积|探索乐园|期末复习|图形的运动（二）|异分母分数加减法|长方体和正方体|分数乘法|长方体和正方体的体积|分数除法|折线统计图|探索乐园|整理与评价',
 6:'节约水资源|含有字母的式子|分数乘法和除法|用数对表示位置|分数应用问题|比和比例|圆|百分数|探索乐园|期末复习|生活中的负数|位置|正比例 反比例|圆柱和圆锥|探索乐园|回顾与整理'}
intfn=lambda f:lambda *xs:f(*(int(x) for x in xs))
ops={ast.Add:operator.add,ast.Sub:operator.sub,ast.Mult:operator.mul,ast.Div:operator.truediv,ast.Mod:operator.mod}
fn={'abs':abs,'ceil':math.ceil,'floor':math.floor,'min':min,'max':max,
    'round':lambda x:math.floor(x+Q(1,2)),'lt':operator.lt,'eq':operator.eq,
    'day':intfn(lambda y,m:calendar.monthrange(y,m)[1]),'leap':intfn(calendar.isleap),
    'lcm':intfn(math.lcm),'gcd':intfn(math.gcd),'angle':lambda x:0 if x<90 else 1 if x==90 else 2 if x<180 else 3}
def value(expr):
    assert re.fullmatch(r'[a-z0-9.+*/%(), -]{1,110}',expr)
    def run(t):
        if type(t)==ast.Constant and type(t.value) in (int,float):return Q(ast.get_source_segment(expr,t))
        if type(t)==ast.UnaryOp and type(t.op)==ast.USub:return -run(t.operand)
        if type(t)==ast.BinOp:return ops[type(t.op)](run(t.left),run(t.right))
        if type(t)==ast.Call and type(t.func)==ast.Name and not t.keywords:return Q(fn[t.func.id](*(run(a) for a in t.args)))
        raise ValueError(expr)
    return run(ast.parse(expr,mode='eval').body)
def numbers(s):return [int(x) for x in re.findall(r'\d+',s)]
def classify(q,skill):
    """Resolve every non-numeric choice from question text or diagram, without using the generated option key."""
    p=q['prompt']; a=numbers(p);opts=q['choices'];alt=q.get('diagram',{}).get('alt','')
    if skill=='辨认角的种类':
        n=a[0];return '锐角' if n<90 else '直角' if n==90 else '钝角' if n<180 else '平角'
    if skill=='周期排列':return ['正方形','圆','三角形'][a[0]%3]
    if skill=='认识旋转':return '旋转' if any(x in p for x in ['风车','指针','车轮','电扇','绕轴']) else '平移'
    if skill=='三角形的三边关系':
        good=[opt for opt in opts if abs(a[0]-a[1])<numbers(opt)[0]<a[0]+a[1]]
        assert len(good)==1;return good[0]
    if skill=='按角给三角形分类':return ('锐角' if a[0]<90 else '直角' if a[0]==90 else '钝角')+'三角形'
    if skill=='辨认梯形':return '梯形' if a[0]!=a[1] else '平行四边形'
    if skill in ('表示加减关系','字母表示数量关系'):return 'a'+('−' if '少 ' in p or '借走' in p else '＋')+str(a[0])
    if skill=='表示倍数关系':return str(a[0])+'x'
    if skill=='小数的性质':
        goal=Q(re.search(r'\d+\.\d+',p)[0]);good=[opt for opt in opts if Q(opt)==goal];assert len(good)==1;return good[0]
    if skill=='旋转后的方向':return ['向上','向右','向下','向左'][a[0]%4]
    if skill=='循环小数':return '372'[(a[-1]-1)%3]
    if skill=='一定、可能、不可能':return '不可能' if a[0]==0 else '一定' if a[1]==0 else '可能但不一定'
    if skill=='比较可能性':return '黄色可能性大' if a[0]>a[1] else '绿色可能性大' if a[1]>a[0] else '两色机会相同'
    if skill=='比较异分母分数':
        x,y=Q(a[0],a[1]),Q(a[2],a[3]);return '左边大' if x>y else '相等' if x==y else '右边大'
    if skill=='认识数对':
        x,y=numbers(alt)[-2:];return f'（{x}，{y}）'
    if skill=='确定同一行的位置':
        good=[x for x in opts if numbers(x)[1]==a[1]];assert len(good)==1;return good[0]
    if skill=='判断正比例与反比例':return '正比例' if '单价固定' in p else '反比例'
    raise ValueError(skill)
def scalar(x,unit):
    suffix=('' if unit in ('%','°') else ' ')+unit if unit else ''
    if suffix:assert x.endswith(suffix);x=x[:-len(suffix)]
    return Q(x.replace('−','-'))
def check_question(q,l):
    kind,expr,*items=q['proof'];opts=q['choices'];correct=opts[q['answer']]
    v=value(expr)
    if kind in ('f','n'):
        if kind=='f':v/=value(items[0])
        values=[scalar(x,q['unit']) for x in opts]
        assert len(set(values))==4,(q['id'],opts)
        assert values[q['answer']]==v,(q['id'],expr,v,correct,q['prompt'])
        if kind=='f':assert str(v)==correct
        if 'places' in q:assert all(x.count('.')==1 and len(x.split('.')[1])==q['places'] for x in opts)
    elif kind=='k':
        assert correct==classify(q,l['name'])==items[0][int(v)],q['id']
    elif kind=='h':
        h,m=map(int,correct.split(':'));assert 0<=h<24 and 0<=m<60 and h*60+m==v%1440
    elif kind=='r':
        a,b=numbers(correct);d=value(items[0]);assert a*d+b==v and 0<=b<d
    else:raise ValueError(q['id'])
    if l['name'] in ('读图写分数','圆的面积','圆的周长','长方体体积','三角形的面积','梯形的面积','平行四边形的面积','圆柱体积','圆锥体积','圆柱的侧面积','圆柱的侧面展开') and 'diagram' in q:
        a=numbers(q['diagram']['alt']);pi=Q(314,100)
        k=l['name']
        if k=='读图写分数':assert Q(a[1],a[0])==v
        if k=='圆的面积':assert pi*a[0]**2==v
        if k=='圆的周长':assert pi*a[0]==v
        if k=='长方体体积':assert math.prod(a)==v
        if k=='三角形的面积':assert math.prod(a)==2*v
        if k=='平行四边形的面积':assert math.prod(a)==v
        if k=='梯形的面积':assert (a[0]+a[1])*a[2]==2*v
        if k=='圆柱体积':assert pi*a[0]**2*a[1]==v
        if k=='圆锥体积':assert pi*a[0]**2*a[1]==v*3
        if k=='圆柱的侧面积':assert 2*pi*a[0]*a[1]==v

def image(d):
    assert d['alt'] and 'undefined' not in d['alt']
    b=base64.b64decode(d['png'],validate=True)
    assert b[:8]==b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II',b[16:24])==(2*d['width'],2*d['height'])
    i=8;parts=[]
    while i<len(b):
        n=int.from_bytes(b[i:i+4],'big');chunk=b[i+4:i+n+8]
        assert zlib.crc32(chunk)==int.from_bytes(b[i+n+8:i+n+12],'big')
        if chunk[:4]==b'IDAT':parts.append(chunk[4:])
        i+=n+12
    assert chunk[:4]==b'IEND' and i==len(b) and zlib.decompress(b''.join(parts))
def verify():
    result=[0,0,0,0];ids=set()
    for grade in range(2,7):
        stem='Bank'+('' if grade==2 else str(grade))+'.json'
        source=CORE/stem
        if not source.exists():source=CORE/stem.lower()
        data=source.read_bytes();b=json.loads(data)
        if ANDROID.is_dir():assert (ANDROID/stem.lower()).read_bytes()==data
        U,L,T=b['units'],b['levels'],b['questions'];ua,ub,la,lb,illustrated=expected[grade]
        assert b.get('grade',2)==grade and [u['book'] for u in U]==[0]*ua+[1]*ub
        assert [l['book'] for l in L]==[0]*la+[1]*lb
        assert [u['id'] for u in U]==list(range(ua+ub))
        assert [l['id'] for l in L]==list(range(la+lb))
        assert sorted(set(l['unit'] for l in L))==list(range(len(U)))
        assert [l['unit'] for l in L]==sorted(l['unit'] for l in L)
        if grade>2:assert [u['name'] for u in U]==outlines[grade].split('|')
        else:assert hashlib.sha256(data).hexdigest()=='56de175872abeaf365aa1a8c6b62d330b32ef56ac225a1194b01b0cc3f0aeded'
        assert Counter(t['topic'] for t in T)=={l['id']:10 for l in L}
        pics=0;seen=set()
        for q in T:
            l=L[q['topic']];u=U[l['unit']]
            assert u['book']==l['book'] and u['name']==l['skill'] and u['page']<=l['page']<=u['end']
            assert q['id'] not in ids;ids.add(q['id'])
            assert q['options']==[0,1,2,3] and len(set(q['choices']))==len(q['choices'])==4 and q['answer'] in q['options']
            assert q['prompt'] and l['tip'] and q['hint'] and q['choices'][q['answer']] in q['solution']
            assert not re.search(r'[<>◇]|NaN|undefined|Infinity',' '.join([q['prompt'],q['solution'],q['hint']]+q['choices']))
            if 'diagram' in q:image(q['diagram']);pics+=1
            if grade>2:
                key=(q['prompt'],q.get('diagram',{}).get('alt'),tuple(sorted(q['choices'])))
                assert key not in seen,(q['id'],q['prompt']);seen.add(key)
                try:check_question(q,l)
                except Exception:print('Check failed',q['id'],q['prompt'],q['choices'],q['proof']);raise
        assert pics==illustrated and len(T)==10*len(L)
        print('PASS grade',grade,len(U),'units',len(L),'skills',len(T),'questions',pics,'figures')
        result=[x+y for x,y in zip(result,[len(U),len(L),len(T),pics])]
    assert result==[85,464,4640,754]
    print('PASS all five grade banks',result,'including exact rational checks for 3690 additional exercises')
if __name__=='__main__':verify()
