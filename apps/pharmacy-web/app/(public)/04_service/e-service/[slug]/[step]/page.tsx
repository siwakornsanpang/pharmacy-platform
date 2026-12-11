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
import { Sap46ApplyPage, Sap46PaymentPage, Sap46ResultPage, Sap46ReviewPage } from "@/components/public/04_service/e-service/pages/sap-46/Sap46Pages";
import { parseSap46State } from "@/components/public/04_service/e-service/pages/sap-46/sap46Data";
import { Sap29ApplyPage, Sap29ResultPage } from "@/components/public/04_service/e-service/pages/sap-29/Sap29Pages";
import Sap29TransferPage from "@/components/public/04_service/e-service/pages/sap-29/Sap29TransferPage";
import Sap78ApplyPage from "@/components/public/04_service/e-service/pages/sap-78/Sap78ApplyPage";
import { Sap701ApplyPage, Sap701PaymentPage, Sap701ResultPage, Sap701ReviewPage } from "@/components/public/04_service/e-service/pages/sap-70-1/Sap701Pages";
import { parseSap701Result, parseSap701Review } from "@/components/public/04_service/e-service/pages/sap-70-1/sap701Data";
import Sap19ApplyPage from "@/components/public/04_service/e-service/pages/sap-19/Sap19ApplyPage";
import Sap21ApplyPage from "@/components/public/04_service/e-service/pages/sap-21/Sap21ApplyPage";
import Sap23ApplyPage from "@/components/public/04_service/e-service/pages/sap-23/Sap23ApplyPage";
import pharmacistStatistics from "@/public/data/pharmacist-stats.json";
import { Sap79ApplyPage, Sap79ResultPage, Sap79ReviewPage } from "@/components/public/04_service/e-service/pages/sap-79/Sap79Pages";
import IdCardApplyPage from "@/components/public/04_service/e-service/pages/pharmacist-id-card/IdCardApplyPage";

type Props = {
  params: Promise<{ slug: string; step: string }>;
  searchParams: Promise<{ state?: string; submitted?: string; replacement?: string; pickup?: string; requestNo?: string }>;
};

export default async function EServiceStepPage({ params, searchParams }: Props) {
  const { slug, step } = await params;
  const { state, submitted, replacement: replacementParam, pickup: pickupParam, requestNo } = await searchParams;
  const module = getEServiceModule(slug);
  if (!module || !module.steps.some((page) => page.id === step)) notFound();
  const replacement = slug === "sap-22" && replacementParam === "1";
  const pickup = (slug === "sap-19" || slug === "sap-21" || slug === "sap-22" || slug === "sap-23" || slug === "sap-28" || slug === "sap-78") && pickupParam === "1";

  if (slug === "sap-29") {
    if (step === "apply") return <Sap29ApplyPage module={module} transferConfirmed={state === "transfer-confirmed"} />;
    if (step === "transfer-current") return <Sap29TransferPage module={module} round={3} />;
    if (step === "transfer-previous") return <Sap29TransferPage module={module} round={2} review={state === "review"} />;
    if (step === "result") return <Sap29ResultPage module={module} submitted={submitted === "1"} />;
  }
  if (slug === "sap-46") {
    if (step === "apply") return <Sap46ApplyPage module={module} />;
    if (step === "payment") return <Sap46PaymentPage module={module} />;
    if (step === "detail") return <Sap46ReviewPage module={module} showSubmissionNotice={submitted === "1"} />;
    if (step === "result") return <Sap46ResultPage module={module} state={parseSap46State(state)} requestNo={requestNo && /^\d{4}\/\d{3}$/.test(requestNo) ? requestNo : undefined} />;
  }
  if (slug === "sap-70-1") {
    if (step === "apply") return <Sap701ApplyPage module={module} />;
    if (step === "payment") return <Sap701PaymentPage module={module} />;
    if (step === "detail") return <Sap701ReviewPage module={module} state={parseSap701Review(state)} showSubmissionNotice={submitted === "1"} />;
    if (step === "result") return <Sap701ResultPage module={module} state={parseSap701Result(state)} />;
  }
  if (slug === "sap-79") {
    if (step === "apply") return <Sap79ApplyPage module={module} />;
    if (step === "detail") return <Sap79ReviewPage module={module} showSubmissionNotice={submitted === "1"} />;
    if (step === "result") return <Sap79ResultPage module={module} approved={state !== "rejected"} />;
  }

  if (step === "apply") {
    if (slug === "pharmacist-id-card") return <IdCardApplyPage module={module} />;
    if (slug === "sap-12") return <VerifyMemberPage module={module} />;
    if (slug === "sap-33" || slug === "sap-28") return <Sap33ApplyPage key={slug} module={module} />;
    if (slug === "sap-78") return <Sap78ApplyPage module={module} />;
    if (slug === "sap-19") return <Sap19ApplyPage module={module} />;
    if (slug === "sap-21") return <Sap21ApplyPage module={module} />;
    if (slug === "sap-23") {
      const provinces = pharmacistStatistics
        .map(({ id }) => id === "Bangkok Metropolis" ? "Bangkok" : id)
        .sort((first, second) => first.localeCompare(second, "en"));
      return <Sap23ApplyPage module={module} provinces={provinces} />;
    }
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
  const sap23RequestNo = slug === "sap-23" && (requestNo === "2569/013" || requestNo === "2569/014") ? requestNo : undefined;
  if (step === "detail") {
    const detailState =
      state === "rejected" || state === "refund" || state === "preparing" || (slug === "sap-78" && (state === "approved" || state === "denied"))
        ? state
        : "preparing";
    return <DetailPage module={module} initialState={detailState} showSubmissionNotice={submitted === "1"} replacement={replacement} pickup={pickup} requestNo={sap23RequestNo} />;
  }
  if (step === "delivery") {
    const deliveryState =
      state === "pickup" || state === "success" || state === "shipping"
        ? state
        : pickup ? "pickup" : "shipping";
    return <DeliveryPage module={module} state={deliveryState} replacement={replacement} pickup={pickup} requestNo={sap23RequestNo} />;
  }
  if (step === "history") return <HistoryPage module={module} replacement={replacement} pickup={pickup} />;

  notFound();
}
