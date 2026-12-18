import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';

const EVENT_TYPES = [
  { value: 'event', label: '🎉 Sự kiện đặc biệt', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  { value: 'tournament', label: '🏆 Giải đấu', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  { value: 'promotion', label: '🎁 Khuyến mãi / Ưu đãi', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  { value: 'maintenance', label: '🔧 Lịch bảo trì', bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  { value: 'notice', label: '📢 Thông báo chung', bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' }
];

function getTypeMeta(type) {
  return EVENT_TYPES.find(t => t.value === type) || EVENT_TYPES[0];
}

function resolveImgSrc(url) {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:5000/api');
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

function compressImageFile(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file || !file.type?.startsWith('image/')) return resolve(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(file);
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => resolve(file);
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

function AdminEventsPanel() {
  const { confirm, showAlert } = useConfirm();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    event_type: 'event',
    start_date: '',
    end_date: '',
    is_pinned: false,
    is_active: true,
    remove_image: false
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/events/admin');
      if (res.data?.success) {
        setEvents(res.data.data || []);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách sự kiện:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      content: '',
      event_type: 'event',
      start_date: '',
      end_date: '',
      is_pinned: false,
      is_active: true,
      remove_image: false
    });
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSelectImage = async (e) => {
    const raw = e.target.files?.[0];
    if (!raw) return;
    const compressed = await compressImageFile(raw);
    setImageFile(compressed);
    setImagePreview(URL.createObjectURL(compressed));
    setForm(prev => ({ ...prev, remove_image: false }));
  };

  const handleEdit = (ev) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title || '',
      content: ev.content || '',
      event_type: ev.event_type || 'event',
      start_date: ev.start_date || '',
      end_date: ev.end_date || '',
      is_pinned: Number(ev.is_pinned) === 1,
      is_active: Number(ev.is_active) === 1,
      remove_image: false
    });
    setImageFile(null);
    setImagePreview(resolveImgSrc(ev.image_url));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      await showAlert({ title: 'Thiếu thông tin', message: 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung sự kiện.', type: 'warning' });
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('content', form.content.trim());
    fd.append('event_type', form.event_type);
    fd.append('start_date', form.start_date || '');
    fd.append('end_date', form.end_date || '');
    fd.append('is_pinned', form.is_pinned ? '1' : '0');
    fd.append('is_active', form.is_active ? '1' : '0');
    if (form.remove_image) fd.append('remove_image', '1');
    if (imageFile) fd.append('image', imageFile);

    try {
      setSaving(true);
      const res = editingId
        ? await axiosClient.put(`/events/${editingId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        : await axiosClient.post('/events', fd, { headers: { 'Content-Type': 'multipart/form-data' } });

      if (res.data?.success) {
        await showAlert({ title: 'Thành công', message: res.data.message, type: 'success' });
        resetForm();
        fetchEvents();
      }
    } catch (err) {
      await showAlert({
        title: 'Lỗi lưu sự kiện',
        message: err.response?.data?.message || 'Không thể lưu thông báo sự kiện.',
        type: 'danger'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (ev) => {
    try {
      const res = await axiosClient.patch(`/events/${ev.id}/toggle`);
      if (res.data?.success) {
        fetchEvents();
      }
    } catch (err) {
      await showAlert({ title: 'Lỗi', message: err.response?.data?.message || 'Không thể đổi trạng thái.', type: 'danger' });
    }
  };

  const handleDelete = async (ev) => {
    const ok = await confirm({
      title: 'Xóa thông báo sự kiện',
      message: `Bạn có chắc muốn xóa vĩnh viễn sự kiện "${ev.title}" khỏi Web và Mobile App?`,
      type: 'danger',
      confirmText: 'Xóa ngay',
      cancelText: 'Hủy'
    });
    if (!ok) return;
    try {
      const res = await axiosClient.delete(`/events/${ev.id}`);
      if (res.data?.success) {
        await showAlert({ title: 'Đã xóa', message: res.data.message, type: 'success' });
        if (editingId === ev.id) resetForm();
        fetchEvents();
      }
    } catch (err) {
      await showAlert({ title: 'Lỗi xóa', message: err.response?.data?.message || 'Không thể xóa sự kiện.', type: 'danger' });
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* FORM ĐĂNG / SỬA SỰ KIỆN */}
      <div className="panel-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h2 className="panel-title" style={{ margin: 0 }}>
              {editingId ? `✏️ Chỉnh Sửa Sự Kiện #${editingId}` : '📢 Đăng Thông Báo Sự Kiện Mới (Đồng Bộ Web & Mobile App)'}
            </h2>
            <p className="panel-subtitle" style={{ margin: '4px 0 0 0' }}>
              Thông báo sau khi đăng sẽ tự động xuất hiện tức thì trên Trang Chủ Web và Trang Chủ Mobile App của khách hàng.
            </p>
          </div>
          {editingId && (
            <button type="button" className="btn-secondary" onClick={resetForm}>
              + Tạo sự kiện mới
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                Tiêu đề sự kiện *
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={form.title}
                onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="VD: 🏆 Giải Bóng Đá Cúp Mùa Đông Uniland 2026 — Đăng ký ngay!"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                Phân loại thông báo
              </label>
              <select
                value={form.event_type}
                onChange={(e) => setForm(prev => ({ ...prev, event_type: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
              >
                {EVENT_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
              Nội dung chi tiết *
            </label>
            <textarea
              rows={3}
              required
              value={form.content}
              onChange={(e) => setForm(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Nhập chi tiết thể lệ, ưu đãi, thời gian, cách thức tham gia hoặc thông báo đến khách hàng..."
              style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                Ngày bắt đầu (tùy chọn)
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm(prev => ({ ...prev, start_date: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                Ngày kết thúc (tự ẩn sau ngày này)
              </label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm(prev => ({ ...prev, end_date: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                Ảnh banner (tùy chọn — tự nén nhẹ)
              </label>
              <input type="file" accept="image/*" onChange={handleSelectImage} style={{ fontSize: '12px', width: '100%' }} />
            </div>
          </div>

          {imagePreview && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img
                src={imagePreview}
                alt="Preview banner"
                style={{ height: '72px', width: '140px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '11.5px', padding: '4px 10px' }}
                onClick={() => {
                  setImageFile(null);
                  setImagePreview(null);
                  setForm(prev => ({ ...prev, remove_image: true }));
                }}
              >
                ✕ Gỡ ảnh
              </button>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '4px' }}>
            <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.is_pinned}
                  onChange={(e) => setForm(prev => ({ ...prev, is_pinned: e.target.checked }))}
                />
                📌 Ghim lên đầu trang
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                />
                🟢 Hiển thị ngay trên Web &amp; App
              </label>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {editingId && (
                <button type="button" className="btn-secondary" onClick={resetForm} disabled={saving}>
                  Hủy sửa
                </button>
              )}
              <button type="submit" className="btn-action-primary" disabled={saving}>
                {saving ? 'Đang lưu...' : (editingId ? '💾 Lưu Cập Nhật' : '🚀 Đăng Sự Kiện Lên Web & App')}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* DANH SÁCH SỰ KIỆN ĐÃ ĐĂNG */}
      <div className="panel-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 className="panel-title" style={{ margin: 0, fontSize: '15px' }}>
            📋 Danh Sách Thông Báo Sự Kiện ({events.length})
          </h3>
          <button type="button" className="btn-secondary" style={{ fontSize: '12px', padding: '5px 10px' }} onClick={fetchEvents}>
            🔄 Làm mới
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>Đang tải danh sách sự kiện...</div>
        ) : events.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            Chưa có thông báo sự kiện nào. Hãy tạo thông báo đầu tiên ở biểu mẫu phía trên!
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Sự kiện</th>
                  <th>Phân loại</th>
                  <th>Thời gian</th>
                  <th style={{ textAlign: 'center' }}>Trạng thái</th>
                  <th style={{ textAlign: 'center' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const meta = getTypeMeta(ev.event_type);
                  const isActive = Number(ev.is_active) === 1;
                  const isExpired = ev.end_date && ev.end_date < todayStr;
                  const imgSrc = resolveImgSrc(ev.image_url);

                  return (
                    <tr key={ev.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {imgSrc && (
                            <img
                              src={imgSrc}
                              alt=""
                              style={{ width: '54px', height: '38px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #e2e8f0', flexShrink: 0 }}
                            />
                          )}
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>
                              {Number(ev.is_pinned) === 1 && <span style={{ color: '#d97706', marginRight: '4px' }}>📌</span>}
                              {ev.title}
                            </div>
                            <div style={{ fontSize: '11.5px', color: '#64748b', maxWidth: '380px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {ev.content}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: meta.bg,
                          color: meta.color,
                          border: `1px solid ${meta.border}`,
                          whiteSpace: 'nowrap'
                        }}>
                          {meta.label}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '12px', color: '#475569' }}>
                        {ev.start_date || ev.end_date
                          ? `${ev.start_date || '...'} → ${ev.end_date || 'Không giới hạn'}`
                          : 'Luôn hiển thị'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {isExpired ? (
                          <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, background: '#f1f5f9', color: '#64748b' }}>
                            ⌛ Đã hết hạn
                          </span>
                        ) : isActive ? (
                          <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, background: '#ecfdf5', color: '#059669' }}>
                            🟢 Đang hiển thị
                          </span>
                        ) : (
                          <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, background: '#fef2f2', color: '#dc2626' }}>
                            🙈 Đang ẩn
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                            onClick={() => handleToggle(ev)}
                          >
                            {isActive ? '🙈 Ẩn' : '👁️ Hiện'}
                          </button>
                          <button
                            type="button"
                            className="btn-info"
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                            onClick={() => handleEdit(ev)}
                          >
                            ✏️ Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                            onClick={() => handleDelete(ev)}
                          >
                            🗑️ Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminEventsPanel;
