import { NextResponse } from "next/server"
import { FRAMEWORK_REQUIREMENTS } from "@/lib/framework-db"
import { analyzeDisclosureText } from "@/lib/esg/scoring"
import { validateSourceUrl, type SourceValidation } from "@/lib/esg/source-validation"

export const runtime = "nodejs"

const pdfParse = require("pdf-parse")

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

function sourceNote(validation: SourceValidation) {
  return validation.warnings[0] || `Source validated as ${validation.sourceType}.`
}

async function extractPdfFromBuffer(buffer: Buffer) {
  const parsed = await pdfParse(buffer)

  return {
    text: parsed.text || "",
    pages: parsed.numpages || 0,
  }
}

async function extractFromUrl(reportUrl: string, companyName?: string, sourceTitle = "Official report") {
  const validation = validateSourceUrl(reportUrl, {
    sourceName: sourceTitle,
    purpose: "company_report",
    companyName,
  })

  if (validation.sourceAuthority === "rejected") {
    throw new Error(validation.warnings[0] || "Rejected source. Use an official company report, filing, or regulator source.")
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
      sourceNote: sourceNote(validation),
      sourceValidation: validation,
    }
  }

  const html = await response.text()

  return {
    text: stripHtml(html),
    pages: 0,
    sourceType: validation.sourceType,
    sourceNote: sourceNote(validation),
    sourceValidation: validation,
  }
}

function analyzeReportText(params: {
  text: string
  sourceTitle: string
  sourceUrl?: string
  sourceType?: string
  companyName?: string
  pages?: number
}) {
  return analyzeDisclosureText({
    ...params,
    requirements: FRAMEWORK_REQUIREMENTS,
  })
}

async function analyzeGet(request: Request) {
  const { searchParams } = new URL(request.url)
  const reportUrl = searchParams.get("reportUrl")
  const companyName = searchParams.get("company") || undefined
  const sourceTitle = searchParams.get("title") || "Official report"

  if (!reportUrl) {
    return NextResponse.json({ error: "Missing reportUrl" }, { status: 400 })
  }

  const extracted = await extractFromUrl(reportUrl, companyName, sourceTitle)
  const analysis = analyzeReportText({
    text: extracted.text,
    sourceTitle,
    sourceUrl: reportUrl,
    sourceType: extracted.sourceType,
    companyName,
    pages: extracted.pages,
  })

  return NextResponse.json({
    success: true,
    reportUrl,
    sourceNote: extracted.sourceNote,
    sourceValidation: extracted.sourceValidation,
    analysis,
  })
}

async function analyzePost(request: Request) {
  const contentType = request.headers.get("content-type") || ""

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData()
    const file = formData.get("file")
    const companyName = typeof formData.get("company") === "string" ? String(formData.get("company")) : undefined

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing uploaded PDF file" }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const extracted = await extractPdfFromBuffer(buffer)
    const analysis = analyzeReportText({
      text: extracted.text,
      sourceTitle: file.name,
      sourceType: "Uploaded PDF report",
      companyName,
      pages: extracted.pages,
    })

    return NextResponse.json({ success: true, analysis })
  }

  const body = await request.json()
  const reportUrl = typeof body.reportUrl === "string" ? body.reportUrl : ""
  const sourceText = typeof body.text === "string" ? body.text : ""
  const companyName = typeof body.company === "string" ? body.company : undefined
  const sourceTitle = typeof body.title === "string" ? body.title : "Official report"

  if (reportUrl) {
    const extracted = await extractFromUrl(reportUrl, companyName, sourceTitle)
    const analysis = analyzeReportText({
      text: extracted.text,
      sourceTitle,
      sourceUrl: reportUrl,
      sourceType: extracted.sourceType,
      companyName,
      pages: extracted.pages,
    })

    return NextResponse.json({
      success: true,
      reportUrl,
      sourceNote: extracted.sourceNote,
      sourceValidation: extracted.sourceValidation,
      analysis,
    })
  }

  if (sourceText.trim()) {
    const analysis = analyzeReportText({
      text: sourceText,
      sourceTitle: sourceTitle || "Pasted report text",
      sourceType: "Provided report text",
      companyName,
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
