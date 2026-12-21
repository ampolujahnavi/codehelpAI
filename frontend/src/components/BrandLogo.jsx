import { ShieldCheck } from "lucide-react";

export default function BrandLogo({ size = 26 }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem", fontWeight: 800 }}>
      <span
        style={{
          width: size + 10,
          height: size + 10,
          borderRadius: 10,
          background: "linear-gradient(135deg, #3b82f6, #6366f1)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          boxShadow: "0 4px 14px rgba(59, 130, 246, 0.35)",
        }}
      >
        <ShieldCheck size={size - 4} />
      </span>
      <span style={{ fontSize: "1.12rem", letterSpacing: "-0.02em", color: "#f8fafc" }}>
        CodeGuard <span style={{ color: "#38bdf8" }}>AI</span>
      </span>
    </span>
  );
}
