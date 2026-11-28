/* Sightline: hand a MusicXML file to the Sight-Reading Exercises page (stays in this browser tab). */
(function(){
const inp=document.getElementById("upFile"),drop=document.getElementById("drop"),msg=document.getElementById("upMsg");
function fail(t){msg.className="note-msg err";msg.textContent=t}
function take(f){
  if(!f)return;
  if(/\.mxl$/i.test(f.name))return fail("That's a compressed .mxl file. Export it again and choose uncompressed MusicXML (.musicxml or .xml).");
  if(!/\.(musicxml|xml)$/i.test(f.name))return fail("Please choose a MusicXML file ending in .musicxml or .xml.");
  if(f.size>3e6)return fail("That file is very large. Export a single part instead of the full score.");
  const r=new FileReader();
  r.onload=()=>{const text=String(r.result);
    if(!/<score-partwise|<score-timewise/.test(text))return fail("That file doesn't look like MusicXML. Try exporting it again.");
    try{sessionStorage.setItem("sightline-pending-part",JSON.stringify({name:f.name,text}))}
    catch(e){return fail("Your browser blocked saving the file for the next page. Use “Load your own part” on the Sight-Reading Exercises page instead.")}
    msg.className="note-msg";msg.textContent="Loaded! Opening Sight-Reading Exercises…";
    location.href="exercises.html#s1"};
  r.onerror=()=>fail("Couldn't read that file. Try choosing it again.");
  r.readAsText(f);
}
inp.addEventListener("change",()=>{take(inp.files&&inp.files[0]);inp.value=""});
["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("over")}));
["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("over")}));
drop.addEventListener("drop",e=>take(e.dataTransfer.files&&e.dataTransfer.files[0]));
})();
