// What the health check reports: that the server is up, and which commit it runs.
// Reveals nothing private: the commit is from the public repo.

export type HealthReport = { status: "ok"; commit: string };

export function healthReport(env: { SOURCE_COMMIT?: string }): HealthReport {
  const commit = env.SOURCE_COMMIT?.trim();
  return { status: "ok", commit: commit ? commit.slice(0, 7) : "unknown" };
}
