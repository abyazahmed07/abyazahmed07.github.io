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

const fields=[["spend","Spend"],["revenue","Revenue"],["conversions","Conversions"],["clicks","Clicks"],["impressions","Impressions"]];
$("#periods").innerHTML=["Previous","Current"].map((label,p)=>'<fieldset class="stack"><legend>'+label+'</legend>'+fields.map(([key,title])=>'<label>'+title+'<input type="number" min="0" step="'+(["spend","revenue"].includes(key)?".01":"1")+'" required name="'+p+key+'"></label>').join("")+'</fieldset>').join("");
let exportRows=[];
function compare(){
  const data=new FormData($("#campaign"));const currency=$("#currency").value;
  const money=new Intl.NumberFormat("en",{style:"currency",currency,maximumFractionDigits:2});
  const value=(p,k)=>Number(data.get(p+k));
  if([0,1].some(p=>value(p,"clicks")>value(p,"impressions"))){status("Clicks cannot exceed impressions.");return;}
  const ratio=(a,b)=>b>0?a/b:null;
  const measures=[
    ["Spend",p=>value(p,"spend"),x=>money.format(x)],
    ["Revenue",p=>value(p,"revenue"),x=>money.format(x)],
    ["Conversions",p=>value(p,"conversions"),x=>String(x)],
    ["CPA",p=>ratio(value(p,"spend"),value(p,"conversions")),x=>money.format(x)],
    ["ROAS",p=>ratio(value(p,"revenue"),value(p,"spend")),x=>x.toFixed(2)+"×"],
    ["CTR",p=>ratio(value(p,"clicks"),value(p,"impressions")),x=>(x*100).toFixed(2)+"%"]
  ];
  exportRows=measures.map(([name,get,format])=>{
    const a=get(0),b=get(1);const delta=a!==null&&b!==null&&a!==0?(b-a)/a*100:null;
    return [name,a===null?"—":format(a),b===null?"—":format(b),delta===null?"—":(delta>0?"+":"")+delta.toFixed(1)+"%"];
  });
  $("#comparison").innerHTML='<table><thead><tr><th>Measure</th><th>Previous</th><th>Current</th><th>Change</th></tr></thead><tbody>'+exportRows.map(row=>'<tr>'+row.map(x=>'<td>'+E(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
  const max=Math.max(1,value(0,"conversions"),value(1,"conversions"));
  $("#chart").innerHTML=[0,1].map(p=>'<div class="chart-row"><span>'+["Previous","Current"][p]+'</span><progress aria-label="'+["Previous","Current"][p]+' conversions" max="'+max+'" value="'+value(p,"conversions")+'"></progress></div>').join("");
  status("Comparison updated. A dash means the rate or change cannot be calculated.");
}
$("#campaign").addEventListener("submit",e=>{e.preventDefault();compare();});
$("#currency").addEventListener("change",()=>{if($("#campaign").checkValidity())compare();});
$("#sample").addEventListener("click",()=>{
  [[12000,42000,30,960,48000],[13500,54000,36,1240,56000]].forEach((row,p)=>fields.forEach(([key],i)=>{$("#campaign").elements[p+key].value=row[i];}));
  compare();
});
$("#export").addEventListener("click",()=>download("campaign-comparison.csv",[["Measure","Previous","Current","Change"],...exportRows]));
$("#sample").click();
