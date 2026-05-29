"use client"

import React, { useEffect, useState } from "react"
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
import { mapAnalysisToDashboard, type ReportAnalysis } from "@/lib/analysis-ui-mapper"

// Mock data for demonstration - used only before live report analysis is available.
const mockFrameworkScores = [
  { id: "tcfd", name: "TCFD", score: 78, readiness: "strong" as const, disclosures: 9, totalRequirements: 11 },
  { id: "issb-s2", name: "ISSB S2", score: 64, readiness: "partial" as const, disclosures: 12, totalRequirements: 18 },
  { id: "cdp", name: "CDP Climate", score: 71, readiness: "strong" as const, disclosures: 39, totalRequirements: 55 },
  { id: "esrs-e1", name: "ESRS E1", score: 48, readiness: "early" as const, disclosures: 19, totalRequirements: 40 },
  { id: "tnfd", name: "TNFD", score: 26, readiness: "limited" as const, disclosures: 4, totalRequirements: 16 },
]

const mockEvidenceItems = [
  { id: "1", framework: "TCFD", requirement: "Governance: Board oversight of climate risks", status: "met" as const, evidence: "Board ESG Committee oversees climate strategy quarterly with documented minutes", pageRef: "12", gap: undefined, recommendedFix: undefined },
  { id: "2", framework: "TCFD", requirement: "Strategy: Climate scenarios analysis", status: "partial" as const, evidence: "2C scenario analyzed with financial impacts", pageRef: "34", gap: "1.5C scenario not included", recommendedFix: "Add IEA Net Zero 2050 scenario analysis" },
  { id: "3", framework: "ISSB S2", requirement: "Scope 3 emissions disclosure", status: "missing" as const, evidence: undefined, pageRef: undefined, gap: "No Scope 3 categories quantified", recommendedFix: "Implement Scope 3 calculation methodology starting with Category 1 & 11" },
  { id: "4", framework: "CDP", requirement: "Science-based targets commitment", status: "met" as const, evidence: "SBTi validated near-term targets for 2030 aligned with 1.5C", pageRef: "8", gap: undefined, recommendedFix: undefined },
  { id: "5", framework: "ESRS E1", requirement: "Climate transition plan", status: "partial" as const, evidence: "High-level net-zero roadmap published", pageRef: "45", gap: "Missing detailed milestones and CapEx allocation", recommendedFix: "Develop granular transition plan with interim targets and capital allocation" },
  { id: "6", framework: "TNFD", requirement: "Nature-related dependencies mapping", status: "missing" as const, evidence: undefined, pageRef: undefined, gap: "No systematic assessment of ecosystem dependencies", recommendedFix: "Conduct LEAP analysis across priority operating locations" },
  { id: "7", framework: "TCFD", requirement: "Physical risk assessment", status: "met" as const, evidence: "Asset-level chronic and acute physical risk analysis completed", pageRef: "52", gap: undefined, recommendedFix: undefined },
  { id: "8", framework: "ISSB S2", requirement: "Internal carbon pricing mechanism", status: "met" as const, evidence: "$85/tCO2e shadow price applied to investment decisions", pageRef: "28", gap: undefined, recommendedFix: undefined },
  { id: "9", framework: "ESRS E1", requirement: "GHG reduction targets", status: "met" as const, evidence: "42% reduction target by 2030 from 2019 baseline", pageRef: "22", gap: undefined, recommendedFix: undefined },
  { id: "10", framework: "TNFD", requirement: "Nature-related risks disclosure", status: "partial" as const, evidence: "Water stress mentioned in risk factors", pageRef: "67", gap: "No biodiversity or land-use change assessment", recommendedFix: "Expand to cover full range of nature-related risks per TNFD guidance" },
]

const mockStrongestDisclosures = [
  { id: "1", title: "Comprehensive Scope 1 & 2 Emissions Reporting", description: "Detailed GHG inventory with third-party verification, including breakdown by region and business unit with year-over-year trend analysis.", framework: "CDP", confidence: 95, pageRef: "24-28" },
  { id: "2", title: "Board-Level Climate Governance", description: "Clear documentation of ESG Committee structure, meeting frequency, and decision-making authority for climate-related matters.", framework: "TCFD", confidence: 92, pageRef: "12-15" },
  { id: "3", title: "Science-Based Targets Initiative Alignment", description: "Validated near-term and long-term targets aligned with 1.5C pathway, with clear interim milestones and progress tracking.", framework: "ISSB S2", confidence: 88, pageRef: "8-10" },
  { id: "4", title: "Physical Risk Assessment Methodology", description: "Robust asset-level analysis of chronic and acute physical risks using multiple climate scenarios.", framework: "TCFD", confidence: 85, pageRef: "52-58" },
]

const mockMissingGaps = [
  { id: "1", title: "Scope 3 Category 11 Emissions", description: "Use of sold products emissions not quantified - critical for understanding full value chain impact.", framework: "ISSB S2", impact: "high" as const, suggestion: "Implement product lifecycle assessment methodology and engage with customers for usage data." },
  { id: "2", title: "Nature-Related Dependencies Mapping", description: "No systematic assessment of dependencies on ecosystem services across operations.", framework: "TNFD", impact: "high" as const, suggestion: "Conduct LEAP (Locate, Evaluate, Assess, Prepare) analysis starting with priority locations." },
  { id: "3", title: "Just Transition Considerations", description: "Limited disclosure on workforce implications of climate transition strategy.", framework: "ESRS E1", impact: "medium" as const, suggestion: "Develop and disclose just transition framework including reskilling programs and stakeholder engagement." },
  { id: "4", title: "1.5C Scenario Analysis", description: "Climate scenario analysis limited to 2C pathway, missing alignment with Paris Agreement ambition.", framework: "TCFD", impact: "medium" as const, suggestion: "Extend scenario analysis to include IEA Net Zero 2050 and NGFS orderly transition scenarios." },
]

const mockExtractions = [
  { id: "1", title: "Climate Governance", status: "met" as const, evidence: "Board ESG Committee oversees climate strategy quarterly with documented governance structure and decision-making authority.", pageRef: "12-15", confidence: 94, frameworks: ["TCFD", "ISSB S2"] },
  { id: "2", title: "Scope 1-2 Emissions", status: "met" as const, evidence: "Comprehensive GHG inventory with third-party verification covering all operational boundaries. Scope 1: 125,000 tCO2e, Scope 2: 89,000 tCO2e.", pageRef: "24-28", confidence: 97, frameworks: ["CDP", "ISSB S2", "ESRS E1"] },
  { id: "3", title: "Climate Targets", status: "met" as const, evidence: "SBTi validated near-term targets: 42% reduction by 2030 from 2019 baseline, aligned with 1.5C pathway.", pageRef: "8-10", confidence: 92, frameworks: ["CDP", "TCFD", "ISSB S2"] },
  { id: "4", title: "Scenario Analysis", status: "partial" as const, evidence: "2C scenario analysis completed with financial impact quantification. Physical and transition risks assessed.", pageRef: "34-42", confidence: 78, frameworks: ["TCFD", "ISSB S2"] },
  { id: "5", title: "Transition Plan", status: "partial" as const, evidence: "High-level net-zero roadmap with 2050 commitment. General milestones outlined without granular capital allocation.", pageRef: "45-48", confidence: 72, frameworks: ["ESRS E1", "TCFD"] },
  { id: "6", title: "Climate Risks", status: "met" as const, evidence: "Asset-level physical risk mapping across all facilities. Chronic and acute risks quantified with financial materiality assessment.", pageRef: "52-58", confidence: 89, frameworks: ["TCFD", "ISSB S2"] },
  { id: "7", title: "Supplier Engagement", status: "partial" as const, evidence: "Top 50 suppliers engaged on climate disclosure. Limited coverage of full supply chain emissions.", pageRef: "62-64", confidence: 68, frameworks: ["CDP", "ISSB S2"] },
]

const mockGapRecommendations = [
  { id: "1", title: "No quantified climate scenario analysis for 1.5C pathway", status: "partial" as const, affectedFrameworks: ["ISSB S2", "TCFD", "ESRS E1"], aiReasoning: "The report includes 2C scenario analysis but lacks the 1.5C pathway required by updated TCFD guidance and mandatory under ISSB S2. This creates a compliance gap as regulators increasingly expect Paris-aligned scenario modeling.", recommendation: "Extend scenario analysis to include IEA Net Zero 2050 and NGFS orderly transition scenarios with quantified financial impacts." },
  { id: "2", title: "Scope 3 emissions not systematically disclosed", status: "missing" as const, affectedFrameworks: ["ISSB S2", "CDP", "ESRS E1"], aiReasoning: "No Scope 3 categories are quantified in the report. ISSB S2 requires disclosure of material Scope 3 categories, and CDP scoring heavily weights Scope 3 completeness. Category 11 (Use of Sold Products) is likely material given the company's product portfolio.", recommendation: "Implement Scope 3 calculation methodology starting with Category 1 (Purchased Goods) and Category 11 (Use of Sold Products) using spend-based and product lifecycle approaches." },
  { id: "3", title: "Nature-related dependencies not assessed", status: "missing" as const, affectedFrameworks: ["TNFD"], aiReasoning: "The report mentions water stress in risk factors but lacks systematic assessment of ecosystem dependencies. TNFD requires companies to identify and assess nature-related dependencies, impacts, risks, and opportunities using the LEAP approach.", recommendation: "Conduct TNFD LEAP (Locate, Evaluate, Assess, Prepare) analysis across priority operating locations to identify nature dependencies and impacts." },
  { id: "4", title: "Transition plan lacks detailed milestones", status: "partial" as const, affectedFrameworks: ["ESRS E1", "TCFD"], aiReasoning: "While a high-level net-zero roadmap exists, the transition plan lacks the granular interim targets, capital expenditure allocation, and technology pathway details required by ESRS E1-1 and recommended by TCFD transition plan guidance.", recommendation: "Develop detailed transition plan with 5-year interim targets, technology roadmap, and aligned capital allocation strategy." },
]

const mockRecommendedActions = [
  { id: "1", title: "Complete Scope 3 Emissions Inventory", description: "Prioritize Category 11 (Use of Sold Products) and Category 1 (Purchased Goods & Services) to address ISSB S2 requirements.", priority: "high" as const, effort: "significant" as const, category: "data" as const, frameworks: ["ISSB S2", "CDP"] },
  { id: "2", title: "Conduct TNFD LEAP Assessment", description: "Map nature-related dependencies and impacts across operations and value chain using TNFD LEAP framework.", priority: "high" as const, effort: "significant" as const, category: "strategy" as const, frameworks: ["TNFD"] },
  { id: "3", title: "Enhance Scenario Analysis Coverage", description: "Add 1.5C aligned scenarios (IEA NZE, NGFS) to existing climate scenario analysis framework.", priority: "medium" as const, effort: "moderate" as const, category: "disclosure" as const, frameworks: ["TCFD", "ISSB S2"] },
  { id: "4", title: "Develop Just Transition Framework", description: "Create comprehensive workforce transition plan addressing reskilling, stakeholder engagement, and social impacts.", priority: "medium" as const, effort: "moderate" as const, category: "strategy" as const, frameworks: ["ESRS E1"] },
  { id: "5", title: "Establish Climate Transition Plan", description: "Formalize detailed transition plan with interim targets, capital allocation, and governance accountability.", priority: "medium" as const, effort: "significant" as const, category: "governance" as const, frameworks: ["ESRS E1", "TCFD"] },
  { id: "6", title: "Implement Internal Audit of ESG Data", description: "Strengthen data quality controls and prepare for limited assurance on sustainability disclosures.", priority: "low" as const, effort: "quick-win" as const, category: "governance" as const, frameworks: ["ISSB S2", "ESRS E1"] },
]

interface AnalysisResult {
  company: string
  frameworks: string[]
  file: File
  documentType: string
  pages: number
  analysis?: ReportAnalysis
}

function getReportUrlFromSourceText(text: string) {
  const match = text.match(/Official report URL:\s*(https?:\/\/\S+)/)
  return match?.[1]
}

export default function ESGDashboard() {
  const [showResults, setShowResults] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [activeTab, setActiveTab] = useState("dashboard")
  const [companyInput, setCompanyInput] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [liveAnalysis, setLiveAnalysis] = useState<ReportAnalysis | null>(null)
  const [analysisError, setAnalysisError] = useState("")
  const [isLoadingLiveAnalysis, setIsLoadingLiveAnalysis] = useState(false)

  const handleAnalysisComplete = (data: AnalysisResult) => {
    setAnalysisResult(data)
    setLiveAnalysis(data.analysis || null)
    setAnalysisError("")
    setIsLoadingLiveAnalysis(false)
    setShowResults(true)
  }

  useEffect(() => {
    if (!showResults || !analysisResult || liveAnalysis) return
    if (analysisResult.file.type !== "text/plain") return

    let cancelled = false

    const loadLiveAnalysis = async () => {
      setIsLoadingLiveAnalysis(true)
      setAnalysisError("")

      try {
        const sourceText = await analysisResult.file.text()
        const reportUrl = getReportUrlFromSourceText(sourceText)

        if (!reportUrl) return

        const response = await fetch(
          `/api/analyze-report?reportUrl=${encodeURIComponent(reportUrl)}`
        )
        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(data.error || data.details || "Report analysis failed")
        }

        if (!cancelled) {
          setLiveAnalysis(data)
        }
      } catch (error) {
        if (!cancelled) {
          setAnalysisError(error instanceof Error ? error.message : "Report analysis failed")
        }
      } finally {
        if (!cancelled) {
          setIsLoadingLiveAnalysis(false)
        }
      }
    }

    void loadLiveAnalysis()

    return () => {
      cancelled = true
    }
  }, [showResults, analysisResult, liveAnalysis])

const handleCompanySearch = () => {
  if (!companyInput.trim()) return

  setIsSearching(true)

  setTimeout(() => {
    setAnalysisResult({
      company: companyInput,
      frameworks: ["TCFD", "ISSB S2", "CDP"],
      file: new File([], `${companyInput}-report.pdf`),
      documentType: "Sustainability Report",
      pages: 156,
    })

    setShowResults(true)
    setIsSearching(false)
  }, 1500)
}
  const handleExportPDF = () => {
    console.log("Exporting PDF...")
  }

  const handleExportExcel = () => {
    console.log("Exporting Excel...")
  }

  const companyName = analysisResult?.company || "Sample Corporation"
  const dashboardAnalysis = analysisResult?.analysis || liveAnalysis
  const analysisData = mapAnalysisToDashboard(dashboardAnalysis)
  const reportPages = dashboardAnalysis?.pages || analysisResult?.pages || 156
  const frameworkScores = analysisData?.frameworkScores || mockFrameworkScores
  const evidenceItems = analysisData?.evidenceItems || mockEvidenceItems
  const extractions = analysisData?.extractions || mockExtractions
  const gapRecommendations = analysisData?.gapRecommendations || mockGapRecommendations
  const strongestDisclosures = analysisData?.strongestDisclosures || mockStrongestDisclosures
  const missingGaps = analysisData?.missingGaps || mockMissingGaps
  const recommendedActions = analysisData?.recommendedActions || mockRecommendedActions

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

            {!showResults ? (
              <UploadWorkflow onAnalysisComplete={handleAnalysisComplete} />
            ) : (
          <div className="space-y-8">
            {/* AI Analysis Workflow */}
            <AIWorkflowSection isComplete={!isLoadingLiveAnalysis} />

            {/* Export and Report Info Row */}
            <div className="grid gap-6 lg:grid-cols-2">
              <ReportCard
                company={companyName}
                reportTitle={`${companyName} Sustainability Report 2024`}
                reportDate="March 15, 2024"
                reportYear={2024}
                pages={reportPages}
                fileSize={analysisResult?.file ? `${(analysisResult.file.size / 1024 / 1024).toFixed(1)} MB` : "12.4 MB"}
                sourceUrl="#"
              />
              <ExportButtons
                onExportPDF={handleExportPDF}
                onExportExcel={handleExportExcel}
              />
            </div>

            {analysisError && (
              <p className="text-sm text-red-600">{analysisError}</p>
            )}

            {/* Framework Scores */}
            <FrameworkScores scores={frameworkScores} />

            {/* AI Intelligence Section */}
            <AIIntelligenceSection
              extractions={extractions}
              gaps={gapRecommendations}
            />

            {/* Evidence Table */}
            <EvidenceTable items={evidenceItems} />

            {/* Disclosures and Gaps */}
            <div className="grid gap-6 lg:grid-cols-2">
              <StrongestDisclosures disclosures={strongestDisclosures} />
              <MissingGaps gaps={missingGaps} />
            </div>

            {/* Recommended Actions */}
            <RecommendedActions actions={recommendedActions} />

            {/* Back Button */}
            <div className="flex justify-center pt-4">
              <button
                onClick={() => {
                  setShowResults(false)
                  setAnalysisResult(null)
                  setLiveAnalysis(null)
                  setAnalysisError("")
                  setIsLoadingLiveAnalysis(false)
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
