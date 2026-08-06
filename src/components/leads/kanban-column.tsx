"use client";

import { useDroppable } from "@dnd-kit/core";
import type { LeadStage } from "@prisma/client";

import { cn } from "@/lib/utils";
import { KanbanCard, type KanbanLead } from "@/components/leads/kanban-card";

const STAGE_COLORS: Record<LeadStage, string> = {
  NEW: "border-t-blue-500",
  CONTACTED: "border-t-amber-500",
  QUALIFIED: "border-t-violet-500",
  WON: "border-t-success",
  LOST: "border-t-destructive",
};

export function KanbanColumn({
  stage,
  label,
  leads,
  onOpenLead,
}: {
  stage: LeadStage;
  label: string;
  leads: KanbanLead[];
  onOpenLead: (lead: KanbanLead) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  const totalValue = leads.reduce((sum, l) => sum + (l.valueCents ?? 0), 0);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-72 shrink-0 flex-col rounded-lg border-t-4 bg-muted/40 transition-colors",
        STAGE_COLORS[stage],
        isOver && "bg-primary/5 ring-2 ring-primary/30",
      )}
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <h3 className="text-sm font-semibold">{label}</h3>
        <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {leads.length}
        </span>
      </div>
      {totalValue > 0 && (
        <p className="px-3 pb-2 text-xs text-muted-foreground">
          {(totalValue / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
        </p>
      )}
      <div className="flex min-h-[120px] flex-1 flex-col gap-2 overflow-y-auto px-2 pb-3">
        {leads.map((lead) => (
          <KanbanCard key={lead.id} lead={lead} onOpen={onOpenLead} />
        ))}
        {leads.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-border py-6 text-xs text-muted-foreground">
            Arraste leads pra cá
          </div>
        )}
      </div>
    </div>
  );
}
