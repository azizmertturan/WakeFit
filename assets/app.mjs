import {Counter,diff,guide,names,links} from './engine.mjs'
const $=id=>document.getElementById(id),phone=window.Phone,ls=localStorage,vid=document.querySelector('video')
const paths=['M5 5L10 16H22L27 5 M16 16V25M10 35L16 25L22 35','M3 14L17 15L23 24L9 24L14 35','M4 24L11 15H21L28 24M16 15V25L5 24L4 34M16 25L20 35','M3 4L10 15H22L29 4M16 15V23M2 35L16 23L30 35']
let k=+(ls.kind||0),goal=+(ls.goal||3)
let session=0,active=false,real=false,stream,model,counter,reps,start,kind,prev,latest=0,lastSend=0
let host=ls.host||'',pin=ls.pin||'',history=JSON.parse(ls.hist||'[]')
const tone=new Audio('wake.wav');tone.loop=true;tone.volume=.28
function screen(id){for(const n of ['home','live','done'])$(n).hidden=n!==id;scrollTo(0,0)}
import {coach} from './coach.mjs'
const weekdays=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],groups={0:'Bir kez',31:'Hafta içi',96:'Hafta sonu',127:'Her gün'}
const dayText=m=>groups[m]||weekdays.filter((_,i)=>m&(1<<i)).join(' · ')
let current='',stopCoach=()=>{},draft=null,alarms=[],pending=false,preview=0,remember=''
const originalKind=Number(ls.kind||0),originalGoal=Number(ls.goal||3)
function normalize(a){return a.kind===-1?{...a,kind:originalKind,goal:originalGoal}:a}
function fresh(){
 return {id:Date.now().toString(36),clock:ls.time||'07:30',enabled:true,days:0,kind:originalKind,goal:originalGoal,tone:'',title:''}
}
function button(parent,title,action,cls=''){
 const b=document.createElement('button');b.textContent=title;b.className=cls;b.onclick=action;parent.appendChild(b);return b
}
function refresh(){
 if(!phone)return
 remember=phone.alarms()
 alarms=JSON.parse(remember).map(normalize).sort((a,b)=>a.clock.localeCompare(b.clock))
 $('rows').replaceChildren()
 for(const a of alarms){
  const card=document.createElement('article');card.className=a.enabled?'':'off'
  const info=button(card,'',()=>edit(a),'details')
  for(const [tag,txt] of [['strong',a.clock],['span',dayText(a.days)],['em',(names[a.kind]||'Rastgele')+' × '+a.goal+'  ·  ♫ '+(a.title||'WakeFit')]]){
    let el=document.createElement(tag);el.textContent=txt;info.appendChild(el)
  }
  const sw=button(card,'',()=>saveAlarm({...a,enabled:!a.enabled}),'toggle'+(a.enabled?' on':''))
  sw.setAttribute('role','switch');sw.setAttribute('aria-checked',String(a.enabled));sw.setAttribute('aria-label',a.clock+' alarmı')
  $('rows').appendChild(card)
 }
 $('up').textContent=alarms.some(a=>a.enabled)?'SIRADAKİ ALARM':'WAKEFIT'
 $('history').innerText=history.length?'SON GÖREVLER\n'+history.slice(0,4).join('\n'):''
 $('full').hidden=phone.full()
 remaining()
}
function remaining(){
 const a=alarms.filter(a=>a.enabled).sort((a,b)=>a.next-b.next)[0]
 $('nextClock').classList.toggle('empty',!a);$('nextClock').textContent=a?a.clock:'Günaydın'
 if(!a){$('until').textContent=alarms.length?'Açık alarm yok':'İlk alarmını ekleyerek başla';return}
 const t=Math.max(0,Math.ceil((a.next-Date.now())/60000))
 $('until').textContent=new Date(a.next).toLocaleDateString('tr-TR',{weekday:'long'})+' · '+(t>=1440?Math.floor(t/1440)+' gün ':'')+(t>=60?Math.floor(t%1440/60)+' sa ':'')+t%60+' dk sonra'
}
function stopPreview(){
 clearTimeout(preview);preview=0;$('listen').textContent='▷ Dinle';phone?.sample('stop')
}
function home(msg=''){
 stopPreview();draft=null;$('edit').hidden=true;$('list').hidden=false;$('note').textContent=msg
 screen('home');refresh();phone?.clean('')
}
function edit(a,practice=false){
 draft={...(a||fresh()),practice}
 $('note').textContent='';$('msg').textContent=''
 $('list').hidden=true;$('edit').hidden=false
 $('editLabel').textContent=practice?'Hareketleri dene':a?'Alarmı düzenle':'Yeni alarm'
 $('schedule').hidden=$('arm').hidden=$('topSave').hidden=practice
 $('editTop').hidden=!phone;$('remove').hidden=!a||practice
 $('time').value=draft.clock;$('time').disabled=practice
 $('edit').querySelector('.hero').hidden=practice
 k=draft.kind;goal=draft.goal;render();scrollTo(0,0)
}
function render(){
 if(!draft)return
 $('clock').textContent=draft.clock
 $('when').textContent='Değiştirmek için saate dokun'
 $('repeat').textContent=dayText(draft.days)
 $('days').replaceChildren();$('presets').replaceChildren()
 weekdays.forEach((n,i)=>{
  const b=button($('days'),n,()=>{draft.days^=1<<i;render()},draft.days&(1<<i)?'active':'')
  b.setAttribute('aria-pressed',String(!!b.className))
 })
 for(const [m,n] of Object.entries(groups))button($('presets'),n,()=>{draft.days=+m;render()},draft.days===+m?'active':'')
 $('song').textContent=pending?'Müzik yükleniyor…':draft.title||'WakeFit  ·  Müzik seç ›'
 $('default').hidden=!draft.tone
 for(let id of ['arm','topSave','pick','listen','test','default'])$(id).disabled=pending
 $('num').textContent=goal;$('tip').textContent=k===4?'Görev başlarken dört hareketten biri seçilir.':guide[k]
 $('shuffle').className=k===4?'active':''
 $('choices').innerHTML=names.map((n,i)=>'<button class="'+(i===k?'active':'')+'"><svg viewBox="0 0 32 40" stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round"><circle cx="16" cy="7" r="4"/><path d="'+paths[i]+'"/></svg>'+n+'</button>').join('')
 Array.from($('choices').children).forEach((b,i)=>b.onclick=()=>{k=i;render()})
}
function saveAlarm(a){
 stopPreview()
 const error=phone.saveAlarm(JSON.stringify(a))
 if(error){$(draft?'msg':'note').textContent=error;return}
 if(a.clock)ls.time=a.clock
 home(a.remove?'Alarm silindi.':a.enabled?'Alarm kuruldu.':'Alarm kapalı.')
}
$('add').onclick=()=>edit()
$('quick').onclick=()=>edit(null,true)
$('cancel').onclick=()=>home()
$('time').onclick=()=>{try{$('time').showPicker()}catch{}}
$('time').onchange=()=>{draft.clock=$('time').value||draft.clock;$('time').value=draft.clock;render()}
$('shuffle').onclick=()=>{k=4;render()}
for(const [id,d] of [['minus',-1],['plus',1]])$(id).onclick=()=>{goal=Math.min(20,Math.max(1,goal+d));render()}
$('settings').onclick=()=>phone.settings('app')
$('full').onclick=()=>phone.settings('full')
$('arm').onclick=$('topSave').onclick=()=>saveAlarm({...draft,kind:k,goal})
$('remove').onclick=()=>{$('removeName').textContent=draft.clock+' · '+dayText(draft.days);$('confirm').showModal()}
$('no').onclick=()=>$('confirm').close()
$('yes').onclick=()=>{$('confirm').close();saveAlarm({id:draft.id,remove:true})}
$('pick').onclick=()=>{stopPreview();$('soundMenu').showModal()}
$('dismissSound').onclick=()=>$('soundMenu').close()
for(const id of ['musicFile','systemTone'])$(id).onclick=()=>{
 $('soundMenu').close();$('msg').textContent='';pending=true;phone.selectMusic(id==='systemTone');render()
}
$('default').onclick=()=>{stopPreview();draft.tone='';draft.title='';render()}
$('listen').onclick=()=>{
 if(preview){stopPreview();return}
 phone.sample(draft.tone||'');$('listen').textContent='■ Durdur';preview=setTimeout(stopPreview,8000)
}
$('demo').onclick=()=>$('demo').classList.toggle('big')
$('pair').hidden=!phone
if(phone)home();else edit(null,true)
$('pair').onclick=()=>{$('host').value=host;$('pin').value=pin;$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close()
$('unlink').onclick=()=>{ls.host=host='';ls.pin=pin='';$('pair').textContent='▣ Dizüstü';$('dialog').close()}
$('save').onclick=()=>{ls.host=host=$('host').value.trim();ls.pin=pin=$('pin').value.trim();$('dialog').close();send({status:'ready'})}
function send(data){
 if(phone&&host){const ok=phone.send(host,pin,JSON.stringify(data));$('pair').textContent=ok?'● Bağlı':'○ Bağlanıyor'}
}
const low=document.createElement('canvas');low.width=80;low.height=60
const cx=low.getContext('2d',{willReadFrequently:true}),mx=$('mask').getContext('2d'),sx=$('skeleton').getContext('2d')
function draw(p,w,h){
 let c=sx.canvas;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 sx.clearRect(0,0,w,h);sx.strokeStyle='#c6fa5a';sx.lineWidth=Math.max(3,w/155)
 for(let [i,j] of links){
  let a=p[i],b=p[j];if(!a||a.visibility<.5||b.visibility<.5)continue
  sx.beginPath();sx.moveTo(a.x*w,a.y*h);sx.lineTo(b.x*w,b.y*h);sx.stroke()
  for(let q of [a,b]){sx.fillStyle='#fff';sx.beginPath();sx.arc(q.x*w,q.y*h,sx.lineWidth*1.4,0,7);sx.fill()}
 }
}
function frame(id){
 if(id!==session||!active)return
 let t=performance.now(),w=vid.videoWidth,h=vid.videoHeight
 if(vid.readyState<2||!w||t-latest<66){requestAnimationFrame(()=>frame(id));return}
 latest=t
 try{
  cx.drawImage(vid,0,0,80,60)
  const img=cx.getImageData(0,0,80,60),{gray,mask,motion,light}=diff(img.data,prev);prev=gray
  for(let i=0;i<mask.length;i++)img.data.fill(mask[i],i*4,i*4+3)
  mx.putImageData(img,0,0)
  const p=model.detectForVideo(vid,t).landmarks[0]||[];draw(p,w,h)
  if(counter.step(p,t,w,h,motion)){reps++;update();tone.volume=.28*(1-reps/goal)}
  $('cue').textContent=light<30?'Ortam çok karanlık':counter.label
  $('stats').textContent='Hareket %'+Math.round(motion*100)+'  '+counter.value
  if(t-lastSend>190||reps===goal){
   lastSend=t
   send({status:reps===goal?'done':'live',kind,reps,goal,angle:counter.value,ratio:w/h,points:p.map(q=>[q.x,q.y,q.visibility]),mask:btoa(String.fromCharCode(...mask))})
  }
  if(reps===goal){finish(true);return}
  requestAnimationFrame(()=>frame(id))
 }catch(e){failure(e)}
}
function failure(e){$('cue').textContent='Kamera veya model açılamadı';$('help').textContent='Kamera iznini ve Android System WebView güncellemesini kontrol et. '+e.message;$('retry').hidden=false}
async function camera(){
 let id=++session;release();$('retry').hidden=true;$('help').textContent=guide[kind];$('cue').textContent='Kamera hazırlanıyor…'
 try{
  if(phone&&!phone.allowed()){phone.camera();throw Error('İzin verdikten sonra yeniden aç.')}
  let src=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
  if(id!==session){src.getTracks().forEach(x=>x.stop());return}
  stream=src;vid.srcObject=src;await vid.play()
  if(!model){
   const {PoseLandmarker,FilesetResolver}=await import('./vision_bundle.mjs')
   const wasm=await FilesetResolver.forVisionTasks(location.origin+'/wasm')
   model=await PoseLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:location.origin+'/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1})
  }
  if(id===session)frame(id)
 }catch(e){if(id===session)failure(e)}
}
function release(){stream?.getTracks().forEach(x=>x.stop());vid.srcObject=null;prev=null}
function update(){$('count').textContent=reps+' / '+goal;$('bar').max=goal;$('bar').value=reps}
function begin(alarm,task=null){
 stopPreview();stopCoach();$('confirm').close();$('soundMenu').close()
 if(task){let a=normalize(task);goal=a.goal;k=a.kind;draft=null;pending=false}
 $('demo').classList.remove('big')
 $('dialog').close();real=alarm;active=true;kind=k===4?Math.floor(Math.random()*4):k;start=Date.now()
 counter=new Counter(kind);reps=0;update();screen('live');$('title').textContent=names[kind]
 stopCoach=coach($('coach'),kind,$('phase'))
 phone?.awake(true)
 tone.pause()
 if(!real){
  if(phone)phone.demoSound(draft?.tone||'')
  else{tone.volume=.28;tone.currentTime=0;tone.play().catch(()=>{})}
 }
 camera()
}
function finish(ok){
 stopCoach();session++;release();tone.pause();stopPreview();active=false
 const wasReal=real
 if(real){
  if(ok)phone.complete()
  else phone.stop()
 }
 phone?.awake(false);real=false
 if(wasReal)home()
 $('msg').textContent=''
 if(ok){
  const s=names[kind]+' · '+reps+' tekrar · '+Math.round((Date.now()-start)/1000)+' sn'
  history.unshift(new Date().toLocaleDateString('tr-TR')+' · '+s);ls.hist=JSON.stringify(history.slice(0,10))
  $('summary').textContent=s;screen('done')
 }else{send({status:'stop'});screen('home')}
 render()
}
$('test').onclick=()=>begin(false);$('retry').onclick=camera;$('back').onclick=()=>{if(phone&&!draft)home();else screen('home')}
let tick=0
setInterval(()=>{
 if(phone){
  if(pending){
   let result=phone.selection()
   if(result&&result!=='wait'){
    pending=false
    if(result==='error')$('msg').textContent='Bu ses açılamadı. En fazla 50 MB boyutunda bir ses dosyası seç.'
    else if(result!=='cancel'&&draft){Object.assign(draft,JSON.parse(result));phone.clean(draft.tone)}
    render()
   }
  }
  const task=phone.task()
  if(task&&phone.ringing()&&task!==current){current=task;begin(true,JSON.parse(task))}
  if(!phone.ringing()){current='';if(real){real=false;finish(false);home()}}
  if(!active&&++tick%5===0){
   send({status:'ready'})
   if(!draft&&phone.alarms()!==remember)refresh()
  }
 }
 if(!active&&!draft)remaining()
},350)
$('end').onclick=()=>finish(false)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&active){session++;release();counter.reset()}
 if(!document.hidden&&active&&(!real||phone.ringing())){
  if(!real)phone?.demoSound(draft?.tone||'')
  camera()
 }
 if(!document.hidden&&!active){if(draft)render();else refresh()}
})
