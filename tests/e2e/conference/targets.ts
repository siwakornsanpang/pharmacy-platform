function localOrigin(value: string) {
  const url = new URL(value);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !["http:", "https:"].includes(url.protocol) || url.origin !== value) {
    throw new Error("Conference E2E requires a loopback origin with no path or credentials");
  }
  return url.origin;
}

export const api = localOrigin(process.env.CONFERENCE_E2E_API ?? "http://127.0.0.1:18080");
export const office = localOrigin(process.env.CONFERENCE_E2E_OFFICE ?? "http://127.0.0.1:13001");
export const web = localOrigin(process.env.CONFERENCE_E2E_WEB ?? "http://127.0.0.1:13000");

export function assertTestDatabase() {
  const db = new URL(process.env.TEST_DATABASE_URL ?? "postgres://localhost/unset");
  if (!["127.0.0.1", "localhost"].includes(db.hostname) || !["postgres:", "postgresql:"].includes(db.protocol) ||
      !/^\/[a-zA-Z0-9_]+_test$/.test(db.pathname) || db.search || db.hash) {
    throw new Error("Use an isolated local TEST_DATABASE_URL with database name ending in _test");
  }
}
