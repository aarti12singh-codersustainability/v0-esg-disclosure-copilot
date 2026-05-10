"use client"

import { CheckCircle2, XCircle, ChevronRight, Lightbulb } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface Disclosure {
  id: string
  title: string
  description: string
  framework: string
  confidence?: number
  pageRef?: string
}

interface Gap {
  id: string
  title: string
  description: string
  framework: string
  impact: "high" | "medium" | "low"
  suggestion?: string
}

interface StrongestDisclosuresProps {
  disclosures: Disclosure[]
}

interface MissingGapsProps {
  gaps: Gap[]
}

function getImpactColor(impact: Gap["impact"]) {
  switch (impact) {
    case "high":
      return "bg-red-500/10 text-red-600 border-red-500/20"
    case "medium":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20"
    case "low":
      return "bg-blue-500/10 text-blue-600 border-blue-500/20"
  }
}

export function StrongestDisclosures({ disclosures }: StrongestDisclosuresProps) {
  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-500" />
          <CardTitle className="text-xl">Strongest Disclosures</CardTitle>
        </div>
        <CardDescription>
          Areas where your ESG disclosures demonstrate strong alignment
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {disclosures.map((disclosure) => (
            <div
              key={disclosure.id}
              className="group flex items-start gap-3 rounded-lg border border-border/50 bg-card p-4 transition-colors hover:border-primary/30 hover:bg-muted/30"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-500/10">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-medium text-foreground">{disclosure.title}</h4>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {disclosure.framework}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {disclosure.description}
                </p>
                {disclosure.confidence && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-green-500 transition-all"
                        style={{ width: `${disclosure.confidence}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {disclosure.confidence}% confidence
                    </span>
                  </div>
                )}
                {disclosure.pageRef && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Referenced on page {disclosure.pageRef}
                  </p>
                )}
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function MissingGaps({ gaps }: MissingGapsProps) {
  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <XCircle className="h-5 w-5 text-red-500" />
          <CardTitle className="text-xl">Missing Disclosure Gaps</CardTitle>
        </div>
        <CardDescription>
          Critical areas requiring attention to improve framework compliance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {gaps.map((gap) => (
            <div
              key={gap.id}
              className="group rounded-lg border border-border/50 bg-card p-4 transition-colors hover:border-destructive/30"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500/10">
                  <XCircle className="h-4 w-4 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-medium text-foreground">{gap.title}</h4>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="outline"
                        className={cn("text-xs", getImpactColor(gap.impact))}
                      >
                        {gap.impact.charAt(0).toUpperCase() + gap.impact.slice(1)} Impact
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {gap.framework}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{gap.description}</p>
                </div>
              </div>
              {gap.suggestion && (
                <div className="mt-3 ml-11 flex items-start gap-2 rounded-md bg-muted/50 p-3">
                  <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">{gap.suggestion}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
