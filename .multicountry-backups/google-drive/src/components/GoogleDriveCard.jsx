// ─────────────────────────────────────────────
// src/components/GoogleDriveCard.jsx
// Google Drive connection component
// ─────────────────────────────────────────────
import { useState, useEffect } from "react";
import { Cloud, CloudOff, Loader2, CheckCircle, AlertCircle, ExternalLink } from "lucide-react";
import { supabase } from "../utils/supabaseClient";

export default function GoogleDriveCard() {
  const [status, setStatus] = useState({
    connected: false,
    email: null,
    connectedAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState(null);

  // Load connection status on mount
  useEffect(() => {
    loadStatus();
  }, []);

  // Check for OAuth callback success/error in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    
    if (params.get('google_connected') === 'true') {
      setError(null);
      loadStatus();
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    }
    
    if (params.get('google_error')) {
      const errorType = params.get('google_error');
      const errorMessages = {
        'access_denied': 'You denied access to Google Drive',
        'auth_failed': 'Failed to connect Google Drive. Please try again.',
      };
      setError(errorMessages[errorType] || 'Failed to connect Google Drive');
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  async function loadStatus() {
    try {
      setLoading(true);
      setError(null);
      
      // Get current session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        return;
      }

      // Call status endpoint
      const response = await fetch('/api/google-drive/status', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get Drive status');
      }

      const data = await response.json();
      setStatus(data.data);
    } catch (err) {
      console.error('Load status error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleConnect() {
    try {
      setConnecting(true);
      setError(null);
      
      // Get current session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated. Please log in first.');
      }

      // Get OAuth URL
      const response = await fetch('/api/auth/google', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to initiate Google OAuth');
      }

      const data = await response.json();
      
      if (!data.authUrl) {
        throw new Error('No authorization URL received');
      }

      // Redirect to Google OAuth
      window.location.href = data.authUrl;
    } catch (err) {
      console.error('Connect error:', err);
      setError(err.message);
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    if (!confirm('Are you sure you want to disconnect Google Drive? Your invoices will no longer be backed up automatically.')) {
      return;
    }

    try {
      setDisconnecting(true);
      setError(null);
      
      // Get current session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Call disconnect endpoint
      const response = await fetch('/api/google-drive/disconnect', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to disconnect');
      }

      // Update status
      setStatus({ connected: false, email: null, connectedAt: null });
    } catch (err) {
      console.error('Disconnect error:', err);
      setError(err.message);
    } finally {
      setDisconnecting(false);
    }
  }

  if (loading) {
    return (
      <div className="settings-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16 }}>
          <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', color: 'var(--muted)' }} />
          <span style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Loading Google Drive status...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-card">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
        <div style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Cloud size={24} color="white" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 600, color: 'var(--text)' }}>
            Google Drive Integration
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--muted)', lineHeight: 1.5 }}>
            Automatically backup your invoices to Google Drive for safe storage and easy access
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          padding: 12,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: 8,
          marginBottom: 16,
        }}>
          <AlertCircle size={18} style={{ color: '#dc2626', flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#991b1b' }}>Error</p>
            <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#b91c1c' }}>{error}</p>
          </div>
        </div>
      )}

      {/* Connection Status */}
      <div style={{
        padding: 16,
        background: 'var(--surface2)',
        border: '1px solid var(--border)',
        borderRadius: 10,
      }}>
        {status.connected ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Connected Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: '#dcfce7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <CheckCircle size={18} style={{ color: '#16a34a' }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#16a34a' }}>
                  Connected
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--muted)' }}>
                  Your invoices are being backed up
                </p>
              </div>
            </div>

            {/* Account Info */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              paddingTop: 12,
              borderTop: '1px solid var(--border)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>Google Account:</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>
                  {status.email}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>Connected:</span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text)' }}>
                  {new Date(status.connectedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* Disconnect Button */}
            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '10px 16px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: 8,
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#dc2626',
                cursor: disconnecting ? 'not-allowed' : 'pointer',
                opacity: disconnecting ? 0.6 : 1,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (!disconnecting) {
                  e.currentTarget.style.background = '#fee2e2';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#fef2f2';
              }}
            >
              {disconnecting ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Disconnecting...</span>
                </>
              ) : (
                <>
                  <CloudOff size={16} />
                  <span>Disconnect Google Drive</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Not Connected Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'var(--surface3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <CloudOff size={18} style={{ color: 'var(--muted)' }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: 'var(--muted)' }}>
                  Not Connected
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--muted)' }}>
                  Connect to enable automatic backups
                </p>
              </div>
            </div>

            {/* Connect Button */}
            <button
              onClick={handleConnect}
              disabled={connecting}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '12px 16px',
                background: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)',
                border: 'none',
                borderRadius: 8,
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'white',
                cursor: connecting ? 'not-allowed' : 'pointer',
                opacity: connecting ? 0.7 : 1,
                transition: 'all 0.2s',
                boxShadow: '0 2px 8px rgba(66, 133, 244, 0.3)',
              }}
              onMouseEnter={(e) => {
                if (!connecting) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(66, 133, 244, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(66, 133, 244, 0.3)';
              }}
            >
              {connecting ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <Cloud size={16} />
                  <span>Connect Google Drive</span>
                  <ExternalLink size={14} style={{ opacity: 0.8 }} />
                </>
              )}
            </button>

            {/* Info Text */}
            <p style={{
              margin: 0,
              fontSize: '0.75rem',
              color: 'var(--muted)',
              lineHeight: 1.5,
              textAlign: 'center',
            }}>
              You'll be redirected to Google to authorize access. We only request permission to create and manage files created by this app.
            </p>
          </div>
        )}
      </div>

      {/* Add CSS animation for spinner */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
