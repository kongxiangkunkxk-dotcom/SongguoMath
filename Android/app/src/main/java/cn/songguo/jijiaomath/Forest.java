package cn.songguo.jijiaomath;

import android.annotation.TargetApi;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.*;
import android.util.Base64;
import android.util.LruCache;
import android.util.TypedValue;
import android.view.*;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.*;
import java.util.Set;
import java.util.HashSet;
import static cn.songguo.jijiaomath.Course.*;
import static cn.songguo.jijiaomath.Practice.*;

/** Common Android controls and lifecycle. All images and questions are local. */
abstract class Forest extends Activity {
    static final int MATCH=-1, WRAP=-2;
    static final int INK=0xff173f35, SUB=0xff49675c, DEEP=0xff095d44, GREEN=0xff08744f,
        MINT=0xffe0f4e4, PAPER=0xfff6f9ee, WHITE=0xffffffff, BORDER=0xffd7e6d4,
        GOLD=0xfffff0c4, BROWN=0xff824414, PEACH=0xffffeedf, PALE=0xfff1f5ed, RED=0xff924218;
    static final int[] SOFT={0xffdef3d9,0xffffe7dc,0xfffff1c1,0xffdff5ff,0xffffebd3,0xffede8fe};
    static final int[] ACCENT={0xff265d29,0xff973c1e,0xff7e4b04,0xff125678,0xff7c430d,0xff574187};
    static final String PREFS="acorn-jijiao-v1";
    private static Course library;
    private final LruCache<Integer,Bitmap> pictures = new LruCache<>(9);
    private SharedPreferences prefs;
    private LinearLayout root;
    ScrollView scroll;
    Course bank;
    Practice p;
    Practice.Report report;
    int width, height, side, inner, resumeY, reviewLimit=12;
    boolean narrow, large, wide, compact;
    String notice;
    long lockedUntil;
    View feedback;
    final Set<Integer> expanded = new HashSet<>();
    private int lastPage=-1, lastVolume=-1, lastTab=-1;
    private static synchronized Course load(Context context,int grade) throws Exception {
        if(library==null || library.grade!=grade) {
            String file=grade==2?"bank.json":"bank"+grade+".json";
            Course selected=new Course(context.getAssets().open(file));
            require(selected.grade==grade);
            library=selected;
        }
        return library;
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        width = getResources().getConfiguration().screenWidthDp;
        height = getResources().getConfiguration().screenHeightDp;
        large = getResources().getConfiguration().fontScale > 1.25f;
        narrow = width < 490 || large;
        wide = width >= 760 && !large;
        compact = height < 630 || (narrow && height <= 720 && !large);
        side = Math.max(width >= 700 ? 24 : 14, (width-1110)/2);
        inner = width - 2*side;
        root = col(); root.setBackgroundColor(PAPER);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v,insets)->{
                Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return insets;
            });
            root.requestApplyInsets();
        }
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        if (saved != null) {
            resumeY=saved.getInt("scroll",0); reviewLimit=saved.getInt("limit",12);
            int[] visible=saved.getIntArray("expanded");
            if (visible!=null) for(int id:visible) expanded.add(id);
        }
        prefs=getSharedPreferences(PREFS,MODE_PRIVATE);
        int grade=prefs.getInt("grade",2);
        openGrade(grade>=2&&grade<=6?grade:2,-1);
    }
    private boolean changing;
    private void openGrade(int grade,int page) {
        if(changing || (bank!=null && bank.grade==grade))return;
        changing=true;
        root.removeAllViews();
        root.setGravity(Gravity.CENTER);
        add(root,pic(R.drawable.friend,150,132),WRAP,WRAP,0);
        add(root,center("松果数学",26,DEEP,true),MATCH,WRAP,8);
        add(root,center("正在打开"+gradeName(grade)+"练习…",16,SUB,false),MATCH,WRAP,10);
        Context app=getApplicationContext();
        new Thread(()->{
            try {
                Course course=load(app,grade);
                SharedPreferences local=app.getSharedPreferences(PREFS,MODE_PRIVATE);
                Practice state;
                String warning=null;
                try { state=Practice.restore(course,local.getString(course.recordKey(),null)); }
                catch (Exception bad) {
                    state=new Practice(course);
                    warning="未能读取先前的记录。已保留原记录，这次练习仅临时有效。";
                }
                final Practice loaded=state; final String problem=warning;
                runOnUiThread(()->{
                    if (isDestroyed() || isFinishing()) return;
                    bank=course; p=loaded; prefs=local; notice=problem;changing=false;
                    pictures.evictAll();
                    if(page>=0){
                        resumeY=0;reviewLimit=12;expanded.clear();
                        p.show(page);
                        save();
                    }
                    prefs.edit().putInt("grade",course.grade).apply();
                    render();
                });
            } catch (Exception error) {
                runOnUiThread(()->{
                    if (isDestroyed() || isFinishing()) return;
                    changing=false;
                    if(bank!=null) {
                        render();
                        Toast.makeText(this,"这册暂时打不开，已返回原来的年级。",Toast.LENGTH_LONG).show();
                        return;
                    }
                    if(grade!=2){ openGrade(2,-1);return; }
                    root.removeAllViews();
                    add(root,center("题库未能打开，请重新安装完整的松果数学。",19,INK,true),MATCH,WRAP,0);
                });
            }
        },"acorn-reader").start();
    }

    @TargetApi(33) private void registerBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
    }
    @Override public void onBackPressed() { back(); }
    void back() {
        if (changing || p==null || p.page==MAP) { finish(); return; }
        if (p.page==PLAY || p.page==RESULT) p.show(p.round().kind==STAGE?LESSONS:BOOK);
        else p.show(MAP);
        save(); render();
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        out.putInt("scroll",scroll==null?0:scroll.getScrollY());
        out.putInt("limit",reviewLimit);
        int[] ids=new int[expanded.size()]; int i=0;
        for(int id:expanded) ids[i++]=id;
        out.putIntArray("expanded",ids);
        super.onSaveInstanceState(out);
    }
    void save() {
        if (p==null || notice!=null) return;
        try { prefs.edit().putString(bank.recordKey(),p.save()).apply(); }
        catch (Exception e) { notice="记录暂时无法保存。可以先在本次打开期间继续练习。"; }
    }
    void keepPosition() { resumeY=scroll.getScrollY(); }
    void refreshHere() { keepPosition(); render(); }
    void render() {
        if (isDestroyed() || isFinishing()) return;
        final boolean quiz=p.page==PLAY||p.page==RESULT;
        if (lastPage>=0 && (lastVolume!=p.volume || lastPage!=p.page || lastTab!=p.category)) {
            expanded.clear(); reviewLimit=12; resumeY=0;
        }
        lastPage=p.page; lastVolume=p.volume; lastTab=p.category;
        report=p.report(); feedback=null;
        root.removeAllViews(); root.setGravity(Gravity.TOP);
        LinearLayout top=row(); top.setBackgroundColor(WHITE);
        pad(top,side,compact?3:6,side,compact?3:6);
        if (quiz) {
            TextView exit=btn(p.round().kind==STAGE?"回到单元":"回错题本",MINT,DEEP,()->p.show(p.round().kind==STAGE?LESSONS:BOOK));
            icon(exit,"back",DEEP,18); add(top,exit,WRAP,WRAP,0);
        } else {
            add(top,pic(R.drawable.nut,38,38),WRAP,WRAP,0);
            left(top,t("松果数学",narrow?20:24,DEEP,true),WRAP,WRAP,5);
        }
        boolean showGrades=!quiz && p.page!=LESSONS;
        boolean inHeader=showGrades && width>=825 && !large;
        flex(top,new Space(this),1,1,0);
        if(inHeader){
            add(top,gradePicker(),width>=960?478:385,WRAP,0);
            flex(top,new Space(this),1,1,0);
        }
        LinearLayout coins=row(); coins.setBackground(shape(GOLD,22,0));
        pad(coins,8,5,12,5); add(coins,pic(R.drawable.nut,26,26),WRAP,WRAP,0);
        left(coins,t(report.totals.right+(narrow?"":" 颗松果"),16,BROWN,true),WRAP,WRAP,4);
        coins.setContentDescription(bank.title()+volumeName(p.volume)+"已收集 "+report.totals.right+" 颗松果");
        add(top,coins,WRAP,WRAP,0);
        TextView help=btn("?",WHITE,DEEP,this::help); help.setTextSize(22);
        help.setContentDescription("玩法与记录说明");
        left(top,help,48,48,5);
        add(root,top,MATCH,WRAP,0); add(root,line(),MATCH,1,0);
        if (notice!=null) {
            TextView warn=center(notice,15,BROWN,true); warn.setBackgroundColor(GOLD);
            pad(warn,14,8,14,8); add(root,warn,MATCH,WRAP,0);
        }
        scroll=new ScrollView(this); scroll.setFillViewport(true);
        scroll.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        LinearLayout page=col();
        int border=quiz?Math.max(side,(width-835)/2):side;
        pad(page,border,compact?9:16,border,compact&&narrow?12:28);
        scroll.addView(page,new ScrollView.LayoutParams(-1,-2));
        root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
        if(showGrades && !inHeader) {
            add(page,gradePicker(),MATCH,WRAP,0);
            add(page,new Space(this),MATCH,narrow?10:15,0);
        }
        content(page);
        if (!quiz) { add(root,line(),MATCH,1,0); add(root,navigation(),MATCH,WRAP,0); }
        final ScrollView shown=scroll;
        final int y=resumeY; resumeY=0;
        final View response=feedback;
        shown.post(()->{
            if (scroll!=shown) return;
            shown.scrollTo(0,y);
            if(response!=null) {
                Rect pos=new Rect(); response.getDrawingRect(pos);
                shown.offsetDescendantRectToMyCoords(response,pos);
                int bottom=shown.getChildAt(0).getHeight();
                int desired=Math.max(0,bottom-shown.getHeight());
                shown.scrollTo(0,Math.min(pos.top,desired));
                response.announceForAccessibility(response.getContentDescription());
            }
        });
    }
    abstract void content(LinearLayout box);
    private LinearLayout navigation() {
        LinearLayout bar=row(); bar.setBackgroundColor(WHITE);
        pad(bar,side,5,side,6);
        String[] text={"闯关地图","错题本"+(report.counts[OPEN]>0?" "+report.counts[OPEN]:""),"学习报告"};
        String[] glyph={"map","book","report"}; int[] pages={MAP,BOOK,REPORT};
        for (int i=0;i<3;i++) {
            final int index=pages[i]; boolean selected=p.page==index || (p.page==LESSONS && index==MAP);
            TextView v=btn(text[i],selected?MINT:WHITE,selected?DEEP:SUB,()->p.show(index));
            v.setTextSize(narrow?15:17); pad(v,3,7,3,7); v.setSelected(selected);
            if (narrow) {
                Symbol s=new Symbol(glyph[i],selected?DEEP:SUB,20);
                v.setCompoundDrawables(null,s,null,null); v.setCompoundDrawablePadding(dp(2));
            } else icon(v,glyph[i],selected?DEEP:SUB,21);
            flex(bar,v,1,WRAP,i==0?0:5);
        }
        return bar;
    }
    private LinearLayout gradePicker() {
        LinearLayout tabs=row();
        tabs.setGravity(Gravity.CENTER_VERTICAL);
        tabs.setBackground(shape(0xffe5f0e0,18,0));pad(tabs,4,4,4,4);
        float scale=getResources().getConfiguration().fontScale;
        if(inner/scale<279) {
            TextView menu=btn(bank.title()+"  ·  切换年级   ▾",WHITE,DEEP,()->{
                String[] grades={gradeName(2),gradeName(3),gradeName(4),gradeName(5),gradeName(6)};
                new AlertDialog.Builder(this).setTitle("选择年级").setSingleChoiceItems(grades,bank.grade-2,
                    (dialog,which)->{dialog.dismiss();openGrade(which+2,p.page);})
                    .setNegativeButton("取消",null).show();
            });
            add(tabs,menu,MATCH,WRAP,0);
            return tabs;
        }
        for(int i=2;i<=6;i++){
            final int g=i;
            boolean on=bank.grade==g;
            TextView v=btn(gradeName(g),on?DEEP:0xffe5f0e0,on?WHITE:INK,()->openGrade(g,p.page));
            v.setSelected(on);v.setTextSize(narrow?14:17);pad(v,1,8,1,8);
            flex(tabs,v,1,WRAP,i==2?0:3);
        }
        return tabs;
    }
    LinearLayout picker() {
        LinearLayout box=row(); box.setBackground(shape(0xffe2eedb,18,0)); pad(box,4,4,4,4);
        for(int i=0;i<2;i++){
            final int b=i; boolean selected=b==p.volume;
            TextView v=btn(bank.title()+volumeName(i),selected?DEEP:0xffe2eedb,selected?WHITE:DEEP,()->p.switchBook(b));
            v.setTextSize(narrow?15:17); pad(v,6,8,6,8); v.setSelected(selected);
            flex(box,v,1,WRAP,i*3);
        }
        return box;
    }
    private void help() {
        new AlertDialog.Builder(this).setTitle("怎么玩？")
            .setMessage("先选年级和上下册，再选单元和知识点。练习按冀教版二至六年级公开目录原创编排。不同印次可能有差异，以单元名核对。\n\n每关 5 题，没有倒计时。独立答对收获 1 颗松果，累计答对 3 题就点亮徽章，提示后答对也算通关。\n\n每题可用一次提示。还没有选择时可以跳过，答错时可以看解法。独立重做正确后，错题移入已掌握。\n\n各年级的上、下册分别统计，只在本机保存。删除应用或清除应用数据会移除记录。")
            .setPositiveButton("知道了",null).show();
    }
    int dp(float v) { return Math.round(v*getResources().getDisplayMetrics().density); }
    private int dim(int v) { return v<0?v:dp(v); }
    void pad(View v,int l,int top,int r,int b) { v.setPadding(dp(l),dp(top),dp(r),dp(b)); }
    LinearLayout col() { LinearLayout v=new LinearLayout(this); v.setOrientation(LinearLayout.VERTICAL); return v; }
    LinearLayout row() { LinearLayout v=new LinearLayout(this); v.setOrientation(LinearLayout.HORIZONTAL); v.setGravity(Gravity.CENTER_VERTICAL);return v; }
    LinearLayout card(int color,int space) {
        LinearLayout box=col(); box.setBackground(shape(color,22,color==WHITE?BORDER:0));
        pad(box,space,space,space,space); if(color==WHITE) box.setElevation(dp(1));return box;
    }
    void add(LinearLayout box,View v,int w,int h,int gap){
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(dim(w),dim(h));
        lp.topMargin=dp(gap);box.addView(v,lp);
    }
    void left(LinearLayout box,View v,int w,int h,int gap) {
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(dim(w),dim(h));
        lp.leftMargin=dp(gap);box.addView(v,lp);
    }
    void flex(LinearLayout box,View v,float weight,int height,int gap) {
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dim(height),weight);
        lp.leftMargin=dp(gap);box.addView(v,lp);
    }
    void middle(LinearLayout box,View v,int w,int h,int gap) {
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(dim(w),dim(h));
        lp.gravity=Gravity.CENTER_HORIZONTAL;lp.topMargin=dp(gap);box.addView(v,lp);
    }
    View line() { View v=new View(this);v.setBackgroundColor(BORDER);return v; }
    GradientDrawable shape(int fill,int radius,int stroke) {
        GradientDrawable bg=new GradientDrawable();bg.setColor(fill);bg.setCornerRadius(dp(radius));
        if(stroke!=0)bg.setStroke(dp(1.35f),stroke);
        return bg;
    }
    Drawable touchable(int fill,int radius,int edge) {
        return new RippleDrawable(ColorStateList.valueOf(fill==GREEN?0x35ffffff:0x22076245),shape(fill,radius,edge),null);
    }
    TextView t(String label,float size,int color,boolean bold){
        TextView tv=new TextView(this);tv.setText(label);tv.setTextSize(TypedValue.COMPLEX_UNIT_SP,size);
        if(bold)tv.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        tv.setTextColor(color);tv.setIncludeFontPadding(false);tv.setLineSpacing(dp(2),1f);
        tv.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);
        tv.setBreakStrategy(android.text.Layout.BREAK_STRATEGY_SIMPLE);
        tv.setHyphenationFrequency(android.text.Layout.HYPHENATION_FREQUENCY_NONE);
        return tv;
    }
    TextView center(String label,float size,int color,boolean bold) {
        TextView tv=t(label,size,color,bold);tv.setGravity(Gravity.CENTER);return tv;
    }
    TextView title(String name,float size) {
        TextView tv=t(name,size,INK,true);
        if(Build.VERSION.SDK_INT>=28)tv.setAccessibilityHeading(true);
        return tv;
    }
    TextView label(String name,int fg,int bg) {
        TextView tv=center(name,13,fg,true);tv.setBackground(shape(bg,8,0));pad(tv,8,4,8,4);return tv;
    }
    void bind(View v,String name,Runnable action) {
        int token=p.revision;
        if(name!=null)v.setContentDescription(name);
        v.setClickable(true);v.setFocusable(true);v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        v.setAccessibilityDelegate(new View.AccessibilityDelegate(){
            @Override public void onInitializeAccessibilityNodeInfo(View host,AccessibilityNodeInfo info){
                super.onInitializeAccessibilityNodeInfo(host,info);info.setClassName(Button.class.getName());
            }
        });
        v.setOnClickListener(view->{
            long now=SystemClock.uptimeMillis();
            if(now<lockedUntil||!view.isAttachedToWindow()||p.revision!=token)return;
            lockedUntil=now+270;
            action.run();
            if(token!=p.revision){save();render();}
        });
    }
    TextView btn(String text,int bg,int fg,Runnable action) {
        TextView v=center(text,17,fg,true);v.setMinHeight(dp(48));v.setMinWidth(dp(48));
        v.setBackground(touchable(bg,15,0));pad(v,15,11,15,11);
        bind(v,null,action);return v;
    }
    TextView primary(String text,Runnable action) {
        TextView v=btn(text,GREEN,WHITE,action);v.setMinHeight(dp(53));v.setElevation(dp(2));return v;
    }
    void icon(TextView v,String name,int c,int size) {
        v.setCompoundDrawables(new Symbol(name,c,size),null,null,null);v.setCompoundDrawablePadding(dp(6));
    }
    ImageView pic(int art,int w,int h) {
        ImageView v=new ImageView(this);v.setImageResource(art);v.setScaleType(ImageView.ScaleType.FIT_CENTER);
        v.setAdjustViewBounds(true);v.setMaxWidth(dp(w));v.setMaxHeight(dp(h));
        v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);return v;
    }
    int art(Unit u){
        switch(u.art){
            case "apple": return R.drawable.apple;
            case "shop": return R.drawable.shop;
            case "honey": return R.drawable.honey;
            case "mushroom": return R.drawable.mushroom;
            case "tent": return R.drawable.tent;
            default:return R.drawable.boat;
        }
    }
    void picture(LinearLayout parent,Question q,boolean small){
        if(q.picture.isEmpty())return;
        Bitmap b=pictures.get(q.index);
        if(b==null){
            byte[] png=Base64.decode(q.picture,Base64.DEFAULT);
            b=BitmapFactory.decodeByteArray(png,0,png.length);
            if(b==null){add(parent,t(q.alt,16,SUB,false),MATCH,WRAP,10);return;}
            pictures.put(q.index,b);
        }
        ImageView v=new ImageView(this);v.setImageBitmap(b);v.setContentDescription(q.alt);
        v.setScaleType(ImageView.ScaleType.FIT_CENTER);
        float scale=small?.9f:wide?1.23f:1f;
        int h=Math.min(Math.round(q.height*scale),small?142:compact&&narrow?130:compact?145:215);
        int limit=inner-44;
        if(!small && wide && width>height)limit=Math.round((Math.min(835,inner)-66)*1.05f/2.20f)-2;
        int w=Math.min(limit,Math.round((float)h*q.width/q.height));
        middle(parent,v,w,Math.round((float)w*q.height/q.width),compact&&narrow?5:12);
    }
    final class Symbol extends Drawable {
        private final Paint brush=new Paint(Paint.ANTI_ALIAS_FLAG);
        private final String name;
        Symbol(String name,int color,int size){
            this.name=name;brush.setColor(color);brush.setStrokeWidth(2.1f);
            brush.setStyle(Paint.Style.STROKE);brush.setStrokeCap(Paint.Cap.ROUND);brush.setStrokeJoin(Paint.Join.ROUND);
            setBounds(0,0,dp(size),dp(size));
        }
        @Override public void draw(Canvas g) {
            int prev=g.save();g.translate(getBounds().left,getBounds().top);
            g.scale(getBounds().width()/24f,getBounds().height()/24f);
            Path path=new Path();
            switch(name){
                case "back": path.moveTo(15,4);path.lineTo(7,12);path.lineTo(15,20);break;
                case "next": path.moveTo(9,5);path.lineTo(16,12);path.lineTo(9,19);break;
                case "play": path.moveTo(6,4);path.lineTo(19,12);path.lineTo(6,20);path.close();brush.setStyle(Paint.Style.FILL);break;
                case "check": path.moveTo(4,12);path.lineTo(10,18);path.lineTo(20,6);break;
                case "map":
                    path.moveTo(3,5);path.lineTo(9,2);path.lineTo(15,5);path.lineTo(21,2);
                    path.lineTo(21,19);path.lineTo(15,22);path.lineTo(9,19);path.lineTo(3,22);path.close();
                    g.drawLine(9,2,9,19,brush);g.drawLine(15,5,15,22,brush);break;
                case "book":
                    path.moveTo(12,6);path.quadTo(7,3,2,4);path.lineTo(2,19);path.quadTo(7,18,12,21);
                    path.quadTo(17,18,22,19);path.lineTo(22,4);path.quadTo(17,3,12,6);path.close();
                    g.drawLine(12,6,12,21,brush);break;
                case "report":
                    g.drawRoundRect(2,2,22,22,4,4,brush);g.drawLine(7,13,7,17,brush);
                    g.drawLine(12,7,12,17,brush);g.drawLine(17,10,17,17,brush);break;
                case "hint":
                    g.drawCircle(12,9,7,brush);g.drawLine(9,19,15,19,brush);g.drawLine(11,22,13,22,brush);
                    path.moveTo(9,9);path.quadTo(9,6,12,6);break;
            }
            g.drawPath(path,brush);g.restoreToCount(prev);
        }
        @Override public int getOpacity(){return PixelFormat.TRANSLUCENT;}
        @Override public void setAlpha(int a){brush.setAlpha(a);}
        @Override public void setColorFilter(ColorFilter filter){brush.setColorFilter(filter);}
    }
}
