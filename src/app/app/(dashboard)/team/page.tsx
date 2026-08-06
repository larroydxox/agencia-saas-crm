import { requireTenantAdmin } from "@/lib/session";
import { listTeamMembers } from "@/server/services/team.service";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { InviteStaffDialog } from "@/components/team/invite-staff-dialog";
import { TeamMemberRowActions } from "@/components/team/team-member-row-actions";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const session = await requireTenantAdmin();
  const members = await listTeamMembers(session.user.tenantId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Equipe</h1>
          <p className="text-sm text-muted-foreground">
            Quem tem acesso ao painel. Membros da equipe têm permissões limitadas (sem acesso a
            cobrança, integrações ou configurações).
          </p>
        </div>
        <InviteStaffDialog />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead>Último login</TableHead>
                <TableHead>Ativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">{member.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{member.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{member.role === "TENANT_ADMIN" ? "Admin" : "Equipe"}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Nunca"}
                  </TableCell>
                  <TableCell>
                    {member.role === "TENANT_ADMIN" ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <TeamMemberRowActions
                        userId={member.id}
                        isActive={member.isActive}
                        isSelf={member.id === session.user.id}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
