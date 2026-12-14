import { useState, useCallback, useEffect } from 'react';
import { notificationService } from '../utils/notificationService';

let toastId = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    // Listen for toast notifications from the notification service
    const unsubscribe = notificationService.on('toast:show', ({ type, title, message, data }) => {
      addToast({ type, title, message, data });
    });

    return unsubscribe;
  }, []);

  const addToast = useCallback(({ type = 'info', title, message, duration = 5000, onClick, data }) => {
    const id = ++toastId;
    const toast = {
      id,
      type,
      title,
      message,
      duration,
      onClick,
      data,
      timestamp: Date.now()
    };

    setToasts(prev => [...prev, toast]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  // Helper methods for different toast types
  const success = useCallback((title, message, options = {}) => {
    return addToast({ type: 'success', title, message, ...options });
  }, [addToast]);

  const error = useCallback((title, message, options = {}) => {
    return addToast({ type: 'error', title, message, duration: 8000, ...options });
  }, [addToast]);

  const warning = useCallback((title, message, options = {}) => {
    return addToast({ type: 'warning', title, message, ...options });
  }, [addToast]);

  const info = useCallback((title, message, options = {}) => {
    return addToast({ type: 'info', title, message, ...options });
  }, [addToast]);

  return {
    toasts,
    addToast,
    removeToast,
    clearAll,
    success,
    error,
    warning,
    info
  };
}

// Custom hook for expense-specific notifications
export function useExpenseNotifications() {
  const toast = useToast();

  const notifyExpenseSubmitted = useCallback((expense) => {
    toast.success(
      'Expense Submitted',
      `${expense.description} - ₹${expense.amount?.toLocaleString('en-IN')}`,
      {
        onClick: () => {
          // Navigate to expense details
          console.log('Navigate to expense:', expense.id);
        }
      }
    );
  }, [toast]);

  const notifyExpenseApproved = useCallback((expense) => {
    toast.success(
      'Expense Approved',
      `${expense.description} has been approved`,
      {
        onClick: () => {
          console.log('Navigate to expense:', expense.id);
        }
      }
    );
  }, [toast]);

  const notifyExpenseRejected = useCallback((expense, reason) => {
    toast.error(
      'Expense Rejected',
      `${expense.description} was rejected${reason ? `: ${reason}` : ''}`,
      {
        onClick: () => {
          console.log('Navigate to expense:', expense.id);
        }
      }
    );
  }, [toast]);

  const notifyApprovalRequired = useCallback((expense) => {
    toast.warning(
      'Approval Required',
      `${expense.employee_name} submitted an expense for ₹${expense.amount?.toLocaleString('en-IN')}`,
      {
        onClick: () => {
          console.log('Navigate to approvals');
        }
      }
    );
  }, [toast]);

  const notifyPaymentProcessed = useCallback((expense) => {
    toast.info(
      'Payment Processed',
      `Payment for ${expense.description} has been processed`,
      {
        onClick: () => {
          console.log('Navigate to expense:', expense.id);
        }
      }
    );
  }, [toast]);

  const notifyBudgetAlert = useCallback((category, percentage) => {
    const type = percentage >= 100 ? 'error' : percentage >= 80 ? 'warning' : 'info';
    toast[type](
      'Budget Alert',
      `${category} category has reached ${percentage}% of budget`,
      {
        duration: 10000,
        onClick: () => {
          console.log('Navigate to budget dashboard');
        }
      }
    );
  }, [toast]);

  const notifyReceiptRequired = useCallback((expense) => {
    toast.warning(
      'Receipt Required',
      `Please upload a receipt for ${expense.description}`,
      {
        duration: 8000,
        onClick: () => {
          console.log('Navigate to expense:', expense.id);
        }
      }
    );
  }, [toast]);

  return {
    ...toast,
    notifyExpenseSubmitted,
    notifyExpenseApproved,
    notifyExpenseRejected,
    notifyApprovalRequired,
    notifyPaymentProcessed,
    notifyBudgetAlert,
    notifyReceiptRequired
  };
}

// Hook for managing notification preferences
export function useNotificationPreferences() {
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem('notification-preferences');
      return saved ? JSON.parse(saved) : {
        browser: true,
        email: true,
        expenseSubmissions: true,
        approvals: true,
        budgetAlerts: true,
        paymentUpdates: true
      };
    } catch {
      return {
        browser: true,
        email: true,
        expenseSubmissions: true,
        approvals: true,
        budgetAlerts: true,
        paymentUpdates: true
      };
    }
  });

  const updatePreference = useCallback((key, value) => {
    setPreferences(prev => {
      const updated = { ...prev, [key]: value };
      try {
        localStorage.setItem('notification-preferences', JSON.stringify(updated));
      } catch (error) {
        console.error('Failed to save notification preferences:', error);
      }
      return updated;
    });
  }, []);

  const requestBrowserPermission = useCallback(async () => {
    const granted = await notificationService.requestNotificationPermission();
    if (granted) {
      updatePreference('browser', true);
    }
    return granted;
  }, [updatePreference]);

  return {
    preferences,
    updatePreference,
    requestBrowserPermission
  };
}