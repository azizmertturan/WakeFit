package tr.wakefit.app;
import android.app.*;
import android.content.*;
import android.os.*;
import android.media.*;
public class Ring extends Service {
 static volatile boolean active;
 static volatile String current="";
 static final java.util.ArrayDeque<String> queue=new java.util.ArrayDeque<>();
 static void advance(Context c){
  if(queue.isEmpty()){current="";c.stopService(new Intent(c,Ring.class));}
  else {current=queue.remove();if(instance!=null)instance.music();}
 }
 MediaPlayer player;
 Handler h=new Handler(Looper.getMainLooper());
 public IBinder onBind(Intent i){return null;}
 public int onStartCommand(Intent i,int flags,int id){
  if("end".equals(i.getAction())){stopSelf();return START_NOT_STICKY;}
  try{
   org.json.JSONArray tasks=new org.json.JSONArray(i.getStringExtra("tasks"));
   for(int j=0;j<tasks.length();j++)queue.add(tasks.getJSONObject(j).toString());
  }catch(Exception e){if(!active)stopSelf();return START_NOT_STICKY;}
  h.removeCallbacksAndMessages(null);h.postDelayed(this::stopSelf,600000);
  if(active)return START_NOT_STICKY;
  current=queue.remove();
  NotificationManager nm=getSystemService(NotificationManager.class);
  NotificationChannel ch=new NotificationChannel("wake","Uyanma alarmı",4);
  ch.setSound(null,null);nm.createNotificationChannel(ch);
  PendingIntent stop=PendingIntent.getService(this,3,new Intent(this,Ring.class).setAction("end"),PendingIntent.FLAG_IMMUTABLE);
  Notification n=new Notification.Builder(this,"wake").setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
   .setContentTitle("Günaydın! Hareket zamanı").setContentText("Göreve başlamak için dokun")
   .setContentIntent(Bell.open(this)).setFullScreenIntent(Bell.open(this),true)
   .setCategory(Notification.CATEGORY_ALARM).setOngoing(true)
   .addAction(new Notification.Action.Builder(null,"Acil durdur",stop).build()).build();
  active=true;startForeground(9,n);
  instance=this;
  music();
  return START_NOT_STICKY;
 }
 static Ring instance;
 void music(){
  h.removeCallbacksAndMessages(null);h.postDelayed(this::stopSelf,600000);
  if(player!=null){player.release();player=null;}
  try{
   String tone=new org.json.JSONObject(current).optString("tone","");
   player=Sounds.play(this,tone,true);
   if(!tone.isEmpty())player.setOnErrorListener((p,a,b)->{fallback();return true;});
  }catch(Exception e){fallback();}
 }
 void fallback(){
  if(player!=null){player.release();player=null;}
  try{player=Sounds.play(this,"",true);}catch(Exception e){android.util.Log.e("WakeFit","Ses açılamadı",e);}
 }
 public void onDestroy(){instance=null;active=false;current="";queue.clear();h.removeCallbacksAndMessages(null);if(player!=null)player.release();stopForeground(true);super.onDestroy();}
}
