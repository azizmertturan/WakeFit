package tr.wakefit.app;
import android.app.*;
import android.content.*;
import java.time.*;
import org.json.*;

public class Bell extends BroadcastReceiver {
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("wake",0);}
 static PendingIntent open(Context c){return PendingIntent.getActivity(c,5,new Intent(c,Main.class),PendingIntent.FLAG_IMMUTABLE);}
 static JSONArray load(Context c)throws Exception{
  SharedPreferences p=prefs(c);
  if(p.contains("alarms"))return new JSONArray(p.getString("alarms","[]"));
  JSONArray rows=new JSONArray();
  long old=p.getLong("time",0);
  if(old>0)rows.put(new JSONObject().put("id","legacy").put("enabled",true).put("days",0)
    .put("clock",Instant.ofEpochMilli(old).atZone(ZoneId.systemDefault()).toLocalTime().toString().substring(0,5))
    .put("kind",-1).put("goal",3).put("next",old));
  return rows;
 }
 static synchronized String list(Context c){
  try{return load(c).toString();}catch(Exception ex){return "[]";}
 }
 // One OS timer covers the nearest occurrence, independently of the list size.
 static void commit(Context c,JSONArray rows)throws Exception{
  long first=Long.MAX_VALUE;
  for(int i=0;i<rows.length();i++){
   JSONObject row=rows.getJSONObject(i);
   if(row.getBoolean("enabled"))first=Math.min(first,row.getLong("next"));
  }
  AlarmManager manager=c.getSystemService(AlarmManager.class);
  PendingIntent p=PendingIntent.getBroadcast(c,1,new Intent(c,Bell.class),PendingIntent.FLAG_IMMUTABLE);
  if(first==Long.MAX_VALUE)manager.cancel(p);
  else manager.setAlarmClock(new AlarmManager.AlarmClockInfo(first,open(c)),p);
  if(!prefs(c).edit().putString("alarms",rows.toString()).remove("time").commit())throw new IllegalStateException();
 }
 static synchronized void change(Context c,String data)throws Exception{
  JSONObject r=new JSONObject(data);
  String id=r.getString("id");
  JSONArray rows=load(c);
  for(int i=rows.length()-1;i>=0;i--)if(id.equals(rows.getJSONObject(i).getString("id")))rows.remove(i);
  if(!r.optBoolean("remove")){
   int days=r.getInt("days"),kind=r.getInt("kind"),goal=r.getInt("goal");
   if(days<0||days>127||kind<0||kind>4||goal<1||goal>20)throw new IllegalArgumentException();
   r.put("next",r.getBoolean("enabled")?Plan.next(r.getString("clock"),days,System.currentTimeMillis(),ZoneId.systemDefault()):0);
   rows.put(r);
  }
  commit(c,rows);
 }
 public void onReceive(Context c,Intent i){
  synchronized(Bell.class){
   try{
    JSONArray rows=load(c),due=new JSONArray();
    long now=System.currentTimeMillis();
    boolean fire=i.getAction()==null;
    for(int n=0;n<rows.length();n++){
     JSONObject r=rows.getJSONObject(n);
     if(!r.getBoolean("enabled"))continue;
     long t=r.getLong("next");
     if(fire&&t>now)continue;
     int mask=r.getInt("days");
     if(fire)due.put(new JSONObject(r.toString()));
     if(mask==0&&t<=now){r.put("enabled",false).put("next",0);continue;}
     r.put("next",Plan.next(r.getString("clock"),mask,now,ZoneId.systemDefault()));
    }
    if(due.length()>0)c.startForegroundService(new Intent(c,Ring.class).putExtra("tasks",due.toString()));
    commit(c,rows);
   }catch(Exception e){android.util.Log.e("WakeFit","Alarm planı yenilenemedi",e);}
  }
 }
}
