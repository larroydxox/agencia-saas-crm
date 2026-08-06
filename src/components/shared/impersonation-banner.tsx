"use client";

import { LogOut } from "lucide-react";

export function ImpersonationBanner({
  tenantName,
  impersonatorEmail,
}: {
  tenantName: string;
  impersonatorEmail: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 bg-amber-500 px-4 py-2 text-sm font-medium text-amber-950">
      <span>
        🕵️ Você (<strong>{impersonatorEmail}</strong>) está vendo o painel como{" "}
        <strong>{tenantName}</strong>.
      </span>
      <form action="/api/super-admin/impersonate/stop" method="POST">
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-md bg-amber-950/10 px-2.5 py-1 hover:bg-amber-950/20"
        >
          <LogOut className="h-3.5 w-3.5" /> Voltar pro admin
        </button>
      </form>
    </div>
  );
}
