import {build} from "./graph.js";
export async function parse(blob,sample=false){
 if(blob.size>32*1024*1024)throw Error("Please select a PDF under 32 MB.");
 const pdfjs=await import("/reader/pdf.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="/reader/pdf.worker.mjs";
 const pdf=await pdfjs.getDocument({data:await blob.arrayBuffer(),isEvalSupported:false}).promise;
 const pages=[];
 try{
   if(pdf.numPages>650)throw Error("Please choose up to 650 pages.");
   for(let i=1;i<=pdf.numPages;i++){
     const page=await pdf.getPage(i);
     const items=(await page.getTextContent()).items;
     const body=sample?items.filter(item=>item.transform?.[5]<450&&item.transform?.[5]>87&&item.transform?.[4]>68):items;
     pages.push(body.map(item=>item.str||"").join(" "));
     page.cleanup();
   }
 }finally{await pdf.destroy()}
 return build(pages);
}
