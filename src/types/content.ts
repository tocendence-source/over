export type System = {
  id: string;
  name: string;
  category: string;
  description: string;
  detail: string;
  features: string[];
  href: string;
  external: { label: string; url: string; handle?: string };
  secondary?: { label: string; url: string };
  linkNote?: string;
  status: "active" | "archive";
};

export type MethodStage = {
  id: string;
  index: string;
  title: string;
  detail: string;
};

export type ConfidenceTier = {
  id: string;
  label: string;
  copy: string;
};
