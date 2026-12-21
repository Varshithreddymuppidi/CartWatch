package in.cartwatch.mobile;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.text.*;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.widget.*;
import org.json.*;
import java.util.*;
import java.text.DateFormat;

public final class MainActivity extends Activity {
    static final int PINE=0xff102e28,MINT=0xffb7f56d,JADE=0xff44d8a2,PAPER=0xfffff9ef,
        WHITE=0xfffffdf8,MUTED=0xff49645b,LINE=0xffd9e6de,TINT=0xffe2f4ea,RED=0xff963f34;
    static final String CHANNEL="recorded-drops",POST="android.permission.POST_NOTIFICATIONS";
    final int[] art={R.drawable.tile0,R.drawable.tile1,R.drawable.tile2,R.drawable.tile3,R.drawable.tile4,R.drawable.tile5};
    final int[] tones={0xffe6f7bc,0xffcef1df,0xffdfeaf7,0xfffce8c5,0xffffe3d7,0xfff1e4ce};
    final int[] navArt={R.drawable.nav0,R.drawable.nav1,R.drawable.nav2};
    SharedPreferences prefs;
    NotificationManager manager;
    JSONArray rows;
    LinearLayout root,body;
    int tab;
    boolean editing;
    int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    LinearLayout box(boolean horizontal){
        LinearLayout b=new LinearLayout(this);
        b.setOrientation(horizontal?LinearLayout.HORIZONTAL:LinearLayout.VERTICAL);
        if(horizontal)b.setGravity(Gravity.CENTER_VERTICAL);
        return b;
    }
    void pad(View v,int x,int y){v.setPadding(dp(x),dp(y),dp(x),dp(y));}
    void gap(LinearLayout b,int n){b.addView(new Space(this),b.getOrientation()==0?dp(n):1,b.getOrientation()==0?1:dp(n));}
    void flex(LinearLayout b,View v){b.addView(v,new LinearLayout.LayoutParams(0,-2,1));}
    GradientDrawable shape(int color,int radius){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));
        if(color==WHITE)d.setStroke(dp(1),LINE);
        return d;
    }
    TextView text(String s,int size,int color,boolean bold){
        TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);
        t.setTypeface(Typeface.create(bold?"sans-serif-medium":"sans-serif",Typeface.NORMAL));
        t.setLetterSpacing(size>=21?-.032f:0);t.setLineSpacing(dp(1),1);return t;
    }
    TextView label(String s,int color){
        TextView t=text(s.toUpperCase(Locale.ROOT),11,color,true);t.setLetterSpacing(.105f);return t;
    }
    Button button(String s,int bg,int fg,Runnable fn){
        Button b=new Button(this);b.setAllCaps(false);b.setText(s);b.setTextColor(fg);
        b.setTextSize(14);b.setTypeface(Typeface.create("sans-serif-medium",0));b.setMinWidth(0);
        b.setMinimumWidth(0);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));b.setStateListAnimator(null);
        b.setBackground(new RippleDrawable(android.content.res.ColorStateList.valueOf(0x3372ba91),shape(bg,15),null));
        pad(b,9,10);b.setOnClickListener(v->fn.run());return b;
    }
    LinearLayout card(int color){
        LinearLayout b=box(false);b.setBackground(shape(color,22));pad(b,17,16);body.addView(b,-1,-2);gap(body,13);return b;
    }
    void note(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        prefs=getSharedPreferences("local",MODE_PRIVATE);
        try{rows=new JSONArray(prefs.getString("rows","[]"));}catch(JSONException e){note("Could not read saved items.");finish();return;}
        manager=getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL,"Recorded price drops",NotificationManager.IMPORTANCE_DEFAULT));
        root=box(false);root.setBackgroundColor(PINE);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,i)->{
                Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(a.left,a.top,a.right,a.bottom);return i;
            });
        }
        setContentView(root);
        if(saved!=null){tab=saved.getInt("tab");show(tab);if(saved.containsKey("draft"))edit(saved.getInt("index"),"",saved);}
        else receive(getIntent());
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);receive(i);}
    void receive(Intent i){
        show(0);
        if(Intent.ACTION_SEND.equals(i.getAction())&&"text/plain".equals(i.getType())){
            String url="";
            try{CharSequence s=i.getCharSequenceExtra(Intent.EXTRA_TEXT);if(s!=null&&s.length()<=16000)url=Rules.extract(s.toString());}
            catch(RuntimeException ignored){}
            setIntent(new Intent());
            if(url.isEmpty()){note("Share a supported HTTPS product link or paste it manually.");return;}
            edit(-1,url,null);
        }
    }
    void frame(String title){
        if(getCurrentFocus()!=null)getSystemService(InputMethodManager.class).hideSoftInputFromWindow(getCurrentFocus().getWindowToken(),0);
        root.removeAllViews();
        LinearLayout header=box(true);header.setPadding(dp(5),dp(2),dp(15),dp(2));
        ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.radar);
        header.addView(icon,dp(58),dp(58));flex(header,text("CartWatch",22,WHITE,true));
        if(editing)header.addView(button("Cancel",PINE,MINT,()->show(tab)));
        else header.addView(label("On device",JADE));
        root.addView(header,-1,-2);
        ScrollView scroll=new ScrollView(this);scroll.setBackgroundColor(PAPER);scroll.setFillViewport(true);
        body=box(false);pad(body,16,18);scroll.addView(body,-1,-2);
        root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
        body.addView(text(title,29,PINE,true));gap(body,14);
    }
    void show(int next){
        editing=false;tab=next;
        String[] tabs={"Watchlist","Deals","Settings"};frame(tabs[tab]);
        if(tab==0)watch();else if(tab==1)personal();else settings();
        LinearLayout nav=box(true);nav.setBackgroundColor(WHITE);pad(nav,8,9);
        for(int i=0;i<3;i++){
            int n=i;Button b=button(tabs[i],i==tab?MINT:WHITE,i==tab?PINE:MUTED,()->show(n));
            b.setCompoundDrawablesWithIntrinsicBounds(0,navArt[i],0,0);b.setCompoundDrawablePadding(dp(3));b.setTextSize(12);pad(b,3,6);
            b.setSelected(i==tab);if(i>0)gap(nav,5);flex(nav,b);
        }
        root.addView(nav,-1,-2);
    }
    @Override public void onBackPressed(){if(editing)show(tab);else if(tab!=0)show(0);else super.onBackPressed();}
    void watch(){
        int hits=0,active=0;
        for(int i=0;i<rows.length();i++){JSONObject r=rows.optJSONObject(i);
            if(!r.optBoolean("paused")){active++;if(r.optLong("price")<=r.optLong("target"))hits++;}}
        LinearLayout hero=card(PINE);hero.addView(label("Price radar",JADE));gap(hero,5);
        hero.addView(text(rows.length()==0?"Your savings, in sight.":active+" watching   ·   "+hits+" at target",23,WHITE,true));gap(hero,6);
        if(rows.length()==0){
            ImageView sweep=new ImageView(this);sweep.setImageResource(R.drawable.sweep);
            sweep.setAdjustViewBounds(true);sweep.setMaxHeight(dp(165));hero.addView(sweep,-1,-2);gap(hero,9);
        }
        hero.addView(text(rows.length()==0?"Share a product from Myntra, Amazon or Flipkart to CartWatch. Or paste a link below.":"Prices update when you record them. Check the store for current offers.",14,0xffd6ece3,false));
        gap(hero,16);hero.addView(button("＋  Add product",MINT,PINE,()->edit(-1,"",null)),-1,-2);
        if(rows.length()==0){
            LinearLayout b=card(WHITE);
            b.addView(label("How it works",MUTED));gap(b,10);
            b.addView(text("01   Confirm the exact variant",16,PINE,true));gap(b,9);
            b.addView(text("02   Set your target in rupees",16,PINE,true));gap(b,9);
            b.addView(text("03   Record a price on your next visit",16,PINE,true));gap(b,12);
            b.addView(text("Private to this device. No automatic checks or account connection.",14,MUTED,false));
        }
        for(int i=0;i<rows.length();i++)product(i);
    }
    void metric(LinearLayout line,String title,long value){
        LinearLayout b=box(false);b.addView(text(title,12,MUTED,false));b.addView(text(Rules.money(value),17,PINE,true));flex(line,b);
    }
    void product(int index){
        JSONObject r=rows.optJSONObject(index);
        long price=r.optLong("price"),target=r.optLong("target"),diff=r.optLong("prior")-price;
        boolean paused=r.optBoolean("paused");
        LinearLayout b=card(WHITE),head=box(true);
        int t=Math.max(0,Arrays.asList(Rules.TYPES).indexOf(r.optString("type")));
        ImageView item=new ImageView(this);item.setImageResource(art[t]);item.setBackground(shape(tones[t],13));
        pad(item,3,3);head.addView(item,dp(46),dp(46));gap(head,9);
        flex(head,label(Rules.store(r.optString("url")),MUTED));
        TextView badge=text(paused?"Paused":price<=target?"At target":"Watching",12,PINE,true);
        badge.setBackground(shape(!paused&&price<=target?MINT:TINT,16));pad(badge,10,5);head.addView(badge);b.addView(head);
        gap(b,6);b.addView(text(r.optString("name"),20,PINE,true));b.addView(text(r.optString("variant")+"  ·  "+r.optString("type"),14,MUTED,false));gap(b,14);
        LinearLayout metrics=box(true);metric(metrics,"Latest",price);metric(metrics,"Lowest",r.optLong("low"));metric(metrics,"Target",target);b.addView(metrics);
        gap(b,10);if(diff>0)b.addView(text("↓ "+Rules.money(diff)+" · "+Rules.discount(r.optLong("prior"),price)+" below "+Rules.money(r.optLong("prior")),14,0xff146247,true));
        if(!r.optString("event").isEmpty())b.addView(text("Shopping plan · "+r.optString("event"),13,MUTED,true));
        b.addView(text("Recorded by you · "+DateFormat.getDateTimeInstance(2,3).format(new Date(r.optLong("time"))),12,MUTED,false));
        gap(b,12);LinearLayout actions=box(true);flex(actions,button("Record price",PINE,WHITE,()->edit(index,"",null)));
        gap(actions,8);flex(actions,button("Open store",TINT,PINE,()->open(r.optString("url"))));b.addView(actions);
        gap(b,6);
        b.addView(choices(new String[]{"No event","Diwali","Festive season","Republic Day","Holi","Onam"},
                r.optString("event").isEmpty()?"No event":r.optString("event"),"Shopping plan for "+r.optString("name"),v->{
            try{r.put("event",v.equals("No event")?"":v);persist();show(tab);}catch(JSONException ignored){}
        }),-1,-2);
        LinearLayout options=box(true);
        flex(options,button(paused?"Resume":"Pause",WHITE,MUTED,()->{
            try{r.put("paused",!paused);persist();show(tab);}catch(JSONException ignored){}
        }));gap(options,8);flex(options,button("Remove",WHITE,RED,()->confirm("Remove this variant and its prices?",()->{
            rows.remove(index);persist();show(tab);
        })));b.addView(options);
    }
    void open(String link){
        if(!Rules.clean(link).equals(link)||link.isEmpty())return;
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(link)).addCategory(Intent.CATEGORY_BROWSABLE));}
        catch(ActivityNotFoundException e){note("No app can open this link.");}
    }
    void confirm(String title,Runnable action){
        new AlertDialog.Builder(this).setTitle(title).setNegativeButton("Cancel",null).setPositiveButton("Remove",(d,w)->action.run()).show();
    }
    void persist(){prefs.edit().putString("rows",rows.toString()).apply();}
    String storeChoice="All stores",eventChoice="All events";
    final String[] events={"Diwali","Festive season","Republic Day","Holi","Onam"};
    Spinner choices(String[] options,String current,String title,java.util.function.Consumer<String> changed){
        Spinner menu=new Spinner(this);menu.setContentDescription(title);
        ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,options);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        menu.setAdapter(adapter);menu.setMinimumHeight(dp(48));menu.setSelection(Math.max(0,Arrays.asList(options).indexOf(current)));
        menu.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            public void onItemSelected(AdapterView<?> v,View item,int i,long id){
                if(menu.isAttachedToWindow()&&!current.equals(options[i]))changed.accept(options[i]);
            }
            public void onNothingSelected(AdapterView<?> v){}
        });
        return menu;
    }
    void personal(){
        Set<String> groups=new HashSet<>(prefs.getStringSet("groups",Collections.emptySet()));
        Set<String> plans=new HashSet<>(prefs.getStringSet("plans",Collections.emptySet()));
        LinearLayout fest=card(PINE);fest.addView(label("India  ·  Festival planner",JADE));gap(fest,6);
        LinearLayout banner=box(true);LinearLayout intro=box(false);
        intro.addView(text("Diwali & beyond",21,WHITE,true));gap(intro,4);
        intro.addView(text("Tag a saved item with an event. Follow it to put its drops first. No sale dates assumed.",13,0xffd9eddd,false));
        flex(banner,intro);ImageView lamp=new ImageView(this);lamp.setImageResource(R.drawable.diya);banner.addView(lamp,dp(94),dp(95));fest.addView(banner);
        gap(fest,9);
        HorizontalScrollView scroll=new HorizontalScrollView(this);LinearLayout strip=box(true);
        for(String name:events){
            boolean on=plans.contains(name);
            Button follow=button((on?"✓ ":"+ ")+name,on?MINT:TINT,PINE,()->{
                if(!plans.add(name))plans.remove(name);prefs.edit().putStringSet("plans",new HashSet<>(plans)).apply();show(1);
            });follow.setSelected(on);strip.addView(follow);gap(strip,5);
        }
        scroll.addView(strip);fest.addView(scroll);
        LinearLayout filters=box(true);
        flex(filters,choices(new String[]{"All stores","Myntra","Amazon","Flipkart"},storeChoice,"Store",v->{storeChoice=v;show(1);}));
        flex(filters,choices(new String[]{"All events","Diwali","Festive season","Republic Day","Holi","Onam"},eventChoice,"Plan",v->{eventChoice=v;show(1);}));
        body.addView(filters);
        body.addView(text("Recorded price drops",21,PINE,true));gap(body,8);
        body.addView(text("Compared with the last different price you saved. No live store feed.",14,MUTED,false));gap(body,10);
        int count=0;
        for(int priority=1;priority>=0;priority--)for(int i=0;i<rows.length();i++){
            JSONObject r=rows.optJSONObject(i);String event=r.optString("event");
            if((plans.contains(event)?1:0)!=priority)continue;
            if(!storeChoice.equals("All stores")&&!storeChoice.equals(Rules.store(r.optString("url"))))continue;
            if(!eventChoice.equals("All events")&&!eventChoice.equals(event))continue;
            if(!groups.isEmpty()&&!groups.contains(r.optString("type")))continue;
            if(!r.optBoolean("paused")&&r.optLong("prior")>r.optLong("price")){product(i);count++;}
        }
        if(count==0){
            LinearLayout empty=card(WHITE);empty.addView(text("No matching drops yet",18,PINE,true));gap(empty,4);
            empty.addView(text("Try another filter or record a new price on your watchlist.",14,MUTED,false));
            gap(empty,9);empty.addView(button("Open watchlist",TINT,PINE,()->show(0)),-1,-2);
        }
        LinearLayout b=card(WHITE);b.addView(label("Shopping profile",MUTED));gap(b,6);
        b.addView(text("Choose what you follow",19,PINE,true));
        b.addView(text("Choose categories to filter drops. Clear all picks to include every type.",14,MUTED,false));gap(b,12);
        for(int i=0;i<Rules.TYPES.length;i+=2){
            LinearLayout line=box(true);
            for(int j=i;j<i+2;j++){
                String g=Rules.TYPES[j];boolean chosen=groups.contains(g);
                if(j>i)gap(line,7);
                Button pick=button((chosen?"✓  ":"")+g,chosen?MINT:tones[j],PINE,()->{
                    if(!groups.add(g))groups.remove(g);
                    prefs.edit().putStringSet("groups",new HashSet<>(groups)).apply();show(1);
                });
                Drawable picture=getDrawable(art[j]);picture.setBounds(0,0,dp(62),dp(62));
                pick.setCompoundDrawables(null,picture,null,null);pick.setCompoundDrawablePadding(dp(3));
                pick.setSelected(chosen);flex(line,pick);
            }b.addView(line);gap(b,6);
        }
    }
    boolean permitted(){
        NotificationChannel c=manager.getNotificationChannel(CHANNEL);
        return manager.areNotificationsEnabled()&&c!=null&&c.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    void settings(){
        boolean requested=prefs.getBoolean("alerts",false);
        LinearLayout b=card(WHITE);b.addView(label("Notifications",MUTED));gap(b,7);
        b.addView(text("Recorded price drops",19,PINE,true));gap(b,5);
        b.addView(text("Only when you save a lower price at or below your target. CartWatch never checks stores in the background.",14,MUTED,false));
        gap(b,12);
        if(requested&&!permitted())b.addView(text("Blocked in Android settings",14,RED,true));
        b.addView(button(requested?"Turn alerts off":"Enable alerts",PINE,MINT,()->{
            if(requested){prefs.edit().putBoolean("alerts",false).apply();manager.cancelAll();show(2);}
            else if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(POST)!=PackageManager.PERMISSION_GRANTED)
                requestPermissions(new String[]{POST},5);
            else if(permitted()){prefs.edit().putBoolean("alerts",true).apply();show(2);}
            else note("Allow notifications in Android settings first.");
        }),-1,-2);
        gap(b,6);b.addView(button("Android notification settings",TINT,PINE,()->{
            try{startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));}
            catch(ActivityNotFoundException e){note("Open your device’s notification settings.");}
        }),-1,-2);
        LinearLayout local=card(WHITE);local.addView(label("Privacy",MUTED));gap(local,8);
        local.addView(text("Stored on this device",19,PINE,true));gap(local,6);
        local.addView(text("CartWatch saves only confirmed products, prices, shopping preferences and alert settings. It has no internet permission. Opening a link sends it to a store app or browser.",14,MUTED,false));gap(local,12);
        local.addView(button("Clear local data",WHITE,RED,()->confirm("Remove all saved products, profile and app preferences?",()->{
            storeChoice="All stores";eventChoice="All events";rows=new JSONArray();prefs.edit().clear().apply();manager.cancelAll();show(0);
        })),-1,-2);
        body.addView(text("CartWatch for Android  ·  0.2  /  Preview",13,MUTED,false));
    }
    @Override protected void onResume(){super.onResume();if(root!=null&&tab==2&&!editing)show(2);}
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==5){
            boolean ok=results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED;
            prefs.edit().putBoolean("alerts",ok).apply();
            if(!ok)note("Alerts remain off.");
            if(tab==2&&!editing)show(2);
        }
    }
    void notifyDrop(JSONObject item,long old){
        long price=item.optLong("price");
        if(!Rules.alert(prefs.getBoolean("alerts",false),item.optBoolean("paused"),old,price,item.optLong("target"))||!permitted())return;
        try{
            PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class).setAction(Intent.ACTION_MAIN),
                PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            manager.notify(Rules.key(item.optString("url"),item.optString("variant")).hashCode(),
                new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.notify).setContentTitle("Price drop at target")
                .setContentText(item.optString("name")+" · You recorded "+Rules.money(price))
                .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).setAutoCancel(true).build());
        }catch(SecurityException e){note("Saved. Android blocked the alert.");}
    }
    final EditText[] fields=new EditText[5];
    Spinner category,plan;
    int editIndex;
    @Override protected void onSaveInstanceState(Bundle out){
        super.onSaveInstanceState(out);out.putInt("tab",tab);
        if(editing){
            String[] values=new String[fields.length];for(int i=0;i<fields.length;i++)values[i]=value(i);
            out.putStringArray("draft",values);out.putInt("index",editIndex);out.putInt("category",category.getSelectedItemPosition());out.putString("plan",plan.getSelectedItem().toString());
        }
    }
    String value(int i){return fields[i].getText().toString().trim();}
    void invalid(int i,String error){fields[i].requestFocus();fields[i].setError(error);}
    void edit(int index,String shared,Bundle saved){
        editing=true;editIndex=index;
        JSONObject old=index<0?null:rows.optJSONObject(index);
        frame(old==null?"Add product":"Record price");
        LinearLayout b=card(WHITE);
        b.addView(label(old==null?"New watch":"Same variant",MUTED));
        gap(b,6);
        b.addView(text(old==null?"Check the store and exact variant. Short links are saved without opening or verifying them.":"Last recorded "+Rules.money(old.optLong("price"))+" · "+old.optString("variant"),14,MUTED,false));
        gap(b,14);
        String[] labels={"Product link","Product name","Variant","Observed price (₹)","Target (₹)"};
        String[] hints={"Paste a store link","Oxford shirt","L · Maroon","899","750"};
        String[] data=old==null?new String[]{shared,"","","",""}:new String[]{old.optString("url"),old.optString("name"),old.optString("variant"),"",Rules.plain(old.optLong("target"))};
        if(saved!=null)data=saved.getStringArray("draft");
        LinearLayout line=box(true);
        for(int i=0;i<5;i++){
            LinearLayout container=box(false);
            TextView title=text(labels[i],13,PINE,true);container.addView(title);gap(container,5);
            EditText input=fields[i]=new EditText(this);input.setId(View.generateViewId());title.setLabelFor(input.getId());
            input.setSingleLine(true);input.setTextSize(15);input.setTextColor(PINE);input.setHintTextColor(MUTED);
            input.setInputType(i>=3?InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL:
                InputType.TYPE_CLASS_TEXT|(i==0?InputType.TYPE_TEXT_VARIATION_URI:InputType.TYPE_TEXT_FLAG_CAP_SENTENCES));
            input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(i==0?1800:i>=3?18:90)});
            input.setBackground(shape(PAPER,12));input.setMinHeight(dp(50));pad(input,11,10);
            input.setHint(hints[i]);input.setText(data[i]);
            if(old!=null&&(i==0||i==2)){input.setEnabled(false);input.setTextColor(MUTED);}
            container.addView(input,-1,-2);gap(container,12);
            if(i<3)b.addView(container);else{if(i==4)gap(line,9);flex(line,container);}
        }
        b.addView(line);b.addView(text("Product type",13,PINE,true));
        category=new Spinner(this);
        ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,Rules.TYPES);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        category.setAdapter(adapter);category.setMinimumHeight(dp(50));
        int pick=old==null?Rules.TYPES.length-1:Arrays.asList(Rules.TYPES).indexOf(old.optString("type"));
        category.setSelection(saved==null?Math.max(0,pick):saved.getInt("category"));
        b.addView(category,-1,-2);gap(b,9);
        b.addView(text("Shopping plan (optional)",13,PINE,true));
        plan=choices(new String[]{"No event","Diwali","Festive season","Republic Day","Holi","Onam"},
            saved!=null?saved.getString("plan","No event"):old==null?"No event":old.optString("event","No event"),"Shopping plan",v->{});
        b.addView(plan,-1,-2);gap(b,13);
        b.addView(button(old==null?"Save to watchlist":"Save price",MINT,PINE,()->saveItem(index)),-1,-2);
    }
    void saveItem(int index){
        String link=Rules.clean(value(0)),name=value(1),variant=value(2);
        long price=Rules.price(value(3)),target=Rules.price(value(4));
        if(link.isEmpty()){invalid(0,"Use a supported HTTPS product link from Myntra, Amazon or Flipkart.");return;}
        if(name.isEmpty()){invalid(1,"Enter a name.");return;}
        if(variant.isEmpty()){invalid(2,"Add size, colour or model.");return;}
        if(price==0){invalid(3,"Enter a positive price.");return;}
        if(target==0){invalid(4,"Enter a positive target.");return;}
        String key=Rules.key(link,variant);
        for(int i=0;i<rows.length();i++){
            JSONObject other=rows.optJSONObject(i);
            if(i!=index&&key.equals(Rules.key(other.optString("url"),other.optString("variant")))){
                int n=i;
                new AlertDialog.Builder(this).setTitle("Already watching this variant")
                    .setMessage("Open the saved item to record a new price? This will discard this draft.")
                    .setNegativeButton("Cancel",null).setPositiveButton("Open item",(d,w)->edit(n,"",null)).show();return;
            }
        }
        JSONObject r=index<0?new JSONObject():rows.optJSONObject(index);
        long old=r.optLong("price");
        try{
            if(old!=price)r.put("prior",old);
            r.put("event",plan.getSelectedItemPosition()==0?"":plan.getSelectedItem().toString()).put("price",price).put("low",Math.min(price,r.optLong("low",price))).put("time",System.currentTimeMillis())
             .put("target",target).put("name",name).put("variant",variant).put("url",link).put("type",category.getSelectedItem().toString());
            if(index>=0)rows.remove(index);
            JSONArray next=new JSONArray().put(r);for(int i=0;i<rows.length();i++)next.put(rows.opt(i));rows=next;
            persist();show(0);notifyDrop(r,old);
        }catch(JSONException e){note("Could not save this item.");}
    }
}
