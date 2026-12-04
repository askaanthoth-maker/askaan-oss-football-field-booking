import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useSocket } from '../context/SocketContext';

function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}

function getTypeAccent(type) {
  switch (type) {
    case 'booking_created':
      return { bg: '#ECFDF5', color: '#047857', icon: '🆕' };
    case 'booking_cancelled':
      return { bg: '#FEF2F2', color: '#B91C1C', icon: '❌' };
    case 'booking_extended':
      return { bg: '#EFF6FF', color: '#1D4ED8', icon: '⏱️' };
    case 'booking_rescheduled':
      return { bg: '#FFFBEB', color: '#B45309', icon: '🔄' };
    case 'payment_confirmed':
      return { bg: '#ECFDF5', color: '#047857', icon: '💳' };
    case 'match_join':
    case 'match_leave':
      return { bg: '#F0FDF4', color: '#15803D', icon: '⚽' };
    case 'match_deposit':
      return { bg: '#FFFBEB', color: '#92400E', icon: '💰' };
    case 'reputation_changed':
      return { bg: '#FEF3C7', color: '#B45309', icon: '⭐' };
    default:
      return { bg: '#F1F5F9', color: '#334155', icon: '🔔' };
  }
}

function NotificationBell({ role, phone }) {
  const navigate = useNavigate();
  const { on, off } = useSocket();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  const isStaffOrAdmin = role === 'admin' || role === 'staff';

  const getAuthToken = useCallback(() => {
    if (isStaffOrAdmin) return localStorage.getItem('token');
    return localStorage.getItem('customer_token') || localStorage.getItem('token');
  }, [isStaffOrAdmin]);

  const fetchNotifications = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;
    try {
      setLoading(true);
      const res = await axiosClient.get('/notifications', {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 40 }
      });
      if (res.data?.success) {
        setItems(Array.isArray(res.data.data) ? res.data.data : []);
        setUnreadCount(Number(res.data.unread_count || 0));
      }
    } catch (_) {
      // Im lặng nếu lỗi mạng tạm thời
    } finally {
      setLoading(false);
    }
  }, [getAuthToken]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, role, phone]);

  // Lắng nghe thông báo realtime qua Socket.io
  useEffect(() => {
    if (!on) return;
    const handleNewNotification = (payload) => {
      if (!payload) return;
      const matches = isStaffOrAdmin
        ? payload.recipient_type === 'admin_staff'
        : (payload.recipient_type === 'customer' &&
           phone &&
           String(payload.phone_number || '').trim() === String(phone).trim());

      if (!matches) return;

      setItems((prev) => {
        if (prev.some((n) => Number(n.id) === Number(payload.id))) return prev;
        return [payload, ...prev].slice(0, 50);
      });
      setUnreadCount((c) => c + 1);
    };

    on('notification:new', handleNewNotification);
    return () => {
      if (off) off('notification:new', handleNewNotification);
    };
  }, [on, off, isStaffOrAdmin, phone]);

  // Đóng dropdown khi bấm ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleMarkRead = async (notif) => {
    const token = getAuthToken();
    if (Number(notif.is_read) === 0 && token) {
      setItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: 1 } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await axiosClient.patch(`/notifications/${notif.id}/read`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (_) {}
    }

    setOpen(false);
    if (role === 'admin') {
      navigate('/admin');
    } else if (role === 'staff') {
      navigate('/staff');
    } else {
      const t = String(notif.type || '');
      if (t.startsWith('match_') || t === 'reputation_changed') {
        navigate('/matchmaking');
      } else {
        navigate('/my-bookings');
      }
    }
  };

  const handleMarkAllRead = async () => {
    const token = getAuthToken();
    if (!token || unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    setUnreadCount(0);
    try {
      await axiosClient.patch('/notifications/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (_) {}
  };

  const displayed = filter === 'unread'
    ? items.filter((n) => Number(n.is_read) === 0)
    : items;

  return (
    <div ref={wrapperRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchNotifications();
        }}
        title={isStaffOrAdmin ? 'Thông báo Quản trị & Vận hành' : 'Thông báo của bạn'}
        style={{
          position: 'relative',
          width: '36px',
          height: '36px',
          borderRadius: '6px',
          border: open ? '1px solid #059669' : '1px solid #E2E8F0',
          backgroundColor: open ? '#ECFDF5' : '#FFFFFF',
          color: '#0F172A',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '16px',
          transition: 'all 0.15s ease'
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            minWidth: '18px',
            height: '18px',
            padding: '0 4px',
            borderRadius: '999px',
            backgroundColor: '#DC2626',
            color: '#FFFFFF',
            fontSize: '10px',
            fontWeight: '800',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #FFFFFF',
            lineHeight: 1
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            width: '390px',
            maxWidth: '92vw',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '10px',
            boxShadow: '0 22px 48px rgba(15, 23, 42, 0.24), 0 6px 16px rgba(15, 23, 42, 0.12)',
            zIndex: 3500,
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div style={{
            padding: '12px 14px',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px'
          }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
                🔔 {isStaffOrAdmin ? 'Thông Báo Quản Trị' : 'Thông Báo Của Bạn'}
              </div>
              <div style={{ fontSize: '11px', color: '#64748B' }}>
                {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Bạn đã đọc hết thông báo'}
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                style={{
                  padding: '4px 9px',
                  fontSize: '11px',
                  fontWeight: '700',
                  borderRadius: '4px',
                  border: '1px solid #A7F3D0',
                  backgroundColor: '#ECFDF5',
                  color: '#047857',
                  cursor: 'pointer'
                }}
              >
                ✓ Đọc tất cả
              </button>
            )}
          </div>

          {/* Filter bar */}
          <div style={{
            padding: '8px 14px',
            borderBottom: '1px solid #F1F5F9',
            display: 'flex',
            gap: '6px'
          }}>
            <button
              type="button"
              onClick={() => setFilter('all')}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: '700',
                border: '1px solid',
                borderColor: filter === 'all' ? '#059669' : '#E2E8F0',
                backgroundColor: filter === 'all' ? '#059669' : '#FFFFFF',
                color: filter === 'all' ? '#FFFFFF' : '#475569',
                cursor: 'pointer'
              }}
            >
              Tất cả ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: '700',
                border: '1px solid',
                borderColor: filter === 'unread' ? '#059669' : '#E2E8F0',
                backgroundColor: filter === 'unread' ? '#059669' : '#FFFFFF',
                color: filter === 'unread' ? '#FFFFFF' : '#475569',
                cursor: 'pointer'
              }}
            >
              Chưa đọc ({unreadCount})
            </button>
          </div>

          {/* List */}
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {loading && items.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: '#64748B' }}>
                Đang tải thông báo...
              </div>
            ) : displayed.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px' }}>
                <div style={{ fontSize: '28px', marginBottom: '6px' }}>📭</div>
                {filter === 'unread' ? 'Không có thông báo chưa đọc.' : 'Chưa có thông báo nào.'}
              </div>
            ) : (
              displayed.map((n) => {
                const unread = Number(n.is_read) === 0;
                const accent = getTypeAccent(n.type);
                return (
                  <div
                    key={n.id}
                    onClick={() => handleMarkRead(n)}
                    style={{
                      padding: '11px 14px',
                      borderBottom: '1px solid #F1F5F9',
                      backgroundColor: unread ? '#F0FDF4' : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start',
                      transition: 'background-color 0.15s'
                    }}
                  >
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: accent.bg,
                      color: accent.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '15px',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}>
                      {accent.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <div style={{
                          fontSize: '12.5px',
                          fontWeight: unread ? '800' : '600',
                          color: '#0F172A',
                          lineHeight: 1.35
                        }}>
                          {n.title}
                        </div>
                        {unread && (
                          <span style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: '#059669',
                            flexShrink: 0
                          }} />
                        )}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#475569',
                        marginTop: '3px',
                        lineHeight: 1.45,
                        whiteSpace: 'pre-line'
                      }}>
                        {n.message}
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#94A3B8', marginTop: '4px' }}>
                        {formatRelativeTime(n.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
