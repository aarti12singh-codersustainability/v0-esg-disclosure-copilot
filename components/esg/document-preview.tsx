"use client"

import { FileText, Download, Calendar, FileType, Layers, Clock, CheckCircle2, Eye } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface DocumentPreviewProps {
  file: File | null
  isProcessing?: boolean
  detectedType?: string
  estimatedPages?: number
}

export function DocumentPreview({ file, isProcessing = false, detectedType, estimatedPages }: DocumentPreviewProps) {
  if (!file) return null

  const uploadTime = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })

  const fileSizeMB = (file.size / 1024 / 1024).toFixed(2)

  return (
    <Card className="border-border/50 shadow-sm h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">Document Preview</CardTitle>
          {!isProcessing && (
            <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              Uploaded
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Document Thumbnail */}
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border bg-muted/30">
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className={`rounded-xl bg-primary/10 p-6 ${isProcessing ? "animate-pulse" : ""}`}>
              <FileText className="h-16 w-16 text-primary" />
            </div>
            <p className="mt-3 text-xs font-medium text-muted-foreground">PDF Document</p>
          </div>
          {/* Scan overlay animation during processing */}
          {isProcessing && (
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent animate-scan" />
            </div>
          )}
        </div>

        {/* Document Info */}
        <div className="space-y-3">
          {/* Filename */}
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
              <FileText className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Filename</p>
              <p className="truncate text-sm font-medium text-foreground" title={file.name}>
                {file.name}
              </p>
            </div>
          </div>

          {/* File Size */}
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
              <Layers className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">File Size</p>
              <p className="text-sm font-medium text-foreground">{fileSizeMB} MB</p>
            </div>
          </div>

          {/* Estimated Pages */}
          {estimatedPages && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                <FileType className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Pages</p>
                <p className="text-sm font-medium text-foreground">{estimatedPages} pages</p>
              </div>
            </div>
          )}

          {/* Upload Time */}
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Uploaded</p>
              <p className="text-sm font-medium text-foreground">{uploadTime}</p>
            </div>
          </div>

          {/* Detected Document Type */}
          {detectedType && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Document Type</p>
                <Badge variant="secondary" className="mt-0.5 text-xs font-medium">
                  {detectedType}
                </Badge>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1" disabled={isProcessing}>
            <Eye className="mr-1.5 h-3.5 w-3.5" />
            Preview
          </Button>
          <Button variant="outline" size="sm" className="flex-1" disabled={isProcessing}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
