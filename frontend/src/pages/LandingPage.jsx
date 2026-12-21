import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  FileSearch,
  Lock,
  ShieldAlert,
  Sparkles,
  Terminal,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";

const LANGUAGES = [
  {
    name: "Python",
    extensions: ".py",
    tools: "Pylint + Bandit",
    focus: "PEP8 quality, bug patterns, OS command injection, pickle/eval risks",
  },
  {
    name: "JavaScript",
    extensions: ".js, .jsx",
    tools: "ESLint + Semgrep",
    focus: "AST standards, XSS sinks, dynamic eval, SQL string concatenation",
  },
  {
    name: "Java",
    extensions: ".java",
    tools: "Semgrep",
    focus: "SQL injection, unsafe deserialization, XXE, weak digests, empty catches",
  },
  {
    name: "C",
    extensions: ".c",
    tools: "Semgrep",
    focus: "Buffer overflows (gets/strcpy/sprintf), format strings, shell injection",
  },
  {
    name: "C++",
    extensions: ".cpp, .cc, .cxx",
    tools: "Semgrep",
    focus: "Unsafe C-string copies, format string flaws, command injection, namespace hygiene",
  },
];

const WORKFLOW_STEPS = [
  { step: "01", title: "Upload or Paste Code", desc: "Submit a file or paste source code directly in the editor." },
  { step: "02", title: "Detect & Validate", desc: "Extension detection, size caps, and binary/mismatch checks." },
  { step: "03", title: "Isolated Analysis", desc: "Route to Pylint, Bandit, ESLint, or Semgrep without executing code." },
  { step: "04", title: "Unified Report", desc: "Normalized severity, line numbers, fixes, and MySQL history." },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Top Navbar */}
      <header
        style={{
          borderBottom: "1px solid var(--border-subtle)",
          background: "rgba(6, 11, 22, 0.88)",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <div
          className="container"
          style={{
            height: 70,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <a href="#home">
            <BrandLogo />
          </a>

          <nav style={{ display: "flex", alignItems: "center", gap: "1.4rem", flexWrap: "wrap" }}>
            <a href="#home" style={{ color: "var(--text-secondary)", fontSize: "0.92rem", fontWeight: 500 }}>
              Home
            </a>
            <a href="#features" style={{ color: "var(--text-secondary)", fontSize: "0.92rem", fontWeight: 500 }}>
              Features
            </a>
            <a href="#languages" style={{ color: "var(--text-secondary)", fontSize: "0.92rem", fontWeight: 500 }}>
              Supported Languages
            </a>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Go to Dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" style={{ color: "var(--text-primary)", fontSize: "0.92rem", fontWeight: 600 }}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="home"
        style={{
          padding: "5rem 0 4rem",
          background:
            "radial-gradient(circle at 18% 10%, rgba(59, 130, 246, 0.16), transparent 45%), radial-gradient(circle at 82% 20%, rgba(56, 189, 248, 0.12), transparent 40%)",
        }}
      >
        <div className="container" style={{ textAlign: "center", maxWidth: 880 }}>
          <div className="badge badge-info" style={{ marginBottom: "1.25rem" }}>
            <ShieldAlert size={14} /> Static Analysis Without Code Execution
          </div>
          <h1
            style={{
              fontSize: "clamp(2.1rem, 4.5vw, 3.4rem)",
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              margin: "0 0 1.25rem",
            }}
          >
            Analyze Code. Detect Issues. Understand Risks.{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #60a5fa, #38bdf8)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Improve with Confidence.
            </span>
          </h1>
          <p
            style={{
              fontSize: "1.08rem",
              color: "var(--text-secondary)",
              maxWidth: 700,
              margin: "0 auto 2rem",
            }}
          >
            CodeGuard AI is a full-stack static code quality and vulnerability detection platform powered by
            industry-standard analyzers—Pylint, Bandit, ESLint, and Semgrep—with MySQL-backed report persistence,
            interactive dashboards, and optional beginner-friendly AI explanations.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
            <Link to={isAuthenticated ? "/analyze" : "/register"} className="btn btn-primary">
              Start Analyzing Code <ArrowRight size={17} />
            </Link>
            <Link to={isAuthenticated ? "/dashboard" : "/login"} className="btn btn-secondary">
              {isAuthenticated ? "Open Dashboard" : "Sign In to Workspace"}
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section style={{ padding: "3rem 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.75rem" }}>How CodeGuard AI Works</h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Deterministic static-analysis pipeline from submission to normalized report
            </p>
          </div>
          <div className="grid-4">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="cg-card cg-card-hover">
                <div style={{ color: "var(--accent-cyan)", fontWeight: 800, fontSize: "0.85rem", marginBottom: "0.4rem" }}>
                  STEP {item.step}
                </div>
                <h3 style={{ margin: "0 0 0.45rem", fontSize: "1.05rem" }}>{item.title}</h3>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.88rem" }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" style={{ padding: "3.5rem 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.75rem" }}>Platform Capabilities</h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Built for students, developers, teams, and security-conscious code reviewers
            </p>
          </div>

          <div className="grid-3">
            <div className="cg-card cg-card-hover">
              <Terminal size={22} color="#38bdf8" />
              <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.06rem" }}>Real Static Analyzers</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.89rem" }}>
                Runs genuine Pylint, Bandit, ESLint, and Semgrep engines and parses every tool&apos;s native JSON output
                without fabricated findings.
              </p>
            </div>
            <div className="cg-card cg-card-hover">
              <FileSearch size={22} color="#60a5fa" />
              <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.06rem" }}>Normalized Findings</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.89rem" }}>
                Unifies Critical, High, Medium, and Low severities, exact line numbers, rule IDs, and remediation notes
                with interactive filters and sorting.
              </p>
            </div>
            <div className="cg-card cg-card-hover">
              <Database size={22} color="#818cf8" />
              <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.06rem" }}>MySQL History &amp; Comparison</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.89rem" }}>
                Every report and finding is stored in MySQL so you can revisit past scans, compare revisions, export JSON,
                and track severity trends.
              </p>
            </div>
            <div className="cg-card cg-card-hover">
              <Lock size={22} color="#34d399" />
              <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.06rem" }}>Zero-Execution Isolation</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.89rem" }}>
                Uploaded code is treated strictly as untrusted text inside isolated temporary directories with timeouts
                and stripped secret variables.
              </p>
            </div>
            <div className="cg-card cg-card-hover">
              <Code2 size={22} color="#fbbf24" />
              <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.06rem" }}>Upload or Direct Paste</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.89rem" }}>
                Drag and drop source files with automatic extension detection or paste snippets directly with manual
                language selection.
              </p>
            </div>
            <div className="cg-card cg-card-hover">
              <Sparkles size={22} color="#c084fc" />
              <h3 style={{ margin: "0.75rem 0 0.4rem", fontSize: "1.06rem" }}>Optional AI Tutor</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.89rem" }}>
                Request simple-language explanations for any individual finding while keeping original analyzer output as
                the primary source of truth.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Languages */}
      <section id="languages" style={{ padding: "3.5rem 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.75rem" }}>Supported Languages &amp; Analyzers</h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Rule depth varies by language and analyzer; every report clearly shows which tools ran.
            </p>
          </div>
          <div className="cg-card">
            <div className="table-wrap">
              <table className="cg-table">
                <thead>
                  <tr>
                    <th>Language</th>
                    <th>Extensions</th>
                    <th>Static Analysis Tools</th>
                    <th>Primary Detection Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {LANGUAGES.map((lang) => (
                    <tr key={lang.name}>
                      <td style={{ fontWeight: 700 }}>{lang.name}</td>
                      <td>
                        <code style={{ fontFamily: "var(--font-mono)", color: "var(--accent-cyan)" }}>
                          {lang.extensions}
                        </code>
                      </td>
                      <td>
                        <span className="badge badge-info">{lang.tools}</span>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>{lang.focus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Security & Benefits */}
      <section style={{ padding: "3rem 0 4.5rem" }}>
        <div className="container">
          <div className="grid-2">
            <div className="cg-card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
                <Cpu size={20} color="#38bdf8" />
                <h3 style={{ margin: 0 }}>Security-First Architecture</h3>
              </div>
              <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--text-secondary)", display: "grid", gap: "0.5rem" }}>
                <li>Uploaded scripts, binaries, or build configs are never executed or compiled.</li>
                <li>Pinned analyzer configs prevent untrusted repository config hijacking.</li>
                <li>JWT-authenticated endpoints enforce strict per-user report ownership.</li>
                <li>Temporary analysis directories are wiped immediately after each scan.</li>
              </ul>
            </div>

            <div className="cg-card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
                <CheckCircle2 size={20} color="#34d399" />
                <h3 style={{ margin: 0 }}>Why Teams &amp; Students Use CodeGuard AI</h3>
              </div>
              <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--text-secondary)", display: "grid", gap: "0.5rem" }}>
                <li>Catch security flaws early before committing or deploying code.</li>
                <li>Learn secure coding practices through clear rule IDs and fix guidance.</li>
                <li>Track code quality improvements over time on a live MySQL dashboard.</li>
                <li>Consistent report structure across five major programming languages.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          marginTop: "auto",
          borderTop: "1px solid var(--border-subtle)",
          background: "var(--bg-secondary)",
          padding: "1.75rem 0",
        }}
      >
        <div
          className="container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            color: "var(--text-secondary)",
            fontSize: "0.86rem",
          }}
        >
          <BrandLogo size={20} />
          <span>CodeGuard AI — Intelligent Static Code Quality &amp; Bug Detection Platform</span>
        </div>
      </footer>
    </div>
  );
}
