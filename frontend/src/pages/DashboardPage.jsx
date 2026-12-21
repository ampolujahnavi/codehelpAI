import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Bug,
  FileCode2,
  Info,
  ShieldAlert,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SeverityBadge, StatusBadge } from "../components/Badges";
import EmptyState from "../components/EmptyState";
import AppLayout from "../layouts/AppLayout";
import { dashboardApi, extractErrorMessage } from "../services/api";

const SEVERITY_COLORS = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#22c55e",
};

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await dashboardApi.summary();
        if (active) setSummary(res.data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, "Failed to load dashboard statistics."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const severityChartData = summary
    ? [
        { name: "Critical", count: summary.severity_summary.critical },
        { name: "High", count: summary.severity_summary.high },
        { name: "Medium", count: summary.severity_summary.medium },
        { name: "Low", count: summary.severity_summary.low },
      ]
    : [];

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Live MySQL statistics across your static-analysis reports"
    >
      {loading && (
        <div className="cg-card" style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div className="spinner" />
          <span>Loading database metrics...</span>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && summary && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
          {/* Primary Stat Cards */}
          <div className="grid-4">
            <div className="cg-card">
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)", fontSize: "0.84rem" }}>
                <span>Total Analyses</span>
                <Activity size={18} color="#38bdf8" />
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 800, marginTop: "0.35rem" }}>
                {summary.total_analyses}
              </div>
            </div>

            <div className="cg-card">
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)", fontSize: "0.84rem" }}>
                <span>Total Issues Detected</span>
                <Bug size={18} color="#818cf8" />
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 800, marginTop: "0.35rem" }}>
                {summary.total_issues}
              </div>
            </div>

            <div className="cg-card">
              <div style={{ display: "flex", justifyContent: "space-between", color: "#fca5a5", fontSize: "0.84rem" }}>
                <span>Critical Issues</span>
                <AlertOctagon size={18} color="#ef4444" />
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 800, marginTop: "0.35rem", color: "#fca5a5" }}>
                {summary.severity_summary.critical}
              </div>
            </div>

            <div className="cg-card">
              <div style={{ display: "flex", justifyContent: "space-between", color: "#fdba74", fontSize: "0.84rem" }}>
                <span>High Issues</span>
                <ShieldAlert size={18} color="#f97316" />
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 800, marginTop: "0.35rem", color: "#fdba74" }}>
                {summary.severity_summary.high}
              </div>
            </div>
          </div>

          {/* Secondary Severity Row */}
          <div className="grid-2">
            <div className="cg-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ color: "#fde047", fontSize: "0.85rem", fontWeight: 600 }}>Medium-Severity Issues</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{summary.severity_summary.medium}</div>
              </div>
              <AlertTriangle size={26} color="#eab308" />
            </div>

            <div className="cg-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ color: "#86efac", fontSize: "0.85rem", fontWeight: 600 }}>Low-Severity Issues</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{summary.severity_summary.low}</div>
              </div>
              <Info size={26} color="#22c55e" />
            </div>
          </div>

          {summary.total_analyses === 0 ? (
            <EmptyState
              icon={FileCode2}
              title="No Analyses Yet"
              description="Submit your first Python, JavaScript, Java, C, or C++ file to populate real charts and findings."
              action={
                <Link to="/analyze" className="btn btn-primary">
                  <FileCode2 size={16} /> Analyze Your First Code
                </Link>
              }
            />
          ) : (
            <>
              {/* Charts */}
              <div className="grid-2">
                <div className="cg-card">
                  <h3 style={{ margin: "0 0 1rem", fontSize: "1rem" }}>Issues by Severity</h3>
                  <div style={{ width: "100%", height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={severityChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0c1425",
                            border: "1px solid rgba(56,189,248,0.3)",
                            borderRadius: 8,
                          }}
                        />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {severityChartData.map((entry) => (
                            <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cg-card">
                  <h3 style={{ margin: "0 0 1rem", fontSize: "1rem" }}>Analyses by Language</h3>
                  <div style={{ width: "100%", height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={summary.language_breakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="language" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0c1425",
                            border: "1px solid rgba(56,189,248,0.3)",
                            borderRadius: 8,
                          }}
                        />
                        <Bar dataKey="analyses" name="Analyses" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="issues" name="Issues" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {summary.activity_over_time.length > 0 && (
                <div className="cg-card">
                  <h3 style={{ margin: "0 0 1rem", fontSize: "1rem" }}>Analysis Activity Over Time</h3>
                  <div style={{ width: "100%", height: 230 }}>
                    <ResponsiveContainer>
                      <AreaChart data={summary.activity_over_time}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0c1425",
                            border: "1px solid rgba(56,189,248,0.3)",
                            borderRadius: 8,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="analyses"
                          name="Analyses"
                          stroke="#3b82f6"
                          fill="rgba(59, 130, 246, 0.2)"
                        />
                        <Area
                          type="monotone"
                          dataKey="issues"
                          name="Issues"
                          stroke="#f97316"
                          fill="rgba(249, 115, 22, 0.16)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Latest Reports */}
              <div className="cg-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <h3 style={{ margin: 0, fontSize: "1.02rem" }}>Latest Analysis Reports</h3>
                  <Link to="/history" style={{ fontSize: "0.86rem" }}>
                    View all history &rarr;
                  </Link>
                </div>
                <div className="table-wrap">
                  <table className="cg-table">
                    <thead>
                      <tr>
                        <th>File</th>
                        <th>Language</th>
                        <th>Status</th>
                        <th>Issues</th>
                        <th>Highest Severity</th>
                        <th>Date</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recent_reports.map((rep) => {
                        const topSev =
                          rep.severity_summary.critical > 0
                            ? "CRITICAL"
                            : rep.severity_summary.high > 0
                            ? "HIGH"
                            : rep.severity_summary.medium > 0
                            ? "MEDIUM"
                            : "LOW";
                        return (
                          <tr key={rep.analysis_id}>
                            <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.84rem" }}>
                              {rep.filename}
                            </td>
                            <td>{rep.language}</td>
                            <td>
                              <StatusBadge status={rep.status} />
                            </td>
                            <td style={{ fontWeight: 700 }}>{rep.total_issues}</td>
                            <td>
                              {rep.total_issues > 0 ? (
                                <SeverityBadge severity={topSev} />
                              ) : (
                                <span className="badge badge-low">CLEAN</span>
                              )}
                            </td>
                            <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                              {new Date(rep.created_at).toLocaleString()}
                            </td>
                            <td>
                              <Link to={`/reports/${rep.analysis_id}`} className="btn btn-secondary btn-sm">
                                Open
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </AppLayout>
  );
}
