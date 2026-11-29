/* Sightline: Add Your Music.
   Students open a PDF or photo of their part and write counts on it, like a worksheet.
   Everything stays in the browser; counts are saved on this device per file. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
const MAX_PAGES=10;
const msg=$("#upMsg"),work=$("#workspace"),pagesEl=$("#pages");
let fileKey=null,adding=true;

function say(t,err){msg.className="note-msg"+(err?" err":"");msg.textContent=t}
function loadScript(src){return new Promise((ok,bad)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>bad(new Error("Couldn't load the PDF reader. Check your internet connection and try again."));document.head.appendChild(s)})}

/* ---------- open a file ---------- */
async function take(f){
  if(!f)return;
  if(/\.(musicxml|xml)$/i.test(f.name))return openXml(f);
  if(/\.mxl$/i.test(f.name))return say("That's a compressed MusicXML file. Export it again as uncompressed (.musicxml) to practice it in Sight-Reading Exercises.",true);
  const isPdf=f.type==="application/pdf"||/\.pdf$/i.test(f.name),isImg=/^image\//.test(f.type)||/\.(png|jpe?g|webp|gif|heic)$/i.test(f.name);
  if(!isPdf&&!isImg)return say("Please choose a PDF or a photo (JPG or PNG) of your part.",true);
  if(f.size>40e6)return say("That file is very large. Try a PDF of just your part.",true);
  say("Opening "+f.name+"…");window.SightlinePart.close();
  fileKey="sightline-part:"+f.name+":"+f.size;pagesEl.innerHTML="";
  try{
    if(isPdf)await renderPdf(f);else await renderImage(f);
  }catch(err){work.hidden=true;return say(err&&err.message?err.message:"Couldn't open that file.",true)}
  $("#partName").textContent=f.name;work.hidden=false;restore();
  say(`Opened ${f.name}. Click under a note to write its count.`);
  work.scrollIntoView({behavior:"smooth",block:"start"});
}
async function renderPdf(f){
  if(!window.pdfjsLib){await loadScript(PDFJS+"pdf.min.js");window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js"}
  const data=new Uint8Array(await f.arrayBuffer());
  let doc;try{doc=await window.pdfjsLib.getDocument({data}).promise}catch(e){throw new Error("That PDF couldn't be opened. It may be damaged or password-protected.")}
  const n=Math.min(doc.numPages,MAX_PAGES);
  for(let p=1;p<=n;p++){const page=await doc.getPage(p),vp1=page.getViewport({scale:1});
    const scale=Math.min(3,1600/vp1.width),vp=page.getViewport({scale});
    const c=document.createElement("canvas");c.width=Math.round(vp.width);c.height=Math.round(vp.height);
    await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
    addPage(c,p,n)}
  if(doc.numPages>MAX_PAGES)say(`Showing the first ${MAX_PAGES} pages of ${doc.numPages}.`);
}
function renderImage(f){return new Promise((ok,bad)=>{const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{addPage(img,1,1);ok()};img.onerror=()=>bad(new Error("That photo couldn't be opened. Try a JPG or PNG."));img.src=url})}
function addPage(media,num,total){
  const pg=document.createElement("div");pg.className="pg";pg.dataset.page=num;
  media.classList.add("pg-media");media.setAttribute("alt",`Page ${num} of your part`);
  const layer=document.createElement("div");layer.className="pg-layer";layer.setAttribute("aria-label",`Page ${num} of ${total}: click under a note to add a count`);
  pg.append(media,layer);
  if(total>1){const lab=document.createElement("span");lab.className="pg-num";lab.textContent=`Page ${num} of ${total}`;pg.appendChild(lab)}
  pagesEl.appendChild(pg);
}
let lastXml=null;
function openXml(f){const r=new FileReader();
  r.onload=()=>{const text=String(r.result),res=window.SightlinePart.open(f.name,text,f.size);
    if(!res.ok){$("#xmlWork").hidden=true;return say(res.error,true)}
    work.hidden=true;lastXml={name:f.name,text};
    const m=res.part.measures,fits=m.length<=16&&m.every(x=>x.beats===4&&x.btype===4)&&!m.some(x=>x.events.some(e=>e.tuplet));
    $("#toTrainer").hidden=!fits;
    say(`Opened ${f.name}. Press Play to hear it, then write the count under every note.`);
    $("#xmlWork").scrollIntoView({behavior:"smooth",block:"start"})};
  r.onerror=()=>say("Couldn't read that file. Try choosing it again.",true);
  r.readAsText(f)}
$("#toTrainer").addEventListener("click",()=>{if(!lastXml)return;
  try{sessionStorage.setItem("sightline-pending-part",JSON.stringify(lastXml))}catch(e){return say("Your browser blocked passing the file along.",true)}
  location.href="exercises.html#s1"});

/* ---------- count boxes ---------- */
function makeBox(layer,x,y,text){
  const b=document.createElement("span");b.className="cbox";b.style.left=(x*100)+"%";b.style.top=(y*100)+"%";
  b.innerHTML=`<span class="grip" title="Drag to move" aria-hidden="true"></span><input maxlength="8" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" aria-label="Count">`;
  const inp=b.querySelector("input");inp.value=text||"";fit(inp);layer.appendChild(b);return inp;
}
function fit(inp){inp.style.width=Math.max(3,inp.value.length+1)+"ch"}
const undo=[];
pagesEl.addEventListener("pointerdown",e=>{if(e.target.classList.contains("grip"))startDrag(e)});
pagesEl.addEventListener("click",e=>{
  const layer=e.target.closest(".pg-layer");if(!layer||!adding||e.target.closest(".cbox"))return;
  const r=layer.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  const inp=makeBox(layer,x,y,"");undo.push(inp.parentNode);inp.focus();
});
pagesEl.addEventListener("input",e=>{if(e.target.tagName==="INPUT"){fit(e.target);save()}});
pagesEl.addEventListener("focusout",e=>{const t=e.target;if(t.tagName==="INPUT"&&!t.value.trim()){t.parentNode.remove();save()}});
pagesEl.addEventListener("keydown",e=>{const t=e.target;if(t.tagName!=="INPUT")return;
  if(e.key==="Enter"||e.key===" "){e.preventDefault();t.blur()}
  else if(e.key==="Escape"){t.value="";t.blur()}});
function startDrag(e){
  const box=e.target.parentNode,layer=box.parentNode,r=layer.getBoundingClientRect();e.preventDefault();
  const move=ev=>{box.style.left=Math.min(100,Math.max(0,(ev.clientX-r.left)/r.width*100))+"%";box.style.top=Math.min(100,Math.max(0,(ev.clientY-r.top)/r.height*100))+"%"};
  const up=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);save()};
  window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);
}

/* ---------- toolbar ---------- */
function setMode(on){adding=on;$("#modeBtn").setAttribute("aria-pressed",on);$("#modeBtn").textContent=on?"Adding counts: on":"Adding counts: off";work.classList.toggle("adding",on)}
$("#modeBtn").addEventListener("click",()=>setMode(!adding));
$("#undoBtn").addEventListener("click",()=>{while(undo.length){const b=undo.pop();if(b.isConnected){b.remove();save();return}}});
$("#clearAll").addEventListener("click",()=>{if(!confirm("Remove all the counts you've written on this part?"))return;$$(".cbox").forEach(b=>b.remove());save()});
$("#printBtn").addEventListener("click",()=>window.sightlinePrint([pagesEl],"Sightline - "+($("#partName").textContent||"my part"),"",t=>say(t)));
let zoom=1;function setZoom(z){zoom=Math.min(2,Math.max(.6,z));pagesEl.style.setProperty("--zoom",zoom);$("#zoomOut").textContent=Math.round(zoom*100)+"%"}
$("#zIn").addEventListener("click",()=>setZoom(zoom+.2));$("#zOut").addEventListener("click",()=>setZoom(zoom-.2));
$("#newFile").addEventListener("click",()=>{work.hidden=true;$("#drop").scrollIntoView({behavior:"smooth"})});

/* ---------- save / restore on this device ---------- */
function save(){if(!fileKey)return;try{const d=$$(".cbox").map(b=>{const pg=b.closest(".pg");
  return [+pg.dataset.page,parseFloat(b.style.left)/100,parseFloat(b.style.top)/100,b.querySelector("input").value]}).filter(r=>r[3].trim());
  localStorage.setItem(fileKey,JSON.stringify(d));$("#saveNote").textContent=d.length?`${d.length} count${d.length>1?"s":""} saved on this device.`:""}catch(e){}}
function restore(){try{const d=JSON.parse(localStorage.getItem(fileKey)||"[]");
  d.forEach(([p,x,y,t])=>{const layer=$(`.pg[data-page="${p}"] .pg-layer`);if(layer)makeBox(layer,x,y,t)});
  $("#saveNote").textContent=d.length?`Welcome back: ${d.length} saved count${d.length>1?"s":""} restored.`:""}catch(e){}}

/* ---------- file picker + drag and drop ---------- */
const inp=$("#upFile"),drop=$("#drop");
inp.addEventListener("change",()=>{take(inp.files&&inp.files[0]);inp.value=""});
["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("over")}));
["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("over")}));
drop.addEventListener("drop",e=>take(e.dataTransfer.files&&e.dataTransfer.files[0]));
setMode(true);setZoom(1);
})();
