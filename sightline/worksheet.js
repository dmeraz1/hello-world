/* Sightline rhythm worksheet: 10 one-measure exercises in 4/4.
   Students name each note or rest and write the count where it starts. */
(function(){
const $=s=>document.querySelector(s);
const NS="http://www.w3.org/2000/svg";

/* token: [beats, answer value, display name] */
const T={
  w:[4,"whole","Whole note"], h:[2,"half","Half note"], dh:[3,"dhalf","Dotted half note"],
  q:[1,"quarter","Quarter note"], dq:[1.5,"dquarter","Dotted quarter note"],
  e:[.5,"eighth","Eighth note"], s:[.25,"sixteenth","Sixteenth note"],
  wr:[4,"wrest","Whole rest"], hr:[2,"hrest","Half rest"], qr:[1,"qrest","Quarter rest"], er:[.5,"erest","Eighth rest"]
};
const NAME_ORDER=["whole","half","dhalf","quarter","dquarter","eighth","sixteenth","wrest","hrest","qrest","erest"];
const NAME_TEXT={};Object.values(T).forEach(t=>NAME_TEXT[t[1]]=t[2]);

const EX=[
  {r:"w",            tip:"One note for the whole measure."},
  {r:"h h",          tip:"Two notes, two beats each."},
  {r:"q q h",        tip:"Quarter notes get one beat."},
  {r:"q qr q q",     tip:"A rest still takes up a beat. Count it!"},
  {r:"e e q e e q",  tip:"Two eighth notes fit in one beat: “1 &”."},
  {r:"dh q",         tip:"A dot adds half the note's value."},
  {r:"h qr e e",     tip:"Mix of long notes, a rest, and eighths."},
  {r:"dq e q q",     tip:"Dotted quarter = 1½ beats. The eighth lands on “&”."},
  {r:"s s s s q e e q", tip:"Four sixteenths in one beat: “1 e & a”."},
  {r:"q e q e q",    tip:"Syncopation: a note starts on “&” and is held across the beat."}
];
const SYL=["","e","&","a"];
function countOf(abs){const b=Math.floor(abs+1e-6)+1,f=Math.round((abs%1)*4);return b+SYL[f]}

EX.forEach(ex=>{let abs=0;ex.items=ex.r.split(" ").map(tok=>{const it={tok,abs,beats:T[tok][0],name:T[tok][1],count:countOf(abs)};abs+=it.beats;return it});
  if(Math.abs(abs-4)>1e-6)console.warn("Exercise does not add to 4 beats:",ex.r)});

/* ---------- drawing one measure on a one-line rhythm staff ---------- */
function el(tag,a,p){const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const W=560,H=120,LY=74,X0=70,X1=W-22;
const xOf=abs=>X0+14+(abs/4)*(X1-X0-34);
function drawRest(tok,x,g){
  if(tok==="wr")el("rect",{class:"rblock",x:x-7,y:LY-1,width:14,height:6},g);
  else if(tok==="hr")el("rect",{class:"rblock",x:x-7,y:LY-6,width:14,height:6},g);
  else if(tok==="qr")el("path",{class:"rest",d:`M${x-2} ${LY-17} l5 6 l-4 5 l5 7 c-5 -3 -8 1 -4 5`},g);
  else{el("circle",{class:"dot",cx:x-2,cy:LY-6,r:2.6},g);el("path",{class:"rest",d:`M${x-2} ${LY-5} c3 1 6 0 7 -3 l-5 15`},g)}
}
function drawMeasure(ex,svg){
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  el("line",{class:"rline",x1:8,x2:X1,y1:LY,y2:LY},svg);
  el("line",{class:"bar",x1:8,x2:8,y1:LY-14,y2:LY+14},svg);
  el("line",{class:"bar end",x1:X1,x2:X1,y1:LY-14,y2:LY+14},svg);
  el("line",{class:"bar",x1:X1-6,x2:X1-6,y1:LY-14,y2:LY+14},svg);
  // percussion clef + 4/4
  el("rect",{class:"rblock",x:18,y:LY-11,width:4,height:22},svg);el("rect",{class:"rblock",x:26,y:LY-11,width:4,height:22},svg);
  for(const yy of [LY-3,LY+17]){const t=el("text",{class:"tsig",x:42,y:yy,"text-anchor":"middle"},svg);t.textContent="4"}
  // beat grid labels so students can see where beats fall
  for(let b=0;b<4;b++){const t=el("text",{class:"beat",x:xOf(b)+6,y:H-6,"text-anchor":"middle"},svg);t.textContent="beat "+(b+1)}
  // beam groups within a beat
  const groups=[];let cur=null;
  ex.items.forEach((it,i)=>{const beat=Math.floor(it.abs+1e-6),ok=(it.tok==="e"||it.tok==="s")&&it.abs+it.beats<=beat+1+1e-6;
    if(ok&&cur&&cur.beat===beat&&cur.last===i-1){cur.ids.push(i);cur.last=i}else{cur=ok?{beat,ids:[i],last:i}:null;if(cur)groups.push(cur)}});
  const inG={};groups.forEach(g=>{if(g.ids.length>1)g.ids.forEach(i=>inG[i]=1)});
  const stemTop=LY-34;
  ex.items.forEach((it,i)=>{
    const x=xOf(it.abs)+6,g=el("g",{},svg);
    // number bubble
    el("circle",{class:"bub",cx:x,cy:14,r:9},g);const n=el("text",{class:"bubt",x:x,y:18,"text-anchor":"middle"},g);n.textContent=i+1;
    if(it.tok.endsWith("r")){drawRest(it.tok,x,g);return}
    const hollow=it.tok==="w"||it.tok==="h"||it.tok==="dh";
    el("ellipse",{class:"head"+(hollow?" hollow":""),cx:x,cy:LY,rx:6.2,ry:4.5,transform:`rotate(-20 ${x} ${LY})`},g);
    if(it.tok.startsWith("d"))el("circle",{class:"dot",cx:x+11,cy:LY-3,r:2},g);
    if(it.tok==="w")return;
    const sx=x+5.6;el("line",{class:"stem",x1:sx,x2:sx,y1:LY,y2:stemTop},g);
    if(!inG[i]&&(it.tok==="e"||it.tok==="s")){el("path",{class:"flag",d:`M${sx} ${stemTop} c1 6 9 8 7 17`},g);
      if(it.tok==="s")el("path",{class:"flag",d:`M${sx} ${stemTop+7} c1 6 9 8 7 17`},g)}
  });
  groups.filter(g=>g.ids.length>1).forEach(g=>{
    const xs=g.ids.map(i=>xOf(ex.items[i].abs)+6+5.6);
    el("rect",{class:"beam",x:xs[0]-.6,y:stemTop,width:xs[xs.length-1]-xs[0]+1.2,height:4.6},svg);
    for(let k=0;k<g.ids.length-1;k++)if(ex.items[g.ids[k]].tok==="s"&&ex.items[g.ids[k+1]].tok==="s")
      el("rect",{class:"beam",x:xs[k]-.6,y:stemTop+7.5,width:xs[k+1]-xs[k]+1.2,height:4.6},svg);
  });
}

/* ---------- build the worksheet ---------- */
const list=$("#exercises");
EX.forEach((ex,ei)=>{
  const art=document.createElement("article");art.className="card ex";art.id="ex"+(ei+1);
  art.innerHTML=`<div class="ex-head"><h2><span class="exn">${ei+1}</span>Exercise ${ei+1}</h2><span class="score" aria-live="polite"></span></div>
    <p class="hint">💡 ${ex.tip}</p>`;
  const svg=document.createElementNS(NS,"svg");svg.setAttribute("class","rhythm");svg.setAttribute("role","img");
  svg.setAttribute("aria-label",`Exercise ${ei+1}: a measure of 4/4 with ${ex.items.length} numbered note${ex.items.length>1?"s":""} or rests`);
  drawMeasure(ex,svg);art.appendChild(svg);
  const grid=document.createElement("div");grid.className="answers";
  ex.items.forEach((it,i)=>{
    const id=`e${ei}_${i}`,box=document.createElement("div");box.className="ans";
    box.innerHTML=`<span class="exn sm">${i+1}</span>
      <label for="${id}n" class="sr">Exercise ${ei+1}, symbol ${i+1}: name</label>
      <select id="${id}n" data-ans="${it.name}"><option value="">Name…</option>${NAME_ORDER.map(v=>`<option value="${v}">${NAME_TEXT[v]}</option>`).join("")}</select>
      <label for="${id}c" class="sr">Exercise ${ei+1}, symbol ${i+1}: count</label>
      <input id="${id}c" class="count" data-ans="${it.count}" placeholder="Count" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="6">
      <span class="key" hidden>${NAME_TEXT[it.name]} · <b>${it.count}</b></span>`;
    grid.appendChild(box)});
  art.appendChild(grid);list.appendChild(art);
});

/* ---------- checking ---------- */
function normCount(s){return s.toLowerCase().replace(/and|\+/g,"&").replace(/\s+/g,"").replace(/[.,]/g,"")}
function countOK(given,ans){
  const g=normCount(given);if(!g)return false;if(g===ans)return true;
  // allow just the syllable ("&", "e", "a") for off-beat notes, as many teachers write it
  const syl=ans.replace(/^\d/,"");return syl!==""&&g===syl;
}
function check(){
  let right=0,total=0;
  document.querySelectorAll(".ex").forEach(art=>{let r=0,t=0;
    art.querySelectorAll(".ans").forEach(box=>{
      const s=box.querySelector("select"),c=box.querySelector("input");
      const okN=s.value===s.dataset.ans,okC=countOK(c.value,c.dataset.ans);
      s.classList.toggle("right",okN);s.classList.toggle("wrong",!okN);
      c.classList.toggle("right",okC);c.classList.toggle("wrong",!okC);
      s.setAttribute("aria-invalid",!okN);c.setAttribute("aria-invalid",!okC);
      r+=okN+okC;t+=2});
    const sc=art.querySelector(".score");sc.textContent=`${r}/${t}`;sc.className="score "+(r===t?"full":"part");
    right+=r;total+=t});
  const pct=Math.round(100*right/total);
  $("#total").textContent=`${right} of ${total} correct (${pct}%)`+(pct===100?" 🎉 Perfect!":pct>=80?" 👏 Great work!":" Keep going, check the red boxes.");
  $("#total").hidden=false;
}
function clearAll(){
  if(!confirm("Clear all your answers?"))return;
  document.querySelectorAll(".ans select,.ans input").forEach(x=>{x.value="";x.classList.remove("right","wrong");x.removeAttribute("aria-invalid")});
  document.querySelectorAll(".score").forEach(s=>{s.textContent="";s.className="score"});
  $("#total").hidden=true;try{localStorage.removeItem(KEY)}catch(e){}
}
function toggleKey(){
  const on=$("#keyBtn").getAttribute("aria-pressed")!=="true";
  $("#keyBtn").setAttribute("aria-pressed",on);$("#keyBtn").textContent=on?"Hide answer key":"Show answer key";
  document.body.classList.toggle("show-key",on);
  document.querySelectorAll(".key").forEach(k=>k.hidden=!on);
}

/* ---------- remember a student's answers on this device ---------- */
const KEY="sightline-worksheet-v1";
function save(){try{const d={};document.querySelectorAll(".ans select,.ans input,.who input").forEach(x=>{if(x.value)d[x.id]=x.value});localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
try{const d=JSON.parse(localStorage.getItem(KEY)||"{}");for(const id in d){const x=document.getElementById(id);if(x)x.value=d[id]}}catch(e){}
document.addEventListener("input",e=>{if(e.target.closest(".ans,.who"))save()});
document.addEventListener("change",e=>{if(e.target.closest(".ans"))save()});

$("#checkBtn").addEventListener("click",check);
$("#clearBtn").addEventListener("click",clearAll);
$("#keyBtn").addEventListener("click",toggleKey);
$("#printBtn").addEventListener("click",()=>window.print());
})();
