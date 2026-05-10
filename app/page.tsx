"use client"

import { useState } from "react"
import { Header } from "@/components/esg/header"
import { AnalysisForm } from "@/components/esg/analysis-form"
import { ReportCard } from "@/components/esg/report-card"
import { FrameworkScores } from "@/components/esg/framework-scores"
import { EvidenceTable } from "@/components/esg/evidence-table"
import { StrongestDisclosures, MissingGaps } from "@/components/esg/disclosures-section"
import { RecommendedActions } from "@/components/esg/recommended-actions"
import { ExportButtons } from "@/components/esg/export-buttons"

// Mock data for demonstration - using exact scores from requirements
const mockFrameworkScores = [
  { id: "tcfd", name: "TCFD", score: 78, readiness: "strong" as const, disclosures: 9, totalRequirements: 11 },
  { id: "issb-s2", name: "ISSB S2", score: 64, readiness: "partial" as const, disclosures: 12, totalRequirements: 18 },
  { id: "cdp", name: "CDP Climate", score: 71, readiness: "strong" as const, disclosures: 39, totalRequirements: 55 },
  { id: "esrs-e1", name: "ESRS E1", score: 48, readiness: "early" as const, disclosures: 19, totalRequirements: 40 },
  { id: "tnfd", name: "TNFD", score: 26, readiness: "limited" as const, disclosures: 4, totalRequirements: 16 },
]

const mockEvidenceItems = [
  { id: "1", framework: "TCFD", requirement: "Governance: Board oversight of climate risks", status: "met" as const, evidence: "Board ESG Committee oversees climate strategy quarterly with documented minutes", pageRef: "12", gap: undefined, recommendedFix: undefined },
  { id: "2", framework: "TCFD", requirement: "Strategy: Climate scenarios analysis", status: "partial" as const, evidence: "2°C scenario analyzed with financial impacts", pageRef: "34", gap: "1.5°C scenario not included", recommendedFix: "Add IEA Net Zero 2050 scenario analysis" },
  { id: "3", framework: "ISSB S2", requirement: "Scope 3 emissions disclosure", status: "missing" as const, evidence: undefined, pageRef: undefined, gap: "No Scope 3 categories quantified", recommendedFix: "Implement Scope 3 calculation methodology starting with Category 1 & 11" },
  { id: "4", framework: "CDP", requirement: "Science-based targets commitment", status: "met" as const, evidence: "SBTi validated near-term targets for 2030 aligned with 1.5°C", pageRef: "8", gap: undefined, recommendedFix: undefined },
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
  { id: "3", title: "Science-Based Targets Initiative Alignment", description: "Validated near-term and long-term targets aligned with 1.5°C pathway, with clear interim milestones and progress tracking.", framework: "ISSB S2", confidence: 88, pageRef: "8-10" },
  { id: "4", title: "Physical Risk Assessment Methodology", description: "Robust asset-level analysis of chronic and acute physical risks using multiple climate scenarios.", framework: "TCFD", confidence: 85, pageRef: "52-58" },
]

const mockMissingGaps = [
  { id: "1", title: "Scope 3 Category 11 Emissions", description: "Use of sold products emissions not quantified - critical for understanding full value chain impact.", framework: "ISSB S2", impact: "high" as const, suggestion: "Implement product lifecycle assessment methodology and engage with customers for usage data." },
  { id: "2", title: "Nature-Related Dependencies Mapping", description: "No systematic assessment of dependencies on ecosystem services across operations.", framework: "TNFD", impact: "high" as const, suggestion: "Conduct LEAP (Locate, Evaluate, Assess, Prepare) analysis starting with priority locations." },
  { id: "3", title: "Just Transition Considerations", description: "Limited disclosure on workforce implications of climate transition strategy.", framework: "ESRS E1", impact: "medium" as const, suggestion: "Develop and disclose just transition framework including reskilling programs and stakeholder engagement." },
  { id: "4", title: "1.5°C Scenario Analysis", description: "Climate scenario analysis limited to 2°C pathway, missing alignment with Paris Agreement ambition.", framework: "TCFD", impact: "medium" as const, suggestion: "Extend scenario analysis to include IEA Net Zero 2050 and NGFS orderly transition scenarios." },
]

const mockRecommendedActions = [
  { id: "1", title: "Complete Scope 3 Emissions Inventory", description: "Prioritize Category 11 (Use of Sold Products) and Category 1 (Purchased Goods & Services) to address ISSB S2 requirements.", priority: "high" as const, effort: "significant" as const, category: "data" as const, frameworks: ["ISSB S2", "CDP"] },
  { id: "2", title: "Conduct TNFD LEAP Assessment", description: "Map nature-related dependencies and impacts across operations and value chain using TNFD LEAP framework.", priority: "high" as const, effort: "significant" as const, category: "strategy" as const, frameworks: ["TNFD"] },
  { id: "3", title: "Enhance Scenario Analysis Coverage", description: "Add 1.5°C aligned scenarios (IEA NZE, NGFS) to existing climate scenario analysis framework.", priority: "medium" as const, effort: "moderate" as const, category: "disclosure" as const, frameworks: ["TCFD", "ISSB S2"] },
  { id: "4", title: "Develop Just Transition Framework", description: "Create comprehensive workforce transition plan addressing reskilling, stakeholder engagement, and social impacts.", priority: "medium" as const, effort: "moderate" as const, category: "strategy" as const, frameworks: ["ESRS E1"] },
  { id: "5", title: "Establish Climate Transition Plan", description: "Formalize detailed transition plan with interim targets, capital allocation, and governance accountability.", priority: "medium" as const, effort: "significant" as const, category: "governance" as const, frameworks: ["ESRS E1", "TCFD"] },
  { id: "6", title: "Implement Internal Audit of ESG Data", description: "Strengthen data quality controls and prepare for limited assurance on sustainability disclosures.", priority: "low" as const, effort: "quick-win" as const, category: "governance" as const, frameworks: ["ISSB S2", "ESRS E1"] },
]

export default function ESGDashboard() {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [companyName, setCompanyName] = useState("")

  const handleAnalyze = async (data: { company: string; frameworks: string[]; file: File | null }) => {
    setIsAnalyzing(true)
    setCompanyName(data.company || "Sample Corporation")
    
    // Simulate analysis delay
    await new Promise((resolve) => setTimeout(resolve, 2500))
    
    setIsAnalyzing(false)
    setShowResults(true)
  }

  const handleExportPDF = () => {
    console.log("Exporting PDF...")
  }

  const handleExportExcel = () => {
    console.log("Exporting Excel...")
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container px-4 py-8 md:px-6 lg:py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            ESG Disclosure Intelligence Copilot
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            AI-powered analysis of corporate sustainability disclosures against leading ESG frameworks
          </p>
        </div>

        {!showResults ? (
          <div className="mx-auto max-w-2xl">
            <AnalysisForm onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Export and Report Info Row */}
            <div className="grid gap-6 lg:grid-cols-2">
              <ReportCard
                company={companyName}
                reportTitle={`${companyName} Sustainability Report 2024`}
                reportDate="March 15, 2024"
                reportYear={2024}
                pages={156}
                fileSize="12.4 MB"
                sourceUrl="#"
              />
              <ExportButtons
                onExportPDF={handleExportPDF}
                onExportExcel={handleExportExcel}
              />
            </div>

            {/* Framework Scores */}
            <FrameworkScores scores={mockFrameworkScores} />

            {/* Evidence Table */}
            <EvidenceTable items={mockEvidenceItems} />

            {/* Disclosures and Gaps */}
            <div className="grid gap-6 lg:grid-cols-2">
              <StrongestDisclosures disclosures={mockStrongestDisclosures} />
              <MissingGaps gaps={mockMissingGaps} />
            </div>

            {/* Recommended Actions */}
            <RecommendedActions actions={mockRecommendedActions} />

            {/* Back Button */}
            <div className="flex justify-center pt-4">
              <button
                onClick={() => setShowResults(false)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
              >
                Start New Analysis
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t bg-card mt-16">
        <div className="container px-4 py-8 md:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-muted-foreground">
              ESG Disclosure Intelligence Copilot - Enterprise Sustainability Analytics
            </p>
            <div className="flex items-center gap-6">
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Documentation
              </a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                API
              </a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Support
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
