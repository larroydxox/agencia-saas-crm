"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const STAGE_LABELS: Record<string, string> = {
  NEW: "Novo",
  CONTACTED: "Contatado",
  QUALIFIED: "Qualificado",
  WON: "Fechado",
  LOST: "Perdido",
};

// Progressão do funil usa um único tom (azul, magnitude); os estágios
// terminais usam as cores de status reservadas (sucesso/crítico) — nunca a
// paleta categórica, que é só pra identidade de séries diferentes.
const STAGE_COLOR: Record<string, string> = {
  NEW: "var(--chart-1)",
  CONTACTED: "var(--chart-1)",
  QUALIFIED: "var(--chart-1)",
  WON: "hsl(var(--success))",
  LOST: "hsl(var(--destructive))",
};

export function FunnelChart({ data }: { data: Array<{ stage: string; count: number }> }) {
  const chartData = data.map((d) => ({ ...d, label: STAGE_LABELS[d.stage] ?? d.stage }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} className="fill-muted-foreground text-xs" />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} className="fill-muted-foreground text-xs" width={28} />
        <Tooltip
          cursor={{ fill: "hsl(var(--muted))" }}
          contentStyle={{
            background: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
          formatter={(value) => [Number(value), "Leads"] as [number, string]}
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {chartData.map((entry) => (
            <Cell key={entry.stage} fill={STAGE_COLOR[entry.stage]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
