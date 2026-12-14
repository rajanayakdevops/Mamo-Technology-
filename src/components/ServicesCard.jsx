import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

export default function ServicesCard({ services, onServicesChange }) {
  const [newName, setNewName] = useState("");
  const [newPrefix, setNewPrefix] = useState("");

  function addService() {
    const name = newName.trim();
    const prefix = newPrefix.trim().toUpperCase();
    if (!name || !prefix) return;
    if (services.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    onServicesChange([...services, { id: `svc-${Date.now()}`, name, prefix }]);
    setNewName("");
    setNewPrefix("");
  }

  function removeService(id) {
    onServicesChange(services.filter((s) => s.id !== id));
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Services</p>
          <h2>Invoice categories</h2>
        </div>
      </div>

      <p style={{ fontSize: "0.82rem", color: "var(--muted)", marginBottom: 16 }}>
        Each service gets its own invoice number prefix and auto-incrementing counter (e.g. SAAS → SS-001-2026/27).
      </p>

      {services.length > 0 && (
        <div className="table-responsive" style={{ marginBottom: 20 }}>
        <table className="invoice-list-table">
          <thead>
            <tr>
              <th>Service name</th>
              <th>Prefix</th>
              <th>Example</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {services.map((svc) => (
              <tr key={svc.id}>
                <td>{svc.name}</td>
                <td><span className="invoice-number-cell">{svc.prefix}</span></td>
                <td style={{ color: "var(--muted)", fontSize: "0.82rem" }}>{svc.prefix}-001-2026/27, {svc.prefix}-002-2026/27…</td>
                <td>
                  <button className="table-link table-link-danger" type="button" onClick={() => removeService(svc.id)}>
                    <Trash2 size={13} style={{ marginRight: 3 }} />Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}

      <div className="field-grid">
        <label className="field">
          <span>Service name</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. SAAS"
            onKeyDown={(e) => e.key === "Enter" && addService()}
          />
        </label>
        <label className="field">
          <span>Invoice prefix</span>
          <input
            value={newPrefix}
            onChange={(e) => setNewPrefix(e.target.value.toUpperCase())}
            placeholder="e.g. SS"
            maxLength={6}
            onKeyDown={(e) => e.key === "Enter" && addService()}
          />
        </label>
      </div>
      <button className="secondary-button" type="button" onClick={addService} style={{ marginTop: 12 }}>
        <Plus size={14} /> Add service
      </button>
    </section>
  );
}
