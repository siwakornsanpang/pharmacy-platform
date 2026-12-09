import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Page from "../../app/(public)/04_service/e-service/[slug]/[step]/page";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(cleanup);

it("requires the applicant to supply both identity and license evidence", async () => {
  render(await Page({ params: Promise.resolve({ slug: "sap-78", step: "apply" }), searchParams: Promise.resolve({}) }));
  const next = screen.getByRole("button", { name: "ต่อไป" });
  fireEvent.click(screen.getByLabelText("มีอายุตั้งแต่ 70 ปี ขึ้นไป"));
  fireEvent.click(next);
  expect(screen.getByRole("status")).toHaveTextContent("กรุณาแนบสำเนาบัตรประจำตัวประชาชน");
  const file = new File(["evidence"], "copy.pdf", { type: "application/pdf" });
  fireEvent.change(screen.getByLabelText("สำเนาบัตรประจำตัวประชาชน"), { target: { files: [file] } });
  fireEvent.click(next);
  expect(screen.getByRole("status")).toHaveTextContent("กรุณาแนบสำเนาใบอนุญาต");
  expect(push).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม"), { target: { files: [file] } });
  fireEvent.click(next);
  expect(push).toHaveBeenCalledWith("/service/e-service/sap-78/payment");
});
