import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import RecommendedMeeting from "@/components/public/05_meeting/RecommendedMeeting";
import type { PublicEventCard } from "@/lib/conference/types";

const meetings: PublicEventCard[] = Array.from({ length: 6 }, (_, i) => ({
  id: String(i), nameTh: "งาน " + i, code: "M" + i, nameEn: null, shortName: null,
  locationName: "กรุงเทพฯ", thumbnailImageUrl: null, lifecycleStatus: "upcoming",
  startAt: "2030-01-01", endAt: "2030-01-02", eligibleCategories: [], cpeCredits: "0",
  availability: { registered: 0, capacity: 3, held: 0, remaining: 3, status: "available" },
}));

afterEach(() => { cleanup(); vi.useRealTimers(); });

it("hides the section when empty and controls for a single recommendation", () => {
  const view = render(<RecommendedMeeting meetings={[]} />);
  expect(view.container).toBeEmptyDOMElement();
  view.rerender(<RecommendedMeeting meetings={meetings.slice(0, 1)} />);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/meeting/0");
  expect(screen.queryByRole("button")).toBeNull();
});

it("rotates at 15 seconds, pauses, and wraps at five with buttons and swipe", () => {
  vi.useFakeTimers();
  render(<RecommendedMeeting meetings={meetings} />);
  const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const check = (i: number) => expect(screen.getByRole("link")).toHaveAttribute("href", "/meeting/" + i);
  tick(14999); check(0);
  tick(1); check(1);
  fireEvent.click(screen.getByLabelText("หยุดเลื่อนอัตโนมัติ"));
  tick(30000); check(1);
  fireEvent.click(screen.getByLabelText("เลื่อนอัตโนมัติต่อ"));
  fireEvent.pointerEnter(screen.getByRole("link"), { pointerType: "mouse" });
  tick(15000); check(1);
  fireEvent.pointerLeave(screen.getByRole("link"));
  tick(15000); check(2);
  fireEvent.touchStart(screen.getByRole("link"), { touches: [{ clientX: 200, clientY: 10 }] });
  fireEvent.touchEnd(screen.getByRole("link"), { changedTouches: [{ clientX: 30, clientY: 10 }] });
  check(3);
  fireEvent.keyDown(screen.getByRole("link"), { key: "ArrowRight" }); check(4);
  fireEvent.click(screen.getByLabelText("งานถัดไป")); check(0);
  fireEvent.click(screen.getByLabelText("งานก่อนหน้า")); check(4);
  fireEvent.click(screen.getByLabelText("แสดง งาน 2")); check(2);
  fireEvent.click(screen.getByLabelText("ไปยังงานที่ 1 งาน 0")); check(0);
});
