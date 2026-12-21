export function SeverityBadge({ severity }) {
  const norm = (severity || "LOW").toUpperCase();
  const cls =
    norm === "CRITICAL"
      ? "badge-critical"
      : norm === "HIGH"
      ? "badge-high"
      : norm === "MEDIUM"
      ? "badge-medium"
      : "badge-low";
  return <span className={`badge ${cls}`}>{norm}</span>;
}

export function StatusBadge({ status }) {
  const norm = (status || "completed").toLowerCase();
  const cls =
    norm === "completed"
      ? "badge-low"
      : norm === "partial"
      ? "badge-medium"
      : norm === "failed" || norm === "timeout"
      ? "badge-critical"
      : "badge-neutral";
  return <span className={`badge ${cls}`}>{norm}</span>;
}
