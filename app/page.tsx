"use client"

import React, { useState } from "react"
import { Header } from "@/components/esg/header"
import { UploadWorkflow } from "@/components/esg/upload-workflow"
import { ReportCard } from "@/components/esg/report-card"
import { FrameworkScores } from "@/components/esg/framework-scores"
import { EvidenceTable } from "@/components/esg/evidence-table"
import { AIIntelligenceSection } from "@/components/esg/ai-intelligence-section"
import { AIWorkflowSection } from "@/components/esg/ai-workflow-section"
import { StrongestDisclosures, MissingGaps } from "@/components/esg/disclosures-section"
import { RecommendedActions } from "@/components/esg/recommended-actions"
import { ExportButtons } from "@/components/esg/export-buttons"
import { RequirementLibrary } from "@/components/esg/requirement-library"
import type { EsgAnalysis, RequirementMatch } from "@/lib/esg/scoring"

interface UploadAnalysisResult {
  company: string
  frameworks: string[]
  file: File
  documentType: string
  pages: number
}

interface AnalysisResult extends UploadAnalysisResult {
  analysis: EsgAnalysis
}

function uiStatus(match: RequirementMatch): "met" | "partial" | "missing" {
  if (match.status === "Met") return "met"
  if (match.status === "Not found" || match.status === "Negative / withdrawn") return "missing"
  return "partial"
}

function evidenceItemsFromAnalysis(analysis: EsgAnalysis) {
  return analysis.requirementMatches.map((match) => ({
    id: match.id,
    framework: match.frameworksSupported.join(", "),
    requirement: `${match.framework} - ${match.pillar}: ${match.requirement}`,
    status: uiStatus(match),
    evidence: match.evidenceQuote || undefined,
    pageRef: match.evidenceLocation !== "Not found" && match.evidenceLocation !== "Extraction unclear" ? match.evidenceLocation : undefined,
    gap: match.gap || undefined,
    recommendedFix: match.recommendation || undefined,
  }))
}

async function requestAnalysis(data: UploadAnalysisResult) {
  if (data.file.type === "text/plain") {
    const sourceText = await data.file.text()
    const reportUrl = sourceText.match(/Official report URL:\s*(.+)$/)?.[1]?.trim()

    const response = await fetch("/api/analyze-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportUrl,
        text: reportUrl ? undefined : sourceText,
        title: data.documentType,
        company: data.company,
        frameworks: data.frameworks,
      }),
    })

    const payload = await response.json()
    if (!response.ok || !payload.success) throw new Error(payload.details || payload.error || "Analysis failed")
    return payload.analysis as EsgAnalysis
  }

  const formData = new FormData()
  formData.append("file", data.file)
  formData.append("company", data.company)
  formData.append("frameworks", JSON.stringify(data.frameworks))

  const response = await fetch("/api/analyze-report", {
    method: "POST",
    body: formData,
  })

  const payload = await response.json()
  if (!response.ok || !payload.success) throw new Error(payload.details || payload.error || "Analysis failed")
  return payload.analysis as EsgAnalysis
}

export default function ESGDashboard() {
  const [showResults, setShowResults] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [activeTab, setActiveTab] = useState("dashboard")
  const [analysisError, setAnalysisError] = useState("")
  const [isAnalyzingReport, setIsAnalyzingReport] = useState(false)

  const handleAnalysisComplete = async (data: UploadAnalysisResult) => {
    setAnalysisError("")
    setIsAnalyzingReport(true)

    try {
      const analysis = await requestAnalysis(data)
      setAnalysisResult({ ...data, analysis })
      setShowResults(true)
    } catch (error) {
      setShowResults(false)
      setAnalysisResult(null)
      setAnalysisError(error instanceof Error ? error.message : "Analysis failed")
    } finally {
      setIsAnalyzingReport(false)
    }
  }

  const handleExportPDF = () => {
    console.log("Exporting PDF is not available yet.")
  }

  const handleExportExcel = () => {
    console.log("Exporting Excel is not available yet.")
  }

  const analysis = analysisResult?.analysis
  const companyName = analysisResult?.company || "Not available"
  const evidenceItems = analysis ? evidenceItemsFromAnalysis(analysis) : []
  const sourceWarnings = analysis?.sourceWarnings || []

  return (
    <div className="min-h-screen bg-background">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="container px-4 py-8 md:px-6 lg:py-12">
        {activeTab === "requirements" ? (
          <RequirementLibrary />
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl text-balance">
                ESG Disclosure Intelligence Copilot
              </h1>
              <p className="mt-2 text-lg text-muted-foreground text-pretty">
                AI-powered analysis of corporate sustainability disclosures against leading ESG frameworks
              </p>
            </div>

            {analysisError && (
              <div className="mb-6 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-700">
                {analysisError}
              </div>
            )}

            {isAnalyzingReport && (
              <div className="mb-6 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
                Extracting evidence and calculating framework scores from the report...
              </div>
            )}

            {!showResults || !analysis ? (
              <UploadWorkflow onAnalysisComplete={handleAnalysisComplete} />
            ) : (
          <div className="space-y-8">
            {/* AI Analysis Workflow */}
            <AIWorkflowSection isComplete={true} analysis={analysis} />

            {/* Export and Report Info Row */}
            <div className="grid gap-6 lg:grid-cols-2">
              <ReportCard
                company={companyName}
                reportTitle={analysis.sourceTitle}
                reportDate={analysis.reportYear ? `Report year ${analysis.reportYear}` : "Not available"}
                reportYear={analysis.reportYear}
                pages={analysis.pages}
                fileSize={analysisResult.file.size > 0 ? `${(analysisResult.file.size / 1024 / 1024).toFixed(1)} MB` : "Not available"}
                sourceUrl={analysis.sourceUrl}
              />
              <ExportButtons
                onExportPDF={handleExportPDF}
                onExportExcel={handleExportExcel}
              />
            </div>

            {sourceWarnings.length > 0 && (
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-800">
                <p className="font-medium text-foreground">Source validation needs review</p>
                <p className="mt-1 text-muted-foreground">
                  {analysis.reportSource.sourceType} - authority rank {analysis.reportSource.rank} - confidence {analysis.reportSource.confidence}%
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sourceWarnings.slice(0, 4).map((warning) => (
                    <span key={warning} className="rounded-md border border-amber-500/20 bg-background/60 px-2 py-1 text-xs">
                      {warning}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Framework Scores */}
            <FrameworkScores scores={analysis.frameworkScores} />

            {/* AI Intelligence Section */}
            <AIIntelligenceSection
              extractions={analysis.extractions}
              gaps={analysis.gapRecommendations}
            />

            {/* Evidence Table */}
            <EvidenceTable items={evidenceItems} />

            {/* Disclosures and Gaps */}
            <div className="grid gap-6 lg:grid-cols-2">
              <StrongestDisclosures disclosures={analysis.strongestDisclosures} />
              <MissingGaps gaps={analysis.missingGaps} />
            </div>

            {/* Recommended Actions */}
            <RecommendedActions actions={analysis.recommendedActions} />

            {/* Back Button */}
            <div className="flex justify-center pt-4">
              <button
                onClick={() => {
                  setShowResults(false)
                  setAnalysisResult(null)
                  setAnalysisError("")
                }}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
              >
                Start New Analysis
              </button>
            </div>
          </div>
        )}
          </>
        )}
      </main>

      <footer className="mt-16 border-t border-border pt-6 pb-10 text-sm text-muted-foreground">
        <div className="container px-4 md:px-6">
          <p className="font-medium text-foreground mb-2">
            AI ESG Disclosure Intelligence Copilot
          </p>

          <p className="mb-2">
            Prototype developed by Aarti Singh for educational, research, and portfolio purposes.
          </p>

          <p className="mb-2">
            This workflow uses publicly available ESG disclosures, sustainability reports, and reporting frameworks including TCFD, ISSB S2, CDP Climate, ESRS E1, and TNFD.
          </p>

          <p className="mb-2">
            This project is not affiliated with, endorsed by, or officially connected to any reporting framework organization or company referenced within the prototype.
          </p>

          <p>
            &copy; 2026 Aarti Singh. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
