export default function TemplatePlaceholder({ name }) {
  return (
    <div style={{
      width: "100%", minHeight: 400, display: "flex",
      alignItems: "center", justifyContent: "center",
      border: "2px dashed #ccc", borderRadius: 8,
      background: "#fafafa", color: "#555",
      fontSize: 22, fontWeight: 600,
    }}>
      {name}
    </div>
  );
}
