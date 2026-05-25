import { FRAMEWORK_REQUIREMENTS, type FrameworkRequirement, type FrameworkSignal } from "../framework-db"
import {
  FRAMEWORK_REFERENCE_SOURCES,
  canSupportStrongEvidence,
  sourceWarningsFor,
  sourcesForFrameworks,
  validateSourceUrl,
  type SourceValidation,
} from "./source-validation"

export type EvidenceStatus =
  | "Met"
  | "Partial"
  | "Mentioned only"
  | "Future intent"
  | "Negative / withdrawn"
  | "Not found"
  | "Extraction unclear"
export type ExtractionQuality = "high" | "medium" | "low"
export type GapType = "disclosure gap" | "data gap" | "governance gap" | "methodology gap" | "strategy gap"
export type Priority = "high" | "medium" | "low"
export type Readiness = "strong" | "partial" | "early" | "limited"

export interface RequirementMatch {
  id: string
  framework: string
  pillar: string
  sourceSheet: "Climate" | "Nature"
  disclosureArea: string
  subTopic: string
  frameworksSupported: string[]
  reuseLevel: string
  requirement: string
  status: EvidenceStatus
  score: number
  confidence: number
  evidenceQuote: string
  evidenceSnippets: string[]
  evidenceLocation: string
  evidenceSource: SourceValidation
  requirementSources: SourceValidation[]
  sourceWarnings: string[]
  reasoning: string
  matchedSignals: string[]
  missingElements: string[]
  extractionQuality: ExtractionQuality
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
  extractionQuality: ExtractionQuality
  extractionWarning?: string
  reportSource: SourceValidation
  frameworkRequirementSources: SourceValidation[]
  sourceWarnings: string[]
  findings: RequirementMatch[]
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

interface TextWindow {
  index: number
  text: string
  normalized: string
}

interface ExtractionAssessment {
  quality: ExtractionQuality
  warning?: string
  reasons: string[]
}

interface WindowScore {
  window: TextWindow
  score: number
  exactMatches: string[]
  synonymMatches: string[]
  phraseMatches: string[]
  contextMatches: string[]
  signals: FrameworkSignal[]
  hasFutureIntent: boolean
  hasNegativeDisclosure: boolean
  hasVagueLanguage: boolean
}

interface ClassificationResult {
  status: EvidenceStatus
  score: number
  confidence: number
  evidenceSnippets: string[]
  evidenceLocation: string
  reasoning: string
  matchedSignals: string[]
  missingElements: string[]
}

const SIGNAL_LABELS: Record<FrameworkSignal, string> = {
  quantitative: "quantitative metric",
  governance: "governance owner or oversight",
  process: "process or control detail",
  target: "target detail",
  baseline: "baseline or base-year detail",
  progress: "progress data",
  methodology: "methodology detail",
  assurance: "assurance or verification",
  boundary: "reporting boundary",
  scenario: "scenario analysis detail",
  financial: "financial implication",
  location: "location-specific detail",
  value_chain: "value-chain coverage",
  nature_dependency: "nature dependency detail",
  nature_impact: "nature impact detail",
  action_plan: "action plan or resource detail",
  double_materiality: "double materiality process",
}

const FRAMEWORK_ORDER = ["TCFD", "ISSB / IFRS S2", "CDP Climate", "ESRS E1", "TNFD", "CDP", "ESRS E4"]

const FUTURE_INTENT_PATTERNS = [
  /\b(plan|plans|planned|intend|intends|intended|aim|aims|expect|expects|will|seek|seeks)\s+to\b/i,
  /\b(working toward|exploring|evaluating|considering|developing|in the process of|future disclosure|future reporting)\b/i,
]

const NEGATIVE_DISCLOSURE_PATTERNS = [
  /\b(withdraw|withdrawn|withdrew|paused|abandoned|discontinued|removed|no longer|not aligned|not currently aligned|does not report|do not report|not pursuing)\b/i,
  /\b(no assurance|not assured|not verified|not validated)\b/i,
]

const VAGUE_LANGUAGE_PATTERNS = [
  /\b(committed to sustainability|support sustainability|care about|strive to|aim to reduce|work to reduce|important to us|responsible business)\b/i,
  /\b(net zero|nature positive|protect biodiversity)\b/i,
]

function unique<T>(values: T[]) {
  return Array.from(new Set(values))
}

function cleanText(text: string) {
  return text.replace(/\s+/g, " ").trim()
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function normalizeText(text: string) {
  return cleanText(
    text
      .replace(/\u0000/g, " ")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[‐‑‒–—]/g, "-")
  ).toLowerCase()
}

function hasTerm(text: string, term: string) {
  const normalizedTerm = normalizeText(term)
  if (!normalizedTerm) return false

  if (/^[a-z0-9\s-]+$/i.test(normalizedTerm)) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalizedTerm)}([^a-z0-9]|$)`, "i")
    return pattern.test(text)
  }

  return text.includes(normalizedTerm)
}

function matchingTerms(text: string, terms: string[]) {
  return unique(terms.filter((term) => hasTerm(text, term)))
}

export function detectFutureIntent(text: string) {
  return FUTURE_INTENT_PATTERNS.some((pattern) => pattern.test(text))
}

export function detectNegativeDisclosure(text: string) {
  return NEGATIVE_DISCLOSURE_PATTERNS.some((pattern) => pattern.test(text))
}

function detectVagueBoilerplate(text: string) {
  return VAGUE_LANGUAGE_PATTERNS.some((pattern) => pattern.test(text))
}

export function detectQuantitativeEvidence(text: string) {
  return /\b\d+(\.\d+)?\s?(%|percent|tco2e|mtco2e|ktco2e|tonnes|tons|metric tons|mwh|gwh|kwh|hectares|m3|million|billion|usd|\$)\b/i.test(text)
}

export function detectGovernanceEvidence(text: string) {
  return /\b(board|committee|director|executive|management|chief sustainability officer|risk committee|audit committee|owner|accountable|oversight|responsibility|governance)\b/i.test(text)
}

function detectProcessEvidence(text: string) {
  return /\b(process|procedure|policy|control|review|assessment|identified|managed|monitored|integrated|prioritized|risk register|enterprise risk management|ERM)\b/i.test(text)
}

function detectTargetEvidence(text: string) {
  return /\b(target|net zero|science-based|SBTi|validated|reduction|decarbonization|by 20\d{2}|near-term|long-term)\b/i.test(text)
}

function detectBaselineEvidence(text: string) {
  return /\b(baseline|base year|base-year|from 20\d{2}|against 20\d{2})\b/i.test(text)
}

function detectProgressEvidence(text: string) {
  return /\b(progress|achieved|reduced|increased|decreased|year-over-year|on track|milestone|implementation|completed)\b/i.test(text)
}

export function detectMethodologyEvidence(text: string) {
  return /\b(methodology|method|calculation|emission factor|GHG Protocol|protocol|criteria|standard|market-based|location-based|scenario|assumption|model|ENCORE|SBTN|LEAP)\b/i.test(text)
}

function detectAssuranceEvidence(text: string) {
  return /\b(assurance|assured|verified|verification|independent auditor|limited assurance|reasonable assurance|third-party)\b/i.test(text)
}

function detectBoundaryEvidence(text: string) {
  return /\b(boundary|organizational boundary|operational control|equity share|consolidation|included categories|excluded categories|Scope 1|Scope 2|Scope 3|value chain)\b/i.test(text)
}

function detectScenarioEvidence(text: string) {
  return /\b(scenario|IEA|NGFS|RCP|SSP|Net Zero 2050|1\.5|2C|2 degree|temperature pathway|stress test|time horizon)\b/i.test(text)
}

function detectFinancialEvidence(text: string) {
  return /\b(financial|revenue|cost|capex|opex|capital expenditure|operating expenditure|asset|liability|cash flow|investment|impairment|budget)\b/i.test(text)
}

function detectLocationEvidence(text: string) {
  return /\b(location|site|facility|region|country|basin|watershed|ecosystem|habitat|protected area|priority location|sensitive location|supplier)\b/i.test(text)
}

function detectValueChainEvidence(text: string) {
  return /\b(value chain|upstream|downstream|supplier|customer|purchased goods|use of sold products|Category 1|Category 11|Scope 3)\b/i.test(text)
}

function detectNatureDependencyEvidence(text: string) {
  return /\b(dependenc|ecosystem service|water dependency|pollination|natural capital|soil|freshwater|resource dependency)\b/i.test(text)
}

function detectNatureImpactEvidence(text: string) {
  return /\b(impact|biodiversity|habitat|species|land use|deforestation|pollution|water stress|ecosystem condition|restoration|conservation)\b/i.test(text)
}

function detectActionPlanEvidence(text: string) {
  return /\b(action plan|actions and resources|roadmap|initiative|milestone|implementation|capital allocation|transition plan|mitigation|restoration|conservation|supplier engagement)\b/i.test(text)
}

function detectDoubleMaterialityEvidence(text: string) {
  return /\b(double materiality|impact materiality|financial materiality|materiality assessment|impacts risks and opportunities|IRO|stakeholder engagement|sustainability statement)\b/i.test(text)
}

function detectSignals(text: string): FrameworkSignal[] {
  const signals: FrameworkSignal[] = []

  if (detectQuantitativeEvidence(text)) signals.push("quantitative")
  if (detectGovernanceEvidence(text)) signals.push("governance")
  if (detectProcessEvidence(text)) signals.push("process")
  if (detectTargetEvidence(text)) signals.push("target")
  if (detectBaselineEvidence(text)) signals.push("baseline")
  if (detectProgressEvidence(text)) signals.push("progress")
  if (detectMethodologyEvidence(text)) signals.push("methodology")
  if (detectAssuranceEvidence(text)) signals.push("assurance")
  if (detectBoundaryEvidence(text)) signals.push("boundary")
  if (detectScenarioEvidence(text)) signals.push("scenario")
  if (detectFinancialEvidence(text)) signals.push("financial")
  if (detectLocationEvidence(text)) signals.push("location")
  if (detectValueChainEvidence(text)) signals.push("value_chain")
  if (detectNatureDependencyEvidence(text)) signals.push("nature_dependency")
  if (detectNatureImpactEvidence(text)) signals.push("nature_impact")
  if (detectActionPlanEvidence(text)) signals.push("action_plan")
  if (detectDoubleMaterialityEvidence(text)) signals.push("double_materiality")

  return unique(signals)
}

export function assessExtractionQuality(text: string): ExtractionAssessment {
  const clean = cleanText(text)
  const wordCount = clean.split(/\s+/).filter(Boolean).length
  const paragraphCount = text.split(/\n{2,}/).filter((part) => cleanText(part).length > 80).length
  const malformedChars = (clean.match(/[�]{1}|[^\x09\x0A\x0D\x20-\x7E]/g) || []).length
  const malformedRatio = clean.length ? malformedChars / clean.length : 1
  const reasons: string[] = []

  if (clean.length < 1200 || wordCount < 180) reasons.push("very short extracted text")
  if (paragraphCount < 3 && clean.length < 6000) reasons.push("limited report structure detected")
  if (malformedRatio > 0.08) reasons.push("malformed extraction characters detected")

  if (reasons.length > 1 || clean.length < 700 || malformedRatio > 0.15) {
    return {
      quality: "low",
      warning: "Report text extraction appears incomplete. Results may understate disclosure quality.",
      reasons,
    }
  }

  if (reasons.length || clean.length < 7000 || paragraphCount < 8) {
    return {
      quality: "medium",
      reasons,
    }
  }

  return { quality: "high", reasons }
}

function splitIntoEvidenceWindows(text: string): TextWindow[] {
  const normalized = text.replace(/\r/g, "\n")
  const blocks = normalized
    .split(/\n{2,}|(?<=\.)\s+(?=[A-Z0-9])/g)
    .map(cleanText)
    .filter((part) => part.length > 35)

  const windows: TextWindow[] = []

  for (let index = 0; index < blocks.length; index += 1) {
    const merged = cleanText([blocks[index - 1], blocks[index], blocks[index + 1]].filter(Boolean).join(" ")).slice(0, 1800)
    if (merged.length > 60) {
      windows.push({ index: windows.length, text: merged, normalized: normalizeText(merged) })
    }
  }

  if (windows.length === 0 && text.trim()) {
    const clean = cleanText(text).slice(0, 1800)
    windows.push({ index: 0, text: clean, normalized: normalizeText(clean) })
  }

  return windows
}

export function scoreEvidenceWindow(requirement: FrameworkRequirement, window: TextWindow): WindowScore {
  const exactMatches = matchingTerms(window.normalized, requirement.keywords)
  const synonymMatches = matchingTerms(window.normalized, requirement.synonyms)
  const phraseMatches = matchingTerms(window.normalized, requirement.relatedPhrases)
  const contextMatches = matchingTerms(window.normalized, requirement.contextTerms)
  const signals = detectSignals(window.text)
  const hasFutureIntent = detectFutureIntent(window.text)
  const hasNegativeDisclosure = detectNegativeDisclosure(window.text)
  const hasVagueLanguage = detectVagueBoilerplate(window.text)

  // The score deliberately blends terminology and evidence quality. A term alone is not enough;
  // substantive signals such as metrics, governance owners, process detail, or methodology must lift the window.
  let score =
    exactMatches.length * 14 +
    synonymMatches.length * 10 +
    phraseMatches.length * 12 +
    contextMatches.length * 3 +
    signals.length * 8

  const requiredSignalHits = requirement.requiredSignals.filter((signal) => signals.includes(signal)).length
  score += requiredSignalHits * 7

  if (hasNegativeDisclosure) score += 8
  if (hasFutureIntent) score += 4
  if (hasVagueLanguage && signals.length < 2) score -= 8

  return {
    window,
    score,
    exactMatches,
    synonymMatches,
    phraseMatches,
    contextMatches,
    signals,
    hasFutureIntent,
    hasNegativeDisclosure,
    hasVagueLanguage,
  }
}

export function findEvidenceWindows(requirement: FrameworkRequirement, windows: TextWindow[]) {
  return windows
    .map((window) => scoreEvidenceWindow(requirement, window))
    .filter((candidate) => candidate.score >= 12)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
}

function scoreForStatus(status: EvidenceStatus, bestScore: number, matchedRequired: number) {
  switch (status) {
    case "Met":
      return Math.min(100, 82 + matchedRequired * 4 + Math.round(bestScore / 22))
    case "Partial":
      return Math.min(79, 52 + matchedRequired * 5 + Math.round(bestScore / 18))
    case "Mentioned only":
      return Math.min(49, 28 + Math.round(bestScore / 16))
    case "Future intent":
      return Math.min(55, 34 + matchedRequired * 3 + Math.round(bestScore / 24))
    case "Negative / withdrawn":
      return Math.min(30, 8 + Math.round(bestScore / 18))
    case "Extraction unclear":
      return 50
    case "Not found":
    default:
      return 10
  }
}

function confidenceFor(status: EvidenceStatus, bestScore: number, extractionQuality: ExtractionQuality, sourceWarnings: string[]) {
  const statusBase: Record<EvidenceStatus, number> = {
    Met: 82,
    Partial: 74,
    "Mentioned only": 65,
    "Future intent": 68,
    "Negative / withdrawn": 72,
    "Not found": 76,
    "Extraction unclear": 38,
  }
  const qualityPenalty = extractionQuality === "low" ? 25 : extractionQuality === "medium" ? 8 : 0
  const sourcePenalty = sourceWarnings.length ? 8 : 0

  return Math.max(30, Math.min(98, statusBase[status] + Math.round(bestScore / 18) - qualityPenalty - sourcePenalty))
}

function missingElementsFor(requirement: FrameworkRequirement, signals: FrameworkSignal[]) {
  return requirement.requiredSignals
    .filter((signal) => !signals.includes(signal))
    .map((signal) => requirement.missingElementHints[signal] || SIGNAL_LABELS[signal])
}

function matchedSignalLabels(score: WindowScore) {
  return unique([
    ...score.exactMatches.map((match) => `keyword: ${match}`),
    ...score.synonymMatches.map((match) => `synonym: ${match}`),
    ...score.phraseMatches.map((match) => `phrase: ${match}`),
    ...score.signals.map((signal) => SIGNAL_LABELS[signal]),
    score.hasFutureIntent ? "future-intent language" : "",
    score.hasNegativeDisclosure ? "negative or withdrawn language" : "",
    score.hasVagueLanguage ? "vague or boilerplate language" : "",
  ].filter(Boolean))
}

export function classifyRequirement(
  requirement: FrameworkRequirement,
  windows: TextWindow[],
  extractionAssessment: ExtractionAssessment,
  sourceWarnings: string[]
): ClassificationResult {
  const candidates = findEvidenceWindows(requirement, windows)

  if (candidates.length === 0) {
    const status: EvidenceStatus = extractionAssessment.quality === "low" ? "Extraction unclear" : "Not found"
    const score = scoreForStatus(status, 0, 0)
    const confidence = confidenceFor(status, 0, extractionAssessment.quality, sourceWarnings)
    const reasoning = status === "Extraction unclear"
      ? "The report extraction is too short or fragmented to fairly classify this requirement as missing."
      : "No semantically relevant evidence window was found for this requirement."

    return {
      status,
      score,
      confidence,
      evidenceSnippets: [],
      evidenceLocation: status === "Extraction unclear" ? "Extraction unclear" : "Not found",
      reasoning,
      matchedSignals: extractionAssessment.warning ? [extractionAssessment.warning] : [],
      missingElements: requirement.requiredSignals.map((signal) => requirement.missingElementHints[signal] || SIGNAL_LABELS[signal]),
    }
  }

  const topCandidates = candidates.slice(0, 3)
  const best = topCandidates[0]
  const aggregateSignals = unique(topCandidates.flatMap((candidate) => candidate.signals))
  const matchedRequired = requirement.requiredSignals.filter((signal) => aggregateSignals.includes(signal)).length
  const requiredCoverage = requirement.requiredSignals.length ? matchedRequired / requirement.requiredSignals.length : 1
  const hasPrimaryTopic = best.exactMatches.length + best.synonymMatches.length + best.phraseMatches.length > 0
  const substantiveSignalCount = aggregateSignals.filter((signal) => requirement.requiredSignals.includes(signal)).length
  const hasSubstance = substantiveSignalCount >= Math.max(1, Math.ceil(requirement.requiredSignals.length * 0.5))
  const onlyVague = best.hasVagueLanguage && aggregateSignals.length < 2
  let status: EvidenceStatus

  if (best.hasNegativeDisclosure) {
    status = "Negative / withdrawn"
  } else if (best.hasFutureIntent && requiredCoverage < 0.7) {
    status = "Future intent"
  } else if (hasPrimaryTopic && requiredCoverage >= 0.7 && hasSubstance && !onlyVague) {
    status = "Met"
  } else if ((hasPrimaryTopic && aggregateSignals.length >= 2) || requiredCoverage >= 0.4) {
    status = "Partial"
  } else {
    status = "Mentioned only"
  }

  const missingElements = status === "Met" ? [] : missingElementsFor(requirement, aggregateSignals)
  const score = scoreForStatus(status, best.score, matchedRequired)
  const confidence = confidenceFor(status, best.score, extractionAssessment.quality, sourceWarnings)
  const evidenceSnippets = topCandidates.map((candidate) => candidate.window.text)
  const matchedSignals = matchedSignalLabels(best)
  const missingText = missingElements.length ? ` Missing elements: ${missingElements.join(", ")}.` : ""
  const reasoning = `${status} because the best evidence window matched ${matchedSignals.slice(0, 5).join(", ") || "related context"}.${missingText}`

  return {
    status,
    score,
    confidence,
    evidenceSnippets,
    evidenceLocation: `Section ${best.window.index + 1}`,
    reasoning,
    matchedSignals,
    missingElements,
  }
}

function readinessFromScore(score: number): Readiness {
  if (score >= 75) return "strong"
  if (score >= 50) return "partial"
  if (score >= 25) return "early"
  return "limited"
}

function priorityForStatus(status: EvidenceStatus, score: number): Priority {
  if (status === "Met") return "low"
  if (score >= 50 || status === "Extraction unclear") return "medium"
  return "high"
}

function toUiStatus(status: EvidenceStatus): "met" | "partial" | "missing" {
  if (status === "Met") return "met"
  if (status === "Not found" || status === "Negative / withdrawn") return "missing"
  return "partial"
}

function gapFor(match: Pick<RequirementMatch, "status" | "reasoning" | "missingElements" | "subTopic">) {
  if (match.status === "Met") return ""
  if (match.status === "Extraction unclear") return "Report text extraction appears incomplete. Results may understate disclosure quality."
  if (match.status === "Not found") return `No report evidence found for ${match.subTopic}.`
  if (match.missingElements.length) return `${match.reasoning}`
  return `Evidence for ${match.subTopic} is not complete enough to score as met.`
}

function recommendationFor(requirement: FrameworkRequirement, status: EvidenceStatus, missingElements: string[]) {
  if (status === "Met") return "No recommendation needed."
  if (status === "Extraction unclear") return "Re-run analysis with a higher-quality PDF, official HTML report page, or selectable-text PDF before treating this as a true disclosure gap."
  if (status === "Future intent") return `${requirement.recommendation} Convert future plans into current-year evidence, owners, dates, and progress where available.`
  if (status === "Negative / withdrawn") return `Confirm the disclosure position and explain the rationale, replacement approach, and whether any alternative standard or metric is used. ${requirement.recommendation}`
  if (missingElements.length) return `${requirement.recommendation} Specifically add: ${missingElements.join(", ")}.`
  return requirement.recommendation
}

function reportYearFromText(text: string) {
  const years = text.match(/\b20(1[8-9]|2[0-9])\b/g)?.map(Number) || []
  return years.length ? Math.max(...years) : null
}

function classifyRequirementToMatch(
  requirement: FrameworkRequirement,
  windows: TextWindow[],
  extractionAssessment: ExtractionAssessment,
  reportSource: SourceValidation
): RequirementMatch {
  const requirementSources = sourcesForFrameworks(requirement.frameworksSupported)
  const sourceWarnings = sourceWarningsFor(reportSource, ...requirementSources)
  const result = classifyRequirement(requirement, windows, extractionAssessment, sourceWarnings)
  let status = result.status
  let score = result.score
  let reasoning = result.reasoning
  const missingElements = [...result.missingElements]

  // Strong evidence should come from a credible company source or official filing. If the source itself is weak,
  // keep the evidence but cap the classification so the dashboard does not overstate assurance.
  if (status === "Met" && !canSupportStrongEvidence(reportSource)) {
    status = "Partial"
    score = Math.min(score, 79)
    missingElements.push("verified official report source")
    reasoning = `${reasoning} Classification capped because the source is not verified as an official company report, filing, or regulator source.`
  }

  const recommendation = recommendationFor(requirement, status, missingElements)
  const provisional = {
    status,
    reasoning,
    missingElements,
    subTopic: requirement.subTopic,
  }
  const gap = gapFor(provisional)

  return {
    id: requirement.id,
    framework: requirement.framework,
    pillar: requirement.pillar,
    sourceSheet: requirement.sourceSheet,
    disclosureArea: requirement.disclosureArea,
    subTopic: requirement.subTopic,
    frameworksSupported: requirement.frameworksSupported,
    reuseLevel: requirement.reuseLevel,
    requirement: requirement.requirement,
    status,
    score,
    confidence: result.confidence,
    evidenceQuote: result.evidenceSnippets[0] || "",
    evidenceSnippets: result.evidenceSnippets,
    evidenceLocation: result.evidenceLocation,
    evidenceSource: reportSource,
    requirementSources,
    sourceWarnings,
    reasoning,
    matchedSignals: result.matchedSignals,
    missingElements,
    extractionQuality: extractionAssessment.quality,
    gap,
    recommendation,
    priority: priorityForStatus(status, score),
    gapType: requirement.gapType,
    falsePositiveRisk: status === "Mentioned only" ? "high" : status === "Extraction unclear" || result.confidence < 60 ? "medium" : "low",
    notes: [reasoning, ...sourceWarnings].filter(Boolean).join(" "),
  }
}

function calculateFrameworkScores(matches: RequirementMatch[]): FrameworkScore[] {
  const frameworks = FRAMEWORK_ORDER.filter((framework) => matches.some((match) => match.frameworksSupported.includes(framework)))

  return frameworks.map((framework) => {
    const relevant = matches.filter((match) => match.frameworksSupported.includes(framework))
    const earnedPoints = relevant.reduce((sum, match) => sum + match.score, 0)
    const possiblePoints = relevant.length * 100
    const score = possiblePoints > 0 ? Math.round((earnedPoints / possiblePoints) * 100) : 0

    return {
      id: framework.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      name: framework,
      score,
      readiness: readinessFromScore(score),
      disclosures: relevant.filter((match) => match.status === "Met").length,
      totalRequirements: relevant.length,
      earnedPoints,
      possiblePoints,
    }
  })
}

export function analyzeDisclosureText(params: {
  text: string
  sourceTitle?: string
  sourceUrl?: string
  sourceType?: string
  companyName?: string
  pages?: number
  selectedFrameworkIds?: string[]
  requirements?: FrameworkRequirement[]
}): EsgAnalysis {
  const sourceTitle = params.sourceTitle || "Analyzed report"
  const requirements = params.requirements || FRAMEWORK_REQUIREMENTS
  const reportSource = validateSourceUrl(params.sourceUrl, {
    sourceName: sourceTitle,
    sourceType: params.sourceType,
    purpose: "company_report",
    companyName: params.companyName,
  })
  const extractionAssessment = assessExtractionQuality(params.text)
  const windows = splitIntoEvidenceWindows(params.text)
  const matches = requirements.map((requirement) => classifyRequirementToMatch(requirement, windows, extractionAssessment, reportSource))
  const earnedPoints = matches.reduce((sum, match) => sum + match.score, 0)
  const possiblePoints = matches.length * 100
  const frameworkScores = calculateFrameworkScores(matches)
  const gapMatches = matches.filter((match) => match.status !== "Met")
  const strongMatches = matches.filter((match) => match.status === "Met")
  const lowConfidenceFlags = matches.filter(
    (match) => match.confidence < 60 || match.falsePositiveRisk !== "low" || match.sourceWarnings.length > 0 || match.status === "Extraction unclear"
  )
  const overallReadinessScore = possiblePoints ? Math.round((earnedPoints / possiblePoints) * 100) : 0
  const averageConfidence = matches.length
    ? Math.round(matches.reduce((sum, match) => sum + match.confidence, 0) / matches.length)
    : 0
  const sourceWarnings = sourceWarningsFor(reportSource, ...FRAMEWORK_REFERENCE_SOURCES)
  const allSourceWarnings = unique([...(extractionAssessment.warning ? [extractionAssessment.warning] : []), ...sourceWarnings])

  const strongestDisclosures = strongMatches
    .slice()
    .sort((a, b) => b.score - a.score || b.confidence - a.confidence)
    .slice(0, 4)
    .map((match) => ({
      id: match.id,
      title: `${match.disclosureArea}: ${match.subTopic}`,
      description: match.evidenceQuote || match.reasoning,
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
      description: match.gap || match.reasoning,
      framework: match.frameworksSupported.join(", "),
      impact: match.priority,
      suggestion: match.recommendation,
    }))

  const extractions = matches
    .filter((match) => match.status !== "Not found")
    .slice()
    .sort((a, b) => b.score - a.score || b.confidence - a.confidence)
    .slice(0, 8)
    .map((match) => ({
      id: match.id,
      title: `${match.framework}: ${match.requirement}`,
      status: toUiStatus(match.status),
      evidence: match.evidenceQuote || match.reasoning,
      pageRef: match.evidenceLocation,
      confidence: match.confidence,
      frameworks: match.frameworksSupported,
    }))

  const gapRecommendations = gapMatches.slice(0, 6).map((match) => ({
    id: match.id,
    title: `${match.requirement}: ${match.status}`,
    status: match.status === "Not found" || match.status === "Negative / withdrawn" ? "missing" as const : "partial" as const,
    affectedFrameworks: match.frameworksSupported,
    aiReasoning: match.reasoning,
    recommendation: match.recommendation,
  }))

  const recommendedActions = gapMatches.slice(0, 8).map((match) => ({
    id: match.id,
    title: `Improve ${match.subTopic}`,
    description: match.recommendation,
    priority: match.priority,
    effort: match.status === "Not found" ? "significant" as const : match.status === "Mentioned only" ? "moderate" as const : "quick-win" as const,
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
    extractionQuality: extractionAssessment.quality,
    extractionWarning: extractionAssessment.warning,
    reportSource,
    frameworkRequirementSources: FRAMEWORK_REFERENCE_SOURCES,
    sourceWarnings: allSourceWarnings,
    findings: matches,
    summary: {
      overallReadinessScore,
      earnedPoints,
      possiblePoints,
      totalChecks: matches.length,
      gapCount: gapMatches.length,
      strongMatchCount: strongMatches.length,
      partialMatchCount: matches.filter((match) => match.status === "Partial").length,
      weakMatchCount: matches.filter((match) => ["Mentioned only", "Future intent", "Extraction unclear"].includes(match.status)).length,
      missingCount: matches.filter((match) => ["Not found", "Negative / withdrawn"].includes(match.status)).length,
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
      "Framework requirements come from lib/framework-db.ts and include keywords, synonyms, related phrases, context terms, and expected evidence signals.",
      "Evidence is searched across the full extracted report, scored in multiple windows, and ranked by relevance plus quality signals.",
      "Classifications are Met, Partial, Mentioned only, Future intent, Negative / withdrawn, Not found, and Extraction unclear.",
      "Met requires substantive evidence such as metrics, governance ownership, process detail, target/base-year/progress data, methodology, assurance, locations, or value-chain detail depending on the requirement.",
      "Extraction quality is assessed before scoring so parser failures are flagged instead of being treated as true disclosure failure.",
      "Recommendations are requirement-specific and generated only from missing, partial, future-intent, negative, mentioned-only, extraction-unclear, or low-confidence findings.",
    ],
  }
}
