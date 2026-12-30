"""Create a readable curriculum index from the exact JSON banks in the app."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
titles="零一二三四五六"
links=[
    [("上册目录","https://51jiaoxue.cn/post/222.html"),("下册目录","https://51jiaoxue.cn/post/223.html"),("二年级逐项说明","教材对照.md")],
    [("上册目录","https://51jiaoxue.cn/post/224.html"),("下册目录","https://51jiaoxue.cn/post/225.html"),("课时对照","https://jx.panqjy.cn/album-139177.html")],
    [("上册目录","https://51jiaoxue.cn/post/226.html"),("上册课时","https://jx.panqjy.cn/album-150021.html"),("下册目录","https://www.51jiaoxue.cn/post/227.html"),("下册教学资源","https://max.book118.com/html/2026/0731/5022101111013301.shtm")],
    [("上册目录","https://51jiaoxue.cn/post/228.html"),("上册课时","https://jx.panqjy.cn/album-153740.html"),("下册目录","https://www.51jiaoxue.cn/post/229.html"),("下册教学资源","https://max.book118.com/html/2026/0807/7110153156011140.shtm")],
    [("上册分单元目录","https://jx.panqjy.cn/kejian/shuxue/xxjjblnjsc-c4092307/"),("上册课时","https://jx.panqjy.cn/album-150405.html"),("上册教学资源","https://max.book118.com/html/2026/0729/8122035131010113.shtm"),("下册目录","https://51jiaoxue.cn/post/231.html"),("下册教学资源","https://max.book118.com/html/2026/0803/7015000000011140.shtm")]
]
def generate():
    out=['# 松果数学 · 冀教版二至六年级练习目录','',
        '按年级和上下册排列。共 85 个单元或专题（含开篇实践、探索和复习）、464 个练习点、4,640 道原创题。每个练习点有两组不同的五题关卡。练习点是为了分组练习所做的细分，题目、提示及讲解均为本项目编写。','',
        '## 如何和纸质课本对照','',
        '先看第一课名称，再核对单元。公开目录、教学资源与不同印次可能有差异，表内页码仅作定位参考。六上没有取得足够可靠的完整页码，省略页号。四下、五下、六下采用下表所列开篇的冀教版目录，尚不能确认与 2027 年春季修订本逐项相同。四至六年级换用新教材的时间背景可参阅[石家庄市教育局答复](https://www.sjz.gov.cn/zmhd/zfxxdetail.jsp?id=584169)。','',
        '本项目与出版社无隶属关系，未使用教材扫描页、教材原题、教师用书或第三方课件图片。下列链接给家长核对版本，练习时无需访问。','',
        '| 册别 | 开篇 | 单元或专题 | 练习点 | 题数 | 其中带图 |','|---|---|---:|---:|---:|---:|']
    detail=[]
    for grade in range(2,7):
        src=ROOT/'AcornMath/Core'/('Bank'+('' if grade==2 else str(grade))+'.json')
        b=json.loads(src.read_text('utf-8'))
        name=titles[grade]+'年级'
        detail+=['',f'## {name}','','参考了'+'、'.join(f'[{n}]({url})' for n,url in links[grade-2])+'。']
        for v in [0,1]:
            label=name+('上册','下册')[v]
            units=[u for u in b['units'] if u['book']==v]
            levels=[l for l in b['levels'] if l['book']==v]
            questions=[q for q in b['questions'] if b['levels'][q['topic']]['book']==v]
            figures=sum('diagram' in q for q in questions)
            first=units[0]['name']
            out+=[f'| {label} | {first} | {len(units)} | {len(levels)} | {len(questions)} | {figures} |']
            detail+=['',f'### {label}','']
            if grade>=4 and v:
                detail+=['本册以「'+first+'」开篇。请先核对纸质课本目录。','']
            detail+=['| 课本顺序 | 单元或专题 | 参考页 | 练习点数 | 按闯关顺序排列的知识点 |','|---|---|---:|---:|---|']
            for u in units:
                part=[l for l in levels if l['unit']==u['id']]
                pages=f"{u['page']}–{u['end']}" if u['page'] else '—'
                items=[];last=None
                for l in part:
                    head='【'+l['section']+'】' if l['section'] and l['section']!=last else ''
                    items.append(head+l['name'])
                    last=l['section']
                detail+=[f"| {u['label']} | {u['name']} | {pages} | {len(part)} | {'、'.join(items)} |"]
    text='\n'.join(out+detail)+'\n'
    (ROOT/'Docs/课程对照.md').write_text(text,encoding='utf8',newline='\n')
    print('10 volumes • 85 modules • 464 topics')
if __name__=='__main__':generate()
