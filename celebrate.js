/* Sightline: fireworks celebration for perfect scores.
   window.sightlineCelebrate(title, message) shows a popup over bursting fireworks.
   Click, press a key, or wait to close. Reduced-motion users get the popup without the animation. */
(function(){
const COLORS=["#F2C94C","#E8664F","#5CC9A2","#7FA6FF","#C084FC","#FF9F43","#FFFFFF"];
let active=null;
function celebrate(title,message){
  if(active)active.close();
  const reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wrap=document.createElement("div");wrap.className="celebrate";wrap.setAttribute("role","dialog");wrap.setAttribute("aria-modal","true");wrap.setAttribute("aria-labelledby","celebrateTitle");
  const cv=document.createElement("canvas");cv.className="celebrate-canvas";cv.setAttribute("aria-hidden","true");
  const card=document.createElement("div");card.className="celebrate-card";
  const h=document.createElement("h2");h.id="celebrateTitle";h.textContent=title||"Perfect score!";
  const p=document.createElement("p");p.textContent=message||"Every answer correct.";
  const star=document.createElement("div");star.className="celebrate-star";star.textContent="★";star.setAttribute("aria-hidden","true");
  const btn=document.createElement("button");btn.className="go";btn.textContent="Keep going";
  card.append(star,h,p,btn);wrap.append(cv,card);document.body.appendChild(wrap);
  const prevFocus=document.activeElement;btn.focus();
  const ctx=cv.getContext("2d"),dpr=Math.min(2,window.devicePixelRatio||1);let W=0,H=0;
  const size=()=>{W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+"px";cv.style.height=H+"px";ctx.setTransform(dpr,0,0,dpr,0,0)};size();
  const parts=[],rockets=[];let raf=0,t0=performance.now(),last=t0,launched=0;
  function burst(x,y){const col=COLORS[Math.floor(Math.random()*COLORS.length)],col2=COLORS[Math.floor(Math.random()*COLORS.length)],n=70+Math.floor(Math.random()*40);
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,sp=1.5+Math.random()*4.5;parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:.008+Math.random()*.012,col:Math.random()<.7?col:col2,r:1.4+Math.random()*1.8})}}
  function launch(){rockets.push({x:W*(.15+Math.random()*.7),y:H,vy:-(9+Math.random()*4),ty:H*(.15+Math.random()*.35)});launched++}
  function step(now){const dt=Math.min(3,(now-last)/16.7);last=now;
    ctx.fillStyle="rgba(10,14,26,0.22)";ctx.fillRect(0,0,W,H);
    if(now-t0<3200&&Math.random()<.06*dt+(launched<3?.2:0))launch();
    for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.y+=r.vy*dt;r.vy+=.12*dt;ctx.fillStyle="#FFF3C4";ctx.beginPath();ctx.arc(r.x,r.y,2.2,0,7);ctx.fill();
      if(r.y<=r.ty||r.vy>=0){burst(r.x,r.y);rockets.splice(i,1)}}
    for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=.05*dt;q.vx*=.985;q.vy*=.985;q.life-=q.decay*dt;
      if(q.life<=0){parts.splice(i,1);continue}ctx.globalAlpha=Math.max(0,q.life);ctx.fillStyle=q.col;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,7);ctx.fill()}
    ctx.globalAlpha=1;
    if(now-t0<6000||parts.length||rockets.length)raf=requestAnimationFrame(step);}
  if(!reduce){burst(W*.3,H*.3);burst(W*.7,H*.28);raf=requestAnimationFrame(step)}else{ctx.fillStyle="rgba(10,14,26,.55)";ctx.fillRect(0,0,W,H)}
  const close=()=>{cancelAnimationFrame(raf);window.removeEventListener("resize",size);document.removeEventListener("keydown",key);wrap.remove();active=null;if(prevFocus&&prevFocus.focus)try{prevFocus.focus()}catch(e){}};
  const key=e=>{if(e.key==="Escape"||e.key==="Enter"||e.key===" "){e.preventDefault();close()}};
  btn.addEventListener("click",close);wrap.addEventListener("click",e=>{if(e.target===wrap||e.target===cv)close()});
  document.addEventListener("keydown",key);window.addEventListener("resize",size);
  const timer=setTimeout(()=>{if(active===handle)close()},9000);
  const handle={close(){clearTimeout(timer);close()}};active=handle;
}
window.sightlineCelebrate=celebrate;
})();
