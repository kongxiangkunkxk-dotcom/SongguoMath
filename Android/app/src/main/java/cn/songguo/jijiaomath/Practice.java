package cn.songguo.jijiaomath;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import static cn.songguo.jijiaomath.Course.*;

/** Pure Java transitions, independent of the views and the activity lifecycle. */
final class Practice {
    static final int MAP = 0, LESSONS = 1, PLAY = 2, RESULT = 3, BOOK = 4, REPORT = 5;
    static final int STAGE = 0, ONE = 1, FOCUS = 2;
    static final int OPEN = 0, SKIPPED = 1, MASTERED = 2;
    static final int HINT = -1, SKIP = -2, SHOW = -3, NEXT = -4;
    static final String[] CATEGORIES = {"待巩固","已跳过","已掌握"};
    static final int[] LENGTH = {5,1,3};
    final Course bank;
    final ArrayList<Round> rounds = new ArrayList<>();
    int volume = 0, unit = 0, page = MAP, category = OPEN, active = -1, revision = 0;

    static final class Step {
        final Question q;
        int first = -1, aided = -1, stamp;
        boolean hinted, skipped, revealed;
        Step(Question q) { this.q = q; }
        boolean independent() { return first == q.answer; }
        boolean helped() { return aided == q.answer; }
        boolean correct() { return independent() || helped(); }
        boolean wrong() { return (first >= 0 && !independent()) || (aided >= 0 && !helped()); }
        boolean done() { return independent() || aided >= 0 || skipped || revealed; }
        boolean waiting() { return !hinted && first >= 0 && !done(); }
        boolean canPick(int x) { return x >= 0 && x <= 3 && !done() && !waiting() && first != x; }
        void validate(int revision) throws JSONException {
            require(stamp >= 0 && stamp <= revision && first >= -1 && first <= 3 && aided >= -1 && aided <= 3);
            require(!independent() || (!hinted && !revealed));
            require(aided < 0 || (hinted && aided != first));
            require(!skipped || (first < 0 && aided < 0));
            require(!revealed || (!hinted && first >= 0));
            require((stamp > 0) == (skipped || first >= 0 || aided >= 0));
        }
        JSONArray save() throws JSONException {
            return new JSONArray().put(q.id).put(first).put(aided).put(hinted).put(skipped).put(revealed).put(stamp);
        }
    }
    static final class Round {
        final Skill skill;
        final int kind;
        final ArrayList<Step> steps = new ArrayList<>();
        int pos, touched;
        Round(Skill skill, int kind) { this.skill = skill; this.kind = kind; }
        boolean over() { return pos == steps.size(); }
        Step current() { return steps.get(pos); }
        Stats stats() {
            Stats r = new Stats();
            for (Step s : steps) r.add(s);
            return r;
        }
        JSONObject save() throws JSONException {
            JSONArray q = new JSONArray();
            for (Step step : steps) q.put(step.save());
            return new JSONObject().put("skill",skill.id).put("kind",kind).put("pos",pos)
                .put("touched",touched).put("steps",q);
        }
    }
    static final class Stats {
        int first, right, hints, attempts, assisted, wrong, skips, finished;
        int correct() { return right + assisted; }
        int rate() { return first == 0 ? -1 : (int)Math.round(right * 100.0 / first); }
        String percent() { return first == 0 ? "—" : rate()+"%"; }
        void add(Step a) {
            if (a.first >= 0) first++;
            if (a.independent()) right++;
            if (a.hinted) hints++;
            if (a.aided >= 0) attempts++;
            if (a.helped()) assisted++;
            if (a.skipped) skips++;
            if (a.wrong()) wrong++;
            if (a.done()) finished++;
        }
    }
    static final class Entry {
        final Question q;
        int tab, wrong = -1;
        boolean fixedWithHelp;
        Entry(Question q) { this.q = q; }
    }
    final class Report {
        final Stats totals = new Stats();
        final Stats[] skillStats = new Stats[bank.skills.size()];
        final Stats[] unitStats = new Stats[bank.units.size()];
        final boolean[] passed = new boolean[bank.skills.size()];
        final int[] unitBadges = new int[bank.units.size()];
        final Round[] resume = new Round[bank.skills.size()];
        final int[] counts = new int[3];
        final ArrayList<Entry> entries = new ArrayList<>();
        int badges, count;
        Skill next, suggested;
        Entry target;
        Report() {
            for (int i=0; i<skillStats.length; i++) skillStats[i] = new Stats();
            for (int i=0; i<unitStats.length; i++) unitStats[i] = new Stats();
            Round newest = null;
            ArrayList<Step> timeline = new ArrayList<>();
            for (Round r : rounds) {
                if (r.skill.unit.book != volume) continue;
                int id = r.skill.id, chapter = r.skill.unit.id;
                for (Step s : r.steps) {
                    if (s.stamp > 0) timeline.add(s);
                    totals.add(s); skillStats[id].add(s); unitStats[chapter].add(s);
                }
                if (r.kind != STAGE) continue;
                if (!r.over()) {
                    resume[id] = r;
                    if (newest == null || r.touched > newest.touched) newest = r;
                } else if (!passed[id] && r.stats().correct() >= 3) {
                    passed[id] = true; unitBadges[chapter]++; badges++;
                }
            }
            Collections.sort(timeline, new Comparator<Step>() {
                @Override public int compare(Step a, Step b) { return Integer.compare(a.stamp,b.stamp); }
            });
            LinkedHashMap<String,Entry> index = new LinkedHashMap<>();
            for (Step s : timeline) {
                Entry e = index.get(s.q.id);
                if (s.wrong()) {
                    e = new Entry(s.q); e.wrong = s.first >= 0 ? s.first : s.aided;
                    e.fixedWithHelp = s.helped(); e.tab = OPEN;
                } else if (s.independent() && e != null) {
                    if (e.wrong < 0) { index.remove(s.q.id); continue; }
                    e.tab = MASTERED;
                } else if (s.skipped && (e == null || e.tab != OPEN)) {
                    if (e == null) e = new Entry(s.q);
                    e.tab = SKIPPED;
                } else continue;
                index.remove(e.q.id); index.put(e.q.id,e);
            }
            entries.addAll(index.values()); Collections.reverse(entries);
            for (Entry e : entries) {
                counts[e.tab]++;
                if (e.tab == OPEN && target == null) target = e;
            }
            if (target == null) for (Entry e : entries) if (e.tab == SKIPPED) {target = e; break;}
            next = newest == null ? null : newest.skill;
            suggested = target == null ? null : target.q.skill;
            Skill weakest = null;
            for (Skill l : bank.skills) {
                if (l.unit.book != volume) continue;
                count++; Stats t = skillStats[l.id];
                if (next == null && !passed[l.id]) next = l;
                if (weakest == null || t.rate() < skillStats[weakest.id].rate()) weakest = l;
                if (suggested == null && t.hints > t.right) suggested = l;
            }
            if (next == null) next = weakest;
            if (suggested == null) suggested = next;
        }
    }
    Practice(Course bank) { this.bank = bank; }
    Round round() { return active < 0 ? null : rounds.get(active); }
    Report report() { return new Report(); }
    void show(int screen) {
        if (screen != MAP && screen != BOOK && screen != REPORT && screen != LESSONS) return;
        page = screen; if (screen == BOOK) category = OPEN; revision++;
    }
    void switchBook(int book) {
        if (volume == book || book < 0 || book > 1 || page == PLAY || page == RESULT) return;
        volume = book; unit = bank.start[book]; active = -1; category = OPEN;
        if (page == LESSONS) page = MAP;
        revision++;
    }
    void openUnit(Unit u) {
        if (u.book != volume) return;
        unit = u.id; active = -1; page = LESSONS; revision++;
    }
    void filter(int value) { if (page == BOOK && value >= 0 && value < 3) {category = value; revision++;} }
    void start(Skill skill) { start(skill, STAGE, null); }
    void start(Skill skill, int kind, Question target) {
        if (kind < 0 || kind > 2 || skill == null || (target != null && target.skill != skill)) return;
        if ((kind == ONE && target == null) || (kind == STAGE && target != null)) return;
        Round current = null; int previous = 0;
        for (Round r : rounds) if (r.skill == skill && r.kind == kind) {
            previous++;
            if (!r.over() && (target == null || r.steps.get(0).q == target)) { current = r; break; }
        }
        if (current == null) {
            current = new Round(skill,kind);
            if (target != null) current.steps.add(new Step(target));
            int offset = kind == STAGE ? previous * 5 : previous * 3 + 5;
            for (int i=0; current.steps.size() < LENGTH[kind]; i++) {
                Question q = skill.pool.get((offset+i)%skill.pool.size());
                if (q != target) current.steps.add(new Step(q));
            }
            rounds.add(current);
        }
        active = rounds.indexOf(current); unit = skill.unit.id; volume = skill.unit.book;
        page = PLAY; current.touched = ++revision;
    }
    boolean act(int action, int token) {
        Round r = round();
        if (token != revision || page != PLAY || r == null || r.over()) return false;
        Step s = r.current();
        if (action == NEXT && s.done()) {
            r.pos++;
            if (r.over()) page = RESULT;
        } else if (s.done()) return false;
        else if (action == HINT && !s.hinted) s.hinted = true;
        else if (action == SKIP && s.first < 0) s.skipped = true;
        else if (action == SHOW && s.waiting()) s.revealed = true;
        else if (s.canPick(action)) {
            if (s.hinted) s.aided = action; else s.first = action;
        } else return false;
        r.touched = ++revision;
        if (action != NEXT && action != HINT) s.stamp = revision;
        return true;
    }
    String save() throws JSONException {
        JSONArray history = new JSONArray();
        for (Round r : rounds) history.put(r.save());
        return new JSONObject().put("schema",1).put("edition",bank.edition())
            .put("revision",revision).put("volume",volume).put("unit",unit)
            .put("page",page).put("category",category).put("active",active).put("history",history).toString();
    }
    static Practice restore(Course c, String saved) throws JSONException {
        Practice p = new Practice(c);
        if (saved == null) return p;
        JSONObject o = new JSONObject(saved);
        require(o.getInt("schema") == 1 && c.edition().equals(o.getString("edition")));
        p.revision = o.getInt("revision"); p.volume = o.getInt("volume"); p.unit = o.getInt("unit");
        p.page = o.getInt("page"); p.category = o.getInt("category"); p.active = o.getInt("active");
        require(p.revision >= 0 && p.revision <= 1000000000 && p.page >= MAP && p.page <= REPORT);
        require(p.unit >= 0 && p.unit < c.units.size() && p.volume == c.units.get(p.unit).book && p.category >= 0 && p.category < 3);
        JSONArray h = o.getJSONArray("history");
        require(p.active >= -1 && p.active < h.length());
        for (int i=0; i<h.length(); i++) {
            JSONObject entry = h.getJSONObject(i);
            int id = entry.getInt("skill"), kind = entry.getInt("kind");
            require(id >= 0 && id < c.skills.size() && kind >= 0 && kind <= 2);
            Round r = new Round(c.skills.get(id),kind);
            r.pos = entry.getInt("pos"); r.touched = entry.getInt("touched");
            JSONArray list = entry.getJSONArray("steps");
            require(r.touched > 0 && r.touched <= p.revision && r.pos >= 0 && r.pos <= list.length());
            require(list.length() == LENGTH[kind]);
            HashSet<String> seen = new HashSet<>();
            for (int j=0; j<list.length(); j++) {
                JSONArray value = list.getJSONArray(j);
                String key = value.getString(0); Question match = null;
                for (Question q : r.skill.pool) if (q.id.equals(key)) { match = q; break; }
                require(match != null && seen.add(key));
                Step s = new Step(match);
                s.first = value.getInt(1); s.aided = value.getInt(2); s.hinted = value.getBoolean(3);
                s.skipped = value.getBoolean(4); s.revealed = value.getBoolean(5); s.stamp = value.getInt(6);
                s.validate(p.revision);
                require(j >= r.pos || s.done());
                require(j <= r.pos || (s.stamp == 0 && !s.hinted));
                r.steps.add(s);
            }
            p.rounds.add(r);
        }
        if (p.active >= 0) require(p.round().skill.unit.id == p.unit);
        if (p.page == PLAY || p.page == RESULT) require(p.active >= 0 && p.round().over() == (p.page == RESULT));
        return p;
    }
}
