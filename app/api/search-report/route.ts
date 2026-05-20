import { NextResponse } from "next/server"

type TavilyResult = {
  title?: string
  url?: string
  content?: string
  score?: number
}

const BLOCKED_DOMAINS = [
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

function getYear(text: string): number | null {
  const years = text.match(/\b20(2[0-9]|1[8-9])\b/g)
  if (!years) return null
  return Math.max(...years.map(Number))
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
    .filter((word) => word.length > 2)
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
  const all = `${lowerTitle} ${lowerUrl} ${lowerContent}`

  const companySlug = normalizeCompany(company)
  const words = companyWords(company)

  const normalizedTitle = normalizeCompany(title)
  const normalizedUrl = normalizeCompany(url)
  const normalizedContent = normalizeCompany(content)

  const titleHasCompany =
    normalizedTitle.includes(companySlug) ||
    words.some((word) => normalizedTitle.includes(word))

  const urlHasCompany =
    normalizedUrl.includes(companySlug) ||
    words.some((word) => normalizedUrl.includes(word))

  const contentHasCompany =
    normalizedContent.includes(companySlug) ||
    words.some((word) => normalizedContent.includes(word))

  let score = 0

  if (isBlocked(url)) score -= 1000

  // Hard penalty for wrong-company results.
  if (!titleHasCompany && !urlHasCompany && !contentHasCompany) {
    score -= 700
  }

  // Exact company relevance.
  if (titleHasCompany) score += 120
  if (urlHasCompany) score += 120
  if (contentHasCompany) score += 40

  // Official and strong URL signals.
  if (lowerUrl.includes("www.")) score += 10
  if (lowerUrl.includes("/files/")) score += 20
  if (lowerUrl.includes("/sustainability/")) score += 25
  if (lowerUrl.includes("/environment/")) score += 25
  if (lowerUrl.includes("/environment/pdf")) score += 75
  if (lowerUrl.includes("/esg/")) score += 25
  if (lowerUrl.includes("/investors/")) score += 18
  if (lowerUrl.includes("/annual-report")) score += 18

  // PDF boost.
  if (lowerUrl.endsWith(".pdf") || lowerUrl.includes(".pdf")) {
    score += 50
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

  // ESG topic signals.
  if (all.includes("climate")) score += 10
  if (all.includes("biodiversity")) score += 8
  if (all.includes("emissions")) score += 8
  if (all.includes("scope 3")) score += 8
  if (all.includes("tcfd")) score += 8
  if (all.includes("net zero")) score += 8
  if (all.includes("science based target")) score += 10

  // Strong explicit year boosts from URL/title.
  if (lowerUrl.includes("2026") || lowerTitle.includes("2026")) score += 150
  if (lowerUrl.includes("2025") || lowerTitle.includes("2025")) score += 120
  if (lowerUrl.includes("2024") || lowerTitle.includes("2024")) score += 35
  if (lowerUrl.includes("2023") || lowerTitle.includes("2023")) score -= 20

  // General year prioritization.
  const year = getYear(all)

  if (year) {
    score += Math.min(120, Math.max(0, year - 2020) * 20)

    if (year >= 2026) score += 140
    else if (year === 2025) score += 120
    else if (year === 2024) score += 40
    else if (year < 2024) score -= 60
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

    const query = `"${company}" 2025 sustainability report ESG report impact report environmental report annual report PDF official`

    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        search_depth: "advanced",
        max_results: 12,
        include_answer: false,
        include_raw_content: false,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()

      return NextResponse.json(
        {
          error: "Tavily search failed",
          details: errorText,
        },
        { status: response.status }
      )
    }

    const data = await response.json()
    const rawResults: TavilyResult[] = data.results || []

    const rankedResults = rawResults
      .map((result) => {
        const text = `${result.title || ""} ${result.url || ""} ${result.content || ""}`
        const year = getYear(text)
        const score = scoreResult(result, company)

        return {
          title: result.title || "Untitled result",
          url: result.url || "",
          content: result.content || "",
          year,
          score,
          sourceType:
            result.url?.toLowerCase().includes(".pdf")
              ? "PDF report"
              : "Web page",
          sourceConfidence:
            score >= 240
              ? "High"
              : score >= 130
                ? "Medium"
                : "Low",
        }
      })
      .filter(
        (result) =>
          result.url &&
          !isBlocked(result.url) &&
          result.score > 0
      )
      .sort((a, b) => b.score - a.score)

    const selectedReport = rankedResults[0] || null

    return NextResponse.json({
      success: true,
      company,
      selectedReport,
      results: rankedResults.slice(0, 5),
      note:
        "Results are ranked to prioritize latest official company ESG, sustainability, environmental, annual, and impact report disclosures.",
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
