package tr.wakefit.app;
import android.app.*;
import android.content.*;
import android.os.*;
import android.provider.Settings;
import android.net.Uri;
import android.webkit.*;
import android.view.*;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
public class Main extends Activity {
 WebView web;
 static final String ORIGIN="https://appassets.androidplatform.net";
 ExecutorService pool=Executors.newSingleThreadExecutor();
 volatile boolean busy=false;
 volatile long ok=0;
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  web.setBackgroundColor(0xff111417);
  web.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i.consumeSystemWindowInsets();});
  setContentView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.startsWith(ORIGIN+"/")&&!u.contains("..")){
     String type=u.endsWith("html")?"text/html":u.endsWith("js")?"application/javascript":u.endsWith("wasm")?"application/wasm":u.endsWith("css")?"text/css":"application/octet-stream";
     try{return new WebResourceResponse(type,type.startsWith("text")?"UTF-8":null,getAssets().open(u.substring(ORIGIN.length()+1)));}catch(Exception ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest r){
    if(ORIGIN.equals(r.getOrigin().toString().replaceAll("/$",""))&&checkSelfPermission("android.permission.CAMERA")==0)
      r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else r.deny();
   }
  });
  web.addJavascriptInterface(new Bridge(),"Phone");web.loadUrl(ORIGIN+"/index.html");
 }
 public void onNewIntent(Intent i){super.onNewIntent(i);lock(Ring.active);}
 public void onResume(){super.onResume();web.onResume();lock(Ring.active);}
 public void onPause(){silence();web.onPause();super.onPause();}
 public void onDestroy(){silence();pool.shutdownNow();web.destroy();super.onDestroy();}
 void lock(boolean on){setShowWhenLocked(on&&Ring.active);setTurnScreenOn(on&&Ring.active);
  if(on)getWindow().addFlags(128);else getWindow().clearFlags(128);}
 volatile String picked="";
 android.media.MediaPlayer preview;
 Handler timer=new Handler(Looper.getMainLooper());
 void silence(){
  timer.removeCallbacksAndMessages(null);
  if(preview!=null){preview.release();preview=null;}
 }
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==20){
   if(result!=RESULT_OK||data==null){picked="cancel";return;}
   Uri uri=data.getParcelableExtra(android.media.RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
   if(uri==null){picked="cancel";return;}
   pool.execute(()->{
    try{picked=Sounds.copy(Main.this,uri);}
    catch(Exception e){
     try{
      if(!"content".equals(uri.getScheme()))throw new IOException();
      android.media.Ringtone ring=android.media.RingtoneManager.getRingtone(Main.this,uri);
      if(ring==null)throw new IOException();
      picked=new org.json.JSONObject().put("tone",uri.toString()).put("title",ring.getTitle(Main.this)).toString();
     }catch(Exception ignored){picked="error";}
    }
   });
   return;
  }
  if(request!=19)return;
  if(result!=RESULT_OK||data==null||data.getData()==null){picked="cancel";return;}
  pool.execute(()->{
   try{picked=Sounds.copy(Main.this,data.getData());}
   catch(Exception e){picked="error";}
  });
 }
 public class Bridge {
  @JavascriptInterface public void selectMusic(boolean system){
   picked="wait";
   runOnUiThread(()->{
    silence();
    try{
     if(system){
      Intent tones=new Intent(android.media.RingtoneManager.ACTION_RINGTONE_PICKER)
       .putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_TYPE,android.media.RingtoneManager.TYPE_ALARM)
       .putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT,false)
       .putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT,false)
       .putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_TITLE,"Alarm sesi seç");
      startActivityForResult(tones,20);
     }else startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*"),19);}
    catch(Exception e){picked="error";}
   });
  }
  @JavascriptInterface public String selection(){return picked;}
  @JavascriptInterface public void clean(String keep){runOnUiThread(()->Sounds.clean(Main.this,keep));}
  @JavascriptInterface public void demoSound(String id){
   runOnUiThread(()->{
    silence();
    if(Ring.active)return;
    try{preview=Sounds.play(Main.this,id,false);}
    catch(Exception e){try{preview=Sounds.play(Main.this,"",false);}catch(Exception ignored){return;}}
    preview.setVolume(.28f,.28f);preview.setLooping(true);
    timer.postDelayed(Main.this::silence,600000);
   });
  }
  @JavascriptInterface public void sample(String id){
   runOnUiThread(()->{
    silence();
    if(id.equals("stop")||Ring.active)return;
    try{preview=Sounds.play(Main.this,id,false);timer.postDelayed(Main.this::silence,8000);}
    catch(Exception e){android.widget.Toast.makeText(Main.this,"Önizleme açılamadı",0).show();}
   });
  }
  @JavascriptInterface public void camera(){runOnUiThread(()->requestPermissions(new String[]{"android.permission.CAMERA"},8));}
  @JavascriptInterface public boolean allowed(){return checkSelfPermission("android.permission.CAMERA")==0;}
  @JavascriptInterface public boolean full(){return Build.VERSION.SDK_INT<34||getSystemService(NotificationManager.class).canUseFullScreenIntent();}
  @JavascriptInterface public void settings(String what){
   runOnUiThread(()->{try{startActivity(new Intent(what.equals("full")?"android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT":Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}catch(Exception ignored){}});
  }
  @JavascriptInterface public String alarms(){return Bell.list(Main.this);}
  @JavascriptInterface public String task(){return Ring.current;}
  @JavascriptInterface public void complete(){runOnUiThread(()->Ring.advance(Main.this));}
  @JavascriptInterface public boolean ringing(){return Ring.active;}
  @JavascriptInterface public void awake(boolean on){runOnUiThread(()->lock(on));}
  @JavascriptInterface public void stop(){stopService(new Intent(Main.this,Ring.class));}
  @JavascriptInterface public String saveAlarm(String data){
   try{
    if(new org.json.JSONObject(data).optBoolean("enabled")){
     if(!allowed()){camera();return "Kamera iznini verip tekrar dene.";}
     if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){
      runOnUiThread(()->requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},9));return "Bildirim iznini verip tekrar dene.";
     }
     if(!getSystemService(NotificationManager.class).areNotificationsEnabled())return "Ayarlardan bildirimleri aç.";
     if(Build.VERSION.SDK_INT>=31&&!getSystemService(AlarmManager.class).canScheduleExactAlarms()){
      runOnUiThread(()->startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName()))));return "Alarmlar ve hatırlatıcılar iznini açıp tekrar dene.";
     }
    }
    Bell.change(Main.this,data);return "";
   }catch(Exception e){return "Alarm kurulamadı. İzinleri kontrol et.";}
  }
  @JavascriptInterface public boolean send(String ip,String code,String data){
   if(!ip.matches("(192\\.168|10\\.\\d{1,3}|172\\.(1[6-9]|2\\d|3[01]))\\.\\d{1,3}\\.\\d{1,3}")||!code.matches("[0-9]{6}")||data.length()>12000)return false;
   if(!busy){busy=true;pool.execute(()->{
    HttpURLConnection c=null;
    try{
     c=(HttpURLConnection)new URL("http://"+ip+":8765/frame").openConnection();
     c.setInstanceFollowRedirects(false);c.setConnectTimeout(1200);c.setReadTimeout(1200);
     c.setRequestProperty("X-Wake",code);c.setDoOutput(true);
     try(OutputStream stream=c.getOutputStream()){stream.write(data.getBytes("UTF-8"));}
     ok=c.getResponseCode()==204?System.currentTimeMillis():0;
    }catch(Exception e){ok=0;}finally{if(c!=null)c.disconnect();busy=false;}
   });}
   return System.currentTimeMillis()-ok<3200;
  }
 }
}
