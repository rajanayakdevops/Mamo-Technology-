import { supabase } from './supabaseClient';

class NotificationService {
  constructor() {
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.isConnected = false;
    this.channel = null;
  }

  /**
   * Initialize real-time connection for a company
   */
  async connect(companyId, userId) {
    if (this.channel) {
      this.disconnect();
    }

    try {
      // Subscribe to expense-related changes
      this.channel = supabase
        .channel(`company_${companyId}_notifications`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'expenses',
          filter: `company_id=eq.${companyId}`
        }, (payload) => {
          this.handleExpenseChange(payload);
        })
        .on('postgres_changes', {
          event: '*',
          schema: 'public', 
          table: 'expense_approvals',
          filter: `company_id=eq.${companyId}`
        }, (payload) => {
          this.handleApprovalChange(payload);
        })
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        }, (payload) => {
          this.handleNewNotification(payload);
        })
        .subscribe((status) => {
          console.log('Notification service status:', status);
          this.isConnected = status === 'SUBSCRIBED';
          
          if (status === 'SUBSCRIBED') {
            this.reconnectAttempts = 0;
            this.emit('connected');
          } else if (status === 'CHANNEL_ERROR') {
            this.handleReconnect();
          }
        });

    } catch (error) {
      console.error('Failed to connect to notification service:', error);
      this.handleReconnect();
    }
  }

  /**
   * Disconnect from real-time updates
   */
  disconnect() {
    if (this.channel) {
      supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this.isConnected = false;
    this.emit('disconnected');
  }

  /**
   * Handle expense changes (create, update, delete)
   */
  handleExpenseChange(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        this.emit('expense:created', newRecord);
        this.showNotification({
          type: 'info',
          title: 'New Expense Submitted',
          message: `${newRecord.description} - ₹${newRecord.amount?.toLocaleString('en-IN')}`,
          data: newRecord
        });
        break;
        
      case 'UPDATE':
        this.emit('expense:updated', { old: oldRecord, new: newRecord });
        
        // Check if status changed
        if (oldRecord.status !== newRecord.status) {
          const statusMessages = {
            'approved': { type: 'success', title: 'Expense Approved' },
            'rejected': { type: 'error', title: 'Expense Rejected' },
            'pending': { type: 'info', title: 'Expense Under Review' }
          };
          
          const statusInfo = statusMessages[newRecord.status];
          if (statusInfo) {
            this.showNotification({
              ...statusInfo,
              message: `${newRecord.description} - ₹${newRecord.amount?.toLocaleString('en-IN')}`,
              data: newRecord
            });
          }
        }
        break;
        
      case 'DELETE':
        this.emit('expense:deleted', oldRecord);
        break;
    }
  }

  /**
   * Handle approval workflow changes
   */
  handleApprovalChange(payload) {
    const { eventType, new: newRecord } = payload;
    
    if (eventType === 'INSERT') {
      this.emit('approval:created', newRecord);
    } else if (eventType === 'UPDATE') {
      this.emit('approval:updated', newRecord);
    }
  }

  /**
   * Handle new notifications from the database
   */
  handleNewNotification(payload) {
    const notification = payload.new;
    this.emit('notification:new', notification);
    this.showNotification({
      type: notification.type || 'info',
      title: notification.title,
      message: notification.message,
      data: notification
    });
  }

  /**
   * Handle reconnection logic
   */
  async handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('reconnect:failed');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isConnected && this.channel) {
        this.channel.subscribe();
      }
    }, delay);
  }

  /**
   * Show browser notification (if permission granted)
   */
  async showNotification({ type, title, message, data }) {
    // Emit to toast system
    this.emit('toast:show', { type, title, message, data });

    // Show browser notification if permitted
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        const notification = new Notification(title, {
          body: message,
          icon: '/assets/brs-logo.jpg',
          badge: '/assets/brs-logo.jpg',
          tag: `expense-${data?.id || Date.now()}`,
          renotify: false
        });

        notification.onclick = () => {
          window.focus();
          this.emit('notification:clicked', data);
          notification.close();
        };

        // Auto-close after 5 seconds
        setTimeout(() => notification.close(), 5000);
      }
    }
  }

  /**
   * Request notification permission
   */
  async requestNotificationPermission() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
      }
      return Notification.permission === 'granted';
    }
    return false;
  }

  /**
   * Subscribe to events
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from events
   */
  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  /**
   * Emit events to subscribers
   */
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in notification listener:', error);
        }
      });
    }
  }

  /**
   * Send notification to specific users (via database)
   */
  async sendNotification({ userIds, type, title, message, data, companyId }) {
    try {
      const notifications = userIds.map(userId => ({
        user_id: userId,
        company_id: companyId,
        type,
        title,
        message,
        data: JSON.stringify(data || {}),
        is_read: false,
        created_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('notifications')
        .insert(notifications);

      if (error) throw error;
      
      return true;
    } catch (error) {
      console.error('Failed to send notification:', error);
      return false;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId) {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', notificationId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      return false;
    }
  }

  /**
   * Get unread notifications for a user
   */
  async getUnreadNotifications(userId, companyId) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .eq('company_id', companyId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      return [];
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts
    };
  }
}

// Export singleton instance
export const notificationService = new NotificationService();

// Export class for testing
export { NotificationService };

// Utility function to format notification messages
export function formatNotificationMessage(type, data) {
  switch (type) {
    case 'expense_submitted':
      return {
        title: 'New Expense Submitted',
        message: `${data.employee_name} submitted "${data.description}" for ₹${data.amount?.toLocaleString('en-IN')}`
      };
    
    case 'expense_approved':
      return {
        title: 'Expense Approved',
        message: `Your expense "${data.description}" has been approved`
      };
    
    case 'expense_rejected':
      return {
        title: 'Expense Rejected',
        message: `Your expense "${data.description}" was rejected. Reason: ${data.rejection_reason || 'No reason provided'}`
      };
    
    case 'approval_required':
      return {
        title: 'Approval Required',
        message: `${data.employee_name}'s expense of ₹${data.amount?.toLocaleString('en-IN')} needs your approval`
      };
    
    default:
      return {
        title: 'Notification',
        message: data.message || 'You have a new notification'
      };
  }
}