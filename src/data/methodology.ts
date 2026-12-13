import type { ConfidenceTier, MethodStage } from "@/types/content";

export const stages: MethodStage[] = [
  {
    id: "input",
    index: "01",
    title: "Input",
    detail:
      "I start with a trace, such as a username, and record where and when I found it. A profile link lets me return to the original source.",
  },
  {
    id: "extraction",
    index: "02",
    title: "Extraction",
    detail:
      "I list the names, dates and locations on each profile. I keep the source next to every detail and use only public information or material I have permission to access.",
  },
  {
    id: "correlation",
    index: "03",
    title: "Correlation",
    detail:
      "I compare the timelines. If both accounts posted the same photo, I check whether someone else published it earlier. A repost can explain the match.",
  },
  {
    id: "validation",
    index: "04",
    title: "Validation",
    detail:
      "I check the connection against independent sources and record any contradictions. If the only link is a shared username, my confidence stays low.",
  },
  {
    id: "evidence",
    index: "05",
    title: "Evidence",
    detail:
      "I write down the conclusion, the sources behind it and the questions that remain open. Someone reading the report can retrace each step.",
  },
];

export const confidenceTiers: ConfidenceTier[] = [
  {
    id: "low",
    label: "LOW",
    copy: "A trace has been found but has not been independently checked. Keep it as a lead, not a conclusion.",
  },
  {
    id: "med",
    label: "MED",
    copy: "Some details agree across sources. The connection still needs further verification.",
  },
  {
    id: "high",
    label: "HIGH",
    copy: "Independent sources support the connection. Remaining uncertainty should still be recorded.",
  },
  {
    id: "confirmed",
    label: "CONFIRMED",
    copy: "The relationship has been checked against independent sources and can be documented with its supporting evidence.",
  },
];
