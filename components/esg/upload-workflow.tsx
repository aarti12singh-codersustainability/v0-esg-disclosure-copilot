"use client"

import { useState, useCallback, useEffect } from "react"
import {
  Upload,
  FileText,
  X,
  Sparkles,
  Search,
  ScanSearch,
  GitBranch,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Loader2,
  Brain,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { DocumentPreview } from "./document-preview"

const FRAMEWORKS = [
  { id: "tcfd", name: "TCFD", description: "Task Force on Climate-related Financial Disclosures" },
  { id: "issb-s2", name: "ISSB S2", description: "Climate-related Disclosures Standard" },
  { id: "cdp", name: "CDP Climate", description: "Carbon Disclosure Project" },
  { id: "esrs-e1", name: "ESRS E1", description: "European Sustainability Reporting Standards" },
  { id: "tnfd", name: "TNFD", description: "Taskforce on Nature-related Financial Disclosures" },
]

interface WorkflowStage {
  id: string
  label: string
  description: string
  status: "pending" | "processing" | "complete"
  result?: string
  icon: React.ComponentType<{ className?: string }>
}

interface FoundReport {
  title: string
  url: string
  year?: number | null
  sourceType?: string
  sourceConfidence?: string
  score?: number
  content?: string
}

const initialStages: WorkflowStage[] = [
  { id: "reading", label: "Reading document", description: "Preparing source for review", status: "pending", icon: FileText },
  { id: "extracting", label: "Extracting ESG disclosures", description: "Identifying sustainability statements", status: "pending", icon: ScanSearch },
  { id: "detecting", label: "Detecting framework alignment", description: "Mapping to ESG frameworks", status: "pending", icon: GitBranch },
  { id: "identifying", label: "Identifying disclosure gaps", description: "Finding missing requirements", status: "pending", icon: AlertTriangle },
  { id: "generating", label: "Generating recommendations", description: "Creating actionable insights", status: "pending", icon: Lightbulb },
]

interface UploadWorkflowProps {
  onAnalysisComplete: (data: {
    company: string
    frameworks: string[]
    file: File
    documentType: string
    pages: number
  }) => void
}

export function UploadWorkflow({ onAnalysisComplete }: UploadWorkflowProps) {
  const [company, setCompany] = useState("")
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>(["tcfd", "issb-s2", "cdp", "esrs-e1", "tnfd"])
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [stages, setStages] = useState<WorkflowStage[]>(initialStages)
  const [currentStageIndex, setCurrentStageIndex] = useState(-1)
  const [detectedDocumentType, setDetectedDocumentType] = useState<string | undefined>()
  const [estimatedPages, setEstimatedPages] = useState<number | undefined>()
  const [foundReport, setFoundReport] = useState<FoundReport | null>(null)
  const [searchError, setSearchError] = useState("")

  const toggleFramework = (id: string) => {
    setSelectedFrameworks((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    )
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)

    const file = e.dataTransfer.files[0]

    if (file && file.type === "application/pdf") {
      setUploadedFile(file)
      setFoundReport(null)
      setSearchError("")
      setCurrentStageIndex(-1)
      setIsProcessing(false)

      const estimatedPageCount = Math.max(1, Math.round(file.size / 1024 / 100))
      setEstimatedPages(estimatedPageCount)
      setDetectedDocumentType("Uploaded ESG Report")
    }
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]

    if (file) {
      setUploadedFile(file)
      setFoundReport(null)
      setSearchError("")
      setCurrentStageIndex(-1)
      setIsProcessing(false)

      const estimatedPageCount = Math.max(1, Math.round(file.size / 1024 / 100))
      setEstimatedPages(estimatedPageCount)
      setDetectedDocumentType("Uploaded ESG Report")
    }
  }

  const stageResults = [
    uploadedFile ? `Prepared ${estimatedPages || "uploaded"} pages for review` : "Report candidate prepared",
    "Disclosure extraction workflow prepared",
    "Selected frameworks prepared for evaluation",
    "Disclosure completeness review prepared",
    "Evidence-based recommendation workflow prepared",
  ]

  useEffect(() => {
    if (!isProcessing || currentStageIndex < 0) return

    if (currentStageIndex >= stages.length) {
      setIsProcessing(false)
      setCurrentStageIndex(-1)

      setTimeout(() => {
        const sourceFile =
          uploadedFile ||
          new File(
            [`Official report URL: ${foundReport?.url || "No report URL found"}`],
            `${company.trim() || "company"}-official-report-source.txt`,
            { type: "text/plain" }
          )

        onAnalysisComplete({
          company: company || "Sample Corporation",
          frameworks: selectedFrameworks,
          file: sourceFile,
          documentType: foundReport?.title || detectedDocumentType || "Sustainability Report",
          pages: estimatedPages || 0,
        })
      }, 300)

      return
    }

    setStages((prev) =>
      prev.map((stage, idx) => ({
        ...stage,
        status: idx < currentStageIndex ? "complete" : idx === currentStageIndex ? "processing" : "pending",
        result: idx < currentStageIndex ? stageResults[idx] : undefined,
      }))
    )

    const timer = setTimeout(() => {
      setStages((prev) =>
        prev.map((stage, idx) => ({
          ...stage,
          status: idx <= currentStageIndex ? "complete" : "pending",
          result: idx <= currentStageIndex ? stageResults[idx] : undefined,
        }))
      )

      setCurrentStageIndex((prev) => prev + 1)
    }, 800)

    return () => clearTimeout(timer)
  }, [
    isProcessing,
    currentStageIndex,
    stages.length,
    company,
    selectedFrameworks,
    uploadedFile,
    estimatedPages,
    detectedDocumentType,
    onAnalysisComplete,
    foundReport,
  ])

  const handleStartAnalysis = async () => {
    if (!uploadedFile && !company.trim()) return

    setSearchError("")

    if (!uploadedFile && company.trim() && !foundReport) {
      setIsProcessing(true)
      setCurrentStageIndex(-1)

      try {
        const response = await fetch(
          `/api/search-report?company=${encodeURIComponent(company.trim())}`
        )

        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Report search failed")
        }

        if (!data.selectedReport) throw new Error("No relevant direct PDF found. Please upload the report manually.")
        setFoundReport(data.selectedReport)
        setDetectedDocumentType(data.selectedReport?.title || "Report candidate found")
        setEstimatedPages(0)
      } catch (error) {
        setSearchError(error instanceof Error ? error.message : "Search failed")
      } finally {
        setIsProcessing(false)
        setCurrentStageIndex(-1)
      }

      return
    }

    setStages(initialStages)
    setCurrentStageIndex(0)
    setIsProcessing(true)
  }

  const handleRemoveFile = () => {
    setUploadedFile(null)
    setEstimatedPages(undefined)
    setDetectedDocumentType(undefined)
    setFoundReport(null)
    setSearchError("")
    setIsProcessing(false)
    setCurrentStageIndex(-1)
    setStages(initialStages)
  }

  const handleClearReport = () => {
    setFoundReport(null)
    setDetectedDocumentType(undefined)
    setEstimatedPages(undefined)
    setSearchError("")
    setIsProcessing(false)
    setCurrentStageIndex(-1)
  }

  const buttonLabel = uploadedFile
    ? "Analyze Uploaded Report"
    : foundReport
      ? "Analyze Found Report"
      : "Find Official Report"

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">Company Search</CardTitle>
            <CardDescription>
              Search for a company or upload their ESG report directly
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Enter company name, e.g., Microsoft, Apple, Unilever"
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value)
                  setFoundReport(null)
                  setSearchError("")
                }}
                className="pl-10 h-11"
                disabled={isProcessing}
              />
            </div>

            {foundReport && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-emerald-950">Official report found</p>
                    <p className="mt-1 text-emerald-900">{foundReport.title}</p>
                    <p className="mt-1 text-xs text-emerald-800">
                      Verification: {foundReport.sourceConfidence || "Not verified"} • Year:{" "}
                      {foundReport.year || "Not detected"} • Source:{" "}
                      {foundReport.sourceType || "Report source"}
                    </p>

                    <a
                      href={foundReport.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-950 underline"
                    >
                      View source report <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <Button variant="ghost" size="icon" onClick={handleClearReport}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {searchError && (
              <p className="mt-3 text-sm text-red-600">{searchError}</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">Upload ESG Report</CardTitle>
            <CardDescription>
              Upload a sustainability or ESG report for AI-powered analysis
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div
              onDragOver={(e) => {
                e.preventDefault()
                if (!isProcessing) setIsDragOver(true)
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={isProcessing ? undefined : handleDrop}
              className={cn(
                "border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300",
                isDragOver ? "border-primary bg-primary/5 scale-[1.02]" : "border-border hover:border-primary/50",
                uploadedFile && !isProcessing && "border-primary/30 bg-primary/5",
                isProcessing && "pointer-events-none opacity-50"
              )}
            >
              {uploadedFile ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>

                  <div className="text-left">
                    <p className="font-medium text-foreground">{uploadedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                      {estimatedPages && ` • ~${estimatedPages} pages`}
                    </p>
                  </div>

                  {!isProcessing && (
                    <Button variant="ghost" size="icon" className="ml-2" onClick={handleRemoveFile}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <Upload className="h-8 w-8 text-muted-foreground" />
                  </div>

                  <p className="text-base font-medium text-foreground mb-1">
                    Drop your ESG report here
                  </p>

                  <p className="text-sm text-muted-foreground mb-4">
                    or click to browse files. PDF only, max 50MB.
                  </p>

                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />

                  <Button variant="outline" size="sm" asChild>
                    <label htmlFor="file-upload" className="cursor-pointer">
                      Select File
                    </label>
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">Framework Selection</CardTitle>
            <CardDescription>
              Select the ESG frameworks to assess disclosure alignment
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="flex flex-wrap gap-2">
              {FRAMEWORKS.map((framework) => (
                <Badge
                  key={framework.id}
                  variant={selectedFrameworks.includes(framework.id) ? "default" : "outline"}
                  className={cn(
                    "cursor-pointer px-4 py-2 text-sm transition-all",
                    selectedFrameworks.includes(framework.id) ? "bg-primary hover:bg-primary/90" : "hover:bg-muted",
                    isProcessing && "pointer-events-none opacity-50"
                  )}
                  onClick={() => !isProcessing && toggleFramework(framework.id)}
                >
                  {framework.name}
                </Badge>
              ))}
            </div>

            <p className="text-xs text-muted-foreground mt-3">
              {selectedFrameworks.length} framework{selectedFrameworks.length !== 1 ? "s" : ""} selected
            </p>
          </CardContent>
        </Card>

        {isProcessing && currentStageIndex >= 0 && (
          <Card className="border-primary/20 bg-primary/5 shadow-sm overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Brain className="h-5 w-5 text-primary animate-pulse" />
                </div>

                <div>
                  <CardTitle className="text-lg">AI Analysis in Progress</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Processing ESG disclosure workflow...
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-3">
                {stages.map((stage) => {
                  const Icon = stage.icon
                  const isComplete = stage.status === "complete"
                  const isActive = stage.status === "processing"

                  return (
                    <div
                      key={stage.id}
                      className={cn(
                        "flex items-center gap-3 rounded-lg p-3 transition-all duration-300",
                        isActive && "bg-background shadow-sm",
                        isComplete && "opacity-80"
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300",
                          isComplete && "bg-emerald-500 text-white",
                          isActive && "bg-primary text-primary-foreground",
                          stage.status === "pending" && "bg-muted text-muted-foreground"
                        )}
                      >
                        {isActive ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isComplete ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-medium text-sm transition-colors",
                              isActive && "text-foreground",
                              isComplete && "text-foreground",
                              stage.status === "pending" && "text-muted-foreground"
                            )}
                          >
                            {stage.label}
                          </span>

                          {isActive && (
                            <span className="text-xs text-primary animate-pulse">
                              Processing...
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground">
                          {stage.result || stage.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <Button
          size="lg"
          className="w-full h-12 text-base font-medium"
          onClick={handleStartAnalysis}
          disabled={(!uploadedFile && !company.trim()) || selectedFrameworks.length === 0 || isProcessing}
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Working...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              {buttonLabel}
            </>
          )}
        </Button>
      </div>

      <div className="lg:col-span-1">
        {uploadedFile ? (
          <DocumentPreview
            file={uploadedFile}
            isProcessing={isProcessing}
            detectedType={detectedDocumentType}
            estimatedPages={estimatedPages}
          />
        ) : foundReport ? (
          <Card className="border-emerald-200 bg-emerald-50 h-full min-h-[400px]">
            <CardContent className="flex flex-col justify-center h-full p-6">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                <FileText className="h-7 w-7 text-emerald-700" />
              </div>

              <p className="text-sm font-semibold text-emerald-950">
                PDF candidate ready for review
              </p>

              <p className="mt-2 text-sm text-emerald-900">
                {foundReport.title}
              </p>

              <p className="mt-2 text-xs text-emerald-800">
                This candidate was found using live web search. Confirm the publisher and report before analysis.
              </p>

              <a
                href={foundReport.url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-emerald-950 underline"
              >
                Open source report <ExternalLink className="h-3 w-3" />
              </a>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border/50 border-dashed h-full min-h-[400px]">
            <CardContent className="flex flex-col items-center justify-center h-full text-center p-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>

              <p className="text-sm font-medium text-muted-foreground mb-1">
                No document selected
              </p>

              <p className="text-xs text-muted-foreground">
                Search a company or upload an ESG report.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
