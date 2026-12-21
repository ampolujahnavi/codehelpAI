import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FileCode2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle2,
  X,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/analyze", label: "Analyze Code", icon: FileCode2 },
  { to: "/history", label: "Analysis History", icon: History },
  { to: "/profile", label: "Profile & Settings", icon: UserCircle2 },
];

export default function AppLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <NavLink to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo />
          </NavLink>
          <button
            type="button"
            className="btn btn-secondary btn-sm mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "1rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <div style={{ fontSize: "0.84rem" }}>
            <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{user?.full_name}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>@{user?.username}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-secondary btn-sm"
            style={{ width: "100%", justifyContent: "flex-start" }}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.08rem", fontWeight: 700 }}>{title}</h1>
              {subtitle && (
                <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <NavLink to="/analyze" className="btn btn-primary btn-sm">
            <FileCode2 size={15} />
            <span>New Analysis</span>
          </NavLink>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
