import {icon} from "./icons.js";
const $=id=>document.getElementById(id);
const types={
 project:["Project","#3261f3"],person:["Person","#9154e9"],org:["Organization","#079c85"],
 place:["Place","#eb8434"],tool:["Equipment","#d84d82"],term:["Topic","#49809f"]
};
// Only the bundled PDF has art-directed coordinates. All edges come from its text.
const positions={
 "Aurora Project":[383,242],"Drift Study":[306,61],"Icewatch Lab":[102,103],
 "Mira Chen":[214,198],"Lena Park":[90,294],"West Ridge":[133,427],
 "Snow Radar":[273,371],"Beacon Array":[480,104],"Cape Iris":[660,62],
 "Northstar Lab":[686,196],"Fjord Station":[551,290],
 "Theo Malik":[670,397],"Vega Vessel":[448,432]
};
export function typeOf(n){
 const s=n.label;
 if(n.topic)return "term";
 if(/\b(project|study|program|mission|initiative)\b/i.test(s))return "project";
 if(/\b(lab|institute|bank|university|college|company|group|foundation|inc|agency|school|team|ltd)\b/i.test(s))return "org";
 if(/\b(cape|station|valley|ridge|river|city|island|mount|street|parkway|campus|bay|mountain)\b/i.test(s))return "place";
 if(/\b(array|vessel|sensor|radar|device|instrument|system|machine|satellite)\b/i.test(s))return "tool";
 if(/^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+$/u.test(s))return "person";
 return "term";
}
function svg(tag,attrs,parent){
 const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
 parent.append(node);return node;
}
let x=0,y=0,scale=1,drag=null,blocked=false;
const transform=()=>$("drawing").setAttribute("transform","translate("+x+" "+y+") scale("+scale+")");
function zoom(ratio){
 const next=Math.min(3.8,Math.max(.6,scale*ratio));
 x=400-(400-x)*next/scale;y=260-(260-y)*next/scale;scale=next;transform();
}
export function fit(){x=y=0;scale=1;transform()}
export function controls(){
 $("plus").onclick=()=>zoom(1.25);$("minus").onclick=()=>zoom(.8);$("fit").onclick=fit;
 const el=$("graph");
 el.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,ox:x,oy:y};blocked=false};
 el.onpointermove=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5){blocked=true;el.setPointerCapture(e.pointerId)}
  if(blocked){const ratio=el.getScreenCTM().a;x=drag.ox+dx/ratio;y=drag.oy+dy/ratio;transform()}
 };
 el.onpointerup=el.onpointercancel=()=>{drag=null};
 function expand(){
   const active=$("map").classList.toggle("large");
   $("expand").title=active?"Restore graph":"Expand graph";
   $("expand").setAttribute('aria-label',$("expand").title);
 }
 $("expand").onclick=expand;
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("map").classList.contains("large"))expand()});
}
export function draw(g,sample,focus,path,select){
 const layer=$("drawing");layer.replaceChildren();
 const priority=new Set(focus);
 const ordered=[...g.nodes.values()].sort((a,b)=>b.adj.size-a.adj.size||b.refs.length-a.refs.length);
 const visible=[...new Set([...focus,...ordered.map(n=>n.id)])].slice(0,15);
 const coords=new Map();
 const radius=id=>sample?(id==="aurora project"?34:g.nodes.get(id).adj.size>3?27:22):id===visible[0]?32:23;
 visible.forEach((id,i)=>{
   let position=sample&&positions[g.nodes.get(id).label];
   if(!position){
    if(i===0)position=[400,239];
    else{
      const inner=visible.length<=9||i<6;
      const total=visible.length<=9?visible.length-1:inner?5:visible.length-6;
      const angle=(inner?i-1:i-6)*Math.PI*2/total-(inner?1.57:1.22);
      const close=inner&&visible.length>9;
      position=[400+(close?157:300)*Math.cos(angle),241+(close?109:193)*Math.sin(angle)];
    }
   }
   coords.set(id,position);
 });
 const strong=new Set(path.slice(1).map((id,i)=>[path[i],id].sort().join("|")));
 for(const [key,e] of g.links){
   if(!coords.has(e.a)||!coords.has(e.b))continue;
   const [x1,y1]=coords.get(e.a),[x2,y2]=coords.get(e.b);
   const active=strong.has(key)||(focus.length&&path.length===0&&priority.has(e.a)&&priority.has(e.b));
   svg("line",{x1,y1,x2,y2,stroke:active?"#3565f5":focus.length?"#dce4f1":"#b3c4df","stroke-width":active?4:1.9},layer);
 }
 const used=new Set();
 for(const [id,[cx,cy]] of coords){
   const n=g.nodes.get(id),r=radius(id),kind=typeOf(n),color=types[kind][1];
   used.add(kind);
   const node=svg("g",{transform:"translate("+cx+" "+cy+")",class:"node",role:"button",tabindex:0,
     "aria-label":n.label,opacity:priority.size&&!priority.has(id)?.45:1},layer);
   svg("title",{},node).textContent=n.label+" · "+n.refs.length+" mentions";
   svg("circle",{r:r+8,fill:color,opacity:priority.has(id)?.24:.1},node);
   svg("circle",{r:r+3,fill:"#fff",stroke:color,"stroke-width":priority.has(id)?3:1,"stroke-opacity":priority.has(id)?1:.4},node);
   svg("circle",{r,fill:color},node);
   const glyph=svg("g",{color:"white"},node);
   glyph.innerHTML=icon(kind);
   for(const attr of ["width","height","x","y"])glyph.firstChild.setAttribute(attr,attr.length===1?-r*.52:r*1.04);
   const label=svg("text",{y:r+25,"text-anchor":"middle"},node);
   label.textContent=n.label.length>18?n.label.slice(0,16)+"…":n.label;
   node.onclick=()=>{if(!blocked)select(id)};
   node.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(id)}};
 }
 if(!visible.length)svg("text",{x:400,y:260,"text-anchor":"middle"},layer).textContent="No named entities found. Try keyword search.";
 $("legend").replaceChildren();
 for(const [kind,[label,color]] of Object.entries(types)){
   if(!used.has(kind))continue;
   const item=document.createElement("span");item.textContent=label;
   item.style.setProperty("--dot",color);$("legend").append(item);
 }
 $("caption").textContent=visible.length<g.nodes.size?"Showing "+visible.length+" of "+g.nodes.size+" nodes":focus.length?"Highlighted evidence":"Select a node to see its sources";
}
