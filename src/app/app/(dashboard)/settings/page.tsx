import { requireTenantAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { listCustomFields } from "@/server/services/custom-field.service";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TenantProfileForm } from "@/components/settings/tenant-profile-form";
import { CustomFieldsManager } from "@/components/settings/custom-fields-manager";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireTenantAdmin();
  const [tenant, customFields] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: session.user.tenantId } }),
    listCustomFields(session.user.tenantId),
  ]);

  if (!tenant) return null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">Dados do negócio e campos customizados do CRM.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados do negócio</CardTitle>
        </CardHeader>
        <CardContent>
          <TenantProfileForm
            tenant={{
              name: tenant.name,
              industry: tenant.industry,
              phone: tenant.phone,
              email: tenant.email,
              address: tenant.address,
              primaryColor: tenant.primaryColor,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Campos customizados de leads</CardTitle>
          <CardDescription>
            Campos extras que aparecem no cadastro de leads do seu CRM (ex: data de check-in,
            número de hóspedes).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CustomFieldsManager fields={customFields} />
        </CardContent>
      </Card>
    </div>
  );
}
