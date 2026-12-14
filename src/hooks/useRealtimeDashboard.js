// ─────────────────────────────────────────────
// src/hooks/useRealtimeDashboard.js
//
// Subscribes to Supabase real-time Postgres changes on the
// `expenses` table and triggers a dashboard refresh whenever
// an expense is created, updated, or deleted for the active company.
//
// Usage:
//   const { liveExpenseStats, lastExpenseEvent } = useRealtimeDashboard(companyId, onRefresh);
// ─────────────────────────────────────────────
import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "../utils/supabaseClient";

/**
 * @param {string|null} companyId   - The active company ID (skip if null)
 * @param {Function}    onRefresh   - Callback fired when a relevant change lands
 * @returns {{ liveExpenseStats, lastExpenseEvent, isConnected }}
 */
export function useRealtimeDashboard(companyId, onRefresh) {
  const [isConnected,      setIsConnected]      = useState(false);
  const [lastExpenseEvent, setLastExpenseEvent] = useState(null);
  const [liveExpenseStats, setLiveExpenseStats] = useState({
    recentSubmissions: 0,
    pendingApprovals:  0,
    recentlyApproved:  0,
    sessionChanges:    0,
  });

  const channelRef      = useRef(null);
  const statsRef        = useRef(liveExpenseStats);
  const onRefreshRef    = useRef(onRefresh);
  const debounceTimer   = useRef(null);

  // Keep refs in sync so closures stay current without re-subscribing
  useEffect(() => { statsRef.current     = liveExpenseStats; }, [liveExpenseStats]);
  useEffect(() => { onRefreshRef.current = onRefresh;        }, [onRefresh]);

  const debounceRefresh = useCallback(() => {
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      onRefreshRef.current?.();
    }, 800); // batch rapid changes
  }, []);

  const handleExpenseChange = useCallback((payload) => {
    const { eventType, new: rec, old: old_ } = payload;

    // Build a human-readable event summary
    const event = {
      type:      eventType,
      timestamp: new Date(),
      record:    rec || old_,
      status:    rec?.status || old_?.status,
      amount:    rec?.amount || old_?.amount,
      title:     rec?.title  || old_?.title || rec?.description || old_?.description,
    };
    setLastExpenseEvent(event);

    // Update in-session counters (non-critical, resets on unmount)
    setLiveExpenseStats(prev => {
      const next = { ...prev, sessionChanges: prev.sessionChanges + 1 };

      if (eventType === "INSERT" && rec?.status === "Submitted") {
        next.recentSubmissions = prev.recentSubmissions + 1;
        next.pendingApprovals  = prev.pendingApprovals  + 1;
      }
      if (eventType === "UPDATE") {
        const newStatus = rec?.status;
        const oldStatus = old_?.status;
        if (newStatus === "Approved" && oldStatus !== "Approved") {
          next.recentlyApproved = prev.recentlyApproved + 1;
          next.pendingApprovals = Math.max(0, prev.pendingApprovals - 1);
        }
        if ((newStatus === "Rejected" || newStatus === "Cancelled") &&
            ["Submitted", "Under Review"].includes(oldStatus)) {
          next.pendingApprovals = Math.max(0, prev.pendingApprovals - 1);
        }
      }
      return next;
    });

    // Debounced full dashboard refresh
    debounceRefresh();
  }, [debounceRefresh]);

  useEffect(() => {
    if (!companyId) return;

    // Clean up any previous channel
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channel = supabase
      .channel(`dashboard_expenses_${companyId}`)
      .on(
        "postgres_changes",
        {
          event:  "*",
          schema: "public",
          table:  "expenses",
          filter: `company_id=eq.${companyId}`,
        },
        handleExpenseChange
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") {
          console.log("[RealtimeDashboard] Connected for company", companyId);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("[RealtimeDashboard] Channel issue:", status);
          setIsConnected(false);
        }
      });

    channelRef.current = channel;

    return () => {
      clearTimeout(debounceTimer.current);
      supabase.removeChannel(channel);
      channelRef.current = null;
      setIsConnected(false);
    };
  }, [companyId, handleExpenseChange]);

  return { liveExpenseStats, lastExpenseEvent, isConnected };
}

/**
 * Hook for subscribing to approval queue changes only.
 * Useful in ExpenseApprovalsPage to stay fresh automatically.
 *
 * @param {string|null} companyId
 * @param {Function}    onRefresh
 */
export function useRealtimeApprovals(companyId, onRefresh) {
  const channelRef   = useRef(null);
  const onRefreshRef = useRef(onRefresh);
  const debounceRef  = useRef(null);

  useEffect(() => { onRefreshRef.current = onRefresh; }, [onRefresh]);

  useEffect(() => {
    if (!companyId) return;

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`approvals_queue_${companyId}`)
      .on(
        "postgres_changes",
        {
          event:  "*",
          schema: "public",
          table:  "expenses",
          filter: `company_id=eq.${companyId}`,
        },
        () => {
          clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => {
            onRefreshRef.current?.();
          }, 600);
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [companyId]);
}
