import { PaymentPageClient } from "@/components/public/05_meeting/checkout/PaymentPageClient";
import { ConferenceGate } from "@/components/public/05_meeting/checkout/ConferenceGate";

export default async function PaymentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ orderId?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ConferenceGate eventId={id} orderId={query.orderId ?? ""} mode="payment">
    <PaymentPageClient eventId={id} orderId={query.orderId ?? ""} />
  </ConferenceGate>;
}
