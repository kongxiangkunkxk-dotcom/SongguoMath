package cn.songguo.jijiaomath;

import java.io.FileInputStream;
import java.util.HashSet;
import org.json.JSONException;
import org.json.JSONObject;
import static cn.songguo.jijiaomath.Practice.*;
import static cn.songguo.jijiaomath.Course.*;

/** Standalone JVM checks, no Android runtime or records from a real user required. */
public final class PracticeTest {
    static Course c;
    static int checks;
    static void ok(boolean test) {
        checks++;
        if(!test) throw new AssertionError("check "+checks);
    }
    static void doIt(Practice p,int action) {
        int token=p.revision;
        ok(p.act(action,token));
        ok(!p.act(action,token));
        ok(!p.act(NEXT,token));
    }
    static void right(Practice p) { doIt(p,p.round().current().q.answer); }
    static Practice reload(Practice p) throws Exception {
        Practice copy=Practice.restore(c,p.save());
        ok(copy.page==p.page && copy.revision==p.revision && copy.volume==p.volume);
        ok(copy.rounds.size()==p.rounds.size() && copy.active==p.active);
        return copy;
    }
    static void invalid(String input) throws Exception {
        try{Practice.restore(c,input);throw new AssertionError("Invalid progress accepted");}
        catch(JSONException expected){checks++;}
    }
    static void mixed(Skill l) throws Exception {
        Practice p=Practice.restore(c,null);
        p.switchBook(l.unit.book);
        ok(p.report().totals.rate()==-1);
        p.openUnit(l.unit);
        p.start(l);
        Question first=p.round().current().q;
        doIt(p,(first.answer+1)%4);
        ok(!p.act(first.answer,p.revision));
        ok(!p.act(SKIP,p.revision));
        ok(!p.act(NEXT,p.revision));
        doIt(p,HINT);
        ok(!p.act(HINT,p.revision));
        p=reload(p);
        ok(p.round().current().hinted && p.report().totals.hints==1);
        p.show(MAP);
        ok(p.report().next==l);
        p.start(l);
        ok(p.rounds.size()==1 && p.round().current().q==first);
        right(p);doIt(p,NEXT);
        Question skipped=p.round().current().q;
        doIt(p,SKIP);doIt(p,NEXT);
        doIt(p,HINT);right(p);doIt(p,NEXT);
        right(p);doIt(p,NEXT);right(p);doIt(p,NEXT);
        p=reload(p);
        ok(p.page==RESULT && p.round().stats().correct()==4);
        Practice.Report r=p.report();Stats t=r.totals;
        ok(t.first==3 && t.right==2 && t.attempts==2 && t.assisted==2);
        ok(t.hints==2 && t.wrong==1 && t.skips==1 && t.finished==5 && t.rate()==67);
        ok(r.badges==1 && r.unitBadges[l.unit.id]==1 && r.counts[OPEN]==1 && r.counts[SKIPPED]==1);
        ok(r.target.q==first && r.target.fixedWithHelp && r.suggested==l);
        p.show(BOOK);p.start(l,FOCUS,first);
        ok(p.round().steps.size()==3 && p.round().current().q==first);
        for(int i=0;i<3;i++){right(p);doIt(p,NEXT);}
        p=reload(p);r=p.report();
        ok(r.totals.rate()==83 && r.counts[OPEN]==0 && r.counts[MASTERED]==1 && r.target.q==skipped);
        ok(r.badges==1 && r.totals.wrong==1);
        p.show(BOOK);p.start(l,ONE,skipped);right(p);doIt(p,NEXT);
        ok(p.report().counts[SKIPPED]==0 && p.report().counts[MASTERED]==1);
        p.show(REPORT);p.switchBook(1-l.unit.book);
        ok(p.report().totals.finished==0 && p.report().badges==0 && p.report().entries.isEmpty());
        p.switchBook(l.unit.book);ok(p.report().totals.finished==9);
    }
    static void edgeCases() throws Exception {
        Skill l=c.skills.get(0);Practice p=new Practice(c);p.start(l);
        int a=p.round().current().q.answer;
        ok(!p.act(4,p.revision));
        doIt(p,(a+1)%4);doIt(p,SHOW);doIt(p,NEXT);
        a=p.round().current().q.answer;
        doIt(p,(a+1)%4);doIt(p,HINT);
        ok(!p.act((a+1)%4,p.revision));
        doIt(p,(a+2)%4);doIt(p,NEXT);
        doIt(p,HINT);doIt(p,SKIP);doIt(p,NEXT);
        right(p);doIt(p,NEXT);right(p);doIt(p,NEXT);
        p=reload(p);Practice.Report r=p.report();
        ok(r.badges==0 && r.totals.wrong==2 && r.totals.hints==2 && r.counts[OPEN]==2);
        ok(r.totals.rate()==50 && r.totals.first==4 && r.totals.correct()==2);
        ok(!p.act(NEXT,p.revision));
        invalid("{");invalid(new JSONObject(p.save()).put("schema",99).toString());
        invalid(new JSONObject(p.save()).put("active",-1).toString());
        JSONObject bad=new JSONObject(p.save());
        bad.getJSONArray("history").getJSONObject(0).getJSONArray("steps").getJSONArray(0).put(0,"unrecognized");
        invalid(bad.toString());
    }
    static void allExercises() throws Exception {
        Practice p=new Practice(c);HashSet<String> ids=new HashSet<>();int pictures=0;
        for(Skill l:c.skills){
            p.show(MAP);p.switchBook(l.unit.book);
            for(int group=0;group<2;group++) {
                p.start(l);
                ok(p.round().steps.size()==5);
                for(int i=0;i<5;i++){
                    ok(!p.act(NEXT,p.revision));
                    Step s=p.round().current();ok(ids.add(s.q.id));
                    ok(s.q==l.pool.get(group*5+i) && s.q.skill==l);
                    if(!s.q.picture.isEmpty()){pictures++;ok(!s.q.alt.isEmpty());}
                    right(p);
                    ok(!p.act(HINT,p.revision) && !p.act(SKIP,p.revision));
                    ok(s.done() && s.correct() && s.independent() && !s.helped());
                    doIt(p,NEXT);
                }
                ok(p.page==RESULT && p.round().stats().rate()==100);
            }
            ok(p.report().passed[l.id]);
        }
        ok(ids.size()==c.skills.size()*10 && pictures==new int[]{0,0,184,120,130,160,160}[c.grade]);
        p=reload(p);p.show(REPORT);
        for(int book=0;book<2;book++){
            p.switchBook(book);Practice.Report r=p.report();
            ok(r.badges==r.count && r.count==new int[][]{{},{},{49,46},{43,48},{47,45},{46,45},{49,46}}[c.grade][book]);
            ok(r.totals.finished==10*r.count && r.totals.first==r.totals.right && r.totals.rate()==100);
            ok(r.entries.isEmpty());
        }
        System.out.println("PASS grade "+c.grade+" "+c.units.size()+" chapters, "+c.skills.size()+" skills, "+ids.size()+" distinct questions, "+pictures+" pictures");
    }
    public static void main(String[] args) throws Exception {
        String previous=null;
        HashSet<String> keys=new HashSet<>();
        for(String arg:args){
            c=new Course(new FileInputStream(arg));
            ok(keys.add(c.recordKey()));
            if(c.grade==2)ok(c.recordKey().equals("journey") && c.edition().equals("jijiao-2"));
            if(previous!=null)invalid(previous);
            edgeCases();
            for(Skill l:c.skills)mixed(l);
            allExercises();
            Practice p=new Practice(c);p.switchBook(1);
            ok(p.unit==c.start[1] && c.units.get(p.unit).book==1);
            previous=reload(p).save();
        }
        System.out.println("PASS "+checks+" checks: manual next, duplicate prevention, hints, skip, report, review, persistence, both volumes");
    }
}
