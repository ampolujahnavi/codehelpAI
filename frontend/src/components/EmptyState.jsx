export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div
      className="cg-card"
      style={{
        textAlign: "center",
        padding: "3rem 1.5rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.75rem",
      }}
    >
      {Icon && (
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 14,
            background: "rgba(56, 189, 248, 0.1)",
            color: "var(--accent-cyan)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={26} />
        </div>
      )}
      <h3 style={{ margin: 0, fontSize: "1.12rem" }}>{title}</h3>
      <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 460, fontSize: "0.92rem" }}>
        {description}
      </p>
      {action && <div style={{ marginTop: "0.5rem" }}>{action}</div>}
    </div>
  );
}
