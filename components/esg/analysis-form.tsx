"use client"

import { useState, useCallback } from "react"
import { Search, Upload, FileText, X, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const FRAMEWORKS = [
  { id: "tcfd", name: "TCFD", description: "Task Force on Climate-related Financial Disclosures" },
  { id: "issb-s2", name: "ISSB S2", description: "Climate-related Disclosures Standard" },
  { id: "cdp", name: "CDP Climate", description: "Carbon Disclosure Project" },
  { id: "esrs-e1", name: "ESRS E1", description: "European Sustainability Reporting Standards" },
  { id: "tnfd", name: "TNFD", description: "Taskforce on Nature-related Financial Disclosures" },
]

interface AnalysisFormProps {
  onAnalyze: (data: { company: string; frameworks: string[]; file: File | null }) => void
  isAnalyzing?: boolean
}

export function AnalysisForm({ onAnalyze, isAnalyzing = false }: AnalysisFormProps) {
  const [company, setCompany] = useState("")
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>(["tcfd", "issb-s2"])
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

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
    }
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadedFile(file)
    }
  }

  const handleSubmit = () => {
    onAnalyze({ company, frameworks: selectedFrameworks, file: uploadedFile })
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl">Company Search</CardTitle>
          <CardDescription>
            Search for a company to analyze their ESG disclosures
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Enter company name (e.g., Microsoft, Apple, Unilever)"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="pl-10 h-11"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl">Upload ESG Report</CardTitle>
          <CardDescription>
            Upload a sustainability or ESG report for analysis (PDF)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragOver(true)
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
              isDragOver
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50",
              uploadedFile && "border-primary/30 bg-primary/5"
            )}
          >
            {uploadedFile ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="h-8 w-8 text-primary" />
                <div className="text-left">
                  <p className="font-medium text-foreground">{uploadedFile.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-2"
                  onClick={() => setUploadedFile(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-4" />
                <p className="text-sm font-medium text-foreground mb-1">
                  Drop your ESG report here
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  or click to browse files (PDF only)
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
                  selectedFrameworks.includes(framework.id)
                    ? "bg-primary hover:bg-primary/90"
                    : "hover:bg-muted"
                )}
                onClick={() => toggleFramework(framework.id)}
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

      <Button
        size="lg"
        className="w-full h-12 text-base font-medium"
        onClick={handleSubmit}
        disabled={(!company && !uploadedFile) || selectedFrameworks.length === 0 || isAnalyzing}
      >
        {isAnalyzing ? (
          <>
            <Sparkles className="mr-2 h-5 w-5 animate-pulse" />
            Analyzing Disclosures...
          </>
        ) : (
          <>
            <Sparkles className="mr-2 h-5 w-5" />
            Analyze Report
          </>
        )}
      </Button>
    </div>
  )
}
