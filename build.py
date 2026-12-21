"""Python 3.10+, JDK 17, Android SDK 35. Run from project directory."""
from pathlib import Path
import os,subprocess as sp,zipfile,secrets,wave,math,struct,tempfile
env=os.environ
bt=Path(env['BUILD_TOOLS']).resolve()
sdk=Path(env['ANDROID_JAR']).resolve()
jdk=Path(env['JAVA_HOME']).resolve()/'bin'
out=Path(env.get('BUILD_DIR','build')).resolve()
out.mkdir(exist_ok=True)
def run(*args):sp.run(list(map(str,args)),check=True)
def java(*args):run(jdk/'java',*args)
with wave.open('assets/wake.wav','wb') as wav:
 wav.setparams((1,2,22050,0,'NONE',''))
 for f in (523,659,784,1046,784,659,523,0):
  wav.writeframes(b''.join(struct.pack('<h',int(14500*math.sin(2*math.pi*f*i/22050)*math.sin(math.pi*i/7717)**2)) for i in range(7717)))
run(bt/'aapt.exe','package','-f','-M','AndroidManifest.xml','-S','res','-A','assets','-0','wav','-I',sdk,'-F',out/'raw.apk')
with tempfile.TemporaryDirectory(dir=out) as classes:
 run(jdk/'javac','-encoding','UTF-8','-source','8','-target','8','-classpath',sdk,'-d',classes,*Path('src').glob('*.java'))
 java('-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--lib',sdk,'--min-api','28','--output',out,*Path(classes).rglob('*.class'))
with zipfile.ZipFile(out/'raw.apk','a') as z:z.write(out/'classes.dex','classes.dex')
run(bt/'zipalign.exe','-f','4',out/'raw.apk',out/'aligned.apk')
key=out/'local.jks'
pw=out/'local.pass'
if not key.exists():
 pw.write_text(secrets.token_hex(18))
 run(jdk/'keytool','-genkeypair','-alias','wakefit','-keystore',key,'-keyalg','RSA','-keysize','2048','-validity','9000','-dname','CN=WakeFit Local','-storepass:file',pw)
def sign(*args):java('-jar',bt/'lib/apksigner.jar',*args)
sign('sign','--ks',key,'--ks-pass','file:'+str(pw),'--out',out/'WakeFit.apk',out/'aligned.apk')
sign('verify','--verbose',out/'WakeFit.apk')
