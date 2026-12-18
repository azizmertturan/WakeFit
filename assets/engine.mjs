export const names=['Kolları kaldır','Squat','Diz çek','Yıldız açışı'];
export const guide=['İki elini indir, başının üstüne kaldır ve tekrar indir.','Yan dön. Ayakta başla, çömel ve yeniden doğrul.','Dik dur, bir dizini kalça hizasına çek ve indir.','Ayakların bitişik başla. Bacaklarını açarken kollarını kaldır ve geri dön.'];
export const links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
export function angle(a,b,c){
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1],x=[a.x-b.x,a.y-b.y],y=[c.x-b.x,c.y-b.y];
 return Math.acos(Math.max(-1,Math.min(1,dot(x,y)/(Math.hypot(...x)*Math.hypot(...y)))))*180/Math.PI
}
export class Counter{
 constructor(k){this.k=k;this.reset()}
 reset(){this.phase=0;this.since=null;this.last=-Infinity;this.label='Kadrajı kontrol et';this.value=''}
 step(p,t,w,h,motion){
  if(t-this.last>850)this.reset()
  const k=this.k,valid=i=>p[i]&&p[i].visibility>.52&&p[i].x>0&&p[i].x<1&&p[i].y>0&&p[i].y<1;
  const a=p.map(q=>({x:q.x*w,y:q.y*h})),both=ids=>ids.every(valid)
  let home=false,peak=false,seen=false;
  this.value=''
  if(k===1){
   const i=[23,24].filter(i=>both([i,i+2,i+4])).sort((i,j)=>p[j].visibility-p[i].visibility)[0]
   if(i){const v=angle(a[i],a[i+2],a[i+4]);seen=Number.isFinite(v);home=v>155;peak=v<116&&v>40;this.value=Math.round(v)+'°'}
  }else if(k===2&&both([11,12,23,24,25,26])){
   const d=(a[23].y+a[24].y-a[11].y-a[12].y)/2
   const gap=Math.min(a[25].y-a[23].y,a[26].y-a[24].y)/d
   seen=d>h*.09;home=gap>.52;peak=gap<.14
  }else if((k===0||k===3)&&both([0,11,12,15,16])){
   seen=true;home=a[15].y>a[11].y+h*.06&&a[16].y>a[12].y+h*.06
   peak=Math.max(a[15].y,a[16].y)<a[0].y
   if(k===3){seen=both([27,28]);if(seen){const r=Math.abs(a[27].x-a[28].x)/Math.max(1,Math.abs(a[11].x-a[12].x));home=home&&r<1.1;peak=peak&&r>1.45}}
  }
  if(!seen){this.since=null;this.label='Gerekli eklemleri kadraja al';return false}
  this.last=t;
  if(this.phase&&motion>.004)this.moved=true
  if(this.phase&&t-this.start>12000)this.reset()
  this.label=this.phase===0?'Başlangıç pozisyonunu al':this.phase===1?['Ellerini yukarı kaldır','Çömel','Dizini yukarı çek','Kollarını ve bacaklarını aç'][k]:'Başlangıca dön'
  if(!(this.phase===1?peak:home)){this.since=null;return false}
  if(this.since===null)this.since=t
  if(t-this.since<125)return false
  this.since=null
  if(this.phase===0){this.start=t;this.moved=false;this.phase=1}
  else if(this.phase===1)this.phase=2
  else{const ok=this.moved&&t-this.start>=420;this.phase=1;this.start=t;this.moved=false;this.label=ok?'Tekrar tamamlandı':'Hareketi tekrar dene';return ok}
  return false
 }
}
// Weighted grayscale, frame difference and threshold. Only binary changes leave the phone.
export function diff(rgba,prev){
 const gray=new Uint8Array(rgba.length/4),mask=new Uint8Array(gray.length)
 let n=0,l=0
 for(let i=0;i<gray.length;i++){
  let j=i*4;gray[i]=(77*rgba[j]+150*rgba[j+1]+29*rgba[j+2])>>8;l+=gray[i]
  if(prev&&Math.abs(gray[i]-prev[i])>24){mask[i]=255;n++}
 }
 return {gray,mask,motion:n/gray.length,light:l/gray.length}
}
