package tr.wakefit.app;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.database.Cursor;
import android.provider.OpenableColumns;
import java.io.*;
import java.util.UUID;
import org.json.*;

final class Sounds {
 static File dir(Context c){File d=new File(c.getFilesDir(),"sounds");d.mkdirs();return d;}
 static File file(Context c,String id)throws IOException{
  if(!id.matches("[a-f0-9-]{36}"))throw new IOException();
  return new File(dir(c),id);
 }
 static String copy(Context c,Uri uri)throws Exception{
  if(!"content".equals(uri.getScheme()))throw new IOException();
  String name="Seçilen müzik";
  try(Cursor cur=c.getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
   if(cur!=null&&cur.moveToFirst()&&cur.getString(0)!=null)name=cur.getString(0);
  }catch(Exception ignored){}
  String id=UUID.randomUUID().toString();
  File f=file(c,id);
  try{
   try(InputStream in=c.getContentResolver().openInputStream(uri);OutputStream out=new FileOutputStream(f)){
    byte[] buf=new byte[32768];int n,total=0;
    while((n=in.read(buf))!=-1){total+=n;if(total>52428800)throw new IOException();out.write(buf,0,n);}
   }
   MediaPlayer p=new MediaPlayer();
   try{p.setDataSource(f.getPath());p.prepare();if(p.getDuration()<=0||p.getVideoWidth()>0)throw new IOException();}
   finally{p.release();}
   return new JSONObject().put("tone",id).put("title",name).toString();
  }catch(Exception e){f.delete();throw e;}
 }
 static MediaPlayer play(Context c,String id,boolean alarm)throws Exception{
  MediaPlayer p=new MediaPlayer();
  try{
   p.setAudioAttributes(new AudioAttributes.Builder().setUsage(alarm?AudioAttributes.USAGE_ALARM:AudioAttributes.USAGE_MEDIA).build());
   if(alarm)p.setWakeMode(c,android.os.PowerManager.PARTIAL_WAKE_LOCK);
   if(id.isEmpty()){
    try(android.content.res.AssetFileDescriptor f=c.getAssets().openFd("wake.wav")){
     p.setDataSource(f.getFileDescriptor(),f.getStartOffset(),f.getLength());
    }
   }else if(id.startsWith("content://"))p.setDataSource(c,Uri.parse(id));else p.setDataSource(file(c,id).getPath());
   p.setLooping(alarm);p.prepare();p.start();return p;
  }catch(Exception e){p.release();throw e;}
 }
 static void clean(Context c,String keep){
  String data=Bell.list(c)+Ring.current+Ring.queue.toString()+keep;
  File[] files=dir(c).listFiles();
  if(files!=null)for(File f:files)if(!data.contains(f.getName()))f.delete();
 }
}
