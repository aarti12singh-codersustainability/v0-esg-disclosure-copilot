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
  status: "met" | "partial" | "missing"
  evidence?: string
  pageRef?: string
  gap?: string
  recommendedFix?: string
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
    case "missing":
      return <XCircle className="h-4 w-4 text-red-500" />
  }
}

function getStatusBadge(status: EvidenceItem["status"]) {
  switch (status) {
    case "met":
      return (
        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20 font-medium">
          <span className="mr-1.5 h-2 w-2 rounded-full bg-green-500 inline-block" />
          Met
        </Badge>
      )
    case "partial":
      return (
        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 font-medium">
          <span className="mr-1.5 h-2 w-2 rounded-full bg-amber-500 inline-block" />
          Partial
        </Badge>
      )
    case "missing":
      return (
        <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20 font-medium">
          <span className="mr-1.5 h-2 w-2 rounded-full bg-red-500 inline-block" />
          Missing
        </Badge>
      )
  }
}

export function EvidenceTable({ items }: EvidenceTableProps) {
  const metCount = items.filter((i) => i.status === "met").length
  const partialCount = items.filter((i) => i.status === "partial").length
  const missingCount = items.filter((i) => i.status === "missing").length

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-xl">Evidence and Gap Mapping</CardTitle>
            <CardDescription>
              Detailed assessment of disclosure requirements with evidence citations and gap analysis
            </CardDescription>
          </div>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-green-500" />
              <span className="font-semibold">{metCount}</span>
              <span className="text-muted-foreground">Met</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-amber-500" />
              <span className="font-semibold">{partialCount}</span>
              <span className="text-muted-foreground">Partial</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-500" />
              <span className="font-semibold">{missingCount}</span>
              <span className="text-muted-foreground">Missing</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="w-[100px] font-semibold">Framework</TableHead>
                  <TableHead className="font-semibold">Requirement</TableHead>
                  <TableHead className="w-[110px] font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Evidence Found</TableHead>
                  <TableHead className="w-[80px] text-center font-semibold">Page</TableHead>
                  <TableHead className="font-semibold">Gap</TableHead>
                  <TableHead className="font-semibold">Recommended Fix</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/30">
                    <TableCell>
                      <Badge variant="secondary" className="font-mono text-xs font-medium">
                        {item.framework}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-sm text-foreground">{item.requirement}</p>
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell>
                      <p className={cn(
                        "text-sm",
                        item.evidence ? "text-foreground" : "text-muted-foreground italic"
                      )}>
                        {item.evidence || "-"}
                      </p>
                    </TableCell>
                    <TableCell className="text-center">
                      {item.pageRef ? (
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs font-medium">
                          p.{item.pageRef}
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </Button>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className={cn(
                        "text-sm",
                        item.gap ? "text-red-600" : "text-muted-foreground italic"
                      )}>
                        {item.gap || "-"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className={cn(
                        "text-sm",
                        item.recommendedFix ? "text-foreground" : "text-muted-foreground italic"
                      )}>
                        {item.recommendedFix || "-"}
                      </p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
