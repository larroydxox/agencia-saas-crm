import type { LandingPage, Tenant } from "@prisma/client";

import { PublicLeadForm } from "@/components/public/public-lead-form";

export function LandingPageView({
  tenant,
  landingPage,
}: {
  tenant: Tenant;
  landingPage: LandingPage;
}) {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-10 px-4 py-16"
      style={{
        background: `linear-gradient(180deg, ${landingPage.themeColor}12 0%, transparent 40%)`,
      }}
    >
      <div className="flex w-full max-w-md flex-col items-center gap-2 text-center">
        {tenant.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tenant.logoUrl} alt={tenant.name} className="mb-2 h-12 w-12 rounded-full object-cover" />
        )}
        <p className="text-sm font-medium uppercase tracking-wide" style={{ color: landingPage.themeColor }}>
          {tenant.name}
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{landingPage.headline}</h1>
        {landingPage.subheadline && (
          <p className="mt-1 text-muted-foreground">{landingPage.subheadline}</p>
        )}
      </div>

      <div className="w-full max-w-md">
        <PublicLeadForm
          tenantSlug={tenant.slug}
          landingPageId={landingPage.id}
          ctaText={landingPage.ctaText}
          themeColor={landingPage.themeColor}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        {tenant.phone && <>Ou fale direto: {tenant.phone}</>}
      </p>
    </div>
  );
}
