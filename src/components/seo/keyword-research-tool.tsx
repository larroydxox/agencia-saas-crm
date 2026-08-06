"use client";

import * as React from "react";
import { toast } from "sonner";
import { Search, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { searchKeywordsAction } from "@/server/actions/integration-actions";
import type { KeywordSuggestion } from "@/server/adapters/keyword-research/mock.adapter";

const DIFFICULTY_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  Baixa: "success",
  Média: "warning",
  Alta: "destructive",
};

export function KeywordResearchTool() {
  const [seed, setSeed] = React.useState("");
  const [results, setResults] = React.useState<KeywordSuggestion[] | null>(null);
  const [pending, setPending] = React.useState(false);

  async function handleSearch() {
    if (!seed.trim()) return;
    setPending(true);
    const result = await searchKeywordsAction(seed);
    setPending(false);
    if (result.success && result.data) {
      setResults(result.data.results);
    } else if (!result.success) {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Input
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          placeholder="Ex: pousada em Florianópolis"
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
        <Button onClick={handleSearch} disabled={pending || !seed.trim()}>
          {pending ? <Loader2 className="animate-spin" /> : <Search className="h-4 w-4" />}
          Pesquisar
        </Button>
      </div>

      {results && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Palavra-chave</TableHead>
              <TableHead>Buscas/mês (estimado)</TableHead>
              <TableHead>Dificuldade</TableHead>
              <TableHead>CPC estimado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((r) => (
              <TableRow key={r.keyword}>
                <TableCell className="font-medium">{r.keyword}</TableCell>
                <TableCell>{r.monthlySearches.toLocaleString("pt-BR")}</TableCell>
                <TableCell>
                  <Badge variant={DIFFICULTY_VARIANT[r.difficulty]}>{r.difficulty}</Badge>
                </TableCell>
                <TableCell>R$ {(r.cpcCents / 100).toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <p className="text-xs text-muted-foreground">
        ⚠️ Dados de exemplo (mock) — nenhuma API de SEO real conectada ainda. Ver
        INTEGRATIONS-TODO.md.
      </p>
    </div>
  );
}
