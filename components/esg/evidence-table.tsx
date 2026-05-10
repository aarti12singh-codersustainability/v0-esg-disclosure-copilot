"use client"

import { CheckCircle2, XCircle, AlertCircle, ExternalLink } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

interface EvidenceItem {
  id: string
  framework: string
  requirement: string
  status: "met" | "partial" | "gap"
  evidence?: string
  pageRef?: string
  recommendation?: string
}

interface EvidenceTableProps {
  items: EvidenceItem[]
}

function getStatusIcon(status: EvidenceItem["status"]) {
  switch (status) {
    case "met":
      return <CheckCircle2 className="h-4 w-4 text-green-500" />
    case "partial":
      return <AlertCircle className="h-4 w-4 text-amber-500" />
    case "gap":
      return <XCircle className="h-4 w-4 text-red-500" />
  }
}

function getStatusBadge(status: EvidenceItem["status"]) {
  switch (status) {
    case "met":
      return (
        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
          Met
        </Badge>
      )
    case "partial":
      return (
        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
          Partial
        </Badge>
      )
    case "gap":
      return (
        <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20">
          Gap
        </Badge>
      )
  }
}

export function EvidenceTable({ items }: EvidenceTableProps) {
  const metCount = items.filter((i) => i.status === "met").length
  const partialCount = items.filter((i) => i.status === "partial").length
  const gapCount = items.filter((i) => i.status === "gap").length

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-xl">Evidence & Gap Analysis</CardTitle>
            <CardDescription>
              Detailed assessment of disclosure requirements and their status
            </CardDescription>
          </div>
          <div className="flex gap-3 text-sm">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span className="font-medium">{metCount}</span>
              <span className="text-muted-foreground">Met</span>
            </div>
            <div className="flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <span className="font-medium">{partialCount}</span>
              <span className="text-muted-foreground">Partial</span>
            </div>
            <div className="flex items-center gap-1.5">
              <XCircle className="h-4 w-4 text-red-500" />
              <span className="font-medium">{gapCount}</span>
              <span className="text-muted-foreground">Gap</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-[100px]">Framework</TableHead>
                <TableHead>Requirement</TableHead>
                <TableHead className="w-[100px]">Status</TableHead>
                <TableHead className="hidden md:table-cell">Evidence / Gap</TableHead>
                <TableHead className="w-[80px] text-right">Page</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {item.framework}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-sm">{item.requirement}</p>
                  </TableCell>
                  <TableCell>{getStatusBadge(item.status)}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    <p className={cn(
                      "text-sm line-clamp-2",
                      item.status === "gap" ? "text-muted-foreground italic" : "text-foreground"
                    )}>
                      {item.evidence || item.recommendation || "-"}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    {item.pageRef && (
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                        p.{item.pageRef}
                        <ExternalLink className="ml-1 h-3 w-3" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
