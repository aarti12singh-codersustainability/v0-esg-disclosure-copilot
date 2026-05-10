"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  readiness: "strong" | "partial" | "early" | "limited"
  disclosures: number
  totalRequirements: number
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

export function FrameworkScores({ scores }: FrameworkScoresProps) {
  const radarData = scores.map((s) => ({
    framework: s.name,
    score: s.score,
    fullMark: 100,
  }))

  const averageScore = Math.round(
    scores.reduce((acc, s) => acc + s.score, 0) / scores.length
  )

  return (
    <div className="space-y-6">
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">Framework Readiness Dashboard</CardTitle>
              <CardDescription>
                Assessment of disclosure alignment across selected ESG frameworks
              </CardDescription>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-foreground">{averageScore}%</p>
              <p className="text-sm text-muted-foreground">Overall Readiness</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Framework Score Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {scores.map((framework) => (
                <div
                  key={framework.id}
                  className="rounded-xl border border-border/60 bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-foreground">{framework.name}</h3>
                    <span className="text-2xl font-bold text-foreground">{framework.score}%</span>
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
                      {framework.disclosures}/{framework.totalRequirements} met
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Radar Chart */}
            <div className="flex items-center justify-center">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis
                      dataKey="framework"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                      tickCount={5}
                    />
                    <Radar
                      name="Readiness Score"
                      dataKey="score"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.25}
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
