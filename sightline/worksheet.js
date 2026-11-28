/* Sightline rhythm worksheets.
   10 exercises × 10 measures of 4/4. Every exercise mixes quarter notes, half notes,
   triplets, sixteenths and syncopation, getting busier from exercise 1 to 10.
   For each measure students type the RHYTHM (letter codes) and the COUNTS. */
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

/* ---------- notation: one measure on a one-line rhythm staff ---------- */
function el(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const W=360,H=104,LY=70,X0=10,X1=W-8;
const xOf=abs=>X0+16+(abs/48)*(X1-X0-30);
function drawRest(tok,x,g){
  if(tok==="wr")el("rect",{class:"rblock",x:x-7,y:LY-1,width:14,height:6},g);
  else if(tok==="hr")el("rect",{class:"rblock",x:x-7,y:LY-6,width:14,height:6},g);
  else if(tok==="qr")el("path",{class:"rest",d:`M${x-2} ${LY-17} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},g);
  else{el("circle",{class:"dot",cx:x-2,cy:LY-6,r:2.6},g);el("path",{class:"rest",d:`M${x-2} ${LY-5} c3 1 6 0 7 -3 l-5 15`},g)}
}
function drawMeasure(ms,svg,last){
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  el("line",{class:"rline",x1:X0,x2:X1,y1:LY,y2:LY},svg);
  el("line",{class:"bar",x1:X0,x2:X0,y1:LY-14,y2:LY+14},svg);
  el("line",{class:"bar"+(last?" end":""),x1:X1,x2:X1,y1:LY-14,y2:LY+14},svg);
  if(last)el("line",{class:"bar",x1:X1-6,x2:X1-6,y1:LY-14,y2:LY+14},svg);
  for(let b=0;b<4;b++){const t=el("text",{class:"beat",x:xOf(b*TPB)+5,y:H-4,"text-anchor":"middle"},svg);t.textContent=b+1}
  const items=ms.items,stemTop=LY-34;
  // beam groups: eighths, sixteenths, triplets inside one beat
  const groups=[];let cur=null;
  items.forEach((it,i)=>{const beat=Math.floor(it.abs/TPB),end=it.abs+SYM[it.tok][0];
    const ok=["e","s","t"].includes(it.tok)&&end<=(beat+1)*TPB;
    if(ok&&cur&&cur.beat===beat&&cur.last===i-1){cur.ids.push(i);cur.last=i}else{cur=ok?{beat,ids:[i],last:i}:null;if(cur)groups.push(cur)}});
  const inG={};groups.forEach(g=>{if(g.ids.length>1)g.ids.forEach(i=>inG[i]=1)});
  items.forEach((it,i)=>{
    const x=xOf(it.abs)+5,g=el("g",{},svg);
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
    const xs=g.ids.map(i=>xOf(items[i].abs)+5+5.3),toks=g.ids.map(i=>items[i].tok);
    el("rect",{class:"beam",x:xs[0]-.6,y:stemTop,width:xs[xs.length-1]-xs[0]+1.2,height:4.4},svg);
    toks.forEach((t,k)=>{if(t!=="s")return;const y=stemTop+7;
      if(toks[k+1]==="s")el("rect",{class:"beam",x:xs[k]-.6,y,width:xs[k+1]-xs[k]+1.2,height:4.4},svg);
      else if(toks[k-1]!=="s"){const dir=k===0?1:-1,x0=dir>0?xs[k]-.6:xs[k]-8;el("rect",{class:"beam",x:x0,y,width:8.6,height:4.4},svg)}});
    if(toks[0]==="t"){const mid=(xs[0]+xs[xs.length-1])/2,t=el("text",{class:"tup",x:mid,y:stemTop-5,"text-anchor":"middle"},svg);t.textContent="3"}
  });
}

/* ---------- reading what students type ---------- */
const BASE={w:"w",whole:"w",h:"h",half:"h",q:"q",quarter:"q",qtr:"q",e:"e",eighth:"e","8":"e","8th":"e",eigth:"e",
  s:"s",sixteenth:"s","16":"s","16th":"s",t:"t",trip:"t",triplet:"t",triplets:"t","3":"t"};
function parseRhythm(str){
  const raw=str.toLowerCase().replace(/notes?/g," ").split(/[\s,;|/]+/).filter(Boolean),out=[];
  for(let i=0;i<raw.length;i++){let t=raw[i];
    if(t==="rest"||t==="rests"){if(out.length)out[out.length-1].rest=true;continue}
    let dotted=false,rest=false;
    if(t==="dotted"||t==="dot"||t==="d"){if(i+1<raw.length){dotted=true;t=raw[++i]}}
    if(/^dotted/.test(t)){dotted=true;t=t.slice(6)}
    if(/rest$/.test(t)){rest=true;t=t.slice(0,-4)}
    else if(/^[whqes]\.?r$/.test(t)){rest=true;t=t.slice(0,-1)}
    if(t.endsWith(".")){dotted=true;t=t.slice(0,-1)}
    if(/^d[hq]$/.test(t)){dotted=true;t=t.slice(1)}
    const b=BASE[t];out.push(b?{b,dotted,rest}:{bad:raw[i]});
  }
  return out.map(o=>o.bad?"?":(o.dotted?"d":"")+o.b+(o.rest?"r":""));
}
const SYLALT={"":[""],e:["e"],"&":["&"],a:["a"],trip:["trip","tri","la","&"],let:["let","le","li","a"]};
function countTokens(str){
  return str.toLowerCase().replace(/[()]/g," ").replace(/and|\+/g,"&").split(/[\s,;\-]+/).filter(Boolean);
}
function countMatch(tok,ans){
  const m=ans.match(/^(\d)(.*)$/),beat=m[1],syl=m[2];
  const t=tok.match(/^(\d?)([a-z&]*)$/);if(!t)return false;
  if(t[1]&&t[1]!==beat)return false;
  if(!t[1]&&syl==="")return false; // on-beat notes need the beat number
  return SYLALT[syl].includes(t[2]);
}
function checkMeasure(ms,rhy,cnt){
  const want=ms.items.map(it=>it.tok);
  const got=parseRhythm(rhy);
  let rOK=got.length===want.length&&got.every((g,i)=>g===want[i]),rMsg="";
  if(!rhy.trim())rMsg="Type the rhythm.";
  else if(!rOK){const bad=got.findIndex((g,i)=>g!==want[i]);
    rMsg=got.includes("?")?`“${rhy.split(/[\s,]+/).filter(Boolean)[got.indexOf("?")]||"?"}” isn't a rhythm code.`:
      got.length!==want.length&&(bad===-1||bad>=Math.min(got.length,want.length))?`There are ${want.length} notes and rests in this measure. You typed ${got.length}.`:`Check symbol ${bad+1}.`}
  const ct=countTokens(cnt),wantC=ms.items.map(it=>it.count);
  let cOK=ct.length===wantC.length&&ct.every((t,i)=>countMatch(t,wantC[i])),cMsg="";
  if(!cnt.trim())cMsg="Type the counts.";
  else if(!cOK){const bad=ct.findIndex((t,i)=>i<wantC.length&&!countMatch(t,wantC[i]));
    cMsg=ct.length!==wantC.length&&bad===-1?`Write one count for each of the ${wantC.length} notes and rests. You wrote ${ct.length}.`:`Check count ${bad+1}.`}
  return {rOK,cOK,rMsg,cMsg};
}

/* ---------- build the page ---------- */
const tabs=$("#exTabs"),holder=$("#exercises");
EXS.forEach((ex,ei)=>{
  const b=document.createElement("button");b.className="extab";b.type="button";b.dataset.i=ei;
  b.setAttribute("aria-controls","ex"+ex.n);b.innerHTML=`<span>${ex.n}</span><small class="tabscore"></small>`;
  b.setAttribute("aria-label","Exercise "+ex.n);tabs.appendChild(b);
  const sec=document.createElement("section");sec.className="exsheet";sec.id="ex"+ex.n;sec.setAttribute("aria-labelledby","h"+ex.n);
  sec.innerHTML=`<div class="ex-head"><div><span class="eyebrow">${LEVEL(ex.n)} · 10 measures · 4/4</span><h2 id="h${ex.n}">Exercise ${ex.n}</h2></div><span class="score" aria-live="polite"></span></div>`;
  const grid=document.createElement("div");grid.className="mgrid";
  ex.measures.forEach((ms,mi)=>{
    const id=`x${ex.n}m${mi+1}`,c=document.createElement("div");c.className="mcell";
    c.innerHTML=`<div class="mnum">m. ${mi+1}</div>`;
    const svg=document.createElementNS(NS,"svg");svg.setAttribute("class","rhythm");svg.setAttribute("role","img");
    svg.setAttribute("aria-label",`Exercise ${ex.n}, measure ${mi+1}`);drawMeasure(ms,svg,mi===ex.measures.length-1);c.appendChild(svg);
    const f=document.createElement("div");f.className="mfields";
    f.innerHTML=`<label><span>Rhythm</span><input id="${id}r" class="rin" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next"${mi===0?' placeholder="e.g. Q E E H"':""}></label>
      <label><span>Counts</span><input id="${id}c" class="cin" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"${mi===0?' placeholder="e.g. 1 2 & 3"':""}></label>
      <p class="mmsg" aria-live="polite"></p>
      <p class="key" hidden><b>${ms.items.map(i=>i.code).join(" ")}</b><span>${ms.items.map(i=>i.count).join("  ")}</span></p>`;
    c.appendChild(f);grid.appendChild(c);
  });
  sec.appendChild(grid);holder.appendChild(sec);
});

let active=0;
function show(i){active=i;$$(".exsheet").forEach((s,k)=>s.classList.toggle("on",k===i));
  $$(".extab").forEach((b,k)=>{b.classList.toggle("on",k===i);b.setAttribute("aria-current",k===i?"true":"false")});
  $("#prevBtn").disabled=i===0;$("#nextBtn").disabled=i===EXS.length-1;
  try{localStorage.setItem(KEY+"-active",i)}catch(e){}}
tabs.addEventListener("click",e=>{const b=e.target.closest(".extab");if(b)show(+b.dataset.i)});
$("#prevBtn").addEventListener("click",()=>{show(Math.max(0,active-1));$("#exTabs").scrollIntoView({block:"start"})});
$("#nextBtn").addEventListener("click",()=>{show(Math.min(EXS.length-1,active+1));$("#exTabs").scrollIntoView({block:"start"})});

function checkEx(ei){
  const ex=EXS[ei],sec=$("#ex"+ex.n);let r=0,c=0;
  ex.measures.forEach((ms,mi)=>{const id=`x${ex.n}m${mi+1}`,ri=document.getElementById(id+"r"),ci=document.getElementById(id+"c");
    const res=checkMeasure(ms,ri.value,ci.value);
    [[ri,res.rOK],[ci,res.cOK]].forEach(([inp,ok])=>{inp.classList.toggle("right",ok);inp.classList.toggle("wrong",!ok);inp.setAttribute("aria-invalid",!ok)});
    ri.closest(".mcell").querySelector(".mmsg").textContent=[res.rMsg,res.cMsg].filter(Boolean).join(" ");
    r+=res.rOK;c+=res.cOK});
  const sc=sec.querySelector(".score"),tot=r+c;sc.textContent=`Rhythm ${r}/10 · Counts ${c}/10`;sc.className="score "+(tot===20?"full":"part");
  const tb=$$(".extab")[ei].querySelector(".tabscore");tb.textContent=`${tot}/20`;$$(".extab")[ei].classList.toggle("done",tot===20);
  return tot;
}
$("#checkBtn").addEventListener("click",()=>{const t=checkEx(active);
  $("#total").hidden=false;$("#total").textContent=`Exercise ${EXS[active].n}: ${t} of 20 correct`+(t===20?" 🎉 Perfect! Try the next one.":t>=16?" 👏 Almost there. Fix the red boxes.":" Keep going. Read the hints under the red boxes.")});
$("#clearBtn").addEventListener("click",()=>{if(!confirm(`Clear your answers for Exercise ${EXS[active].n}?`))return;
  $$(`#ex${EXS[active].n} input`).forEach(i=>{i.value="";i.classList.remove("right","wrong");i.removeAttribute("aria-invalid")});
  $$(`#ex${EXS[active].n} .mmsg`).forEach(m=>m.textContent="");
  const sc=$(`#ex${EXS[active].n} .score`);sc.textContent="";sc.className="score";$$(".extab")[active].querySelector(".tabscore").textContent="";
  $("#total").hidden=true;save()});
$("#keyBtn").addEventListener("click",()=>{const on=$("#keyBtn").getAttribute("aria-pressed")!=="true";
  $("#keyBtn").setAttribute("aria-pressed",on);$("#keyBtn").textContent=on?"Hide answer key":"Show answer key";
  $$(".key").forEach(k=>k.hidden=!on)});
function printIt(all){document.body.classList.toggle("print-all",all);window.print()}
window.addEventListener("afterprint",()=>document.body.classList.remove("print-all"));
$("#printOne").addEventListener("click",()=>printIt(false));
$("#printAll").addEventListener("click",()=>printIt(true));

// Enter jumps to the next box, so students can type straight through
holder.addEventListener("keydown",e=>{if(e.key!=="Enter"||e.target.tagName!=="INPUT")return;e.preventDefault();
  const ins=$$(`#ex${EXS[active].n} input`),k=ins.indexOf(e.target);if(k>=0&&k<ins.length-1)ins[k+1].focus();else $("#checkBtn").focus()});

/* ---------- remember answers on this device ---------- */
const KEY="sightline-worksheets-v2";
function save(){try{const d={};$$(".exsheet input,.who input").forEach(x=>{if(x.value)d[x.id]=x.value});localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
try{const d=JSON.parse(localStorage.getItem(KEY)||"{}");for(const id in d){const x=document.getElementById(id);if(x)x.value=d[id]}}catch(e){}
document.addEventListener("input",e=>{if(e.target.closest(".exsheet,.who"))save()});
let start=0;try{start=Math.min(9,Math.max(0,+localStorage.getItem(KEY+"-active")||0))}catch(e){}
const hash=location.hash.match(/^#ex(\d+)$/);if(hash)start=Math.min(9,Math.max(0,+hash[1]-1));
show(start);
})();
