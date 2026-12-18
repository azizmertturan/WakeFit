// A small articulated figure. Leg lengths are fixed through the squat.
export function coach(canvas,kind,caption){
 const ctx=canvas.getContext('2d'),start=performance.now()
 let raf
 const lime='#c6fa5a',skin='#ffb384',shoe='#f6f7e8',shadow='#7c9a53'
 function frame(t){
  const r=(t-start)/3600%1, phase=Math.max(0,Math.min(1,(.4-Math.abs(r-.5))/.3))
  const u=(1-Math.cos(Math.PI*phase))/2
  ctx.setTransform(canvas.width/120,0,0,canvas.height/142,0,0)
  ctx.clearRect(0,0,120,142)
  function line(a,b,w,c){
   ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
  }
  function dot(p,size,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(...p,size,0,Math.PI*2);ctx.fill()}
  function end(p,l,a){return [p[0]+l*Math.sin(a),p[1]+l*Math.cos(a)]}
  function body(s,h,side){
   const top=[s[0]+(side?4*u:0),s[1]-13]
   line(h,s,side?15:21,lime);line(s,top,6,skin);dot(top,8,skin)
   line([top[0]-5,top[1]-5],[top[0]+4,top[1]-5],7,'#a693ee')
   dot([top[0]+(side?6:3),top[1]],1.2,'#171b21')
   if(!side)dot([top[0]-3,top[1]],1.2,'#171b21')
   line([s[0]-3,s[1]],[s[0]+3,s[1]],3,'#34432b')
  }
  ctx.fillStyle='#374047';ctx.beginPath();ctx.ellipse(60,132,46,4,0,0,Math.PI*2);ctx.fill()
  if(kind===1){
   let a=[58,126],k=end(a,27,Math.PI-.46*u),h=end(k,27,Math.PI+1.48*u),s=end(h,31,Math.PI-.63*u)
   line(a,k,9,'#9e91f1');line(k,h,12,'#c2baff');line(a,[68,127],7,shoe);body(s,h,true)
   let e=end(s,16,.18+1.33*u),hand=end(e,16,.35+1.25*u)
   line(s,e,7,shadow);line(e,hand,6,skin);dot(hand,4,skin)
  }else{
   let h=[60,73],s=[60,43]
   for(const sign of [-1,1]){
    let hip=[60+sign*6,73],spread=kind===3?.51*u:.05
    let knee=end(hip,26,sign*spread),ankle=end(knee,27,sign*spread)
    if(kind===2&&sign===1){knee=[66+14*u,99-31*u];ankle=[knee[0]-5*u,knee[1]+27]}
    line(hip,knee,11,sign===1?'#c2baff':'#9e91f1');line(knee,ankle,8,'#9e91f1')
    line(ankle,[ankle[0]+sign*7,ankle[1]+1],6,shoe)
   }
   body(s,h,false)
   for(const sign of [-1,1]){
    const base=[60+sign*10,43],angle=kind===2?.5:.22+u*(kind===0?2.64:2.25)
    const e=end(base,16,sign*angle),hand=end(e,17,sign*(angle+(kind===2?.99:.08)))
    line(base,e,8,lime);line(e,hand,6,skin);dot(hand,4,skin)
   }
  }
  caption.textContent=r<.1?'Başla':r<.6?['Yukarı','Çömel','Dizi çek','Açıl'][kind]:['İndir','Doğrul','İndir','Kapat'][kind]
  raf=requestAnimationFrame(frame)
 }
 frame(start)
 return ()=>cancelAnimationFrame(raf)
}
