/* Sightline rhythm worksheets.
   10 exercises × 10 measures of 4/4. Every exercise mixes quarter notes, half notes,
   triplets, sixteenths and syncopation, getting busier from exercise 1 to 10.
   Each exercise is one continuous line of music; students write the count under every note and rest. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const NS="http://www.w3.org/2000/svg";
const TPB=12; // ticks per beat (lets eighths, sixteenths and triplets all be whole numbers)

/* symbol: ticks, answer code shown to students */
const SYM={w:[48,"W"],h:[24,"H"],dh:[36,"H."],q:[12,"Q"],dq:[18,"Q."],e:[6,"E"],s:[3,"S"],t:[4,"T"],
  wr:[48,"WR"],hr:[24,"HR"],qr:[12,"QR"],er:[6,"ER"]};

/* rhythm cells: [tokens, tags] */
const C={
  Q:[["q"],"quarter"], QR:[["qr"],""], EE:[["e","e"],""], T3:[["t","t","t"],"triplet"],
  S4:[["s","s","s","s"],"six"], ESS:[["e","s","s"],"six"], SSE:[["s","s","e"],"six"],
  SES:[["s","e","s"],"six sync"], ERE:[["er","e"],"sync"],
  H:[["h"],"half"], EQE:[["e","q","e"],"sync"], DQE:[["dq","e"],""], HR:[["hr"],""],
  EQQE:[["e","q","q","e"],"sync"]
};
const cellTicks=k=>C[k][0].reduce((a,t)=>a+SYM[t][0],0);

function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* weights for filling measures; harder cells grow with the exercise number (1–10) */
function weights(n){return{
  Q:9-n*.4, EE:6, H:5-n*.25, QR:1+n*.15, T3:1+n*.35, S4:.6+n*.35, ESS:n>=3?n*.3:0, SSE:n>=3?n*.3:0,
  SES:n>=5?n*.3:0, ERE:n>=4?n*.25:0, EQE:.8+n*.3, DQE:n>=2?.5+n*.2:0, HR:n>=3?.4:0, EQQE:n>=6?n*.18:0}}
function pick(r,w,allowed){let tot=0;const ks=Object.keys(w).filter(k=>w[k]>0&&allowed(k));ks.forEach(k=>tot+=w[k]);
  let x=r()*tot;for(const k of ks){x-=w[k];if(x<=0)return k}return ks[ks.length-1]}

function fillMeasure(r,w,first){
  const cells=[];let pos=0;
  while(pos<48){const left=48-pos;
    const k=pick(r,w,k=>{const t=cellTicks(k);if(t>left)return false;
      if(t===24&&pos%24!==0)return false; if(t===36&&pos!==0)return false;
      if(first&&k==="QR"&&pos===0)return false; return true});
    cells.push(k);pos+=cellTicks(k)}
  return cells;
}
function buildExercise(n){
  const r=rng(9001+n*77),w=weights(n),N=10;let tries=0;
  while(true){tries++;
    const ms=[];
    for(let m=0;m<N-1;m++)ms.push(fillMeasure(r,w,m===0));
    ms.push(r()<.5?["H","H"]:r()<.5?["Q","Q","H"]:["EE","Q","H"]);
    // plant the required rhythms in measures 2–9 so every exercise has all of them
    const need=[["T3"],[n>=4?"ESS":"S4"],[n>=6?"SES":"EQE","Q"],["H"]];
    const slots=[1,2,3,4,5,6,7,8].sort(()=>r()-.5);
    need.forEach((cells,i)=>{const m=slots[i],at=r()<.5?0:2;const cur=ms[m];
      // rebuild the measure: required cells in one half, random fill in the other
      const req=cells.reduce((a,k)=>a+cellTicks(k),0);
      if(req>24){ms[m]=cells.concat(["Q"]);return}
      const other=[];let p=0;while(p+req<48&&p<24){const k=pick(r,w,k=>{const t=cellTicks(k);return t<=24-p&&!(t===24&&p%24!==0)&&t!==36});other.push(k);p+=cellTicks(k)}
      const fillReq=cells.slice();let q=req;while(q<24){fillReq.push("Q");q+=12}
      ms[m]=at===0?fillReq.concat(other):other.concat(fillReq);
    });
    const flat=ms.flat(),has=tag=>flat.some(k=>C[k][1].includes(tag));
    if((has("quarter")&&has("half")&&has("triplet")&&has("six")&&has("sync"))||tries>20)return ms.map(cellsToMeasure);
  }
}
function cellsToMeasure(cells){let abs=0;const items=[];
  cells.forEach(k=>C[k][0].forEach(tok=>{items.push({tok,abs,code:SYM[tok][1],count:countOf(abs)});abs+=SYM[tok][0]}));
  if(abs!==48)console.warn("Measure is not 4 beats",cells);
  return {cells,items};
}
const SUB={0:"",3:"e",4:"trip",6:"&",8:"let",9:"a"};
function countOf(abs){return (Math.floor(abs/TPB)+1)+SUB[abs%TPB]}

const EXS=[];for(let n=1;n<=10;n++)EXS.push({n,measures:buildExercise(n)});
const LEVEL=n=>n<=3?"Getting started":n<=6?"Building up":n<=8?"Challenge":"Expert";

/* ---------- notation: measures laid out as one continuous line of music ---------- */
function el(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const H=96,LY=62,PRE_FIRST=58,PRE=10,POST=10;
function slotPx(){const w=$(".paper")?$(".paper").clientWidth:800;return w<520?38:w<760?44:50}
function drawRest(tok,x,g){
  if(tok==="wr")el("rect",{class:"rblock",x:x-7,y:LY-1,width:14,height:6},g);
  else if(tok==="hr")el("rect",{class:"rblock",x:x-7,y:LY-6,width:14,height:6},g);
  else if(tok==="qr")el("path",{class:"rest",d:`M${x-2} ${LY-17} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},g);
  else{el("circle",{class:"dot",cx:x-2,cy:LY-6,r:2.6},g);el("path",{class:"rest",d:`M${x-2} ${LY-5} c3 1 6 0 7 -3 l-5 15`},g)}
}
function measureEl(ex,mi,slot){
  const ms=ex.measures[mi],first=mi===0,last=mi===ex.measures.length-1,pre=first?PRE_FIRST:PRE;
  const W=pre+ms.items.length*slot+POST;
  const box=document.createElement("div");box.className="meas";box.style.width=W+"px";
  const svg=document.createElementNS(NS,"svg");svg.setAttribute("class","rhythm");svg.setAttribute("width",W);svg.setAttribute("height",H);
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.setAttribute("role","img");
  svg.setAttribute("aria-label",`Measure ${mi+1}: ${ms.items.length} notes and rests`);
  el("line",{class:"rline",x1:0,x2:W,y1:LY,y2:LY},svg);
  if(first){el("line",{class:"bar",x1:1,x2:1,y1:LY-14,y2:LY+14},svg);
    el("rect",{class:"rblock",x:10,y:LY-11,width:4,height:22},svg);el("rect",{class:"rblock",x:18,y:LY-11,width:4,height:22},svg);
    for(const yy of [LY-3,LY+17]){const t=el("text",{class:"tsig",x:38,y:yy,"text-anchor":"middle"},svg);t.textContent="4"}}
  el("line",{class:"bar"+(last?" end":""),x1:W-1.5,x2:W-1.5,y1:LY-14,y2:LY+14},svg);
  if(last)el("line",{class:"bar",x1:W-7,x2:W-7,y1:LY-14,y2:LY+14},svg);
  const mn=el("text",{class:"mnum",x:pre-4,y:12},svg);mn.textContent=mi+1;
  const xs=ms.items.map((_,i)=>pre+slot*(i+.5)),stemTop=LY-30;
  const groups=[];let cur=null;
  ms.items.forEach((it,i)=>{const beat=Math.floor(it.abs/TPB),end=it.abs+SYM[it.tok][0];
    const ok=["e","s","t"].includes(it.tok)&&end<=(beat+1)*TPB;
    if(ok&&cur&&cur.beat===beat&&cur.last===i-1){cur.ids.push(i);cur.last=i}else{cur=ok?{beat,ids:[i],last:i}:null;if(cur)groups.push(cur)}});
  const inG={};groups.forEach(g=>{if(g.ids.length>1)g.ids.forEach(i=>inG[i]=1)});
  ms.items.forEach((it,i)=>{
    const x=xs[i]-3,g=el("g",{class:"nt"},svg);
    if(it.tok.endsWith("r")){drawRest(it.tok,x,g);return}
    const hollow=["w","h","dh"].includes(it.tok);
    el("ellipse",{class:"head"+(hollow?" hollow":""),cx:x,cy:LY,rx:5.8,ry:4.3,transform:`rotate(-20 ${x} ${LY})`},g);
    if(it.tok==="dq"||it.tok==="dh")el("circle",{class:"dot",cx:x+10,cy:LY-3,r:1.9},g);
    if(it.tok==="w")return;
    const sx=x+5.3;el("line",{class:"stem",x1:sx,x2:sx,y1:LY,y2:stemTop},g);
    if(!inG[i]&&["e","s","t"].includes(it.tok)){el("path",{class:"flag",d:`M${sx} ${stemTop} c1 6 9 8 7 17`},g);
      if(it.tok==="s")el("path",{class:"flag",d:`M${sx} ${stemTop+7} c1 6 9 8 7 17`},g)}
  });
  groups.filter(g=>g.ids.length>1).forEach(g=>{
    const bx=g.ids.map(i=>xs[i]-3+5.3),toks=g.ids.map(i=>ms.items[i].tok);
    el("rect",{class:"beam",x:bx[0]-.6,y:stemTop,width:bx[bx.length-1]-bx[0]+1.2,height:4.4},svg);
    toks.forEach((t,k)=>{if(t!=="s")return;const y=stemTop+7;
      if(toks[k+1]==="s")el("rect",{class:"beam",x:bx[k]-.6,y,width:bx[k+1]-bx[k]+1.2,height:4.4},svg);
      else if(toks[k-1]!=="s"){const dir=k===0?1:-1,x0=dir>0?bx[k]-.6:bx[k]-8;el("rect",{class:"beam",x:x0,y,width:8.6,height:4.4},svg)}});
    if(toks[0]==="t"){const mid=(bx[0]+bx[bx.length-1])/2,t=el("text",{class:"tup",x:mid,y:stemTop-5,"text-anchor":"middle"},svg);t.textContent="3"}
  });
  box.appendChild(svg);
  const row=document.createElement("div");row.className="cnts";row.style.paddingLeft=pre+"px";
  ms.items.forEach((it,i)=>{const id=`x${ex.n}m${mi+1}n${i+1}`,wrap=document.createElement("span");wrap.className="cslot";wrap.style.width=slot+"px";
    wrap.innerHTML=`<input id="${id}" class="cin" data-ans="${it.count}" data-m="${mi}" data-i="${i}"${it.tok.endsWith("r")?' data-rest="1"':""} autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="9" enterkeyhint="next" aria-label="Exercise ${ex.n}, measure ${mi+1}, ${it.tok.endsWith("r")?"rest":"note"} ${i+1}: count"><span class="ans" hidden>${keyText(it.count,it.tok.endsWith("r"))}</span>`;
    row.appendChild(wrap)});
  box.appendChild(row);
  return box;
}

/* ---------- checking ---------- */
const SYSTEMS={
  standard:{name:"Standard",alt:{"":[""],e:["e"],"&":["&"],a:["a"],trip:["trip","tri","&"],let:["let","le","a"]},show:{"":"",e:"e","&":"&",a:"a",trip:"trip",let:"let"},
    dir:'<span class="mono">1 e &amp; a</span> for sixteenths, <span class="mono">1 &amp;</span> for eighths, <span class="mono">1 trip let</span> for triplets'},
  eastman:{name:"Eastman",alt:{"":[""],e:["ta"],"&":["te"],a:["ta"],trip:["la"],let:["li"]},show:{"":"",e:"ta","&":"te",a:"ta",trip:"la",let:"li"},
    dir:'<span class="mono">1 ta te ta</span> for sixteenths, <span class="mono">1 te</span> for eighths, <span class="mono">1 la li</span> for triplets'}
};
let SYS="standard";try{const v=localStorage.getItem("sightline-count-system");if(SYSTEMS[v])SYS=v}catch(e){}
const shown=ans=>{const m=ans.match(/^(\d)(.*)$/);return m[1]+SYSTEMS[SYS].show[m[2]]};
const keyText=(ans,rest)=>rest?`(${shown(ans)})`:shown(ans); // rests are written in parentheses
function countMatch(given,ans){
  let tok=given.toLowerCase().replace(/[()\s]/g,"");if(SYS==="standard")tok=tok.replace(/and|\+|n$/g,"&");if(!tok)return false;
  const m=ans.match(/^(\d)(.*)$/),beat=m[1],syl=m[2];
  const t=tok.match(/^(\d?)([a-z&]*)$/);if(!t)return false;
  if(t[1]&&t[1]!==beat)return false;
  if(!t[1]&&syl==="")return false; // on-beat notes need the beat number
  return SYSTEMS[SYS].alt[syl].includes(t[2]);
}

/* ---------- build the page ---------- */
const tabs=$("#exTabs"),holder=$("#exercises");
let SLOT=0;
EXS.forEach((ex,ei)=>{
  const b=document.createElement("button");b.className="extab";b.type="button";b.dataset.i=ei;
  b.innerHTML=`<span>${ex.n}</span><small class="tabscore"></small>`;b.setAttribute("aria-label","Exercise "+ex.n);tabs.appendChild(b);
  const pg=document.createElement("article");pg.className="paper";pg.id="ex"+ex.n;pg.setAttribute("aria-labelledby","h"+ex.n);
  pg.innerHTML=`<header class="paper-head">
      <div class="paper-title"><span class="paper-kicker">Sightline · Rhythm Counting</span><h2 id="h${ex.n}">Exercise ${ex.n}</h2><span class="paper-level">${LEVEL(ex.n)} · 10 measures · 4/4</span></div>
      <div class="paper-who"><label>Name<input class="wName"></label><label>Date<input class="wDate"></label><label>Period<input class="wClass"></label></div>
    </header>
    <p class="paper-inst"><b>Directions:</b> Write the count under every note and rest using the <b class="sysname">${SYSTEMS[SYS].name}</b> system: <span class="sysdir">${SYSTEMS[SYS].dir}</span>. Write rest counts in parentheses, like <span class="mono">(3)</span>.</p>
    <div class="flow" role="group" aria-label="Exercise ${ex.n} music"></div>
    <footer class="paper-foot"><span class="score" aria-live="polite"></span><span>Sightline</span></footer>`;
  holder.appendChild(pg);
});
function layout(){const s=slotPx();if(s===SLOT)return;layoutFor(s);restore()}

let active=0,keyOn=false;
function show(i){active=i;$$(".paper").forEach((s,k)=>s.classList.toggle("on",k===i));
  $$(".extab").forEach((b,k)=>{b.classList.toggle("on",k===i);b.setAttribute("aria-current",k===i?"true":"false")});
  $("#prevBtn").disabled=i===0;$("#nextBtn").disabled=i===EXS.length-1;$("#total").hidden=true;
  if(SLOT)layoutFor(SLOT);
  try{localStorage.setItem(KEY+"-active",i)}catch(e){}}
tabs.addEventListener("click",e=>{const b=e.target.closest(".extab");if(b)show(+b.dataset.i)});
$("#prevBtn").addEventListener("click",()=>show(Math.max(0,active-1)));
$("#nextBtn").addEventListener("click",()=>show(Math.min(EXS.length-1,active+1)));

function checkEx(ei){
  const ex=EXS[ei],pg=$("#ex"+ex.n);let right=0,total=0;const badMeasures=new Set();
  pg.querySelectorAll(".cin").forEach(inp=>{
    const ok=countMatch(inp.value,inp.dataset.ans),empty=!inp.value.trim();
    inp.classList.toggle("right",ok);inp.classList.toggle("wrong",!ok&&!empty);inp.classList.toggle("empty",empty);
    inp.setAttribute("aria-invalid",!ok);
    const m=+inp.dataset.m,i=+inp.dataset.i,note=pg.querySelectorAll(".meas")[m].querySelectorAll(".nt")[i];
    if(note){note.classList.toggle("bad",!ok);note.classList.toggle("good",ok)}
    if(!ok)badMeasures.add(m+1);right+=ok;total++});
  pg.querySelectorAll(".meas").forEach((mEl,m)=>mEl.classList.toggle("has-bad",badMeasures.has(m+1)));
  const sc=pg.querySelector(".score");sc.textContent=`Score: ${right} / ${total}`;
  $$(".extab")[ei].querySelector(".tabscore").textContent=`${right}/${total}`;$$(".extab")[ei].classList.toggle("done",right===total);
  return {right,total,bad:[...badMeasures]};
}
$("#checkBtn").addEventListener("click",()=>{const r=checkEx(active),t=$("#total");t.hidden=false;
  t.className="total "+(r.right===r.total?"good":"");
  t.textContent=r.right===r.total?`Exercise ${EXS[active].n}: all ${r.total} counts correct. Great work. Try the next exercise.`:
    `Exercise ${EXS[active].n}: ${r.right} of ${r.total} counts correct. Wrong or missing counts are marked in red in measure${r.bad.length>1?"s":""} ${r.bad.join(", ")}.`;
  const firstBad=$(`#ex${EXS[active].n} .cin.wrong, #ex${EXS[active].n} .cin.empty`);if(firstBad)firstBad.scrollIntoView({block:"center",behavior:"smooth"});
  if(r.right===r.total&&window.sightlineCelebrate)window.sightlineCelebrate("Perfect score!",`Exercise ${EXS[active].n}: all ${r.total} counts correct.`)});
$("#clearBtn").addEventListener("click",()=>{if(!confirm(`Clear your counts for Exercise ${EXS[active].n}?`))return;
  const pg=$(`#ex${EXS[active].n}`);pg.querySelectorAll(".cin").forEach(i=>{i.value="";i.classList.remove("right","wrong","empty");i.removeAttribute("aria-invalid")});
  pg.querySelectorAll(".nt,.meas").forEach(n=>n.classList.remove("bad","good","has-bad"));
  pg.querySelector(".score").textContent="";$$(".extab")[active].querySelector(".tabscore").textContent="";$$(".extab")[active].classList.remove("done");
  $("#total").hidden=true;save()});
function setSystem(v){
  SYS=v;try{localStorage.setItem("sightline-count-system",v)}catch(e){}
  $$(".sysbtn").forEach(b=>b.setAttribute("aria-pressed",b.dataset.sys===v));
  $$(".sysname").forEach(x=>x.textContent=SYSTEMS[v].name);$$(".sysdir").forEach(x=>x.innerHTML=SYSTEMS[v].dir);
  $$(".cslot").forEach(c=>{const i=c.querySelector(".cin");c.querySelector(".ans").textContent=keyText(i.dataset.ans,i.dataset.rest)});
  // marks from the other system no longer apply
  $$(".cin").forEach(i=>{i.classList.remove("right","wrong","empty");i.removeAttribute("aria-invalid")});
  $$(".nt,.meas").forEach(n=>n.classList.remove("bad","good","has-bad"));$$(".paper .score").forEach(x=>x.textContent="");
  $$(".tabscore").forEach(x=>x.textContent="");$$(".extab").forEach(x=>x.classList.remove("done"));$("#total").hidden=true;
}
$$(".sysbtn").forEach(b=>b.addEventListener("click",()=>setSystem(b.dataset.sys)));
function showKey(on){keyOn=on;$("#keyBtn").setAttribute("aria-pressed",on);$("#keyBtn").textContent=on?"Hide answer key":"Show answer key";
  $$(".cslot .ans").forEach(k=>k.hidden=!on);document.body.classList.toggle("key-on",on)}
$("#keyBtn").addEventListener("click",()=>showKey(!keyOn));
function printIt(all){document.body.classList.toggle("print-all",all);layoutFor(40,!all);
  const nodes=all?$$(".paper"):[$(`#ex${EXS[active].n}`)];
  window.sightlinePrint(nodes,all?"Sightline worksheets 1-10":`Sightline worksheet ${EXS[active].n}`,all?"print-all":"",t=>{const x=$("#total");x.hidden=false;x.className="total good";x.textContent=t})
    .finally(()=>{document.body.classList.remove("print-all");SLOT=0;layout()})}
$("#printOne").addEventListener("click",()=>printIt(false));
$("#printAll").addEventListener("click",()=>printIt(true));

// typing flow: Space, Enter or Tab moves to the next note; Backspace in an empty box goes back
holder.addEventListener("keydown",e=>{const t=e.target;if(!t.classList.contains("cin"))return;
  const ins=[...t.closest(".paper").querySelectorAll(".cin")],k=ins.indexOf(t);
  if(e.key===" "||e.key==="Enter"){e.preventDefault();if(k<ins.length-1)ins[k+1].focus();else $("#checkBtn").focus()}
  else if(e.key==="Backspace"&&!t.value&&k>0){e.preventDefault();ins[k-1].focus()}
  else if(e.key==="ArrowRight"&&t.selectionStart===t.value.length&&k<ins.length-1){e.preventDefault();ins[k+1].focus()}
  else if(e.key==="ArrowLeft"&&t.selectionStart===0&&k>0){e.preventDefault();ins[k-1].focus()}});
holder.addEventListener("input",e=>{const t=e.target;if(t.classList.contains("cin")){t.classList.remove("right","wrong","empty");
  const n=t.closest(".meas").querySelectorAll(".nt")[+t.dataset.i];if(n)n.classList.remove("bad","good")}});

/* ---------- remember answers on this device ---------- */
const KEY="sightline-worksheets-v3";
function save(){try{const d={};$$(".cin").forEach(x=>{if(x.value)d[x.id]=x.value});
  ["wName","wDate","wClass"].forEach(c=>{const v=$("."+c).value;if(v)d[c]=v});localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function restore(){try{const d=JSON.parse(localStorage.getItem(KEY)||"{}");
  for(const id in d){const x=document.getElementById(id);if(x&&!x.value)x.value=d[id]}
  ["wName","wDate","wClass"].forEach(c=>{if(d[c])$$("."+c).forEach(i=>i.value=d[c])})}catch(e){}}
document.addEventListener("input",e=>{const c=["wName","wDate","wClass"].find(c=>e.target.classList.contains(c));
  if(c)$$("."+c).forEach(i=>{if(i!==e.target)i.value=e.target.value});if(e.target.closest(".paper"))save()});

layout();setSystem(SYS);
let start=0;try{start=Math.min(9,Math.max(0,+localStorage.getItem(KEY+"-active")||0))}catch(e){}
const hash=location.hash.match(/^#ex(\d+)$/);if(hash)start=Math.min(9,Math.max(0,+hash[1]-1));
show(start);
let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(layout,150)});
window.addEventListener("beforeprint",()=>layoutFor(40,!document.body.classList.contains("print-all")));
function layoutFor(s,justifyOn=true){SLOT=s;const saved={};$$(".cin").forEach(i=>{saved[i.id]=[i.value,i.className]});
  EXS.forEach(ex=>{const flow=$(`#ex${ex.n} .flow`);flow.innerHTML="";ex.measures.forEach((_,mi)=>flow.appendChild(measureEl(ex,mi,s)))});
  $$(".cin").forEach(i=>{if(saved[i.id]){i.value=saved[i.id][0];i.className=saved[i.id][1]}});
  if(justifyOn)justify(EXS[active]);showKey(keyOn)}
// stretch each full line of music to the page width, like engraved music (the last line stays natural)
function justify(ex){
  const flow=$(`#ex${ex.n} .flow`);if(!flow||!flow.offsetParent)return;
  const W=flow.clientWidth,ms=[...flow.children],lines=[];let top=null;
  ms.forEach((m,i)=>{if(m.offsetTop!==top){lines.push([]);top=m.offsetTop}lines[lines.length-1].push(i)});
  const vals={};flow.querySelectorAll(".cin").forEach(i=>vals[i.id]=[i.value,i.className]);
  const bad=new Set();ms.forEach((m,mi)=>m.querySelectorAll(".nt").forEach((n,k)=>{if(n.classList.contains("bad"))bad.add(mi+":"+k)}));
  lines.slice(0,-1).forEach(line=>{
    const used=line.reduce((a,i)=>a+ms[i].offsetWidth,0),notes=line.reduce((a,i)=>a+ex.measures[i].items.length,0);
    const extra=(W-used-1)/notes;if(extra<=0)return;
    line.forEach(i=>flow.replaceChild(measureEl(ex,i,SLOT+extra),ms[i]));
  });
  flow.querySelectorAll(".cin").forEach(i=>{if(vals[i.id]){i.value=vals[i.id][0];i.className=vals[i.id][1]}});
  [...flow.children].forEach((m,mi)=>m.querySelectorAll(".nt").forEach((n,k)=>{if(bad.has(mi+":"+k))n.classList.add("bad")}));
}
window.addEventListener("afterprint",()=>{SLOT=0;layout()});
})();
