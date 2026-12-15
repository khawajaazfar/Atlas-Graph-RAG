// Lightweight, undirected entity graph. Each edge keeps all supporting sentence IDs.
const stop=new Set(("a an the and or in with across between this that those these on at of for to from by if then how who where which why is do does are was were it has have had as what when can could may would should will there their them they he she you we i not but its his her our your about into using used also other about than more each some every one two three first last following through before after page chapter figure table section introduction overview results conclusion example references explain link links connected connects connection relate related relationship show find tell me please").split(" "));
const clean=s=>s.normalize("NFKC").toLowerCase();
export const words=s=>(clean(s).match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>!stop.has(w));
const phrase=s=>" "+words(s).join(" ")+" ";
const unique=items=>Array.from(new Set(items));
function names(text){
 const found=text.match(/(?:\p{Lu}[\p{L}\p{N}'’-]*)(?:[ \t]+\p{Lu}[\p{L}\p{N}'’-]*){0,4}/gu)||[];
 const output=[];
 for(const item of found){
   const list=item.split(/\s+/);
   while(list.length&&stop.has(clean(list[0])))list.shift();
   const label=list.join(" ");
   if(label.length<2||label.length>52)continue;
   if(list.length>1||/^[A-Z0-9]{2,10}$/.test(label)||/[a-z][A-Z]/.test(label))output.push(label);
 }
 return unique(output);
}
export function build(pages){
 const rows=[],frequency=new Map(),labels=new Map(),counts=new Map();
 for(let p=0;p<pages.length;p++){
   const lines=pages[p].replace(/\s+/g," ").trim().split(/(?<=[.!?。؟])\s+/u);
   for(const line of lines){
     if(!line)continue;
     const tokens=line.split(" ");
     for(let i=0;i<tokens.length;i+=85){
       const text=tokens.slice(i,i+85).join(" ").slice(0,3000);
       const terms=words(text), keys=unique(terms);
       if(!terms.length)continue;
       const ids=[];
       for(const name of names(text).slice(0,12)){
         const id=clean(name);
         labels.set(id,name);
         counts.set(id,(counts.get(id)||0)+1);
         ids.push(id);
       }
       keys.forEach(key=>frequency.set(key,(frequency.get(key)||0)+1));
       rows.push({text,page:p+1,terms,ids:unique(ids),index:rows.length});
       if(rows.length>20000)throw Error("Try a shorter PDF with fewer than 20,000 sentences.");
     }
   }
 }
 if(!rows.length)throw Error("No readable text found. Scanned pages need OCR.");
 // Technical documents can have very few proper names. Include recurring topic words.
 const topics=new Set();
 if(labels.size<10||rows.filter(r=>r.ids.length>1).length<rows.length*.12){
   const taken=new Set([...labels.values()].flatMap(words));
   const candidates=[...frequency].filter(([word,n])=>word.length>=4&&/\p{L}/u.test(word)&&!taken.has(word)&&(n>=2||rows.length<10));
   candidates.sort((a,b)=>b[1]-a[1]);
   for(const [word,n] of candidates.slice(0,Math.max(8,Math.min(80,rows.length)))){
     labels.set(word,word);topics.add(word);counts.set(word,n);
   }
 }
 const nodes=new Map(),links=new Map();
 const top=[...labels.keys()].sort((a,b)=>counts.get(b)-counts.get(a)).slice(0,600);
 for(const id of top)nodes.set(id,{id,label:labels.get(id),topic:topics.has(id),refs:[],adj:new Map()});
 for(const row of rows){
   row.ids=unique([...row.ids,...row.terms.filter(t=>topics.has(t))]).filter(t=>nodes.has(t)).slice(0,7);
   row.ids.forEach((id,j)=>{
     nodes.get(id).refs.push(row.index);
     for(const other of row.ids.slice(0,j)){
       const key=[id,other].sort().join("|");
       if(!links.has(key)){
         const edge={a:id,b:other,refs:[]};
         links.set(key,edge);
         nodes.get(id).adj.set(other,edge);
         nodes.get(other).adj.set(id,edge);
       }
       links.get(key).refs.push(row.index);
     }
   });
 }
 const mean=rows.reduce((s,r)=>s+r.terms.length,0)/rows.length;
 return {rows,nodes,links,frequency,mean,pages:pages.length};
}

export function pathBetween(g,a,b,depth){
 const queue=[[a]],seen=new Set([a]);
 for(let i=0;i<queue.length;i++){
   const path=queue[i],end=path.at(-1);
   if(end===b)return path;
   if(path.length>depth)continue;
   const neighbors=[...g.nodes.get(end).adj].sort((a,b)=>b[1].refs.length-a[1].refs.length);
   for(const [id] of neighbors){
     if(!seen.has(id)){seen.add(id);queue.push([...path,id]);}
   }
 }
 return [];
}
function lexical(g,question){
 const query=unique(words(question));
 return g.rows.map(r=>{
   let score=0;
   for(const w of query){
     const n=r.terms.reduce((s,t)=>s+Number(w===t),0);
     if(!n)continue;
     const df=g.frequency.get(w);
     const idf=Math.log1p((g.rows.length-df+.5)/(df+.5));
     score+=idf*n*2.5/(n+1.5*(.25+.75*r.terms.length/g.mean));
   }
   return score;
 });
}
export function retrieve(g,question,depth=3){
 const q=phrase(question);
 const anchors=[...g.nodes.values()].filter(n=>q.includes(phrase(n.label))&&phrase(n.label).trim())
   .sort((a,b)=>Number(a.topic)-Number(b.topic)||q.indexOf(phrase(a.label))-q.indexOf(phrase(b.label))||b.label.length-a.label.length)
   .map(n=>n.id).slice(0,5);
 const scores=lexical(g,question);
 const order=g.rows.map(r=>r.index).sort((i,j)=>scores[j]-scores[i]);
 const direct=order.filter(i=>scores[i]>0).slice(0,3);
 const path=anchors.length>=2?pathBetween(g,anchors[0],anchors[1],depth):[];
 const required=[];
 // Select evidence for every step first, even when a bridge lacks all query terms.
 for(let i=1;i<path.length;i++){
   const edge=g.nodes.get(path[i-1]).adj.get(path[i]);
   required.push([...edge.refs].sort((a,b)=>scores[b]-scores[a])[0]);
 }
 // Spread relevance from query entities, attenuating frequently connected hubs.
 const seeds=anchors.length?anchors:unique(direct.flatMap(i=>g.rows[i].ids)).slice(0,5);
 let frontier=new Map(seeds.map(id=>[id,1]));
 const mass=new Map(frontier);
 for(let hop=0;hop<depth;hop++){
   const next=new Map();
   for(const [id,value] of frontier){
     const node=g.nodes.get(id);
     const total=[...node.adj.values()].reduce((sum,e)=>sum+Math.log1p(e.refs.length),0);
     for(const [neighbor,e] of node.adj){
       const share=value*.65*Math.log1p(e.refs.length)/total;
       next.set(neighbor,(next.get(neighbor)||0)+share);
     }
   }
   for(const [id,weight] of next)mass.set(id,(mass.get(id)||0)+weight);
   frontier=next;
 }
 const max=scores[order[0]]||1;
 const final=g.rows.map((row,i)=>scores[i]/max+row.ids.reduce((sum,id)=>sum+(mass.get(id)||0),0)*.48);
 const ranked=order.filter(i=>final[i]>0).sort((i,j)=>final[j]-final[i]);
 const chosen=unique([...required,...ranked]).slice(0,3);
 const extract=i=>({page:g.rows[i].page,text:g.rows[i].text});
 return {anchors,path,focus:unique([...anchors,...path,...chosen.flatMap(i=>g.rows[i].ids)]),
         sources:chosen.map(extract),direct:direct.map(extract),depth};
}
