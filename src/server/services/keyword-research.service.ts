import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import { researchKeywordsMock } from "@/server/adapters/keyword-research/mock.adapter";

export async function searchKeywords(tenantId: string, seedKeyword: string) {
  const db = getTenantDb(tenantId);
  const provider = process.env.KEYWORD_RESEARCH_PROVIDER || "mock";

  // TODO-INTEGRATION: quando KEYWORD_RESEARCH_API_KEY estiver configurada,
  // trocar por uma chamada real (ver comentário em mock.adapter.ts).
  const results = await researchKeywordsMock(seedKeyword);

  await db.keywordResearchResult.create({
    data: { tenantId, seedKeyword, provider, resultsJson: results as never },
  });

  return results;
}

export async function listKeywordSearchHistory(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.keywordResearchResult.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
}
