import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, LogIn } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authApi, extractErrorMessage } from "../services/api";

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || "/dashboard";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetStep, setResetStep] = useState("request"); // request | confirm
  const [resetTokenData, setResetTokenData] = useState({ uid: "", token: "", new_password: "", confirm_new_password: "" });
  const [resetMsg, setResetMsg] = useState("");
  const [resetErr, setResetErr] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password) {
      setError("Please enter your email/username and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(identifier.trim(), password, remember);
      addToast("Signed in successfully.", "success");
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    setResetErr("");
    setResetMsg("");
    setResetBusy(true);
    try {
      const res = await authApi.forgotPassword(resetEmail.trim());
      setResetMsg(res.data.message);
      if (res.data.dev_reset_token) {
        setResetTokenData((prev) => ({
          ...prev,
          uid: res.data.dev_reset_token.uid,
          token: res.data.dev_reset_token.token,
        }));
      }
      setResetStep("confirm");
    } catch (err) {
      setResetErr(extractErrorMessage(err, "Could not request password reset."));
    } finally {
      setResetBusy(false);
    }
  };

  const handleForgotConfirm = async (e) => {
    e.preventDefault();
    setResetErr("");
    setResetBusy(true);
    try {
      const res = await authApi.resetPassword(resetTokenData);
      addToast(res.data.message, "success");
      setForgotOpen(false);
      setResetStep("request");
    } catch (err) {
      setResetErr(extractErrorMessage(err, "Failed to reset password."));
    } finally {
      setResetBusy(false);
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
          "radial-gradient(circle at 80% 18%, rgba(56, 189, 248, 0.14), transparent 45%)",
      }}
    >
      <div className="cg-card" style={{ width: "100%", maxWidth: 430 }}>
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <Link to="/">
            <BrandLogo />
          </Link>
          <h2 style={{ margin: "1rem 0 0.25rem", fontSize: "1.45rem" }}>Welcome back</h2>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Sign in with your email or username
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-identifier">
              Email or Username
            </label>
            <input
              id="login-identifier"
              type="text"
              className="form-control"
              placeholder="alex@example.com or alex_dev"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <div className="input-with-icon">
              <input
                id="login-password"
                type={showPw ? "text" : "password"}
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.15rem",
              fontSize: "0.86rem",
            }}
          >
            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", color: "var(--text-secondary)" }}>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotOpen(true);
                setResetStep("request");
                setResetErr("");
                setResetMsg("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent-cyan)",
                cursor: "pointer",
                padding: 0,
                fontSize: "0.86rem",
              }}
            >
              Forgot password?
            </button>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
            <LogIn size={17} />
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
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
          New to CodeGuard AI? <Link to="/register">Create an account</Link>
        </div>
      </div>

      {forgotOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
              <KeyRound size={20} color="#38bdf8" />
              <h3 style={{ margin: 0 }}>Reset Password</h3>
            </div>
            {resetErr && <div className="alert alert-error">{resetErr}</div>}
            {resetMsg && <div className="alert alert-info">{resetMsg}</div>}

            {resetStep === "request" ? (
              <form onSubmit={handleForgotRequest}>
                <div className="form-group">
                  <label className="form-label">Registered Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="you@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setForgotOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={resetBusy}>
                    {resetBusy ? "Generating..." : "Send Reset Token"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleForgotConfirm}>
                <div className="form-group">
                  <label className="form-label">Reset UID</label>
                  <input
                    type="text"
                    className="form-control"
                    value={resetTokenData.uid}
                    onChange={(e) => setResetTokenData((p) => ({ ...p, uid: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reset Token</label>
                  <input
                    type="text"
                    className="form-control"
                    value={resetTokenData.token}
                    onChange={(e) => setResetTokenData((p) => ({ ...p, token: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={resetTokenData.new_password}
                    onChange={(e) => setResetTokenData((p) => ({ ...p, new_password: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={resetTokenData.confirm_new_password}
                    onChange={(e) =>
                      setResetTokenData((p) => ({ ...p, confirm_new_password: e.target.value }))
                    }
                    required
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setForgotOpen(false)}>
                    Close
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={resetBusy}>
                    {resetBusy ? "Updating..." : "Reset Password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
