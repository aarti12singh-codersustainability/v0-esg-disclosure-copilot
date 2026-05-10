"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  MinusCircle,
  Brain,
  Lightbulb,
} from "lucide-react"

interface ExtractedDisclosure {
  id: string
  title: string
  status: "met" | "partial" | "missing"
  evidence?: string
  pageRef?: string
  confidence: number
  frameworks: string[]
}

interface GapRecommendation {
  id: string
  title: string
  status: "missing" | "partial"
  affectedFrameworks: string[]
  aiReasoning: string
  recommendation: string
}

interface AIIntelligenceSectionProps {
  extractions: ExtractedDisclosure[]
  gaps: GapRecommendation[]
}

function getStatusIcon(status: ExtractedDisclosure["status"]) {
  switch (status) {
    case "met":
      return <CheckCircle2 className="h-4 w-4 text-green-500" />
    case "partial":
      return <MinusCircle className="h-4 w-4 text-amber-500" />
    case "missing":
      return <AlertCircle className="h-4 w-4 text-red-500" />
  }
}

function getStatusLabel(status: ExtractedDisclosure["status"]) {
  switch (status) {
    case "met":
      return "Disclosed"
    case "partial":
      return "Partial"
    case "missing":
      return "Missing"
  }
}

function getStatusBadgeClass(status: ExtractedDisclosure["status"]) {
  switch (status) {
    case "met":
      return "bg-green-500/10 text-green-600 border-green-500/20"
    case "partial":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20"
    case "missing":
      return "bg-red-500/10 text-red-600 border-red-500/20"
  }
}

function getConfidenceColor(confidence: number) {
  if (confidence >= 90) return "text-green-600"
  if (confidence >= 70) return "text-amber-600"
  return "text-red-600"
}

function ExtractionCard({ extraction }: { extraction: ExtractedDisclosure }) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div
      className={cn(
        "rounded-lg border border-border/60 bg-card transition-all duration-200",
        isExpanded ? "shadow-md" : "shadow-sm hover:shadow-md"
      )}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          {getStatusIcon(extraction.status)}
          <span className="font-medium text-foreground">{extraction.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={cn("text-xs", getStatusBadgeClass(extraction.status))}>
            {getStatusLabel(extraction.status)}
          </Badge>
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-0 space-y-3 border-t border-border/40">
          <div className="pt-3">
            {extraction.evidence ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <span className="font-medium text-foreground">Evidence: </span>
                  {extraction.evidence}
                </p>
                {extraction.pageRef && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileText className="h-3 w-3" />
                    <span>Page {extraction.pageRef}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                No disclosure evidence found in the analyzed report.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5">
              {extraction.frameworks.map((fw) => (
                <Badge key={fw} variant="secondary" className="text-xs bg-muted/50">
                  {fw}
                </Badge>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-primary" />
              <span className={cn("text-xs font-medium", getConfidenceColor(extraction.confidence))}>
                {extraction.confidence}% confidence
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function GapCard({ gap }: { gap: GapRecommendation }) {
  const [showReasoning, setShowReasoning] = useState(false)

  return (
    <div className="rounded-lg border border-border/60 bg-card p-4 shadow-sm space-y-3">
      <div className="flex items-start gap-3">
        {gap.status === "missing" ? (
          <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
        ) : (
          <MinusCircle className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
        )}
        <div className="space-y-1 flex-1">
          <p className="font-medium text-foreground">{gap.title}</p>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-muted-foreground">Affects:</span>
            {gap.affectedFrameworks.map((fw) => (
              <Badge key={fw} variant="outline" className="text-xs bg-red-500/5 text-red-600 border-red-500/20">
                {fw}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="pl-8 space-y-3">
        <div className="flex items-start gap-2 p-3 rounded-md bg-primary/5 border border-primary/10">
          <Lightbulb className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <p className="text-sm text-foreground">{gap.recommendation}</p>
        </div>

        <button
          onClick={() => setShowReasoning(!showReasoning)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <Brain className="h-3 w-3" />
          <span>{showReasoning ? "Hide" : "Show"} AI reasoning</span>
          {showReasoning ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </button>

        {showReasoning && (
          <div className="p-3 rounded-md bg-muted/30 border border-border/40">
            <p className="text-xs text-muted-foreground leading-relaxed">{gap.aiReasoning}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export function AIIntelligenceSection({ extractions, gaps }: AIIntelligenceSectionProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left Side - AI Evidence Extraction */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">AI Evidence Extraction</CardTitle>
              <CardDescription>Automatically extracted ESG disclosures</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {extractions.map((extraction) => (
            <ExtractionCard key={extraction.id} extraction={extraction} />
          ))}
        </CardContent>
      </Card>

      {/* Right Side - AI Gap & Recommendation Engine */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10">
              <Brain className="h-4 w-4 text-red-500" />
            </div>
            <div>
              <CardTitle className="text-lg">AI Gap & Recommendation Engine</CardTitle>
              <CardDescription>Missing and partial disclosures with AI insights</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {gaps.map((gap) => (
            <GapCard key={gap.id} gap={gap} />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
