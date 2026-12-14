import { useState } from "react";
import { Plus, Trash2, ChevronDown, ChevronUp, Star } from "lucide-react";
import { defaultBankAccount } from "../data/defaults";

const EMPTY = () => ({ ...defaultBankAccount(), id: `bank-${crypto.randomUUID()}` });

function BankAccountForm({ account, onChange, onDelete, isDefault, onSetDefault, canDelete }) {
  const [open, setOpen] = useState(!account.bankName);

  const label = account.label || account.bankName || "Unnamed Account";

  return (
    <div style={{
      border: `1.5px solid ${isDefault ? "var(--accent)" : "var(--border)"}`,
      borderRadius: 12,
      background: isDefault ? "rgba(99,102,241,0.04)" : "var(--surface)",
      overflow: "hidden",
    }}>
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", cursor: "pointer" }}
        onClick={() => setOpen(o => !o)}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: "0.88rem", display: "flex", alignItems: "center", gap: 6 }}>
            {isDefault && <Star size={12} fill="var(--accent)" color="var(--accent)" />}
            {label}
          </div>
          {account.accountNumber && (
            <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginTop: 1 }}>
              A/C: {account.accountNumber}{account.bankName ? ` · ${account.bankName}` : ""}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {!isDefault && (
            <button type="button" title="Set as default"
              onClick={e => { e.stopPropagation(); onSetDefault(); }}
              style={{ fontSize: "0.7rem", padding: "3px 9px", borderRadius: 6, border: "1px solid var(--accent)", background: "transparent", color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>
              Set default
            </button>
          )}
          {canDelete && (
            <button type="button" title="Delete"
              onClick={e => { e.stopPropagation(); if (window.confirm("Delete this bank account?")) onDelete(); }}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#dc2626", padding: 4, display: "flex", alignItems: "center" }}>
              <Trash2 size={14} />
            </button>
          )}
          {open ? <ChevronUp size={15} color="var(--muted)" /> : <ChevronDown size={15} color="var(--muted)" />}
        </div>
      </div>

      {/* Fields */}
      {open && (
        <div style={{ padding: "0 14px 14px", borderTop: "1px solid var(--border)" }}>
          <div className="field-grid" style={{ marginTop: 12 }}>
            <label className="field field-span-2">
              <span>Account Label (for your reference)</span>
              <input value={account.label || ""} placeholder="e.g. HDFC Current A/c"
                onChange={e => onChange("label", e.target.value)} />
            </label>
            <label className="field">
              <span>Beneficiary Name</span>
              <input value={account.beneficiary || ""} placeholder="e.g. MaMo TechnoLabs LLP"
                onChange={e => onChange("beneficiary", e.target.value)} />
            </label>
            <label className="field">
              <span>Bank Name</span>
              <input value={account.bankName || ""} placeholder="e.g. HDFC Bank"
                onChange={e => onChange("bankName", e.target.value)} />
            </label>
            <label className="field">
              <span>Account No.</span>
              <input value={account.accountNumber || ""} placeholder="e.g. 085305003171"
                onChange={e => onChange("accountNumber", e.target.value)} />
            </label>
            <label className="field">
              <span>IFSC</span>
              <input value={account.ifsc || ""} placeholder="e.g. HDFC0001234"
                onChange={e => onChange("ifsc", e.target.value)} />
            </label>
            <label className="field">
              <span>Branch</span>
              <input value={account.branch || ""} placeholder="e.g. Manjalpur"
                onChange={e => onChange("branch", e.target.value)} />
            </label>
            <label className="field field-span-2">
              <span>Bank Address</span>
              <input value={account.bankAddress || ""} placeholder="e.g. 123 Main Street, Manjalpur"
                onChange={e => onChange("bankAddress", e.target.value)} />
            </label>
            <label className="field">
              <span>Pincode</span>
              <input value={account.pincode || ""} placeholder="e.g. 390011" maxLength={10}
                onChange={e => onChange("pincode", e.target.value)} />
            </label>
            <label className="field">
              <span>SWIFT / BIC Code</span>
              <input value={account.swiftCode || ""} placeholder="e.g. HDFCINBB"
                onChange={e => onChange("swiftCode", e.target.value)} />
            </label>
            <label className="field">
              <span>City</span>
              <input value={account.city || ""} onChange={e => onChange("city", e.target.value)} />
            </label>
            <label className="field">
              <span>State</span>
              <input value={account.state || ""} onChange={e => onChange("state", e.target.value)} />
            </label>
            <label className="field">
              <span>Country</span>
              <input value={account.country || "India"} onChange={e => onChange("country", e.target.value)} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BankAccountsCard({ bankAccounts = [], onBankAccountsChange, onSave }) {
  const [saveMsg, setSaveMsg] = useState("");

  function handleChange(id, field, value) {
    onBankAccountsChange(bankAccounts.map(a => a.id === id ? { ...a, [field]: value } : a));
  }

  function handleAdd() {
    const newAcc = EMPTY();
    if (bankAccounts.length === 0) newAcc.isDefault = true;
    onBankAccountsChange([...bankAccounts, newAcc]);
  }

  function handleDelete(id) {
    const remaining = bankAccounts.filter(a => a.id !== id);
    if (remaining.length > 0 && !remaining.some(a => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    onBankAccountsChange(remaining);
  }

  function handleSetDefault(id) {
    onBankAccountsChange(bankAccounts.map(a => ({ ...a, isDefault: a.id === id })));
  }

  async function handleSave() {
    try {
      await onSave(bankAccounts);
      setSaveMsg("Bank accounts saved.");
    } catch {
      setSaveMsg("Failed to save.");
    } finally {
      setTimeout(() => setSaveMsg(""), 3000);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Bank Accounts</p>
          <h2>Manage bank accounts</h2>
        </div>
        <button className="ghost-button" type="button" onClick={handleAdd}
          style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Plus size={14} /> Add Account
        </button>
      </div>

      {bankAccounts.length === 0 && (
        <div style={{ textAlign: "center", padding: "28px 0", color: "var(--muted)", fontSize: "0.85rem" }}>
          No bank accounts yet. Click "Add Account" to create one.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {bankAccounts.map(acc => (
          <BankAccountForm
            key={acc.id}
            account={acc}
            isDefault={!!acc.isDefault}
            canDelete={bankAccounts.length > 1}
            onChange={(field, value) => handleChange(acc.id, field, value)}
            onDelete={() => handleDelete(acc.id)}
            onSetDefault={() => handleSetDefault(acc.id)}
          />
        ))}
      </div>

      {bankAccounts.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16, justifyContent: "flex-end" }}>
          {saveMsg && (
            <span style={{ fontSize: "0.82rem", color: saveMsg.startsWith("Failed") ? "#dc2626" : "#16a34a", fontWeight: 500 }}>
              {saveMsg}
            </span>
          )}
          <button className="primary-button" type="button" onClick={handleSave}>
            Save Bank Accounts
          </button>
        </div>
      )}
    </section>
  );
}
