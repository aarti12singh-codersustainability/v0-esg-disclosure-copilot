import { FRAMEWORK_CHECKS, type FrameworkCheck } from "./framework-checks"
import {
  FRAMEWORK_REFERENCE_SOURCES,
  canSupportStrongEvidence,
  sourceWarningsFor,
  sourcesForFrameworks,
  validateSourceUrl,
  type SourceValidation,
} from "./source-validation"

export type EvidenceStatus = "strong" | "partial" | "weak" | "missing" | "false_positive"
export type GapType = "disclosure gap" | "data gap" | "governance gap" | "methodology gap" | "strategy gap"
export type Priority = "high" | "medium" | "low"
export type Readiness = "strong" | "partial" | "early" | "limited"

export interface RequirementMatch {
  id: string
  sourceSheet: "Climate" | "Nature"
  disclosureArea: string
  subTopic: string
  frameworksSupported: string[]
  reuseLevel: string
  status: EvidenceStatus
  score: 0 | 1 | 2 | 3
  confidence: number
  evidenceQuote: string
  evidenceLocation: string
  evidenceSource: SourceValidation
  requirementSources: SourceValidation[]
  sourceWarnings: string[]
  gap: string
  recommendation: string
  priority: Priority
  gapType: GapType
  falsePositiveRisk: "low" | "medium" | "high"
  notes: string
}

export interface FrameworkScore {
  id: string
  name: string
  score: number
  readiness: Readiness
  disclosures: number
  totalRequirements: number
  earnedPoints: number
  possiblePoints: number
}

export interface EsgAnalysis {
  sourceTitle: string
  sourceUrl?: string
  sourceType: string
  pages: number
  companyName?: string
  reportYear: number | null
  textLength: number
  generatedAt: string
  reportSource: SourceValidation
  frameworkRequirementSources: SourceValidation[]
  sourceWarnings: string[]
  summary: {
    overallReadinessScore: number
    earnedPoints: number
    possiblePoints: number
    totalChecks: number
    gapCount: number
    strongMatchCount: number
    partialMatchCount: number
    weakMatchCount: number
    missingCount: number
    recommendationCount: number
    averageConfidence: number
    lowConfidenceCount: number
  }
  frameworkScores: FrameworkScore[]
  requirementMatches: RequirementMatch[]
  strongestDisclosures: Array<{
    id: string
    title: string
    description: string
    framework: string
    confidence: number
    pageRef: string
  }>
  missingGaps: Array<{
    id: string
    title: string
    description: string
    framework: string
    impact: Priority
    suggestion: string
  }>
  extractions: Array<{
    id: string
    title: string
    status: "met" | "partial" | "missing"
    evidence?: string
    pageRef?: string
    confidence: number
    frameworks: string[]
  }>
  gapRecommendations: Array<{
    id: string
    title: string
    status: "missing" | "partial"
    affectedFrameworks: string[]
    aiReasoning: string
    recommendation: string
  }>
  recommendedActions: Array<{
    id: string
    title: string
    description: string
    priority: Priority
    effort: "quick-win" | "moderate" | "significant"
    category: "governance" | "data" | "disclosure" | "strategy" | "methodology"
    frameworks: string[]
  }>
  lowConfidenceFlags: RequirementMatch[]
  methodologyNotes: string[]
}

interface Chunk {
  index: number
  text: string
}

interface Candidate {
  chunk: Chunk
  keywordHits: number
  phraseHits: number
  signalCount: number
  frameworkOnly: boolean
}

const FRAMEWORK_ORDER = [
  "TCFD",
  "ISSB / IFRS S2",
  "CDP Climate",
  "ESRS E1",
  "TNFD",
  "CDP",
  "ESRS E4",
]

const STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "into",
  "that",
  "this",
  "required",
  "requirement",
  "aligned",
  "partial",
  "climate",
  "nature",
  "disclosure",
  "disclosures",
])

const GENERIC_WEAK_PATTERNS = [
  /we care about/i,
  /support sustainability/i,
  /committed to sustainability/i,
  /aim to reduce/i,
  /working toward/i,
  /intend to/i,
  /plan to/i,
  /net zero/i,
]

const SIGNAL_PATTERNS = [
  /\b(board|committee|audit committee|risk committee|management|executive|owner|accountable|oversight|responsibility)\b/i,
  /\b(process|procedure|policy|control|review|assessment|identified|managed|monitored|integrated)\b/i,
  /\b\d+(\.\d+)?\s?(%|percent|tco2e|mtco2e|tonnes|metric tons|mwh|gwh|million|billion|usd|\$)\b/i,
  /\b(20\d{2}|fy\s?20\d{2}|baseline year|base year|target year)\b/i,
  /\b(scope 1|scope 2|scope 3|category 1|category 2|category 3|category 4|category 5|category 6|category 7|category 8|category 9|category 10|category 11|category 12|category 13|category 14|category 15)\b/i,
  /\b(methodology|emission factor|boundary|ghg protocol|market-based|location-based|assurance|verified|validated|sbti)\b/i,
  /\b(iea|ngfs|ssp|rcp|net zero 2050|1\.5|2c|2 degree|time horizon|short-term|medium-term|long-term|scenario)\b/i,
  /\b(financial impact|capex|opex|revenue|cost|asset|liability|material financial|quantified financial)\b/i,
  /\b(site|location|basin|facility|region|country|watershed|ecosystem|habitat|biodiversity|water stress|land use)\b/i,
  /\b(action plan|progress|milestone|roadmap|transition plan|target|reduction|initiative)\b/i,
]

function cleanText(text: string) {
  return text.replace(/\s+/g, " ").trim()
}

export function splitReportText(text: string): Chunk[] {
  const normalized = text.replace(/\r/g, "\n")
  const paragraphs = normalized
    .split(/\n{2,}|(?<=\.)\s+(?=[A-Z])/g)
    .map(cleanText)
    .filter((part) => part.length > 40)

  const chunks: Chunk[] = []

  for (let index = 0; index < paragraphs.length; index += 1) {
    const current = paragraphs[index]
    const next = paragraphs[index + 1] || ""
    const merged = cleanText(`${current} ${next}`)

    if (merged.length > 80) {
      chunks.push({ index: chunks.length, text: merged.slice(0, 1600) })
    }
  }

  if (chunks.length === 0 && text.trim()) {
    chunks.push({ index: 0, text: cleanText(text).slice(0, 1600) })
  }

  return chunks
}

function termsForCheck(check: FrameworkCheck) {
  const source = [
    check.disclosureArea,
    check.subTopic,
    check.keyDifferenceContext,
    check.outputDeliverable || "",
    check.leapStage || "",
    ...Object.values(check.frameworkRequirements),
  ].join(" ")

  return Array.from(
    new Set(
      source
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    )
  )
}

function phraseHits(check: FrameworkCheck, text: string) {
  const lower = text.toLowerCase()
  const phrases = [check.subTopic, check.disclosureArea, check.outputDeliverable || ""]
    .map((phrase) => phrase.toLowerCase().trim())
    .filter(Boolean)

  return phrases.filter((phrase) => lower.includes(phrase)).length
}

function countSignals(text: string) {
  return SIGNAL_PATTERNS.filter((pattern) => pattern.test(text)).length
}

function frameworkOnlyMatch(check: FrameworkCheck, text: string) {
  const lower = text.toLowerCase()
  const hasFramework = check.frameworksSupported.some((framework) =>
    lower.includes(framework.toLowerCase().replace(" / ", " ")) ||
    lower.includes(framework.toLowerCase().split(" ")[0])
  )
  const hasTopic = termsForCheck(check).some((term) => lower.includes(term))

  return hasFramework && !hasTopic
}

function bestCandidate(check: FrameworkCheck, chunks: Chunk[]): Candidate | null {
  const terms = termsForCheck(check)
  let best: Candidate | null = null

  for (const chunk of chunks) {
    const lower = chunk.text.toLowerCase()
    const keywordHits = terms.filter((term) => lower.includes(term)).length
    const directPhraseHits = phraseHits(check, chunk.text)
    const signalCount = countSignals(chunk.text)
    const candidate: Candidate = {
      chunk,
      keywordHits,
      phraseHits: directPhraseHits,
      signalCount,
      frameworkOnly: frameworkOnlyMatch(check, chunk.text),
    }

    const candidateScore = keywordHits + directPhraseHits * 3 + signalCount
    const bestScore = best
      ? best.keywordHits + best.phraseHits * 3 + best.signalCount
      : -1

    if (candidateScore > bestScore) best = candidate
  }

  if (!best || (best.keywordHits < 2 && best.phraseHits === 0)) return null

  return best
}

function capScore(score: 0 | 1 | 2 | 3, maxScore: 0 | 1 | 2 | 3): 0 | 1 | 2 | 3 {
  return Math.min(score, maxScore) as 0 | 1 | 2 | 3
}

function hasAny(text: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(text))
}

function applyGuardrails(check: FrameworkCheck, quote: string, score: 0 | 1 | 2 | 3) {
  const lower = quote.toLowerCase()
  const topic = check.subTopic.toLowerCase()
  const notes: string[] = []
  let adjusted = score

  if ((topic.includes("target") || lower.includes("net zero") || lower.includes("net-zero")) && lower.includes("net")) {
    const hasTargetDetails = hasAny(quote, [
      /baseline|base year/i,
      /target year|by 20\d{2}/i,
      /scope 1|scope 2|scope 3/i,
      /\d+(\.\d+)?\s?(%|percent)/i,
      /sbti|validated|assured/i,
    ])

    if (!hasTargetDetails) {
      adjusted = capScore(adjusted, 1)
      notes.push("Net zero language lacks baseline, target year, scopes, reduction percentage, or validation detail.")
    }
  }

  if (topic.includes("scope 3")) {
    const hasMethod = hasAny(quote, [/category \d+/i, /purchased goods/i, /use of sold products/i, /boundary/i, /methodology/i, /emission factor/i, /ghg protocol/i])

    if (!hasMethod) {
      adjusted = capScore(adjusted, 2)
      notes.push("Scope 3 evidence lacks categories, boundary, methodology, or emission-factor detail.")
    }
  }

  if (topic.includes("scenario")) {
    const hasScenarioDetail = hasAny(quote, [/iea|ngfs|ssp|rcp|net zero 2050/i, /1\.5|2c|2 degree/i, /short-term|medium-term|long-term|time horizon/i, /financial impact|revenue|cost|asset|capex|opex/i])

    if (!hasScenarioDetail) {
      adjusted = capScore(adjusted, 1)
      notes.push("Scenario analysis evidence lacks named scenarios, assumptions, time horizons, or implications.")
    }
  }

  if (topic.includes("board oversight")) {
    const hasGovernanceDetail = hasAny(quote, [/committee|board|director/i, /role|responsibil|oversight|accountab/i, /quarter|annual|meeting|review/i])

    if (!hasGovernanceDetail) {
      adjusted = capScore(adjusted, 2)
      notes.push("Board oversight evidence lacks role, committee, or responsibility detail.")
    }
  }

  if (check.sourceSheet === "Nature") {
    const hasNatureDetail = hasAny(quote, [/site|location|facility|basin|watershed|region|country/i, /dependenc|impact|risk|opportunit/i, /metric|target|water|land|biodiversity|ecosystem|habitat/i, /action|restoration|conservation|progress/i])

    if (!hasNatureDetail) {
      adjusted = capScore(adjusted, 1)
      notes.push("Nature evidence lacks location-specific impacts, dependencies, actions, targets, or metrics.")
    }
  }

  return { score: adjusted as 0 | 1 | 2 | 3, notes }
}

function scoreToStatus(score: 0 | 1 | 2 | 3, falsePositive: boolean): EvidenceStatus {
  if (falsePositive) return "false_positive"
  if (score === 3) return "strong"
  if (score === 2) return "partial"
  if (score === 1) return "weak"
  return "missing"
}

function readinessFromScore(score: number): Readiness {
  if (score >= 75) return "strong"
  if (score >= 50) return "partial"
  if (score >= 25) return "early"
  return "limited"
}

function priorityForScore(score: number): Priority {
  if (score === 0 || score === 1) return "high"
  if (score === 2) return "medium"
  return "low"
}

function gapTypeForCheck(check: FrameworkCheck): GapType {
  const combined = `${check.disclosureArea} ${check.subTopic}`.toLowerCase()

  if (combined.includes("governance") || combined.includes("board") || combined.includes("management")) return "governance gap"
  if (combined.includes("scope") || combined.includes("metric") || combined.includes("emission") || combined.includes("water") || combined.includes("land") || combined.includes("biodiversity")) return "data gap"
  if (combined.includes("scenario") || combined.includes("method") || combined.includes("financial impact")) return "methodology gap"
  if (combined.includes("strategy") || combined.includes("transition") || combined.includes("risk") || combined.includes("target")) return "strategy gap"
  return "disclosure gap"
}

function recommendationFor(check: FrameworkCheck, status: EvidenceStatus, gapType: GapType) {
  const frameworks = check.frameworksSupported.join(", ")

  if (status === "missing") {
    return `Add a disclosure for ${check.subTopic} that directly addresses ${frameworks}, including the evidence detail needed for the ${gapType}.`
  }

  if (status === "weak") {
    return `Replace vague ${check.subTopic} language with specific evidence, owners, metrics, dates, methodology, and scope boundaries where applicable.`
  }

  if (status === "partial") {
    return `Complete the ${check.subTopic} disclosure by adding the missing details noted in the gap and linking the same evidence across ${frameworks} where reusable.`
  }

  if (status === "false_positive") {
    return `Verify the ${check.subTopic} reference. The report appears to mention a framework without enough actual disclosure evidence.`
  }

  return "No recommendation needed."
}

function gapFor(check: FrameworkCheck, status: EvidenceStatus, guardrailNotes: string[]) {
  if (status === "strong") return ""
  if (guardrailNotes.length) return guardrailNotes.join(" ")
  if (status === "missing") return `No report evidence found for ${check.disclosureArea}: ${check.subTopic}.`
  if (status === "false_positive") return `Potential framework-name match without requirement-level evidence for ${check.subTopic}.`
  return `Evidence for ${check.subTopic} is not complete enough to score as strong.`
}

function sourceTraceForCheck(check: FrameworkCheck, reportSource: SourceValidation) {
  const requirementSources = sourcesForFrameworks(check.frameworksSupported)

  return {
    evidenceSource: reportSource,
    requirementSources,
    sourceWarnings: sourceWarningsFor(reportSource, ...requirementSources),
  }
}

function classifyCheck(check: FrameworkCheck, chunks: Chunk[], reportSource: SourceValidation): RequirementMatch {
  const sourceTrace = sourceTraceForCheck(check, reportSource)
  const candidate = bestCandidate(check, chunks)

  if (!candidate) {
    const gapType = gapTypeForCheck(check)
    const status: EvidenceStatus = "missing"

    return {
      id: check.id,
      sourceSheet: check.sourceSheet,
      disclosureArea: check.disclosureArea,
      subTopic: check.subTopic,
      frameworksSupported: check.frameworksSupported,
      reuseLevel: check.reuseLevel,
      status,
      score: 0,
      confidence: Math.max(45, Math.min(82, reportSource.confidence)),
      evidenceQuote: "",
      evidenceLocation: "Not found",
      ...sourceTrace,
      gap: gapFor(check, status, []),
      recommendation: recommendationFor(check, status, gapType),
      priority: "high",
      gapType,
      falsePositiveRisk: sourceTrace.sourceWarnings.length ? "medium" : "low",
      notes: [check.keyDifferenceContext, ...sourceTrace.sourceWarnings].filter(Boolean).join(" "),
    }
  }

  const quote = cleanText(candidate.chunk.text)
  const genericWeak = GENERIC_WEAK_PATTERNS.some((pattern) => pattern.test(quote))
  const falsePositive = candidate.frameworkOnly || (candidate.keywordHits <= 1 && candidate.signalCount <= 1)
  let score: 0 | 1 | 2 | 3 = 1
  const sourceNotes: string[] = []

  if (candidate.signalCount >= 4 && candidate.phraseHits > 0 && !genericWeak) score = 3
  else if (candidate.signalCount >= 2 || candidate.phraseHits > 0) score = 2

  if (genericWeak) score = capScore(score, 1)

  const guarded = applyGuardrails(check, quote, score)
  score = guarded.score

  if (score === 3 && !canSupportStrongEvidence(reportSource)) {
    score = 2
    sourceNotes.push("Strong evidence capped because the report source is not verified as an official company report, filing, or regulator source.")
  }

  const status = scoreToStatus(score, falsePositive)
  const finalScore = status === "false_positive" ? 0 : score
  const gapType = gapTypeForCheck(check)
  const confidence = Math.max(
    25,
    Math.min(
      98,
      50 + candidate.keywordHits * 4 + candidate.phraseHits * 10 + candidate.signalCount * 5 - (falsePositive ? 35 : 0) - (sourceTrace.sourceWarnings.length ? 10 : 0)
    )
  )

  return {
    id: check.id,
    sourceSheet: check.sourceSheet,
    disclosureArea: check.disclosureArea,
    subTopic: check.subTopic,
    frameworksSupported: check.frameworksSupported,
    reuseLevel: check.reuseLevel,
    status,
    score: finalScore as 0 | 1 | 2 | 3,
    confidence,
    evidenceQuote: status === "missing" || status === "false_positive" ? "" : quote,
    evidenceLocation: `Section ${candidate.chunk.index + 1}`,
    ...sourceTrace,
    gap: gapFor(check, status, [...guarded.notes, ...sourceNotes]),
    recommendation: recommendationFor(check, status, gapType),
    priority: priorityForScore(finalScore),
    gapType,
    falsePositiveRisk: falsePositive ? "high" : confidence < 60 || sourceTrace.sourceWarnings.length ? "medium" : "low",
    notes: [check.keyDifferenceContext, ...guarded.notes, ...sourceNotes, ...sourceTrace.sourceWarnings].filter(Boolean).join(" "),
  }
}

function calculateFrameworkScores(matches: RequirementMatch[]): FrameworkScore[] {
  return FRAMEWORK_ORDER.map((framework) => {
    const relevant = matches.filter((match) => match.frameworksSupported.includes(framework))
    if (relevant.length === 0) return null

    const earnedPoints = relevant.reduce((sum, match) => sum + match.score, 0)
    const possiblePoints = relevant.length * 3
    const score = possiblePoints > 0 ? Math.round((earnedPoints / possiblePoints) * 100) : 0

    return {
      id: framework.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      name: framework,
      score,
      readiness: readinessFromScore(score),
      disclosures: relevant.filter((match) => match.score === 3).length,
      totalRequirements: relevant.length,
      earnedPoints,
      possiblePoints,
    }
  }).filter(Boolean) as FrameworkScore[]
}

function toUiStatus(status: EvidenceStatus): "met" | "partial" | "missing" {
  if (status === "strong") return "met"
  if (status === "missing" || status === "false_positive") return "missing"
  return "partial"
}

function reportYearFromText(text: string) {
  const years = text.match(/\b20(1[8-9]|2[0-9])\b/g)?.map(Number) || []
  return years.length ? Math.max(...years) : null
}

export function analyzeDisclosureText(params: {
  text: string
  sourceTitle?: string
  sourceUrl?: string
  sourceType?: string
  companyName?: string
  pages?: number
  selectedFrameworkIds?: string[]
}): EsgAnalysis {
  const sourceTitle = params.sourceTitle || "Analyzed report"
  const reportSource = validateSourceUrl(params.sourceUrl, {
    sourceName: sourceTitle,
    sourceType: params.sourceType,
    purpose: "company_report",
    companyName: params.companyName,
  })
  const chunks = splitReportText(params.text)
  const matches = FRAMEWORK_CHECKS.map((check) => classifyCheck(check, chunks, reportSource))
  const earnedPoints = matches.reduce((sum, match) => sum + match.score, 0)
  const possiblePoints = matches.length * 3
  const frameworkScores = calculateFrameworkScores(matches)
  const gapMatches = matches.filter((match) => match.score < 3)
  const strongMatches = matches.filter((match) => match.score === 3)
  const lowConfidenceFlags = matches.filter(
    (match) => match.confidence < 60 || match.falsePositiveRisk !== "low" || match.sourceWarnings.length > 0
  )
  const overallReadinessScore = possiblePoints ? Math.round((earnedPoints / possiblePoints) * 100) : 0
  const averageConfidence = matches.length
    ? Math.round(matches.reduce((sum, match) => sum + match.confidence, 0) / matches.length)
    : 0
  const sourceWarnings = sourceWarningsFor(reportSource, ...FRAMEWORK_REFERENCE_SOURCES)

  const strongestDisclosures = strongMatches
    .slice()
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 4)
    .map((match) => ({
      id: match.id,
      title: `${match.disclosureArea}: ${match.subTopic}`,
      description: match.evidenceQuote || "Strong evidence found.",
      framework: match.frameworksSupported.join(", "),
      confidence: match.confidence,
      pageRef: match.evidenceLocation,
    }))

  const missingGaps = gapMatches
    .slice()
    .sort((a, b) => a.score - b.score || b.confidence - a.confidence)
    .slice(0, 6)
    .map((match) => ({
      id: match.id,
      title: `${match.disclosureArea}: ${match.subTopic}`,
      description: match.gap,
      framework: match.frameworksSupported.join(", "),
      impact: match.priority,
      suggestion: match.recommendation,
    }))

  const extractions = matches
    .filter((match) => match.score > 0)
    .slice()
    .sort((a, b) => b.score - a.score || b.confidence - a.confidence)
    .slice(0, 8)
    .map((match) => ({
      id: match.id,
      title: `${match.sourceSheet}: ${match.subTopic}`,
      status: toUiStatus(match.status),
      evidence: match.evidenceQuote || undefined,
      pageRef: match.evidenceLocation,
      confidence: match.confidence,
      frameworks: match.frameworksSupported,
    }))

  const gapRecommendations = gapMatches.slice(0, 6).map((match) => ({
    id: match.id,
    title: `${match.subTopic}: ${match.gapType}`,
    status: match.score === 0 ? "missing" as const : "partial" as const,
    affectedFrameworks: match.frameworksSupported,
    aiReasoning: `${match.sourceSheet} row ${match.id} scored ${match.score}/3 because ${match.gap}`,
    recommendation: match.recommendation,
  }))

  const recommendedActions = gapMatches.slice(0, 8).map((match) => ({
    id: match.id,
    title: `Improve ${match.subTopic}`,
    description: match.recommendation,
    priority: match.priority,
    effort: match.score === 0 ? "significant" as const : match.score === 1 ? "moderate" as const : "quick-win" as const,
    category: match.gapType.replace(" gap", "") as "governance" | "data" | "disclosure" | "strategy" | "methodology",
    frameworks: match.frameworksSupported,
  }))

  return {
    sourceTitle,
    sourceUrl: params.sourceUrl,
    sourceType: reportSource.sourceType,
    pages: params.pages || 0,
    companyName: params.companyName,
    reportYear: reportYearFromText(params.text),
    textLength: params.text.length,
    generatedAt: new Date().toISOString(),
    reportSource,
    frameworkRequirementSources: FRAMEWORK_REFERENCE_SOURCES,
    sourceWarnings,
    summary: {
      overallReadinessScore,
      earnedPoints,
      possiblePoints,
      totalChecks: matches.length,
      gapCount: gapMatches.length,
      strongMatchCount: strongMatches.length,
      partialMatchCount: matches.filter((match) => match.score === 2).length,
      weakMatchCount: matches.filter((match) => match.score === 1).length,
      missingCount: matches.filter((match) => match.score === 0).length,
      recommendationCount: recommendedActions.length,
      averageConfidence,
      lowConfidenceCount: lowConfidenceFlags.length,
    },
    frameworkScores,
    requirementMatches: matches,
    strongestDisclosures,
    missingGaps,
    extractions,
    gapRecommendations,
    recommendedActions,
    lowConfidenceFlags,
    methodologyNotes: [
      "Each Climate and Nature worksheet row is treated as one disclosure check.",
      "Framework requirement references are tied to cached official framework, regulator, and methodology source records wherever supported.",
      "Report evidence sources are ranked: official framework/regulator, official company report, investor relations/SEC filing, official methodology, high-quality reference, then low-confidence sources.",
      "Scores are 0 missing, 1 weak/vague, 2 partial, and 3 strong evidence.",
      "Strong evidence requires an extracted quote plus specific detail; framework-name mentions alone cannot score strong.",
      "Unofficial or unverified sources are flagged for manual review and cannot override official framework guidance.",
      "Recommendations are generated only from missing, weak, partial, false-positive, or low-confidence matches.",
    ],
  }
}
