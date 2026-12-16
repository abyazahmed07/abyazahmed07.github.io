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

let pageURL="", outline=[];
function update(){
  const title=$("#title").value.trim(), description=$("#description").value.trim();
  $("#title-preview").textContent=title;$("#desc-preview").textContent=description;
  $("#url-preview").textContent=pageURL;
  $("#lengths").textContent=`Title ${title.length} characters · Description ${description.length} characters. Search engines may rewrite or truncate either.`;
}
function generate(){
  const form=$("#brief"), data=new FormData(form);
  const phrase=data.get("phrase").trim(), brand=data.get("brand").trim(), benefit=data.get("benefit").trim();
  if(!phrase||!brand||!benefit){status("Add a target phrase, site name, and page benefit.");return;}
  try{const url=new URL(data.get("url"));if(!["https:","http:"].includes(url.protocol))throw Error();pageURL=url.href;}
  catch{status("Enter an HTTP or HTTPS page URL.");return;}
  $("#title").value=phrase+" | "+brand;
  $("#description").value=benefit.replace(/[.!?]?$/,".")+" Explore "+phrase.toLowerCase()+" at "+brand+".";
  outline=[phrase,"What to look for","Compare available options","Frequently asked questions"];
  $("#outline").innerHTML=outline.map(item=>"<li>"+E(item)+"</li>").join("");
  update();status("Draft ready. Edit the wording before publishing.");
}
$("#brief").addEventListener("submit",e=>{e.preventDefault();generate();});
for(const id of ["#title","#description"])$(id).addEventListener("input",update);
$("#sample").addEventListener("click",()=>{
  const fields=$("#brief").elements;
  for(const [key,value] of Object.entries({phrase:"Everyday walking shoes",brand:"Example Footwear",url:"https://example.com/walking-shoes",benefit:"Compare lightweight walking shoes for daily wear"}))fields[key].value=value;
  generate();
});
$("#copy").addEventListener("click",async()=>{
  const value=["Title: "+$("#title").value,"Meta description: "+$("#description").value,"URL: "+pageURL,"Outline: "+outline.join(" / ")].join("\n");
  try{await navigator.clipboard.writeText(value);status("Brief copied.");}
  catch{status("Clipboard unavailable. Select and copy the editable draft fields.");}
});
$("#sample").click();
