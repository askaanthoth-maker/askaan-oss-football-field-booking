import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import MatchmakingMap from '../components/MatchmakingMap';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import { useSocket } from '../context/SocketContext';

function MatchmakingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showAlert, showConfirm, confirm } = useConfirm();
  const { on, off } = useSocket();

  // Chế độ xem: 'map' (mặc định) hoặc 'list'
  const [viewMode, setViewMode] = useState('map');

  // Danh sách bài đăng & loading
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Bộ lọc
  const [filterType, setFilterType] = useState('all'); // 'all', 'team_vs_team', 'need_players'
  const [filterPitchType, setFilterPitchType] = useState('all'); // 'all', 'Sân 5', 'Sân 7', 'Sân 11', 'Futsal'
  const [filterSkill, setFilterSkill] = useState('all'); // 'all', 'vui_ve', 'trung_binh', 'kha', 'ban_chuyen'
  const [showClosed, setShowClosed] = useState(false);

  // Người dùng hiện tại
  const [currentUser, setCurrentUser] = useState(null);

  // Modal tạo bài đăng
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form data
  const [formData, setFormData] = useState({
    post_type: 'team_vs_team', // 'team_vs_team' hoặc 'need_players'
    pitch_type: 'Sân 5', // 'Sân 5', 'Sân 7', 'Sân 11', 'Futsal'
    pitch_name: '',
    pitch_address: '',
    google_maps_url: '',
    match_date: '',
    start_time: '',
    end_time: '',
    latitude: null,
    longitude: null,
    price_share_type: '50_50',
    skill_level: 'vui_ve',
    positions_needed: '',
    contact_name: '',
    contact_phone: '',
    zalo_link: '',
    description: '',
    slots_needed: 3,
    deposit_amount: 0,
    deposit_info: ''
  });

  // Kiểm tra thông tin người dùng đăng nhập
  useEffect(() => {
    let user = null;
    try {
      const savedCustomer = localStorage.getItem('customer_info');
      const savedUser = localStorage.getItem('user');
      const c = savedCustomer ? JSON.parse(savedCustomer) : null;
      const u = savedUser ? JSON.parse(savedUser) : null;
      user = c || u;
      if (c && u) {
        user = { ...c, ...u, id: c.id || u.id, phone: c.phone || u.phone };
      }
    } catch (e) {}

    if (user) {
      setCurrentUser(user);
      setFormData((prev) => ({
        ...prev,
        contact_name: user.full_name || user.name || '',
        contact_phone: user.phone || ''
      }));
    }
  }, []);

  // Tải danh sách bài đăng ghép trận
  const fetchPosts = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterType !== 'all') params.post_type = filterType;
      if (filterSkill !== 'all') params.skill_level = filterSkill;
      if (showClosed) params.status = 'all';

      const res = await axiosClient.get('/matchmaking', { params });
      if (res.data && res.data.data) {
        const rawList = res.data.data;
        const filtered = showClosed ? rawList : rawList.filter((p) => !isPostExpired(p));
        setPosts(filtered);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách bài đăng ghép trận:', err);
    } finally {
      setLoading(false);
    }
  };

  // Kiểm tra kèo đã qua ngày/giờ thi đấu chưa (đồng bộ 100% với Mobile App — ST-27)
  const isPostExpired = (post) => {
    if (!post) return true;
    if (String(post.status || '').toLowerCase() === 'expired') return true;
    const rawDate = String(post.match_date || '').trim();
    if (!rawDate) return false;

    let year, month, day;
    if (rawDate.includes('T')) {
      const parsed = new Date(rawDate);
      if (Number.isNaN(parsed.getTime())) return false;
      year = parsed.getFullYear();
      month = parsed.getMonth() + 1;
      day = parsed.getDate();
    } else {
      const m = rawDate.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (!m) return false;
      year = Number(m[1]);
      month = Number(m[2]);
      day = Number(m[3]);
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const postDay = new Date(year, month - 1, day);

    if (postDay < todayStart) return true;
    if (postDay > todayStart) return false;

    const timeRef = String(post.end_time || post.start_time || '').trim();
    if (!timeRef) return false;
    const parts = timeRef.split(':');
    if (parts.length < 2) return false;
    const h = Number(parts[0]);
    const min = Number(parts[1]);
    if (!Number.isFinite(h) || !Number.isFinite(min)) return false;

    const cutoff = new Date(year, month - 1, day, h, min, 0);
    return cutoff < now;
  };

  useEffect(() => {
    fetchPosts();
  }, [filterType, filterSkill, showClosed]);

  // Lắng nghe WebSocket thời gian thực
  useEffect(() => {
    const handleNewPost = (newPost) => {
      setPosts((prev) => {
        if (prev.some((p) => p.id === newPost.id)) return prev;
        return [newPost, ...prev];
      });
    };

    const handleUpdatePost = (updatedPost) => {
      setPosts((prev) => {
        if (updatedPost.status === 'deleted') {
          return prev.filter((p) => p.id !== updatedPost.id);
        }
        return prev.map((p) => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p));
      });
    };

    if (on) {
      on('matchmaking:created', handleNewPost);
      on('matchmaking:updated', handleUpdatePost);
    }

    return () => {
      if (off) {
        off('matchmaking:created', handleNewPost);
        off('matchmaking:updated', handleUpdatePost);
      }
    };
  }, [on, off]);

  // Xử lý gửi form đăng bài ghép trận mới
  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!formData.pitch_address && !formData.google_maps_url) {
      showAlert('Vui lòng nhập địa chỉ sân hoặc dán liên kết Google Maps để các đội biết vị trí thi đấu!', 'Thiếu Vị Trí', 'warning');
      return;
    }

    if (!formData.contact_name || !formData.contact_phone) {
      showAlert('Vui lòng nhập tên và số điện thoại liên hệ!', 'Thiếu Thông Tin Liên Hệ', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: formData.post_type === 'team_vs_team'
          ? `[Tìm Đối] Kèo ${formData.pitch_type} - ${formData.pitch_address || 'Sân bóng'}`
          : `[Tuyển Quân] Cần người đá ${formData.pitch_type} - ${formData.pitch_address || 'Sân bóng'}`,
        post_type: formData.post_type,
        pitch_type: formData.pitch_type,
        pitch_name: formData.pitch_address || 'Sân bóng tự do',
        pitch_address: formData.pitch_address,
        google_maps_url: formData.google_maps_url,
        match_date: formData.match_date || null,
        start_time: formData.start_time || null,
        end_time: formData.end_time || null,
        latitude: formData.latitude,
        longitude: formData.longitude,
        price_share_type: formData.price_share_type,
        skill_level: formData.skill_level,
        positions_needed: formData.positions_needed,
        contact_name: formData.contact_name,
        contact_phone: formData.contact_phone,
        zalo_link: formData.zalo_link || formData.contact_phone,
        description: formData.description,
        slots_needed: formData.post_type === 'need_players' ? Math.max(1, Number(formData.slots_needed || 1)) : 1,
        deposit_amount: Math.max(0, Number(formData.deposit_amount || 0)),
        deposit_info: formData.deposit_info || ''
      };

      const res = await axiosClient.post('/matchmaking', payload);
      if (res.data && res.data.success) {
        await showAlert('Bài đăng của bạn đã được đưa lên Bản Đồ Ghép Trận thành công!', 'Đăng Kèo Thành Công', 'success');
        setShowCreateModal(false);
        setFormData({
          post_type: 'team_vs_team',
          pitch_type: 'Sân 5',
          pitch_name: '',
          pitch_address: '',
          google_maps_url: '',
          match_date: '',
          start_time: '',
          end_time: '',
          latitude: null,
          longitude: null,
          price_share_type: '50_50',
          skill_level: 'vui_ve',
          positions_needed: '',
          contact_name: currentUser?.full_name || currentUser?.name || '',
          contact_phone: currentUser?.phone || '',
          zalo_link: '',
          description: '',
          slots_needed: 3,
          deposit_amount: 0,
          deposit_info: ''
        });
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || err.message || 'Không thể tạo bài đăng ghép trận!', 'Lỗi Đăng Kèo', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  // Đóng bài đăng (khi đã tìm thấy đối thủ)
  const handleClosePost = async (postId) => {
    const isConfirm = await confirm({
      title: 'Khóa Kèo Này?',
      message: 'Bạn có chắc chắn muốn chuyển trạng thái sang "Đã tìm thấy đối"? Bài đăng sẽ được đánh dấu đã ghép xong trên bản đồ.',
      type: 'warning',
      confirmText: 'Xác Nhận Khóa',
      cancelText: 'Hủy'
    });
    if (!isConfirm) return;

    try {
      const res = await axiosClient.patch(`/matchmaking/${postId}/close`);
      if (res.data && res.data.success) {
        showAlert('Đã khóa bài đăng thành công!', 'Thành Công', 'success');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể khóa bài đăng', 'Lỗi', 'danger');
    }
  };

  // Xóa bài đăng
  const handleDeletePost = async (postId) => {
    const isConfirm = await confirm({
      title: 'Xóa Bài Đăng Này?',
      message: 'Bạn có chắc chắn muốn xóa bài đăng ghép trận này không? Hành động này không thể hoàn tác.',
      type: 'danger',
      confirmText: 'Xác Nhận Xóa',
      cancelText: 'Giữ Lại'
    });
    if (!isConfirm) return;

    try {
      const res = await axiosClient.delete(`/matchmaking/${postId}`);
      if (res.data && res.data.success) {
        showAlert('Đã xóa bài đăng khỏi bản đồ!', 'Thành Công', 'success');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể xóa bài đăng', 'Lỗi', 'danger');
    }
  };

  // Tăng / giảm số lượng cần tuyển (ST-41)
  const handleAdjustSlots = async (postId, newSlots) => {
    try {
      const res = await axiosClient.patch(`/matchmaking/${postId}/slots`, { slots_needed: newSlots });
      if (res.data?.success) {
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể cập nhật số lượng', 'Lỗi', 'danger');
    }
  };

  // Tham gia kèo / xin slot tuyển quân (ST-41)
  const handleJoinPost = async (post, joinNote = '') => {
    const token = localStorage.getItem('customer_token') || localStorage.getItem('token');
    if (!token || !currentUser) {
      showAlert('Vui lòng đăng nhập tài khoản Khách hàng để tham gia kèo và lưu thông tin!', 'Yêu Cầu Đăng Nhập', 'warning');
      navigate('/login', { state: { from: '/matchmaking' } });
      return;
    }
    try {
      const res = await axiosClient.post(`/matchmaking/${post.id}/join`, {
        participant_name: currentUser.full_name || currentUser.username,
        participant_phone: currentUser.phone || currentUser.phone_number || '',
        note: joinNote
      });
      if (res.data?.success) {
        showAlert(res.data.message, 'Tham Gia Thành Công', 'success');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể tham gia bài đăng này', 'Lỗi', 'danger');
    }
  };

  // Hủy tham gia kèo (trừ điểm uy tín — ST-41)
  const handleLeavePost = async (post) => {
    const penalty = post.post_type === 'need_players' ? 5 : 15;
    const isConfirm = await confirm({
      title: 'Hủy Tham Gia Kèo Này?',
      message: `Nếu bạn hủy tham gia ${post.post_type === 'need_players' ? 'tuyển quân' : 'kèo tìm đối'}, điểm uy tín của bạn sẽ bị trừ -${penalty} điểm. Bạn chắc chắn muốn hủy?`,
      type: 'danger',
      confirmText: `Hủy (-${penalty} uy tín)`,
      cancelText: 'Ở lại kèo'
    });
    if (!isConfirm) return;
    try {
      const res = await axiosClient.post(`/matchmaking/${post.id}/leave`);
      if (res.data?.success) {
        showAlert(res.data.message, 'Đã Hủy Tham Gia', 'warning');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể hủy tham gia', 'Lỗi', 'danger');
    }
  };

  // Cập nhật trạng thái cọc tiền (ST-41)
  const handleParticipantDeposit = async (postId, participantId, depositStatus) => {
    try {
      const res = await axiosClient.patch(`/matchmaking/${postId}/participants/${participantId}/deposit`, {
        deposit_status: depositStatus
      });
      if (res.data?.success) {
        showAlert(res.data.message, 'Cập Nhật Cọc', 'success');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể cập nhật trạng thái cọc', 'Lỗi', 'danger');
    }
  };

  // Chủ bài đánh giá Hoàn thành (+2 uy tín) hoặc Bùng kèo (-10 / -25 uy tín) (ST-41)
  const handleParticipantStatus = async (post, participant, status) => {
    const penalty = post.post_type === 'need_players' ? 10 : 25;
    const ok = await confirm({
      title: status === 'completed' ? 'Xác Nhận Đã Đá Đúng Hẹn?' : 'Báo Bùng Kèo (Không Tới)?',
      message: status === 'completed'
        ? `Xác nhận ${participant.participant_name} đã tham gia đúng hẹn (+2 điểm uy tín)?`
        : `Báo ${participant.participant_name} bùng kèo sẽ trừ -${penalty} điểm uy tín của tài khoản này. Xác nhận?`,
      type: status === 'completed' ? 'success' : 'danger',
      confirmText: status === 'completed' ? 'Xác nhận (+2đ)' : `Báo bùng kèo (-${penalty}đ)`,
      cancelText: 'Hủy'
    });
    if (!ok) return;
    try {
      const res = await axiosClient.patch(`/matchmaking/${post.id}/participants/${participant.id}/status`, { status });
      if (res.data?.success) {
        showAlert(res.data.message, 'Đã Cập Nhật Uy Tín', status === 'completed' ? 'success' : 'warning');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Không thể cập nhật trạng thái', 'Lỗi', 'danger');
    }
  };

  // Helper hiển thị nhãn trình độ
  const getSkillBadge = (level) => {
    switch (level) {
      case 'vui_ve':
        return { label: 'Vui vẻ / Dưỡng sinh', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' };
      case 'trung_binh':
        return { label: 'Trung bình', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' };
      case 'kha':
        return { label: 'Khá / Tốc độ', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' };
      case 'ban_chuyen':
        return { label: 'Bán chuyên / Phủi cứng', bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA' };
      default:
        return { label: level || 'Tự do', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
    }
  };

  const getPriceShareLabel = (type) => {
    switch (type) {
      case '50_50':
        return 'Chia đôi (50/50)';
      case 'loser_all':
        return 'Thua chịu toàn bộ (100%)';
      case 'loser_60_40':
        return 'Thua chịu phần hơn (60/40)';
      case 'host_free':
        return 'Chủ nhà bao sân 100%';
      case 'per_person':
        return 'Chia tiền đầu người';
      case 'free':
        return 'Đá miễn phí (Đội bao)';
      default:
        return type || 'Thỏa thuận';
    }
  };

  const displayedPosts = posts.filter((p) => {
    if (filterPitchType !== 'all' && p.pitch_type !== filterPitchType) return false;
    return true;
  });

  const myPosts = posts.filter((p) => {
    if (!currentUser) return false;
    const isOwner = Boolean(
      (p.customer_id && Number(p.customer_id) === Number(currentUser.id)) ||
      (currentUser.phone && p.contact_phone && String(currentUser.phone).trim() === String(p.contact_phone).trim())
    );
    return isOwner;
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF', color: '#0F172A', fontFamily: 'var(--font-sans, sans-serif)' }}>
      <Navbar />

      {/* HERO SECTION SWISS ATHLETIC */}
      <section style={{
        backgroundColor: '#F8F9FA',
        borderBottom: '1px solid #E2E8F0',
        padding: '36px 24px'
      }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#ECFDF5',
              color: '#047857',
              border: '1px solid #A7F3D0',
              padding: '3px 8px',
              borderRadius: '2px',
              fontSize: '11px',
              fontWeight: '700',
              fontFamily: 'var(--font-mono, monospace)',
              marginBottom: '10px'
            }}>
              ● MATCHMAKING & SCOUTING SYSTEM 2026
            </div>
            <h1 style={{ fontSize: '28px', fontWeight: '900', letterSpacing: '-0.5px', color: '#0A3D24', margin: '0 0 8px 0' }}>
              Bản Đồ Ghép Trận & Tìm Đối Sân Phủi
            </h1>
            <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '640px', margin: 0, lineHeight: '1.6' }}>
              Đăng kèo giao lưu hoặc tuyển quân tức thì theo tọa độ GPS sân bóng. Chủ động thỏa thuận tiền sân và kết nối trực tiếp qua Zalo / Số điện thoại.
            </p>
          </div>

          <button
            onClick={() => {
              const token = localStorage.getItem('customer_token') || localStorage.getItem('token');
              if (!token) {
                showAlert({
                  title: 'Yêu cầu đăng nhập',
                  message: 'Vui lòng đăng nhập để đăng bài tìm đối thủ hoặc tuyển quân!',
                  type: 'warning'
                }).then(() => navigate('/login'));
                return;
              }
              setShowCreateModal(true);
            }}
            style={{
              backgroundColor: '#059669',
              color: '#FFFFFF',
              border: '1px solid #047857',
              padding: '11px 22px',
              fontSize: '13px',
              fontWeight: '700',
              borderRadius: '4px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)'
            }}
          >
            <span style={{ fontSize: '16px' }}>+</span> Đăng Kèo Lên Bản Đồ &rarr;
          </button>
        </div>
      </section>

      {/* MAIN CONTAINER */}
      <main style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '24px 20px', flex: 1 }}>
        {/* THANH ĐIỀU KHIỂN & BỘ LỌC SWISS */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '4px',
          padding: '12px 16px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
        }}>
          {/* SWITCHER CHẾ ĐỘ XEM */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1px',
            backgroundColor: '#E2E8F0',
            border: '1px solid #E2E8F0',
            borderRadius: '4px',
            overflow: 'hidden'
          }}>
            <button
              onClick={() => setViewMode('map')}
              style={{
                padding: '6px 14px',
                border: 'none',
                backgroundColor: viewMode === 'map' ? '#059669' : '#FFFFFF',
                color: viewMode === 'map' ? '#FFFFFF' : '#475569',
                fontWeight: viewMode === 'map' ? '700' : '500',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              🗺️ Bản Đồ (Map)
            </button>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '6px 14px',
                border: 'none',
                backgroundColor: viewMode === 'list' ? '#059669' : '#FFFFFF',
                color: viewMode === 'list' ? '#FFFFFF' : '#475569',
                fontWeight: viewMode === 'list' ? '700' : '500',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              📋 Danh Sách ({displayedPosts.length})
            </button>
          </div>

          {/* BỘ LỌC NHANH THỤY SĨ */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '12px' }}
            >
              <option value="all">Tất Cả Kèo (Đối & Tuyển)</option>
              <option value="team_vs_team">⚽ Tìm Đối Thủ (Đội vs Đội)</option>
              <option value="need_players">🏃 Tuyển Quân / Đá Ghép</option>
            </select>

            <select
              value={filterPitchType}
              onChange={(e) => setFilterPitchType(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '12px' }}
            >
              <option value="all">Mọi Loại Sân</option>
              <option value="Sân 5">Sân 5 Người</option>
              <option value="Sân 7">Sân 7 Người</option>
              <option value="Sân 11">Sân 11 Người</option>
              <option value="Futsal">Futsal Sàn Gỗ</option>
            </select>

            <select
              value={filterSkill}
              onChange={(e) => setFilterSkill(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '12px' }}
            >
              <option value="all">Mọi Trình Độ</option>
              <option value="vui_ve">Vui Vẻ / Dưỡng Sinh</option>
              <option value="trung_binh">Trung Bình</option>
              <option value="kha">Khá / Tốc Độ</option>
              <option value="ban_chuyen">Bán Chuyên / Phủi Cứng</option>
            </select>
          </div>
        </div>

        {/* KÈO CỦA BẠN (NẾU CÓ) */}
        {myPosts.length > 0 && (
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #059669',
            borderRadius: '4px',
            padding: '16px 20px',
            marginBottom: '24px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#0A3D24' }}>
                  KÈO DO BẠN ĐÃ ĐĂNG ({myPosts.length})
                </h3>
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Bạn có thể bấm "Khóa Kèo" khi đã tìm thấy đối hoặc "Xóa Bài" bất cứ lúc nào.
                </span>
              </div>
              <span style={{
                backgroundColor: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
                padding: '2px 8px',
                borderRadius: '2px',
                fontSize: '11px',
                fontWeight: '700',
                fontFamily: 'var(--font-mono, monospace)'
              }}>
                {currentUser?.full_name || currentUser?.phone}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
              {myPosts.map((post) => (
                <MatchPostCard
                  key={`my-${post.id}`}
                  post={post}
                  currentUser={currentUser}
                  onClose={handleClosePost}
                  onDelete={handleDeletePost}
                  onAdjustSlots={handleAdjustSlots}
                  onJoin={handleJoinPost}
                  onLeave={handleLeavePost}
                  onDeposit={handleParticipantDeposit}
                  onParticipantStatus={handleParticipantStatus}
                  getSkillBadge={getSkillBadge}
                  getPriceShareLabel={getPriceShareLabel}
                  isMyPostHighlight={true}
                />
              ))}
            </div>
          </div>
        )}

        {/* NỘI DUNG CHÍNH: BẢN ĐỒ HOẶC DANH SÁCH */}
        {viewMode === 'map' ? (
          <div>
            <div style={{
              height: '560px',
              width: '100%',
              borderRadius: '4px',
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              marginBottom: '28px',
              boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)'
            }}>
              <MatchmakingMap
                posts={displayedPosts}
                filterType={filterType}
                filterPitchType={filterPitchType}
              />
            </div>

            <div>
              <div style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '10px', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                  Kèo Thi Đấu Nổi Bật Gần Đây
                </h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                {displayedPosts.slice(0, 6).map((post) => (
                  <MatchPostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    onClose={handleClosePost}
                    onDelete={handleDeletePost}
                    onAdjustSlots={handleAdjustSlots}
                    onJoin={handleJoinPost}
                    onLeave={handleLeavePost}
                    onDeposit={handleParticipantDeposit}
                    onParticipantStatus={handleParticipantStatus}
                    getSkillBadge={getSkillBadge}
                    getPriceShareLabel={getPriceShareLabel}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {loading ? (
              <p style={{ textAlign: 'center', padding: '40px', color: '#64748B', fontFamily: 'var(--font-mono, monospace)' }}>
                Đang tải danh sách bài đăng ghép trận...
              </p>
            ) : displayedPosts.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '48px 20px',
                backgroundColor: '#FFFFFF',
                borderRadius: '4px',
                border: '1px solid #E2E8F0'
              }}>
                <div style={{ fontSize: '32px', marginBottom: '10px' }}>⚽</div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0A3D24', marginBottom: '6px' }}>
                  Chưa có kèo nào phù hợp với bộ lọc
                </h3>
                <p style={{ color: '#64748B', fontSize: '13px', marginBottom: '16px' }}>
                  Hãy là người đầu tiên đăng bài để tìm đối thủ hoặc tuyển quân!
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  style={{
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  + Đăng Kèo Mới Ngay
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                {displayedPosts.map((post) => (
                  <MatchPostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    onClose={handleClosePost}
                    onDelete={handleDeletePost}
                    onAdjustSlots={handleAdjustSlots}
                    onJoin={handleJoinPost}
                    onLeave={handleLeavePost}
                    onDeposit={handleParticipantDeposit}
                    onParticipantStatus={handleParticipantStatus}
                    getSkillBadge={getSkillBadge}
                    getPriceShareLabel={getPriceShareLabel}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODAL ĐĂNG KÈO MỚI SWISS ATHLETIC */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '4px',
            border: '1px solid #CBD5E1',
            borderTop: '4px solid #059669',
            maxWidth: '560px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid #E2E8F0',
              paddingBottom: '14px',
              marginBottom: '16px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0A3D24' }}>
                  🤝 Đăng Kèo Ghép Trận / Tuyển Quân
                </h3>
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Tự động ghim tọa độ lên Bản Đồ Ghép Trận GPS
                </span>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '22px',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '2px 8px'
                }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreatePost}>
              {/* 1. MỤC ĐÍCH ĐĂNG KÈO */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                  1. Mục đích đăng kèo *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, post_type: 'team_vs_team' }))}
                    style={{
                      padding: '8px',
                      borderRadius: '4px',
                      border: '1px solid',
                      borderColor: formData.post_type === 'team_vs_team' ? '#047857' : '#E2E8F0',
                      backgroundColor: formData.post_type === 'team_vs_team' ? '#ECFDF5' : '#FFFFFF',
                      color: formData.post_type === 'team_vs_team' ? '#047857' : '#475569',
                      fontWeight: formData.post_type === 'team_vs_team' ? '700' : '500',
                      fontSize: '12px'
                    }}
                  >
                    ⚽ Đội vs Đội (Tìm Đối)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, post_type: 'need_players' }))}
                    style={{
                      padding: '8px',
                      borderRadius: '4px',
                      border: '1px solid',
                      borderColor: formData.post_type === 'need_players' ? '#047857' : '#E2E8F0',
                      backgroundColor: formData.post_type === 'need_players' ? '#ECFDF5' : '#FFFFFF',
                      color: formData.post_type === 'need_players' ? '#047857' : '#475569',
                      fontWeight: formData.post_type === 'need_players' ? '700' : '500',
                      fontSize: '12px'
                    }}
                  >
                    🏃 Tuyển Quân (Cần Người Đá)
                  </button>
                </div>
              </div>

              {/* 2. LOẠI SÂN THI ĐẤU */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                  2. Loại sân thi đấu *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {['Sân 5', 'Sân 7', 'Sân 11', 'Futsal'].map((stype) => (
                    <button
                      key={stype}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, pitch_type: stype }))}
                      style={{
                        padding: '6px 4px',
                        borderRadius: '4px',
                        border: '1px solid',
                        borderColor: formData.pitch_type === stype ? '#047857' : '#E2E8F0',
                        backgroundColor: formData.pitch_type === stype ? '#059669' : '#FFFFFF',
                        color: formData.pitch_type === stype ? '#FFFFFF' : '#475569',
                        fontWeight: formData.pitch_type === stype ? '700' : '500',
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono, monospace)'
                      }}
                    >
                      {stype}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. VỊ TRÍ SÂN BÓNG / GOOGLE MAPS */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
                  3. Tên sân & Khu vực thi đấu *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: Sân Chuyên Việt - Cẩm Lệ, Đà Nẵng"
                  value={formData.pitch_address}
                  onChange={(e) => setFormData((prev) => ({ ...prev, pitch_address: e.target.value }))}
                  style={{ width: '100%', marginBottom: '8px' }}
                />

                <input
                  type="text"
                  placeholder="Link Google Maps (tùy chọn): https://maps.app.goo.gl/..."
                  value={formData.google_maps_url}
                  onChange={(e) => setFormData((prev) => ({ ...prev, google_maps_url: e.target.value }))}
                  style={{ width: '100%' }}
                />
              </div>

              {/* 3B. THỜI GIAN THI ĐẤU (CHỌN LỊCH & KHUNG GIỜ) */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                  🗓️ Lịch & Khung giờ thi đấu (tùy chọn)
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginBottom: '3px' }}>Ngày đá</div>
                    <input
                      type="date"
                      value={formData.match_date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, match_date: e.target.value }))}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginBottom: '3px' }}>Giờ bắt đầu</div>
                    <input
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData((prev) => ({ ...prev, start_time: e.target.value }))}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginBottom: '3px' }}>Giờ kết thúc</div>
                    <input
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData((prev) => ({ ...prev, end_time: e.target.value }))}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
              </div>

              {/* 4. KÈO CƯA TIỀN & TRÌNH ĐỘ */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
                    4. Kèo cưa tiền sân *
                  </label>
                  <select
                    value={formData.price_share_type}
                    onChange={(e) => setFormData((prev) => ({ ...prev, price_share_type: e.target.value }))}
                    style={{ width: '100%' }}
                  >
                    <option value="50_50">Chia đôi (50/50)</option>
                    <option value="loser_all">Thua chịu toàn bộ (100%)</option>
                    <option value="loser_60_40">Thua chịu phần hơn (60/40)</option>
                    <option value="host_free">Chủ nhà bao sân 100%</option>
                    <option value="per_person">Chia tiền đầu người</option>
                    <option value="free">Đá miễn phí (Đội bao)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
                    5. Trình độ đội bạn *
                  </label>
                  <select
                    value={formData.skill_level}
                    onChange={(e) => setFormData((prev) => ({ ...prev, skill_level: e.target.value }))}
                    style={{ width: '100%' }}
                  >
                    <option value="vui_ve">Vui vẻ / Dưỡng sinh</option>
                    <option value="trung_binh">Trung bình</option>
                    <option value="kha">Khá / Bắt bóng nhanh</option>
                    <option value="ban_chuyen">Bán chuyên / Phủi cứng</option>
                  </select>
                </div>
              </div>

              {/* Số lượng & vị trí tuyển nếu là need_players (ST-41) */}
              {formData.post_type === 'need_players' && (
                <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '10px', marginBottom: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
                      Số lượng cần tuyển *
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, slots_needed: Math.max(1, Number(prev.slots_needed || 1) - 1) }))}
                        style={{ width: '32px', height: '34px', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 800, cursor: 'pointer' }}
                      >−</button>
                      <input
                        type="number"
                        min="1"
                        max="22"
                        value={formData.slots_needed}
                        onChange={(e) => setFormData(prev => ({ ...prev, slots_needed: Math.min(22, Math.max(1, Number(e.target.value) || 1)) }))}
                        style={{ width: '54px', textAlign: 'center', fontWeight: 800 }}
                      />
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, slots_needed: Math.min(22, Number(prev.slots_needed || 1) + 1) }))}
                        style={{ width: '32px', height: '34px', borderRadius: '4px', border: '1px solid #059669', background: '#ecfdf5', color: '#047857', fontWeight: 800, cursor: 'pointer' }}
                      >+</button>
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
                      Vị trí cần tuyển gấp
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Cần 1 Thủ Môn + 2 Hậu vệ cánh"
                      value={formData.positions_needed}
                      onChange={(e) => setFormData((prev) => ({ ...prev, positions_needed: e.target.value }))}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
              )}

              {/* CỌC TIỀN THAM GIA (ST-41) */}
              <div style={{
                backgroundColor: '#FFFBEB',
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #FDE68A',
                marginBottom: '14px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#92400E', marginBottom: '8px' }}>
                  💰 Yêu Cầu Cọc Tiền Tham Gia (Tùy chọn — để 0 nếu không cần cọc)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#78350F', marginBottom: '2px' }}>
                      Số tiền cọc (VNĐ)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      placeholder="VD: 50000"
                      value={formData.deposit_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, deposit_amount: e.target.value }))}
                      style={{ width: '100%', background: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#78350F', marginBottom: '2px' }}>
                      Thông tin nhận cọc (STK / Ngân hàng / MoMo)
                    </label>
                    <input
                      type="text"
                      placeholder="VD: MB Bank 0905123456 - Nguyen Van A"
                      value={formData.deposit_info}
                      onChange={(e) => setFormData(prev => ({ ...prev, deposit_info: e.target.value }))}
                      style={{ width: '100%', background: '#fff' }}
                    />
                  </div>
                </div>
              </div>

              {/* THÔNG TIN LIÊN HỆ */}
              <div style={{
                backgroundColor: '#F8F9FA',
                padding: '12px',
                borderRadius: '4px',
                border: '1px solid #E2E8F0',
                marginBottom: '14px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '8px' }}>
                  📞 Thông Tin Liên Hệ & Trao Đổi
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#64748B', marginBottom: '2px' }}>
                      Tên người liên hệ *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Anh Huy"
                      value={formData.contact_name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, contact_name: e.target.value }))}
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#64748B', marginBottom: '2px' }}>
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="VD: 0945098987"
                      value={formData.contact_phone}
                      onChange={(e) => setFormData((prev) => ({ ...prev, contact_phone: e.target.value }))}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#64748B', marginBottom: '2px' }}>
                    Số Zalo trao đổi (Mặc định theo SĐT)
                  </label>
                  <input
                    type="tel"
                    placeholder={formData.contact_phone || "Nhập số điện thoại Zalo..."}
                    value={formData.zalo_link}
                    onChange={(e) => setFormData((prev) => ({ ...prev, zalo_link: e.target.value }))}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              {/* LỜI NHẮN */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>
                  Lời nhắn giao lưu / Giới thiệu đội bóng
                </label>
                <textarea
                  rows="2"
                  placeholder="VD: Đội văn phòng đá dưỡng sinh, không xoạc, ưu tiên giao lưu rèn luyện sức khỏe..."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  style={{ width: '100%' }}
                />
              </div>

              {/* SUBMIT BUTTONS */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    fontWeight: '600',
                    color: '#475569',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    border: '1px solid #047857',
                    padding: '8px 20px',
                    borderRadius: '4px',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: submitting ? 'not-allowed' : 'pointer'
                  }}
                >
                  {submitting ? 'Đang Đăng Kèo...' : 'Đăng Lên Bản Đồ Ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-component thẻ bài đăng kèo chuẩn Thụy Sĩ (ST-41: số lượng tuyển, tham gia, uy tín & cọc)
function MatchPostCard({
  post,
  currentUser,
  onClose,
  onDelete,
  onAdjustSlots,
  onJoin,
  onLeave,
  onDeposit,
  onParticipantStatus,
  getSkillBadge,
  getPriceShareLabel,
  isMyPostHighlight = false
}) {
  const skill = getSkillBadge(post.skill_level);
  const isMatched = post.status === 'matched';
  const isExpired = post.status === 'expired';
  const isClosed = isMatched || isExpired;
  const [copiedZalo, setCopiedZalo] = useState(false);
  const [joinNote, setJoinNote] = useState('');
  const [showJoinInput, setShowJoinInput] = useState(false);
  const zaloPhone = post.zalo_link || post.contact_phone;

  const participants = Array.isArray(post.participants) ? post.participants : [];
  const activeParticipants = participants.filter(p => p.status === 'joined' || p.status === 'completed');
  const slotsNeeded = Math.max(1, Number(post.slots_needed || 1));
  const slotsFilled = Number(post.slots_filled ?? activeParticipants.length);
  const depositAmount = Number(post.deposit_amount || 0);
  const authorRep = Number(post.author_reputation ?? 100);

  const myParticipation = currentUser
    ? participants.find(p => Number(p.customer_id) === Number(currentUser.id) && p.status === 'joined')
    : null;

  const handleCopyZalo = (e) => {
    e.preventDefault();
    if (!zaloPhone) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(zaloPhone).then(() => {
          setCopiedZalo(true);
          setTimeout(() => setCopiedZalo(false), 2000);
        }).catch(() => fallbackCopy());
      } else {
        fallbackCopy();
      }
    } catch {
      fallbackCopy();
    }
  };

  const fallbackCopy = () => {
    const ta = document.createElement('textarea');
    ta.value = zaloPhone;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      setCopiedZalo(true);
      setTimeout(() => setCopiedZalo(false), 2000);
    } catch (err) {}
    document.body.removeChild(ta);
  };

  const isOwner = Boolean(
    currentUser && (
      currentUser.role === 'admin' ||
      currentUser.role === 'staff' ||
      (post.customer_id && Number(post.customer_id) === Number(currentUser.id)) ||
      (currentUser.phone && post.contact_phone && String(currentUser.phone).trim() === String(post.contact_phone).trim())
    )
  );

  const ggMapsLink =
    post.google_maps_url ||
    (post.latitude && post.longitude ? `https://www.google.com/maps?q=${post.latitude},${post.longitude}` : null);

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '4px',
        padding: '16px',
        border: '1px solid #E2E8F0',
        borderTop: isMyPostHighlight ? '3px solid #059669' : (isClosed ? '3px solid #94A3B8' : '3px solid #059669'),
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
        opacity: isClosed ? 0.75 : 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative'
      }}
    >
      <div>
        {/* HEADER BADGE */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span
              style={{
                backgroundColor: post.post_type === 'team_vs_team' ? '#EFF6FF' : '#FFFBEB',
                color: post.post_type === 'team_vs_team' ? '#1D4ED8' : '#B45309',
                border: `1px solid ${post.post_type === 'team_vs_team' ? '#BFDBFE' : '#FDE68A'}`,
                padding: '2px 6px',
                borderRadius: '2px',
                fontSize: '11px',
                fontWeight: '700',
                fontFamily: 'var(--font-mono, monospace)'
              }}
            >
              {post.post_type === 'team_vs_team' ? '⚽ ĐỘI VS ĐỘI' : '🏃 TUYỂN QUÂN'}
            </span>

            <span
              style={{
                backgroundColor: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
                padding: '2px 6px',
                borderRadius: '2px',
                fontSize: '11px',
                fontWeight: '700',
                fontFamily: 'var(--font-mono, monospace)'
              }}
            >
              {post.pitch_type || 'SÂN 5'}
            </span>

            {isOwner && (
              <span
                style={{
                  backgroundColor: '#F1F5F9',
                  color: '#0F172A',
                  border: '1px solid #CBD5E1',
                  padding: '2px 6px',
                  borderRadius: '2px',
                  fontSize: '10px',
                  fontWeight: '700',
                  fontFamily: 'var(--font-mono, monospace)'
                }}
              >
                CỦA BẠN
              </span>
            )}
          </div>

          {isMatched ? (
            <span style={{ backgroundColor: '#F1F5F9', color: '#64748B', fontSize: '10px', padding: '2px 6px', borderRadius: '2px', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>
              ĐÃ CÓ ĐỐI
            </span>
          ) : (
            <span style={{ backgroundColor: '#ECFDF5', color: '#047857', fontSize: '10px', padding: '2px 6px', borderRadius: '2px', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>
              ● ĐANG TÌM
            </span>
          )}
        </div>

        {/* TIÊU ĐỀ */}
        <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A', margin: '0 0 8px 0', lineHeight: '1.4' }}>
          {post.title}
        </h3>

        {/* VỊ TRÍ / GOOGLE MAPS */}
        <div style={{
          backgroundColor: '#F8F9FA',
          padding: '8px 10px',
          borderRadius: '4px',
          marginBottom: '10px',
          border: '1px solid #E2E8F0',
          fontSize: '12px'
        }}>
          <div style={{ fontWeight: '600', color: '#0F172A' }}>
            📍 {post.pitch_address || post.pitch_name || 'Vị trí theo bản đồ'}
          </div>
          {(() => {
            const rawDate = post.match_date ? String(post.match_date).split('T')[0] : '';
            let formattedDate = '';
            if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
              const [y, m, d] = rawDate.split('-');
              formattedDate = `${d}/${m}/${y}`;
            }
            const startT = post.start_time ? String(post.start_time).substring(0, 5) : '';
            const endT = post.end_time ? String(post.end_time).substring(0, 5) : '';
            const timeText = startT ? (endT ? `${startT} - ${endT}` : startT) : '';
            if (!formattedDate && !timeText) return null;
            return (
              <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '11px' }}>
                {formattedDate && (
                  <span style={{ color: '#475569', fontWeight: '600' }}>📅 {formattedDate}</span>
                )}
                {timeText && (
                  <span style={{ color: '#059669', fontWeight: '700', fontFamily: 'var(--font-mono, monospace)' }}>⏰ {timeText}</span>
                )}
              </div>
            );
          })()}
          {ggMapsLink && (
            <div style={{ marginTop: '2px' }}>
              <a
                href={ggMapsLink}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '11px', color: '#059669', fontWeight: '700', textDecoration: 'underline' }}
              >
                Mở Google Maps &rarr;
              </a>
            </div>
          )}
        </div>

        {/* THÔNG SỐ KÈO */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
          <span
            style={{
              backgroundColor: skill.bg,
              color: skill.color,
              border: `1px solid ${skill.border}`,
              padding: '2px 6px',
              borderRadius: '2px',
              fontSize: '11px',
              fontWeight: '600',
              fontFamily: 'var(--font-mono, monospace)'
            }}
          >
            {skill.label}
          </span>

          <span
            style={{
              backgroundColor: '#F1F5F9',
              color: '#334155',
              border: '1px solid #E2E8F0',
              padding: '2px 6px',
              borderRadius: '2px',
              fontSize: '11px',
              fontWeight: '600',
              fontFamily: 'var(--font-mono, monospace)'
            }}
          >
            {getPriceShareLabel(post.price_share_type)}
          </span>

          {post.positions_needed && (
            <span
              style={{
                backgroundColor: '#FDF4FF',
                color: '#86198F',
                border: '1px solid #F5D0FE',
                padding: '2px 6px',
                borderRadius: '2px',
                fontSize: '11px',
                fontWeight: '600',
                fontFamily: 'var(--font-mono, monospace)'
              }}
            >
              {post.positions_needed}
            </span>
          )}
        </div>

        {/* LỜI NHẮN */}
        {post.description && (
          <p style={{ fontSize: '12px', color: '#64748B', fontStyle: 'italic', margin: '0 0 10px 0', lineHeight: '1.4' }}>
            "{post.description}"
          </p>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '11.5px', color: '#64748B', marginBottom: '10px' }}>
          <span>
            Người đăng: <b style={{ color: '#0F172A' }}>{post.contact_name}</b>
          </span>
          <span style={{
            padding: '2px 7px',
            borderRadius: '999px',
            fontWeight: 800,
            fontSize: '11px',
            background: authorRep >= 80 ? '#ECFDF5' : authorRep >= 50 ? '#FFFBEB' : '#FEF2F2',
            color: authorRep >= 80 ? '#047857' : authorRep >= 50 ? '#B45309' : '#B91C1C',
            border: `1px solid ${authorRep >= 80 ? '#A7F3D0' : authorRep >= 50 ? '#FDE68A' : '#FECACA'}`
          }}>
            ⭐ Uy tín: {authorRep}/100
          </span>
        </div>

        {/* KHỐI SỐ LƯỢNG SLOT & CỌC TIỀN (ST-41) */}
        <div style={{
          backgroundColor: '#F8FAFC',
          border: '1px solid #E2E8F0',
          borderRadius: '6px',
          padding: '8px 10px',
          marginBottom: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: slotsFilled >= slotsNeeded ? '#059669' : '#0F172A' }}>
              👥 {post.post_type === 'need_players' ? `Tuyển quân: ${slotsFilled}/${slotsNeeded} người` : `Nhận kèo: ${slotsFilled}/${slotsNeeded} đội`}
            </span>
            {isOwner && post.post_type === 'need_players' && !isExpired && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <button
                  type="button"
                  disabled={slotsNeeded <= Math.max(1, slotsFilled)}
                  onClick={() => onAdjustSlots && onAdjustSlots(post.id, slotsNeeded - 1)}
                  style={{
                    width: '24px', height: '24px', borderRadius: '4px', border: '1px solid #cbd5e1',
                    background: '#fff', fontWeight: 800, cursor: slotsNeeded <= Math.max(1, slotsFilled) ? 'not-allowed' : 'pointer',
                    opacity: slotsNeeded <= Math.max(1, slotsFilled) ? 0.45 : 1
                  }}
                  title="Giảm số lượng cần tuyển"
                >−</button>
                <span style={{ fontSize: '11.5px', fontWeight: 800, minWidth: '22px', textAlign: 'center' }}>{slotsNeeded}</span>
                <button
                  type="button"
                  disabled={slotsNeeded >= 22}
                  onClick={() => onAdjustSlots && onAdjustSlots(post.id, slotsNeeded + 1)}
                  style={{
                    width: '24px', height: '24px', borderRadius: '4px', border: '1px solid #059669',
                    background: '#ecfdf5', color: '#047857', fontWeight: 800, cursor: slotsNeeded >= 22 ? 'not-allowed' : 'pointer'
                  }}
                  title="Tăng số lượng cần tuyển"
                >+</button>
              </div>
            )}
          </div>

          {depositAmount > 0 && (
            <div style={{ fontSize: '11.5px', color: '#92400E', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '4px', padding: '5px 8px' }}>
              <div>💰 <b>Yêu cầu cọc: {depositAmount.toLocaleString('vi-VN')} đ</b></div>
              {post.deposit_info && <div style={{ fontSize: '11px', marginTop: '2px' }}>STK / Nhận cọc: <b>{post.deposit_info}</b></div>}
            </div>
          )}

          {/* DANH SÁCH NGƯỜI ĐÃ THAM GIA */}
          {participants.length > 0 && (
            <div style={{ borderTop: '1px dashed #CBD5E1', paddingTop: '6px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>
                Danh sách đã tham gia ({participants.length}):
              </div>
              {participants.map((pt) => {
                const isMe = currentUser && Number(pt.customer_id) === Number(currentUser.id);
                const ptRep = Number(pt.reputation_score ?? 100);
                return (
                  <div
                    key={pt.id}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '6px 8px',
                      fontSize: '11.5px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span>
                        <b>{pt.participant_name}</b> ({pt.participant_phone})
                        <span style={{ marginLeft: '6px', color: ptRep >= 80 ? '#059669' : '#B45309', fontWeight: 700 }}>⭐{ptRep}</span>
                      </span>
                      {depositAmount > 0 && (
                        <span style={{
                          padding: '1px 6px',
                          borderRadius: '3px',
                          fontSize: '10px',
                          fontWeight: 700,
                          background: pt.deposit_status === 'confirmed' ? '#ECFDF5' : pt.deposit_status === 'submitted' ? '#EFF6FF' : '#FEF2F2',
                          color: pt.deposit_status === 'confirmed' ? '#047857' : pt.deposit_status === 'submitted' ? '#1D4ED8' : '#B91C1C'
                        }}>
                          {pt.deposit_status === 'confirmed' ? '✓ Đã nhận cọc' : pt.deposit_status === 'submitted' ? '⏳ Đã báo chuyển cọc' : 'Chưa cọc'}
                        </span>
                      )}
                    </div>
                    {pt.note && <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Ghi chú: {pt.note}</div>}

                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '5px' }}>
                      {isMe && depositAmount > 0 && pt.deposit_status === 'pending' && pt.status === 'joined' && (
                        <button
                          type="button"
                          onClick={() => onDeposit && onDeposit(post.id, pt.id, 'submitted')}
                          style={{ padding: '2px 7px', fontSize: '10.5px', fontWeight: 700, borderRadius: '4px', border: 'none', background: '#2563EB', color: '#fff', cursor: 'pointer' }}
                        >
                          📤 Tôi đã chuyển cọc
                        </button>
                      )}
                      {isOwner && depositAmount > 0 && pt.deposit_status !== 'confirmed' && pt.status === 'joined' && (
                        <button
                          type="button"
                          onClick={() => onDeposit && onDeposit(post.id, pt.id, 'confirmed')}
                          style={{ padding: '2px 7px', fontSize: '10.5px', fontWeight: 700, borderRadius: '4px', border: 'none', background: '#059669', color: '#fff', cursor: 'pointer' }}
                        >
                          ✓ Xác nhận cọc
                        </button>
                      )}
                      {isOwner && pt.status === 'joined' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onParticipantStatus && onParticipantStatus(post, pt, 'completed')}
                            style={{ padding: '2px 7px', fontSize: '10.5px', fontWeight: 700, borderRadius: '4px', border: '1px solid #059669', background: '#ECFDF5', color: '#047857', cursor: 'pointer' }}
                          >
                            ✓ Đá xong (+2đ)
                          </button>
                          <button
                            type="button"
                            onClick={() => onParticipantStatus && onParticipantStatus(post, pt, 'no_show')}
                            style={{ padding: '2px 7px', fontSize: '10.5px', fontWeight: 700, borderRadius: '4px', border: '1px solid #FCA5A5', background: '#FEF2F2', color: '#B91C1C', cursor: 'pointer' }}
                          >
                            🚫 Bùng kèo
                          </button>
                        </>
                      )}
                      {pt.status === 'completed' && (
                        <span style={{ fontSize: '10.5px', color: '#059669', fontWeight: 700 }}>✓ Đã hoàn thành (+2 uy tín)</span>
                      )}
                      {pt.status === 'no_show' && (
                        <span style={{ fontSize: '10.5px', color: '#DC2626', fontWeight: 700 }}>🚫 Bùng kèo ({pt.reputation_delta} uy tín)</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div>
        {/* NÚT THAM GIA / HỦY THAM GIA (ST-41) */}
        {!isOwner && !isExpired && (
          <div style={{ marginBottom: '8px' }}>
            {myParticipation ? (
              <button
                type="button"
                onClick={() => onLeave && onLeave(post)}
                style={{
                  width: '100%',
                  backgroundColor: '#FEF2F2',
                  color: '#DC2626',
                  border: '1px solid #FCA5A5',
                  padding: '7px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ✕ Hủy Tham Gia (Trừ {post.post_type === 'need_players' ? '-5' : '-15'} uy tín)
              </button>
            ) : !isClosed ? (
              showJoinInput ? (
                <div style={{ display: 'flex', gap: '5px' }}>
                  <input
                    type="text"
                    placeholder="Ghi chú (vị trí / tên đội)..."
                    value={joinNote}
                    onChange={(e) => setJoinNote(e.target.value)}
                    style={{ flex: 1, padding: '6px 8px', fontSize: '12px', borderRadius: '4px', border: '1px solid #059669' }}
                  />
                  <button
                    type="button"
                    onClick={() => { onJoin && onJoin(post, joinNote); setJoinNote(''); setShowJoinInput(false); }}
                    style={{ padding: '6px 10px', borderRadius: '4px', border: 'none', background: '#059669', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Gửi
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowJoinInput(false)}
                    style={{ padding: '6px 8px', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '12px', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowJoinInput(true)}
                  style={{
                    width: '100%',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '8px',
                    borderRadius: '4px',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  🤝 {post.post_type === 'need_players' ? 'Tham Gia Tuyển Quân' : 'Nhận Kèo Đá Giao Lưu'}
                </button>
              )
            ) : null}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          <a
            href={`tel:${post.contact_phone}`}
            style={{
              textAlign: 'center',
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              padding: '7px',
              borderRadius: '4px',
              textDecoration: 'none',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px'
            }}
          >
            📞 Gọi Ngay
          </a>

          <button
            type="button"
            onClick={handleCopyZalo}
            style={{
              textAlign: 'center',
              backgroundColor: copiedZalo ? '#059669' : '#0068FF',
              color: '#FFFFFF',
              padding: '7px',
              borderRadius: '4px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              transition: 'background-color 0.15s ease'
            }}
          >
            {copiedZalo ? '✓ Đã Chép' : 'Copy Zalo'}
          </button>
        </div>

        {/* OWNER ACTIONS */}
        {isOwner && (
          <div style={{ display: 'flex', gap: '6px', marginTop: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '8px' }}>
            {!isClosed && (
              <button
                type="button"
                onClick={() => onClose(post.id)}
                style={{
                  flex: 1,
                  backgroundColor: '#FFFBEB',
                  color: '#B45309',
                  border: '1px solid #FDE68A',
                  padding: '5px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Khóa Kèo
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              style={{
                flex: isClosed ? 1 : 'none',
                minWidth: isClosed ? 'auto' : '80px',
                backgroundColor: 'transparent',
                color: '#DC2626',
                border: '1px solid #FECACA',
                padding: '5px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Xóa Bài
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MatchmakingPage;
