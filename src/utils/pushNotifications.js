// ─────────────────────────────────────────────
// src/utils/pushNotifications.js
//
// Browser Push Notification utilities.
// Wraps the Web Notifications API with permission management,
// graceful degradation, and Smart Billing Desk–specific helpers.
// ─────────────────────────────────────────────

const APP_ICON  = "/assets/brs-logo.jpg";
const APP_BADGE = "/assets/brs-logo.jpg";
const APP_NAME  = "Smart Billing Desk";

// ── Permission ─────────────────────────────────────────────────────

/**
 * Returns true if the Notifications API is supported in this browser.
 */
export function isPushSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

/**
 * Returns the current permission state: "granted" | "denied" | "default"
 */
export function getPushPermission() {
  if (!isPushSupported()) return "denied";
  return Notification.permission;
}

/**
 * Request notification permission from the user.
 * @returns {Promise<boolean>} true if permission was granted
 */
export async function requestPushPermission() {
  if (!isPushSupported()) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied")  return false;

  try {
    const result = await Notification.requestPermission();
    return result === "granted";
  } catch {
    return false;
  }
}

// ── Core show helper ───────────────────────────────────────────────

/**
 * Show a browser notification.
 * Returns the Notification instance, or null if not permitted / supported.
 *
 * @param {object} opts
 * @param {string}   opts.title          - Notification title
 * @param {string}  [opts.body]          - Body text
 * @param {string}  [opts.tag]           - Dedup tag (same tag → replaces existing)
 * @param {number}  [opts.autoClose=5000]- Auto-close after ms (0 = never)
 * @param {string}  [opts.icon]          - Custom icon URL
 * @param {Function}[opts.onClick]       - Click handler
 * @param {*}       [opts.data]          - Arbitrary data attached to notification
 */
export function showPushNotification({
  title,
  body,
  tag,
  autoClose = 5000,
  icon = APP_ICON,
  onClick,
  data,
} = {}) {
  if (!isPushSupported() || Notification.permission !== "granted") return null;

  const notification = new Notification(title || APP_NAME, {
    body:   body   || "",
    icon,
    badge:  APP_BADGE,
    tag:    tag    || `sbd-${Date.now()}`,
    renotify: false,
    data,
  });

  notification.onclick = (e) => {
    e.preventDefault();
    window.focus();
    onClick?.(data);
    notification.close();
  };

  if (autoClose > 0) {
    setTimeout(() => notification.close(), autoClose);
  }

  return notification;
}

// ── Expense-specific helpers ───────────────────────────────────────

/**
 * Notify approvers/managers that a new expense was submitted.
 */
export function notifyExpenseSubmitted(expense, onClick) {
  return showPushNotification({
    title:  "New Expense Submitted",
    body:   `${expense.employee_name || "Someone"} submitted "${expense.title || expense.description}" — ₹${formatAmount(expense.amount)}`,
    tag:    `expense-new-${expense.id}`,
    onClick,
    data:   { expenseId: expense.id, type: "expense_submitted" },
  });
}

/**
 * Notify an employee that their expense was approved.
 */
export function notifyExpenseApproved(expense, onClick) {
  return showPushNotification({
    title:  "Expense Approved ✅",
    body:   `"${expense.title || expense.description}" (₹${formatAmount(expense.amount)}) has been approved`,
    tag:    `expense-approved-${expense.id}`,
    onClick,
    data:   { expenseId: expense.id, type: "expense_approved" },
  });
}

/**
 * Notify an employee that their expense was rejected.
 */
export function notifyExpenseRejected(expense, reason, onClick) {
  return showPushNotification({
    title:    "Expense Rejected ❌",
    body:     `"${expense.title || expense.description}" was rejected${reason ? `: ${reason}` : ""}`,
    tag:      `expense-rejected-${expense.id}`,
    autoClose: 8000,
    onClick,
    data:     { expenseId: expense.id, type: "expense_rejected" },
  });
}

/**
 * Notify a manager that an expense needs their approval.
 */
export function notifyApprovalRequired(expense, onClick) {
  return showPushNotification({
    title:  "Approval Required ⏳",
    body:   `${expense.employee_name || "Someone"}'s ₹${formatAmount(expense.amount)} expense awaits review`,
    tag:    `expense-approval-${expense.id}`,
    onClick,
    data:   { expenseId: expense.id, type: "approval_required" },
  });
}

/**
 * Notify when a budget category exceeds a threshold.
 */
export function notifyBudgetAlert(category, percentage, onClick) {
  const urgent = percentage >= 100;
  return showPushNotification({
    title:    urgent ? "Budget Exceeded 🚨" : "Budget Alert ⚠️",
    body:     `${category} has reached ${Math.round(percentage)}% of its budget`,
    tag:      `budget-alert-${category.toLowerCase().replace(/\s+/g, "-")}`,
    autoClose: urgent ? 10000 : 6000,
    onClick,
    data:     { category, percentage, type: "budget_alert" },
  });
}

/**
 * Notify when an expense is marked as paid.
 */
export function notifyExpensePaid(expense, onClick) {
  return showPushNotification({
    title:  "Payment Processed 💸",
    body:   `Reimbursement for "${expense.title || expense.description}" (₹${formatAmount(expense.amount)}) has been processed`,
    tag:    `expense-paid-${expense.id}`,
    onClick,
    data:   { expenseId: expense.id, type: "expense_paid" },
  });
}

// ── Permission prompt utility ──────────────────────────────────────

/**
 * Shows a non-intrusive prompt in the UI, then requests permission.
 * Call this after a user action (not on page load) to avoid browser blocking.
 *
 * @param {Function} onGranted - Called if permission is granted
 * @param {Function} onDenied  - Called if permission is denied
 */
export async function promptForPushPermission(onGranted, onDenied) {
  const granted = await requestPushPermission();
  if (granted) {
    onGranted?.();
    // Show a welcome notification to confirm it's working
    showPushNotification({
      title: "Notifications Enabled ✅",
      body:  "You'll now receive real-time updates for expenses and approvals",
      tag:   "sbd-welcome",
    });
  } else {
    onDenied?.();
  }
  return granted;
}

// ── Internal ───────────────────────────────────────────────────────

function formatAmount(amount) {
  const n = parseFloat(amount || 0);
  return isNaN(n) ? "0" : n.toLocaleString("en-IN");
}
