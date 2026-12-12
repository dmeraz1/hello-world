(function(){
const $=s=>document.querySelector(s);
const svgNS="http://www.w3.org/2000/svg";
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DUR={w:4,dh:3,h:2,dq:1.5,q:1,de:.75,e:.5,s:.25,wr:4,hr:2,qr:1,er:.5,sr:.25};
const LET="CDEFGAB";
const SHARP_ORDER="FCGDAEB",FLAT_ORDER="BEADGCF";
const SHARP_STEPS=[8,5,9,6,3,7,4],FLAT_STEPS=[4,7,3,6,2,5,1];
function keyMap(f){const m={};if(f>0)for(let i=0;i<f;i++)m[SHARP_ORDER[i]]=1;if(f<0)for(let i=0;i<-f;i++)m[FLAT_ORDER[i]]=-1;return m}
function stepOf(letter,oct){return oct*7+LET.indexOf(letter)-30}

/* Instruments: semi = how many semitones the written note is above concert pitch */
const INSTR=[
 {id:"c",name:"Flute, oboe, violin, mallets (concert pitch)",semi:0,clef:"treble",center:75},
 {id:"bbcl",name:"B♭ clarinet",semi:2,clef:"treble",center:72},
 {id:"bbcl-bass",name:"B♭ bass clarinet",semi:14,clef:"treble",center:70},
 {id:"tpt",name:"B♭ trumpet",semi:2,clef:"treble",center:70},
 {id:"tsx",name:"B♭ tenor sax",semi:14,clef:"treble",center:70},
 {id:"asx",name:"E♭ alto sax",semi:9,clef:"treble",center:70},
 {id:"bsx",name:"E♭ baritone sax",semi:21,clef:"treble",center:70},
 {id:"hn",name:"F horn",semi:7,clef:"treble",center:67},
 {id:"tbn",name:"Trombone, euphonium, bassoon (bass clef)",semi:0,clef:"bass",center:52},
 {id:"tba",name:"Tuba (bass clef)",semi:0,clef:"bass",center:43}
];
const INST=id=>INSTR.find(i=>i.id===id)||INSTR[1];
const normF=f=>f>6?f-12:f<-6?f+12:f;
function octaveFit(ex,center){
  const ns=ex.events.filter(e=>!e.rest);if(!ns.length)return ex;
  const avg=ns.reduce((a,e)=>a+natMidi(e.step)+(e.alt||0),0)/ns.length,k=Math.round((center-avg)/12);
  if(!k)return ex;
  return Object.assign({},ex,{events:ex.events.map(e=>e.rest?Object.assign({},e):Object.assign({},e,{step:e.step+7*k}))});
}
// rewrite a part (written for src.inst) as written for another instrument
function forInstrument(src,instId,keyF){
  const a=INST(src.inst),b=INST(instId),d=b.semi-a.semi;
  let ex=src;
  const target=keyF!==undefined?keyF:normF(src.fifths+((((d*7)%12)+12)%12));
  if(target!==src.fifths||d!==0)ex=transpose(src,target);
  ex=octaveFit(ex,b.center);
  ex=Object.assign({},ex,{inst:b.id,clef:b.clef});
  return finish(ex);
}

/* Built-in pieces: original short excerpts, written pitch for B♭ clarinet */
const PIECES=[
 {title:"Warm-up Chorale",level:"Easier",fifths:0,m:[
  "q:G4 q:A4 h:B4","q:C5 q:B4 q:A4 q:G4","dq:A4 e:B4 h:C5","q:B4 q:A4 h:G4",
  "q:E4 q:F4 q:G4 q:A4","e:B4 e:A4 q:G4 e:F4 q:E4 e:F4","dq:G4 e:A4 q:B4 qr","w:C5"]},
 {title:"Etude in G",level:"Harder",fifths:1,m:[
  "e:G4 e:B4 e:D5 e:G5 q:F#5 q:D5","dq:E5 e:C5 q:A4 q:F#4","e:G4 q:B4 e:D5 q:B4 q:G4","s:A4 s:B4 s:C5 s:D5 dq:E5 e:D5 q:C5",
  "qr e:B4 e:C5 q:D5 q:E5","e:F#5 e:E5 q:D5 dq:C#5 e:B4","q:A4 e:B4 e:A4 q:G4 q:F#4","h:G4 hr"]}
];
function buildPiece(p){
  const km=keyMap(p.fifths),events=[];
  p.m.forEach((ms,mi)=>{let inM=0;const carry={};
    ms.trim().split(/\s+/).forEach(tk=>{const [tok,pitch]=tk.split(":"),d=DUR[tok];
      const e={abs:mi*4+inM,dur:d,tok,rest:!pitch,m:mi,step:null,acc:null};
      if(pitch){const mm=pitch.match(/^([A-G])(#|b)?(\d)$/),letter=mm[1],alt=mm[2]==="#"?1:mm[2]==="b"?-1:0,oct=+mm[3];
        e.step=stepOf(letter,oct);e.alt=alt;const key=letter+oct,expect=key in carry?carry[key]:(km[letter]||0);
        if(alt!==expect){e.acc=alt;carry[key]=alt}}
      events.push(e);inM+=d});
  });
  return finish({title:p.title,sub:p.level,fifths:p.fifths,N:p.m.length,events,inst:"bbcl",clef:"treble"});
}
function letterOct(step){const dia=step+30;return {letter:LET[((dia%7)+7)%7],oct:Math.floor(dia/7),idx:((dia%7)+7)%7}}
function natMidi(step){const l=letterOct(step);return 12*(l.oct+1)+[0,2,4,5,7,9,11][l.idx]}
function computeAcc(ex){
  const km=keyMap(ex.fifths);let carry={},m=-1;
  ex.events.forEach(e=>{if(e.m!==m){carry={};m=e.m}if(e.rest){e.acc=null;return}
    const l=letterOct(e.step),key=l.letter+l.oct,expect=key in carry?carry[key]:(km[l.letter]||0),alt=e.alt||0;
    if(alt!==expect){e.acc=alt;carry[key]=alt}else e.acc=null});
}
const KEYNAMES=["C♭","G♭","D♭","A♭","E♭","B♭","F","C","G","D","A","E","B","F♯","C♯"];
const keyName=f=>KEYNAMES[f+7]+" major";
function transpose(ex,f1){
  const f0=ex.fifths,mod=(a,n)=>((a%n)+n)%n;
  let dL=mod(4*f1,7)-mod(4*f0,7),dS=mod(7*f1-7*f0,12);if(dS>5)dS-=12;
  if(dS<0&&dL>0)dL-=7;if(dS>0&&dL<0)dL+=7;
  const events=ex.events.map(e=>{const n=Object.assign({},e);if(!e.rest){const mid=natMidi(e.step)+(e.alt||0);n.step=e.step+dL;n.alt=mid+dS-natMidi(n.step)}return n});
  return finish(Object.assign({},ex,{fifths:f1,events}));
}
const EASY_R=[["q","q"],["h"],["e","e","q"],["q","e","e"],["e","e","e","e"]];
const FOCUS_R={dotted:[["dq","e"],["de","s","q"],["q","de","s"]],
  sync:[["e","q","e"],["s","e","s","q"],["q","s","e","s"]],
  six:[["s","s","s","s","q"],["q","s","s","s","s"],["e","s","s","q"],["s","s","e","q"]]};
FOCUS_R.mixed=FOCUS_R.dotted.concat(FOCUS_R.sync,FOCUS_R.six);
function rhythmize(ex,focus,r){
  const pitches=ex.events.filter(e=>!e.rest).map(e=>({step:e.step,alt:e.alt||0}));
  const pick=a=>a[Math.floor(r()*a.length)],events=[];let k=0,abs=0;
  for(let m=0;m<ex.N;m++)for(let h=0;h<2;h++){
    let pat;
    if(m===ex.N-1&&h===1)pat=["h"];
    else if((m===0&&h===0)||m===ex.N-1)pat=pick(EASY_R);
    else pat=r()<.55?pick(FOCUS_R[focus]):pick(EASY_R);
    pat.forEach(tok=>{const last=m===ex.N-1&&h===1,p=last?pitches[pitches.length-1]:pitches[k++%pitches.length];
      events.push({abs,dur:DUR[tok],tok,rest:false,m,step:p.step,alt:p.alt,acc:null});abs+=DUR[tok]})}
  return finish(Object.assign({},ex,{events}));
}
function finish(ex){
  computeAcc(ex);
  let prev=null;const clar=ex.inst==="bbcl",low=e=>e.step<4||(e.step===4&&e.alt<0);ex.events.forEach(e=>{e.cross=clar&&!e.rest&&prev!==null&&low(prev)!==low(e);if(!e.rest)prev=e});
  ex.total=ex.N*4;ex.warnings=detectWarnings(ex.events);return ex;
}
function detectWarnings(events){
  const out=[];
  events.forEach(e=>{
    const inM=e.abs-e.m*4,off=Math.abs(inM-Math.round(inM))>1e-6;let label=null,dur=2;
    if(!e.rest&&(e.tok==="dq"||e.tok==="de"))label="Dotted rhythm";
    else if(e.tok==="s")label="Sixteenths";
    else if(!e.rest&&off&&e.dur>=1)label="Syncopation";
    else if(e.cross){label="Over the break";dur=1}
    if(!label)return;
    const start=e.m*4+Math.floor(inM+1e-6);
    const last=out[out.length-1];
    if(last&&start-last.start<2)return;
    if(label==="Over the break"&&out.some(w=>w.label===label&&start-w.start<6))return;
    out.push({start,dur,label});
  });
  return out;
}

const st={pieceIdx:0,tempo:76,warn:2,fadeMode:"beat3",metro:true,ex:null,playing:false,mode:null,hits:{},pitches:{},ptr:0,noteIdx:[],geo:null,results:null};
function nearTricky(ex,b){return ex.warnings.some(w=>b>=w.start-.51&&b<w.start+w.dur)}

/* ---------- drawing ---------- */
function el(tag,attrs,parent){const e=document.createElementNS(svgNS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
// space notes like printed music: shorter notes get less room, but never too little
const noteWeight=d=>.75*Math.pow(d/.25,.45); // sixteenth .75, eighth 1.02, quarter 1.39, half 1.9, whole 2.6
const COMFY_UNIT=38,MIN_UNIT=36; // px per weight unit: aim for comfy; never squeeze below the minimum
function staffStep(e){return e.step+(st.ex.clef==="bass"?12:0)}
function noteTop(e){const ss=staffStep(e);return 40-ss*5-(ss<4?36:8)}   // relative to the top staff line
function noteBottom(e){const ss=staffStep(e);return 40-ss*5+(ss>=4?36:8)}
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
function computeGeo(){
  const ex=st.ex,w=Math.max(320,$("#scoreWrap").clientWidth),N=ex.N,keyW=Math.abs(ex.fifths)*11;
  const lay=[];for(let m=0;m<N;m++)lay.push({starts:[],durs:[],ws:[],cum:[],sum:0});
  ex.events.forEach((e,i)=>{const L=lay[e.m],nx=ex.events[i+1];
    let wt=noteWeight(e.dur);
    if(e.tok==="dq"||e.tok==="de"||e.tok==="dh")wt+=.3;          // room for the dot
    if(nx&&nx.m===e.m&&!nx.rest&&nx.acc!==null)wt+=.35;          // room for the next note's sharp or flat
    L.starts.push(e.abs);L.durs.push(e.dur);L.cum.push(L.sum);L.ws.push(wt);L.sum+=wt});
  const maxSum=Math.max(...lay.map(L=>L.sum),1),leftOf=line=>46+keyW+(line===0?26:4),maxPer=w<640?2:4;
  // on narrow screens a very dense measure scrolls sideways rather than squeezing notes together
  let wide=w;const need=Math.ceil(MIN_UNIT*maxSum+26+leftOf(0)+6);if(need>w)wide=need;
  const nat=m=>26+lay[m].sum*COMFY_UNIT,lineSets=[];let cur=[],used=0;
  for(let m=0;m<N;m++){const avail=wide-leftOf(lineSets.length)-6;
    if(cur.length&&(used+nat(m)>avail||cur.length>=maxPer)){lineSets.push(cur);cur=[];used=0}
    cur.push(m);used+=nat(m)}
  if(cur.length)lineSets.push(cur);
  const boxes=[];
  lineSets.forEach((ms,line)=>{const left=leftOf(line),avail=wide-left-6,tot=ms.reduce((a,m)=>a+nat(m),0);
    const last=line===lineSets.length-1,fill=last&&tot<avail*.6?1:avail/tot; // a short last line isn't stretched
    let x=left;ms.forEach(m=>{const mw=nat(m)*fill;boxes[m]={mx:x,mw,line};x+=mw})});
  const mpl=Math.max(...lineSets.map(l=>l.length));
  const notes=ex.events.filter(e=>!e.rest);
  const topMin=Math.min(-10,...notes.map(noteTop)),botMax=Math.max(50,...notes.map(noteBottom));
  const pad=Math.max(50,-topMin+46)+(st.labelExtra||0),markY=botMax+14,lineH=pad+markY+22;
  return {w:wide,mpl,lineH,lines:lineSets.length,lineSets,boxes,keyW,pad,markY,topMin,botMax,lay,h:lineSets.length*lineH+6};
}
function mBox(m){const g=st.geo,b=g.boxes[m];return {mx:b.mx,mw:b.mw,y0:b.line*g.lineH+g.pad,line:b.line}}
function pos(b){const ex=st.ex,g=st.geo;b=Math.max(0,Math.min(ex.total-.001,b));const m=Math.min(ex.N-1,Math.floor(b/4)),bx=mBox(m),L=g.lay[m],unit=(bx.mw-26)/(L.sum||1);
  let k=0;while(k+1<L.starts.length&&L.starts[k+1]<=b+1e-9)k++;
  const into=L.starts.length?Math.max(0,Math.min(1,(b-L.starts[k])/L.durs[k])):0,u=L.starts.length?L.cum[k]+into*L.ws[k]:0;
  return {x:bx.mx+14+u*unit,y0:bx.y0,m}}
const yOf=(y0,s)=>y0+40-s*5;
function accGlyph(a){return a===1?"♯":a===-1?"♭":"♮"}

function drawRest(e,x,y0,g){
  if(e.tok==="wr")el("rect",{class:"rblock",x:x-6,y:y0+10,width:12,height:5},g);
  else if(e.tok==="hr")el("rect",{class:"rblock",x:x-6,y:y0+15,width:12,height:5},g);
  else if(e.tok==="qr")el("path",{class:"rest",d:`M${x-2} ${y0+8} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},g);
  else{el("circle",{class:"dot",cx:x-2,cy:y0+17,r:2.4},g);el("path",{class:"rest",d:`M${x-2} ${y0+18} c3 1 6 0 7 -3 l-5 15`},g);
    if(e.tok==="sr"){el("circle",{class:"dot",cx:x-4,cy:y0+24,r:2.2},g);el("path",{class:"rest",d:`M${x-4} ${y0+25} c3 1 5 0 6 -2`},g)}}
}
function render(){
  const ex=st.ex,g=st.geo=computeGeo(),svg=$("#score"),bass=ex.clef==="bass",OFF=bass?12:0,S=e=>e.step+OFF;
  svg.innerHTML="";svg.setAttribute("width",g.w);svg.setAttribute("height",g.h);svg.setAttribute("viewBox",`0 0 ${g.w} ${g.h}`);
  for(let L=0;L<g.lines;L++){
    const y0=L*g.lineH+g.pad,ms=g.lineSets[L],lastM=ms[ms.length-1],xEnd=mBox(lastM).mx+mBox(lastM).mw;
    const staff=el("g",{class:"staff"},svg);
    for(let i=0;i<5;i++)el("line",{x1:6,x2:xEnd,y1:y0+i*10,y2:y0+i*10},staff);
    if(bass)drawBassClef(svg,9,y0);else{const c=el("text",{class:"clef",x:8,y:y0+33},svg);c.textContent="𝄞"}
    const n=Math.abs(ex.fifths),steps=ex.fifths>0?SHARP_STEPS:FLAT_STEPS;
    for(let k=0;k<n;k++)drawAcc(svg,ex.fifths>0?1:-1,51+k*11,yOf(y0,steps[k]-(bass?2:0)));
    if(L===0)for(const yy of [y0+19,y0+39]){const t=el("text",{class:"tsig",x:53+g.keyW,y:yy},svg);t.textContent="4"}
    el("line",{class:"bar",x1:6,x2:6,y1:y0,y2:y0+40},svg);
  }
  for(let m=0;m<ex.N;m++){const b=mBox(m);el("line",{class:"bar"+(m===ex.N-1?" end":""),x1:b.mx+b.mw,x2:b.mx+b.mw,y1:b.y0,y2:b.y0+40},svg);
    if(g.lineSets[b.line][0]===m){const t=el("text",{class:"mnum",x:b.mx-10,y:b.y0-g.pad+12},svg);t.textContent=m+1}}
  const hlG=el("g",{class:"hls"},null);svg.insertBefore(hlG,svg.firstChild); // highlights go behind the staff lines so line and space stay visible
  // notes whose x falls between x1 and x2 on the same line as beat b
  const notesNear=(b,x1,x2)=>{const y0=pos(b).y0;return ex.events.filter(e=>{if(e.rest)return false;const q=pos(e.abs),x=q.x+6;return q.y0===y0&&x>=x1-8&&x<=x2+8})};
  ex.warnings.forEach(w=>{if(w.label==="Over the break")return;
    const m=Math.floor(w.start/4),bx=mBox(m),p=pos(w.start),endB=Math.min(w.start+w.dur,(m+1)*4);
    const x2=endB>=(m+1)*4-1e-6?bx.mx+bx.mw-3:pos(endB).x-2,near=notesNear(w.start,p.x,x2);
    const top=Math.min(-9,...near.map(noteTop).map(v=>v-3)),bot=Math.max(49,...near.map(noteBottom).map(v=>v+3));
    el("rect",{class:"hl",x:p.x-5,y:p.y0+top,width:Math.max(16,x2-p.x+5),height:bot-top,rx:7},hlG)});
  const placed=[];let needMore=0;
  ex.warnings.forEach((w,i)=>{const p=pos(w.start),gw=el("g",{class:"warn",id:"w"+i},svg),tw=w.label.length*6+16;
    const lx=Math.max(2,Math.min(p.x-4,st.geo.w-tw-2)); // keep the label inside the music on narrow screens
    const near=notesNear(w.start,lx,lx+tw),top=Math.min(-13,...near.map(noteTop).map(v=>v-6));let ly=p.y0+top-17;
    while(placed.some(r=>lx<r.x+r.w+3&&r.x<lx+tw+3&&ly<r.y+19&&r.y<ly+19))ly-=20; // stack instead of overlapping
    placed.push({x:lx,y:ly,w:tw});needMore=Math.max(needMore,(p.y0-st.geo.pad+18)-ly);
    el("rect",{x:lx,y:ly,width:tw,height:17,rx:8.5},gw);
    const t=el("text",{x:lx+8,y:ly+12},gw);t.textContent="! "+w.label;
    el("path",{d:`M${p.x+2} ${ly+17} V${p.y0+top+5}`},gw)});
  if(needMore>0&&!render.again){st.labelExtra=(st.labelExtra||0)+Math.ceil(needMore);render.again=true;render();render.again=false;return}
  // beam groups (eighths and sixteenths inside one beat)
  const groups=[];let cur=null;
  ex.events.forEach((e,i)=>{const inM=e.abs-e.m*4,beat=Math.floor(inM+1e-6);
    const beamable=!e.rest&&(e.tok==="e"||e.tok==="s"||e.tok==="de")&&inM+e.dur<=beat+1+1e-6;
    if(beamable&&cur&&cur.m===e.m&&cur.beat===beat&&cur.last===i-1){cur.ids.push(i);cur.last=i}
    else{cur=beamable?{m:e.m,beat,ids:[i],last:i}:null;if(cur)groups.push(cur)}});
  const inGroup={};groups.forEach(gr=>{if(gr.ids.length>1)gr.ids.forEach(i=>inGroup[i]=gr)});
  const evG=[];
  ex.events.forEach((e,i)=>{
    const p=pos(e.abs),gx=el("g",{class:"ev",id:"ev"+i},svg);evG.push(gx);const x=p.x+6;
    if(e.rest){drawRest(e,x,p.y0,gx);return}
    const y=yOf(p.y0,S(e));
    if(S(e)<=-2)for(let s=-2;s>=S(e);s-=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(p.y0,s),y2:yOf(p.y0,s)},gx);
    if(S(e)>=10)for(let s=10;s<=S(e);s+=2)el("line",{class:"ledger",x1:x-9,x2:x+9,y1:yOf(p.y0,s),y2:yOf(p.y0,s)},gx);
    if(e.acc!==null)drawAcc(gx,e.acc,x-15,y);
    const hollow=e.tok==="h"||e.tok==="dh"||e.tok==="w";
    el("ellipse",{class:"head"+(hollow?" hollow":""),cx:x,cy:y,rx:5.9,ry:4.3,transform:`rotate(-20 ${x} ${y})`},gx);
    if(e.tok==="dq"||e.tok==="dh"||e.tok==="de")el("circle",{class:"dot",cx:x+10,cy:y-(S(e)%2===0?2.5:0),r:1.9},gx);
    if(e.tok==="w")return;
    if(inGroup[i])return;
    const up=S(e)<4,sx=up?x+5.4:x-5.4,ye=up?y-33:y+33;
    el("line",{class:"stem",x1:sx,x2:sx,y1:y,y2:ye},gx);
    if(e.tok==="e"||e.tok==="s"||e.tok==="de"){const dir=up?1:-1;
      el("path",{class:"flag",d:`M${sx} ${ye} c1 ${6*dir} 9 ${8*dir} 7 ${17*dir}`},gx);
      if(e.tok==="s")el("path",{class:"flag",d:`M${sx} ${ye+7*dir} c1 ${6*dir} 9 ${8*dir} 7 ${17*dir}`},gx)}
  });
  groups.filter(gr=>gr.ids.length>1).forEach(gr=>{
    const evs=gr.ids.map(i=>ex.events[i]),avg=evs.reduce((a,e)=>a+S(e),0)/evs.length,up=avg<4;
    const pts=gr.ids.map(i=>{const e=ex.events[i],p=pos(e.abs),x=p.x+6;return{x:up?x+5.4:x-5.4,y:yOf(p.y0,S(e)),e}});
    const by=up?Math.min(...pts.map(p=>p.y))-31:Math.max(...pts.map(p=>p.y))+31;
    const host=evG[gr.ids[gr.ids.length-1]];
    pts.forEach(p=>el("line",{class:"stem",x1:p.x,x2:p.x,y1:p.y,y2:by},host));
    const th=4.4,dir=up?1:-1,y1=up?by:by-th;
    el("rect",{class:"beam",x:pts[0].x-.6,y:y1,width:pts[pts.length-1].x-pts[0].x+1.2,height:th},host);
    for(let k=0;k<pts.length;k++){if(pts[k].e.tok!=="s")continue;const nx=pts[k+1],pv=pts[k-1];
      if(nx&&nx.e.tok==="s")el("rect",{class:"beam",x:pts[k].x-.6,y:y1+7*dir,width:nx.x-pts[k].x+1.2,height:th},host);
      else if(!(pv&&pv.e.tok==="s")){const len=Math.min(10,Math.abs(((nx||pv).x-pts[k].x))*.45),x0=k===0?pts[k].x-.6:pts[k].x-len;
        el("rect",{class:"beam",x:x0,y:y1+7*dir,width:len+.6,height:th},host)}}
  });
  const cv=el("g",{id:"covers"},svg);
  for(let m=0;m<ex.N;m++){const bx=mBox(m);el("rect",{class:"cover",id:"cv"+m,x:bx.mx-2,y:bx.y0-st.geo.pad+16,width:bx.mw+4,height:st.geo.lineH-20,opacity:0},cv)}
  el("g",{id:"marks"},svg);
  const ov=el("g",{id:"overlay"},svg);
  el("line",{class:"play-line",id:"pLine",x1:0,x2:0,y1:0,y2:0},ov);
  drawMarks();setOverlay(st.playing?st.curB||0:0);
}
function setOverlay(b){
  const ex=st.ex,pb=Math.max(0,b),pp=pos(pb);
  const wrap=$("#scoreWrap");if(st.playing&&wrap.scrollWidth>wrap.clientWidth+2){const tx=Math.max(0,pp.x+6-wrap.clientWidth*.3);if(Math.abs(wrap.scrollLeft-tx)>24)wrap.scrollLeft=tx}
  const L=$("#pLine");L.setAttribute("x1",pp.x+6);L.setAttribute("x2",pp.x+6);L.setAttribute("y1",pp.y0+Math.min(-8,st.geo.topMin));L.setAttribute("y2",pp.y0+Math.max(48,st.geo.botMax));
  const playing=st.playing&&b>=0;
  const mode=st.playing&&st.mode==="listen"?"off":st.fadeMode,fb=mode==="slow"?4:.2,off=mode==="start"?0:mode==="beat3"?2:4;
  for(let m=0;m<ex.N;m++){const c=document.getElementById("cv"+m);if(!c)continue;
    const t=playing&&mode!=="off"?Math.max(0,Math.min(1,(b-(m*4+off))/fb)):0;c.setAttribute("opacity",t.toFixed(3))}
  ex.warnings.forEach((w,i)=>{const g=document.getElementById("w"+i);if(!g)return;
    if(!st.playing){g.classList.remove("off");g.classList.toggle("rest-dim",st.warn===0);return}
    g.classList.remove("rest-dim");g.classList.toggle("off",!(st.warn>0&&b>=w.start-st.warn&&b<w.start+w.dur))});
}
function drawMarks(){
  const g=$("#marks");if(!g)return;g.innerHTML="";const R=st.results;if(!R)return;
  R.items.forEach(it=>{const p=pos(it.e.abs),x=p.x+6,y=p.y0+st.geo.markY;
    if(it.s==="ok")el("circle",{class:"mk-ok",cx:x,cy:y,r:2.4},g);
    else if(it.s==="early")el("circle",{class:"mk-early",cx:x,cy:y,r:2.6},g);
    else if(it.s==="late")el("circle",{class:"mk-late",cx:x,cy:y,r:4.3},g);
    else el("circle",{class:"mk-miss",cx:x,cy:y,r:4.3},g);
    if(it.p==="wrong")el("rect",{class:"mk-pitch",x:x-4,y:y+8,width:8,height:8,transform:`rotate(45 ${x} ${y+12})`},g)});
}

/* ---------- scoring ---------- */
function scoreRun(){
  const ex=st.ex,items=[];
  ex.events.forEach((e,i)=>{if(e.rest)return;const d=st.hits[i];
    const s=d===undefined?"miss":d>=.25?"late":d<=-.25?"early":"ok";
    let p=null,heard=null;
    if(st.mode==="mic"){const arr=st.pitches[i];
      if(d===undefined)p=null;else if(!arr||arr.length<1)p="unclear";
      else{heard=median(arr);const want=writtenMidi(e)-INST(ex.inst).semi,diff=((heard-want)%12+18)%12-6;p=Math.abs(diff)<=.6?"right":"wrong"}}
    items.push({e,i,s,d,p,heard})});
  const hes=items.filter(it=>it.s==="late"||it.s==="miss");
  const tricky=hes.filter(it=>nearTricky(ex,it.e.abs));
  const rate=hes.length/items.length;
  const i0=FADES.indexOf(st.fadeMode);let nFade=st.fadeMode,nWarn=st.warn,msg;
  if(rate<=.12){nFade=FADES[Math.min(FADES.length-1,i0+1)];nWarn=Math.max(0,st.warn-.5);
    msg=`Solid run. Next time: measures ${FADE_TXT[nFade]}, and reminders ${nWarn?`appear ${fmtBeats(nWarn)} early`:"switch off"}.`}
  else if(rate>=.28){nFade=FADES[Math.max(0,i0-1)];nWarn=Math.min(4,st.warn+.5);
    msg=`Lots of stalls${tricky.length?`, mostly at ${topLabel(tricky)}`:""}. Easing back: measures ${FADE_TXT[nFade]}, reminders ${fmtBeats(nWarn)} early.`}
  else msg=`Getting there${tricky.length?`; ${topLabel(tricky)} still caused stalls`:""}. Keep the same settings for another round.`;
  const onTime=items.filter(i=>i.s==="ok").length,played=items.filter(i=>i.s!=="miss").length;
  const right=items.filter(i=>i.p==="right").length,wrong=items.filter(i=>i.p==="wrong");
  const score=st.mode==="mic"?Math.round(100*(.5*onTime+.5*right)/items.length):Math.round(100*onTime/items.length);
  if(st.mode==="mic"&&wrong.length)msg+=` You played ${wrong.length} wrong note${wrong.length>1?"s":""}. Check the key signature and accidentals before the next run.`;
  return {items,hes,tricky,nFade,nWarn,msg,fade:st.fadeMode,onTime,played,right,wrong,score,mode:st.mode};
}
function median(a){const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)]}
function writtenMidi(e){return natMidi(e.step)+(e.alt||0)}
const PCN=["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"];
const midiName=m=>PCN[((Math.round(m)%12)+12)%12];
function labelAt(b){const w=st.ex.warnings.find(w=>b>=w.start-.51&&b<w.start+w.dur);return w?w.label:null}
function topLabel(list){const c={};list.forEach(it=>{const l=labelAt(it.e.abs);if(l)c[l]=(c[l]||0)+1});
  const k=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];if(!k)return "tricky spots";const l=k.toLowerCase();return l==="over the break"?"crossings over the break":l.endsWith("s")?l:l+"s"}
const FADES=["off","slow","next","beat3","start"];
const FADE_TXT={off:"stay on the page",slow:"fade slowly behind you",next:"disappear when you reach the next one",beat3:"disappear on beat 3",start:"disappear as soon as you start playing them"};
const FADE_SHORT={off:"Off",slow:"Slowly",next:"Next measure",beat3:"On beat 3",start:"On the downbeat"};
function fmtBeats(n){return n===1?"1 beat":(n%1?n.toFixed(1).replace(".5","½").replace(/^0/,""):n)+" beats"}
function beatName(abs){const inM=abs%4,b=Math.floor(inM+1e-6)+1,f=Math.round((inM%1)*4);return b+["","e","&","a"][f]}
function showReport(){
  const R=st.results;if(!R)return;
  $("#runKind").textContent=R.mode==="mic"?"Your run · microphone":R.mode==="duet"?"Your run · tapping with the music":"Your run · tap along";
  $("#tScore").textContent=R.score;
  $("#tOn").textContent=`${R.onTime}/${R.items.length}`;
  $("#tPitch").textContent=R.mode==="mic"?`${R.right}/${R.items.length}`:"–";
  $("#tPitchL").textContent=R.mode==="mic"?"Right notes":"Right notes (microphone only)";
  $("#tHes").textContent=R.hes.length;
  const ul=$("#spots");ul.innerHTML="";
  const probs=R.items.filter(it=>it.s==="late"||it.s==="miss"||it.p==="wrong");
  if(!probs.length){ul.innerHTML='<li><span class="chip plain">Clean</span>No problems this run.</li>'}
  probs.slice(0,8).forEach(it=>{const li=document.createElement("li"),l=labelAt(it.e.abs),bits=[];
    if(it.s==="miss")bits.push(R.mode==="mic"?"Not heard":"Stalled");else if(it.s==="late")bits.push(`${it.d.toFixed(2)} beat late`);
    if(it.p==="wrong")bits.push(`${bits.length?"w":"W"}rong note: heard ${midiName(it.heard+INST(st.ex.inst).semi)}, written ${midiName(writtenMidi(it.e))}`);
    li.innerHTML=`<span class="where">m.${it.e.m+1} beat ${beatName(it.e.abs)}</span><span>${bits.join(", ")}</span>`+(l?` <span class="chip">${l}</span>`:"");ul.appendChild(li)});
  if(probs.length>8){const li=document.createElement("li");li.innerHTML=`<span class="where"></span><span>+ ${probs.length-8} more</span>`;ul.appendChild(li)}
  const hb=$("#heardBox");if(hb){hb.hidden=R.mode!=="mic";if(R.mode==="mic"){const ol=$("#heardList"),semi=INST(st.ex.inst).semi;ol.innerHTML="";
    R.items.forEach(it=>{const li=document.createElement("li"),w=midiName(writtenMidi(it.e)),h=it.heard!=null?midiName(it.heard+semi):"–";
      li.className=it.s==="miss"?"miss":(it.p==="wrong"||it.s==="late")?"off":"";
      li.textContent=`m.${it.e.m+1} beat ${beatName(it.e.abs)}: written ${w}, heard ${it.s==="miss"?"nothing":h}`+(it.d!==undefined?`, ${it.d>=0?"+":""}${it.d.toFixed(2)} beat`:"");ol.appendChild(li)});
    $("#heardNote").textContent=`Allowed for a steady ${Math.round((st.latency||0)*1000)} ms delay. ${st.extraSounds||0} extra sound${st.extraSounds===1?"":"s"} ignored (breaths, key clicks, room noise).`}}
  $("#recText").textContent=R.msg+(R.mode==="mic"&&Math.abs(st.latency||0)>=.02?` (Sightline allowed for a steady ${Math.round(st.latency*1000)} ms delay from your speakers and microphone.)`:"");$("#applyBtn").hidden=false;
}
function clearReport(){
  $("#runKind").textContent="No run yet";["#tScore","#tOn","#tPitch","#tHes"].forEach(q=>$(q).textContent="–");
  $("#spots").innerHTML='<li><span class="chip plain">Ready</span>Press Start Tap Along or Play with Microphone to see where the reading breaks down.</li>';
  $("#recText").textContent="After a run, Sightline suggests a new look-ahead distance and reminder timing.";$("#applyBtn").hidden=true;
}

/* ---------- audio + clock ---------- */
let ctx=null,bus=null;
function audio(){if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){ctx=null}}if(ctx&&ctx.state==="suspended")ctx.resume();return ctx}
const clock=()=>ctx?ctx.currentTime:performance.now()/1000;
function click(t,acc){try{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=acc?1560:1040;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(acc?.45:.25,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.022);
  o.connect(g);g.connect(bus||ctx.destination);o.start(t);o.stop(t+.06)}catch(e){}}
function tick(){if(!ctx)return;try{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type="triangle";o.frequency.value=620;
  g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.08)}catch(e){}}

/* ---------- microphone ---------- */
let mic=null;
async function openMic(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error("This browser can't use the microphone. Try Chrome, Edge, Safari, or Firefox.");
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});
  const size=micLow()?4096:2048,src=ctx.createMediaStreamSource(stream),an=ctx.createAnalyser();an.fftSize=size;src.connect(an);
  mic={stream,src,an,buf:new Float32Array(size),noise:[],thr:.02,on:false,peak:0,dip:false,dipLvl:1,cur:null,curMidi:null,cand:null,pend:null,onsets:[]};
}
function closeMic(){if(!mic)return;try{mic.stream.getTracks().forEach(t=>t.stop());mic.src.disconnect()}catch(e){}mic=null}
// autocorrelation pitch detector for roughly 130–1400 Hz (covers the clarinet's sounding range)
// low instruments (tenor/bari sax, bass clarinet, bass clef brass and bassoon) need a longer window
const micLow=()=>{const i=INST(st.inst);return i.clef==="bass"||i.semi>=14};
// YIN pitch detector: robust for reeds and brass, whose overtones can fool simpler methods
function detect(buf,sr){
  let n=buf.length,rms=0;for(let i=0;i<n;i++)rms+=buf[i]*buf[i];rms=Math.sqrt(rms/n);
  if(rms<.004)return {rms,midi:null};
  let x=buf,fs=sr;
  if(n>=4096){const h=n>>1,y=new Float32Array(h);for(let i=0;i<h;i++)y[i]=(buf[2*i]+buf[2*i+1])*.5;x=y;fs=sr/2;n=h}
  const fmin=micLow()?38:95,fmax=1500,W=n>>1,tMin=Math.max(2,Math.floor(fs/fmax)),tMax=Math.min(W-2,Math.ceil(fs/fmin));
  const d=new Float32Array(tMax+2);
  for(let t=1;t<=tMax+1;t++){let sum=0;for(let i=0;i<W;i++){const v=x[i]-x[i+t];sum+=v*v}d[t]=sum}
  const c=new Float32Array(tMax+2);c[0]=1;let run=0;
  for(let t=1;t<=tMax+1;t++){run+=d[t];c[t]=run>0?d[t]*t/run:1}
  let T=-1;
  for(let t=tMin;t<=tMax;t++){if(c[t]<.15){while(t+1<=tMax&&c[t+1]<c[t])t++;T=t;break}}
  if(T<0){let bi=-1,bv=1;for(let t=tMin;t<=tMax;t++)if(c[t]<bv){bv=c[t];bi=t}if(bv<.35)T=bi}
  if(T<1)return {rms,midi:null};
  const a=c[T-1],b=c[T],cc=c[T+1],den=a-2*b+cc,sh=den?(a-cc)/(2*den):0,f=fs/(T+(isFinite(sh)&&Math.abs(sh)<1?sh:0));
  return {rms,midi:69+12*Math.log2(f/440)};
}
const SUSTAIN=4; // frames (~65 ms) a sound must last to count as a note; metronome clicks are much shorter
function shortRms(buf){let r=0;const n=buf.length,k=Math.min(512,n);for(let i=n-k;i<n;i++)r+=buf[i]*buf[i];return Math.sqrt(r/k)}
function micFrame(b){
  if(!mic)return;
  mic.an.getFloatTimeDomainData(mic.buf);
  const {midi}=detect(mic.buf,ctx.sampleRate),rms=shortRms(mic.buf),now=clock();
  $("#pad").style.setProperty("--lvl",Math.min(100,Math.round(rms*900))+"%");
  if(now<st.T0){mic.noise.push(rms);return} // quiet moment before the count-in: measure the room
  if(mic.noise.length){mic.thr=Math.max(.015,median(mic.noise)*4);mic.noise=[]}
  if(b<-.4)return; // ignore the count-in
  const lat=.012; // the short analysis window trails the sound slightly
  const confirm=(t,pv)=>{const o={t:t-lat,p:pv||[]};mic.onsets.push(o);mic.cur=o;mic.curMidi=null;flash()};
  if(!mic.on){if(rms>mic.thr){mic.on=true;mic.peak=rms;mic.dip=false;mic.pend={t:now,n:1,p:[]}}}
  else if(rms<mic.thr*.5){mic.on=false;mic.pend=null}
  else{
    mic.peak=Math.max(mic.peak,rms);
    if(mic.pend){mic.pend.n++;if(midi!==null)mic.pend.p.push(midi);
      if(mic.pend.n>=SUSTAIN){confirm(mic.pend.t,mic.pend.p);mic.pend=null}}
    else{
      if(rms<mic.peak*.45){mic.dip=true;mic.dipLvl=rms}
      else if(mic.dip&&rms>mic.dipLvl*1.8){mic.pend={t:now,n:1,p:[]};mic.peak=rms;mic.dip=false} // re-tongued note (still has to last)
      if(midi!==null&&mic.curMidi!==null&&Math.abs(midi-mic.curMidi)>=.7){ // slurred to a new pitch
        if(mic.cand&&Math.abs(midi-mic.cand.m)<.5){if(++mic.cand.n>=3){confirm(mic.cand.t,[midi]);mic.cand=null}}else mic.cand={m:midi,n:1,t:now}
      }else mic.cand=null}
  }
  if(mic.on&&!mic.pend&&midi!==null&&mic.cur){mic.cur.p.push(midi);if(mic.cur.p.length>=2)mic.curMidi=median(mic.cur.p)}
}
// after the run: line up what was heard with the written notes using timing and pitch,
// allowing for extra sounds and missed notes, and remove the steady speaker/microphone delay
const pcDist=(a,b)=>Math.abs((((a-b)%12)+18)%12-6);
function align(ons,notes,want,delay){
  const M=ons.length,N=notes.length,INF=1e9,SKIP_NOTE=2,SKIP_SOUND=1;
  const D=Array.from({length:M+1},()=>new Float64Array(N+1).fill(INF)),B=Array.from({length:M+1},()=>new Uint8Array(N+1));
  D[0][0]=0;
  for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){const v=D[i][j];if(v>=INF)continue;
    if(i<M&&j<N){const dt=ons[i].b-delay-notes[j].e.abs,tc=Math.min(4,(dt/.3)**2),pc=ons[i].p===null?.4:(pcDist(ons[i].p,want[j])<=.6?0:1.2);
      if(v+tc+pc<D[i+1][j+1]){D[i+1][j+1]=v+tc+pc;B[i+1][j+1]=1}}
    if(i<M&&v+SKIP_SOUND<D[i+1][j]){D[i+1][j]=v+SKIP_SOUND;B[i+1][j]=2}
    if(j<N&&v+SKIP_NOTE<D[i][j+1]){D[i][j+1]=v+SKIP_NOTE;B[i][j+1]=3}}
  const pairs=[];let i=M,j=N;
  while(i>0||j>0){const t=B[i][j];if(t===1){pairs.push([i-1,j-1]);i--;j--}else if(t===2)i--;else j--}
  pairs.reverse();pairs.cost=D[M][N];return pairs;
}
function micFinish(){
  const ex=st.ex,semi=INST(ex.inst).semi,notes=ex.events.map((e,i)=>({e,i})).filter(o=>!o.e.rest),want=notes.map(n=>writtenMidi(n.e)-semi);
  const ons=(mic?mic.onsets:[]).map(o=>{const fr=o.p.length>4?o.p.slice(2):o.p;return {b:(o.t-st.T0)/st.spb-4,p:fr.length?median(fr):null,frames:fr}});
  // phones, tablets, and Bluetooth can delay the sound by a lot, so try every delay from 0 to 1 second
  // and keep the one where what was heard fits the music best (timing and pitch together)
  let delay=0,pairs=align(ons,notes,want,0);
  if(ons.length){for(let ms=-100;ms<=1000;ms+=10){const d=ms/1000/st.spb,pr=align(ons,notes,want,d);if(pr.cost<pairs.cost){pairs=pr;delay=d}}
    const good=pairs.filter(([i,j])=>ons[i].p!==null&&pcDist(ons[i].p,want[j])<=.6).map(([i,j])=>ons[i].b-notes[j].e.abs);
    if(good.length>=4){const d2=median(good),pr=align(ons,notes,want,d2);if(pr.cost<=pairs.cost+.5){delay=d2;pairs=pr}}}
  st.latency=delay*st.spb;st.hits={};st.pitches={};st.extraSounds=ons.length-pairs.length;
  pairs.forEach(([i,j])=>{const n=notes[j];st.hits[n.i]=ons[i].b-delay-n.e.abs;st.pitches[n.i]=ons[i].frames});
}

const inFrame=(()=>{try{return window.self!==window.top}catch(e){return true}})();
function micError(err){
  const blockedHere=inFrame&&document.featurePolicy&&!document.featurePolicy.allowsFeature("microphone");
  if(blockedHere||(inFrame&&err&&err.name==="NotAllowedError"))return "This preview window isn't allowed to use the microphone, even when your browser allows it. Microphone mode works on the published Sightline website. Tap Along works here.";
  if(err&&err.name==="NotAllowedError")return "Microphone access is blocked. Click the lock or microphone icon in your browser's address bar, allow the microphone for this site, then try again.";
  if(err&&err.name==="NotFoundError")return "No microphone was found. Plug one in or check your computer's sound settings.";
  if(err&&err.name==="NotReadableError")return "Another app is using the microphone. Close it (for example a video call), then try again.";
  return (err&&err.message)||"Couldn't open the microphone.";
}
let testing=null;
async function micTest(){
  const btn=$("#micTest"),m=$("#micMsg");
  if(testing){clearTimeout(testing.t);cancelAnimationFrame(testing.raf);closeMic();testing=null;btn.textContent="Check microphone";m.textContent="";return}
  audio();if(!ctx)return;
  try{await openMic()}catch(err){m.className="note-msg err";m.textContent=micError(err);return}
  m.className="note-msg";btn.textContent="Stop check";testing={};let best=0;
  const loop=()=>{if(!mic)return;mic.an.getFloatTimeDomainData(mic.buf);const d=detect(mic.buf,ctx.sampleRate);best=Math.max(best,d.rms);
    const bar="▮".repeat(Math.min(20,Math.round(d.rms*200)))||"·";
    m.textContent=`Level ${bar}  ${d.midi!==null?"Hearing: "+midiName(d.midi+INST(st.inst).semi)+" (written)":"Play a long note…"}`;testing.raf=requestAnimationFrame(loop)};
  loop();
  testing.t=setTimeout(()=>{cancelAnimationFrame(testing.raf);closeMic();testing=null;btn.textContent="Check microphone";
    m.textContent=best<.01?"Sightline didn't hear anything. Check that the right microphone is selected in your computer's sound settings and that it isn't muted.":"Your microphone works. Press Play with Microphone when you're ready."},8000);
}

/* ---------- run control ---------- */
function setBusy(b){["#inst","#key","#focus","#genBtn"].forEach(q=>$(q).disabled=b);$("#origBtn").disabled=b||!st.rhythmEx;$("#applyBtn").disabled=b}
const PAD_IDLE="Press Tap Along or Tap with the Music, then tap here (or press Space) on every note";
const BTNS={listen:["#listenBtn","▶ Listen"],play:["#playBtn","Tap Along"],duet:["#duetBtn","Tap with the Music"],mic:["#micBtn","🎤 Play with Microphone"]};
const tapping=m=>m==="play"||m==="duet";
// a soft instrument-like tone at concert pitch, routed through the run's bus so Stop silences it
function tone(t,dur,midi){try{const f=440*Math.pow(2,(midi-69)/12),o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),g2=ctx.createGain();
  o.type="triangle";o2.type="sine";o.frequency.value=f;o2.frequency.value=f*2;g2.gain.value=.22;o2.connect(g2);g2.connect(g);o.connect(g);g.connect(bus||ctx.destination);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32,t+.02);g.gain.setValueAtTime(.32,t+Math.max(.03,dur*.75));g.gain.exponentialRampToValueAtTime(.0001,t+dur*.95);
  o.start(t);o2.start(t);o.stop(t+dur);o2.stop(t+dur)}catch(e){}}
async function start(mode){
  if(st.playing){stop(false);return}
  audio();if(!ctx){$("#micMsg").textContent="Sound isn't available in this browser.";return}
  if(mode==="mic"){
    $("#micMsg").className="note-msg";$("#micMsg").textContent="Asking for the microphone…";
    try{await openMic()}catch(err){$("#micMsg").className="note-msg err";$("#micMsg").textContent=micError(err);return}
    $("#micMsg").textContent=`Listening for ${INST(st.inst).name}. Play with the metronome; Sightline ignores the clicks. On a phone or tablet, keep it 3 to 6 feet from your bell, and use wired headphones for the metronome if you can.`;
  }
  st.mode=mode;st.hits={};st.pitches={};st.ptr=0;
  st.noteIdx=st.ex.events.map((e,i)=>e.rest?-1:i).filter(i=>i>=0);
  st.spb=60/st.tempo;st.T0=clock()+(mode==="mic"?.8:.25);
  bus=ctx.createGain();bus.connect(ctx.destination);
  const clicks=st.metro?4+st.ex.total:4;
  for(let k=0;k<clicks;k++)click(st.T0+k*st.spb,k%4===0);
  if(mode==="listen"||mode==="duet"){const semi=INST(st.ex.inst).semi;
    st.ex.events.forEach(e=>{if(!e.rest)tone(st.T0+(4+e.abs)*st.spb,e.dur*st.spb*.92,writtenMidi(e)-semi)})}
  st.playing=true;st.results=null;drawMarks();setBusy(true);
  Object.entries(BTNS).forEach(([m,[q]])=>{const b=$(q);if(m===mode)b.textContent="■ Stop";else b.disabled=true});
  const pad=$("#pad");pad.disabled=!tapping(mode);pad.classList.toggle("armed",mode!=="listen");pad.classList.toggle("listening",mode==="mic");
  pad.textContent=tapping(mode)?(mode==="duet"?"Tap along with the music on every note (or press Space)":"Tap here on every note (or press Space)"):mode==="mic"?"Listening… play your part":"Listen and follow the playhead. Count along in your head.";
  requestAnimationFrame(frame);
}
function frame(){
  if(!st.playing)return;
  const b=(clock()-st.T0)/st.spb-4;st.curB=b;
  const s=$("#status");s.classList.add("live");
  if(b<0)s.textContent=b<-4?"Get ready":"Count-in "+Math.min(4,Math.floor(b+4)+1);
  else{s.textContent=`m.${Math.min(st.ex.N,Math.floor(b/4)+1)} · beat ${Math.floor(b%4)+1}`;s.classList.toggle("pulse",(b%1)<.15)}
  setOverlay(b);
  if(st.mode==="mic")micFrame(b);
  if(b>st.ex.total+.7+(st.mode==="mic"?1.05/st.spb:0))stop(true);else requestAnimationFrame(frame); // mic: wait for delayed sound
}
function stop(done){
  st.playing=false;
  if(bus){try{bus.disconnect()}catch(e){}bus=null} // silences every metronome click still scheduled
  if(done&&st.mode==="mic")micFinish();
  closeMic();
  const s=$("#status");s.classList.remove("live","pulse");s.textContent=done?"Done":"Stopped";
  Object.values(BTNS).forEach(([q,label])=>{const b=$(q);b.textContent=label;b.disabled=false});setBusy(false);
  const pad=$("#pad");pad.disabled=true;pad.classList.remove("armed","listening");pad.style.removeProperty("--lvl");pad.textContent=PAD_IDLE;
  if(done&&st.mode==="listen"){$("#recText").textContent="Now it's your turn: try Tap with the Music, then Tap Along on your own.";render();return}
  if(done){st.results=scoreRun();st.lastResults=Object.assign({ex:st.ex},st.results);showReport();
    if(st.results.score===100&&window.sightlineCelebrate)window.sightlineCelebrate("Perfect run!",st.mode==="mic"?"Every note on time and every note right.":"Every note right on time.");
    if(st.mode==="mic"&&st.results.played===0){$("#micMsg").className="note-msg err";
      $("#micMsg").textContent="Sightline didn't hear any notes. Press Check microphone to test your input level, play closer to the microphone, and start playing right after the four count-in clicks."}}
  render();
}
// match a tap or a heard note (in beats) to the next expected note; returns its index or null
function matchHit(beat){
  const ex=st.ex,N=st.noteIdx;
  while(st.ptr<N.length){const e=ex.events[N[st.ptr]],d=beat-e.abs;
    if(d<-.3)return null;
    if(d>.6){st.ptr++;continue}
    const nx=N[st.ptr+1];if(nx!==undefined){const dn=beat-ex.events[nx].abs;if(d>.2&&Math.abs(dn)<Math.abs(d)){st.ptr++;continue}}
    st.hits[N[st.ptr]]=d;st.ptr++;return N[st.ptr-1]}
  return null;
}
function userTap(){
  if(!st.playing||!tapping(st.mode))return;
  tick();flash();matchHit((clock()-st.T0)/st.spb-4);
}
function flash(){const p=$("#pad");p.classList.add("hit");setTimeout(()=>p.classList.remove("hit"),90)}

function applyView(){
  st.labelExtra=0;
  const src=st.rhythmEx||st.base,ex=forInstrument(src,st.inst,st.key==="orig"?undefined:+st.key);
  st.ex=ex;st.results=null;
  $("#exTitle").textContent=`${ex.title} · ${INST(st.inst).name.split(" (")[0]} · ${keyName(ex.fifths)}${st.rhythmEx?" · new rhythms":""}`;
  $("#status").textContent="Ready";$("#origBtn").disabled=!st.rhythmEx;render();clearReport();
}
function keyMenu(){
  const orig=forInstrument(st.base,st.inst).fifths,ks=$("#key");ks.innerHTML="";
  const o0=document.createElement("option");o0.value="orig";o0.textContent=`Key: ${keyName(orig)} (original)`;ks.appendChild(o0);
  for(let f=-4;f<=4;f++){if(f===orig)continue;const o=document.createElement("option");o.value=f;o.textContent=`Key: ${keyName(f)}`;ks.appendChild(o)}
  st.key="orig";ks.value="orig";
}
function setBase(ex){
  st.base=ex;st.rhythmEx=null;keyMenu();applyView();
}
const FOCUS_NAME={dotted:"dotted rhythms",sync:"syncopation",six:"sixteenths",mixed:"a mix of tricky rhythms"};
function autoFocus(){
  const R=st.lastResults;if(!R||!R.tricky.length)return "mixed";
  const map={"Dotted rhythm":"dotted","Syncopation":"sync","Sixteenths":"six"},c={};
  R.tricky.forEach(it=>{const f=map[labelAtIn(R.ex,it.e.abs)];if(f)c[f]=(c[f]||0)+1});
  return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||"mixed";
}
function labelAtIn(ex,b){const w=ex.warnings.find(w=>b>=w.start-.51&&b<w.start+w.dur);return w?w.label:null}

/* ---------- wiring ---------- */
function syncOut(){$("#tempoOut").textContent=st.tempo+" bpm";
  $("#warnOut").textContent=st.warn?fmtBeats(st.warn)+" early":"Off"}
$("#tempo").addEventListener("input",e=>{st.tempo=+e.target.value;syncOut()});
$("#warn").addEventListener("input",e=>{st.warn=+e.target.value;syncOut();if(!st.playing)setOverlay(0)});
$("#key").addEventListener("change",e=>{st.key=e.target.value;applyView()});
$("#genBtn").addEventListener("click",()=>{
  const sel2=$("#focus").value,focus=sel2==="auto"?autoFocus():sel2;
  st.rhythmEx=rhythmize(st.base,focus,rng((Date.now()^Math.floor(Math.random()*1e9))&0x7fffffff));applyView();
  const msg=$("#optMsg");msg.className="note-msg";
  msg.textContent=`New rhythms built around ${FOCUS_NAME[focus]}${sel2==="auto"?(st.lastResults&&st.lastResults.tricky.length?", where the last run stalled":" (no run yet, so a mix)"):""}. Same notes, new rhythm. Press again for another version.`;
});
$("#origBtn").addEventListener("click",()=>{st.rhythmEx=null;applyView();$("#optMsg").textContent="Back to the original rhythms."});
$("#fadeMode").addEventListener("change",e=>{st.fadeMode=e.target.value});
$("#metro").addEventListener("change",e=>st.metro=e.target.checked);
$("#playBtn").addEventListener("click",()=>start("play"));
$("#listenBtn").addEventListener("click",()=>start("listen"));
$("#duetBtn").addEventListener("click",()=>start("duet"));
$("#micBtn").addEventListener("click",()=>{if(testing)micTest();start("mic")});
$("#micTest").addEventListener("click",micTest);
const instSel=$("#inst");INSTR.forEach(i=>{const o=document.createElement("option");o.value=i.id;o.textContent=i.name;instSel.appendChild(o)});
st.inst="bbcl";try{const v=localStorage.getItem("sightline-inst");if(v&&INSTR.some(i=>i.id===v))st.inst=v}catch(e){}
instSel.value=st.inst;
instSel.addEventListener("change",()=>{st.inst=instSel.value;try{localStorage.setItem("sightline-inst",st.inst)}catch(e){}keyMenu();applyView()});
$("#applyBtn").addEventListener("click",()=>{if(st.results){st.fadeMode=st.results.nFade;st.warn=st.results.nWarn;
  $("#fadeMode").value=st.fadeMode;$("#warn").value=st.warn;syncOut();st.results=null;render();clearReport();$("#recText").textContent=`Settings applied: measures ${FADE_TXT[st.fadeMode]}, reminders ${st.warn?fmtBeats(st.warn)+" early":"off"}. Play it again.`}});
$("#pad").addEventListener("pointerdown",e=>{e.preventDefault();userTap()});
document.addEventListener("keydown",e=>{if(e.code==="Space"&&st.playing&&tapping(st.mode)){e.preventDefault();if(!e.repeat)userTap()}});
let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{if(st.ex)render()},120)});

// initial state: the first piece, no run yet
syncOut();setBase(buildPiece(PIECES[st.pieceIdx]));
})();
