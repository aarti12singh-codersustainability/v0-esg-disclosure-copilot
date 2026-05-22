"use client"

import { useEffect, useState, type ComponentType } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Search,
  FileText,
  ScanSearch,
  GitBranch,
  BarChart3,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Loader2,
  FileCheck,
  ListChecks,
  Brain,
  Timer,
} from "lucide-react"
import type { EsgAnalysis } from "@/lib/esg/scoring"

interface WorkflowStep {
  id: string
  label: string
  description: string
  status: "pending" | "processing" | "complete"
  confidence?: number
  icon: ComponentType<{ className?: string }>
}

interface AIWorkflowSectionProps {
  isAnalyzing?: boolean
  isComplete?: boolean
  analysis?: EsgAnalysis
}

const initialSteps: WorkflowStep[] = [
  { id: "discovery", label: "Report Discovery", description: "Searching for latest ESG reports", status: "pending", icon: Search },
  { id: "extraction", label: "PDF Extraction", description: "Extracting text and tables", status: "pending", icon: FileText },
  { id: "detection", label: "ESG Disclosure Detection", description: "Identifying disclosure statements", status: "pending", icon: ScanSearch },
  { id: "mapping", label: "Framework Mapping", description: "Mapping to framework requirements", status: "pending", icon: GitBranch },
  { id: "scoring", label: "Readiness Scoring", description: "Calculating compliance scores", status: "pending", icon: BarChart3 },
  { id: "gaps", label: "Gap Analysis", description: "Identifying missing disclosures", status: "pending", icon: AlertTriangle },
  { id: "recommendations", label: "Recommendation Generation", description: "Generating actionable insights", status: "pending", icon: Lightbulb },
]

function completedStepsFromAnalysis(analysis?: EsgAnalysis): WorkflowStep[] {
  const summary = analysis?.summary
  const pages = analysis?.pages ? `${analysis.pages} pages` : "report text"
  const textLength = analysis?.textLength ? `${analysis.textLength.toLocaleString()} characters` : "source text"

  return [
    { id: "discovery", label: "Report Discovery", description: analysis?.sourceUrl ? "Official source URL analyzed" : "Uploaded report analyzed", status: "complete", confidence: summary?.averageConfidence, icon: Search },
    { id: "extraction", label: "PDF Extraction", description: `Extracted ${pages} and ${textLength}`, status: "complete", confidence: summary?.averageConfidence, icon: FileText },
    { id: "detection", label: "ESG Disclosure Detection", description: `Checked ${summary?.totalChecks || 0} Climate and Nature rows`, status: "complete", confidence: summary?.averageConfidence, icon: ScanSearch },
    { id: "mapping", label: "Framework Mapping", description: `Mapped evidence across ${analysis?.frameworkScores.length || 0} framework views`, status: "complete", confidence: summary?.averageConfidence, icon: GitBranch },
    { id: "scoring", label: "Readiness Scoring", description: `Calculated ${summary?.earnedPoints || 0}/${summary?.possiblePoints || 0} evidence points`, status: "complete", confidence: summary?.averageConfidence, icon: BarChart3 },
    { id: "gaps", label: "Gap Analysis", description: `Found ${summary?.gapCount || 0} missing, weak, or partial checks`, status: "complete", confidence: summary?.averageConfidence, icon: AlertTriangle },
    { id: "recommendations", label: "Recommendation Generation", description: `Generated ${summary?.recommendationCount || 0} gap-based recommendations`, status: "complete", confidence: summary?.averageConfidence, icon: Lightbulb },
  ]
}

export function AIWorkflowSection({ isAnalyzing = false, isComplete = true, analysis }: AIWorkflowSectionProps) {
  const [steps, setSteps] = useState<WorkflowStep[]>(isComplete ? completedStepsFromAnalysis(analysis) : initialSteps)
  const [currentStepIndex, setCurrentStepIndex] = useState(isComplete ? 7 : -1)

  useEffect(() => {
    if (isComplete) {
      setSteps(completedStepsFromAnalysis(analysis))
      setCurrentStepIndex(7)
    }
  }, [analysis, isComplete])

  useEffect(() => {
    if (isAnalyzing && !isComplete) {
      setSteps(initialSteps)
      setCurrentStepIndex(0)

      const interval = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= 6) {
            clearInterval(interval)
            return prev
          }
          return prev + 1
        })
      }, 350)

      return () => clearInterval(interval)
    }
  }, [isAnalyzing, isComplete])

  useEffect(() => {
    if (!isComplete) {
      const completedSteps = completedStepsFromAnalysis(analysis)

      setSteps((prev) =>
        prev.map((step, index) => ({
          ...step,
          status:
            index < currentStepIndex
              ? "complete"
              : index === currentStepIndex
              ? "processing"
              : "pending",
          confidence: index < currentStepIndex ? completedSteps[index].confidence : undefined,
          description: index <= currentStepIndex ? completedSteps[index].description : initialSteps[index].description,
        }))
      )
    }
  }, [analysis, currentStepIndex, isComplete])

  const metrics = {
    documentsAnalyzed: analysis ? 1 : 0,
    frameworksChecked: analysis?.summary.totalChecks || 0,
    aiConfidence: analysis?.summary.averageConfidence || 0,
    timeSaved: "N/A",
  }

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Brain className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">AI Analysis Workflow</CardTitle>
              <p className="text-sm text-muted-foreground">
                {isComplete ? "Analysis complete" : isAnalyzing ? "Processing your report..." : "Ready to analyze"}
              </p>
            </div>
          </div>
          {isComplete && (
            <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-medium text-emerald-600">Complete</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="relative">
          <div className="absolute left-[19px] top-6 bottom-6 w-0.5 bg-border" />
          
          <div 
            className="absolute left-[19px] top-6 w-0.5 bg-primary transition-all duration-500 ease-out"
            style={{ 
              height: isComplete 
                ? "calc(100% - 48px)" 
                : `calc(${Math.min((currentStepIndex / 6) * 100, 100)}% - 48px * ${1 - currentStepIndex / 6})` 
            }}
          />

          <div className="relative space-y-1">
            {steps.map((step) => {
              const Icon = step.icon
              const isProcessing = step.status === "processing"
              const isCompleted = step.status === "complete"

              return (
                <div
                  key={step.id}
                  className={`relative flex items-start gap-4 rounded-lg p-2.5 transition-all duration-300 ${
                    isProcessing ? "bg-primary/5" : ""
                  }`}
                >
                  <div
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                      isCompleted
                        ? "border-primary bg-primary text-primary-foreground"
                        : isProcessing
                        ? "border-primary bg-background"
                        : "border-border bg-background"
                    }`}
                  >
                    {isProcessing ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : isCompleted ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-medium transition-colors ${
                            isCompleted || isProcessing ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {step.label}
                        </span>
                        {isProcessing && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary animate-pulse">
                            Processing
                          </span>
                        )}
                      </div>
                      {isCompleted && step.confidence !== undefined && (
                        <span className="text-xs font-medium text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          {step.confidence}% confidence
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{step.description}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {isComplete && (
          <div className="grid grid-cols-2 gap-3 pt-2 md:grid-cols-4">
            <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-500/10">
                <FileCheck className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Documents</p>
                <p className="text-lg font-semibold text-foreground">{metrics.documentsAnalyzed}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-violet-500/10">
                <ListChecks className="h-4 w-4 text-violet-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Requirements</p>
                <p className="text-lg font-semibold text-foreground">{metrics.frameworksChecked}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-500/10">
                <Brain className="h-4 w-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Confidence</p>
                <p className="text-lg font-semibold text-foreground">{metrics.aiConfidence}%</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-amber-500/10">
                <Timer className="h-4 w-4 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Hours Saved</p>
                <p className="text-lg font-semibold text-foreground">{metrics.timeSaved}</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
