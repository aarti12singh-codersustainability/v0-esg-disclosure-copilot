import { NextResponse } from "next/server"
import { rankReportSearchResult, sourceConfidenceLabel } from "@/lib/esg/source-validation"

type TavilyResult = {
  title?: string
  url?: string
  content?: string
  score?: number
}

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

function scoreResult(result: TavilyResult, company: string) {
  const title = result.title || ""
  const url = result.url || ""
  const content = result.content || ""
  const sourceRanking = rankReportSearchResult(result, company)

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

  let score = sourceRanking.scoreAdjustment

  if (sourceRanking.validation.sourceAuthority === "rejected") score -= 1000

  // Strongly punish results that do not clearly reference the searched company.
  if (!titleHasCompany && !urlHasCompany && !contentHasCompany) {
    score -= 500
  }

  if (titleHasCompany) score += 100
  if (urlHasCompany) score += 100
  if (contentHasCompany) score += 35

  if (lowerUrl.includes("www.")) score += 10
  if (lowerUrl.includes("/files/")) score += 20
  if (lowerUrl.endsWith(".pdf") || lowerUrl.includes(".pdf")) score += 35

  if (all.includes("sustainability statement")) score += 50
  if (all.includes("sustainability report")) score += 45
  if (all.includes("impact report")) score += 42
  if (all.includes("esg report")) score += 38
  if (all.includes("annual report and accounts")) score += 35
  if (all.includes("annual report")) score += 25
  if (all.includes("climate transition")) score += 25
  if (all.includes("responsible business")) score += 15
  if (all.includes("integrated annual report")) score += 20

  if (all.includes("latest")) score += 10
  if (all.includes("climate")) score += 8
  if (all.includes("biodiversity")) score += 6
  if (all.includes("emissions")) score += 6
  if (all.includes("tcfd")) score += 6
  if (all.includes("scope 3")) score += 6

  const year = getYear(all)
  if (year) {
    score += Math.min(30, Math.max(0, year - 2020) * 6)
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

    const query = `"${company}" official sustainability report ESG annual report impact report PDF site:${company.replace(/\s+/g, "")}.* OR investor relations`

    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        max_results: 10,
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
        const sourceRanking = rankReportSearchResult(result, company)
        const sourceValidation = sourceRanking.validation

        return {
          title: result.title || "Untitled result",
          url: result.url || "",
          content: result.content || "",
          year,
          score,
          sourceType: sourceValidation.sourceType,
          sourceConfidence: sourceConfidenceLabel(sourceValidation.confidence),
          sourceAuthority: sourceValidation.sourceAuthority,
          officialSource: sourceValidation.officialSource,
          sourceWarnings: sourceValidation.warnings,
          sourceValidation,
        }
      })
      .filter((result) => result.url && result.sourceAuthority !== "rejected" && result.score > 0)
      .sort((a, b) => b.score - a.score)

    const selectedReport = rankedResults[0] || null

    return NextResponse.json({
      success: true,
      company,
      selectedReport,
      results: rankedResults.slice(0, 5),
      note: "Results are ranked to prioritize official company sustainability pages, official PDFs, investor relations pages, SEC/regulator filings, and source-authority confidence. Blogs, social platforms, AI summaries, and weak third-party sources are rejected or flagged.",
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: "Search failed",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
