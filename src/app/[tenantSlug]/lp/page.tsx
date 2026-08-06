import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getPublicLandingPage, registerLandingPageView } from "@/server/services/landing-page.service";
import { LandingPageView } from "@/components/public/landing-page-view";

export async function generateMetadata({
  params,
}: {
  params: { tenantSlug: string };
}): Promise<Metadata> {
  const result = await getPublicLandingPage(params.tenantSlug);
  if (!result) return {};
  return { title: result.landingPage.title };
}

export default async function DefaultLandingPage({ params }: { params: { tenantSlug: string } }) {
  const result = await getPublicLandingPage(params.tenantSlug);
  if (!result) notFound();

  void registerLandingPageView(result.landingPage.id);

  return <LandingPageView tenant={result.tenant} landingPage={result.landingPage} />;
}
