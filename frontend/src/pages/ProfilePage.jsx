import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, Save, UserCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import AppLayout from "../layouts/AppLayout";
import { authApi, extractErrorMessage } from "../services/api";

export default function ProfilePage() {
  const { user, refreshProfile, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    username: user?.username || "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErr, setProfileErr] = useState("");

  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_new_password: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErr, setPwErr] = useState("");

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileErr("");
    setProfileSaving(true);
    try {
      await authApi.updateProfile(profileForm);
      await refreshProfile();
      addToast("Profile updated successfully.", "success");
    } catch (err) {
      setProfileErr(extractErrorMessage(err, "Unable to update profile."));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwErr("");
    if (pwForm.new_password !== pwForm.confirm_new_password) {
      setPwErr("New passwords do not match.");
      return;
    }
    setPwSaving(true);
    try {
      await authApi.changePassword(pwForm);
      setPwForm({ current_password: "", new_password: "", confirm_new_password: "" });
      addToast("Password changed successfully.", "success");
    } catch (err) {
      setPwErr(extractErrorMessage(err, "Unable to change password."));
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <AppLayout title="Profile & Settings" subtitle="Manage your account details and security settings">
      <div className="grid-2">
        {/* Profile Details */}
        <div className="cg-card">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
            <UserCircle2 size={20} color="#38bdf8" />
            <h3 style={{ margin: 0 }}>Account Information</h3>
          </div>

          {profileErr && <div className="alert alert-error">{profileErr}</div>}

          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-fullname">Full Name</label>
              <input
                id="prof-fullname"
                type="text"
                className="form-control"
                value={profileForm.full_name}
                onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-email">Email Address</label>
              <input
                id="prof-email"
                type="email"
                className="form-control"
                value={profileForm.email}
                onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-username">Username</label>
              <input
                id="prof-username"
                type="text"
                className="form-control"
                value={profileForm.username}
                onChange={(e) => setProfileForm((p) => ({ ...p, username: e.target.value }))}
                required
              />
            </div>

            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Member since: {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
            </div>

            <button type="submit" className="btn btn-primary" disabled={profileSaving}>
              <Save size={16} />
              <span>{profileSaving ? "Saving..." : "Save Profile Changes"}</span>
            </button>
          </form>
        </div>

        {/* Password & Session */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div className="cg-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
              <KeyRound size={20} color="#818cf8" />
              <h3 style={{ margin: 0 }}>Change Password</h3>
            </div>

            {pwErr && <div className="alert alert-error">{pwErr}</div>}

            <form onSubmit={handlePasswordChange}>
              <div className="form-group">
                <label className="form-label" htmlFor="cur-pw">Current Password</label>
                <input
                  id="cur-pw"
                  type="password"
                  className="form-control"
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-pw">New Password</label>
                <input
                  id="new-pw"
                  type="password"
                  className="form-control"
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="conf-new-pw">Confirm New Password</label>
                <input
                  id="conf-new-pw"
                  type="password"
                  className="form-control"
                  value={pwForm.confirm_new_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirm_new_password: e.target.value }))}
                  required
                />
              </div>

              <button type="submit" className="btn btn-secondary" disabled={pwSaving}>
                <KeyRound size={16} />
                <span>{pwSaving ? "Updating..." : "Update Password"}</span>
              </button>
            </form>
          </div>

          <div className="cg-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h4 style={{ margin: "0 0 0.2rem" }}>Session Control</h4>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                Revoke refresh token and sign out of this browser
              </p>
            </div>
            <button type="button" className="btn btn-danger" onClick={handleLogout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
