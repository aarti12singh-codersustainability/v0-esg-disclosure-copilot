import { NextResponse } from "next/server"

const pdfParse = require("pdf-parse")

const TOPICS = [
  {
    topic: "Scope 1 emissions",
    keywords: ["scope 1", "scope one"],
  },
  {
    topic: "Scope 2 emissions",
    keywords: ["scope 2", "scope two"],
  },
  {
    topic: "Scope 3 emissions",
    keywords: ["scope 3", "scope three", "value chain emissions"],
  },
  {
    topic: "Net zero target",
    keywords: ["net zero", "net-zero", "carbon neutral"],
  },
  {
    topic: "TCFD disclosure",
    keywords: ["tcfd", "task force on climate-related financial disclosures"],
  },
  {
    topic: "Climate scenario analysis",
    keywords: ["scenario analysis", "1.5°c", "2°c", "climate scenario"],
  },
  {
    topic: "Transition plan",
    keywords: ["transition plan", "decarbonization roadmap"],
  },
  {
    topic: "SBTi target",
    keywords: ["sbti", "science based targets"],
  },
  {
    topic: "TNFD / biodiversity",
    keywords: ["tnfd", "biodiversity", "nature-related"],
  },
]

const NEGATIVE_TERMS = [
  "withdraw",
  "withdrawn",
  "abandoned",
  "paused",
  "not aligned",
  "not currently",
  "no longer",
]

const FUTURE_TERMS = [
  "plan to",
  "intend to",
  "aim to",
  "working toward",
  "exploring",
  "evaluating",
]

function classify(snippet: string) {
  const lower = snippet.toLowerCase()

  if (NEGATIVE_TERMS.some((term) => lower.includes(term))) {
    return "Negative / withdrawn"
  }

  if (FUTURE_TERMS.some((term) => lower.includes(term))) {
    return "Future intent"
  }

  const hasNumbers = /\d/.test(snippet)

  if (hasNumbers) return "Partial"

  return "Mentioned only"
}

function extractSnippet(text: string, keywords: string[]) {
  const lower = text.toLowerCase()

  for (const keyword of keywords) {
    const index = lower.indexOf(keyword.toLowerCase())

    if (index !== -1) {
      const start = Math.max(0, index - 300)
      const end = Math.min(text.length, index + 700)

      return text.slice(start, end).replace(/\s+/g, " ").trim()
    }
  }

  return ""
}

async function analyzePdf(reportUrl: string) {
  const response = await fetch(reportUrl)

  if (!response.ok) {
    throw new Error(`Failed to download PDF`)
  }

  const arrayBuffer = await response.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const parsed = await pdfParse(buffer)

  const text = parsed.text || ""

  const findings = TOPICS.map((item) => {
    const snippet = extractSnippet(text, item.keywords)

    if (!snippet) {
      return {
        topic: item.topic,
        status: "Not found",
        evidence: "No relevant evidence found.",
        confidence: 60,
      }
    }

    return {
      topic: item.topic,
      status: classify(snippet),
      evidence: snippet,
      confidence: 82,
    }
  })

  return {
    pages: parsed.numpages,
    textLength: text.length,
    findings,
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)

    const reportUrl = searchParams.get("reportUrl")

    if (!reportUrl) {
      return NextResponse.json(
        { error: "Missing reportUrl" },
        { status: 400 }
      )
    }

    const analysis = await analyzePdf(reportUrl)

    return NextResponse.json({
      success: true,
      reportUrl,
      ...analysis,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: "Analysis failed",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
