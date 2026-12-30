package cn.songguo.jijiaomath;

import android.app.AlertDialog;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;
import java.util.ArrayList;
import static cn.songguo.jijiaomath.Course.*;
import static cn.songguo.jijiaomath.Practice.*;

public final class MainActivity extends Forest {
    @Override void content(LinearLayout page) {
        switch (p.page) {
            case MAP: home(page);break;
            case LESSONS: lessons(page);break;
            case PLAY: quiz(page);break;
            case RESULT: result(page);break;
            case BOOK: mistakes(page);break;
            case REPORT: report(page);break;
        }
    }
    private void grid(LinearLayout parent,ArrayList<View> cells,int columns,int gap){
        for(int i=0;i<cells.size();i+=columns) {
            LinearLayout line=row();line.setGravity(Gravity.TOP);
            for(int c=0;c<columns;c++)flex(line,i+c<cells.size()?cells.get(i+c):new Space(this),1,MATCH,c==0?0:gap);
            add(parent,line,MATCH,WRAP,i==0?0:gap);
        }
    }
    private void frame(FrameLayout box,View v,int width,int height,int gravity){
        FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(width<0?width:dp(width),height<0?height:dp(height));
        lp.gravity=gravity;box.addView(v,lp);
    }
    private void home(LinearLayout page) {
        FrameLayout banner=new FrameLayout(this);
        banner.setBackground(shape(0xffc8effa,24,0));banner.setClipToOutline(true);
        int h=wide?224:narrow?185:210;
        banner.setMinimumHeight(dp(h));
        // Keep the illustration from pushing the units below the fold on a tablet.
        // MATCH_PARENT is measured again by FrameLayout after the text is laid out.
        ImageView bg=new ImageView(this) {
            @Override protected void onMeasure(int wSpec,int hSpec) {
                super.onMeasure(wSpec,MeasureSpec.getMode(hSpec)==MeasureSpec.EXACTLY?hSpec:
                    MeasureSpec.makeMeasureSpec(dp(h),MeasureSpec.EXACTLY));
            }
        };
        bg.setImageResource(R.drawable.forest);
        bg.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        bg.setScaleType(ImageView.ScaleType.CENTER_CROP);
        frame(banner,bg,MATCH,MATCH,Gravity.CENTER);
        // An empty ImageView wraps to zero on the first AT_MOST pass. A plain View
        // consumes the whole available portrait viewport before the cards are measured.
        ImageView wash=new ImageView(this);
        wash.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        wash.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
            new int[]{0xb3edfaff,0x60f2feff,0x00e7fcff}));
        frame(banner,wash,MATCH,MATCH,Gravity.CENTER);
        boolean friend=!large && inner>=280;
        if(friend) {
            int size=Math.min((int)(h*1.26),Math.round(inner*.45f));
            ImageView squirrel=pic(R.drawable.friend,size,h);
            FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(dp(size),dp(h-7),Gravity.BOTTOM|Gravity.END);
            lp.rightMargin=dp(wide?70:narrow?1:22);
            banner.addView(squirrel,lp);
        }
        LinearLayout intro=col();intro.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);
        pad(intro,wide?44:narrow?15:26,15,8,18);
        add(intro,t("冀教版 · "+bank.title()+volumeName(p.volume),narrow?13:16,DEEP,true),MATCH,WRAP,0);
        TextView head=title("森林大冒险",wide?39:inner<345?25:30);head.setTextColor(DEEP);
        add(intro,head,MATCH,WRAP,5);
        String name=report.next.unit.name;
        String description=narrow && name.length()>5?name:name+" · 每关 5 题";
        add(intro,t(description,narrow?14:17,INK,true),MATCH,WRAP,5);
        String start=report.resume[report.next.id]!=null?"继续练习":report.badges==report.count?"再来一轮":"开始练习";
        TextView go=primary(start,()->p.start(report.next));icon(go,"play",WHITE,19);
        go.setContentDescription(start+"，"+report.next.name);
        pad(go,narrow?12:24,10,narrow?12:24,10);
        add(intro,go,WRAP,WRAP,wide?18:14);
        frame(banner,intro,friend?Math.round(inner*.60f):MATCH,WRAP,Gravity.START|Gravity.CENTER_VERTICAL);
        add(page,banner,MATCH,WRAP,0);
        LinearLayout selector=large?col():row();
        if(large)add(selector,picker(),MATCH,WRAP,0);
        else if(wide)add(selector,picker(),304,WRAP,0);
        else flex(selector,picker(),1,WRAP,0);
        if(wide)flex(selector,new Space(this),1,1,0);
        TextView progress=t("已通关"+(narrow?"\n":"  ")+report.badges+" / "+report.count,narrow?14:17,DEEP,true);
        progress.setGravity(Gravity.END|Gravity.CENTER_VERTICAL);
        if(large)add(selector,progress,MATCH,WRAP,8); else left(selector,progress,WRAP,WRAP,14);
        add(page,selector,MATCH,WRAP,wide?19:15);
        String note=bank.editionNote(p.volume);
        if(!note.isEmpty()){
            TextView caption=t(note,narrow?14:15,SUB,false);caption.setLineSpacing(dp(3),1);
            add(page,caption,MATCH,WRAP,9);
        }
        int columns=large||inner<285?1:width>=950?4:2;
        ArrayList<View> cards=new ArrayList<>();
        for(Unit u:bank.units)if(u.book==p.volume)cards.add(unitCard(u,inner/columns));
        LinearLayout list=col();grid(list,cards,columns,narrow?12:15);add(page,list,MATCH,WRAP,14);
    }
    private View unitCard(Unit u,int space) {
        boolean horizontal=space>=239&&!large;
        boolean active=report.next.unit==u;
        int color=u.id%SOFT.length, won=report.unitBadges[u.id];
        LinearLayout tile=col();tile.setBackground(touchable(WHITE,20,active?0xff2f9a66:BORDER));tile.setElevation(dp(1));
        pad(tile,horizontal?14:9,12,horizontal?14:9,horizontal?16:12);
        LinearLayout cap=row();
        TextView chip=label(u.label,ACCENT[color],SOFT[color]);
        if(space<175){chip.setTextSize(12);pad(chip,4,3,4,3);}
        add(cap,chip,WRAP,WRAP,0);flex(cap,new Space(this),1,1,0);
        add(cap,t(u.page>0?"第 "+u.page+" 页":"同步练习",space<175?12:14,SUB,false),WRAP,WRAP,0);
        add(tile,cap,MATCH,WRAP,0);
        LinearLayout body=horizontal?row():col();
        body.setGravity(Gravity.CENTER);
        int artSize=horizontal?68:60;
        add(body,pic(art(u),artSize,artSize),artSize,artSize,0);
        LinearLayout name=col();
        TextView text=t(u.name,horizontal?18:space<174?15:17,INK,true);
        String line=won==0?u.skills.size()+" 个练习点":"已通关 "+won+" / "+u.skills.size();
        TextView summary=t(line,horizontal?15:14,SUB,false);
        if(!horizontal){text.setGravity(Gravity.CENTER);summary.setGravity(Gravity.CENTER);}
        add(name,text,MATCH,WRAP,0);add(name,summary,MATCH,WRAP,5);
        if(horizontal)flex(body,name,1,WRAP,11);else add(body,name,MATCH,WRAP,3);
        add(tile,body,MATCH,WRAP,horizontal?11:5);
        bind(tile,u.label+"，"+u.name+(u.page>0?"，第 "+u.page+" 页":"")+"，"+line,()->p.openUnit(u));
        return tile;
    }
    private void lessons(LinearLayout page) {
        Unit u=bank.units.get(p.unit);
        LinearLayout top=large?col():row();
        TextView back=btn("教材目录",MINT,DEEP,()->p.show(MAP));icon(back,"back",DEEP,18);
        add(top,back,WRAP,WRAP,0);
        TextView where=t(bank.title()+volumeName(p.volume)+" · "+u.label+(u.page>0?" · 第 "+u.page+"–"+u.end+" 页":""),narrow?13:16,SUB,true);
        if(large)add(top,where,MATCH,WRAP,9);else {where.setGravity(Gravity.END);flex(top,where,1,WRAP,12);}
        add(page,top,MATCH,WRAP,0);
        LinearLayout banner=row();banner.setBackground(shape(0xffe4f3de,21,0));pad(banner,16,14,16,14);
        int image=narrow?71:91;
        if(!large)add(banner,pic(art(u),image,image),image,image,0);
        LinearLayout copy=col();add(copy,title(u.name,narrow?23:28),MATCH,WRAP,0);
        add(copy,t(u.overview,narrow?15:17,SUB,false),MATCH,WRAP,6);flex(banner,copy,1,WRAP,large?0:15);
        add(page,banner,MATCH,WRAP,14);
        LinearLayout summary=row();flex(summary,title("选一个知识点",narrow?18:20),1,WRAP,0);
        add(summary,t("已通关 "+report.unitBadges[u.id]+" / "+u.skills.size(),15,DEEP,true),WRAP,WRAP,0);
        add(page,summary,MATCH,WRAP,20);
        int prior=-1;
        for(Skill l:u.skills) {
            if(!l.section.isEmpty() && l.page!=prior) {
                LinearLayout chapter=row();
                flex(chapter,t(l.section,17,DEEP,true),1,WRAP,0);
                left(chapter,t("第 "+l.page+" 页起",14,SUB,false),WRAP,WRAP,10);
                add(page,chapter,MATCH,WRAP,17);
            }
            prior=l.page;
            if(bank.grade==2 && u.id%8==7&&l.ordinal==4){
                TextView reflect=btn("情感与态度 · 第 "+(p.volume==0?92:103)+" 页  想一想",MINT,DEEP,()->
                    new AlertDialog.Builder(this).setTitle("说说你的办法").setMessage("哪种方法让你更有信心？找一道现在会做的题，把办法讲给家人听吧。这一项不用打分。")
                        .setPositiveButton("知道了",null).show());
                add(page,reflect,MATCH,WRAP,12);
            }
            Round r=report.resume[l.id];boolean passed=report.passed[l.id];
            LinearLayout cell=row();cell.setBackground(touchable(WHITE,18,BORDER));pad(cell,14,15,14,15);cell.setElevation(dp(1));
            TextView order=center(passed?"✓":String.valueOf(l.ordinal),17,passed?DEEP:BROWN,true);
            order.setBackground(shape(passed?MINT:GOLD,30,0));add(cell,order,38,38,0);
            LinearLayout name=col();add(name,t(l.name,narrow?17:19,INK,true),MATCH,WRAP,0);
            String note=(l.section.isEmpty()&&l.page>0?"第 "+l.page+" 页起 · ":"")+(passed?"已通关":r!=null?"已保留进度":"每组 5 题");
            add(name,t(note,14,SUB,false),MATCH,WRAP,4);flex(cell,name,1,WRAP,12);
            String status=r!=null?"继续 "+(r.pos+1)+"/5":passed?"再练一组":"去练习";
            TextView action=t(status,narrow?14:16,DEEP,true);
            if(!large)action.setCompoundDrawables(null,null,new Symbol("next",DEEP,16),null);
            if(large)add(name,action,MATCH,WRAP,5);else left(cell,action,WRAP,WRAP,6);
            bind(cell,l.name+"，"+note+"，"+status,()->p.start(l));
            add(page,cell,MATCH,WRAP,12);
        }
    }
    private void quiz(LinearLayout page) {
        final int rev=p.revision;
        Round round=p.round(); Skill skill=round.skill; Step step=round.current(); Question q=step.q;
        LinearLayout header=row();
        boolean tight=compact && narrow && !large;
        int emblem=tight?43:54;
        if(!large)add(header,pic(art(skill.unit),emblem,emblem),emblem,emblem,0);
        LinearLayout name=col();
        String kind=round.kind==STAGE?"第 "+skill.ordinal+" 关":round.kind==ONE?"再练一题":"同类练习";
        add(name,t(bank.title()+volumeName(p.volume)+" · "+skill.unit.name+" · "+kind,14,SUB,false),MATCH,WRAP,0);
        add(name,title(skill.name,narrow?18:21),MATCH,WRAP,3);
        flex(header,name,1,WRAP,large?0:11);
        TextView counter=t((round.pos+1)+" / "+round.steps.size(),18,DEEP,true);
        counter.setContentDescription("第 "+(round.pos+1)+" 题，共 "+round.steps.size()+" 题");
        left(header,counter,WRAP,WRAP,9); add(page,header,MATCH,WRAP,0);
        LinearLayout meter=row();
        for(int i=0;i<round.steps.size();i++) {
            Step item=round.steps.get(i); View v=new View(this);
            int color=item.correct()?GREEN:item.done()?0xffffc57f:i==round.pos?0xffb4e6c0:0xffdbe7d9;
            v.setBackground(shape(color,7,i==round.pos?DEEP:0));
            flex(meter,v,1,9,i==0?0:7);
        }
        add(page,meter,MATCH,WRAP,tight?6:12);
        boolean landscape=wide && width>height && !q.picture.isEmpty();
        int space=tight?11:narrow?15:24;
        LinearLayout sheet=card(WHITE,space);
        LinearLayout question=col();question.setGravity(Gravity.CENTER);
        boolean story=q.prompt.length()>15;
        float size=story?(wide?25:21):q.prompt.length()>=9?(wide?29:23):(wide?37:29);
        TextView text=title(q.prompt,size);
        text.setLineSpacing(dp(5),1f);text.setGravity(story&&q.prompt.length()>29?Gravity.START|Gravity.CENTER_VERTICAL:Gravity.CENTER);
        text.setMinHeight(dp(q.picture.isEmpty()?76:tight?35:48));
        text.setContentDescription(q.prompt.replace("＋","加").replace("－","减").replace("×","乘")
            .replace("÷","除以").replace("□","方框").replace("＝ ？","等于多少"));
        add(question,text,MATCH,WRAP,0);picture(question,q,false);
        ArrayList<View> cells=new ArrayList<>();int longest=0;
        for(String label:q.choices)longest=Math.max(longest,label.length());
        int columns=large||(longest>9 && (narrow||landscape))?1:2;
        for(int k=0;k<4;k++) {
            final int value=k;
            boolean right=step.done()&&k==q.answer;
            boolean missed=(step.first==k||step.aided==k)&&k!=q.answer;
            int bg=right?MINT:missed?PEACH:0xfffafcf6;
            int edge=right?GREEN:missed?0xffc26a35:0xffc6dbc9;
            int fg=right?DEEP:missed?RED:INK;
            LinearLayout choice=row();choice.setMinimumHeight(dp(tight?58:columns==1?59:wide?82:70));
            choice.setElevation(dp(1));choice.setBackground(touchable(bg,17,edge));
            pad(choice,narrow?7:11,9,narrow?7:11,9);
            TextView letter=center(right?"✓":missed?"×":String.valueOf("ABCD".charAt(k)),15,
                right||missed?WHITE:SUB,true);
            letter.setBackground(shape(right?GREEN:missed?0xffa74e28:0xffe8f1e3,8,0));
            int mark=narrow?24:30;
            if(!large)add(choice,letter,mark,mark,0);
            float fs=longest>9?(wide?20:17):longest>4?(wide?22:17):wide?27:22;
            TextView answer=center(q.choices[k],fs,fg,true);
            flex(choice,answer,1,WRAP,5);
            if(!narrow&&!landscape&&longest<=6)left(choice,new Space(this),mark,1,0);
            String desc=q.choices[k]+(right?"，正确答案":missed?"，选过的答案":"");
            if(step.canPick(k))bind(choice,desc,()->p.act(value,rev));
            else { choice.setContentDescription(desc);choice.setEnabled(false);choice.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES); }
            cells.add(choice);
        }
        LinearLayout options=col();grid(options,cells,columns,tight?9:narrow?12:15);
        if(landscape) {
            LinearLayout split=row();
            flex(split,question,1.05f,WRAP,0);flex(split,options,1.15f,WRAP,18);
            add(sheet,split,MATCH,WRAP,0);
        } else {
            add(sheet,question,MATCH,WRAP,0);add(sheet,options,MATCH,WRAP,tight?10:18);
        }
        if(step.done()||step.hinted||step.waiting()) {
            int color=step.correct()?DEEP:BROWN;
            LinearLayout note=card(step.correct()?MINT:step.hinted&&!step.done()?GOLD:PEACH,15);
            String heading,detail;
            if(step.done()){
                heading=step.independent()?"答对啦！收获 1 颗松果":step.helped()?"跟着提示，算对啦！":step.skipped?"先看一看这道题":"一起看看怎么算";
                detail=(step.correct()?"":"正确答案是 "+q.choices[q.answer]+"。")+q.solution;
            }else if(step.hinted){
                heading="栗栗的提示";detail=q.hint;
            }else{
                heading="再想一想，没关系";detail="你选了「"+q.choices[step.first]+"」。"+skill.tip;
            }
            TextView head=t(heading,18,color,true);
            if(step.correct())icon(head,"check",color,20);else if(step.hinted&&!step.done())icon(head,"hint",color,19);
            add(note,head,MATCH,WRAP,0);add(note,t(detail,17,color,false),MATCH,WRAP,6);
            note.setContentDescription(heading+"。"+detail);
            note.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
            note.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            add(sheet,note,MATCH,WRAP,17);feedback=note;
        }
        LinearLayout action=row();
        if(step.done()){
            TextView go=primary(round.pos==round.steps.size()-1?"查看结果":"下一题",()->p.act(NEXT,rev));
            flex(action,go,1,WRAP,0);
        }else if(step.waiting()){
            flex(action,primary("看提示再试",()->p.act(HINT,rev)),1.3f,WRAP,0);
            flex(action,btn("看解法",PALE,SUB,()->p.act(SHOW,rev)),1,WRAP,10);
        }else{
            TextView hint=step.hinted?t("已用提示",16,SUB,true):btn("给我提示",MINT,DEEP,()->p.act(HINT,rev));
            icon(hint,"hint",step.hinted?SUB:DEEP,20);add(action,hint,WRAP,WRAP,0);
            flex(action,new Space(this),1,1,0);
            if(step.first<0)add(action,btn("跳过",PALE,SUB,()->p.act(SKIP,rev)),WRAP,WRAP,0);
        }
        add(sheet,action,MATCH,WRAP,tight?10:19);add(page,sheet,MATCH,WRAP,tight?9:16);
    }
    @Override public boolean onKeyUp(int code,KeyEvent event){
        if(p!=null && p.page==PLAY && event.getRepeatCount()==0 && !event.isCanceled()) {
            int n=code>=KeyEvent.KEYCODE_1&&code<=KeyEvent.KEYCODE_4?code-KeyEvent.KEYCODE_1:
                code>=KeyEvent.KEYCODE_A&&code<=KeyEvent.KEYCODE_D?code-KeyEvent.KEYCODE_A:-1;
            if(n>=0 && p.act(n,p.revision)){save();render();return true;}
        }
        return super.onKeyUp(code,event);
    }
    private void result(LinearLayout parent){
        Round r=p.round(); Skill l=r.skill; Stats s=r.stats();
        boolean stage=r.kind==STAGE,won=stage&&s.correct()>=3;
        LinearLayout card=card(WHITE,narrow?17:25);
        int size=compact?93:129;
        middle(card,pic(won?art(l.unit):R.drawable.friend,size,size),size,size,0);
        String heading=won?(report.badges==report.count?"全册通关啦！":"通关啦！"):stage?"这一关练完啦！":"练习完成！";
        TextView title=title(heading,29);title.setGravity(Gravity.CENTER);
        add(card,title,MATCH,WRAP,8);
        String note=won?"点亮了「"+l.name+"」徽章":stage?"每关答对 3 题就能点亮徽章，慢慢来。":"独立答对的错题，会移到「已掌握」。";
        add(card,center(note,17,SUB,false),MATCH,WRAP,7);
        add(card,center("答对 "+s.correct()+" / "+r.steps.size()+" 题",26,DEEP,true),MATCH,WRAP,15);
        LinearLayout metrics=large?col():row(); metrics.setBackground(shape(PAPER,16,0));pad(metrics,5,13,5,13);
        String[] labels={"首答正确","提示后答对","跳过"};int[] counts={s.right,s.assisted,s.skips};
        for(int i=0;i<3;i++){
            LinearLayout group=col();add(group,center(labels[i],15,SUB,false),MATCH,WRAP,0);
            add(group,center(String.valueOf(counts[i]),21,INK,true),MATCH,WRAP,4);
            if(large)add(metrics,group,MATCH,WRAP,7);else flex(metrics,group,1,WRAP,0);
        }
        add(card,metrics,MATCH,WRAP,15);
        TextView action;
        if(!stage)action=primary("回错题本",()->p.show(BOOK));
        else if(!won)action=primary("再试这一关",()->p.start(l));
        else if(l.id+1>=bank.skills.size())action=primary("回到目录",()->p.show(MAP));
        else {
            Skill next=bank.skills.get(l.id+1);
            String name=next.unit.book!=p.volume?"开启下册":next.unit!=l.unit?"进入下一单元":"进入下一关";
            add(card,center("下一关 · "+volumeName(next.unit.book)+" · "+next.name,16,SUB,false),MATCH,WRAP,13);
            action=primary(name,()->p.start(next));
        }
        add(card,action,MATCH,WRAP,18);add(card,btn("学习报告",MINT,DEEP,()->p.show(REPORT)),MATCH,WRAP,12);
        middle(parent,card,width>=720?620:MATCH,WRAP,1);
    }
    private void heading(LinearLayout page,String text) {
        LinearLayout head=narrow?col():row();
        if(narrow){add(head,title(text,25),MATCH,WRAP,0);add(head,picker(),MATCH,WRAP,11);}
        else {flex(head,title(text,27),1,WRAP,0);add(head,picker(),wide?306:242,WRAP,0);}
        add(page,head,MATCH,WRAP,0);
    }
    private void mistakes(LinearLayout page) {
        heading(page,"错题本");
        LinearLayout tabs=large?col():row();
        for (int i=0;i<3;i++){
            final int tab=i;boolean on=p.category==tab;
            TextView v=btn(CATEGORIES[i]+" "+report.counts[i],on?GREEN:WHITE,on?WHITE:SUB,()->p.filter(tab));
            v.setSelected(on);v.setTextSize(narrow?15:17);pad(v,3,8,3,8);
            if(large)add(tabs,v,MATCH,WRAP,5);else flex(tabs,v,1,WRAP,i>0?8:0);
        }
        add(page,tabs,MATCH,WRAP,15);
        if(report.counts[p.category]==0){
            LinearLayout empty=card(WHITE,22);middle(empty,pic(R.drawable.friend,145,123),145,123,0);
            String[] titles={"暂时没有待巩固的错题","没有跳过的题目","这里会收好你学会的题"};
            String[] copy={"答错的题会收在这里，方便随时回来练。","想先放一放的题目，可以在这里找回来。","把错题独立答对，它的记录就会搬过来。"};
            add(empty,center(titles[p.category],21,INK,true),MATCH,WRAP,12);
            add(empty,center(copy[p.category],16,SUB,false),MATCH,WRAP,8);
            TextView next=report.counts[OPEN]>0?primary("去练错题",()->p.filter(OPEN)):
                report.counts[SKIPPED]>0?primary("练习跳过的题",()->p.filter(SKIPPED)):primary("去闯关",()->p.show(MAP));
            middle(empty,next,WRAP,WRAP,19);add(page,empty,MATCH,WRAP,16);return;
        }
        int shown=0;
        for(Entry e:report.entries){
            if(e.tab!=p.category)continue;
            if(shown++>=reviewLimit)break;
            Question q=e.q;
            LinearLayout item=card(WHITE,narrow?15:20);
            LinearLayout cap=row();add(cap,pic(art(q.skill.unit),41,41),41,41,0);
            flex(cap,t(q.skill.unit.name+" · "+q.skill.name,15,DEEP,true),1,WRAP,9);
            add(item,cap,MATCH,WRAP,0);
            add(item,t(q.prompt,19,INK,true),MATCH,WRAP,10);picture(item,q,true);
            String history=e.tab==SKIPPED?"上回跳过了这道题。":"上次选了 "+q.choices[e.wrong]+(e.fixedWithHelp?"，提示后已改对":"")+"。";
            add(item,t(history,16,SUB,false),MATCH,WRAP,9);
            boolean open=expanded.contains(q.index);
            TextView details=btn(open?"收起解法":"查看解法",PALE,DEEP,()->toggle(q.index));
            add(item,details,WRAP,WRAP,12);
            if(open)add(item,t(q.solution,17,INK,false),MATCH,WRAP,10);
            LinearLayout actions=narrow?col():row();
            TextView repeat=primary("再练这题",()->p.start(q.skill,ONE,q));
            TextView focus=btn("同类练习 · 3 题",MINT,DEEP,()->p.start(q.skill,FOCUS,q));
            if(narrow){add(actions,repeat,MATCH,WRAP,0);add(actions,focus,MATCH,WRAP,10);}
            else{flex(actions,repeat,1,WRAP,0);flex(actions,focus,1,WRAP,11);}
            add(item,actions,MATCH,WRAP,14);add(page,item,MATCH,WRAP,14);
        }
        if(report.counts[p.category]>reviewLimit) {
            add(page,btn("显示更多",MINT,DEEP,()->{reviewLimit+=12;refreshHere();}),MATCH,WRAP,15);
        }
    }
    private void toggle(int key) {
        if (!expanded.remove(key)) expanded.add(key);
        refreshHere();
    }
    private View metric(String title,String value,String extra) {
        LinearLayout part=card(WHITE,narrow?11:16);
        add(part,center(title,16,SUB,true),MATCH,WRAP,0);
        add(part,center(value,narrow?24:27,DEEP,true),MATCH,WRAP,7);
        add(part,center(extra,14,SUB,false),MATCH,WRAP,5);
        return part;
    }
    private void report(LinearLayout page) {
        heading(page,"学习报告");Stats stats=report.totals;
        LinearLayout nav=row();flex(nav,t(bank.title()+volumeName(p.volume)+" · 本机累计",16,DEEP,true),1,WRAP,0);
        left(nav,btn("错题本 · "+report.counts[OPEN],MINT,DEEP,()->p.show(BOOK)),WRAP,WRAP,8);
        add(page,nav,MATCH,WRAP,15);
        ArrayList<View> metrics=new ArrayList<>();
        metrics.add(metric("首答正确率",stats.percent(),stats.first==0?"还没有独立作答":"独立答对 "+stats.right+" / "+stats.first));
        metrics.add(metric("出现错误",stats.wrong+" 题","待巩固 "+report.counts[OPEN]+" 题"));
        metrics.add(metric("使用提示",stats.hints+" 次","提示后答对 "+stats.assisted+" / "+stats.attempts));
        metrics.add(metric("跳过",stats.skips+" 题","已通关 "+report.badges+" / "+report.count));
        LinearLayout totals=col();grid(totals,metrics,wide?4:large?1:2,11);add(page,totals,MATCH,WRAP,13);
        LinearLayout advice=card(0xffe4f4df,16);LinearLayout upper=row();
        if(!large)add(upper,pic(R.drawable.friend,82,74),82,74,0);
        LinearLayout words=col();Skill next=report.suggested;Entry target=report.target;
        add(words,t("下一步 · "+next.name,19,DEEP,true),MATCH,WRAP,0);
        String lead=target==null?"":target.tab==OPEN?"先试试这道错题。":"先试试上次跳过的题。";
        add(words,t(lead+next.tip,16,SUB,false),MATCH,WRAP,5);
        flex(upper,words,1,WRAP,large?0:12);
        TextView action=target==null?primary(report.resume[next.id]==null?"去闯关":"继续闯关",()->p.start(next)):
            primary("巩固练习 · 3 题",()->p.start(next,FOCUS,target.q));
        if(wide)left(upper,action,WRAP,WRAP,17);
        add(advice,upper,MATCH,WRAP,0);if(!wide)add(advice,action,MATCH,WRAP,12);
        add(page,advice,MATCH,WRAP,16);add(page,title("单元表现",20),MATCH,WRAP,21);
        for(Unit u:bank.units)if(u.book==p.volume){
            boolean open=expanded.contains(u.id);
            LinearLayout panel=card(WHITE,10);LinearLayout top=row();
            pad(top,5,6,5,6);
            if(!narrow)add(top,pic(art(u),52,52),52,52,0);
            LinearLayout name=col();add(name,t(u.name,17,INK,true),MATCH,WRAP,0);
            String status="已通关 "+report.unitBadges[u.id]+" / "+u.skills.size();
            add(name,t(status,14,SUB,false),MATCH,WRAP,4);flex(top,name,1,WRAP,narrow?0:12);
            Stats stat=report.unitStats[u.id];
            String rate=stat.first==0?"未独立作答":"首答 "+stat.percent();
            TextView rateView=t(rate,15,DEEP,true);
            left(top,rateView,WRAP,WRAP,8);
            TextView arrow=center(open?"−":"＋",20,DEEP,true);left(top,arrow,24,WRAP,5);
            top.setBackground(touchable(WHITE,14,0));top.setMinimumHeight(dp(54));
            bind(top,u.name+"，"+status+"，"+rate+(open?"，收起":"，展开"),()->toggle(u.id));
            add(panel,top,MATCH,WRAP,0);
            if(open)for(Skill skill:u.skills){
                Stats ss=report.skillStats[skill.id];LinearLayout line=large?col():row();
                line.setBackground(shape(PAPER,14,0));pad(line,12,10,12,10);
                LinearLayout data=col();add(data,t(skill.name,16,INK,true),MATCH,WRAP,0);
                String first=ss.first==0?"未独立作答":"首答 "+ss.right+"/"+ss.first+" · "+ss.percent();
                add(data,t(first+" · 错 "+ss.wrong+" · 提示 "+ss.hints+" · 跳过 "+ss.skips,14,SUB,false),MATCH,WRAP,5);
                TextView go=btn("练习",MINT,DEEP,()->p.start(skill));go.setContentDescription("练习"+skill.name);
                if(large){add(line,data,MATCH,WRAP,0);add(line,go,MATCH,WRAP,7);}
                else{flex(line,data,1,WRAP,0);left(line,go,WRAP,WRAP,8);}
                add(panel,line,MATCH,WRAP,6);
            }
            add(page,panel,MATCH,WRAP,10);
        }
        add(page,btn("这些数字是怎么算的？",MINT,DEEP,()->toggle(-1)),MATCH,WRAP,15);
        if(expanded.contains(-1))add(page,t("上、下册分别统计闯关和复习。首答正确率只看提示前第一次作答。先用提示或未作答就跳过的题不进分母。提示后的答案另计。一次练习中同一道题答错两次也只记一次错误。独立重做正确后，错题归入已掌握，历史成绩保留。",16,SUB,false),MATCH,WRAP,12);
    }
}
