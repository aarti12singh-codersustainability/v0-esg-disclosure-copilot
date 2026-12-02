"use client"
import {useState} from "react"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Card,CardContent,CardHeader,CardTitle} from "@/components/ui/card"
import type {ReportAnalysis} from "@/lib/analysis-ui-mapper"
type Candidate={title:string;url:string;year?:number|null;sourceType:string}
const frameworks=[["tcfd","TCFD"],["cdp","CDP Climate"],["esrs-e1","ESRS E1"],["tnfd","TNFD"]]
type Result={company:string;frameworks:string[];file:File;documentType:string;pages:number;analysis?:ReportAnalysis}
export function UploadWorkflow({onAnalysisComplete}:{onAnalysisComplete:(data:Result)=>void}){
 const [company,setCompany]=useState("")
 const [results,setResults]=useState<Candidate[]>([])
 const [url,setUrl]=useState("")
 const [file,setFile]=useState<File|null>(null)
 const [selected,setSelected]=useState(frameworks.map(f=>f[0]))
 const [busy,setBusy]=useState("")
 const [error,setError]=useState("")
 const [accessCode,setAccessCode]=useState("")
 async function search(){
  setError("");setResults([]);setUrl("");setFile(null);setBusy("Searching public disclosures…")
  try{
   const res=await fetch("/api/search-report?company="+encodeURIComponent(company.trim()))
   const data=await res.json()
   if(!res.ok||!data.success)throw Error(data.error||"Search failed")
   setResults(data.results||[])
   if(!data.results?.length)setError("No matching public disclosure found in this search. Try a more specific company name or provide a source.")
  }catch(e){setError(e instanceof Error?e.message:"Search failed")}finally{setBusy("")}
 }
 async function analyze(){
  setError("");setBusy("Extracting document text and assessing evidence…")
  try{
   const names:Record<string,string>={tcfd:"TCFD",cdp:"CDP","esrs-e1":"ESRS",tnfd:"TNFD"}
   const allowed=selected.map(s=>names[s])
   const headers={"x-esg-access-code":accessCode}
   let response:Response
   if(file){if(file.size>4*1024*1024)throw Error("Upload limit is 4 MB. Use a public PDF link for larger reports.");const form=new FormData();form.append("file",file);form.append("company",company.trim());form.append("frameworks",allowed.join(","));response=await fetch("/api/analyze-report",{method:"POST",body:form,headers})}
   else response=await fetch("/api/analyze-report?reportUrl="+encodeURIComponent(url.trim())+"&company="+encodeURIComponent(company.trim())+"&frameworks="+encodeURIComponent(allowed.join(",")),{headers,cache:"no-store"})
   const data=await response.json()
   if(!response.ok||!data.success||!data.findings?.length)throw Error(data.details||data.error||"No usable evidence extracted")
   data.findings=data.findings.filter((f:{framework:string})=>allowed.includes(f.framework))
   data.frameworkScores=data.frameworkScores?.filter((f:{framework:string})=>allowed.includes(f.framework))
   if(!data.findings.length)throw Error("No findings for the selected frameworks")
   const title=file?.name||results.find(r=>r.url===url)?.title||"Selected PDF report"
   onAnalysisComplete({company:company.trim()||"Uploaded document",frameworks:selected,file:file||new File([],title),documentType:title,pages:data.pages||0,analysis:data})
  }catch(e){setError(e instanceof Error?e.message:"Analysis failed")}finally{setBusy("")}
 }
 return <div className="grid gap-5 lg:grid-cols-3">
  <div className="lg:col-span-2 space-y-5">
   <Card><CardHeader><CardTitle>Discover public disclosures</CardTitle></CardHeader><CardContent className="space-y-4">
    <form className="flex gap-2" onSubmit={e=>{e.preventDefault();void search()}}><Input value={company} disabled={!!busy} onChange={e=>{setCompany(e.target.value);setResults([]);setUrl("");setError("")}} placeholder="Any company name"/><Button disabled={!!busy||!company.trim()}>Find reports</Button></form>
    <p className="text-sm text-muted-foreground">Live web search. Confirm publisher and reporting period before selecting a PDF. Results are not independently verified.</p>
    {results.map((r,i)=><div key={r.url+i} className="rounded-lg border p-3 space-y-2"><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{r.year||"Year unknown"} · {r.sourceType} · {new URL(r.url).hostname}</p><div className="flex flex-wrap items-center gap-3"><a className="text-sm underline" href={r.url} target="_blank" rel="noreferrer">Open source</a>{r.sourceType==="PDF report"&&<Button size="sm" variant={url===r.url?"default":"outline"} disabled={!!busy} onClick={()=>{setUrl(r.url);setFile(null)}}>{url===r.url?"Selected":"Select PDF"}</Button>}</div></div>)}
   </CardContent></Card>
   <Card><CardHeader><CardTitle>Provide a source directly</CardTitle></CardHeader><CardContent className="space-y-3"><Input placeholder="Public HTTPS PDF link" value={url} disabled={!!busy} onChange={e=>{setUrl(e.target.value);setFile(null)}}/><p className="text-xs text-muted-foreground">Or upload a PDF up to 4 MB. Public PDF downloads support up to 25 MB.</p><Input type="file" accept=".pdf,application/pdf" disabled={!!busy} onChange={e=>{setFile(e.target.files?.[0]||null);setUrl("")}}/>{file&&<p className="text-sm">{file.name}</p>}</CardContent></Card>
  </div>
  <Card className="self-start"><CardHeader><CardTitle>Assess selected evidence</CardTitle></CardHeader><CardContent className="space-y-4"><p className="text-sm text-muted-foreground">Contextual assessment when enabled; otherwise evidence screening. Not a compliance opinion. Use public documents only. ISSB S2 assessment is not yet implemented.</p>{frameworks.map(([id,name])=><label key={id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.includes(id)} disabled={!!busy} onChange={()=>setSelected(s=>s.includes(id)?s.filter(v=>v!==id):[...s,id])}/>{name}</label>)}<label className="block text-sm font-medium">Private AI demo access code<Input type="password" autoComplete="off" value={accessCode} onChange={e=>setAccessCode(e.target.value)} placeholder="Required when AI is enabled" disabled={!!busy}/></label><Button className="w-full" disabled={!!busy||(!file&&!url.trim())||!selected.length} onClick={()=>void analyze()}>Analyze selected PDF</Button>{busy&&<p role="status" className="text-sm">{busy}</p>}{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}</CardContent></Card>
 </div>
}
