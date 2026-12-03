import { NextResponse } from "next/server"

type TavilyResult = {
  title?: string
  url?: string
  content?: string
  score?: number
}

const BLOCKED_DOMAINS = [
  "reportscout.com",
  "reportscout.io",
  "annualreports.com",
  "scribd.com",
  "linkedin.com",
  "youtube.com",
  "facebook.com",
  "instagram.com",
  "researchgate.net",
  "slideshare.net",
  "academia.edu",
  "medium.com",
  "glassdoor.com",
]

const GENERIC_COMPANY_WORDS = [
  "company",
  "corporation",
  "corp",
  "inc",
  "incorporated",
  "llc",
  "ltd",
  "limited",
  "plc",
  "co",
  "group",
  "holdings",
  "holding",
  "international",
  "global",
  "organic",
  "farm",
  "farms",
]

const CORPORATE_REPORT_SIGNALS = [
  "environmental progress report",
  "annual report and accounts",
  "integrated annual report",
  "corporate responsibility report",
  "responsible business report",
  "sustainability statement",
  "sustainability report",
  "global impact report",
  "environmental report",
  "climate report",
  "impact report",
  "annual report",
  "esg report",
]

const CORPORATE_REPORT_URL_SIGNALS = [
  "impactreport",
  "impact-report",
  "annualreport",
  "annual-report",
  "sustainabilityreport",
  "sustainability-report",
  "esgreport",
  "esg-report",
  "environmentalreport",
  "environmental-report",
]

const NARROW_DOCUMENT_SIGNALS = [
  "case study",
  "case-study",
  "case_study",
  "how-to",
  "how to guide",
  "how-to-guide",
  "guide_",
  "official sweepstakes rules",
  "sweepstakes",
  "rules",
  "grant",
  "press release",
  "news release",
  "blog",
  "article",
  "webinar",
  "presentation",
  "slides",
  "white paper",
  "life cycle assessment",
  "product delivery system",
]

function getYears(text: string) {
  return (text.match(/\b20(2[0-9]|1[8-9])\b/g) || []).map(Number)
}

function getYear(text: string): number | null {
  const years = getYears(text)
  const plausible = years.filter(year => year <= new Date().getUTCFullYear())
  if (!plausible.length) return null
  return Math.max(...plausible)
}

function normalizeCompany(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "")
}

function companyWords(company: string) {
  return company
    .toLowerCase()
    .replace(/&/g, "and")
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter(
      (word) => word.length > 2 && !GENERIC_COMPANY_WORDS.includes(word)
    )
}

function hasAnyCompanyWord(normalizedText: string, words: string[]) {
  return words.some((word) => normalizedText.includes(word))
}

function hasCorporateReportSignal(text: string) {
  const lower = text.toLowerCase()
  const normalized = normalizeCompany(text)

  return (
    CORPORATE_REPORT_SIGNALS.some((signal) => lower.includes(signal)) ||
    CORPORATE_REPORT_URL_SIGNALS.some(
      (signal) =>
        lower.includes(signal) || normalized.includes(normalizeCompany(signal))
    )
  )
}

function hasNarrowDocumentSignal(title: string, url: string) {
  const lower = `${title} ${url}`.toLowerCase()
  return NARROW_DOCUMENT_SIGNALS.some((signal) => lower.includes(signal))
}

function companyMatchFor(result: TavilyResult, company: string) {
  const title = result.title || ""
  const url = result.url || ""
  const content = result.content || ""
  const companySlug = normalizeCompany(company)
  const words = companyWords(company)

  const normalizedTitle = normalizeCompany(title)
  const normalizedUrl = normalizeCompany(url)
  const normalizedContent = normalizeCompany(content)

  const titleHasCompany =
    normalizedTitle.includes(companySlug) ||
    hasAnyCompanyWord(normalizedTitle, words)

  const urlHasCompany =
    normalizedUrl.includes(companySlug) ||
    hasAnyCompanyWord(normalizedUrl, words)

  const contentHasCompany =
    normalizedContent.includes(companySlug) ||
    hasAnyCompanyWord(normalizedContent, words)

  return {
    titleHasCompany,
    urlHasCompany,
    contentHasCompany,
    hasCompany: titleHasCompany || urlHasCompany || contentHasCompany,
    companySlug,
    words,
  }
}

function isBlocked(url: string) {
  const lower = url.toLowerCase()
  return BLOCKED_DOMAINS.some((domain) => lower.includes(domain))
}

function scoreResult(result: TavilyResult, company: string) {
  const title = result.title || ""
  const url = result.url || ""
  const content = result.content || ""

  const lowerTitle = title.toLowerCase()
  const lowerUrl = url.toLowerCase()
  const lowerContent = content.toLowerCase()
  const titleUrl = `${lowerTitle} ${lowerUrl}`
  const all = `${titleUrl} ${lowerContent}`
  const normalizedUrl = normalizeCompany(url)
  const companyMatch = companyMatchFor(result, company)
  const titleUrlHasReport = hasCorporateReportSignal(titleUrl)
  const allHasReport = hasCorporateReportSignal(all)
  const narrowDocument = hasNarrowDocumentSignal(title, url)

  let score = 0

  if (isBlocked(url)) score -= 1000

  // Hard penalty for wrong-company results.
  if (!companyMatch.hasCompany) {
    score -= 700
  }

  // Exact company relevance.
  if (companyMatch.titleHasCompany) score += 120
  if (companyMatch.urlHasCompany) score += 120
  if (companyMatch.contentHasCompany) score += 40

  // Official and strong URL signals.
  if (lowerUrl.includes("www.")) score += 10
  if (lowerUrl.includes("/files/")) score += 20
  if (lowerUrl.includes("/sustainability/")) score += 25
  if (lowerUrl.includes("/environment/")) score += 25
  if (lowerUrl.includes("/environment/pdf")) score += 75
  if (lowerUrl.includes("/esg/")) score += 25
  if (lowerUrl.includes("/investors/")) score += 18
  if (lowerUrl.includes("/annual-report")) score += 18

  if (
    normalizedUrl.includes(`${companyMatch.companySlug}impactreport`) ||
    normalizedUrl.includes(`${companyMatch.companySlug}annualreport`) ||
    companyMatch.words.some(
      (word) =>
        normalizedUrl.includes(`${word}impactreport`) ||
        normalizedUrl.includes(`${word}annualreport`)
    )
  ) {
    score += 140
  }

  if (lowerUrl.includes("impactreport") && companyMatch.urlHasCompany) {
    score += 60
  }

  // PDF boost, but do not let every uploaded PDF outrank a true report landing page.
  if (lowerUrl.endsWith(".pdf") || lowerUrl.includes(".pdf")) {
    score += 35
  }

  // Report type signals.
  if (all.includes("environmental progress report")) score += 90
  if (all.includes("sustainability statement")) score += 70
  if (all.includes("sustainability report")) score += 65
  if (all.includes("impact report")) score += 60
  if (all.includes("corporate responsibility report")) score += 55
  if (all.includes("global impact report")) score += 55
  if (all.includes("esg report")) score += 50
  if (all.includes("annual report and accounts")) score += 42
  if (all.includes("annual report")) score += 35
  if (all.includes("climate transition")) score += 30
  if (all.includes("responsible business")) score += 22
  if (all.includes("integrated annual report")) score += 22

  // Narrow source documents can mention sustainability but are not the company report.
  if (narrowDocument) score -= allHasReport ? 180 : 260
  if (narrowDocument && (lowerUrl.endsWith(".pdf") || lowerUrl.includes(".pdf"))) {
    score -= 80
  }

  // ESG topic signals.
  if (all.includes("climate")) score += 10
  if (all.includes("biodiversity")) score += 8
  if (all.includes("emissions")) score += 8
  if (all.includes("scope 3")) score += 8
  if (all.includes("tcfd")) score += 8
  if (all.includes("net zero")) score += 8
  if (all.includes("science based target")) score += 10

  // Strong explicit year boosts only apply when the title or URL itself looks like a report.
  const titleUrlYear = getYear(titleUrl)

  if (titleUrlYear && titleUrlHasReport) {
    if (titleUrlYear >= 2026) score += 150
    else if (titleUrlYear === 2025) score += 120
    else if (titleUrlYear === 2024) score += 35
    else if (titleUrlYear <= 2023) score -= 20

    score += Math.min(120, Math.max(0, titleUrlYear - 2020) * 20)

    if (titleUrlYear >= 2026) score += 140
    else if (titleUrlYear === 2025) score += 120
    else if (titleUrlYear === 2024) score += 40
    else if (titleUrlYear < 2024) score -= 60
  } else if (allHasReport) {
    const year = getYear(all)

    if (year) {
      score += Math.min(60, Math.max(0, year - 2020) * 10)
      if (year >= 2025) score += 45
      else if (year === 2024) score += 30
      else if (year < 2024) score -= 40
    }
  }

  return score
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)

    const company = searchParams.get("company")?.trim()

    if (!company) {
      return NextResponse.json(
        { error: "Missing company name" },
        { status: 400 }
      )
    }

    const apiKey = process.env.TAVILY_API_KEY

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing TAVILY_API_KEY environment variable" },
        { status: 500 }
      )
    }

    if (company.length > 180) return NextResponse.json({error:"Company name too long"},{status:400})
    const yearNow = new Date().getUTCFullYear()
    const queries = [
      `"${company}" environmental progress sustainability impact report ${yearNow} ${yearNow-1} PDF`,
      `"${company}" corporate responsibility ESG sustainability report filetype:pdf`,
      `"${company}" sustainability reporting disclosures annual report investor relations`,
    ]
    const searches = await Promise.allSettled(queries.map(async query => {
      const response = await fetch("https://api.tavily.com/search", {
        method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${apiKey}`},
        body:JSON.stringify({query,search_depth:"advanced",max_results:12,include_answer:false,include_raw_content:false}),
        signal:AbortSignal.timeout(25000)
      })
      if (!response.ok) throw new Error("Search provider returned "+response.status)
      const data=await response.json()
      return (data.results || []) as TavilyResult[]
    }))
    if(searches.every(s=>s.status==="rejected")) return NextResponse.json({error:"Report search provider unavailable. Try again or upload a document."},{status:502})
    const rawResults = Array.from(new Map(searches.flatMap(s=>s.status==="fulfilled"?s.value:[]).filter(s=>s.url).map(s=>[s.url,s])).values())
    const rankedResults = rawResults
      .map((result) => {
        const year = getYear(`${result.title || ""} ${result.url || ""}`)
        const score = scoreResult(result, company)
        let pdfCandidate = false
        try { const u = new URL(result.url || ""); pdfCandidate = u.protocol === "https:" && /\.pdf$/i.test(u.pathname) } catch {}
        const companyMatch = companyMatchFor(result, company)

        return {
          title: result.title || "Untitled result",
          url: result.url || "",
          content: result.content || "",
          year,
          score,
          companyMatched: companyMatch.hasCompany && (companyMatch.titleHasCompany || companyMatch.urlHasCompany),
          pdfCandidate,
          sourceType:
            pdfCandidate
              ? "PDF report"
              : "Web page",
          sourceConfidence:
            "Unverified candidate",
        }
      })
      .filter(
        (result) =>
          result.url &&
          hasCorporateReportSignal(`${result.title} ${result.url}`) &&
          !hasNarrowDocumentSignal(result.title, result.url) &&
          result.companyMatched &&
          !isBlocked(result.url) &&
          result.score > 0
      )
      .sort((a,b) => Number(b.pdfCandidate)-Number(a.pdfCandidate) || (b.year || 0)-(a.year || 0) || b.score-a.score)
      .map(({companyMatched,pdfCandidate,...result})=>result)

    const selectedReport = rankedResults.find(r=>r.sourceType==="PDF report") || null

    return NextResponse.json({
      success: true,
      company,
      selectedReport,
      results: rankedResults.slice(0, 12),
      note:
        "Unverified search candidates; confirm company, publisher and reporting period before analysis.",
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: "Search failed",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    )
  }
}
