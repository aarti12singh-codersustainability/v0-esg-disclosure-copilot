"use client"

import { FileText, Calendar, Building2, ExternalLink, Download } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

interface ReportCardProps {
  company: string
  reportTitle: string
  reportDate?: string
  reportYear?: number | null
  pages?: number | null
  fileSize?: string
  sourceUrl?: string
}

function displayValue(value?: string | number | null) {
  if (value === undefined || value === null || value === "" || value === 0) return "Not available"
  return value
}

export function ReportCard({
  company,
  reportTitle,
  reportDate,
  reportYear,
  pages,
  fileSize,
  sourceUrl,
}: ReportCardProps) {
  return (
    <Card className="border-border/50 shadow-sm overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-primary via-chart-2 to-chart-3" />
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Latest ESG Report Found</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                Source document for analysis
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="font-mono">
            {reportYear ? `FY ${reportYear}` : "Year N/A"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-semibold text-foreground line-clamp-2">{reportTitle}</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Company:</span>
            <span className="font-medium text-foreground">{company}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Published:</span>
            <span className="font-medium text-foreground">{displayValue(reportDate)}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{displayValue(pages)} pages</span>
          <span className="text-border">-</span>
          <span>{displayValue(fileSize)}</span>
        </div>

        <div className="flex gap-2 pt-2">
          {sourceUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                View Original
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" disabled>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
