import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import axiosClient from '../api/axiosClient';
import { useConfirm } from '../context/ConfirmContext';
import { useSocket } from '../context/SocketContext';

function MatchmakingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showAlert, showConfirm } = useConfirm();
  const { on, off } = useSocket();

  // Danh sách bài đăng & bộ lọc
  const [posts, setPosts] = useState([]);
  const [pitches, setPitches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Bộ lọc
  const [filterType, setFilterType] = useState('all'); // 'all', 'team_vs_team', 'need_players'
  const [filterDate, setFilterDate] = useState('all'); // 'all', 'today', 'tomorrow'
  const [filterSkill, setFilterSkill] = useState('all'); // 'all', 'vui_ve', 'trung_binh', 'kha', 'ban_chuyen'
  const [showClosed, setShowClosed] = useState(false);

  // Người dùng hiện tại
  const [currentUser, setCurrentUser] = useState(null);

  // Modal tạo bài đăng
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    booking_id: '',
    pitch_id: '',
    pitch_name: '',
    pitch_address: '',
    post_type: 'team_vs_team',
    title: '',
    match_date: '',
    start_time: '18:00',
    end_time: '19:30',
    price_share_type: '50_50',
    skill_level: 'vui_ve',
    positions_needed: '',
    contact_name: '',
    contact_phone: '',
    zalo_link: '',
    facebook_link: '',
    description: ''
  });

  // Kiểm tra thông tin người dùng đăng nhập
  useEffect(() => {
    const savedCustomer = localStorage.getItem('customer_info');
    const savedUser = localStorage.getItem('user');
    let user = null;
    try {
      if (savedCustomer) user = JSON.parse(savedCustomer);
      else if (savedUser) user = JSON.parse(savedUser);
    } catch (e) {}

    if (user) {
      setCurrentUser(user);
      setFormData((prev) => ({
        ...prev,
        contact_name: user.full_name || '',
        contact_phone: user.phone || ''
      }));
    }
  }, []);

  // Đọc params từ URL nếu được chuyển tiếp sau khi đặt sân thành công
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const bookingId = searchParams.get('booking_id');
    const pitchId = searchParams.get('pitch_id');
    const pitchName = searchParams.get('pitch_name');
    const date = searchParams.get('date');
    const startTime = searchParams.get('start_time');
    const endTime = searchParams.get('end_time');

    if (bookingId || date || pitchName) {
      setFormData((prev) => ({
        ...prev,
        booking_id: bookingId || '',
        pitch_id: pitchId || '',
        pitch_name: pitchName || '',
        match_date: date || '',
        start_time: startTime ? startTime.substring(0, 5) : '18:00',
        end_time: endTime ? endTime.substring(0, 5) : '19:30',
        title: pitchName ? `Tìm đối giao lưu tại ${pitchName}` : ''
      }));
      setShowCreateModal(true);
    }
  }, [location.search]);

  // Tải danh sách sân bóng để chọn trong popup
  useEffect(() => {
    async function loadPitches() {
      try {
        const res = await axiosClient.get('/pitches');
        if (res.data && res.data.data) {
          setPitches(res.data.data);
        }
      } catch (err) {
        console.warn('Lỗi tải danh sách sân:', err);
      }
    }
    loadPitches();
  }, []);

  // Tải danh sách bài đăng ghép trận
  const fetchPosts = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterType !== 'all') params.post_type = filterType;
      if (filterDate !== 'all') params.date = filterDate;
      if (filterSkill !== 'all') params.skill_level = filterSkill;
      if (showClosed) params.status = 'all';

      const res = await axiosClient.get('/matchmaking', { params });
      if (res.data && res.data.data) {
        setPosts(res.data.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách bài đăng ghép trận:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [filterType, filterDate, filterSkill, showClosed]);

  // Lắng nghe WebSocket thời gian thực
  useEffect(() => {
    const handleNewPost = (newPost) => {
      setPosts((prev) => {
        // Tránh trùng lặp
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

  // Xử lý tạo bài đăng mới
  const handleCreateSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('customer_token') || localStorage.getItem('token');
    if (!token) {
      showAlert('Vui lòng đăng nhập trước khi đăng bài tìm đối thủ hoặc tuyển quân!', 'Cần Đăng Nhập', 'warning');
      navigate('/login');
      return;
    }

    if (!formData.match_date || !formData.start_time) {
      showAlert('Vui lòng chọn ngày và giờ đá bóng!', 'Thiếu Thông Tin', 'warning');
      return;
    }

    if (!formData.pitch_name && !formData.pitch_id) {
      showAlert('Vui lòng chọn hoặc nhập tên sân bóng!', 'Thiếu Thông Tin', 'warning');
      return;
    }

    if (!formData.contact_name || !formData.contact_phone) {
      showAlert('Vui lòng nhập tên người liên hệ và số điện thoại!', 'Thiếu Thông Tin', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axiosClient.post('/matchmaking', formData);
      if (res.data && res.data.success) {
        showAlert('Đăng tin ghép trận thành công! Kèo của bạn đã được đưa lên bảng tin cộng đồng.', 'Thành Công', 'success');
        setShowCreateModal(false);
        // Reset form
        setFormData({
          booking_id: '',
          pitch_id: '',
          pitch_name: '',
          pitch_address: '',
          post_type: 'team_vs_team',
          title: '',
          match_date: '',
          start_time: '18:00',
          end_time: '19:30',
          price_share_type: '50_50',
          skill_level: 'vui_ve',
          positions_needed: '',
          contact_name: currentUser?.full_name || '',
          contact_phone: currentUser?.phone || '',
          zalo_link: '',
          facebook_link: '',
          description: ''
        });
        fetchPosts();
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      showAlert(errMsg, 'Lỗi Đăng Kèo', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Đóng bài đăng (Đã tìm thấy đối)
  const handleClosePost = async (postId) => {
    const confirmed = await showConfirm(
      'Bạn có chắc chắn muốn đóng kèo này? Bài đăng sẽ chuyển sang trạng thái "Đã tìm thấy đối" để tránh người khác gọi làm phiền.',
      'Xác Nhận Đóng Kèo'
    );
    if (!confirmed) return;

    try {
      const res = await axiosClient.patch(`/matchmaking/${postId}/close`);
      if (res.data && res.data.success) {
        showAlert('Đã đóng kèo thành công!', 'Thông Báo', 'success');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || err.message, 'Lỗi', 'error');
    }
  };

  // Xóa bài đăng
  const handleDeletePost = async (postId) => {
    const confirmed = await showConfirm('Bạn có chắc chắn muốn xóa bài đăng này không?', 'Xóa Bài Đăng');
    if (!confirmed) return;

    try {
      const res = await axiosClient.delete(`/matchmaking/${postId}`);
      if (res.data && res.data.success) {
        showAlert('Đã xóa bài đăng thành công!', 'Thông Báo', 'success');
        fetchPosts();
      }
    } catch (err) {
      showAlert(err.response?.data?.message || err.message, 'Lỗi', 'error');
    }
  };

  // Helper format ngày hiển thị
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
      const dayName = days[d.getDay()];
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${dayName}, ${day}/${month}/${year}`;
    } catch (e) {
      return dateStr;
    }
  };

  // Helper nhãn trình độ
  const getSkillBadge = (level) => {
    switch (level) {
      case 'vui_ve':
        return { label: 'Vui vẻ / Dưỡng sinh', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
      case 'trung_binh':
        return { label: 'Trung bình', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
      case 'kha':
        return { label: 'Khá / Bắt bóng nhanh', bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
      case 'ban_chuyen':
        return { label: 'Bán chuyên / Phủi cứng', bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' };
      default:
        return { label: 'Tự do', bg: '#f8fafc', color: '#475569', border: '#e2e8f0' };
    }
  };

  // Helper nhãn chia tiền sân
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

  return (
    <div className="home-container" style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <Navbar />

      {/* Hero Header Bảng Tin Ghép Trận */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #047857 100%)',
          color: 'white',
          padding: '40px 20px',
          textAlign: 'center',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
        }}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.15)', padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', marginBottom: '14px' }}>
            <span>⚽</span> MẠNG XÃ HỘI THỂ THAO PHỦI 2026
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: '800', margin: '0 0 12px 0', letterSpacing: '-0.5px' }}>
            🤝 Sàn Ghép Trận & Tìm Bạn Đá Bóng Giao Hữu
          </h1>
          <p style={{ fontSize: '15px', color: '#e2e8f0', maxWidth: '720px', margin: '0 auto 24px auto', lineHeight: '1.6' }}>
            Có sân nhưng thiếu đối thủ so tài? Đến giờ đá mà đội thiếu người hay thủ môn? 
            Hãy kết nối ngay với hàng trăm đội bóng phủi và cầu thủ đang tìm kèo hôm nay!
          </p>

          <button
            onClick={() => {
              const token = localStorage.getItem('customer_token') || localStorage.getItem('token');
              if (!token) {
                showAlert('Vui lòng đăng nhập để đăng bài tìm đối thủ hoặc tuyển quân!', 'Cần Đăng Nhập', 'warning');
                navigate('/login');
                return;
              }
              setShowCreateModal(true);
            }}
            style={{
              background: '#10b981',
              color: 'white',
              border: 'none',
              padding: '13px 28px',
              fontSize: '15px',
              fontWeight: 'bold',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 6px 16px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.2s ease',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span style={{ fontSize: '18px' }}>+</span> Đăng Kèo Tìm Đối / Tuyển Quân
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '28px 16px' }}>
        {/* Thanh Bộ Lọc & Tìm Kiếm */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '18px 22px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
            marginBottom: '26px',
            border: '1px solid #e2e8f0'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Bộ lọc loại kèo */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setFilterType('all')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: filterType === 'all' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                  background: filterType === 'all' ? '#eff6ff' : 'white',
                  color: filterType === 'all' ? '#1d4ed8' : '#475569',
                  fontWeight: filterType === 'all' ? 'bold' : '500',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
              >
                🔥 Tất Cả Kèo
              </button>
              <button
                onClick={() => setFilterType('team_vs_team')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: filterType === 'team_vs_team' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                  background: filterType === 'team_vs_team' ? '#eff6ff' : 'white',
                  color: filterType === 'team_vs_team' ? '#1d4ed8' : '#475569',
                  fontWeight: filterType === 'team_vs_team' ? 'bold' : '500',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
              >
                ⚽ Tìm Đối Thủ (Đội vs Đội)
              </button>
              <button
                onClick={() => setFilterType('need_players')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: filterType === 'need_players' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                  background: filterType === 'need_players' ? '#eff6ff' : 'white',
                  color: filterType === 'need_players' ? '#1d4ed8' : '#475569',
                  fontWeight: filterType === 'need_players' ? 'bold' : '500',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
              >
                🏃 Tuyển Quân / Đá Ghép
              </button>
            </div>

            {/* Các dropdown lọc nhanh */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              {/* Lọc theo ngày */}
              <select
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  color: '#334155',
                  background: 'white'
                }}
              >
                <option value="all">📅 Mọi Ngày Đá</option>
                <option value="today">⚡ Hôm Nay</option>
                <option value="tomorrow">🌤️ Ngày Mai</option>
              </select>

              {/* Lọc theo trình độ */}
              <select
                value={filterSkill}
                onChange={(e) => setFilterSkill(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  color: '#334155',
                  background: 'white'
                }}
              >
                <option value="all">🏅 Mọi Trình Độ</option>
                <option value="vui_ve">🌱 Vui vẻ / Dưỡng sinh</option>
                <option value="trung_binh">⚡ Trung bình</option>
                <option value="kha">🔥 Khá</option>
                <option value="ban_chuyen">🏆 Bán chuyên / Phủi cứng</option>
              </select>

              {/* Toggle xem cả bài đã đóng */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748b', cursor: 'pointer', marginLeft: '6px' }}>
                <input
                  type="checkbox"
                  checked={showClosed}
                  onChange={(e) => setShowClosed(e.target.checked)}
                />
                Xem kèo đã chốt
              </label>
            </div>
          </div>
        </div>

        {/* Danh sách các bài đăng */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
            <div className="spinner" style={{ margin: '0 auto 16px auto' }}></div>
            <p style={{ fontSize: '15px' }}>Đang tải danh sách các kèo giao lưu...</p>
          </div>
        ) : posts.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              background: 'white',
              borderRadius: '16px',
              border: '1px dashed #cbd5e1'
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '14px' }}>⚽</div>
            <h3 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '8px' }}>Chưa có kèo nào phù hợp với bộ lọc</h3>
            <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '20px' }}>
              Hãy là người đầu tiên đăng bài để tìm đối thủ hoặc tuyển quân cho ca đá của bạn!
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                background: '#2563eb',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              + Đăng Kèo Mới Ngay
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
            {posts.map((post) => {
              const skill = getSkillBadge(post.skill_level);
              const isMatched = post.status === 'matched';
              const isExpired = post.status === 'expired';
              const isClosed = isMatched || isExpired;

              const isOwner = currentUser && (
                (currentUser.role === 'customer' && post.customer_id === currentUser.id) ||
                currentUser.role === 'admin' ||
                currentUser.role === 'staff'
              );

              return (
                <div
                  key={post.id}
                  style={{
                    background: 'white',
                    borderRadius: '16px',
                    padding: '20px',
                    boxShadow: isClosed ? '0 2px 6px rgba(0,0,0,0.03)' : '0 4px 14px rgba(0,0,0,0.06)',
                    border: isClosed ? '1px solid #e2e8f0' : '1.5px solid #cbd5e1',
                    opacity: isClosed ? 0.78 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                  }}
                >
                  {/* Header Card: Badges */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {/* Huy hiệu loại kèo */}
                        <span
                          style={{
                            background: post.post_type === 'team_vs_team' ? '#dbeafe' : '#fef3c7',
                            color: post.post_type === 'team_vs_team' ? '#1e40af' : '#92400e',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}
                        >
                          {post.post_type === 'team_vs_team' ? '⚽ Đội vs Đội' : '🏃 Tuyển Quân'}
                        </span>

                        {/* Huy hiệu sân đã đặt trước */}
                        {post.booking_id && (
                          <span
                            style={{
                              background: '#ecfdf5',
                              color: '#065f46',
                              border: '1px solid #a7f3d0',
                              padding: '4px 8px',
                              borderRadius: '8px',
                              fontSize: '11px',
                              fontWeight: 'bold',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}
                          >
                            ✓ Sân Đã Đặt Trước
                          </span>
                        )}
                      </div>

                      {/* Trạng thái đã chốt / mở */}
                      {isMatched ? (
                        <span style={{ background: '#f1f5f9', color: '#475569', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
                          🔒 Đã Tìm Thấy Đối
                        </span>
                      ) : isExpired ? (
                        <span style={{ background: '#fee2e2', color: '#991b1b', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
                          ⏳ Đã Hết Giờ
                        </span>
                      ) : (
                        <span style={{ background: '#dcfce7', color: '#166534', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
                          🟢 Đang Tìm Đối
                        </span>
                      )}
                    </div>

                    {/* Tiêu đề */}
                    <h3 style={{ fontSize: '17px', fontWeight: 'bold', color: '#0f172a', margin: '0 0 10px 0', lineHeight: '1.4' }}>
                      {post.title}
                    </h3>

                    {/* Khung thông tin thời gian & địa điểm */}
                    <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '12px', marginBottom: '14px', border: '1px solid #edf2f7' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1e293b', marginBottom: '6px' }}>
                        <span style={{ fontSize: '16px' }}>📍</span>
                        <strong style={{ color: '#0f172a' }}>{post.pitch_name}</strong>
                        {post.pitch_address && <span style={{ color: '#64748b', fontSize: '12px' }}>({post.pitch_address})</span>}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#334155', marginBottom: '6px' }}>
                        <span style={{ fontSize: '16px' }}>📅</span>
                        <span>{formatDateDisplay(post.match_date)}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#334155' }}>
                        <span style={{ fontSize: '16px' }}>⏰</span>
                        <span style={{ fontWeight: 'bold', color: '#2563eb' }}>
                          {post.start_time?.substring(0, 5)} {post.end_time ? `- ${post.end_time.substring(0, 5)}` : ''}
                        </span>
                      </div>
                    </div>

                    {/* Thông số Kèo & Trình độ */}
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                      {/* Huy hiệu trình độ */}
                      <span
                        style={{
                          background: skill.bg,
                          color: skill.color,
                          border: `1px solid ${skill.border}`,
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}
                      >
                        🏅 {skill.label}
                      </span>

                      {/* Huy hiệu chia tiền */}
                      <span
                        style={{
                          background: '#f1f5f9',
                          color: '#334155',
                          border: '1px solid #e2e8f0',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}
                      >
                        💰 {getPriceShareLabel(post.price_share_type)}
                      </span>

                      {/* Vị trí tuyển nếu có */}
                      {post.positions_needed && (
                        <span
                          style={{
                            background: '#fdf4ff',
                            color: '#86198f',
                            border: '1px solid #f5d0fe',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}
                        >
                          🎯 Vị trí: {post.positions_needed}
                        </span>
                      )}
                    </div>

                    {/* Lời nhắn / Ghi chú */}
                    {post.description && (
                      <p style={{ fontSize: '13px', color: '#475569', fontStyle: 'italic', margin: '0 0 16px 0', lineHeight: '1.5' }}>
                        "{post.description}"
                      </p>
                    )}

                    {/* Người liên hệ */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                      <span>👤 Đội trưởng:</span>
                      <strong style={{ color: '#1e293b' }}>{post.contact_name}</strong>
                    </div>
                  </div>

                  {/* Actions 1-Chạm: Gọi điện, Zalo, Messenger */}
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {/* Nút Gọi Điện */}
                      <a
                        href={`tel:${post.contact_phone}`}
                        style={{
                          flex: 1,
                          minWidth: '100px',
                          textAlign: 'center',
                          background: '#2563eb',
                          color: 'white',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          textDecoration: 'none',
                          fontSize: '13px',
                          fontWeight: 'bold',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>📞</span> Gọi Ngay
                      </a>

                      {/* Nút Nhắn Zalo */}
                      <a
                        href={post.zalo_link || `https://zalo.me/${post.contact_phone}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          flex: 1,
                          minWidth: '100px',
                          textAlign: 'center',
                          background: '#0068ff',
                          color: 'white',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          textDecoration: 'none',
                          fontSize: '13px',
                          fontWeight: 'bold',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>💬</span> Zalo
                      </a>

                      {/* Nút Messenger nếu có */}
                      {post.facebook_link && (
                        <a
                          href={post.facebook_link}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            background: '#1877f2',
                            color: 'white',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            textDecoration: 'none',
                            fontSize: '13px',
                            fontWeight: 'bold',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Mở Facebook Messenger"
                        >
                          Messenger
                        </a>
                      )}
                    </div>

                    {/* Tùy chọn quản lý cho Chủ Bài Đăng */}
                    {isOwner && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        {!isClosed && (
                          <button
                            onClick={() => handleClosePost(post.id)}
                            style={{
                              flex: 1,
                              background: '#f1f5f9',
                              color: '#334155',
                              border: '1px solid #cbd5e1',
                              padding: '6px 10px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 'bold',
                              cursor: 'pointer'
                            }}
                          >
                            🔒 Đã Tìm Thấy Đối
                          </button>
                        )}
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          style={{
                            background: '#fee2e2',
                            color: '#991b1b',
                            border: '1px solid #fecaca',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          🗑️ Xóa Bài
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL ĐĂNG KÈO MỚI */}
      {showCreateModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '20px',
              maxWidth: '580px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              position: 'relative'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                position: 'sticky',
                top: 0,
                background: 'white',
                zIndex: 10,
                borderTopLeftRadius: '20px',
                borderTopRightRadius: '20px'
              }}
            >
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>
                  ⚽ Đăng Kèo Tìm Đối / Tuyển Quân
                </h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>
                  Điền thông tin ca đá để hàng trăm đội bóng và cầu thủ liên hệ
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  color: '#64748b'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleCreateSubmit} style={{ padding: '20px 24px' }}>
              {/* Nếu có booking_id liên kết */}
              {formData.booking_id && (
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13px', color: '#065f46' }}>
                  ✓ Đang tạo kèo cho <strong>Đơn đặt sân #{formData.booking_id}</strong> (Thông tin sân và giờ đã được tự động điền sẵn).
                </div>
              )}

              {/* Loại bài đăng */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                  Bạn muốn tìm gì? *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, post_type: 'team_vs_team' }))}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: formData.post_type === 'team_vs_team' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: formData.post_type === 'team_vs_team' ? '#eff6ff' : 'white',
                      color: formData.post_type === 'team_vs_team' ? '#1d4ed8' : '#475569',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    ⚽ Tìm Đội Đá Giao Lưu
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, post_type: 'need_players' }))}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: formData.post_type === 'need_players' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: formData.post_type === 'need_players' ? '#eff6ff' : 'white',
                      color: formData.post_type === 'need_players' ? '#1d4ed8' : '#475569',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    🏃 Tuyển Quân / Đá Ghép
                  </button>
                </div>
              </div>

              {/* Sân bóng */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                  Sân bóng thi đấu *
                </label>
                {pitches.length > 0 ? (
                  <select
                    value={formData.pitch_id}
                    onChange={(e) => {
                      const pId = e.target.value;
                      const selected = pitches.find((p) => String(p.id) === String(pId));
                      setFormData((prev) => ({
                        ...prev,
                        pitch_id: pId,
                        pitch_name: selected ? selected.name : prev.pitch_name
                      }));
                    }}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', marginBottom: '8px' }}
                  >
                    <option value="">-- Chọn sân bóng từ danh sách --</option>
                    {pitches.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.type})
                      </option>
                    ))}
                  </select>
                ) : null}

                <input
                  type="text"
                  placeholder="Hoặc nhập tên sân bóng cụ thể (VD: Sân Chuyên Việt - 24 Hoàng Diệu)"
                  value={formData.pitch_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, pitch_name: e.target.value }))}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                />
              </div>

              {/* Ngày và Khung Giờ */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Ngày đá *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.match_date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, match_date: e.target.value }))}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Bắt đầu *
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.start_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, start_time: e.target.value }))}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Kết thúc
                  </label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, end_time: e.target.value }))}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              {/* Kèo chia tiền sân & Trình độ */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Kèo cưa tiền sân *
                  </label>
                  <select
                    value={formData.price_share_type}
                    onChange={(e) => setFormData((prev) => ({ ...prev, price_share_type: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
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
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Trình độ đội bạn *
                  </label>
                  <select
                    value={formData.skill_level}
                    onChange={(e) => setFormData((prev) => ({ ...prev, skill_level: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  >
                    <option value="vui_ve">Vui vẻ / Dưỡng sinh (Không xoạc)</option>
                    <option value="trung_binh">Trung bình</option>
                    <option value="kha">Khá / Bắt bóng nhanh</option>
                    <option value="ban_chuyen">Bán chuyên / Phủi cứng</option>
                  </select>
                </div>
              </div>

              {/* Vị trí cần tuyển (Nếu là loại tuyển quân) */}
              {formData.post_type === 'need_players' && (
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Vị trí cần tuyển / Thiếu mấy người?
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Cần 1 Thủ Môn + 1 Hậu vệ biết lót"
                    value={formData.positions_needed}
                    onChange={(e) => setFormData((prev) => ({ ...prev, positions_needed: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
              )}

              {/* Thông tin liên hệ */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Tên liên hệ / Đội trưởng *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Anh Nam (FC Hữu Nghị)"
                    value={formData.contact_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, contact_name: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Số điện thoại gọi kèo *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="0987654321"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData((prev) => ({ ...prev, contact_phone: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
              </div>

              {/* Link Zalo / Facebook Messenger */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Link Zalo cá nhân (tùy chọn)
                  </label>
                  <input
                    type="text"
                    placeholder="https://zalo.me/0987654321"
                    value={formData.zalo_link}
                    onChange={(e) => setFormData((prev) => ({ ...prev, zalo_link: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Link Facebook Messenger (tùy chọn)
                  </label>
                  <input
                    type="text"
                    placeholder="https://m.me/username"
                    value={formData.facebook_link}
                    onChange={(e) => setFormData((prev) => ({ ...prev, facebook_link: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              {/* Lời nhắn / Ghi chú */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                  Lời nhắn giao lưu / Lưu ý cho đội bạn
                </label>
                <textarea
                  rows="3"
                  placeholder="VD: Đội mình anh em văn phòng U30, đá lành mạnh giao lưu bia hơi, mong gặp đội bạn vừa sức không cay cú xoạc bóng."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', resize: 'vertical' }}
                />
              </div>

              {/* Nút hành động modal */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#f1f5f9',
                    color: '#475569',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#10b981',
                    color: 'white',
                    fontWeight: 'bold',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                  }}
                >
                  {submitting ? 'Đang Đăng Tin...' : '🚀 Xác Nhận Đăng Kèo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MatchmakingPage;

