/* Sightline: major scales.
   Pick a concert key and an instrument; shows the written scale for that instrument
   with its key signature, note names and scale degrees, and plays it at concert pitch. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const NS="http://www.w3.org/2000/svg";
const LET="CDEFGAB",PC=[0,2,4,5,7,9,11];
const SHARP_ORDER="FCGDAEB",FLAT_ORDER="BEADGCF";
const SHARP_STEPS=[8,5,9,6,3,7,4],FLAT_STEPS=[4,7,3,6,2,5,1];
function keyMap(f){const m={};if(f>0)for(let i=0;i<f;i++)m[SHARP_ORDER[i]]=1;if(f<0)for(let i=0;i<-f;i++)m[FLAT_ORDER[i]]=-1;return m}
const tonicLetter=f=>"CGDAEBF"[((f%7)+7)%7];
const accTxt=a=>a===1?"♯":a===-1?"♭":"";
const keyName=f=>{const l=tonicLetter(f),a=keyMap(f)[l]||0;return l+accTxt(a)};

/* instruments: how many fifths the written key is above concert, and semitones written→concert */
const INST=[
  {id:"c",name:"Concert pitch: flute, oboe, mallets, piano",shift:0,semi:0},
  {id:"bb",name:"B♭ instruments: clarinet, trumpet, tenor sax",shift:2,semi:-2},
  {id:"eb",name:"E♭ instruments: alto sax, bari sax",shift:3,semi:-9},
  {id:"f",name:"F instruments: French horn",shift:1,semi:-7}
];
const norm=f=>f>6?f-12:f<-6?f+12:f;
// band order: the keys most bands learn first, then the rest around the circle
const ORDER=[-2,-3,-1,-4,0,-5,1,6,2,5,3,4];

let st={concert:-2,inst:"c"};

function scale(f){ // written scale: 8 notes up from the tonic
  const km=keyMap(f),t=tonicLetter(f),li=LET.indexOf(t);let oct=4;const out=[];
  for(let i=0;i<8;i++){const L=LET[(li+i)%7];if(i>0&&(li+i)%7===0)oct++;
    const alt=km[L]||0;out.push({L,alt,oct,step:oct*7+LET.indexOf(L)-30,midi:12*(oct+1)+PC[LET.indexOf(L)]+alt})}
  return out;
}

function el(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function draw(f,notes){
  const svg=$("#scaleSvg");svg.innerHTML="";
  const W=640,H=170,y0=50,yOf=s=>y0+40-s*5,n=Math.abs(f),keyW=n*10,x0=58+keyW,span=W-x0-24;
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  for(let i=0;i<5;i++)el("line",{class:"sl",x1:6,x2:W-6,y1:y0+i*10,y2:y0+i*10},svg);
  el("line",{class:"bar",x1:6,x2:6,y1:y0,y2:y0+40},svg);el("line",{class:"bar end",x1:W-6,x2:W-6,y1:y0,y2:y0+40},svg);
  const c=el("text",{class:"clef",x:9,y:y0+33},svg);c.textContent="𝄞";
  const steps=f>0?SHARP_STEPS:FLAT_STEPS;
  for(let k=0;k<n;k++){const t=el("text",{class:"acc",x:44+k*10,y:yOf(steps[k])+(f>0?5:3)},svg);t.textContent=f>0?"♯":"♭"}
  notes.forEach((nt,i)=>{const x=x0+i*(span/7),y=yOf(nt.step);
    for(let s=-2;s>=nt.step;s-=2)el("line",{class:"ledger",x1:x-11,x2:x+11,y1:yOf(s),y2:yOf(s)},svg);
    for(let s=10;s<=nt.step;s+=2)el("line",{class:"ledger",x1:x-11,x2:x+11,y1:yOf(s),y2:yOf(s)},svg);
    const g=el("g",{class:"snote",id:"sn"+i},svg);
    el("ellipse",{class:"head hollow",cx:x,cy:y,rx:7,ry:4.8,transform:`rotate(-20 ${x} ${y})`},g);
    const nm=el("text",{class:"sname",x,y:H-28,"text-anchor":"middle"},g);nm.textContent=nt.L+accTxt(nt.alt);
    const dg=el("text",{class:"sdeg",x,y:H-10,"text-anchor":"middle"},g);dg.textContent=i+1;
  });
}

function render(){
  const inst=INST.find(i=>i.id===st.inst),wf=norm(st.concert+inst.shift),notes=scale(wf);
  draw(wf,notes);
  const km=keyMap(wf),accs=wf>0?SHARP_ORDER.slice(0,wf).split("").map(l=>l+"♯"):FLAT_ORDER.slice(0,-wf).split("").map(l=>l+"♭");
  $("#scaleTitle").textContent=inst.id==="c"?`Concert ${keyName(st.concert)} major`:`Concert ${keyName(st.concert)} major → your ${keyName(wf)} major scale`;
  $("#scaleNotes").textContent=notes.map(n=>n.L+accTxt(n.alt)).join(" – ");
  $("#scaleSig").textContent=wf===0?"No sharps or flats":`${Math.abs(wf)} ${wf>0?"sharp":"flat"}${Math.abs(wf)>1?"s":""}: ${accs.join(" ")}`;
  $("#scaleInst").textContent=inst.id==="c"?"Written and sounding pitch are the same.":`Written for ${inst.name.split(":")[0].replace(" instruments","")} instruments. It sounds as concert ${keyName(st.concert)}.`;
  $$(".kbtn").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.f===st.concert));
  st.notes=notes;st.semi=inst.semi;
}

/* ---------- playback (concert pitch) ---------- */
let ctx=null,playing=null;
function play(){
  if(playing){stopPlay();return}
  try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume()}catch(e){return}
  const bpm=+$("#bpm").value,spb=60/bpm,t0=ctx.currentTime+.1;
  const seq=st.notes.concat(st.notes.slice(0,7).reverse()).map((n,i)=>({midi:n.midi+st.semi,i:i<8?i:14-i}));
  seq.forEach((n,k)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=t0+k*spb;o.type="triangle";
    o.frequency.value=440*Math.pow(2,(n.midi-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);
    g.gain.exponentialRampToValueAtTime(.0001,t+spb*.95);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+spb)});
  const timers=seq.map((n,k)=>setTimeout(()=>{$$(".snote").forEach(s=>s.classList.remove("lit"));const s=$("#sn"+n.i);if(s)s.classList.add("lit")},(k*spb+.1)*1000));
  timers.push(setTimeout(stopPlay,(seq.length*spb+.2)*1000));
  playing=timers;$("#playScale").textContent="■ Stop";
}
function stopPlay(){if(playing)playing.forEach(clearTimeout);playing=null;$$(".snote").forEach(s=>s.classList.remove("lit"));$("#playScale").textContent="▶ Play (up and down)";
  if(ctx){ctx.close();ctx=null}}

/* ---------- wiring ---------- */
const grid=$("#keyGrid");
ORDER.forEach(f=>{const b=document.createElement("button");b.className="kbtn";b.type="button";b.dataset.f=f;
  b.innerHTML=`<b>${keyName(f)}</b><small>${f===0?"no ♯/♭":Math.abs(f)+(f>0?"♯":"♭")}</small>`;
  b.setAttribute("aria-label",`Concert ${keyName(f)} major`);grid.appendChild(b)});
grid.addEventListener("click",e=>{const b=e.target.closest(".kbtn");if(!b)return;stopPlay();st.concert=+b.dataset.f;render()});
const is=$("#inst");INST.forEach(i=>{const o=document.createElement("option");o.value=i.id;o.textContent=i.name;is.appendChild(o)});
try{const saved=localStorage.getItem("sightline-inst");if(saved&&INST.some(i=>i.id===saved))st.inst=saved}catch(e){}
is.value=st.inst;
is.addEventListener("change",()=>{stopPlay();st.inst=is.value;try{localStorage.setItem("sightline-inst",st.inst)}catch(e){}render()});
$("#bpm").addEventListener("input",e=>$("#bpmOut").textContent=e.target.value+" bpm");
$("#playScale").addEventListener("click",play);
render();
})();
