export type SourceAuthority =
  | "official_framework_regulator"
  | "official_company_report"
  | "investor_relations_or_sec"
  | "official_methodology"
  | "high_quality_reference"
  | "low_confidence"
  | "rejected"

export type SourceRank = 1 | 2 | 3 | 4 | 5 | 6
export type SourcePurpose = "framework" | "company_report" | "methodology" | "reference"

export interface SourceValidation {
  sourceType: string
  sourceName: string
  sourceUrl: string
  sourceAuthority: SourceAuthority
  retrievalDate: string
  confidence: number
  officialSource: boolean
  rank: SourceRank
  warnings: string[]
}

interface ValidateSourceOptions {
  sourceName?: string
  sourceType?: string
  retrievalDate?: string
  purpose?: SourcePurpose
  companyName?: string
}

interface SearchResultLike {
  title?: string
  url?: string
  content?: string
}

const OFFICIAL_FRAMEWORK_DOMAINS = [
  "ifrs.org",
  "sasb.ifrs.org",
  "fsb-tcfd.org",
  "efrag.org",
  "cdp.net",
  "guidance.cdp.net",
  "tnfd.global",
  "ghgprotocol.org",
  "sciencebasedtargets.org",
  "sciencebasedtargetsnetwork.org",
  "sec.gov",
  "epa.gov",
  "europa.eu",
  "ec.europa.eu",
  "finance.ec.europa.eu",
  "arb.ca.gov",
  "climate.ca.gov",
  "leginfo.legislature.ca.gov",
  "encorenature.org",
  "cbd.int",
]

const REGULATOR_DOMAINS = ["sec.gov", "epa.gov", "arb.ca.gov", "climate.ca.gov", "leginfo.legislature.ca.gov", "europa.eu", "ec.europa.eu"]
const METHODOLOGY_DOMAINS = ["ghgprotocol.org", "sciencebasedtargets.org", "sciencebasedtargetsnetwork.org", "encorenature.org", "cbd.int"]
const INVESTOR_OR_FILING_DOMAINS = ["sec.gov", "annualreports.com"]

const LOW_PRIORITY_DOMAINS = [
  "mckinsey.com",
  "bcg.com",
  "bain.com",
  "deloitte.com",
  "pwc.com",
  "kpmg.com",
  "ey.com",
  "accenture.com",
  "forbes.com",
  "greenbiz.com",
  "esgnews.com",
  "csrwire.com",
  "wikipedia.org",
]

const REJECTED_DOMAINS = [
  "linkedin.com",
  "youtube.com",
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "medium.com",
  "substack.com",
  "scribd.com",
  "slideshare.net",
  "researchgate.net",
  "academia.edu",
  "glassdoor.com",
]

const COMPANY_REPORT_HINTS = [
  "sustainability",
  "esg",
  "annual-report",
  "annual_report",
  "annualreport",
  "integrated-report",
  "integrated_report",
  "impact-report",
  "impact_report",
  "climate-report",
  "climate_report",
  "responsible-business",
  "corporate-responsibility",
  "investor",
  "investors",
  "ir.",
  ".pdf",
]

const HIGH_QUALITY_REFERENCE_DOMAINS = ["reuters.com", "bloomberg.com", "spglobal.com", "msci.com", "morningstar.com"]

function today() {
  return new Date().toISOString().slice(0, 10)
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)))
}

function normalizeHost(host: string) {
  return host.toLowerCase().replace(/^www\./, "")
}

function hostMatches(host: string, domains: string[]) {
  const normalized = normalizeHost(host)
  return domains.some((domain) => normalized === domain || normalized.endsWith(`.${domain}`))
}

function compactName(value?: string) {
  return (value || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "")
}

function companyMatches(value: string, companyName?: string) {
  if (!companyName) return false

  const compactCompany = compactName(companyName)
  if (!compactCompany) return false

  const compactValue = compactName(value)
  const words = companyName
    .toLowerCase()
    .replace(/&/g, "and")
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter((word) => word.length > 2)

  return compactValue.includes(compactCompany) || words.some((word) => compactValue.includes(word))
}

function validation(input: Omit<SourceValidation, "warnings"> & { warnings?: string[] }): SourceValidation {
  return {
    ...input,
    warnings: unique(input.warnings || []),
  }
}

function officialFrameworkSource(sourceName: string, sourceUrl: string, sourceType = "Official framework/regulator source"): SourceValidation {
  return validation({
    sourceType,
    sourceName,
    sourceUrl,
    sourceAuthority: "official_framework_regulator",
    retrievalDate: today(),
    confidence: 98,
    officialSource: true,
    rank: 1,
  })
}

const FRAMEWORK_SOURCE_BY_NAME: Record<string, SourceValidation> = {
  TCFD: officialFrameworkSource("IFRS Foundation - ISSB and TCFD", "https://www.ifrs.org/sustainability/tcfd/"),
  "ISSB / IFRS S2": officialFrameworkSource(
    "IFRS S2 Climate-related Disclosures",
    "https://www.ifrs.org/issued-standards/ifrs-sustainability-standards-navigator/ifrs-s2-climate-related-disclosures/"
  ),
  "CDP Climate": officialFrameworkSource("CDP Question Bank", "https://www.cdp.net/en/disclose/question-bank"),
  CDP: officialFrameworkSource("CDP Question Bank", "https://www.cdp.net/en/disclose/question-bank"),
  "ESRS E1": officialFrameworkSource("EFRAG ESRS Set 1", "https://www.efrag.org/en/sustainability-reporting/esrs"),
  "ESRS E4": officialFrameworkSource("EFRAG ESRS Set 1", "https://www.efrag.org/en/sustainability-reporting/esrs"),
  TNFD: officialFrameworkSource("TNFD Recommendations", "https://tnfd.global/recommendations/"),
  "GHG Protocol": validation({
    sourceType: "Official methodology source",
    sourceName: "GHG Protocol Corporate Standard",
    sourceUrl: "https://ghgprotocol.org/corporate-standard",
    sourceAuthority: "official_methodology",
    retrievalDate: today(),
    confidence: 98,
    officialSource: true,
    rank: 4,
  }),
  SBTi: validation({
    sourceType: "Official methodology source",
    sourceName: "Science Based Targets initiative standards and guidance",
    sourceUrl: "https://sciencebasedtargets.org/standards-and-guidance",
    sourceAuthority: "official_methodology",
    retrievalDate: today(),
    confidence: 96,
    officialSource: true,
    rank: 4,
  }),
  SEC: officialFrameworkSource(
    "SEC climate-related disclosure rulemaking",
    "https://www.sec.gov/rules-regulations/2024/03/s7-10-22",
    "Official regulator source"
  ),
  "California climate regulation": officialFrameworkSource("California Air Resources Board climate disclosure program", "https://ww2.arb.ca.gov/"),
  EPA: validation({
    sourceType: "Official methodology source",
    sourceName: "EPA GHG Emission Factors Hub",
    sourceUrl: "https://www.epa.gov/climateleadership/ghg-emission-factors-hub",
    sourceAuthority: "official_methodology",
    retrievalDate: today(),
    confidence: 96,
    officialSource: true,
    rank: 4,
  }),
  ENCORE: officialFrameworkSource("ENCORE nature risk tool", "https://encorenature.org/"),
  SBTN: validation({
    sourceType: "Official methodology source",
    sourceName: "Science Based Targets Network guidance",
    sourceUrl: "https://sciencebasedtargetsnetwork.org/company/guidance/",
    sourceAuthority: "official_methodology",
    retrievalDate: today(),
    confidence: 96,
    officialSource: true,
    rank: 4,
  }),
  "Global Biodiversity Framework": officialFrameworkSource("Convention on Biological Diversity - Global Biodiversity Framework", "https://www.cbd.int/gbf/"),
}

export const FRAMEWORK_REFERENCE_SOURCES = unique(Object.values(FRAMEWORK_SOURCE_BY_NAME).map((source) => source.sourceUrl))
  .map((sourceUrl) => Object.values(FRAMEWORK_SOURCE_BY_NAME).find((source) => source.sourceUrl === sourceUrl))
  .filter(Boolean) as SourceValidation[]

export function sourcesForFrameworks(frameworks: string[]) {
  const sources = frameworks
    .map((framework) => FRAMEWORK_SOURCE_BY_NAME[framework])
    .filter(Boolean) as SourceValidation[]

  if (sources.length > 0) return sources

  return [
    validation({
      sourceType: "Framework guidance source not verified",
      sourceName: "FrameworkMap.xlsx row",
      sourceUrl: "local:FrameworkMap.xlsx",
      sourceAuthority: "low_confidence",
      retrievalDate: today(),
      confidence: 45,
      officialSource: false,
      rank: 6,
      warnings: ["Framework guidance source not verified", "Manual review recommended"],
    }),
  ]
}

export function validateSourceUrl(sourceUrl?: string, options: ValidateSourceOptions = {}): SourceValidation {
  const retrievalDate = options.retrievalDate || today()
  const purpose = options.purpose || "reference"
  const sourceName = options.sourceName || "Source"

  if (!sourceUrl?.trim()) {
    return validation({
      sourceType: options.sourceType || "Uploaded or pasted source - provenance not verified",
      sourceName,
      sourceUrl: "",
      sourceAuthority: "low_confidence",
      retrievalDate,
      confidence: purpose === "company_report" ? 62 : 35,
      officialSource: false,
      rank: 6,
      warnings: ["Source URL not available", "Manual review recommended"],
    })
  }

  try {
    const parsed = new URL(sourceUrl)
    const host = normalizeHost(parsed.hostname)
    const path = decodeURIComponent(parsed.pathname).toLowerCase()
    const full = `${host}${path}`
    const searchable = `${sourceName} ${full}`
    const hasReportHint = COMPANY_REPORT_HINTS.some((hint) => full.includes(hint))
    const matchesCompany = companyMatches(searchable, options.companyName)

    if (hostMatches(host, REJECTED_DOMAINS)) {
      return validation({
        sourceType: "Rejected low-authority source",
        sourceName,
        sourceUrl,
        sourceAuthority: "rejected",
        retrievalDate,
        confidence: 5,
        officialSource: false,
        rank: 6,
        warnings: ["Unofficial interpretation detected", "Manual review recommended"],
      })
    }

    if (purpose === "company_report" && hostMatches(host, INVESTOR_OR_FILING_DOMAINS)) {
      return validation({
        sourceType: hostMatches(host, ["sec.gov"]) ? "SEC filing or regulator source" : "Investor relations filing source",
        sourceName,
        sourceUrl,
        sourceAuthority: "investor_relations_or_sec",
        retrievalDate,
        confidence: 94,
        officialSource: true,
        rank: 3,
      })
    }

    if (hostMatches(host, OFFICIAL_FRAMEWORK_DOMAINS)) {
      const methodology = hostMatches(host, METHODOLOGY_DOMAINS)
      const regulator = hostMatches(host, REGULATOR_DOMAINS)

      return validation({
        sourceType: methodology
          ? "Official methodology source"
          : regulator
            ? "Official regulator source"
            : "Official framework/regulator source",
        sourceName,
        sourceUrl,
        sourceAuthority: methodology ? "official_methodology" : "official_framework_regulator",
        retrievalDate,
        confidence: 96,
        officialSource: true,
        rank: methodology ? 4 : 1,
      })
    }

    if (purpose === "company_report" && hasReportHint) {
      return validation({
        sourceType: matchesCompany ? "Official company sustainability or annual report" : "Potential official company report",
        sourceName,
        sourceUrl,
        sourceAuthority: "official_company_report",
        retrievalDate,
        confidence: matchesCompany ? 88 : 76,
        officialSource: matchesCompany,
        rank: matchesCompany ? 2 : 3,
        warnings: matchesCompany ? [] : ["Framework guidance source not verified", "Manual review recommended"],
      })
    }

    if (hostMatches(host, HIGH_QUALITY_REFERENCE_DOMAINS)) {
      return validation({
        sourceType: "High-quality reference source",
        sourceName,
        sourceUrl,
        sourceAuthority: "high_quality_reference",
        retrievalDate,
        confidence: 58,
        officialSource: false,
        rank: 5,
        warnings: ["Unofficial interpretation detected", "Manual review recommended"],
      })
    }

    if (hostMatches(host, LOW_PRIORITY_DOMAINS)) {
      return validation({
        sourceType: "Low-confidence third-party interpretation",
        sourceName,
        sourceUrl,
        sourceAuthority: "low_confidence",
        retrievalDate,
        confidence: 32,
        officialSource: false,
        rank: 6,
        warnings: ["Unofficial interpretation detected", "Manual review recommended"],
      })
    }

    return validation({
      sourceType: options.sourceType || "Unverified web source",
      sourceName,
      sourceUrl,
      sourceAuthority: "low_confidence",
      retrievalDate,
      confidence: 40,
      officialSource: false,
      rank: 6,
      warnings: ["Framework guidance source not verified", "Potential mismatch between source and official standard", "Manual review recommended"],
    })
  } catch {
    return validation({
      sourceType: "Invalid source URL",
      sourceName,
      sourceUrl,
      sourceAuthority: "rejected",
      retrievalDate,
      confidence: 0,
      officialSource: false,
      rank: 6,
      warnings: ["Source URL could not be parsed", "Manual review recommended"],
    })
  }
}

export function canSupportStrongEvidence(source: SourceValidation) {
  return (
    source.officialSource ||
    source.sourceAuthority === "official_company_report" ||
    source.sourceAuthority === "investor_relations_or_sec"
  ) && source.sourceAuthority !== "rejected"
}

export function sourceConfidenceLabel(confidence: number) {
  if (confidence >= 80) return "High"
  if (confidence >= 55) return "Medium"
  return "Low"
}

export function rankReportSearchResult(result: SearchResultLike, companyName: string) {
  const validation = validateSourceUrl(result.url, {
    sourceName: result.title || "Search result",
    purpose: "company_report",
    companyName,
  })

  const authorityBonus: Record<SourceAuthority, number> = {
    official_framework_regulator: 90,
    official_company_report: 180,
    investor_relations_or_sec: 150,
    official_methodology: 80,
    high_quality_reference: 10,
    low_confidence: -80,
    rejected: -1000,
  }

  const text = `${result.title || ""} ${result.url || ""} ${result.content || ""}`
  const companyBonus = companyMatches(text, companyName) ? 80 : -120
  const pdfBonus = result.url?.toLowerCase().includes(".pdf") ? 25 : 0

  return {
    validation,
    scoreAdjustment: authorityBonus[validation.sourceAuthority] + companyBonus + pdfBonus + Math.round(validation.confidence / 3),
  }
}

export function sourceWarningsFor(...sources: SourceValidation[]) {
  return unique(sources.flatMap((source) => source.warnings))
}
