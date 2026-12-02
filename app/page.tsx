"use client"
import {useState} from "react"
import {Header} from "@/components/esg/header"
import {UploadWorkflow} from "@/components/esg/upload-workflow"
import {RequirementLibrary} from "@/components/esg/requirement-library"
import {Button} from "@/components/ui/button"
import type {ReportAnalysis} from "@/lib/analysis-ui-mapper"
type Result={company:string;frameworks:string[];file:File;documentType:string;pages:number;analysis?:ReportAnalysis}
export default function ESGDashboard(){
 const [tab,setTab]=useState("dashboard")
 const [result,setResult]=useState<Result|null>(null)
 const analysis=result?.analysis
 const findings=analysis?.findings||[]
 function exportJson(){
  if(!analysis)return
  const blob=new Blob([JSON.stringify({company:result?.company,document:result?.documentType,method:"Rule-based preliminary screening",analysis},null,2)],{type:"application/json"})
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="disclosure-evidence.json";a.click();URL.revokeObjectURL(url)
 }
 return <div className="min-h-screen bg-background"><Header activeTab={tab} onTabChange={setTab}/><main className="mx-auto max-w-7xl px-5 py-8 space-y-6">
 {tab==="requirements"?<RequirementLibrary/>:<>
 <div><h1 className="text-3xl font-bold">ESG Disclosure Intelligence Copilot</h1><p className="mt-2 text-muted-foreground">Discover public reports, extract document text and screen disclosure evidence against selected requirements.</p></div>
 {!analysis?<><UploadWorkflow onAnalysisComplete={data=>{setResult(data);setTab("dashboard")}}/>{tab!=="dashboard"&&<p className="text-sm text-muted-foreground">Run an assessment to view report evidence and analytics. No sample results are displayed.</p>}</>:<>
 <div className="rounded-xl border p-5 space-y-3"><h2 className="text-xl font-semibold">{result?.documentType}</h2><p>{result?.company} · {analysis.pages??"Unknown"} PDF pages · {(analysis.textLength||0).toLocaleString()} extracted characters</p><p className="text-sm">Extraction quality: {analysis.extractionQuality||"Unknown"}. Preliminary rule-based assessment; not verified compliance or assurance.</p>{analysis.reportUrl&&<a href={analysis.reportUrl} target="_blank" rel="noreferrer" className="underline text-sm">Open source report</a>}{analysis.warning&&<p className="text-amber-700">{analysis.warning}</p>}<div className="flex gap-2"><Button onClick={()=>setResult(null)}>New assessment</Button><Button variant="outline" onClick={exportJson}>Export evidence JSON</Button></div></div>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{analysis.frameworkScores?.map(s=><div key={s.framework} className="rounded-xl border p-4"><p className="font-semibold">{s.framework}</p><p className="text-2xl font-bold">{s.met}/{s.total}</p><p className="text-xs text-muted-foreground">Screened items classified Met</p></div>)}</div>
 <h2 className="text-xl font-semibold">Disclosure evidence and gaps</h2>
 {findings.map((f,i)=><article key={f.id+i} className="rounded-xl border p-4 space-y-2"><p className="text-xs text-muted-foreground">{f.framework} · {f.pillar}</p><h3 className="font-semibold">{f.requirement}</h3><p className="text-sm font-medium">{f.status}</p>{f.sourceEvidence?.map((e,j)=><blockquote key={j} className="border-l-2 pl-3 text-sm">{e.quote}{e.pageRef&&<p className="text-xs text-muted-foreground">PDF page {e.pageRef}</p>}</blockquote>)}{!f.sourceEvidence?.length&&<p className="text-sm">{f.evidence||"No evidence retrieved"}</p>}{f.reasoning&&<p className="text-sm text-muted-foreground">{f.reasoning}</p>}{f.recommendation&&<p className="text-sm"><strong>Suggested review:</strong> {f.recommendation}</p>}</article>)}
 </>}</>}
 </main><footer className="mx-auto max-w-7xl border-t px-5 py-6 text-sm text-muted-foreground">Prototype developed by Aarti Singh for educational, research and portfolio purposes. Not affiliated with reporting framework organizations.</footer></div>
}
