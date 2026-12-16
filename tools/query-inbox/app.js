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

const storeKey="abyaz-query-inbox-v1";
const sample=[["Delivery timing","Can I check the expected delivery date?","Delivery","Normal"],["Exchange request","I received a different size from the one I ordered.","Returns","High"],["Size availability","Will size 42 be back in stock?","Product","Normal"]];
const states=["Open","In progress","Resolved"];
const newId=()=>globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random().toString(36);
function seed(){return sample.map(([subject,message,category,priority],i)=>({id:newId(),subject,message,category,priority,owner:"",state:"Open",created:Date.now()-i*3600000}));}
let tickets;
try {tickets=JSON.parse(localStorage.getItem(storeKey)||"null");}catch{}
if(!Array.isArray(tickets))tickets=seed();
function save(){try{localStorage.setItem(storeKey,JSON.stringify(tickets));}catch{status("Storage is unavailable. Changes last until you refresh.");}}
function render(){
  const text=$("#search").value.trim().toLowerCase(), filter=$("#filter").value;
  $("#metrics").innerHTML=states.map(state=>'<div><strong>'+tickets.filter(x=>x.state===state).length+'</strong>'+state+'</div>').join("");
  const shown=tickets.filter(x=>(filter==="All"||x.state===filter)&&[x.subject,x.message,x.category,x.owner].join(" ").toLowerCase().includes(text));
  $("#queue").innerHTML=shown.length?shown.map(item=>`<article class="ticket" data-ticket="${E(item.id)}"><p class="eyebrow">${E(item.category)} · ${E(item.priority)} · ${Math.max(0,Math.floor((Date.now()-item.created)/3600000))}h old</p><h3>${E(item.subject)}</h3><p>${E(item.message)}</p><div class="field-pair"><label>Status<select data-key="state">${states.map(s=>'<option'+(s===item.state?' selected':'')+'>'+s+'</option>').join("")}</select></label><label>Assigned to<input data-key="owner" value="${E(item.owner)}" maxlength="60" placeholder="Unassigned"></label></div></article>`).join(""):"<p>No matching queries.</p>";
}
$("#ticket").addEventListener("submit",e=>{
 e.preventDefault();const form=e.currentTarget,data=new FormData(form);
 const subject=data.get("subject").trim(),message=data.get("message").trim();
 if(!subject||!message){status("Enter a subject and message.");return;}
 tickets.unshift({id:newId(),subject,message,category:data.get("category"),priority:data.get("priority"),owner:"",state:"Open",created:Date.now()});
 form.reset();$("#search").value="";$("#filter").value="All";status("Query added.");save();render();
});
$("#queue").addEventListener("change",e=>{
 const input=e.target.closest("[data-key]");if(!input)return;
 const item=tickets.find(x=>x.id===input.closest("[data-ticket]").dataset.ticket);
 if(!item)return;
 item[input.dataset.key]=input.value.trim();status("Query updated.");save();render();
});
$("#search").addEventListener("input",render);$("#filter").addEventListener("change",render);
$("#reset").addEventListener("click",()=>{if(!confirm("Replace this browser’s queue with the sample records?"))return;tickets=seed();$("#filter").value="All";$("#search").value="";status("Sample queue restored.");save();render();});
$("#export").addEventListener("click",()=>download("query-inbox.csv",[["Subject","Message","Category","Priority","Owner","Status","Created"],...tickets.map(x=>[x.subject,x.message,x.category,x.priority,x.owner,x.state,new Date(x.created).toISOString()])]));
render();
