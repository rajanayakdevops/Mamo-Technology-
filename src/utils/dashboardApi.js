// ─────────────────────────────────────────────
// src/utils/dashboardApi.js
// Single API call to load all dashboard data
// ─────────────────────────────────────────────

import { supabase } from './supabaseClient';

/**
 * Detect the backend base URL.
 * - Production / same-origin:  ""           → /api/rest/v1/dashboard
 * - Dev client-only (port 5173): throws early so caller can skip
 * - Dev full-stack (port 4000): ""           → /api/rest/v1/dashboard
 */
function getBackendBase() {
  const { port, hostname, protocol } = window.location;

  // Vite-only dev server — backend is NOT available on this port
  if (hostname === 'localhost' && port === '5173') {
    throw new Error('FRONTEND_ONLY');
  }

  // Production or same-origin backend (port 4000 served via Express)
  return '';
}

/**
 * Core fetch — throws on any failure.
 */
export async function fetchDashboardData(companyId = null, financialYearId = null) {
  // Fast-fail when running Vite-only
  const base = getBackendBase(); // throws 'FRONTEND_ONLY' if on port 5173

  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) {
    throw new Error('User not authenticated');
  }

  const params = new URLSearchParams();
  if (financialYearId) params.set('financial_year_id', financialYearId);

  const url = `${base}/api/rest/v1/dashboard${params.toString() ? `?${params}` : ''}`;

  const headers = {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
    ...(companyId ? { 'x-company-id': companyId } : {}),
  };

  let response;
  try {
    response = await fetch(url, { method: 'GET', headers });
  } catch (networkErr) {
    throw new Error(`Cannot reach backend: ${networkErr.message}`);
  }

  // If we got HTML back the route doesn't exist
  const ct = response.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error(`Backend returned HTML instead of JSON (status ${response.status}). Route may not be mounted.`);
  }

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || `HTTP ${response.status}`);
  }

  return result.data;
}

/**
 * Safe wrapper — never throws, always returns a usable object.
 * When the backend is unavailable, returns empty shells so the
 * existing dashboard UI (which reads from props) continues to work.
 */
export async function getDashboardData(companyId = null, financialYearId = null) {
  try {
    return await fetchDashboardData(companyId, financialYearId);
  } catch (err) {
    if (err.message !== 'FRONTEND_ONLY') {
      // Only warn for real errors, not the expected port-check skip
      console.warn('[DashboardAPI] Fallback to prop data:', err.message);
    }
    // Return empty shells — DashboardPage will use its `drafts` / `creditNotes` props instead
    return null;
  }
}
