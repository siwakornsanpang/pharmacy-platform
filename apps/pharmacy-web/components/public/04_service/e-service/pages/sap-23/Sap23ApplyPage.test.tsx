import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getEServiceModule, resolveEServiceHref } from "../../eServiceConfig";
import { paymentLines, SAP23_HISTORY_ROWS, SAP29_HISTORY_ROWS } from "../../mockData";
import Sap23ApplyPage from "./Sap23ApplyPage";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  push.mockClear();
});

const service = getEServiceModule("sap-23");
if (!service) throw new Error("Missing สภ.23 service");

describe("สภ.23 translation request", () => {
  it.each(["5", "6"] as const)("allows the applicant to choose the %s-year curriculum", (years) => {
    render(<Sap23ApplyPage module={service} provinces={["Bangkok"]} />);
    expect(screen.getAllByRole("radio").every((choice) => !choice.matches(":checked"))).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: `${years} ปี` }));
    expect(screen.getByRole("radio", { name: `${years} ปี` })).toBeChecked();
    expect(screen.queryByText(/ThaiD/i)).not.toBeInTheDocument();
  });

  it("requires all three manually uploaded documents before opening payment", () => {
    render(<Sap23ApplyPage module={service} provinces={["Bangkok", "Nonthaburi"]} />);
    for (const [label, placeholder] of [
      ["House No.", "123/12"], ["Village / Building", "Maewpa Village"], ["Moo", "Moo"],
      ["Alley / Lane", "7"], ["Road", "Mittraphap Rd."], ["Sub-district", "Ladprao"],
      ["City / District", "Ladprao"], ["Postal Code", "10230"],
    ]) {
      const field = screen.getByRole("textbox", { name: new RegExp(label) });
      expect(field).toHaveAttribute("placeholder", placeholder);
      expect(field).toHaveValue("");
    }
    fireEvent.click(screen.getByRole("radio", { name: "6 ปี" }));
    fireEvent.change(screen.getByRole("textbox", { name: /สาเหตุ/ }), { target: { value: "สมัครงานต่างประเทศ" } });
    fireEvent.change(screen.getByRole("combobox", { name: /State/ }), { target: { value: "Nonthaburi" } });
    const next = screen.getByRole("button", { name: "ต่อไป" });
    fireEvent.click(next);
    expect(push).not.toHaveBeenCalled();
    for (const [label, value] of [["House No.", "12"], ["City / District", "Bang Bua Thong"], ["Postal Code", "11110"]]) {
      const field = screen.getByLabelText(new RegExp(label));
      fireEvent.change(field, { target: { value } });
    }
    fireEvent.click(next);
    for (const label of ["สำเนาบัตรประจำตัวประชาชน", "สำเนาทะเบียนบ้าน"]) {
      expect(screen.getByRole("alert")).toHaveTextContent(label);
      fireEvent.change(screen.getByLabelText(label), { target: { files: [new File(["test"], "document.pdf")] } });
      fireEvent.click(next);
    }
    expect(screen.getByRole("alert")).toHaveTextContent("กรุณาแนบสำเนาใบอนุญาต");
    expect(push).not.toHaveBeenCalled();

    const attachment = screen.getByLabelText("สำเนาใบอนุญาตเป็นผู้ประกอบวิชาชีพเภสัชกรรม");
    fireEvent.change(attachment, { target: { files: [new File(["test"], "license.jpg")] } });
    expect(screen.getByRole("alert")).toHaveTextContent("PDF");
    fireEvent.change(attachment, { target: { files: [new File(["test"], "license.pdf", { type: "application/pdf" })] } });
    fireEvent.click(next);
    expect(push).toHaveBeenCalledWith("/service/e-service/sap-23/payment");

    cleanup();
    render(<Sap23ApplyPage module={service} provinces={["Bangkok", "Nonthaburi"]} />);
    expect(screen.getByPlaceholderText("123/12")).toHaveValue("12");
    const road = screen.getByPlaceholderText("Mittraphap Rd.");
    expect(road).toHaveValue("");
    fireEvent.change(road, { target: { value: "Tiwanon Road" } });
    fireEvent.change(road, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "บันทึกแบบร่าง" }));
    cleanup();
    render(<Sap23ApplyPage module={service} provinces={["Bangkok", "Nonthaburi"]} />);
    expect(screen.getByPlaceholderText("Mittraphap Rd.")).toHaveValue("");
  });

  it("resolves the CMS service and keeps payment, history, and delivery fixtures consistent", () => {
    expect(resolveEServiceHref(service.title)).toBe("/service/e-service/sap-23");
    expect(paymentLines(service.slug).reduce((total, row) => total + row.price, 0)).toBe(270);
    expect(SAP23_HISTORY_ROWS).toHaveLength(23);
    expect(SAP29_HISTORY_ROWS).toHaveLength(23);
    expect(SAP23_HISTORY_ROWS.find((row) => row.moduleSlug === service.slug)).toMatchObject({
      requestNo: service.requestNo,
      href: "/service/e-service/sap-23/delivery?state=success",
    });
  });
});
