"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { TrendingUp, Target } from "lucide-react"

interface FrameworkScore {
  id: string
  name: string
  score: number
  readiness: "strong" | "partial" | "early" | "limited"
  disclosures: number
  totalRequirements: number
  earnedPoints?: number
  possiblePoints?: number
}

interface FrameworkScoresProps {
  scores: FrameworkScore[]
}

function getReadinessLabel(readiness: FrameworkScore["readiness"]) {
  switch (readiness) {
    case "strong":
      return "Strong readiness"
    case "partial":
      return "Partial readiness"
    case "early":
      return "Early readiness"
    case "limited":
      return "Limited readiness"
  }
}

function getReadinessColor(readiness: FrameworkScore["readiness"]) {
  switch (readiness) {
    case "strong":
      return "bg-green-500/10 text-green-600 border-green-500/20"
    case "partial":
      return "bg-blue-500/10 text-blue-600 border-blue-500/20"
    case "early":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20"
    case "limited":
      return "bg-red-500/10 text-red-600 border-red-500/20"
  }
}

function getProgressColor(score: number) {
  if (score >= 70) return "bg-green-500"
  if (score >= 50) return "bg-blue-500"
  if (score >= 30) return "bg-amber-500"
  return "bg-red-500"
}

function getProgressBgColor(score: number) {
  if (score >= 70) return "bg-green-100"
  if (score >= 50) return "bg-blue-100"
  if (score >= 30) return "bg-amber-100"
  return "bg-red-100"
}

function getScoreTextColor(score: number) {
  if (score >= 70) return "text-green-600"
  if (score >= 50) return "text-blue-600"
  if (score >= 30) return "text-amber-600"
  return "text-red-600"
}

export function FrameworkScores({ scores }: FrameworkScoresProps) {
  const totalEarnedPoints = scores.reduce((acc, s) => acc + (s.earnedPoints ?? s.disclosures * 3), 0)
  const totalPossiblePoints = scores.reduce((acc, s) => acc + (s.possiblePoints ?? s.totalRequirements * 3), 0)
  const overallScore = totalPossiblePoints > 0 ? Math.round((totalEarnedPoints / totalPossiblePoints) * 100) : 0

  const strongCount = scores.filter(s => s.readiness === "strong").length
  const totalDisclosures = scores.reduce((acc, s) => acc + s.disclosures, 0)
  const totalRequirements = scores.reduce((acc, s) => acc + s.totalRequirements, 0)

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Framework Readiness Dashboard</CardTitle>
            <CardDescription>
              Assessment of disclosure alignment across selected ESG frameworks
            </CardDescription>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className={cn("text-3xl font-bold", getScoreTextColor(overallScore))}>{overallScore}%</p>
              <p className="text-xs text-muted-foreground">Overall Readiness</p>
            </div>
            <div className="h-12 w-px bg-border" />
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground">{totalDisclosures}/{totalRequirements}</p>
              <p className="text-xs text-muted-foreground">Strong Matches</p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/5 border border-green-500/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/10">
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-lg font-semibold text-green-600">{strongCount}</p>
              <p className="text-xs text-muted-foreground">Strong Frameworks</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-500/5 border border-blue-500/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10">
              <Target className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-lg font-semibold text-blue-600">{scores.filter(s => s.readiness === "partial").length}</p>
              <p className="text-xs text-muted-foreground">Partial Alignment</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/10">
              <Target className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-lg font-semibold text-amber-600">{scores.filter(s => s.readiness === "early").length}</p>
              <p className="text-xs text-muted-foreground">Early Stage</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-red-500/5 border border-red-500/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10">
              <Target className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-lg font-semibold text-red-600">{scores.filter(s => s.readiness === "limited").length}</p>
              <p className="text-xs text-muted-foreground">Limited Coverage</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {scores.map((framework) => (
            <div
              key={framework.id}
              className="rounded-xl border border-border/60 bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-foreground text-sm">{framework.name}</h3>
                <span className={cn("text-2xl font-bold", getScoreTextColor(framework.score))}>{framework.score}%</span>
              </div>
              
              <div className="mb-3">
                <div className={cn(
                  "relative h-2.5 overflow-hidden rounded-full",
                  getProgressBgColor(framework.score)
                )}>
                  <div
                    className={cn("h-full transition-all duration-700 ease-out rounded-full", getProgressColor(framework.score))}
                    style={{ width: `${framework.score}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Badge
                  variant="outline"
                  className={cn("text-xs font-medium", getReadinessColor(framework.readiness))}
                >
                  {getReadinessLabel(framework.readiness)}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {framework.disclosures}/{framework.totalRequirements}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
