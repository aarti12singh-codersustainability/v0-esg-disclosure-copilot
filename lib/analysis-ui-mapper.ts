export type AnalysisStatus =
  | "Met"
  | "Partial"
  | "Mentioned only"
  | "Future intent"
  | "Negative / withdrawn"
  | "Not found"
  | "Extraction unclear"

export type SourceEvidence = {
  quote: string
  pages?: number[]
  pageRef?: string
  score?: number
  matchedTerms?: string[]
  matchedSignals?: string[]
}

export type AnalysisFinding = {
  id: string
  framework: string
  pillar?: string
  requirement: string
  status: AnalysisStatus | string
  score?: number
  confidence?: number
  evidence?: string
  evidenceSnippets?: string[]
  sourceEvidence?: SourceEvidence[]
  evidenceQuotes?: string[]
  pageRef?: string
  reasoning?: string
  recommendation?: string
  matchedSignals?: string[]
  missingElements?: string[]
  gap?: string
  recommendedFix?: string
  relatedFrameworks?: string[]
}

export type ReportAnalysis = {
  success?: boolean
  assessmentMode?: "contextual" | "screening"
  assessmentNotice?: string
  assessedIds?: string[]
  reportUrl?: string
  pages?: number
  textLength?: number
  extractionQuality?: "high" | "medium" | "low"
  warning?: string
  frameworkScores?: Array<{
    framework: string
    score: number
    met: number
    total: number
  }>
  findings?: AnalysisFinding[]
}

type DashboardStatus = "met" | "partial" | "missing"
type Readiness = "strong" | "partial" | "early" | "limited"
type Priority = "high" | "medium" | "low"
type Effort = "quick-win" | "moderate" | "significant"
type Category = "governance" | "data" | "disclosure" | "strategy"

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function frameworkName(framework: string) {
  switch (framework) {
    case "CDP":
      return "CDP Climate"
    case "ESRS":
      return "ESRS E1"
    default:
      return framework
  }
}

function frameworkId(framework: string) {
  return framework.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

function readinessFromScore(score: number): Readiness {
  if (score >= 70) return "strong"
  if (score >= 50) return "partial"
  if (score >= 30) return "early"
  return "limited"
}

function dashboardStatus(status: string): DashboardStatus {
  if (status === "Met") return "met"
  if (status === "Partial" || status === "Mentioned only" || status === "Future intent") {
    return "partial"
  }

  return "missing"
}

function firstEvidence(finding: AnalysisFinding) {
  return (
    finding.sourceEvidence?.[0]?.quote ||
    finding.evidenceQuotes?.[0] ||
    finding.evidenceSnippets?.[0] ||
    finding.evidence ||
    undefined
  )
}

function pageRef(finding: AnalysisFinding) {
  return finding.pageRef || finding.sourceEvidence?.[0]?.pageRef
}

function gapText(finding: AnalysisFinding) {
  return finding.missingElements?.length
    ? finding.missingElements.join("; ")
    : finding.gap
}

function recommendation(finding: AnalysisFinding) {
  return finding.recommendation || finding.recommendedFix
}

function impactFromFinding(finding: AnalysisFinding): Priority {
  if (finding.status === "Not found" || finding.status === "Negative / withdrawn") return "high"
  if (finding.status === "Partial" || finding.status === "Future intent") return "medium"
  return "low"
}

function effortFromFinding(finding: AnalysisFinding): Effort {
  if ((finding.missingElements?.length || 0) >= 3 || finding.status === "Not found") return "significant"
  if (finding.status === "Partial" || finding.status === "Future intent") return "moderate"
  return "quick-win"
}

function categoryFromFinding(finding: AnalysisFinding): Category {
  const text = `${finding.pillar || ""} ${finding.requirement}`.toLowerCase()

  if (text.includes("governance") || text.includes("board") || text.includes("management")) return "governance"
  if (text.includes("emission") || text.includes("metric") || text.includes("target") || text.includes("data")) return "data"
  if (text.includes("strategy") || text.includes("risk") || text.includes("scenario") || text.includes("nature")) return "strategy"
  return "disclosure"
}

function fallbackFrameworkScores(findings: AnalysisFinding[]) {
  const grouped = new Map<string, AnalysisFinding[]>()

  for (const finding of findings) {
    grouped.set(finding.framework, [...(grouped.get(finding.framework) || []), finding])
  }

  return Array.from(grouped.entries()).map(([framework, frameworkFindings]) => {
    const total = frameworkFindings.length || 1
    const score = Math.round(
      frameworkFindings.reduce((sum, finding) => sum + (finding.score || 0), 0) / total
    )
    const met = frameworkFindings.filter((finding) => finding.status === "Met").length

    return {
      id: frameworkId(framework),
      name: frameworkName(framework),
      score,
      readiness: readinessFromScore(score),
      disclosures: met,
      totalRequirements: total,
    }
  })
}

export function mapAnalysisToDashboard(analysis?: ReportAnalysis | null) {
  const findings = analysis?.findings || []

  if (!findings.length) return null

  const frameworkScores = analysis?.frameworkScores?.length
    ? analysis.frameworkScores.map((score) => ({
        id: frameworkId(score.framework),
        name: frameworkName(score.framework),
        score: score.score,
        readiness: readinessFromScore(score.score),
        disclosures: score.met,
        totalRequirements: score.total,
      }))
    : fallbackFrameworkScores(findings)

  const evidenceItems = findings.map((finding) => ({
    id: finding.id,
    framework: finding.framework,
    requirement: finding.requirement,
    status: dashboardStatus(finding.status),
    evidence: firstEvidence(finding),
    pageRef: pageRef(finding),
    gap: gapText(finding),
    recommendedFix: recommendation(finding),
  }))

  const extractions = findings
    .filter((finding) => finding.status !== "Not found" && finding.status !== "Extraction unclear")
    .slice(0, 7)
    .map((finding) => ({
      id: finding.id,
      title: finding.requirement,
      status: dashboardStatus(finding.status),
      evidence: firstEvidence(finding),
      pageRef: pageRef(finding),
      confidence: clamp(Math.round(finding.confidence || finding.score || 0), 0, 100),
      frameworks: [finding.framework, ...(finding.relatedFrameworks || [])].slice(0, 3),
    }))

  const gapFindings = findings.filter((finding) => finding.status !== "Met")

  const gapRecommendations = gapFindings.slice(0, 6).map((finding) => ({
    id: finding.id,
    title: finding.requirement,
    status: dashboardStatus(finding.status) === "missing" ? "missing" as const : "partial" as const,
    affectedFrameworks: [finding.framework],
    aiReasoning: finding.reasoning || gapText(finding) || "Relevant disclosure details are incomplete.",
    recommendation: recommendation(finding) || "Add requirement-specific disclosure details with source evidence.",
  }))

  const strongestDisclosures = findings
    .filter((finding) => finding.status === "Met")
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 4)
    .map((finding) => ({
      id: finding.id,
      title: finding.requirement,
      description: firstEvidence(finding) || finding.reasoning || "Substantive disclosure evidence found.",
      framework: finding.framework,
      confidence: clamp(Math.round(finding.confidence || finding.score || 0), 0, 100),
      pageRef: pageRef(finding),
    }))

  const missingGaps = gapFindings.slice(0, 4).map((finding) => ({
    id: finding.id,
    title: finding.requirement,
    description: finding.reasoning || gapText(finding) || "Disclosure evidence is incomplete or unavailable.",
    framework: finding.framework,
    impact: impactFromFinding(finding),
    suggestion: recommendation(finding),
  }))

  const recommendedActions = gapFindings.slice(0, 6).map((finding) => ({
    id: finding.id,
    title: finding.requirement,
    description: recommendation(finding) || "Add requirement-specific disclosure details with source evidence.",
    priority: impactFromFinding(finding),
    effort: effortFromFinding(finding),
    category: categoryFromFinding(finding),
    frameworks: [finding.framework],
  }))

  return {
    frameworkScores,
    evidenceItems,
    extractions,
    gapRecommendations,
    strongestDisclosures,
    missingGaps,
    recommendedActions,
  }
}
