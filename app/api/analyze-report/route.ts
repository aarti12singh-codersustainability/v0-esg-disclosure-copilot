import { NextResponse } from "next/server"
import { analyzeDisclosureText } from "@/lib/esg/scoring"

export const runtime = "nodejs"

const pdfParse = require("pdf-parse")

const BLOCKED_SOURCE_DOMAINS = [
  "linkedin.com",
  "youtube.com",
  "facebook.com",
  "instagram.com",
  "medium.com",
  "substack.com",
  "wikipedia.org",
  "esgnews.com",
  "csrwire.com",
]

const OFFICIAL_SOURCE_HINTS = [
  "/sustainability",
  "/esg",
  "/investor",
  "/annual-report",
  "/environment",
  ".pdf",
  "sec.gov",
]

function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
}

function validateSourceUrl(reportUrl: string) {
  try {
    const parsed = new URL(reportUrl)
    const lower = `${parsed.hostname}${parsed.pathname}`.toLowerCase()

    if (BLOCKED_SOURCE_DOMAINS.some((domain) => lower.includes(domain))) {
      return {
        accepted: false,
        sourceType: "Rejected third-party source",
        note: "Blogs, social platforms, videos, and third-party commentary cannot be used as primary evidence.",
      }
    }

    const official = OFFICIAL_SOURCE_HINTS.some((hint) => lower.includes(hint))

    return {
      accepted: true,
      sourceType: official ? "Official or regulator source" : "Web page source - review provenance",
      note: official
        ? "Source passed official-report or regulator-source checks."
        : "Source was analyzed but should be reviewed because it lacks a strong official-report URL signal.",
    }
  } catch {
    return {
      accepted: false,
      sourceType: "Invalid source URL",
      note: "The report URL could not be parsed.",
    }
  }
}

async function extractPdfFromBuffer(buffer: Buffer) {
  const parsed = await pdfParse(buffer)

  return {
    text: parsed.text || "",
    pages: parsed.numpages || 0,
  }
}

async function extractFromUrl(reportUrl: string) {
  const validation = validateSourceUrl(reportUrl)

  if (!validation.accepted) {
    throw new Error(validation.note)
  }

  const response = await fetch(reportUrl, {
    headers: {
      "User-Agent": "ESG Disclosure Evidence Dashboard",
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to download source: ${response.status}`)
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() || ""
  const isPdf = contentType.includes("pdf") || reportUrl.toLowerCase().includes(".pdf")

  if (isPdf) {
    const buffer = Buffer.from(await response.arrayBuffer())
    const extracted = await extractPdfFromBuffer(buffer)

    return {
      ...extracted,
      sourceType: validation.sourceType,
      sourceNote: validation.note,
    }
  }

  const html = await response.text()

  return {
    text: stripHtml(html),
    pages: 0,
    sourceType: validation.sourceType,
    sourceNote: validation.note,
  }
}

async function analyzeGet(request: Request) {
  const { searchParams } = new URL(request.url)
  const reportUrl = searchParams.get("reportUrl")

  if (!reportUrl) {
    return NextResponse.json({ error: "Missing reportUrl" }, { status: 400 })
  }

  const extracted = await extractFromUrl(reportUrl)
  const analysis = analyzeDisclosureText({
    text: extracted.text,
    sourceTitle: searchParams.get("title") || "Official report",
    sourceUrl: reportUrl,
    sourceType: extracted.sourceType,
    pages: extracted.pages,
  })

  return NextResponse.json({
    success: true,
    reportUrl,
    sourceNote: extracted.sourceNote,
    analysis,
  })
}

async function analyzePost(request: Request) {
  const contentType = request.headers.get("content-type") || ""

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData()
    const file = formData.get("file")

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing uploaded PDF file" }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const extracted = await extractPdfFromBuffer(buffer)
    const analysis = analyzeDisclosureText({
      text: extracted.text,
      sourceTitle: file.name,
      sourceType: "Uploaded PDF report",
      pages: extracted.pages,
    })

    return NextResponse.json({ success: true, analysis })
  }

  const body = await request.json()
  const reportUrl = typeof body.reportUrl === "string" ? body.reportUrl : ""
  const sourceText = typeof body.text === "string" ? body.text : ""

  if (reportUrl) {
    const extracted = await extractFromUrl(reportUrl)
    const analysis = analyzeDisclosureText({
      text: extracted.text,
      sourceTitle: body.title || "Official report",
      sourceUrl: reportUrl,
      sourceType: extracted.sourceType,
      pages: extracted.pages,
    })

    return NextResponse.json({
      success: true,
      reportUrl,
      sourceNote: extracted.sourceNote,
      analysis,
    })
  }

  if (sourceText.trim()) {
    const analysis = analyzeDisclosureText({
      text: sourceText,
      sourceTitle: body.title || "Pasted report text",
      sourceType: "Provided report text",
      pages: 0,
    })

    return NextResponse.json({ success: true, analysis })
  }

  return NextResponse.json({ error: "Missing reportUrl, text, or uploaded file" }, { status: 400 })
}

export async function GET(request: Request) {
  try {
    return await analyzeGet(request)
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

export async function POST(request: Request) {
  try {
    return await analyzePost(request)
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
