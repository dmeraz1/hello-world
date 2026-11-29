/* Sightline: a student's own MusicXML part as a counting worksheet that can also be played back.
   Draws the first part on a staff with a count box under every note and rest, checks the counts
   (Standard or Eastman), and plays the part at concert pitch with an optional metronome. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const NS="http://www.w3.org/2000/svg",TPQ=12; // ticks per quarter note
const LET="CDEFGAB",PC=[0,2,4,5,7,9,11],SHARP_ORDER="FCGDAEB",FLAT_ORDER="BEADGCF";
const SHARP_STEPS=[8,5,9,6,3,7,4],FLAT_STEPS=[4,7,3,6,2,5,1];
const INSTR=[
 {id:"c",name:"Concert pitch (flute, oboe, mallets, trombone, tuba…)",semi:0},
 {id:"bb",name:"B♭ clarinet or trumpet",semi:2},{id:"bb8",name:"B♭ tenor sax or bass clarinet",semi:14},
 {id:"eb",name:"E♭ alto sax",semi:9},{id:"eb8",name:"E♭ baritone sax",semi:21},{id:"f",name:"F horn",semi:7}];
const SYSTEMS={
  standard:{name:"Standard",alt:{"":[""],e:["e"],"&":["&"],a:["a"],trip:["trip","tri","&"],let:["let","le","a"],c1:["&"],c2:["a"]},show:{"":"",e:"e","&":"&",a:"a",trip:"trip",let:"let",c1:"&",c2:"a"}},
  eastman:{name:"Eastman",alt:{"":[""],e:["ta"],"&":["te"],a:["ta"],trip:["la"],let:["li"],c1:["la"],c2:["li"]},show:{"":"",e:"ta","&":"te",a:"ta",trip:"la",let:"li",c1:"la",c2:"li"}}};
let SYS="standard";try{const v=localStorage.getItem("sightline-count-system");if(SYSTEMS[v])SYS=v}catch(e){}
let P=null; // the loaded part

/* ---------- reading MusicXML ---------- */
function parse(text,name){
  const doc=new DOMParser().parseFromString(text,"application/xml");
  if(doc.querySelector("parsererror"))throw new Error("That file isn't readable MusicXML. If it ends in .mxl, export it again as uncompressed MusicXML.");
  const part=doc.querySelector("part");if(!part)throw new Error("No part was found in that file.");
  const title=((doc.querySelector("work-title")||doc.querySelector("movement-title")||{}).textContent||"").trim()||name.replace(/\.[^.]+$/,"");
  const partName=((doc.querySelector("score-part part-name")||{}).textContent||"").trim();
  let div=1,fifths=0,beats=4,btype=4,clef="treble",semi=null,tempo=null;const measures=[];
  [...part.children].filter(n=>n.localName==="measure").forEach((mx,mi)=>{
    const at=mx.querySelector("attributes");
    if(at){const g=q=>at.querySelector(q);
      if(g("divisions"))div=+g("divisions").textContent;
      if(g("key fifths"))fifths=+g("key fifths").textContent;
      if(g("time beats")){beats=parseInt(g("time beats").textContent);btype=+g("time beat-type").textContent}
      if(g("clef sign")){const sg=g("clef sign").textContent.trim();clef=sg==="F"?"bass":"treble"}
      if(g("transpose chromatic")&&semi===null){semi=-(+g("transpose chromatic").textContent)-12*(+((g("transpose octave-change")||{}).textContent||0))}}
    if(tempo===null){const sd=mx.querySelector("sound[tempo]");if(sd)tempo=Math.round(+sd.getAttribute("tempo"))}
    const m={i:mi,num:mx.getAttribute("number")||String(mi+1),fifths,beats,btype,clef,events:[],implicit:mx.getAttribute("implicit")==="yes"};
    let pos=0;
    [...mx.children].forEach(n=>{
      if(n.localName==="forward"){const v=n.querySelector("voice");if(!v||v.textContent.trim()==="1")pos+=Math.round(+n.querySelector("duration").textContent*TPQ/div)}
      if(n.localName!=="note")return;
      if(n.querySelector("chord")||n.querySelector("grace"))return;
      const v=n.querySelector("voice");if(v&&v.textContent.trim()!=="1")return;
      const dEl=n.querySelector("duration");if(!dEl)return;
      const dur=Math.round(+dEl.textContent*TPQ/div),rest=!!n.querySelector("rest");
      const type=(n.querySelector("type")||{}).textContent||"",dots=n.querySelectorAll("dot").length;
      const tm=n.querySelector("time-modification");
      const e={pos,dur,rest,type:type.trim(),dots,tuplet:tm?+tm.querySelector("actual-notes").textContent:0,
        tieStop:[...n.querySelectorAll("tie")].some(t=>t.getAttribute("type")==="stop"),
        tieStart:[...n.querySelectorAll("tie")].some(t=>t.getAttribute("type")==="start"),
        measureRest:rest&&n.querySelector("rest").getAttribute("measure")==="yes"};
      if(!rest){const p=n.querySelector("pitch");if(!p)return;
        const L=p.querySelector("step").textContent.trim(),oct=+p.querySelector("octave").textContent,al=p.querySelector("alter");
        e.L=L;e.oct=oct;e.alt=al?Math.round(+al.textContent):0;e.step=oct*7+LET.indexOf(L)-30;e.midi=12*(oct+1)+PC[LET.indexOf(L)]+e.alt}
      if(!e.type)e.type=dur>=48?"whole":dur>=24?"half":dur>=12?"quarter":dur>=6?"eighth":"16th";
      m.events.push(e);pos+=dur;
    });
    m.len=pos;measures.push(m);
  });
  if(!measures.length)throw new Error("No measures were found in that file.");
  if(!measures.some(m=>m.events.some(e=>!e.rest)))throw new Error("That part has no notes.");
  // a pickup measure counts from the end of the bar
  const full=m=>m.beats*TPQ*4/m.btype;
  measures.forEach((m,i)=>{m.offset=(i===0&&m.len<full(m))?full(m)-m.len:0});
  measures.forEach(m=>m.events.forEach(e=>{e.count=countAt(e.pos+m.offset,m);e.needs=!e.tieStop}));
  accidentals(measures);
  return {title,partName,measures,semi,tempo:tempo||90,name};
}
// count label where a note starts: {beat, syl} or null if it falls between counts we teach
function countAt(pos,m){
  const compound=m.btype===8&&m.beats%3===0&&m.beats>3;
  const bl=compound?18:m.btype===2?24:m.btype===8?6:12,b=Math.floor(pos/bl)+1,f=(pos%bl)/bl;
  const near=x=>Math.abs(f-x)<1e-6;
  if(near(0))return {beat:b,syl:""};
  if(compound){if(near(1/3))return {beat:b,syl:"c1"};if(near(2/3))return {beat:b,syl:"c2"};return null}
  if(near(.25))return {beat:b,syl:"e"};if(near(.5))return {beat:b,syl:"&"};if(near(.75))return {beat:b,syl:"a"};
  if(near(1/3))return {beat:b,syl:"trip"};if(near(2/3))return {beat:b,syl:"let"};return null;
}
function keyMap(f){const m={};if(f>0)for(let i=0;i<f;i++)m[SHARP_ORDER[i]]=1;if(f<0)for(let i=0;i<-f;i++)m[FLAT_ORDER[i]]=-1;return m}
function accidentals(measures){measures.forEach(m=>{const km=keyMap(m.fifths),carry={};
  m.events.forEach(e=>{if(e.rest)return;const k=e.L+e.oct,want=k in carry?carry[k]:(km[e.L]||0);
    e.acc=(e.alt!==want&&!e.tieStop)?e.alt:null;carry[k]=e.alt})})}

/* ---------- drawing ---------- */
function el(tag,a,p){const x=document.createElementNS(NS,tag);for(const k in a)x.setAttribute(k,a[k]);if(p)p.appendChild(x);return x}
const H=150,Y0=48; // top staff line
const yOf=ss=>Y0+40-ss*5;
function slotPx(){const w=$("#partPaper").clientWidth||800;return w<520?38:w<760?44:50}
function prefixW(m,first){return 34+Math.abs(m.fifths)*9+(first?22:4)}
function measureW(m,slot,pre){return pre+m.events.length*slot+12}
function drawMeasure(m,slot,pre,first,extra,isLast){
  const s=slot+extra,W=measureW(m,s,pre),bass=m.clef==="bass",SS=e=>e.step+(bass?12:0);
  const box=document.createElement("div");box.className="meas pmeas";box.style.width=W+"px";box.dataset.m=m.i;
  const svg=el("svg",{class:"rhythm",width:W,height:H,viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`Measure ${m.num}`});
  for(let i=0;i<5;i++)el("line",{class:"sl",x1:0,x2:W,y1:Y0+i*10,y2:Y0+i*10},svg);
  el("line",{class:"bar"+(isLast?" end":""),x1:W-1.5,x2:W-1.5,y1:Y0,y2:Y0+40},svg);
  const mn=el("text",{class:"mnum",x:pre>20?4:3,y:Y0-28},svg);mn.textContent=m.num;
  if(pre>20){el("line",{class:"bar",x1:1,x2:1,y1:Y0,y2:Y0+40},svg);
    const c=el("text",{class:"clef",x:4,y:bass?Y0+21:Y0+33},svg);c.textContent=bass?"𝄢":"𝄞";
    const n=Math.abs(m.fifths),st=m.fifths>0?SHARP_STEPS:FLAT_STEPS;
    for(let k=0;k<n;k++){const t=el("text",{class:"acc",x:34+k*9,y:yOf(st[k]-(bass?2:0))+(m.fifths>0?5:3)},svg);t.textContent=m.fifths>0?"♯":"♭"}
    if(first){const x=36+n*9+8;[[Y0+19,m.beats],[Y0+39,m.btype]].forEach(([y,v])=>{const t=el("text",{class:"tsig",x,y,"text-anchor":"middle"},svg);t.textContent=v})}}
  const xs=m.events.map((_,i)=>pre+s*(i+.5));
  // beams: notes shorter than a beat, inside one beat
  const bl=m.btype===8&&m.beats%3===0&&m.beats>3?18:m.btype===2?24:m.btype===8?6:12;
  const groups=[];let cur=null;
  m.events.forEach((e,i)=>{const p=e.pos+m.offset,beat=Math.floor(p/bl),ok=!e.rest&&["eighth","16th","32nd"].includes(e.type)&&p+e.dur<=(beat+1)*bl;
    if(ok&&cur&&cur.beat===beat&&cur.last===i-1){cur.ids.push(i);cur.last=i}else{cur=ok?{beat,ids:[i],last:i}:null;if(cur)groups.push(cur)}});
  const inG={};groups.forEach(g=>{if(g.ids.length>1)g.ids.forEach(i=>inG[i]=g)});
  const flagsOf=t=>t==="eighth"?1:t==="16th"?2:t==="32nd"?3:0;
  m.events.forEach((e,i)=>{
    const x=xs[i]-3,g=el("g",{class:"nt",id:`pn${m.i}_${i}`},svg);
    if(e.rest){const y=Y0+20,t=e.measureRest?"whole":e.type;
      if(t==="whole")el("rect",{class:"rblock",x:x-6,y:Y0+10,width:12,height:5},g);
      else if(t==="half")el("rect",{class:"rblock",x:x-6,y:Y0+15,width:12,height:5},g);
      else if(t==="quarter")el("path",{class:"rest",d:`M${x-2} ${Y0+8} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},g);
      else{el("circle",{class:"dot",cx:x-2,cy:y-3,r:2.4},g);el("path",{class:"rest",d:`M${x-2} ${y-2} c3 1 6 0 7 -3 l-5 15`},g);
        if(t==="16th"){el("circle",{class:"dot",cx:x-4,cy:y+4,r:2.2},g);el("path",{class:"rest",d:`M${x-4} ${y+5} c3 1 5 0 6 -2`},g)}}
      return}
    const ss=SS(e),y=yOf(ss);
    for(let k=-2;k>=ss;k-=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(k),y2:yOf(k)},g);
    for(let k=10;k<=ss;k+=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(k),y2:yOf(k)},g);
    if(e.acc!==null){const t=el("text",{class:"acc",x:x-17,y:y+(e.acc===-1?3:5)},g);t.textContent=e.acc===1?"♯":e.acc===-1?"♭":e.acc===2?"𝄪":e.acc===-2?"𝄫":"♮"}
    const hollow=["whole","half"].includes(e.type);
    el("ellipse",{class:"head"+(hollow?" hollow":""),cx:x,cy:y,rx:5.8,ry:4.3,transform:`rotate(-20 ${x} ${y})`},g);
    for(let d=0;d<e.dots;d++)el("circle",{class:"dot",cx:x+10+d*5,cy:y-(ss%2===0?2.5:0),r:1.8},g);
    if(e.tieStart){const nx=i+1<xs.length?xs[i+1]-3:W+4,up=ss>=4;el("path",{class:"flag",d:`M${x+4} ${y+(up?-7:7)} Q${(x+nx)/2} ${y+(up?-16:16)} ${nx-4} ${y+(up?-7:7)}`},g)}
    if(e.type==="whole"||inG[i])return;
    const up=ss<4,sx=up?x+5.4:x-5.4,ye=up?y-32:y+32;
    el("line",{class:"stem",x1:sx,x2:sx,y1:y,y2:ye},g);
    for(let f=0;f<flagsOf(e.type);f++){const d=up?1:-1;el("path",{class:"flag",d:`M${sx} ${ye+f*7*d} c1 ${6*d} 9 ${8*d} 7 ${17*d}`},g)}
  });
  groups.filter(gr=>gr.ids.length>1).forEach(gr=>{
    const evs=gr.ids.map(i=>m.events[i]),avg=evs.reduce((a,e)=>a+SS(e),0)/evs.length,up=avg<4;
    const pts=gr.ids.map(i=>{const e=m.events[i],x=xs[i]-3;return{x:up?x+5.4:x-5.4,y:yOf(SS(e)),e,i}});
    const by=up?Math.min(...pts.map(p=>p.y))-30:Math.max(...pts.map(p=>p.y))+30,host=svg.querySelector(`#pn${m.i}_${gr.ids[gr.ids.length-1]}`);
    pts.forEach(p=>el("line",{class:"stem",x1:p.x,x2:p.x,y1:p.y,y2:by},svg.querySelector(`#pn${m.i}_${p.i}`)));
    const th=4.2,dir=up?1:-1,y1=up?by:by-th;
    el("rect",{class:"beam",x:pts[0].x-.6,y:y1,width:pts[pts.length-1].x-pts[0].x+1.2,height:th},host);
    for(let lvl=2;lvl<=3;lvl++)pts.forEach((p,k)=>{if(flagsOf(p.e.type)<lvl)return;const nx=pts[k+1],pv=pts[k-1],yy=y1+(lvl-1)*6.5*dir;
      if(nx&&flagsOf(nx.e.type)>=lvl)el("rect",{class:"beam",x:p.x-.6,y:yy,width:nx.x-p.x+1.2,height:th},host);
      else if(!(pv&&flagsOf(pv.e.type)>=lvl)){const a=k===0?p.x-.6:p.x-7;el("rect",{class:"beam",x:a,y:yy,width:7.6,height:th},host)}});
    if(evs[0].tuplet===3){const t=el("text",{class:"tup",x:(pts[0].x+pts[pts.length-1].x)/2,y:up?by-5:by+14,"text-anchor":"middle"},host);t.textContent="3"}
  });
  box.appendChild(svg);
  const row=document.createElement("div");row.className="cnts";row.style.paddingLeft=pre+"px";
  m.events.forEach((e,i)=>{const sl=document.createElement("span");sl.className="cslot";sl.style.width=s+"px";
    if(!e.needs||!e.count){sl.innerHTML=`<span class="cskip" title="${e.needs?"No count needed here":"Tied note: no new count"}">${e.needs?"·":"⌒"}</span>`}
    else{const id=`pc${m.i}_${i}`;sl.innerHTML=`<input id="${id}" class="cin" data-m="${m.i}" data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="6" enterkeyhint="next" aria-label="Measure ${m.num}, ${e.rest?"rest":"note"} ${i+1}: count"><span class="ans" hidden>${shown(e.count)}</span>`}
    row.appendChild(sl)});
  box.appendChild(row);
  return box;
}
const shown=c=>c.beat+SYSTEMS[SYS].show[c.syl];
function layout(){
  if(!P)return;
  const flow=$("#partFlow"),W=flow.clientWidth,slot=slotPx(),vals={};
  flow.querySelectorAll(".cin").forEach(i=>vals[i.id]=[i.value,i.className]);
  flow.innerHTML="";
  // break into lines ourselves so every line can start with a clef and key signature
  const lines=[];let line=[],used=0;
  P.measures.forEach((m,i)=>{const first=i===0,pre=prefixW(m,first),wWith=measureW(m,slot,pre),wPlain=measureW(m,slot,10);
    if(!line.length){line.push(i);used=wWith}
    else if(used+wPlain<=W){line.push(i);used+=wPlain}
    else{lines.push(line);line=[i];used=wWith}});
  if(line.length)lines.push(line);
  lines.forEach((ln,li)=>{
    const div=document.createElement("div");div.className="pline";
    const pres=ln.map((i,k)=>k===0?prefixW(P.measures[i],i===0):10);
    const nat=ln.reduce((a,i,k)=>a+measureW(P.measures[i],slot,pres[k]),0),notes=ln.reduce((a,i)=>a+P.measures[i].events.length,0);
    const lastLine=li===lines.length-1,extra=(!lastLine||nat>W*.6)&&notes?Math.max(0,(W-nat-1)/notes):0;
    ln.forEach((i,k)=>div.appendChild(drawMeasure(P.measures[i],slot,pres[k],i===0,extra,i===P.measures.length-1)));
    flow.appendChild(div)});
  flow.querySelectorAll(".cin").forEach(i=>{if(vals[i.id]){i.value=vals[i.id][0];i.className=vals[i.id][1]}});
  restore();showKey(keyOn);
}

/* ---------- checking ---------- */
function countMatch(given,c){
  let tok=given.toLowerCase().replace(/[()\s]/g,"");if(SYS==="standard")tok=tok.replace(/and|\+|n$/g,"&");if(!tok)return false;
  const t=tok.match(/^(\d{0,2})([a-z&]*)$/);if(!t)return false;
  if(t[1]&&+t[1]!==c.beat)return false;if(!t[1]&&c.syl==="")return false;
  return SYSTEMS[SYS].alt[c.syl].includes(t[2]);
}
function check(){
  let right=0,total=0;const bad=new Set();
  $$("#partFlow .cin").forEach(inp=>{const m=P.measures[+inp.dataset.m],e=m.events[+inp.dataset.i];
    const ok=countMatch(inp.value,e.count),empty=!inp.value.trim();
    inp.classList.toggle("right",ok);inp.classList.toggle("wrong",!ok&&!empty);inp.classList.toggle("empty",empty);inp.setAttribute("aria-invalid",!ok);
    const n=document.getElementById(`pn${m.i}_${inp.dataset.i}`);if(n){n.classList.toggle("bad",!ok)}
    if(!ok)bad.add(m.num);right+=ok;total++});
  $$("#partFlow .pmeas").forEach(x=>x.classList.toggle("has-bad",bad.has(P.measures[+x.dataset.m].num)));
  const pct=total?Math.round(100*right/total):0,t=$("#partTotal");t.hidden=false;
  t.className="total"+(right===total?" good":"");
  t.textContent=right===total?`All ${total} counts correct (100%). Great work.`:
    `${right} of ${total} counts correct (${pct}%). Wrong or missing counts are marked in red in measure${bad.size>1?"s":""} ${[...bad].slice(0,12).join(", ")}${bad.size>12?"…":""}.`;
  $("#partScore").textContent=`Score: ${right} / ${total}`;
  const first=$("#partFlow .cin.wrong, #partFlow .cin.empty");if(first)first.scrollIntoView({block:"center",behavior:"smooth"});
}
let keyOn=false;
function showKey(on){keyOn=on;const b=$("#partKey");b.setAttribute("aria-pressed",on);b.textContent=on?"Hide answers":"Show answers";$$("#partFlow .ans").forEach(a=>a.hidden=!on)}
function setSystem(v){SYS=v;try{localStorage.setItem("sightline-count-system",v)}catch(e){}
  $$(".psys").forEach(b=>b.setAttribute("aria-pressed",b.dataset.sys===v));
  $$("#partFlow .cslot").forEach(c=>{const i=c.querySelector(".cin");if(!i)return;const e=P.measures[+i.dataset.m].events[+i.dataset.i];c.querySelector(".ans").textContent=shown(e.count);
    i.classList.remove("right","wrong","empty")});$$("#partFlow .nt").forEach(n=>n.classList.remove("bad"));$("#partTotal").hidden=true;$("#partScore").textContent=""}

/* ---------- save on this device ---------- */
let KEY=null;
function save(){if(!KEY)return;try{const d={};$$("#partFlow .cin").forEach(i=>{if(i.value)d[i.id]=i.value});localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function restore(){if(!KEY)return;try{const d=JSON.parse(localStorage.getItem(KEY)||"{}");for(const id in d){const x=document.getElementById(id);if(x&&!x.value)x.value=d[id]}}catch(e){}}

/* ---------- playback ---------- */
let actx=null,playing=null;
function stopPlay(){if(!playing)return;cancelAnimationFrame(playing.raf);try{playing.bus.disconnect()}catch(e){}playing=null;
  $$("#partFlow .nt.now").forEach(n=>n.classList.remove("now"));$("#partPlay").textContent="▶ Play my part";$("#playStatus").textContent=""}
function play(){
  if(playing){stopPlay();return}
  try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume()}catch(e){return}
  const bpm=+$("#partTempo").value,spt=60/bpm/TPQ,semi=INSTR.find(i=>i.id===$("#partInst").value).semi;
  const startM=Math.max(0,Math.min(P.measures.length-1,(+$("#partFrom").value||1)-1)),metro=$("#partMetro").checked;
  const bus=actx.createGain();bus.gain.value=.9;bus.connect(actx.destination);
  const lead=4*TPQ,t0=actx.currentTime+.15;let tick=lead;const seq=[];
  const click=(t,acc)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=acc?1500:1000;g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(acc?.35:.2,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.06)};
  for(let k=0;k<4;k++)click(t0+k*TPQ*spt,k===0);
  for(let mi=startM;mi<P.measures.length;mi++){const m=P.measures[mi],full=m.beats*TPQ*4/m.btype,len=Math.max(m.len,mi===0?m.len:full);
    if(metro){const bl=m.btype===8&&m.beats%3===0&&m.beats>3?18:m.btype===2?24:m.btype===8?6:12;for(let b=m.offset;b<m.offset+len;b+=bl){if(b%bl===0||mi===0)click(t0+(tick+b-m.offset)*spt,b===0)}}
    m.events.forEach((e,i)=>{const t=t0+(tick+e.pos)*spt;seq.push({t,id:`pn${m.i}_${i}`});
      if(e.rest||e.tieStop)return;
      // add the tied-over length
      let dur=e.dur;for(let j=i,mm=mi,ev=e;ev&&ev.tieStart;){j++;if(j>=P.measures[mm].events.length){mm++;j=0;if(mm>=P.measures.length)break}ev=P.measures[mm].events[j];if(ev&&ev.tieStop)dur+=ev.dur;else break}
      const f=440*Math.pow(2,(e.midi-semi-69)/12),d=dur*spt;
      const o=actx.createOscillator(),o2=actx.createOscillator(),g=actx.createGain();o.type="triangle";o2.type="sine";o.frequency.value=f;o2.frequency.value=f*2;
      const g2=actx.createGain();g2.gain.value=.25;o2.connect(g2);g2.connect(g);o.connect(g);g.connect(bus);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.025);g.gain.setValueAtTime(.3,t+Math.max(.03,d*.8));g.gain.exponentialRampToValueAtTime(.0001,t+d*.97);
      o.start(t);o2.start(t);o.stop(t+d);o2.stop(t+d)});
    tick+=len}
  const end=t0+tick*spt;playing={bus,raf:0};$("#partPlay").textContent="■ Stop";
  const loop=()=>{if(!playing)return;const now=actx.currentTime;
    if(now<t0+lead*spt){$("#playStatus").textContent="Count-in…"}else $("#playStatus").textContent="Playing";
    let cur=null;for(const s of seq){if(s.t<=now)cur=s;else break}
    $$("#partFlow .nt.now").forEach(n=>{if(!cur||n.id!==cur.id)n.classList.remove("now")});
    if(cur){const n=document.getElementById(cur.id);if(n&&!n.classList.contains("now")){n.classList.add("now");if($("#partFollow").checked)n.closest(".pmeas").scrollIntoView({block:"nearest",behavior:"smooth"})}}
    if(now>end+.2){stopPlay();return}playing.raf=requestAnimationFrame(loop)};
  playing.raf=requestAnimationFrame(loop);
}

/* ---------- open ---------- */
function open(name,text,size){
  try{P=parse(text,name)}catch(err){return {ok:false,error:err.message}}
  KEY="sightline-xml:"+name+":"+size;
  $("#partTitle").textContent=P.title;
  $("#partSub").textContent=[P.partName,`${P.measures.length} measures`,`${P.measures[0].beats}/${P.measures[0].btype}`].filter(Boolean).join(" · ");
  const is=$("#partInst");if(!is.options.length)INSTR.forEach(i=>{const o=document.createElement("option");o.value=i.id;o.textContent=i.name;is.appendChild(o)});
  const match=P.semi!==null?INSTR.find(i=>i.semi===P.semi):null;is.value=match?match.id:"c";
  $("#instNote").textContent=match&&P.semi?"Sound set from the instrument named in your file.":P.semi===null?"Pick your instrument so the playback sounds at the right pitch.":"";
  $("#partTempo").value=Math.min(200,Math.max(40,P.tempo));$("#partTempoOut").textContent="♩ = "+$("#partTempo").value;
  $("#partFrom").max=P.measures.length;$("#partFrom").value=1;
  $("#xmlWork").hidden=false;$("#partTotal").hidden=true;$("#partScore").textContent="";
  layout();setSystem(SYS);
  const unusual=P.measures.some(m=>m.events.some(e=>e.needs&&!e.count));
  $("#partWarn").textContent=unusual?"Some notes start between the counts these worksheets teach (for example in fast tuplets). They show a dot instead of a box.":"";
  return {ok:true,part:P};
}

/* ---------- wiring ---------- */
document.addEventListener("DOMContentLoaded",()=>{
  if(!$("#xmlWork"))return;
  $("#partCheck").addEventListener("click",check);
  $("#partKey").addEventListener("click",()=>showKey(!keyOn));
  $("#partClear").addEventListener("click",()=>{if(!confirm("Clear all your counts on this part?"))return;$$("#partFlow .cin").forEach(i=>{i.value="";i.classList.remove("right","wrong","empty")});
    $$("#partFlow .nt").forEach(n=>n.classList.remove("bad"));$("#partTotal").hidden=true;$("#partScore").textContent="";save()});
  $$(".psys").forEach(b=>b.addEventListener("click",()=>setSystem(b.dataset.sys)));
  $("#partPlay").addEventListener("click",play);
  $("#partTempo").addEventListener("input",e=>$("#partTempoOut").textContent="♩ = "+e.target.value);
  $("#partPrint").addEventListener("click",()=>window.sightlinePrint([$("#partPaper")],"Sightline - "+(P?P.title:"part"),"",t=>{const x=$("#partTotal");x.hidden=false;x.className="total good";x.textContent=t}));
  const flow=$("#partFlow");
  flow.addEventListener("input",e=>{if(e.target.classList.contains("cin")){e.target.classList.remove("right","wrong","empty");save()}});
  flow.addEventListener("keydown",e=>{const t=e.target;if(!t.classList.contains("cin"))return;const ins=$$("#partFlow .cin"),k=ins.indexOf(t);
    if(e.key===" "||e.key==="Enter"){e.preventDefault();if(k<ins.length-1)ins[k+1].focus();else $("#partCheck").focus()}
    else if(e.key==="Backspace"&&!t.value&&k>0){e.preventDefault();ins[k-1].focus()}});
  let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(layout,150)});
});
window.SightlinePart={open,close(){stopPlay();P=null;$("#xmlWork").hidden=true}};
})();
