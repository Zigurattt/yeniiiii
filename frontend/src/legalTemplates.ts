// API helpers for the legal templates library (39,268 docs).
import { api } from "@/src/api";

export type LegalSpecialization = { name: string; count: number };

export type LegalTemplateSummary = {
  id: string;
  title: string;
  category: string;            // dilekce | ihtarname | sozlesme | dava | ...
  specialization: string;
  productionMode: "ai" | "upload" | "form" | string;
  fieldsCount: number;
  sectionsCount: number;
  attachmentsCount: number;
};

export type LegalTemplatesPage = {
  total: number;
  offset: number;
  limit: number;
  items: LegalTemplateSummary[];
};

export async function fetchSpecializations() {
  return api<LegalSpecialization[]>("/templates-lib/specializations");
}

export async function fetchTemplatesIndex() {
  return api<{ total: number; bySpecialization: Record<string, number>; generatedAt: string }>(
    "/templates-lib/index",
  );
}

export async function fetchTemplates(args: {
  spec?: string;
  q?: string;
  mode?: string;
  offset?: number;
  limit?: number;
}): Promise<LegalTemplatesPage> {
  const params = new URLSearchParams();
  if (args.spec) params.set("spec", args.spec);
  if (args.q) params.set("q", args.q);
  if (args.mode) params.set("mode", args.mode);
  if (typeof args.offset === "number") params.set("offset", String(args.offset));
  if (typeof args.limit === "number") params.set("limit", String(args.limit));
  return api<LegalTemplatesPage>(`/templates-lib/templates?${params.toString()}`);
}

export async function fetchTemplate(id: string) {
  return api<LegalTemplateSummary>(`/templates-lib/templates/${encodeURIComponent(id)}`);
}
