import { ConferenceApiError, getConferenceProfile } from "./api";
import type { ProblemDetails } from "./types";

export async function ensureConferenceSession() {
  const response = await fetch("/api/conference/session", { method: "POST", credentials: "include", cache: "no-store" });
  if (!response.ok) {
    let problem: ProblemDetails = { status: response.status, code: "CONFERENCE_IDENTITY_UNAVAILABLE", title: "ไม่สามารถตรวจสอบสิทธิ์ได้" };
    try { problem = await response.json() as ProblemDetails; } catch { /* use fallback */ }
    throw new ConferenceApiError(problem);
  }
}

export async function readBuyer(member: boolean) {
  if (member) await ensureConferenceSession();
  try {
    const profile = await getConferenceProfile();
    // A former Pharmacy session must not resume when the visitor chooses OTP.
    if (Boolean(profile.pharmacistLicense) !== member) return null;
    return profile;
  } catch (error) {
    if (error instanceof ConferenceApiError && error.problem.status === 401) return null;
    throw error;
  }
}
