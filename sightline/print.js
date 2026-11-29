/* Sightline: printing that also works inside embedded previews.
   On the website, this opens the browser's print window. Inside a frame that blocks printing
   (such as a preview), it saves a print-ready HTML file instead, which prints when opened. */
(function(){
const inFrame=(()=>{try{return window.self!==window.top}catch(e){return true}})();
function cssText(){let css="";for(const sh of document.styleSheets){try{for(const r of sh.cssRules)css+=r.cssText+"\n"}catch(e){}}return css}
function freeze(node){
  const c=node.cloneNode(true);
  // keep typed answers and drawn pages
  const ins=node.querySelectorAll("input,select"),cins=c.querySelectorAll("input,select");
  ins.forEach((el,i)=>{const t=cins[i];if(el.tagName==="SELECT")t.querySelectorAll("option").forEach(o=>o.toggleAttribute("selected",o.value===el.value));else t.setAttribute("value",el.value)});
  const cv=node.querySelectorAll("canvas"),ccv=c.querySelectorAll("canvas");
  cv.forEach((el,i)=>{const img=document.createElement("img");try{img.src=el.toDataURL("image/jpeg",.9)}catch(e){}img.className=el.className;ccv[i].replaceWith(img)});
  c.querySelectorAll("img").forEach(img=>{if(img.src.startsWith("blob:")){const orig=[...node.querySelectorAll("img")].find(o=>o.src===img.src);
    if(orig){try{const k=document.createElement("canvas");k.width=orig.naturalWidth;k.height=orig.naturalHeight;k.getContext("2d").drawImage(orig,0,0);img.src=k.toDataURL("image/jpeg",.9)}catch(e){}}}});
  return c.outerHTML;
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c])}
async function sightlinePrint(nodes,title,bodyClass,say){
  if(!inFrame){window.print();return}
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&family=Noto+Music&display=swap">
<style>${cssText()}</style><style>body{background:#fff;margin:0;padding:24px}.no-print{display:none!important}.paper{display:flex!important;box-shadow:none;margin:0 auto 24px}</style></head>
<body class="${esc(bodyClass||"")}">${nodes.map(freeze).join("\n")}<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),400))<\/script></body></html>`;
  let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){}
  if(!dl){say&&say("Printing isn't available in this preview window. It works on the published Sightline website.");return}
  try{await dl.save({filename:title.replace(/[^\w\- ]+/g,"").trim().replace(/\s+/g,"-")+".html",data:html});
    say&&say("Saved a print-ready file. Open it and your browser's print window appears (choose “Save as PDF” to make a PDF).")}
  catch(e){if(e&&e.code!=="declined")say&&say("Couldn't save the printable file here. Printing works on the published Sightline website.")}
}
window.sightlinePrint=sightlinePrint;
})();
