import { notFound } from "next/navigation";
import { getEServiceModule } from "@/components/public/04_service/e-service/eServiceConfig";
import Sap33ApplyPage from "@/components/public/04_service/e-service/pages/Sap33ApplyPage";
import Sap22ApplyPage from "@/components/public/04_service/e-service/pages/Sap22ApplyPage";
import PaymentPage from "@/components/public/04_service/e-service/pages/PaymentPage";
import PaymentStatusPage from "@/components/public/04_service/e-service/pages/PaymentStatusPage";
import DetailPage from "@/components/public/04_service/e-service/pages/DetailPage";
import DeliveryPage from "@/components/public/04_service/e-service/pages/DeliveryPage";
import HistoryPage from "@/components/public/04_service/e-service/pages/HistoryPage";
import VerifyMemberPage from "@/components/public/04_service/e-service/pages/sap-12/VerifyMemberPage";
import LicenseEvidencePage from "@/components/public/04_service/e-service/pages/sap-12/LicenseEvidencePage";
import IdCardApplyPage from "@/components/public/04_service/e-service/pages/pharmacist-id-card/IdCardApplyPage";

type Props = {
  params: Promise<{ slug: string; step: string }>;
  searchParams: Promise<{ state?: string; submitted?: string; replacement?: string; pickup?: string }>;
};

export default async function EServiceStepPage({ params, searchParams }: Props) {
  const { slug, step } = await params;
  const { state, submitted, replacement: replacementParam, pickup: pickupParam } = await searchParams;
  const module = getEServiceModule(slug);
  if (!module || !module.steps.some((page) => page.id === step)) notFound();
  const replacement = slug === "sap-22" && replacementParam === "1";
  const pickup = slug === "sap-22" && pickupParam === "1";

  if (step === "apply") {
    if (slug === "pharmacist-id-card") return <IdCardApplyPage module={module} />;
    if (slug === "sap-12") return <VerifyMemberPage module={module} />;
    if (slug === "sap-33") return <Sap33ApplyPage module={module} />;
    if (slug === "sap-22") return <Sap22ApplyPage module={module} />;
  }

  if (step === "evidence" && slug === "sap-12") {
    return <LicenseEvidencePage module={module} />;
  }

  if (step === "apply-manual" && slug === "sap-22") {
    return <Sap22ApplyPage module={module} />;
  }

  if (step === "payment") return <PaymentPage module={module} replacement={replacement} pickup={pickup} />;
  if (step === "payment-status") {
    const status = state === "success" || state === "fail-card" || state === "fail-timeout" ? state : "loading";
    return <PaymentStatusPage module={module} initialStatus={status} replacement={replacement} pickup={pickup} />;
  }
  if (step === "detail") {
    const detailState =
      state === "rejected" || state === "refund" || state === "preparing"
        ? state
        : "preparing";
    return <DetailPage module={module} initialState={detailState} showSubmissionNotice={submitted === "1"} replacement={replacement} pickup={pickup} />;
  }
  if (step === "delivery") {
    const deliveryState =
      state === "pickup" || state === "success" || state === "shipping"
        ? state
        : pickup ? "pickup" : "shipping";
    return <DeliveryPage module={module} state={deliveryState} replacement={replacement} pickup={pickup} />;
  }
  if (step === "history") return <HistoryPage module={module} replacement={replacement} pickup={pickup} />;

  notFound();
}
