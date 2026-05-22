"use client"

import { ArrowRight, Clock, Target, TrendingUp, Users, FileText, BarChart3, Microscope } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface Action {
  id: string
  title: string
  description: string
  priority: "high" | "medium" | "low"
  effort: "quick-win" | "moderate" | "significant"
  category: "governance" | "data" | "disclosure" | "strategy" | "methodology"
  frameworks: string[]
}

interface RecommendedActionsProps {
  actions: Action[]
}

function getPriorityColor(priority: Action["priority"]) {
  switch (priority) {
    case "high":
      return "bg-red-500/10 text-red-600 border-red-500/20"
    case "medium":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20"
    case "low":
      return "bg-green-500/10 text-green-600 border-green-500/20"
  }
}

function getEffortLabel(effort: Action["effort"]) {
  switch (effort) {
    case "quick-win":
      return "Quick Win"
    case "moderate":
      return "Moderate Effort"
    case "significant":
      return "Significant Effort"
  }
}

function getCategoryIcon(category: Action["category"]) {
  switch (category) {
    case "governance":
      return Users
    case "data":
      return BarChart3
    case "disclosure":
      return FileText
    case "strategy":
      return Target
    case "methodology":
      return Microscope
  }
}

export function RecommendedActions({ actions }: RecommendedActionsProps) {
  const priorityOrder = { high: 0, medium: 1, low: 2 }
  const sortedActions = [...actions].sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  )

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Recommended Next Actions
            </CardTitle>
            <CardDescription>
              Prioritized steps to improve ESG disclosure quality and framework alignment
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-mono">
            {actions.length} Actions
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedActions.map((action, index) => {
            const CategoryIcon = getCategoryIcon(action.category)
            return (
              <div
                key={action.id}
                className="group flex items-start gap-4 rounded-lg border border-border/50 bg-card p-4 transition-all hover:border-primary/30 hover:shadow-sm"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <CategoryIcon className="h-4 w-4 text-muted-foreground" />
                      <h4 className="font-medium text-foreground">{action.title}</h4>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="outline"
                        className={cn("text-xs", getPriorityColor(action.priority))}
                      >
                        {action.priority.charAt(0).toUpperCase() + action.priority.slice(1)}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{action.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        {getEffortLabel(action.effort)}
                      </div>
                      <div className="flex gap-1 flex-wrap">
                        {action.frameworks.map((fw) => (
                          <Badge key={fw} variant="secondary" className="text-xs px-1.5 py-0">
                            {fw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      View Details
                      <ArrowRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
