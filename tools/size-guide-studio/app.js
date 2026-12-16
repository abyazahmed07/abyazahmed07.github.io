"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const status = message => { $("#status").textContent = message; };
const E = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function download(name, rows) {
  const safe = value => { const text = String(value ?? ""); return '"' + (/^[=+@-]/.test(text) ? "'" : "") + text.replaceAll('"','""') + '"'; };
  const url = URL.createObjectURL(new Blob([rows.map(row=>row.map(safe).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a"); link.href=url; link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

let guide=[];
const sample="39,6,7,245\n40,6.5,7.5,250\n41,7,8,257\n42,8,9,264\n43,9,10,273\n44,9.5,10.5,280";
function draw(){
 const unit=$("#unit").value;
 const divisor={mm:1,cm:10,in:25.4}[unit];
 $("#guide").innerHTML='<table><caption>'+E($("#preview-title").textContent)+'</caption><thead><tr><th scope="col">EU</th><th scope="col">UK</th><th scope="col">US</th><th scope="col">Foot length ('+unit+')</th></tr></thead><tbody>'+guide.map(([eu,uk,us,mm])=>'<tr><th scope="row">'+E(eu)+'</th><td>'+E(uk)+'</td><td>'+E(us)+'</td><td>'+(mm/divisor).toFixed(unit==="mm"?0:unit==="cm"?1:2)+'</td></tr>').join("")+'</tbody></table>';
}
function update(){
 const title=$("#guide-title").value.trim();
 const rows=$("#sizes").value.trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split(",").map(v=>v.trim()));
 if(!title||!rows.length||rows.some(row=>row.length!==4||row.some(n=>!n||!Number.isFinite(Number(n)))||Number(row[3])<=0||!Number.isInteger(Number(row[3])))){
   status("Enter a title and four numeric values per row. Foot length must be a positive whole number in millimetres.");return;
 }
 if(new Set(rows.map(row=>Number(row[0]))).size!==rows.length){status("Each EU size must appear only once.");return;}
 guide=rows.sort((a,b)=>Number(a[0])-Number(b[0]));
 $("#preview-title").textContent=title;draw();status("Size guide updated.");
}
$("#size-form").addEventListener("submit",e=>{e.preventDefault();update();});
$("#unit").addEventListener("change",draw);
$("#sample").addEventListener("click",()=>{$("#guide-title").value="Everyday footwear size guide";$("#sizes").value=sample;update();});
$("#copy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText($("#guide").innerHTML);status("Accessible table HTML copied.");}
 catch{status("Clipboard unavailable. Use Export CSV to save the measurements.");}
});
$("#export").addEventListener("click",()=>download("footwear-size-guide.csv",[["EU","UK","US","Foot length (mm)"],...guide]));
$("#sample").click();
