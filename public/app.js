import {parse} from "./pdf.js";
import {retrieve} from "./graph.js";
import {draw,controls,fit} from "./map.js";
import {icon} from "./icons.js";
const $=id=>document.getElementById(id);
document.querySelectorAll("[data-i]").forEach(el=>el.innerHTML=icon(el.dataset.i));
let graph, sample=true, depth=3, ready=false, currentUrl="", last=null, revision=0;
function add(parent,tag,text,cls=""){
 const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.append(el);return el;
}
const button=(parent,label,click)=>{const b=add(parent,"button",label);b.onclick=click;return b};
const label=id=>graph.nodes.get(id).label;
function notice(text=""){$("notice").textContent=text;$("notice").hidden=!text}
function map(focus=[],path=[]){fit();draw(graph,sample,focus,path,inspect)}
function view(title){
 revision++;last=null;$("ask").hidden=false;
 const show=!!title;
 $("reset").hidden=!show;$("examples").hidden=show;$("start").hidden=show;$("results").hidden=!show;
 $("results").replaceChildren();$("panelName").textContent=title||"Ask the graph";
 $("panel").classList.toggle("active",show);
 $("panel").scrollTop=0;
}
function reset(){
 if(!graph)return;
 view();map();$("q").value="";$("find").value="";$("matches").hidden=true;notice();
}
function suggestions(){
 const list=$("suggest");list.replaceChildren();
 const questions=[];
 if(sample)questions.push("How is Mira Chen connected to Northstar Lab?","Which vessel supplies Fjord Station?","What does the Beacon Array monitor?");
 else{
   const top=[...graph.nodes.values()].sort((a,b)=>b.adj.size-a.adj.size);
   const main=top[0];
   if(main){
     const near=[...main.adj.keys()];
     if(near.length>1)questions.push("How are "+label(near[0])+" and "+label(near[1])+" connected?");
     questions.push("What does the document say about "+main.label+"?");
     if(top[1])questions.push("What is connected to "+top[1].label+"?");
   }
 }
 for(const text of questions){
  const b=button(list,"",()=>{$("q").value=text;ask()});
  const mark=add(b,"i","");mark.innerHTML=icon("message");add(b,"span",text);
 }
 $("examples").querySelector("h3").hidden=!questions.length;
}
async function load(file){
 $("upload").disabled=true;$("restore").disabled=true;$("go").disabled=true;
 notice("Building the graph…");
 try{
   const demo=!file,blob=file||await fetch("/polar-network.pdf").then(r=>r.blob());
   const next=await parse(blob,demo);
   if(currentUrl)URL.revokeObjectURL(currentUrl);
   graph=next;sample=demo;
   currentUrl=demo?"":URL.createObjectURL(blob);
   $("view").href=currentUrl||"/polar-network.pdf";
   $("name").textContent=demo?"Polar research network.pdf":file.name;
   $("stats").textContent=graph.pages+(graph.pages===1?" page":" pages")+"   ·   "+graph.nodes.size+" nodes   ·   "+graph.links.size+" connections";
   $("restore").hidden=demo;$("badge").hidden=!demo;
   reset();suggestions();
 }catch(error){notice("Could not read this document. "+error.message)}
 finally{$("go").disabled=!graph;$("upload").disabled=false;$("restore").disabled=false}
}
function sourceList(parent,sources){
 sources.forEach((s,i)=>{
   const section=add(parent,"div","","excerpt");
   const a=add(section,"a","["+(i+1)+"]  Page "+s.page);
   a.href=$("view").href+"#page="+s.page;a.target="_blank";a.rel="noopener";
   add(section,"p",s.text);
 });
}
function inspect(id){
 if($("map").classList.contains("large"))$("expand").click();
 const node=graph.nodes.get(id);
 view("Node details");$("ask").hidden=true;
 $("find").value="";$("matches").hidden=true;
 const list=$("results"),neighbors=[...node.adj.keys()];
 add(list,"h4",node.label);add(list,"p",node.refs.length+" mentions · "+neighbors.length+" connections");
 const chips=add(list,"div","","chips");
 for(const next of neighbors.slice(0,20))button(chips,label(next),()=>inspect(next));
 button(list,"Ask about this node",()=>{reset();$("q").value="What does the document say about "+label(id)+"?";$("q").focus()}).className="text";
 add(list,"h3","Source passages");
 sourceList(list,node.refs.slice(0,8).map(i=>graph.rows[i]));
 draw(graph,sample,[id,...neighbors.slice(0,14)],[],inspect);
 if(innerWidth<900)$("panel").scrollIntoView({block:"start"});
}
function exportJSON(data,name){
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
async function api(action,data={}){
 const response=await fetch("/api/atlas",{method:"POST",headers:{"X-Atlas":"local","Content-Type":"application/json"},body:JSON.stringify({action,...data})});
 const value=await response.json();
 if(!response.ok)throw Error(value.error||"Could not complete request.");
 return value;
}
async function ask(){
 const question=$("q").value.trim();
 if(!graph||!question){$("q").focus();return}
 view("Search results");const ticket=revision;
 const started=performance.now();
 const result=retrieve(graph,question,depth);
 const ms=(performance.now()-started).toFixed(1);
 last={question,model:null,...result,search_ms:Number(ms)};
 const list=$("results");
 map(result.focus,result.path);
 add(list,"h4",question);
 if(result.path.length){
   add(list,"h3","Connection path · "+(result.path.length-1)+(result.path.length===2?" hop":" hops"));
   const chain=add(list,"div","","chips path");
   for(const id of result.path)button(chain,label(id),()=>inspect(id));
 }else if(result.anchors.length>1){
   add(list,"p","No path within "+depth+" hops. These passages mention related terms.","callout");
 }
 if(!result.sources.length){add(list,"p","No matching evidence. Try a name or phrase from the document.");return}
 const answer=add(list,"div","","answer");
 const useGroq=ready&&$("generate").checked;
 if(!useGroq)button(answer,ready?"Enable Groq for a written answer":"Connect Groq for a written answer",()=>openSettings()).className="text";
 add(list,"h3","Graph evidence · "+ms+" ms");sourceList(list,result.sources);
 const compare=add(list,"details","");
 add(compare,"summary","Compare with keyword search");
 add(compare,"p","BM25 ranks individual passages using words in your question. It skips graph traversal.");
 if(result.direct.length)sourceList(compare,result.direct);else add(compare,"p","No keyword matches.");
 button(list,"Export results",()=>exportJSON(last,"atlas-answer.json")).className="text";
 if(useGroq){
   answer.textContent="Asking Groq…";
   const model=$("model").value;
   try{
     const reply=await api("answer",{question,model,sources:result.sources});
     if(revision!==ticket)return;
     last.answer=reply.answer;last.model=model;answer.textContent=reply.answer;
   }catch(error){if(revision===ticket)answer.textContent=error.message}
 }
}
function status(active){
 ready=active;$("connect").querySelector("span").textContent=active?"Groq connected":"Connect Groq";
 $("keys").hidden=active;$("linked").hidden=!active;$("generate").disabled=!active;$("generate").checked=active;
}
function openSettings(){$("feedback").textContent="";$("settings").showModal()}
async function change(action){
 const key=$("key").value.trim();$("key").value="";
 $("verify").disabled=$("remove").disabled=true;
 $("feedback").textContent=action==="connect"?"Checking with Groq…":"Removing key…";
 try{
   const data=await api(action,action==="connect"?{key}:{});
   status(data.ready);$("feedback").textContent="";
 }catch(e){$("feedback").textContent=e.message}
 finally{$("verify").disabled=$("remove").disabled=false}
}
$("keys").onsubmit=e=>{e.preventDefault();change("connect")};
$("remove").onclick=()=>change("remove");
$("settings").onclose=()=>{$("key").value=""};
$("connect").onclick=openSettings;
$("help").onclick=()=>$("about").showModal();
document.querySelectorAll(".dismiss").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("upload").onclick=()=>$("file").click();
$("file").onchange=e=>{const file=e.target.files[0];if(file)load(file);e.target.value=""};
$("restore").onclick=()=>load();
$("ask").onsubmit=e=>{e.preventDefault();ask()};
$("reset").onclick=reset;
$("q").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask()}};
document.querySelectorAll("[data-depth]").forEach(b=>b.onclick=()=>{
 depth=Number(b.dataset.depth);
 document.querySelectorAll("[data-depth]").forEach(el=>el.setAttribute("aria-pressed",String(b===el)));
});
$("find").oninput=e=>{
 const term=e.target.value.trim().toLowerCase(),menu=$("matches");
 menu.replaceChildren();menu.hidden=!term||!graph;
 if(menu.hidden)return;
 const found=[...graph.nodes.values()].filter(n=>n.id.includes(term)).slice(0,8);
 for(const n of found)button(menu,n.label,()=>{fit();inspect(n.id)});
 if(!found.length)add(menu,"small","No matching nodes");
};
$("find").onkeydown=e=>{
 if(e.key==="Enter")$("matches").querySelector("button")?.click();
 if(e.key==="Escape")$("matches").hidden=true;
};
document.addEventListener("click",e=>{if(!e.target.closest(".finder, #matches"))$("matches").hidden=true});
$("export").onclick=()=>{
 if(!graph)return;
 const nodes=[...graph.nodes.values()].map(n=>({id:n.id,label:n.label,pages:[...new Set(n.refs.map(i=>graph.rows[i].page))]}));
 const links=[...graph.links.values()].map(e=>({from:e.a,to:e.b,evidence:e.refs.map(i=>({page:graph.rows[i].page,text:graph.rows[i].text}))}));
 exportJSON({document:$("name").textContent,nodes,links},"atlas-graph.json");
};
controls();status(false);api("status").then(data=>status(data.ready)).catch(()=>{});
load();

