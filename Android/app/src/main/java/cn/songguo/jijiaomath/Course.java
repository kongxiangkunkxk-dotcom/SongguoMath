package cn.songguo.jijiaomath;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.HashSet;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** One self-contained pair of volumes. Grade two keeps the 1.0 file and record IDs. */
final class Course {
    final int grade;
    final int[] start = {0,-1};
    static String gradeName(int grade) { return "零一二三四五六".substring(grade,grade+1)+"年级"; }
    String title() { return gradeName(grade); }
    String recordKey() { return grade==2 ? "journey" : "journey.g"+grade; }
    String edition() { return "jijiao-"+grade; }
    String editionNote(int volume) {
        if (grade<4 || volume!=1) return "";
        return "版本提示  本册按「"+units.get(start[1]).name+"」开篇的冀教版目录编排，修订本可能不同。";
    }
    static final class Unit {
        final int id, book, page, end;
        final String name, label, art, overview;
        final ArrayList<Skill> skills = new ArrayList<>();
        Unit(JSONObject o) throws JSONException {
            id = o.getInt("id"); book = o.getInt("book");
            page = o.getInt("page"); end = o.getInt("end");
            name = o.getString("name"); label = o.getString("label");
            art = o.getString("art"); overview = o.getString("overview");
        }
    }
    static final class Skill {
        final Unit unit;
        final int id, page, ordinal;
        final String name, section, tip;
        final ArrayList<Question> pool = new ArrayList<>();
        Skill(JSONObject o, Unit u) throws JSONException {
            unit = u; id = o.getInt("id"); page = o.getInt("page");
            ordinal = u.skills.size() + 1;
            name = o.getString("name"); section = o.getString("section"); tip = o.getString("tip");
            require(o.getInt("book") == unit.book && o.getString("skill").equals(unit.name));
            require(page >= unit.page && page <= unit.end);
        }
    }
    static final class Question {
        final Skill skill;
        final int answer, index;
        final String id, prompt, hint, solution, picture, alt;
        final int width, height;
        final String[] choices = new String[4];
        Question(JSONObject o, Skill s, int index) throws JSONException {
            skill = s; this.index = index;
            id = o.getString("id"); prompt = o.getString("prompt");
            hint = o.getString("hint"); solution = o.getString("solution");
            answer = o.getInt("answer");
            JSONArray list = o.getJSONArray("choices");
            require(list.length() == 4 && answer >= 0 && answer < 4);
            HashSet<String> unique = new HashSet<>();
            for (int i = 0; i < 4; i++) {
                choices[i] = list.getString(i);
                require(!choices[i].isEmpty() && unique.add(choices[i]));
            }
            require(!prompt.isEmpty() && !hint.isEmpty() && solution.contains(choices[answer]));
            JSONObject fig = o.optJSONObject("diagram");
            picture = fig == null ? "" : fig.getString("png");
            alt = fig == null ? "" : fig.getString("alt");
            width = fig == null ? 0 : fig.getInt("width");
            height = fig == null ? 0 : fig.getInt("height");
            if (fig != null) require(!alt.isEmpty() && width > 0 && height > 0 && picture.startsWith("iVBOR"));
        }
    }
    final ArrayList<Unit> units = new ArrayList<>();
    final ArrayList<Skill> skills = new ArrayList<>();
    final ArrayList<Question> questions = new ArrayList<>();
    static String volumeName(int v) { return v == 0 ? "上册" : "下册"; }
    static void require(boolean ok) throws JSONException { if (!ok) throw new JSONException("Invalid course or progress"); }
    Course(InputStream stream) throws Exception {
        StringBuilder json = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"))) {
            char[] buf = new char[8192]; int n;
            while ((n = reader.read(buf)) != -1) json.append(buf, 0, n);
        }
        JSONObject root = new JSONObject(json.toString());
        grade = root.optInt("grade",2);
        require(grade>=2 && grade<=6);
        JSONArray array = root.getJSONArray("units");
        for (int i = 0; i < array.length(); i++) {
            Unit u = new Unit(array.getJSONObject(i));
            require(i==u.id && (u.book==0||u.book==1) && u.page>=0 && u.end>=u.page);
            if(u.book==1 && start[1]<0)start[1]=i;
            require(u.book==(start[1]<0?0:1));
            units.add(u);
        }
        array = root.getJSONArray("levels");
        for (int i = 0; i < array.length(); i++) {
            JSONObject o = array.getJSONObject(i);
            Unit u = units.get(o.getInt("unit"));
            Skill l = new Skill(o, u);
            require(l.id == i); skills.add(l); u.skills.add(l);
        }
        HashSet<String> seen = new HashSet<>();
        array = root.getJSONArray("questions");
        for (int i = 0; i < array.length(); i++) {
            JSONObject o = array.getJSONObject(i);
            Skill l = skills.get(o.getInt("topic"));
            Question q = new Question(o, l, i);
            require(seen.add(q.id)); questions.add(q); l.pool.add(q);
        }
        require(start[1]>0 && start[1]<units.size() && questions.size()==skills.size()*10);
        for (Unit u : units) require(!u.skills.isEmpty());
        for (Skill l : skills) require(l.pool.size() == 10);
    }
}
