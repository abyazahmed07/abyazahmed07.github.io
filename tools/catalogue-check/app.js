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

const sample = `sku,title,image_url,price,sale_price,size,color
SH-01,"Runner, Mesh",https://example.com/runner.jpg,3500,3000,41,Black
SH-02,Canvas Low,,2800,3200,,
SH-01,Runner Plus,ftp://example.com/runner.jpg,0,,42,White`;
const required=["sku","title","image_url","price","sale_price","size","color"];
let issues=[];
function parseCSV(text){
  const rows=[];let row=[],value="",quoted=false;
  text=text.replace(/^\uFEFF/,"");
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else quoted=false;}else value+=c;continue;}
    if(c==='"' && !value){quoted=true;continue;}
    if(c===","){row.push(value.trim());value="";continue;}
    if(c==="\n"||c==="\r"){
      if(c==="\r"&&text[i+1]==="\n")i++;
      row.push(value.trim()); if(row.some(Boolean))rows.push(row);row=[];value="";continue;
    }
    value+=c;
  }
  if(quoted)throw Error("A quoted field is incomplete.");
  row.push(value.trim());if(row.some(Boolean))rows.push(row);return rows;
}
function run(){
  issues=[];$("#export").disabled=true;$("#results").replaceChildren();$("#metrics").replaceChildren();
  try{
    const [head,...rows]=parseCSV($("#csv").value);
    if(!head||required.some(key=>!head.map(x=>x.toLowerCase()).includes(key)))throw Error("The CSV is missing one or more required headers.");
    if(!rows.length)throw Error("Add at least one product row.");
    const columns=head.map(x=>x.toLowerCase());
    if(new Set(columns).size!==columns.length)throw Error("The CSV has duplicate headers.");
    const records=rows.map(row=>Object.fromEntries(columns.map((key,i)=>[key,row[i]||""])));
    const skuCounts=new Map();
    for(const item of records){const sku=item.sku.toLowerCase();if(sku)skuCounts.set(sku,(skuCounts.get(sku)||0)+1);}
    records.forEach((item,i)=>{
      const add=message=>issues.push([i+2,item.sku||"—",message]);
      if(rows[i].length!==head.length)add("Row has a different number of fields from the header.");
      if(!item.sku)add("Missing SKU.");else if(skuCounts.get(item.sku.toLowerCase())>1)add("Duplicate SKU.");
      if(!item.title)add("Missing title.");
      try{if(!["https:","http:"].includes(new URL(item.image_url).protocol))throw Error();}catch{add("Missing or invalid image URL.");}
      const price=Number(item.price),sale=Number(item.sale_price);
      if(!item.price||!Number.isFinite(price)||price<=0)add("Price must be greater than zero.");
      if(item.sale_price&&(!Number.isFinite(sale)||sale<=0||sale>price))add("Sale price must be positive and no higher than the regular price.");
      if(!item.size||!item.color)add("Incomplete size or color variant.");
    });
    const affected=new Set(issues.map(x=>x[0])).size;
    $("#metrics").innerHTML=`<div><strong>${rows.length}</strong> rows</div><div><strong>${affected}</strong> flagged rows</div><div><strong>${issues.length}</strong> issues</div>`;
    $("#results").innerHTML=issues.length?'<table><thead><tr><th>Row</th><th>SKU</th><th>Issue</th></tr></thead><tbody>'+issues.map(row=>'<tr>'+row.map(x=>'<td>'+E(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table>':"<p>No issues found.</p>";
    $("#export").disabled=!issues.length;status("Catalogue check complete.");
  }catch(error){status(error.message);}
}
$("#check").addEventListener("submit",e=>{e.preventDefault();run();});
$("#sample").addEventListener("click",()=>{$("#csv").value=sample;run();});
$("#file").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  if(file.size>2_000_000){status("Choose a CSV under 2 MB.");return;}
  try{$("#csv").value=await file.text();run();}catch{status("Could not read this file.");}
});
$("#export").addEventListener("click",()=>download("catalogue-issues.csv",[["Row","SKU","Issue"],...issues]));
$("#sample").click();
