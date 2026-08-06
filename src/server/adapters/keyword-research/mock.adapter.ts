/**
 * Adapter de pesquisa de palavras-chave (SEO) — Módulo 3.
 *
 * TODO-INTEGRATION: pra puxar dados reais de volume de busca/dificuldade,
 * integre uma API de SEO, por exemplo:
 *   - DataForSEO (https://dataforseo.com) — pay-as-you-go, ~US$0.01-0.05
 *     por request, sem mensalidade fixa; provavelmente a opção mais barata
 *     pra começar.
 *   - SEMrush API (https://www.semrush.com/api/) — requer plano Business
 *     (~US$450+/mês) pra liberar acesso à API.
 *   - Ahrefs API (https://ahrefs.com/api) — requer plano Enterprise.
 * Preencha KEYWORD_RESEARCH_API_KEY e KEYWORD_RESEARCH_PROVIDER no .env, e
 * troque a implementação de `researchKeywords` abaixo por uma chamada real
 * (ver src/server/services/keyword-research.service.ts pra onde plugar).
 *
 * Sem API key configurada, retorna sugestões estáticas de exemplo — dá pra
 * ver a UI funcionando, mas os números não são reais.
 */
export interface KeywordSuggestion {
  keyword: string;
  monthlySearches: number;
  difficulty: "Baixa" | "Média" | "Alta";
  cpcCents: number;
}

function pseudoRandom(seed: string, salt: number): number {
  let hash = 0;
  const s = `${seed}-${salt}`;
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const MODIFIERS = [
  "perto de mim",
  "preço",
  "melhor",
  "avaliações",
  "como funciona",
  "orçamento",
  "delivery",
  "horário de funcionamento",
];

const DIFFICULTIES: KeywordSuggestion["difficulty"][] = ["Baixa", "Média", "Alta"];

export async function researchKeywordsMock(seedKeyword: string): Promise<KeywordSuggestion[]> {
  const seed = seedKeyword.trim().toLowerCase() || "negócio local";

  return MODIFIERS.map((modifier, i) => {
    const rnd = pseudoRandom(seed, i);
    return {
      keyword: `${seed} ${modifier}`,
      monthlySearches: 20 + (rnd % 2000),
      difficulty: DIFFICULTIES[rnd % DIFFICULTIES.length],
      cpcCents: 30 + (rnd % 450),
    };
  }).sort((a, b) => b.monthlySearches - a.monthlySearches);
}
