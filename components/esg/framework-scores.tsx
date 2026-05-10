"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from "recharts"

interface FrameworkScore {
  id: string
  name: string
  score: number
  maxScore: number
  status: "excellent" | "good" | "moderate" | "needs-work"
  disclosures: number
  totalRequirements: number
}

interface FrameworkScoresProps {
  scores: FrameworkScore[]
}

function getStatusColor(status: FrameworkScore["status"]) {
  switch (status) {
    case "excellent":
      return "bg-green-500/10 text-green-600 border-green-500/20"
    case "good":
      return "bg-blue-500/10 text-blue-600 border-blue-500/20"
    case "moderate":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20"
    case "needs-work":
      return "bg-red-500/10 text-red-600 border-red-500/20"
  }
}

function getStatusLabel(status: FrameworkScore["status"]) {
  switch (status) {
    case "excellent":
      return "Excellent"
    case "good":
      return "Good"
    case "moderate":
      return "Moderate"
    case "needs-work":
      return "Needs Work"
  }
}

function getProgressColor(score: number) {
  if (score >= 80) return "bg-green-500"
  if (score >= 60) return "bg-blue-500"
  if (score >= 40) return "bg-amber-500"
  return "bg-red-500"
}

export function FrameworkScores({ scores }: FrameworkScoresProps) {
  const radarData = scores.map((s) => ({
    framework: s.name,
    score: Math.round((s.score / s.maxScore) * 100),
    fullMark: 100,
  }))

  const averageScore =
    scores.reduce((acc, s) => acc + (s.score / s.maxScore) * 100, 0) / scores.length

  return (
    <div className="space-y-6">
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">Framework Readiness Scores</CardTitle>
              <CardDescription>
                Assessment of disclosure alignment across selected frameworks
              </CardDescription>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-foreground">{Math.round(averageScore)}%</p>
              <p className="text-sm text-muted-foreground">Overall Readiness</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              {scores.map((framework) => {
                const percentage = Math.round((framework.score / framework.maxScore) * 100)
                return (
                  <div key={framework.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{framework.name}</span>
                        <Badge
                          variant="outline"
                          className={cn("text-xs", getStatusColor(framework.status))}
                        >
                          {getStatusLabel(framework.status)}
                        </Badge>
                      </div>
                      <span className="text-sm font-semibold text-foreground">{percentage}%</span>
                    </div>
                    <div className="relative h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full transition-all duration-500", getProgressColor(percentage))}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {framework.disclosures} of {framework.totalRequirements} requirements addressed
                    </p>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center justify-center">
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis
                      dataKey="framework"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                    />
                    <Radar
                      name="Score"
                      dataKey="score"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
