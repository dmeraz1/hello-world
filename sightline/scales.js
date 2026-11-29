/* Sightline: clarinet full-range major scales in sixteenth notes.
   One continuous run (lowest tonic up to the top, down to low E, back to the tonic), two full
   measures per line, so the whole ascent always reads on the first line.
   Written pitch for B♭ clarinet; playback sounds at concert pitch (a whole step lower). */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const NS="http://www.w3.org/2000/svg";
const LET="CDEFGAB",PC=[0,2,4,5,7,9,11];
const SHARP_ORDER="FCGDAEB",FLAT_ORDER="BEADGCF";
const SHARP_STEPS=[8,5,9,6,3,7,4],FLAT_STEPS=[4,7,3,6,2,5,1];
function keyMap(f){const m={};if(f>0)for(let i=0;i<f;i++)m[SHARP_ORDER[i]]=1;if(f<0)for(let i=0;i<-f;i++)m[FLAT_ORDER[i]]=-1;return m}
const tonicLetter=f=>"CGDAEBF"[((f%7)+7)%7];
const accTxt=a=>a===1?"♯":a===-1?"♭":"";
const keyName=f=>{const l=tonicLetter(f);return l+accTxt(keyMap(f)[l]||0)};
const norm=f=>f>6?f-12:f<-6?f+12:f;
const ORDER=[-2,-3,-1,-4,0,-5,1,-6,2,5,3,4]; // concert keys, in the order most bands learn them
const LOW=52; // written E3, the clarinet's lowest note
const TOPS={g6:91,c7:96};
let st={concert:-2,top:"g6",names:false};

function noteAt(step,km){const dia=step+30,L=LET[((dia%7)+7)%7],oct=Math.floor(dia/7),alt=km[L]||0;
  return {step,L,alt,oct,midi:12*(oct+1)+PC[LET.indexOf(L)]+alt}}
function buildScale(f){
  const km=keyMap(f),all=[];
  for(let s=-8;s<=20;s++){const n=noteAt(s,km);if(n.midi>=LOW&&n.midi<=TOPS[st.top])all.push(n)}
  const ti=all.findIndex(n=>n.L===tonicLetter(f)),top=all.length-1;
  // one continuous run of sixteenths: up to the top, down to low E, back up to the tonic
  const seq=all.slice(ti).concat(all.slice(0,top).reverse(),all.slice(1,ti+1));
  const flat=[];let pos=0;
  seq.forEach((n,i)=>{let tok="s",len=1;if(i===seq.length-1){const r=4-(pos%4);tok={1:"s",2:"e",3:"de",4:"q"}[r];len=r}
    flat.push(Object.assign({tok,pos,len,idx:i,g:pos,turn:i===top-ti?"top":i===top-ti+top?"low":""},n));pos+=len});
  const rests=[];while(pos%16){const len=pos%8===0&&16-(pos%16)>=8?8:4;rests.push({tok:len===8?"hr":"qr",pos});pos+=len}
  // two full measures per line
  const segs=[];let offset=0;
  for(let start=0;start<pos;start+=32){const end=Math.min(pos,start+32);
    segs.push({label:"",offset:start,measures:(end-start)/16,
      notes:flat.filter(n=>n.pos>=start&&n.pos<end).map(n=>Object.assign({},n,{pos:n.pos-start})),
      rests:rests.filter(r=>r.pos>=start&&r.pos<end).map(r=>Object.assign({},r,{pos:r.pos-start}))})}
  offset=pos;
  return {segs,notes:segs.flatMap(s=>s.notes),total:offset,f,all};
}

/* ---------- engraving: one line per direction ---------- */
function el(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function draw(sc){
  const wrap=$("#scaleWrap"),W=Math.max(760,wrap.clientWidth-12),n=Math.abs(sc.f),keyW=n*10;
  const sysH=st.names?200:182,top=86,lines=sc.segs.length;
  const svg=$("#scaleSvg");svg.innerHTML="";svg.setAttribute("viewBox",`0 0 ${W} ${lines*sysH+34}`);svg.setAttribute("width",W);svg.setAttribute("height",lines*sysH+34);
  let mNum=1;
  sc.segs.forEach((seg,S)=>{
    const y0=S*sysH+top,yOf=s=>y0+40-s*5,first=S===0;
    const left=44+keyW+(first?26:6),mw=(W-left-8)/2,right=left+mw*seg.measures;
    for(let i=0;i<5;i++)el("line",{class:"sl",x1:4,x2:right,y1:y0+i*10,y2:y0+i*10},svg);
    el("line",{class:"bar",x1:4,x2:4,y1:y0,y2:y0+40},svg);
    const c=el("text",{class:"clef",x:7,y:y0+33},svg);c.textContent="𝄞";
    const steps=sc.f>0?SHARP_STEPS:FLAT_STEPS;
    for(let k=0;k<n;k++){const t=el("text",{class:"acc",x:40+k*10,y:yOf(steps[k])+(sc.f>0?5:3)},svg);t.textContent=sc.f>0?"♯":"♭"}
    if(first)for(const yy of [y0+19,y0+39]){const t=el("text",{class:"tsig",x:46+keyW,y:yy},svg);t.textContent="4"}
    for(let m=0;m<seg.measures;m++){const x=left+mw*(m+1),lastM=S===lines-1&&m===seg.measures-1;
      el("line",{class:"bar"+(lastM?" end":""),x1:x,x2:x,y1:y0,y2:y0+40},svg);if(lastM)el("line",{class:"bar",x1:x-6,x2:x-6,y1:y0,y2:y0+40},svg);
      const mn=el("text",{class:"mnum",x:left+mw*m+2,y:y0-40},svg);mn.textContent=mNum++}
    const unit=(mw-16)/16,xOf=pos=>left+mw*Math.floor(pos/16)+10+(pos%16)*unit+unit*.4,xs={},ys={};
    seg.notes.forEach(nt=>{xs[nt.idx]=xOf(nt.pos);ys[nt.idx]=yOf(nt.step)});
    seg.rests.forEach(r=>{const x=xOf(r.pos)+4;
      if(r.tok==="hr")el("rect",{class:"rblock",x:x-6,y:y0+15,width:12,height:5},svg);
      else el("path",{class:"rest",d:`M${x-2} ${y0+8} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},svg)});
    const groups={};seg.notes.forEach(nt=>{const k=Math.floor(nt.pos/4);(groups[k]=groups[k]||[]).push(nt)});
    Object.values(groups).forEach(g=>{
      const avg=g.reduce((a,nt)=>a+nt.step,0)/g.length,up=avg<4,sx=nt=>xs[nt.idx]+(up?5.4:-5.4);
      const beamY=up?Math.min(...g.map(nt=>ys[nt.idx]))-30:Math.max(...g.map(nt=>ys[nt.idx]))+30;
      g.forEach(nt=>{const x=xs[nt.idx],y=ys[nt.idx],gN=el("g",{class:"snote",id:"sn"+nt.idx},svg);
        for(let s=-2;s>=nt.step;s-=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(s),y2:yOf(s)},gN);
        for(let s=10;s<=nt.step;s+=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(s),y2:yOf(s)},gN);
        el("ellipse",{class:"head",cx:x,cy:y,rx:5.6,ry:4.1,transform:`rotate(-20 ${x} ${y})`},gN);
        if(nt.tok==="de")el("circle",{class:"dot",cx:x+9,cy:y-(nt.step%2===0?2.5:0),r:1.8},gN);
        const single=g.length===1;
        el("line",{class:"stem",x1:sx(nt),x2:sx(nt),y1:y,y2:single?(up?y-30:y+30):beamY},gN);
        if(single&&nt.tok!=="q"){const d=up?1:-1,ye=up?y-30:y+30;el("path",{class:"flag",d:`M${sx(nt)} ${ye} c1 ${6*d} 9 ${8*d} 7 ${17*d}`},gN);
          if(nt.tok==="s")el("path",{class:"flag",d:`M${sx(nt)} ${ye+7*d} c1 ${6*d} 9 ${8*d} 7 ${17*d}`},gN)}
        if(st.names){const t=el("text",{class:"sname",x,y:y0+116,"text-anchor":"middle"},gN);t.textContent=nt.L+accTxt(nt.alt)}
        if(nt.turn==="top"){const t=el("text",{class:"seglabel",x,y:Math.min(y-14,y0-46),"text-anchor":"middle"},gN);t.textContent="top"}
        if(nt.turn==="low"){const t=el("text",{class:"seglabel",x,y:Math.max(y+46,y0+104),"text-anchor":"middle"},gN);t.textContent="low "+nt.L+accTxt(nt.alt)}
      });
      if(g.length>1){const x0=sx(g[0]),x1=sx(g[g.length-1]),th=4.2,y1=up?beamY:beamY-th,d=up?1:-1;
        el("rect",{class:"beam",x:x0-.6,y:y1,width:x1-x0+1.2,height:th},svg);
        for(let k=0;k<g.length;k++){if(g[k].tok!=="s")continue;
          if(g[k+1]&&g[k+1].tok==="s")el("rect",{class:"beam",x:sx(g[k])-.6,y:y1+6.5*d,width:sx(g[k+1])-sx(g[k])+1.2,height:th},svg);
          else if(!(g[k-1]&&g[k-1].tok==="s")){const a=k===0?sx(g[k])-.6:sx(g[k])-7;el("rect",{class:"beam",x:a,y:y1+6.5*d,width:7.6,height:th},svg)}}}
    });
  });
}

function render(){
  const wf=norm(st.concert+2),sc=buildScale(wf);st.sc=sc;
  draw(sc);
  const lowN=sc.all[0],topN=sc.all[sc.all.length-1],nm=n=>n.L+accTxt(n.alt)+n.oct;
  $("#scaleTitle").textContent=`Concert ${keyName(st.concert)} major: clarinet ${keyName(wf)} major`;
  $("#scaleSig").textContent=wf===0?"No sharps or flats":`${Math.abs(wf)} ${wf>0?"sharp":"flat"}${Math.abs(wf)>1?"s":""}: `+(wf>0?SHARP_ORDER.slice(0,wf).split("").map(l=>l+"♯"):FLAT_ORDER.slice(0,-wf).split("").map(l=>l+"♭")).join(" ");
  $("#scaleRange").textContent=`${nm(lowN)} to ${nm(topN)} (written) · ${sc.notes.length} notes`;
  $$(".kbtn").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.f===st.concert));
}

/* ---------- playback at concert pitch ---------- */
let ctx=null,raf=0,sched=null;
function play(){
  if(sched){stopPlay();return}
  try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const bpm=+$("#bpm").value,six=60/bpm/4,t0=ctx.currentTime+.15;
  sched=st.sc.notes.map(nt=>{const t=t0+nt.g*six,dur=nt.len*six,o=ctx.createOscillator(),g=ctx.createGain();
    o.type="triangle";o.frequency.value=440*Math.pow(2,(nt.midi-2-69)/12);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.28,t+.012);g.gain.setValueAtTime(.28,t+dur*.75);g.gain.exponentialRampToValueAtTime(.0001,t+dur*.98);
    o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+dur);return {nt,t,dur}});
  $("#playScale").textContent="■ Stop";
  const tick=()=>{if(!sched)return;const now=ctx.currentTime;let cur=null;for(const s of sched)if(s.t<=now&&now<s.t+s.dur+.05)cur=s;
    $$(".snote.lit").forEach(e=>e.classList.remove("lit"));if(cur){const e=$("#sn"+cur.nt.idx);if(e)e.classList.add("lit")}
    const end=sched[sched.length-1];if(now>end.t+end.dur+.1){stopPlay();return}raf=requestAnimationFrame(tick)};
  raf=requestAnimationFrame(tick);
}
function stopPlay(){sched=null;cancelAnimationFrame(raf);$$(".snote.lit").forEach(e=>e.classList.remove("lit"));$("#playScale").textContent="▶ Play";
  if(ctx){ctx.close();ctx=null}}

/* ---------- wiring ---------- */
const grid=$("#keyGrid");
ORDER.forEach(f=>{const b=document.createElement("button");b.className="kbtn";b.type="button";b.dataset.f=f;
  const wf=norm(f+2);b.innerHTML=`<b>${keyName(f)}</b><small>clarinet ${keyName(wf)}</small>`;
  b.setAttribute("aria-label",`Concert ${keyName(f)} major, clarinet ${keyName(wf)} major`);grid.appendChild(b)});
grid.addEventListener("click",e=>{const b=e.target.closest(".kbtn");if(!b)return;stopPlay();st.concert=+b.dataset.f;render()});
$("#range").addEventListener("change",e=>{stopPlay();st.top=e.target.value;render()});
$("#names").addEventListener("change",e=>{st.names=e.target.checked;render()});
$("#bpm").addEventListener("input",e=>$("#bpmOut").textContent="♩ = "+e.target.value);
$("#playScale").addEventListener("click",play);
$("#printScale").addEventListener("click",()=>window.sightlinePrint([$("#scaleSheet")],"Sightline - "+$("#scaleTitle").textContent.replace(/[♭]/g,"-flat").replace(/[♯]/g,"-sharp"),"",t=>{$("#printMsg").textContent=t}));
let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(render,150)});
render();
})();
