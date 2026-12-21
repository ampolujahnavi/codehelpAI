import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileCode2,
  GitCompare,
  History,
  Search,
  Trash2,
} from "lucide-react";
import { SeverityBadge, StatusBadge } from "../components/Badges";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import { useToast } from "../context/ToastContext";
import AppLayout from "../layouts/AppLayout";
import { extractErrorMessage, reportsApi } from "../services/api";

export default function HistoryPage() {
  const { addToast } = useToast();

  const [reports, setReports] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Comparison
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await reportsApi.list({
        page,
        q: search.trim() || undefined,
        language: languageFilter || undefined,
        severity: severityFilter || undefined,
      });
      setReports(res.data.results || []);
      setCount(res.data.count || 0);
      setHasNext(Boolean(res.data.next));
      setHasPrev(Boolean(res.data.previous));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load analysis history."));
    } finally {
      setLoading(false);
    }
  }, [page, search, languageFilter, severityFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await reportsApi.remove(deleteTarget.analysis_id);
      addToast(`Deleted report for ${deleteTarget.filename}.`, "success");
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.analysis_id));
      fetchReports();
    } catch (err) {
      addToast(extractErrorMessage(err, "Failed to delete report."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const toggleCompareId = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleCompare = async () => {
    if (selectedIds.length !== 2) return;
    setComparing(true);
    try {
      const res = await reportsApi.compare(selectedIds[0], selectedIds[1]);
      setComparison(res.data);
    } catch (err) {
      addToast(extractErrorMessage(err, "Comparison failed."), "error");
    } finally {
      setComparing(false);
    }
  };

  return (
    <AppLayout
      title="Analysis History"
      subtitle="Search, revisit, compare, and manage your saved MySQL reports"
    >
      {/* Filters */}
      <div
        className="cg-card"
        style={{
          marginBottom: "1.25rem",
          display: "flex",
          gap: "0.85rem",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", flex: 1 }}>
          <div style={{ position: "relative", minWidth: 220, flex: "1 1 220px" }}>
            <Search
              size={16}
              color="#64748b"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: "2.2rem" }}
              placeholder="Search filename or language..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="form-control"
            style={{ width: "auto" }}
            value={languageFilter}
            onChange={(e) => {
              setPage(1);
              setLanguageFilter(e.target.value);
            }}
          >
            <option value="">All Languages</option>
            <option value="Python">Python</option>
            <option value="JavaScript">JavaScript</option>
            <option value="Java">Java</option>
            <option value="C">C</option>
            <option value="C++">C++</option>
          </select>

          <select
            className="form-control"
            style={{ width: "auto" }}
            value={severityFilter}
            onChange={(e) => {
              setPage(1);
              setSeverityFilter(e.target.value);
            }}
          >
            <option value="">All Severities</option>
            <option value="CRITICAL">Has Critical</option>
            <option value="HIGH">Has High</option>
            <option value="MEDIUM">Has Medium</option>
            <option value="LOW">Has Low</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={selectedIds.length !== 2 || comparing}
          onClick={handleCompare}
        >
          <GitCompare size={15} />
          <span>{comparing ? "Comparing..." : `Compare Selected (${selectedIds.length}/2)`}</span>
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="cg-card" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div className="spinner" />
          <span>Loading history...</span>
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={History}
          title="No Reports Found"
          description="You haven't saved any matching code analyses yet. Run an analysis to populate your history."
          action={
            <Link to="/analyze" className="btn btn-primary">
              <FileCode2 size={16} /> Analyze Code
            </Link>
          }
        />
      ) : (
        <div className="cg-card">
          <div className="table-wrap">
            <table className="cg-table">
              <thead>
                <tr>
                  <th>Compare</th>
                  <th>Filename</th>
                  <th>Language</th>
                  <th>Status</th>
                  <th>Total Issues</th>
                  <th>Severity Summary</th>
                  <th>Analyzed On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((rep) => (
                  <tr key={rep.analysis_id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(rep.analysis_id)}
                        onChange={() => toggleCompareId(rep.analysis_id)}
                        aria-label={`Select ${rep.filename} for comparison`}
                      />
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem" }}>
                      {rep.filename}
                    </td>
                    <td>{rep.language}</td>
                    <td>
                      <StatusBadge status={rep.status} />
                    </td>
                    <td style={{ fontWeight: 700 }}>{rep.total_issues}</td>
                    <td>
                      <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                        {rep.severity_summary.critical > 0 && (
                          <SeverityBadge severity={`C:${rep.severity_summary.critical}`} />
                        )}
                        {rep.severity_summary.high > 0 && (
                          <span className="badge badge-high">H:{rep.severity_summary.high}</span>
                        )}
                        {rep.severity_summary.medium > 0 && (
                          <span className="badge badge-medium">M:{rep.severity_summary.medium}</span>
                        )}
                        {rep.severity_summary.low > 0 && (
                          <span className="badge badge-low">L:{rep.severity_summary.low}</span>
                        )}
                        {rep.total_issues === 0 && <span className="badge badge-low">CLEAN</span>}
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                      {new Date(rep.created_at).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.45rem" }}>
                        <Link to={`/reports/${rep.analysis_id}`} className="btn btn-secondary btn-sm">
                          View
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(rep)}
                          aria-label={`Delete ${rep.filename}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div
            style={{
              marginTop: "1rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
            }}
          >
            <span>Showing {reports.length} of {count} reports</span>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!hasPrev}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!hasNext}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Analysis Report?"
        message={`This will permanently remove the report for "${deleteTarget?.filename}" and all associated findings from MySQL.`}
        confirmLabel="Delete Report"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {comparison && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 620 }}>
            <h3 style={{ margin: "0 0 0.75rem" }}>Report Comparison</h3>
            <div className="grid-2" style={{ marginBottom: "1rem" }}>
              <div className="cg-card" style={{ padding: "0.9rem" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>BASELINE</div>
                <div style={{ fontWeight: 700, fontFamily: "var(--font-mono)" }}>{comparison.left.filename}</div>
                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  {comparison.left.total_issues} total issues
                </div>
              </div>
              <div className="cg-card" style={{ padding: "0.9rem" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>TARGET</div>
                <div style={{ fontWeight: 700, fontFamily: "var(--font-mono)" }}>{comparison.right.filename}</div>
                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  {comparison.right.total_issues} total issues
                </div>
              </div>
            </div>
            <div className="grid-3" style={{ marginBottom: "1.25rem" }}>
              <div style={{ padding: "0.7rem", borderRadius: 8, background: "var(--sev-low-bg)" }}>
                <div style={{ fontSize: "0.75rem", color: "#86efac" }}>Resolved</div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800 }}>{comparison.delta.resolved_count}</div>
              </div>
              <div style={{ padding: "0.7rem", borderRadius: 8, background: "var(--sev-critical-bg)" }}>
                <div style={{ fontSize: "0.75rem", color: "#fca5a5" }}>New Issues</div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800 }}>{comparison.delta.new_count}</div>
              </div>
              <div style={{ padding: "0.7rem", borderRadius: 8, background: "var(--bg-secondary)" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Unchanged</div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800 }}>{comparison.delta.unchanged_count}</div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-primary" onClick={() => setComparison(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
