"use client";

import { useDraggable } from "@dnd-kit/core";
import { Phone, Mail, GripVertical } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, formatCurrencyBRL, getInitials } from "@/lib/utils";
import type { LeadStage } from "@prisma/client";

export interface KanbanLead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  stage: LeadStage;
  source: string;
  valueCents: number | null;
  createdAt: Date;
  assignedTo: { id: string; name: string } | null;
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  landing_page: "Landing page",
  reactivation: "Reativação",
  inbox: "Inbox",
};

export function KanbanCard({ lead, onOpen }: { lead: KanbanLead; onOpen: (lead: KanbanLead) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
    data: { stage: lead.stage },
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex cursor-pointer flex-col gap-2 rounded-lg border border-border bg-card p-3 text-sm shadow-sm transition-shadow hover:shadow-md",
        isDragging && "opacity-50 shadow-lg",
      )}
      onClick={() => onOpen(lead)}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium leading-snug">{lead.name}</p>
        <button
          type="button"
          className="shrink-0 touch-none text-muted-foreground opacity-0 group-hover:opacity-100"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          aria-label="Arrastar"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      {(lead.email || lead.phone) && (
        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          {lead.phone && (
            <span className="flex items-center gap-1.5">
              <Phone className="h-3 w-3" /> {lead.phone}
            </span>
          )}
          {lead.email && (
            <span className="flex items-center gap-1.5 truncate">
              <Mail className="h-3 w-3" /> {lead.email}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <Badge variant="outline" className="text-[10px]">
          {SOURCE_LABELS[lead.source] ?? lead.source}
        </Badge>
        {lead.valueCents != null && (
          <span className="text-xs font-semibold text-success">
            {formatCurrencyBRL(lead.valueCents)}
          </span>
        )}
      </div>

      {lead.assignedTo && (
        <div className="flex items-center gap-1.5 border-t border-border pt-2">
          <Avatar className="h-5 w-5">
            <AvatarFallback className="text-[9px]">{getInitials(lead.assignedTo.name)}</AvatarFallback>
          </Avatar>
          <span className="text-xs text-muted-foreground">{lead.assignedTo.name}</span>
        </div>
      )}
    </div>
  );
}
