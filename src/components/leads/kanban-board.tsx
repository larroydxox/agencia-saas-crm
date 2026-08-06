"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { toast } from "sonner";
import type { LeadStage } from "@prisma/client";

import { KanbanColumn } from "@/components/leads/kanban-column";
import { LeadDetailDialog } from "@/components/leads/lead-detail-dialog";
import type { KanbanLead } from "@/components/leads/kanban-card";
import { updateLeadStageAction } from "@/server/actions/lead-actions";
import { STAGE_LABELS, STAGE_ORDER } from "@/lib/lead-constants";

export function KanbanBoard({
  initialColumns,
  members,
}: {
  initialColumns: Record<LeadStage, KanbanLead[]>;
  members: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [columns, setColumns] = React.useState(initialColumns);
  const [selectedLead, setSelectedLead] = React.useState<KanbanLead | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  React.useEffect(() => {
    setColumns(initialColumns);
  }, [initialColumns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function handleOpenLead(lead: KanbanLead) {
    setSelectedLead(lead);
    setDetailOpen(true);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const leadId = active.id as string;
    const newStage = over.id as LeadStage;
    const oldStage = (active.data.current?.stage ?? null) as LeadStage | null;

    if (!oldStage || newStage === oldStage) return;

    setColumns((prev) => {
      const lead = prev[oldStage].find((l) => l.id === leadId);
      if (!lead) return prev;
      return {
        ...prev,
        [oldStage]: prev[oldStage].filter((l) => l.id !== leadId),
        [newStage]: [{ ...lead, stage: newStage }, ...prev[newStage]],
      };
    });

    const result = await updateLeadStageAction(leadId, newStage);
    if (!result.success) {
      toast.error(result.error);
      router.refresh();
    }
  }

  return (
    <>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="kanban-scroll flex gap-4 overflow-x-auto pb-2">
          {STAGE_ORDER.map((stage) => (
            <KanbanColumn
              key={stage}
              stage={stage}
              label={STAGE_LABELS[stage]}
              leads={columns[stage]}
              onOpenLead={handleOpenLead}
            />
          ))}
        </div>
      </DndContext>

      <LeadDetailDialog
        lead={selectedLead}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        members={members}
      />
    </>
  );
}
