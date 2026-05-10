"use client"

import { useState, useMemo } from "react"
import { 
  Search, 
  Filter, 
  Info, 
  BookOpen, 
  Brain, 
  Link2, 
  ChevronDown,
  ChevronRight,
  Sparkles,
  Database,
  FileText,
  CheckCircle2
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

interface Requirement {
  id: string
  framework: string
  requirementId: string
  disclosureRequirement: string
  evidenceExpected: string
  statusLogic: string
  relatedFrameworks: string[]
}

const requirements: Requirement[] = [
  {
    id: "1",
    framework: "TCFD",
    requirementId: "GOV-1",
    disclosureRequirement: "Board oversight of climate-related risks and opportunities",
    evidenceExpected: "Board committee structure, governance documentation, oversight frequency, decision-making authority",
    statusLogic: "Must explicitly describe board-level oversight responsibilities and climate governance structure",
    relatedFrameworks: ["ISSB S2", "CDP"],
  },
  {
    id: "2",
    framework: "TCFD",
    requirementId: "GOV-2",
    disclosureRequirement: "Management's role in assessing and managing climate-related risks",
    evidenceExpected: "Management committees, roles and responsibilities, reporting lines, integration with enterprise risk",
    statusLogic: "Must describe management-level climate governance and integration with business processes",
    relatedFrameworks: ["ISSB S2", "CDP"],
  },
  {
    id: "3",
    framework: "TCFD",
    requirementId: "STR-1",
    disclosureRequirement: "Climate-related risks and opportunities identified over short, medium, and long term",
    evidenceExpected: "Risk identification process, time horizons defined, material risks and opportunities listed",
    statusLogic: "Must identify specific risks/opportunities with defined time horizons",
    relatedFrameworks: ["ISSB S2", "ESRS E1"],
  },
  {
    id: "4",
    framework: "ISSB S2",
    requirementId: "STR-3",
    disclosureRequirement: "Climate resilience and scenario analysis",
    evidenceExpected: "Climate scenarios (1.5°C, 2°C+), resilience testing methodology, quantified financial impacts",
    statusLogic: "Must disclose resilience assessment under multiple climate scenarios with quantified impacts",
    relatedFrameworks: ["TCFD", "ESRS E1"],
  },
  {
    id: "5",
    framework: "ISSB S2",
    requirementId: "MET-1",
    disclosureRequirement: "Scope 1, Scope 2, and material Scope 3 GHG emissions",
    evidenceExpected: "GHG inventory, methodology (GHG Protocol), consolidation approach, third-party verification",
    statusLogic: "Must include quantified emissions data with methodology disclosure",
    relatedFrameworks: ["CDP", "ESRS E1", "TCFD"],
  },
  {
    id: "6",
    framework: "ISSB S2",
    requirementId: "MET-2",
    disclosureRequirement: "GHG emissions intensity metrics",
    evidenceExpected: "Emissions per unit of output, revenue-based intensity, sector-specific metrics",
    statusLogic: "Must provide intensity metrics relevant to the entity's business model",
    relatedFrameworks: ["CDP", "ESRS E1"],
  },
  {
    id: "7",
    framework: "ESRS E1",
    requirementId: "TP-1",
    disclosureRequirement: "Climate transition plan disclosure",
    evidenceExpected: "Decarbonization roadmap, capital expenditure allocation, interim milestones, technology pathways",
    statusLogic: "Must include detailed implementation plan with targets, timelines, and resource allocation",
    relatedFrameworks: ["ISSB S2", "TCFD"],
  },
  {
    id: "8",
    framework: "ESRS E1",
    requirementId: "TP-2",
    disclosureRequirement: "GHG emission reduction targets",
    evidenceExpected: "Absolute and intensity targets, baseline year, target year, scope coverage, SBTi alignment",
    statusLogic: "Must disclose science-aligned targets with clear baseline and methodology",
    relatedFrameworks: ["CDP", "ISSB S2", "TCFD"],
  },
  {
    id: "9",
    framework: "CDP",
    requirementId: "C6.1",
    disclosureRequirement: "Scope 1 and Scope 2 emissions disclosure",
    evidenceExpected: "Quantified GHG inventory, calculation methodology, organizational boundary, verification status",
    statusLogic: "Must include complete methodology description and quantified emissions data",
    relatedFrameworks: ["TCFD", "ISSB S2", "ESRS E1"],
  },
  {
    id: "10",
    framework: "CDP",
    requirementId: "C6.5",
    disclosureRequirement: "Scope 3 emissions categories disclosure",
    evidenceExpected: "Material Scope 3 categories identified, quantification methodology, data quality assessment",
    statusLogic: "Must disclose material upstream and downstream emissions with methodology",
    relatedFrameworks: ["ISSB S2", "ESRS E1"],
  },
  {
    id: "11",
    framework: "CDP",
    requirementId: "C4.1",
    disclosureRequirement: "Science-based targets and progress tracking",
    evidenceExpected: "SBTi commitment/validation status, target details, progress against targets",
    statusLogic: "Must demonstrate alignment with science-based target setting methodology",
    relatedFrameworks: ["ISSB S2", "ESRS E1"],
  },
  {
    id: "12",
    framework: "TNFD",
    requirementId: "LEAP-1",
    disclosureRequirement: "Nature dependency assessment using LEAP approach",
    evidenceExpected: "Biodiversity dependencies, ecosystem services, operational location mapping, impact pathways",
    statusLogic: "Must systematically identify nature dependencies and impacts using LEAP framework",
    relatedFrameworks: ["ESRS E4"],
  },
  {
    id: "13",
    framework: "TNFD",
    requirementId: "LEAP-2",
    disclosureRequirement: "Nature-related risks and opportunities identification",
    evidenceExpected: "Physical risks, transition risks, systemic risks, nature-positive opportunities",
    statusLogic: "Must assess nature-related risks across the value chain with financial materiality",
    relatedFrameworks: ["TCFD", "ESRS E4"],
  },
  {
    id: "14",
    framework: "TNFD",
    requirementId: "GOV-N1",
    disclosureRequirement: "Board oversight of nature-related dependencies, impacts, risks and opportunities",
    evidenceExpected: "Governance structure, board competencies, oversight frequency, integration with strategy",
    statusLogic: "Must describe board-level nature governance similar to TCFD climate governance",
    relatedFrameworks: ["TCFD"],
  },
]

const frameworkColors: Record<string, string> = {
  "TCFD": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  "ISSB S2": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  "CDP": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  "ESRS E1": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  "ESRS E4": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  "TNFD": "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
}

const allFrameworks = ["TCFD", "ISSB S2", "CDP", "ESRS E1", "TNFD"]

export function RequirementLibrary() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>([])
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [showAIPanel, setShowAIPanel] = useState(true)

  const filteredRequirements = useMemo(() => {
    return requirements.filter((req) => {
      const matchesSearch = 
        searchQuery === "" ||
        req.disclosureRequirement.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.requirementId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.evidenceExpected.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.framework.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesFramework = 
        selectedFrameworks.length === 0 ||
        selectedFrameworks.includes(req.framework)
      
      return matchesSearch && matchesFramework
    })
  }, [searchQuery, selectedFrameworks])

  const toggleFramework = (framework: string) => {
    setSelectedFrameworks((prev) =>
      prev.includes(framework)
        ? prev.filter((f) => f !== framework)
        : [...prev, framework]
    )
  }

  const clearFilters = () => {
    setSearchQuery("")
    setSelectedFrameworks([])
  }

  const frameworkStats = useMemo(() => {
    return allFrameworks.map((fw) => ({
      name: fw,
      count: requirements.filter((r) => r.framework === fw).length,
    }))
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Requirement Library
          </h2>
          <p className="text-muted-foreground mt-1">
            ESG framework requirements used by the AI analysis engine
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 px-3 py-1.5">
            <Database className="h-3.5 w-3.5" />
            {requirements.length} Requirements
          </Badge>
          <Badge variant="outline" className="gap-1.5 px-3 py-1.5">
            <FileText className="h-3.5 w-3.5" />
            {allFrameworks.length} Frameworks
          </Badge>
        </div>
      </div>

      {/* Framework Stats Cards */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-5">
        {frameworkStats.map((fw) => (
          <button
            key={fw.name}
            onClick={() => toggleFramework(fw.name)}
            className={`rounded-lg border p-4 text-left transition-all hover:shadow-md ${
              selectedFrameworks.includes(fw.name)
                ? "border-primary bg-primary/5 shadow-sm"
                : "bg-card hover:border-primary/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <Badge className={`text-xs ${frameworkColors[fw.name]}`}>
                {fw.name}
              </Badge>
              {selectedFrameworks.includes(fw.name) && (
                <CheckCircle2 className="h-4 w-4 text-primary" />
              )}
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{fw.count}</p>
            <p className="text-xs text-muted-foreground">requirements</p>
          </button>
        ))}
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search requirements, evidence, or frameworks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    Filter
                    {selectedFrameworks.length > 0 && (
                      <Badge variant="secondary" className="ml-1 px-1.5 py-0.5 text-xs">
                        {selectedFrameworks.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {allFrameworks.map((framework) => (
                    <DropdownMenuCheckboxItem
                      key={framework}
                      checked={selectedFrameworks.includes(framework)}
                      onCheckedChange={() => toggleFramework(framework)}
                    >
                      {framework}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {(searchQuery || selectedFrameworks.length > 0) && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Requirements Table */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BookOpen className="h-5 w-5 text-primary" />
                  Disclosure Requirements
                </CardTitle>
                <span className="text-sm text-muted-foreground">
                  {filteredRequirements.length} of {requirements.length}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-[100px]">Framework</TableHead>
                      <TableHead className="w-[90px]">Req ID</TableHead>
                      <TableHead>Disclosure Requirement</TableHead>
                      <TableHead className="w-[120px]">Related</TableHead>
                      <TableHead className="w-[40px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRequirements.map((req) => (
                      <Collapsible
                        key={req.id}
                        open={expandedRow === req.id}
                        onOpenChange={(open) => setExpandedRow(open ? req.id : null)}
                        asChild
                      >
                        <>
                          <CollapsibleTrigger asChild>
                            <TableRow className="cursor-pointer hover:bg-muted/50">
                              <TableCell>
                                <Badge className={`text-xs ${frameworkColors[req.framework]}`}>
                                  {req.framework}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-mono text-sm font-medium">
                                {req.requirementId}
                              </TableCell>
                              <TableCell className="max-w-[300px]">
                                <span className="line-clamp-2 text-sm">
                                  {req.disclosureRequirement}
                                </span>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {req.relatedFrameworks.slice(0, 2).map((fw) => (
                                    <Badge
                                      key={fw}
                                      variant="outline"
                                      className="text-xs px-1.5 py-0"
                                    >
                                      {fw}
                                    </Badge>
                                  ))}
                                  {req.relatedFrameworks.length > 2 && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs px-1.5 py-0"
                                    >
                                      +{req.relatedFrameworks.length - 2}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {expandedRow === req.id ? (
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                )}
                              </TableCell>
                            </TableRow>
                          </CollapsibleTrigger>
                          <CollapsibleContent asChild>
                            <TableRow className="bg-muted/30">
                              <TableCell colSpan={5} className="p-4">
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="text-sm font-semibold text-foreground mb-1">
                                      Evidence Expected
                                    </h4>
                                    <p className="text-sm text-muted-foreground">
                                      {req.evidenceExpected}
                                    </p>
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-semibold text-foreground mb-1">
                                      AI Status Logic
                                    </h4>
                                    <p className="text-sm text-muted-foreground">
                                      {req.statusLogic}
                                    </p>
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-1.5">
                                      <Link2 className="h-3.5 w-3.5" />
                                      Related Frameworks
                                    </h4>
                                    <div className="flex flex-wrap gap-1.5">
                                      {req.relatedFrameworks.map((fw) => (
                                        <Badge
                                          key={fw}
                                          className={`text-xs ${frameworkColors[fw] || "bg-gray-100 text-gray-800"}`}
                                        >
                                          {fw}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        </>
                      </Collapsible>
                    ))}
                    {filteredRequirements.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-32 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Search className="h-8 w-8" />
                            <p>No requirements match your search criteria</p>
                            <Button variant="link" size="sm" onClick={clearFilters}>
                              Clear filters
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Matching Logic Panel */}
        <div className="lg:col-span-1">
          <Collapsible open={showAIPanel} onOpenChange={setShowAIPanel}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Brain className="h-5 w-5 text-primary" />
                      AI Matching Logic
                    </CardTitle>
                    {showAIPanel ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <CardDescription>
                    How the AI analyzes ESG disclosures
                  </CardDescription>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="space-y-6">
                  {/* NLP Pipeline */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      NLP Processing Pipeline
                    </h4>
                    <div className="space-y-2">
                      {[
                        { step: "1", label: "Document parsing", desc: "PDF text extraction with layout preservation" },
                        { step: "2", label: "Sentence segmentation", desc: "Break into analyzable disclosure units" },
                        { step: "3", label: "Entity recognition", desc: "Identify metrics, dates, targets, commitments" },
                        { step: "4", label: "Semantic embedding", desc: "Vector representation for similarity matching" },
                      ].map((item) => (
                        <div key={item.step} className="flex gap-3 p-2 rounded-lg bg-muted/50">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {item.step}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">{item.label}</p>
                            <p className="text-xs text-muted-foreground">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Matching Strategy */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Info className="h-4 w-4 text-primary" />
                      Requirement Matching
                    </h4>
                    <div className="rounded-lg border bg-card p-3 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Similarity threshold</span>
                        <span className="font-mono font-medium">≥ 0.78</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Confidence scoring</span>
                        <span className="font-mono font-medium">0-100%</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Multi-framework mapping</span>
                        <span className="font-mono font-medium">Enabled</span>
                      </div>
                    </div>
                  </div>

                  {/* Status Classification */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground">Status Classification</h4>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <div className="h-2 w-2 rounded-full bg-green-500 mt-1.5 shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Met</p>
                          <p className="text-xs text-muted-foreground">Requirement fully addressed with supporting evidence</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="h-2 w-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Partial</p>
                          <p className="text-xs text-muted-foreground">Some elements present but incomplete disclosure</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="h-2 w-2 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Missing</p>
                          <p className="text-xs text-muted-foreground">No evidence found matching requirement</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Model Info */}
                  <div className="rounded-lg border bg-gradient-to-br from-primary/5 to-primary/10 p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Brain className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold text-foreground">AI Model</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Fine-tuned ESG language model trained on 50,000+ sustainability reports and framework documentation. Updated quarterly with latest regulatory guidance.
                    </p>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </div>
      </div>
    </div>
  )
}
