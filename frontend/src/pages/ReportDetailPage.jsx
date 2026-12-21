import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Filter,
  Sparkles,
  Terminal,
} from "lucide-react";
import { SeverityBadge, StatusBadge } from "../components/Badges";
import EmptyState from "../components/EmptyState";
import { useToast } from "../context/ToastContext";
import AppLayout from "../layouts/AppLayout";
import { extractErrorMessage, reportsApi } from "../services/api";

const SEVERITY_ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export default function ReportDetailPage() {
  const { analysisId } = useParams();
  const { addToast } = useToast();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filterMode, setFilterMode] = useState("ALL");
  const [sortBy, setSortBy] = useState("severity");
  const [explainingId, setExplainingId] = useState(null);
  const [aiErrorById, setAiErrorById] = useState({});

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await reportsApi.get(analysisId);
        if (active) setReport(res.data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, "Unable to load analysis report."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [analysisId]);

  const filteredFindings = useMemo(() => {
    if (!report?.findings) return [];
    let items = [...report.findings];

    if (["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(filterMode)) {
      items = items.filter((f) => f.severity === filterMode);
    } else if (filterMode === "SECURITY") {
      items = items.filter((f) => f.category.toLowerCase() === "security");
    } else if (filterMode === "QUALITY") {
      items = items.filter((f) => f.category.toLowerCase() === "code quality");
    } else if (filterMode === "BUG") {
      items = items.filter((f) => f.category.toLowerCase() === "bug risk");
    }

    items.sort((a, b) => {
      if (sortBy === "severity") {
        const diff = (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9);
        if (diff !== 0) return diff;
        return (a.line_number || 999999) - (b.line_number || 999999);
      }
      if (sortBy === "line") {
        return (a.line_number || 999999) - (b.line_number || 999999);
      }
      if (sortBy === "analyzer") {
        return a.tool.localeCompare(b.tool);
      }
      if (sortBy === "category") {
        return a.category.localeCompare(b.category);
      }
      return 0;
    });

    return items;
  }, [report, filterMode, sortBy]);

  const handleExport = async () => {
    try {
      const res = await reportsApi.exportJson(analysisId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `codeguard-report-${report?.filename || analysisId}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      addToast("Report exported as JSON.", "success");
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to export report."), "error");
    }
  };

  const handleExplain = async (findingId) => {
    setExplainingId(findingId);
    setAiErrorById((prev) => ({ ...prev, [findingId]: "" }));
    try {
      const res = await reportsApi.explainFinding(analysisId, findingId);
      setReport((prev) => ({
        ...prev,
        findings: prev.findings.map((f) =>
          f.id === findingId ? { ...f, ai_explanation: res.data.ai_explanation } : f
        ),
      }));
      addToast("AI explanation loaded.", "success");
    } catch (err) {
      const msg = extractErrorMessage(err, "AI explanation unavailable.");
      setAiErrorById((prev) => ({ ...prev, [findingId]: msg }));
    } finally {
      setExplainingId(null);
    }
  };

  return (
    <AppLayout
      title="Analysis Report"
      subtitle={report ? `${report.filename} (${report.language})` : "Detailed static-analysis findings"}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <Link to="/history" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to History
        </Link>
        {report && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download size={15} /> Export JSON Report
          </button>
        )}
      </div>

      {loading && (
        <div className="cg-card" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div className="spinner" />
          <span>Loading report from MySQL...</span>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && report && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {/* Overview Card */}
          <div className="cg-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                  ANALYSIS ID: {report.analysis_id}
                </div>
                <h2 style={{ margin: "0.25rem 0 0.5rem", fontSize: "1.4rem", fontFamily: "var(--font-mono)" }}>
                  {report.filename}
                </h2>
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
                  <span className="badge badge-info">{report.language}</span>
                  <span className="badge badge-neutral">{report.file_extension}</span>
                  <StatusBadge status={report.status} />
                  <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                    {new Date(report.created_at).toLocaleString()}
                  </span>
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Total Issues</div>
                <div style={{ fontSize: "2.1rem", fontWeight: 800, lineHeight: 1.1 }}>{report.total_issues}</div>
              </div>
            </div>

            <div className="grid-4" style={{ marginTop: "1.25rem" }}>
              <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--sev-critical-bg)" }}>
                <div style={{ fontSize: "0.75rem", color: "#fca5a5" }}>CRITICAL</div>
                <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>{report.severity_summary.critical}</div>
              </div>
              <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--sev-high-bg)" }}>
                <div style={{ fontSize: "0.75rem", color: "#fdba74" }}>HIGH</div>
                <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>{report.severity_summary.high}</div>
              </div>
              <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--sev-medium-bg)" }}>
                <div style={{ fontSize: "0.75rem", color: "#fde047" }}>MEDIUM</div>
                <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>{report.severity_summary.medium}</div>
              </div>
              <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--sev-low-bg)" }}>
                <div style={{ fontSize: "0.75rem", color: "#86efac" }}>LOW</div>
                <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>{report.severity_summary.low}</div>
              </div>
            </div>

            {/* Tool Executions */}
            <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border-subtle)" }}>
              <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: "0.55rem", color: "var(--text-secondary)" }}>
                Analyzers Executed
              </div>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                {(report.tool_executions || []).map((exec) => (
                  <div
                    key={exec.id || exec.tool}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      padding: "0.45rem 0.75rem",
                      borderRadius: 8,
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: "0.83rem",
                    }}
                  >
                    <Terminal size={14} color="#38bdf8" />
                    <strong>{exec.tool}</strong>
                    <StatusBadge status={exec.execution_status} />
                    <span style={{ color: "var(--text-muted)" }}>
                      {exec.findings_count} findings · {exec.execution_duration_ms}ms
                    </span>
                    {exec.error_details && (
                      <span style={{ color: "#fca5a5" }}>({exec.error_details})</span>
                    )}
                  </div>
                ))}
              </div>
              {report.coverage_note && (
                <p style={{ margin: "0.65rem 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Note: {report.coverage_note}
                </p>
              )}
            </div>
          </div>

          {/* Filter & Sort Controls */}
          <div
            className="cg-card"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
              padding: "1rem 1.25rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
              <Filter size={16} color="#38bdf8" />
              {[
                { key: "ALL", label: `All (${report.findings.length})` },
                { key: "CRITICAL", label: "Critical" },
                { key: "HIGH", label: "High" },
                { key: "MEDIUM", label: "Medium" },
                { key: "LOW", label: "Low" },
                { key: "SECURITY", label: "Security" },
                { key: "QUALITY", label: "Code Quality" },
                { key: "BUG", label: "Bug Risk" },
              ].map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setFilterMode(btn.key)}
                  className={`btn btn-sm ${filterMode === btn.key ? "btn-primary" : "btn-secondary"}`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <label htmlFor="sort-findings" style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                Sort by:
              </label>
              <select
                id="sort-findings"
                className="form-control"
                style={{ width: "auto", padding: "0.4rem 0.7rem", fontSize: "0.84rem" }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="severity">Severity</option>
                <option value="line">Line Number</option>
                <option value="analyzer">Analyzer</option>
                <option value="category">Issue Category</option>
              </select>
            </div>
          </div>

          {/* Findings List */}
          {filteredFindings.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={report.total_issues === 0 ? "No Issues Detected" : "No Matching Findings"}
              description={
                report.total_issues === 0
                  ? "The executed static analyzers reported zero violations for this file."
                  : "Try clearing or changing your severity/category filter above."
              }
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {filteredFindings.map((finding) => (
                <div key={finding.id} className="cg-card">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      <SeverityBadge severity={finding.severity} />
                      <span className="badge badge-info">{finding.category}</span>
                      <span className="badge badge-neutral">{finding.tool}</span>
                      <code style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        {finding.rule_id}
                      </code>
                    </div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem", color: "var(--accent-cyan)" }}>
                      {finding.line_number ? `Line ${finding.line_number}` : "File-level"}
                      {finding.column_number ? `:${finding.column_number}` : ""}
                    </div>
                  </div>

                  <h3 style={{ margin: "0.75rem 0 0.35rem", fontSize: "1.06rem" }}>{finding.title}</h3>
                  <p style={{ margin: "0 0 0.85rem", color: "var(--text-primary)", fontSize: "0.94rem" }}>
                    {finding.message}
                  </p>

                  {finding.code_snippet && (
                    <pre className="code-block" style={{ marginBottom: "0.85rem" }}>
                      {finding.code_snippet}
                    </pre>
                  )}

                  <div
                    style={{
                      padding: "0.75rem 0.95rem",
                      borderRadius: 8,
                      background: "rgba(59, 130, 246, 0.08)",
                      border: "1px solid rgba(59, 130, 246, 0.2)",
                      fontSize: "0.88rem",
                    }}
                  >
                    <strong style={{ color: "#93c5fd" }}>
                      {finding.recommendation_source === "analyzer"
                        ? "Analyzer Suggested Fix:"
                        : "Guidance:"}
                    </strong>{" "}
                    <span style={{ color: "var(--text-secondary)" }}>{finding.suggested_fix}</span>
                  </div>

                  {/* Optional AI Explanation Section (Strictly Separate) */}
                  <div style={{ marginTop: "0.85rem" }}>
                    {!finding.ai_explanation ? (
                      <div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleExplain(finding.id)}
                          disabled={explainingId === finding.id}
                        >
                          <Sparkles size={14} color="#c084fc" />
                          <span>
                            {explainingId === finding.id ? "Generating AI Explanation..." : "Explain with AI (Optional)"}
                          </span>
                        </button>
                        {aiErrorById[finding.id] && (
                          <div className="alert alert-info" style={{ marginTop: "0.65rem", marginBottom: 0 }}>
                            {aiErrorById[finding.id]}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: "1rem",
                          borderRadius: 10,
                          background: "rgba(192, 132, 252, 0.08)",
                          border: "1px solid rgba(192, 132, 252, 0.3)",
                          fontSize: "0.88rem",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "#d8b4fe", fontWeight: 700, marginBottom: "0.5rem" }}>
                          <Sparkles size={15} /> AI-Generated Educational Explanation
                        </div>
                        <p style={{ margin: "0 0 0.45rem" }}>
                          <strong>Simple Explanation:</strong> {finding.ai_explanation.simple_explanation}
                        </p>
                        <p style={{ margin: "0 0 0.45rem" }}>
                          <strong>Why It Matters:</strong> {finding.ai_explanation.why_it_matters}
                        </p>
                        <p style={{ margin: "0 0 0.45rem" }}>
                          <strong>Possible Impact:</strong> {finding.ai_explanation.possible_impact}
                        </p>
                        <p style={{ margin: "0 0 0.45rem" }}>
                          <strong>Recommended Correction:</strong> {finding.ai_explanation.recommended_correction}
                        </p>
                        {finding.ai_explanation.safer_example && (
                          <pre className="code-block" style={{ margin: "0.5rem 0" }}>
                            {finding.ai_explanation.safer_example}
                          </pre>
                        )}
                        <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                          {finding.ai_explanation.disclaimer}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
