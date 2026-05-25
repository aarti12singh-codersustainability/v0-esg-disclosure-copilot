import { analyzeDisclosureText } from "./scoring"

export const SCORING_TEST_CASES = [
  {
    name: "Strong governance disclosure",
    text: "The Board Sustainability Committee has formal oversight of climate risk and meets quarterly. The Chief Sustainability Officer is accountable for the climate risk process and reports progress to the board each quarter.",
    expected: { subTopic: "Board oversight", statuses: ["Met"], minimumScore: 80 },
  },
  {
    name: "Net zero claim with missing target details",
    text: "We care about climate and aim to be net zero. We support sustainability across our operations.",
    expected: { subTopic: "Climate targets", statuses: ["Mentioned only", "Future intent", "Partial"], maximumScore: 79 },
  },
  {
    name: "Scope 3 mention without methodology",
    text: "Scope 3 emissions are important to our value chain and we are working toward improved supplier engagement.",
    expected: { subTopic: "Scope 3 emissions", statuses: ["Future intent", "Mentioned only", "Partial"], maximumScore: 79 },
  },
  {
    name: "Scenario analysis vague mention",
    text: "The company considers climate scenario analysis as part of long-term planning, but does not identify scenarios, assumptions, time horizons, or financial implications.",
    expected: { subTopic: "Scenario analysis", statuses: ["Mentioned only", "Partial", "Negative / withdrawn"], maximumScore: 79 },
  },
  {
    name: "Nature disclosure missing location-specific impacts",
    text: "Biodiversity is important to our sustainability strategy and we support nature-positive outcomes.",
    expected: { subTopic: "Nature dependencies and impacts", statuses: ["Mentioned only", "Partial"], maximumScore: 79 },
  },
  {
    name: "One disclosure supporting multiple frameworks",
    text: "Scope 1 emissions were 125,000 tCO2e and Scope 2 market-based emissions were 89,000 tCO2e in FY2024, calculated using the GHG Protocol and assured by a third party under an operational control boundary.",
    expected: { subTopic: "Scope 1 and Scope 2 emissions", statuses: ["Met", "Partial"], supportedFrameworks: ["CDP Climate", "TCFD", "ISSB / IFRS S2", "ESRS E1"] },
  },
]

export function evaluateScoringTestCases() {
  return SCORING_TEST_CASES.map((testCase) => {
    const analysis = analyzeDisclosureText({ text: testCase.text, sourceTitle: testCase.name })
    const match = analysis.requirementMatches.find((item) => item.subTopic === testCase.expected.subTopic)

    return {
      name: testCase.name,
      passed:
        Boolean(match) &&
        (testCase.expected.statuses === undefined || testCase.expected.statuses.includes(match!.status)) &&
        (testCase.expected.minimumScore === undefined || match!.score >= testCase.expected.minimumScore) &&
        (testCase.expected.maximumScore === undefined || match!.score <= testCase.expected.maximumScore) &&
        (testCase.expected.supportedFrameworks === undefined ||
          testCase.expected.supportedFrameworks.every((framework) => match!.frameworksSupported.includes(framework))),
      observed: match,
    }
  })
}
