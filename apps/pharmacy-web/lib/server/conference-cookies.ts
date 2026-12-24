export const isConferenceCookie = (value: string) => /^(conference_attendee_session|conference_csrf|conference_profile)=/.test(value);

export const conferenceCookie = (value: string | null) => (value ?? "")
  .split(";")
  .map((item) => item.trim())
  .filter(isConferenceCookie)
  .join("; ");
