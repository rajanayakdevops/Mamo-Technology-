// ─────────────────────────────────────────────
// api.js — All Supabase database operations
// Covers: invoices, company profile, services, email templates
// All data-bearing operations are scoped by company_id where applicable.
// ─────────────────────────────────────────────
import { supabase } from "./supabaseClient";

// ── Session cache ─────────────────────────────
// On page load, every fetch() was calling getSession() independently.
// This caches the userId for the lifetime of the page so parallel fetches
// share a single session resolution instead of making 7+ separate calls.
let _cachedUserId = null;
let _sessionPromise = null;

async function getUserId() {
  if (_cachedUserId) return _cachedUserId;
  // Deduplicate concurrent calls — only one getSession() in flight at a time
  if (!_sessionPromise) {
    _sessionPromise = supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        _sessionPromise = null;
        if (!session) throw new Error("Not authenticated");
        _cachedUserId = session.user.id;
        return _cachedUserId;
      })
      .catch((err) => {
        _sessionPromise = null;
        throw err;
      });
  }
  return _sessionPromise;
}

/** Call this on logout to clear the cached userId. */
export function clearUserIdCache() {
  _cachedUserId = null;
  _sessionPromise = null;
}

/** Prime the cache from an already-resolved session (avoids a redundant getSession() call). */
export function primeUserIdCache(userId) {
  if (userId) _cachedUserId = userId;
}

// ════════════════════════════════════════════
// COMPANY PROFILE (legacy single — kept for migration fallback)
// ════════════════════════════════════════════

/** Fetch the company profile for the current user. Returns null if not set. */
export async function fetchCompanyProfile() {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("company_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data?.profile_data ?? null;
}

/** Save (upsert) the company profile for the current user. */
export async function saveCompanyProfile(profileData) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("company_profiles")
    .upsert(
      { user_id: userId, profile_data: profileData },
      { onConflict: "user_id" },
    );

  if (error) throw new Error(error.message);
}

// ════════════════════════════════════════════
// COMPANY PROFILES (multi-profile list)
// ════════════════════════════════════════════

/**
 * Fetch all company profiles for the current user.
 * Returns array of { id, profile_data } objects.
 */
export async function fetchAllCompanyProfiles() {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("user_settings")
    .select("value")
    .eq("user_id", userId)
    .eq("key", "company_profiles_list")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data?.value ?? null;
}

/**
 * Save the full array of company profiles for the current user.
 * Each item: { id: string, profile_data: {...} }
 */
export async function saveAllCompanyProfiles(profilesList) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("user_settings")
    .upsert(
      { user_id: userId, key: "company_profiles_list", value: profilesList },
      { onConflict: "user_id,key" },
    );
  if (error) throw new Error(error.message);
}

// ════════════════════════════════════════════
// INVOICES  (company-scoped)
// ════════════════════════════════════════════

/** Fetch all invoices for the current user, optionally scoped to a company.
 *  Includes rows where company_id IS NULL (pre-migration data) so existing data is never hidden. */
/**
 * Company scoping for company-owned rows.
 * includeLegacy=true (default, existing behaviour): also return rows with company_id IS NULL
 * (pre-migration data). Non-India companies pass false so they never receive legacy rows
 * — see src/country/companyScope.js.
 */
function scopeToCompany(query, companyId, includeLegacy = true) {
  if (!companyId) return query;
  return includeLegacy
    ? query.or(`company_id.eq.${companyId},company_id.is.null`)
    : query.eq("company_id", companyId);
}

export async function fetchInvoices(
  companyId = null,
  { includeLegacy = true } = {},
) {
  const userId = await getUserId();
  let query = supabase
    .from("invoices")
    .select("*")
    .eq("user_id", userId)
    .order("saved_at", { ascending: false });

  // Include rows that belong to this company OR (India/legacy only) have no company assigned yet
  query = scopeToCompany(query, companyId, includeLegacy);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map((row) => ({
    ...row.invoice_data,
    _rowId: row.id,
    financial_year_id:
      row.financial_year_id ?? row.invoice_data?.financial_year_id ?? null,
  }));
}

/** Save (upsert) a single invoice. Attaches company_id and financial_year_id when provided. */
export async function saveInvoice(invoice, companyId = null) {
  const userId = await getUserId();
  const row = {
    user_id: userId,
    invoice_id: invoice.id,
    invoice_data: invoice,
    saved_at: invoice.savedAt || new Date().toISOString(),
  };
  if (companyId) row.company_id = companyId;
  if (invoice.financial_year_id)
    row.financial_year_id = invoice.financial_year_id;

  const { error } = await supabase
    .from("invoices")
    .upsert(row, { onConflict: "invoice_id" });

  if (error) throw new Error(error.message);
}

/** Delete a single invoice by its invoice id. */
export async function deleteInvoice(invoiceId) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("invoices")
    .delete()
    .eq("user_id", userId)
    .eq("invoice_id", invoiceId);

  if (error) throw new Error(error.message);
}

// ════════════════════════════════════════════
// SERVICES (company-scoped — stored in profile_data)
// ════════════════════════════════════════════

/** Fetch services for a specific company profile. */
export async function fetchServices(companyId) {
  if (!companyId) return [];
  const profiles = await fetchAllCompanyProfiles();
  const profile = (profiles || []).find((p) => p.id === companyId);
  return profile?.profile_data?.services ?? [];
}

/** Save services for a specific company profile. */
export async function saveServices(services, companyId) {
  if (!companyId) throw new Error("companyId required");
  const profiles = await fetchAllCompanyProfiles();
  const updated = (profiles || []).map((p) =>
    p.id === companyId
      ? { ...p, profile_data: { ...p.profile_data, services } }
      : p,
  );
  await saveAllCompanyProfiles(updated);
}

// ════════════════════════════════════════════
// EMAIL TEMPLATES (company-scoped — stored in profile_data)
// ════════════════════════════════════════════

/** Fetch email templates for a specific company profile. */
export async function fetchEmailTemplates(companyId) {
  if (!companyId) return [];
  const profiles = await fetchAllCompanyProfiles();
  const profile = (profiles || []).find((p) => p.id === companyId);
  return profile?.profile_data?.emailTemplates ?? [];
}

/** Save email templates for a specific company profile. */
export async function saveEmailTemplates(templates, companyId) {
  if (!companyId) throw new Error("companyId required");
  const profiles = await fetchAllCompanyProfiles();
  const updated = (profiles || []).map((p) =>
    p.id === companyId
      ? { ...p, profile_data: { ...p.profile_data, emailTemplates: templates } }
      : p,
  );
  await saveAllCompanyProfiles(updated);
}

// ════════════════════════════════════════════
// BANK ACCOUNTS (company-scoped — stored in profile_data)
// ════════════════════════════════════════════

/** Fetch bank accounts for a specific company profile. */
export async function fetchBankAccounts(companyId) {
  if (!companyId) return [];
  const profiles = await fetchAllCompanyProfiles();
  const profile = (profiles || []).find((p) => p.id === companyId);
  return profile?.profile_data?.bankAccounts ?? [];
}

/** Save bank accounts for a specific company profile. */
export async function saveBankAccounts(accounts, companyId) {
  if (!companyId) throw new Error("companyId required");
  const profiles = await fetchAllCompanyProfiles();
  const updated = (profiles || []).map((p) =>
    p.id === companyId
      ? { ...p, profile_data: { ...p.profile_data, bankAccounts: accounts } }
      : p,
  );
  await saveAllCompanyProfiles(updated);
}

/**
 * Fetch services, emailTemplates, and bankAccounts for a company from an already-fetched profiles list.
 * Avoids a redundant fetchAllCompanyProfiles() call when the caller already has the list.
 */
export function extractCompanySettings(profiles, companyId) {
  if (!companyId || !profiles)
    return { services: [], emailTemplates: [], bankAccounts: [] };
  const profile = profiles.find((p) => p.id === companyId);
  return {
    services: profile?.profile_data?.services ?? [],
    emailTemplates: profile?.profile_data?.emailTemplates ?? [],
    bankAccounts: profile?.profile_data?.bankAccounts ?? [],
  };
}

/**
 * Fetch services, emailTemplates, and bankAccounts for a company in ONE profile fetch.
 * Used by loadCompanyData to avoid 3 redundant fetchAllCompanyProfiles() calls.
 */
export async function fetchCompanySettings(companyId) {
  if (!companyId) return { services: [], emailTemplates: [], bankAccounts: [] };
  const profiles = await fetchAllCompanyProfiles();
  const profile = (profiles || []).find((p) => p.id === companyId);
  return {
    services: profile?.profile_data?.services ?? [],
    emailTemplates: profile?.profile_data?.emailTemplates ?? [],
    bankAccounts: profile?.profile_data?.bankAccounts ?? [],
  };
}

// ════════════════════════════════════════════
// ONE-TIME MIGRATION: move global services/templates/bankAccounts
// into the first company profile's profile_data.
// Uses a localStorage flag to skip the 3 DB queries on every load after migration is done.
// ════════════════════════════════════════════
export async function migrateGlobalSettingsToFirstProfile() {
  // Fast path: already migrated — skip all DB queries
  try {
    if (localStorage.getItem("migration_v1_done") === "1") return;
  } catch {}

  const userId = await getUserId();

  // Read all three old global keys in parallel
  const [svcsRow, tmplRow, bankRow] = await Promise.all([
    supabase
      .from("user_settings")
      .select("value")
      .eq("user_id", userId)
      .eq("key", "services")
      .maybeSingle(),
    supabase
      .from("user_settings")
      .select("value")
      .eq("user_id", userId)
      .eq("key", "email_templates")
      .maybeSingle(),
    supabase
      .from("user_settings")
      .select("value")
      .eq("user_id", userId)
      .eq("key", "bank_accounts")
      .maybeSingle(),
  ]);

  const oldServices = svcsRow.data?.value;
  const oldTemplates = tmplRow.data?.value;
  const oldBankAccts = bankRow.data?.value;

  // Nothing to migrate — mark done and return
  const hasOldData =
    oldServices?.length > 0 ||
    oldTemplates?.length > 0 ||
    oldBankAccts?.length > 0;
  if (!hasOldData) {
    try {
      localStorage.setItem("migration_v1_done", "1");
    } catch {}
    return;
  }

  // Load current profiles
  const profiles = await fetchAllCompanyProfiles();
  if (!profiles || profiles.length === 0) {
    try {
      localStorage.setItem("migration_v1_done", "1");
    } catch {}
    return;
  }

  // Merge into the first profile only if it doesn't already have the data
  const first = profiles[0];
  const alreadyMigrated =
    first.profile_data?.services?.length > 0 ||
    first.profile_data?.emailTemplates?.length > 0 ||
    first.profile_data?.bankAccounts?.length > 0;

  if (alreadyMigrated) {
    await cleanupOldGlobalKeys(userId);
    try {
      localStorage.setItem("migration_v1_done", "1");
    } catch {}
    return;
  }

  // Merge old data into first profile
  const merged = profiles.map((p, i) => {
    if (i !== 0) return p;
    return {
      ...p,
      profile_data: {
        ...p.profile_data,
        ...(oldServices?.length > 0 ? { services: oldServices } : {}),
        ...(oldTemplates?.length > 0 ? { emailTemplates: oldTemplates } : {}),
        ...(oldBankAccts?.length > 0 ? { bankAccounts: oldBankAccts } : {}),
      },
    };
  });

  await saveAllCompanyProfiles(merged);
  await cleanupOldGlobalKeys(userId);
  try {
    localStorage.setItem("migration_v1_done", "1");
  } catch {}
}

async function cleanupOldGlobalKeys(userId) {
  // Delete the old global keys so they don't interfere on future loads
  await Promise.all([
    supabase
      .from("user_settings")
      .delete()
      .eq("user_id", userId)
      .eq("key", "services"),
    supabase
      .from("user_settings")
      .delete()
      .eq("user_id", userId)
      .eq("key", "email_templates"),
    supabase
      .from("user_settings")
      .delete()
      .eq("user_id", userId)
      .eq("key", "bank_accounts"),
  ]);
}

// ════════════════════════════════════════════
// INVOICE SHARE (temporary public PDF link)
// ════════════════════════════════════════════

/**
 * Uploads a PDF blob to Supabase Storage and returns a signed URL
 * valid for 1 hour. Bucket: "invoice-shares" (must be created in Supabase dashboard).
 */
export async function uploadInvoiceForShare(blob, invoiceNumber) {
  const userId = await getUserId();
  const fileName = `${userId}/${invoiceNumber}-${Date.now()}.pdf`;

  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some((b) => b.name === "invoice-shares");
  if (!exists) {
    await supabase.storage.createBucket("invoice-shares", { public: false });
  }

  const { error: uploadError } = await supabase.storage
    .from("invoice-shares")
    .upload(fileName, blob, { contentType: "application/pdf", upsert: true });

  if (uploadError) throw new Error(uploadError.message);

  const { data, error: urlError } = await supabase.storage
    .from("invoice-shares")
    .createSignedUrl(fileName, 3600);

  if (urlError) throw new Error(urlError.message);
  return data.signedUrl;
}

// ════════════════════════════════════════════
// CUSTOMERS  (company-scoped)
// ════════════════════════════════════════════

/** Fetch all customers for the current user, optionally scoped to a company.
 *  Includes rows where company_id IS NULL (pre-migration data) so existing data is never hidden. */
export async function fetchCustomers(
  companyId = null,
  { includeLegacy = true } = {},
) {
  const userId = await getUserId();
  let query = supabase
    .from("customers")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  query = scopeToCompany(query, companyId, includeLegacy);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

/** Create a new customer. Attaches company_id when provided. */
export async function createCustomer(customerData, companyId = null) {
  const userId = await getUserId();
  const row = { user_id: userId, ...customerData };
  if (companyId) row.company_id = companyId;

  const { data, error } = await supabase
    .from("customers")
    .insert(row)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/** Update an existing customer by id. */
export async function updateCustomer(id, customerData) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("customers")
    .update({ ...customerData, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/** Delete a customer by id. */
export async function deleteCustomer(id) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("customers")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

// ════════════════════════════════════════════
// PROJECTS  (company-scoped)
// ════════════════════════════════════════════

/**
 * Fetch all projects for the current user, optionally scoped to a company.
 * Returns array of project_data objects with _rowId attached.
 */
export async function fetchProjects(
  companyId = null,
  { includeLegacy = true } = {},
) {
  const userId = await getUserId();
  let query = supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  query = scopeToCompany(query, companyId, includeLegacy);

  const { data, error } = await query;
  // 404 means the table doesn't exist yet (migration not run) — return empty gracefully
  if (error) {
    if (
      error.code === "42P01" ||
      error.message?.includes("404") ||
      error.message?.includes("does not exist")
    ) {
      console.warn(
        "projects table not found — run migration_projects.sql in Supabase.",
      );
      return [];
    }
    throw new Error(error.message);
  }
  return (data || []).map((row) => ({
    ...row.project_data,
    _rowId: row.id,
    id: row.id,
  }));
}

/**
 * Save (upsert) a project. project.id is used as the primary key.
 */
export async function saveProject(project, companyId = null) {
  const userId = await getUserId();
  const row = {
    id: project.id,
    user_id: userId,
    project_data: project,
    updated_at: new Date().toISOString(),
  };
  if (companyId) row.company_id = companyId;

  const { error } = await supabase
    .from("projects")
    .upsert(row, { onConflict: "id" });

  if (error) {
    if (error.code === "42P01" || error.message?.includes("does not exist")) {
      console.warn(
        "projects table not found — run migration_projects.sql in Supabase.",
      );
      return;
    }
    throw new Error(error.message);
  }
}

/**
 * Delete a project by its id.
 */
export async function deleteProject(projectId) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("user_id", userId);

  if (error) {
    if (error.code === "42P01" || error.message?.includes("does not exist"))
      return;
    throw new Error(error.message);
  }
}
