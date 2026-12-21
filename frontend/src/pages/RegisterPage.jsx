import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../services/api";

function getPasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: "Weak", color: "#ef4444", width: "25%" };
  if (score === 2) return { label: "Fair", color: "#eab308", width: "50%" };
  if (score === 3) return { label: "Good", color: "#38bdf8", width: "75%" };
  return { label: "Strong", color: "#22c55e", width: "100%" };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    username: "",
    password: "",
    confirm_password: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.full_name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      addToast("Account created! Welcome to CodeGuard AI.", "success");
      navigate("/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed. Please check your inputs."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
        background:
          "radial-gradient(circle at 20% 20%, rgba(59, 130, 246, 0.14), transparent 45%)",
      }}
    >
      <div className="cg-card" style={{ width: "100%", maxWidth: 460 }}>
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <Link to="/">
            <BrandLogo />
          </Link>
          <h2 style={{ margin: "1rem 0 0.25rem", fontSize: "1.45rem" }}>Create your account</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Start analyzing Python, JavaScript, Java, C, and C++ code securely
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-fullname">
              Full Name
            </label>
            <input
              id="reg-fullname"
              name="full_name"
              type="text"
              className="form-control"
              placeholder="Alex Mercer"
              value={form.full_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className="form-control"
              placeholder="alex@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-username">
              Username
            </label>
            <input
              id="reg-username"
              name="username"
              type="text"
              className="form-control"
              placeholder="alex_dev"
              value={form.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password
            </label>
            <div className="input-with-icon">
              <input
                id="reg-password"
                name="password"
                type={showPw ? "text" : "password"}
                className="form-control"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="input-icon-btn"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {form.password && (
              <div style={{ marginTop: "0.35rem" }}>
                <div
                  style={{
                    height: 5,
                    borderRadius: 4,
                    background: "rgba(148, 163, 184, 0.2)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: strength.width,
                      background: strength.color,
                      transition: "width 0.2s",
                    }}
                  />
                </div>
                <span style={{ fontSize: "0.76rem", color: strength.color }}>
                  Strength: {strength.label} — use 8+ chars with uppercase, lowercase, numbers &amp; symbols
                </span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm-password">
              Confirm Password
            </label>
            <div className="input-with-icon">
              <input
                id="reg-confirm-password"
                name="confirm_password"
                type={showConfirmPw ? "text" : "password"}
                className="form-control"
                placeholder="Re-enter password"
                value={form.confirm_password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="input-icon-btn"
                onClick={() => setShowConfirmPw((v) => !v)}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "0.4rem" }}
            disabled={submitting}
          >
            <UserPlus size={17} />
            <span>{submitting ? "Creating Account..." : "Create Account"}</span>
          </button>
        </form>

        <div
          style={{
            marginTop: "1.25rem",
            textAlign: "center",
            fontSize: "0.88rem",
            color: "var(--text-secondary)",
          }}
        >
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
        <div
          style={{
            marginTop: "0.75rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.4rem",
            fontSize: "0.78rem",
            color: "var(--text-muted)",
          }}
        >
          <ShieldCheck size={14} /> Passwords are hashed securely in MySQL
        </div>
      </div>
    </div>
  );
}
