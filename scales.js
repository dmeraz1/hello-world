/* Sightline: major scales for every wind band instrument, in sixteenth notes.
   Two kinds:
   - Octave scales: lowest tonic up through whole octaves to the highest tonic that fits, then back down.
   - Full range: lowest tonic up to the top of the range, down to the lowest note, back to the tonic.
   Ranges are written pitch and meant to be comfortable for a typical high school player.
   Two full measures per line; playback sounds at concert pitch. */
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

/* semi = semitones the written note sits above concert pitch; low/high = written MIDI range */
const INSTR=[
 {id:"fl",name:"Flute",semi:0,clef:"treble",low:60,high:96},
 {id:"ob",name:"Oboe",semi:0,clef:"treble",low:58,high:88},
 {id:"bsn",name:"Bassoon",semi:0,clef:"bass",low:34,high:62},
 {id:"cl",name:"B♭ clarinet",semi:2,clef:"treble",low:52,high:91},
 {id:"bcl",name:"B♭ bass clarinet",semi:14,clef:"treble",low:52,high:84},
 {id:"asx",name:"E♭ alto sax",semi:9,clef:"treble",low:58,high:89},
 {id:"tsx",name:"B♭ tenor sax",semi:14,clef:"treble",low:58,high:89},
 {id:"bsx",name:"E♭ baritone sax",semi:21,clef:"treble",low:57,high:89},
 {id:"tpt",name:"B♭ trumpet",semi:2,clef:"treble",low:54,high:84},
 {id:"hn",name:"F horn",semi:7,clef:"treble",low:55,high:79},
 {id:"tbn",name:"Trombone",semi:0,clef:"bass",low:40,high:70},
 {id:"euph",name:"Euphonium (bass clef)",semi:0,clef:"bass",low:40,high:70},
 {id:"tba",name:"Tuba",semi:0,clef:"bass",low:29,high:58}
];
const INST=id=>INSTR.find(i=>i.id===id)||INSTR[3];
const fifthsShift=semi=>{const f=(((semi*7)%12)+12)%12;return f>6?f-12:f};
let st={concert:-2,inst:"cl",kind:"octave",names:false};
try{const v=localStorage.getItem("sightline-scale-inst");if(v&&INSTR.some(i=>i.id===v))st.inst=v;
  const k=localStorage.getItem("sightline-scale-kind");if(k==="octave"||k==="full")st.kind=k}catch(e){}

function noteAt(step,km){const dia=step+30,L=LET[((dia%7)+7)%7],oct=Math.floor(dia/7),alt=km[L]||0;
  return {step,L,alt,oct,midi:12*(oct+1)+PC[LET.indexOf(L)]+alt}}
const midiName=m=>["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"][m%12]+(Math.floor(m/12)-1);
function buildScale(f,inst){
  const km=keyMap(f),all=[];
  for(let s=-32;s<=28;s++){const n=noteAt(s,km);if(n.midi>=inst.low&&n.midi<=inst.high)all.push(n)}
  const t=tonicLetter(f),ti=all.findIndex(n=>n.L===t),tl=all.map(n=>n.L).lastIndexOf(t),top=all.length-1;
  let seq,turns;
  if(st.kind==="octave"){const up=all.slice(ti,tl+1);seq=up.concat(up.slice(0,-1).reverse());turns={[up.length-1]:"top"}}
  else{seq=all.slice(ti).concat(all.slice(0,top).reverse(),all.slice(1,ti+1));turns={[top-ti]:"top",[top-ti+top]:"low"}}
  const flat=[];let pos=0;
  seq.forEach((n,i)=>{let tok="s",len=1;if(i===seq.length-1){const r=4-(pos%4);tok={1:"s",2:"e",3:"de",4:"q"}[r];len=r}
    flat.push(Object.assign({tok,pos,len,idx:i,g:pos,turn:turns[i]||""},n));pos+=len});
  const rests=[];while(pos%16){const len=pos%8===0&&16-(pos%16)>=8?8:4;rests.push({tok:len===8?"hr":"qr",pos});pos+=len}
  const segs=[];
  for(let start=0;start<pos;start+=32){const end=Math.min(pos,start+32);
    segs.push({measures:(end-start)/16,
      notes:flat.filter(n=>n.pos>=start&&n.pos<end).map(n=>Object.assign({},n,{pos:n.pos-start})),
      rests:rests.filter(r=>r.pos>=start&&r.pos<end).map(r=>Object.assign({},r,{pos:r.pos-start}))})}
  return {segs,notes:flat,total:pos,f,all,used:st.kind==="octave"?all.slice(ti,tl+1):all,octaves:Math.round((tl-ti)/7)};
}

/* ---------- engraving ---------- */
function el(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
// sharp, flat, or natural drawn as shapes, centered on y (the line or space it belongs to)
function drawAcc(parent,kind,x,y){
  const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.setAttribute("class","accp");
  const add=(tag,a)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const k in a)e.setAttribute(k,a[k]);g.appendChild(e)};
  if(kind===1){ // sharp: two upright strokes and two thick slanted bars centered on y
    add("line",{x1:x-2.6,x2:x-2.6,y1:y-9,y2:y+11,"stroke-width":1.4});add("line",{x1:x+2.6,x2:x+2.6,y1:y-11,y2:y+9,"stroke-width":1.4});
    add("path",{d:`M${x-5.5} ${y-2} L${x+5.5} ${y-5.5} L${x+5.5} ${y-2.5} L${x-5.5} ${y+1} Z`,stroke:"none"});
    add("path",{d:`M${x-5.5} ${y+5} L${x+5.5} ${y+1.5} L${x+5.5} ${y+4.5} L${x-5.5} ${y+8} Z`,stroke:"none"});
  }else if(kind===-1){ // flat: stem plus a round belly whose middle sits on y
    add("line",{x1:x-3.5,x2:x-3.5,y1:y-15,y2:y+5.5,"stroke-width":1.5});
    add("path",{d:`M${x-3.5} ${y+5.5} C${x+1} ${y+3} ${x+6} ${y} ${x+5} ${y-3} C${x+4} ${y-6} ${x} ${y-4.5} ${x-3.5} ${y-1} L${x-3.5} ${y+1.5} C${x-.5} ${y-2} ${x+2.5} ${y-3} ${x+2.5} ${y-1} C${x+2.5} ${y+1} ${x} ${y+3} ${x-3.5} ${y+5.5} Z`,stroke:"none"});
  }else{ // natural
    add("line",{x1:x-2.8,x2:x-2.8,y1:y-11,y2:y+5,"stroke-width":1.4});add("line",{x1:x+2.8,x2:x+2.8,y1:y-5,y2:y+11,"stroke-width":1.4});
    add("path",{d:`M${x-2.8} ${y-2} L${x+2.8} ${y-4} L${x+2.8} ${y-1.2} L${x-2.8} ${y+.8} Z`,stroke:"none"});
    add("path",{d:`M${x-2.8} ${y+4} L${x+2.8} ${y+2} L${x+2.8} ${y+4.8} L${x-2.8} ${y+6.8} Z`,stroke:"none"});
  }
  parent.appendChild(g);return g;
}
// bass (F) clef drawn as a shape: its round head and two dots surround the F line (second line from the top)
function drawBassClef(parent,x,y0){
  const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.setAttribute("class","clefp");
  const add=(tag,a)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const k in a)e.setAttribute(k,a[k]);g.appendChild(e)};
  const F=y0+10; // the F line
  add("path",{d:`M${x+3} ${F} C${x+3} ${F-9} ${x+11} ${F-12} ${x+17} ${F-10} C${x+26} ${F-7} ${x+27} ${F+4} ${x+21} ${F+12} C${x+16} ${F+19} ${x+8} ${F+24} ${x+2} ${F+27} L${x+1.5} ${F+25.5} C${x+7} ${F+21.5} ${x+13} ${F+16} ${x+16} ${F+9} C${x+19} ${F+2} ${x+17} ${F-7} ${x+11} ${F-7} C${x+8} ${F-7} ${x+6} ${F-5} ${x+6} ${F-3} Z`});
  add("circle",{cx:x+6.5,cy:F-.5,r:4});
  add("circle",{cx:x+30,cy:F-5,r:2});add("circle",{cx:x+30,cy:F+5,r:2});
  parent.appendChild(g);return g;
}
function draw(sc,inst){
  const wrap=$("#scaleWrap"),W=Math.max(760,wrap.clientWidth-12),n=Math.abs(sc.f),keyW=n*11,bass=inst.clef==="bass",OFF=bass?12:0,S=x=>x.step+OFF;
  const steps=sc.notes.map(S),lo=Math.min(...steps),hi=Math.max(...steps);
  const above=Math.max(0,(hi-8)*5)+44,below=Math.max(0,(0-lo)*5)+44; // room for ledger lines, stems, and markers
  const top=above+22,sysH=top+40+below+(st.names?18:0),lines=sc.segs.length;
  const svg=$("#scaleSvg");svg.innerHTML="";svg.setAttribute("viewBox",`0 0 ${W} ${lines*sysH+10}`);svg.setAttribute("width",W);svg.setAttribute("height",lines*sysH+10);
  let mNum=1;
  sc.segs.forEach((seg,L)=>{
    const y0=L*sysH+top,yOf=s=>y0+40-s*5,first=L===0;
    const left=50+keyW+(first?26:6),mw=(W-left-8)/2,right=left+mw*seg.measures;
    for(let i=0;i<5;i++)el("line",{class:"sl",x1:4,x2:right,y1:y0+i*10,y2:y0+i*10},svg);
    el("line",{class:"bar",x1:4,x2:4,y1:y0,y2:y0+40},svg);
    if(bass)drawBassClef(svg,8,y0);else{const c=el("text",{class:"clef",x:7,y:y0+33},svg);c.textContent="𝄞"}
    const ks=sc.f>0?SHARP_STEPS:FLAT_STEPS;
    for(let k=0;k<n;k++)drawAcc(svg,sc.f>0?1:-1,51+k*11,yOf(ks[k]-(bass?2:0)));
    if(first)for(const yy of [y0+19,y0+39]){const t=el("text",{class:"tsig",x:52+keyW,y:yy},svg);t.textContent="4"}
    for(let m=0;m<seg.measures;m++){const x=left+mw*(m+1),lastM=L===lines-1&&m===seg.measures-1;
      el("line",{class:"bar"+(lastM?" end":""),x1:x,x2:x,y1:y0,y2:y0+40},svg);if(lastM)el("line",{class:"bar",x1:x-6,x2:x-6,y1:y0,y2:y0+40},svg);
      const mn=el("text",{class:"mnum",x:left+mw*m+2,y:Math.min(y0-14,yOf(hi)-36)},svg);mn.textContent=mNum++}
    const unit=(mw-16)/16,xOf=pos=>left+mw*Math.floor(pos/16)+10+(pos%16)*unit+unit*.4,xs={},ys={};
    seg.notes.forEach(nt=>{xs[nt.idx]=xOf(nt.pos);ys[nt.idx]=yOf(S(nt))});
    seg.rests.forEach(r=>{const x=xOf(r.pos)+4;
      if(r.tok==="hr")el("rect",{class:"rblock",x:x-6,y:y0+15,width:12,height:5},svg);
      else el("path",{class:"rest",d:`M${x-2} ${y0+8} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},svg)});
    const groups={};seg.notes.forEach(nt=>{const k=Math.floor(nt.pos/4);(groups[k]=groups[k]||[]).push(nt)});
    Object.values(groups).forEach(g=>{
      const avg=g.reduce((a,nt)=>a+S(nt),0)/g.length,up=avg<4,sx=nt=>xs[nt.idx]+(up?5.4:-5.4);
      const beamY=up?Math.min(...g.map(nt=>ys[nt.idx]))-30:Math.max(...g.map(nt=>ys[nt.idx]))+30;
      g.forEach(nt=>{const x=xs[nt.idx],y=ys[nt.idx],ss=S(nt),gN=el("g",{class:"snote",id:"sn"+nt.idx},svg);
        for(let s=-2;s>=ss;s-=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(s),y2:yOf(s)},gN);
        for(let s=10;s<=ss;s+=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(s),y2:yOf(s)},gN);
        el("ellipse",{class:"head",cx:x,cy:y,rx:5.6,ry:4.1,transform:`rotate(-20 ${x} ${y})`},gN);
        if(nt.tok==="de")el("circle",{class:"dot",cx:x+9,cy:y-(ss%2===0?2.5:0),r:1.8},gN);
        const single=g.length===1;
        el("line",{class:"stem",x1:sx(nt),x2:sx(nt),y1:y,y2:single?(up?y-30:y+30):beamY},gN);
        if(single&&nt.tok!=="q"){const d=up?1:-1,ye=up?y-30:y+30;el("path",{class:"flag",d:`M${sx(nt)} ${ye} c1 ${6*d} 9 ${8*d} 7 ${17*d}`},gN);
          if(nt.tok==="s")el("path",{class:"flag",d:`M${sx(nt)} ${ye+7*d} c1 ${6*d} 9 ${8*d} 7 ${17*d}`},gN)}
        if(st.names){const t=el("text",{class:"sname",x,y:y0+40+below+8,"text-anchor":"middle"},gN);t.textContent=nt.L+accTxt(nt.alt)}
        if(nt.turn==="top"){const t=el("text",{class:"seglabel",x,y:Math.min(y-14,(up?beamY:y)-12,y0-14),"text-anchor":"middle"},gN);t.textContent="top"}
        if(nt.turn==="low"){const t=el("text",{class:"seglabel",x,y:Math.max(y+18,(up?y:beamY)+16,y0+56),"text-anchor":"middle"},gN);t.textContent="low "+nt.L+accTxt(nt.alt)}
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
  const inst=INST(st.inst),wf=norm(st.concert+fifthsShift(inst.semi)),sc=buildScale(wf,inst);st.sc=sc;
  draw(sc,inst);
  const u=sc.used,nm=n=>n.L+accTxt(n.alt)+n.oct,short=inst.name.replace(/ \(.*\)/,"");
  $("#scaleTitle").textContent=inst.semi?`Concert ${keyName(st.concert)} major: ${short} ${keyName(wf)} major`:`${keyName(wf)} major: ${short}`;
  $("#scaleSig").textContent=wf===0?"No sharps or flats":`${Math.abs(wf)} ${wf>0?"sharp":"flat"}${Math.abs(wf)>1?"s":""}: `+(wf>0?SHARP_ORDER.slice(0,wf).split("").map(l=>l+"♯"):FLAT_ORDER.slice(0,-wf).split("").map(l=>l+"♭")).join(" ");
  $("#scaleRange").textContent=(st.kind==="octave"?`${sc.octaves} octave${sc.octaves>1?"s":""}: ${nm(u[0])} to ${nm(u[u.length-1])}`:`Full range: ${nm(u[0])} to ${nm(u[u.length-1])}`)+` (written) · ${sc.notes.length} notes`;
  $("#instRange").textContent=`${short} range used here: ${midiName(inst.low)} to ${midiName(inst.high)} (written)`;
  $$(".kbtn").forEach(b=>{b.setAttribute("aria-pressed",+b.dataset.f===st.concert);const wf2=norm(+b.dataset.f+fifthsShift(inst.semi));
    b.querySelector("small").textContent=inst.semi?`${short.split(" ").pop()} ${keyName(wf2)}`:"";b.setAttribute("aria-label",`Concert ${keyName(+b.dataset.f)} major`+(inst.semi?`, ${short} ${keyName(wf2)} major`:""))});
  $$(".kindbtn").forEach(b=>b.setAttribute("aria-pressed",b.dataset.kind===st.kind));
}

/* ---------- playback at concert pitch ---------- */
let ctx=null,raf=0,sched=null;
function play(){
  if(sched){stopPlay();return}
  try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const bpm=+$("#bpm").value,six=60/bpm/4,t0=ctx.currentTime+.15,semi=INST(st.inst).semi;
  sched=st.sc.notes.map(nt=>{const t=t0+nt.g*six,dur=nt.len*six,o=ctx.createOscillator(),g=ctx.createGain();
    o.type="triangle";o.frequency.value=440*Math.pow(2,(nt.midi-semi-69)/12);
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
const is=$("#scaleInst");INSTR.forEach(i=>{const o=document.createElement("option");o.value=i.id;o.textContent=i.name;is.appendChild(o)});is.value=st.inst;
is.addEventListener("change",()=>{stopPlay();st.inst=is.value;try{localStorage.setItem("sightline-scale-inst",st.inst)}catch(e){}render()});
const grid=$("#keyGrid");
ORDER.forEach(f=>{const b=document.createElement("button");b.className="kbtn";b.type="button";b.dataset.f=f;b.innerHTML=`<b>${keyName(f)}</b><small></small>`;grid.appendChild(b)});
grid.addEventListener("click",e=>{const b=e.target.closest(".kbtn");if(!b)return;stopPlay();st.concert=+b.dataset.f;render()});
$$(".kindbtn").forEach(b=>b.addEventListener("click",()=>{stopPlay();st.kind=b.dataset.kind;try{localStorage.setItem("sightline-scale-kind",st.kind)}catch(e){}render()}));
$("#names").addEventListener("change",e=>{st.names=e.target.checked;render()});
$("#bpm").addEventListener("input",e=>$("#bpmOut").textContent="♩ = "+e.target.value);
$("#playScale").addEventListener("click",play);
$("#printScale").addEventListener("click",()=>window.sightlinePrint([$("#scaleSheet")],"Sightline - "+$("#scaleTitle").textContent.replace(/[♭]/g,"-flat").replace(/[♯]/g,"-sharp"),"",t=>{$("#printMsg").textContent=t}));
let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(render,150)});
render();
})();
