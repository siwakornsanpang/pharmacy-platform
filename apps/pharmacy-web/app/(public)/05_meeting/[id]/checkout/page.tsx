import { CheckoutPageClient } from "@/components/public/05_meeting/checkout/CheckoutPageClient";
import { ConferenceGate } from "@/components/public/05_meeting/checkout/ConferenceGate";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConferenceGate eventId={id} mode="checkout">
    <CheckoutPageClient eventId={id} />
  </ConferenceGate>;
}
