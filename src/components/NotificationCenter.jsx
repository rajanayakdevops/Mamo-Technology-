import { useState, useEffect, useRef } from 'react';
import { Bell, CheckCircle, XCircle, AlertCircle, Info, MoreVertical, Trash2, Eye } from 'lucide-react';
import { notificationService } from '../utils/notificationService';

const NotificationCenter = ({ authUser, companyId, isOpen, onClose, onToggle }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (authUser?.id && companyId) {
      loadNotifications();
    }
  }, [authUser?.id, companyId]);

  useEffect(() => {
    // Handle clicks outside to close dropdown
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, onClose]);

  useEffect(() => {
    // Listen for new notifications
    const unsubscribe = notificationService.on('notification:new', (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
    });

    return unsubscribe;
  }, []);

  const loadNotifications = async () => {
    if (!authUser?.id || !companyId) return;
    
    setLoading(true);
    try {
      const data = await notificationService.getUnreadNotifications(authUser.id, companyId);
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
    
    for (const id of unreadIds) {
      await markAsRead(id);
    }
  };

  const getIcon = (type) => {
    const iconProps = { size: 16 };
    switch (type) {
      case 'success': return <CheckCircle {...iconProps} style={{ color: '#10B981' }} />;
      case 'error': return <XCircle {...iconProps} style={{ color: '#EF4444' }} />;
      case 'warning': return <AlertCircle {...iconProps} style={{ color: '#F59E0B' }} />;
      default: return <Info {...iconProps} style={{ color: '#3B82F6' }} />;
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <>
      {/* Bell Icon Button */}
      <div className="notification-bell-container">
        <button
          className="notification-bell"
          onClick={onToggle}
          type="button"
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="notification-badge">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Notification Dropdown */}
      {isOpen && (
        <div className="notification-dropdown" ref={dropdownRef}>
          <div className="notification-header">
            <div className="notification-title">
              <Bell size={16} />
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="unread-count">({unreadCount})</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                className="mark-all-read"
                onClick={markAllAsRead}
                type="button"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notification-list">
            {loading ? (
              <div className="notification-loading">
                <div className="loading-spinner"></div>
                <span>Loading notifications...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <Bell size={32} strokeWidth={1} style={{ color: 'var(--muted)' }} />
                <p>No notifications yet</p>
                <span>You'll see updates about expenses and approvals here</span>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${!notification.is_read ? 'unread' : ''}`}
                  onClick={() => {
                    if (!notification.is_read) {
                      markAsRead(notification.id);
                    }
                  }}
                >
                  <div className="notification-icon">
                    {getIcon(notification.type)}
                  </div>
                  <div className="notification-content">
                    <div className="notification-text">
                      <div className="notification-item-title">
                        {notification.title}
                      </div>
                      <div className="notification-message">
                        {notification.message}
                      </div>
                    </div>
                    <div className="notification-time">
                      {formatTime(notification.created_at)}
                    </div>
                  </div>
                  {!notification.is_read && (
                    <div className="notification-unread-dot"></div>
                  )}
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="notification-footer">
              <button className="view-all-btn" type="button">
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}

      <style jsx>{`
        .notification-bell-container {
          position: relative;
        }

        .notification-bell {
          position: relative;
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 8px;
          border-radius: 6px;
          color: var(--muted);
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .notification-bell:hover {
          background: var(--surface3);
          color: var(--text);
        }

        .notification-badge {
          position: absolute;
          top: 2px;
          right: 2px;
          background: #EF4444;
          color: white;
          font-size: 0.7rem;
          font-weight: 600;
          padding: 1px 5px;
          border-radius: 10px;
          min-width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        .notification-dropdown {
          position: absolute;
          top: 100%;
          right: 0;
          width: 380px;
          max-width: 90vw;
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
          z-index: 1000;
          margin-top: 8px;
          max-height: 500px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .notification-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          border-bottom: 1px solid var(--border);
        }

        .notification-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 0.9rem;
          color: var(--text);
        }

        .unread-count {
          color: var(--muted);
          font-weight: 400;
        }

        .mark-all-read {
          background: transparent;
          border: none;
          color: var(--accent);
          font-size: 0.8rem;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
        }

        .mark-all-read:hover {
          background: var(--surface3);
        }

        .notification-list {
          flex: 1;
          overflow-y: auto;
          max-height: 350px;
        }

        .notification-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 40px 20px;
          gap: 12px;
          color: var(--muted);
        }

        .loading-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .notification-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 40px 20px;
          text-align: center;
          color: var(--muted);
        }

        .notification-empty p {
          margin: 12px 0 4px;
          font-weight: 500;
          color: var(--text);
        }

        .notification-empty span {
          font-size: 0.8rem;
          line-height: 1.4;
        }

        .notification-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid var(--border);
          cursor: pointer;
          transition: background-color 0.15s ease;
          position: relative;
        }

        .notification-item:hover {
          background: var(--surface2);
        }

        .notification-item:last-child {
          border-bottom: none;
        }

        .notification-item.unread {
          background: var(--surface2);
        }

        .notification-icon {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .notification-content {
          flex: 1;
          min-width: 0;
        }

        .notification-text {
          margin-bottom: 4px;
        }

        .notification-item-title {
          font-weight: 500;
          font-size: 0.85rem;
          color: var(--text);
          margin-bottom: 2px;
          line-height: 1.3;
        }

        .notification-message {
          font-size: 0.8rem;
          color: var(--muted);
          line-height: 1.4;
        }

        .notification-time {
          font-size: 0.75rem;
          color: var(--muted);
        }

        .notification-unread-dot {
          position: absolute;
          top: 16px;
          right: 12px;
          width: 8px;
          height: 8px;
          background: var(--accent);
          border-radius: 50%;
        }

        .notification-footer {
          border-top: 1px solid var(--border);
          padding: 12px 16px;
        }

        .view-all-btn {
          width: 100%;
          background: transparent;
          border: none;
          color: var(--accent);
          font-size: 0.85rem;
          font-weight: 500;
          padding: 8px;
          border-radius: 6px;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }

        .view-all-btn:hover {
          background: var(--surface2);
        }

        @media (max-width: 480px) {
          .notification-dropdown {
            width: calc(100vw - 20px);
            right: -140px;
          }
        }
      `}</style>
    </>
  );
};

export default NotificationCenter;