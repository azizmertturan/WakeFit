"""Local WakeFit companion. Only the loopback client can read dashboard state."""
import base64, json, mimetypes, secrets, socket, threading, time, webbrowser, ipaddress
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import cv2 as cv
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
PORT=8765

def apk_path():
 # Prefer a local build. A downloaded release can also be placed at the repo root.
 for candidate in (ROOT/'build'/'WakeFit.apk', ROOT/'WakeFit.apk'):
  if candidate.is_file():
   return candidate
 return None

PIN=str(100000+secrets.randbelow(900000))
TOKEN=secrets.token_urlsafe(18)
STATE={}
LOCK=threading.Lock()
def address():
 try:
  with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
   s.connect(('192.0.2.1',80))
   return s.getsockname()[0]
 except OSError:return '127.0.0.1'
IP=address()
def process(d):
 status=d['status']
 if status not in ('ready','stop','live','done'):raise ValueError
 r=dict(status=status,ts=time.monotonic())
 if status in ('live','done'):
  image=np.frombuffer(base64.b64decode(d['mask'],validate=True),np.uint8).reshape(60,80)
  _,binary=cv.threshold(image,127,255,cv.THRESH_BINARY)
  kernel=cv.getStructuringElement(cv.MORPH_ELLIPSE,(3,3))
  clean=cv.morphologyEx(cv.morphologyEx(binary,cv.MORPH_OPEN,kernel),cv.MORPH_CLOSE,kernel)
  contours,_=cv.findContours(clean,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)
  rgb=cv.cvtColor(clean,cv.COLOR_GRAY2BGR)
  cv.drawContours(rgb,contours,-1,(84,242,194),1)
  points=np.asarray(d['points'],float).reshape(-1,3)
  if len(points) not in (0,33) or not np.isfinite(points).all():raise ValueError
  r.update(kind=max(0,min(3,int(d['kind']))),goal=int(d['goal']),reps=int(d['reps']),ratio=max(.3,min(3,float(d['ratio']))),
   angle=str(d['angle'])[:8],points=points.clip(-2,2).tolist(),motion=round(cv.countNonZero(clean)/48,1),
   regions=len(contours),image=base64.b64encode(cv.imencode('.png',rgb)[1]).decode())
 return r
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def reply(self,data=b'',mime='text/plain',code=200):
  self.send_response(code);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)))
  self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.end_headers()
  self.wfile.write(data)
 def do_POST(self):
  if self.path!='/frame' or self.headers.get('X-Wake')!=PIN or not ipaddress.ip_address(self.client_address[0]).is_private:
   return self.reply(code=403)
  try:
   n=int(self.headers['Content-Length'])
   if not 0<n<=12000:raise ValueError
   self.connection.settimeout(3)
   r=process(json.loads(self.rfile.read(n)))
  except Exception:return self.reply(code=400)
  with LOCK:
   if r['status']=='ready' and STATE.get('status')=='done' and r['ts']-STATE['ts']<12:pass
   else:STATE.clear();STATE.update(r)
  self.reply(code=204)
 def do_GET(self):
  apk=apk_path()
  if self.path=='/'+TOKEN+'/WakeFit.apk' and apk is not None:return self.reply(apk.read_bytes(),'application/vnd.android.package-archive')
  if self.client_address[0]!='127.0.0.1' or self.headers.get('Host')!='127.0.0.1:'+str(PORT):return self.reply(code=403)
  if self.path=='/state':
   with LOCK:
    if time.monotonic()-STATE.get('ts',0)>15:STATE.clear()
    r=STATE.copy()
   r.update(ip=IP,pin=PIN,hasApk=apk is not None,age=time.monotonic()-r.get('ts',0))
   return self.reply(json.dumps(r).encode(),'application/json')
  if self.path=='/qr':
   if apk is None:return self.reply(code=404)
   img=cv.QRCodeEncoder_create().encode(f'http://{IP}:{PORT}/{TOKEN}/WakeFit.apk')
   return self.reply(cv.imencode('.png',cv.copyMakeBorder(img,4,4,4,4,cv.BORDER_CONSTANT,value=255))[1].tobytes(),'image/png')
  if self.path=='/':return self.reply((ROOT/'desktop/panel.html').read_bytes(),'text/html; charset=utf-8')
  f=(ROOT/'assets'/self.path[1:]).resolve()
  if f.is_relative_to(ROOT/'assets') and f.is_file():
   return self.reply(f.read_bytes(),{'.mjs':'application/javascript','.wasm':'application/wasm','.js':'application/javascript'}.get(f.suffix,mimetypes.guess_type(f)[0] or 'application/octet-stream'))
  self.reply(code=404)
if __name__=='__main__':
 with ThreadingHTTPServer(('0.0.0.0',PORT),Handler) as srv:
  url='http://127.0.0.1:8765/'
  print('WakeFit',url,IP,'PIN',PIN,'| Durdurmak için Ctrl+C',flush=True)
  webbrowser.open(url)
  try:srv.serve_forever()
  except KeyboardInterrupt:pass
