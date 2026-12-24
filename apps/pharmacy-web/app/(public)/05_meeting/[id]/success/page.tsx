import { SuccessPageClient } from "@/components/public/05_meeting/checkout/SuccessPageClient";
import { ConferenceGate } from "@/components/public/05_meeting/checkout/ConferenceGate";

export default async function SuccessPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ orderId?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ConferenceGate eventId={id} orderId={query.orderId ?? ""} mode="success">
    <SuccessPageClient eventId={id} orderId={query.orderId ?? ""} />
  </ConferenceGate>;
}
