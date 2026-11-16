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

  // Chế độ xem: 'map' (mặc định theo yêu cầu) hoặc 'list'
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

  // Form data mới: Chọn Loại Sân, Địa chỉ Google Maps, BỎ ngày giờ, Giữ cưa tiền, trình độ, liên hệ
  const [formData, setFormData] = useState({
    post_type: 'team_vs_team', // 'team_vs_team' hoặc 'need_players'
    pitch_type: 'Sân 5', // 'Sân 5', 'Sân 7', 'Sân 11', 'Futsal'
    pitch_name: '',
    pitch_address: '',
    google_maps_url: '',
    latitude: null,
    longitude: null,
    price_share_type: '50_50',
    skill_level: 'vui_ve',
    positions_needed: '',
    contact_name: '',
    contact_phone: '',
    zalo_link: '',
    description: ''
  });

  // Kiểm tra thông tin người dùng đăng nhập (khách hàng hoặc quản trị)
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

  // Tiện ích lấy tọa độ GPS hiện tại từ trình duyệt
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      showAlert('Trình duyệt của bạn không hỗ trợ định vị GPS.', 'Thông Báo', 'warning');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setFormData((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lng,
          google_maps_url: `https://www.google.com/maps?q=${lat},${lng}`,
          pitch_address: `Vị trí GPS (${lat}, ${lng})`
        }));
        showAlert(`Đã lấy tọa độ GPS thành công: ${lat}, ${lng}`, 'Thành Công', 'success');
      },
      (err) => {
        showAlert('Không thể lấy vị trí: ' + err.message, 'Lỗi Định Vị', 'warning');
      }
    );
  };

  // Xử lý tạo bài đăng mới (Không cần ngày giờ, chỉ cần loại sân, địa chỉ GG, kèo tiền, trình độ, liên hệ)
  const handleCreateSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('customer_token') || localStorage.getItem('token');
    if (!token) {
      showAlert('Vui lòng đăng nhập trước khi đăng bài tìm đối thủ hoặc tuyển quân!', 'Cần Đăng Nhập', 'warning');
      navigate('/login');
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
        showAlert('🎉 Đăng kèo lên bản đồ thành công! Kèo của bạn đã được hiển thị trên Map cho cộng đồng.', 'Thành Công', 'success');
        setShowCreateModal(false);

        // Reset form về mặc định
        setFormData({
          post_type: 'team_vs_team',
          pitch_type: 'Sân 5',
          pitch_name: '',
          pitch_address: '',
          google_maps_url: '',
          latitude: null,
          longitude: null,
          price_share_type: '50_50',
          skill_level: 'vui_ve',
          positions_needed: '',
          contact_name: currentUser?.full_name || '',
          contact_phone: currentUser?.phone || '',
          zalo_link: '',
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
    let confirmed = false;
    const askFn = confirm || showConfirm;
    if (askFn) {
      confirmed = await askFn({
        title: 'Xác Nhận Khóa Kèo',
        message: 'Bạn có chắc chắn muốn đóng kèo này? Bài đăng sẽ chuyển sang trạng thái "Đã tìm thấy đối" để tránh người khác gọi làm phiền.',
        type: 'warning',
        confirmText: 'Đóng Kèo Ngay'
      });
    } else {
      confirmed = window.confirm('Bạn có chắc chắn muốn đóng kèo này không?');
    }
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
    let confirmed = false;
    const askFn = confirm || showConfirm;
    if (askFn) {
      confirmed = await askFn({
        title: 'Xác Nhận Xóa Bài',
        message: 'Bạn có chắc chắn muốn XÓA VĨNH VIỄN bài đăng ghép trận này không? Hành động này không thể hoàn tác.',
        type: 'danger',
        confirmText: 'Xóa Bài Ngay'
      });
    } else {
      confirmed = window.confirm('Bạn có chắc chắn muốn XÓA VĨNH VIỄN bài đăng này không?');
    }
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

  // Helper nhãn trình độ
  const getSkillBadge = (level) => {
    switch (level) {
      case 'vui_ve':
        return { label: 'Vui vẻ / Dưỡng sinh', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
      case 'trung_binh':
        return { label: 'Trung bình', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
      case 'kha':
        return { label: 'Khá / Tốc độ', bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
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

  // Lọc bài đăng hiển thị theo Loại Sân
  const displayedPosts = posts.filter((p) => {
    if (filterPitchType !== 'all' && p.pitch_type !== filterPitchType) return false;
    return true;
  });

  // Lọc bài đăng do chính người dùng hiện tại sở hữu (dựa theo customer_id HOẶC số điện thoại liên hệ)
  const myPosts = posts.filter((p) => {
    if (!currentUser) return false;
    const isOwner = Boolean(
      (p.customer_id && Number(p.customer_id) === Number(currentUser.id)) ||
      (currentUser.phone && p.contact_phone && String(currentUser.phone).trim() === String(p.contact_phone).trim())
    );
    return isOwner;
  });

  return (
    <div className="home-container" style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <Navbar />

      {/* Hero Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #047857 100%)',
          color: 'white',
          padding: '36px 20px',
          textAlign: 'center',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
        }}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(255,255,255,0.15)',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 'bold',
              marginBottom: '12px'
            }}
          >
            <span>🗺️</span> BẢN ĐỒ KÈO PHỦI & TUYỂN QUÂN 2026
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: '800', margin: '0 0 10px 0', letterSpacing: '-0.5px' }}>
            🤝 Bản Đồ Ghép Trận & Tìm Bạn Đá Bóng Giao Hữu
          </h1>
          <p style={{ fontSize: '15px', color: '#e2e8f0', maxWidth: '750px', margin: '0 auto 22px auto', lineHeight: '1.6' }}>
            Không cần đặt trước, không gò bó giờ giấc! Chỉ cần chọn loại sân, gửi link Google Maps, giao lưu vui vẻ hoặc so tài phủi cứng.
          </p>

          {/* Action Header: Nút Đăng Kèo Mới */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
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
              <span style={{ fontSize: '18px' }}>+</span> Đăng Kèo Lên Bản Đồ (Tìm Đối / Tuyển Quân)
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px' }}>
        {/* Thanh Điều Khiển: Chuyển Đổi [Bản Đồ] vs [Danh Sách] & Bộ Lọc */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '18px 20px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
            marginBottom: '20px',
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          {/* Switcher Chế độ xem */}
          <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '12px', gap: '4px' }}>
            <button
              onClick={() => setViewMode('map')}
              style={{
                padding: '8px 18px',
                borderRadius: '10px',
                border: 'none',
                background: viewMode === 'map' ? '#2563eb' : 'transparent',
                color: viewMode === 'map' ? 'white' : '#475569',
                fontWeight: 'bold',
                cursor: 'pointer',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s'
              }}
            >
              <span>🗺️</span> Xem Trên Bản Đồ (Map)
            </button>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '8px 18px',
                borderRadius: '10px',
                border: 'none',
                background: viewMode === 'list' ? '#2563eb' : 'transparent',
                color: viewMode === 'list' ? 'white' : '#475569',
                fontWeight: 'bold',
                cursor: 'pointer',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s'
              }}
            >
              <span>📋</span> Danh Sách Thẻ ({displayedPosts.length})
            </button>
          </div>

          {/* Bộ lọc nhanh: Loại kèo & Loại sân */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Lọc loại kèo */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                color: '#334155',
                background: 'white',
                fontWeight: '500'
              }}
            >
              <option value="all">🔥 Tất Cả Kèo (Đối & Tuyển Quân)</option>
              <option value="team_vs_team">⚽ Tìm Đối Thủ (Đội vs Đội)</option>
              <option value="need_players">🏃 Tuyển Quân / Đá Ghép</option>
            </select>

            {/* Lọc loại sân */}
            <select
              value={filterPitchType}
              onChange={(e) => setFilterPitchType(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                color: '#334155',
                background: 'white',
                fontWeight: '500'
              }}
            >
              <option value="all">🏟️ Tất Cả Loại Sân</option>
              <option value="Sân 5">Sân 5 Người</option>
              <option value="Sân 7">Sân 7 Người</option>
              <option value="Sân 11">Sân 11 Người</option>
              <option value="Futsal">Futsal Sàn Gỗ</option>
            </select>

            {/* Lọc trình độ */}
            <select
              value={filterSkill}
              onChange={(e) => setFilterSkill(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                color: '#334155',
                background: 'white',
                fontWeight: '500'
              }}
            >
              <option value="all">🏅 Mọi Trình Độ</option>
              <option value="vui_ve">Vui Vẻ / Dưỡng Sinh</option>
              <option value="trung_binh">Trung Bình</option>
              <option value="kha">Khá / Bắt Bóng Nhanh</option>
              <option value="ban_chuyen">Bán Chuyên / Phủi Cứng</option>
            </select>
          </div>
        </div>

        {/* KHU VỰC QUẢN LÝ KÈO CỦA CHÍNH BẠN (DÀNH CHO NGƯỜI ĐĂNG KHÓA / XÓA BÀI) */}
        {myPosts.length > 0 && (
          <div
            style={{
              background: '#f0fdf4',
              borderRadius: '16px',
              padding: '20px 22px',
              border: '2px solid #86efac',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.1)',
              marginBottom: '26px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⭐</span> KÈO DO BẠN ĐÃ ĐĂNG ({myPosts.length})
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#15803d' }}>
                  Bạn có thể bấm <strong>"Khóa Kèo"</strong> khi đã tìm thấy đối thủ hoặc bấm <strong>"Xóa Bài"</strong> bất cứ lúc nào!
                </p>
              </div>
              <span style={{ background: '#dcfce7', color: '#166534', padding: '5px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
                👤 {currentUser?.full_name || currentUser?.name || currentUser?.phone}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '16px' }}>
              {myPosts.map((post) => (
                <MatchPostCard
                  key={`my-${post.id}`}
                  post={post}
                  currentUser={currentUser}
                  onClose={handleClosePost}
                  onDelete={handleDeletePost}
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
            <div style={{ marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', color: '#64748b' }}>
                📍 Đang hiển thị <strong>{displayedPosts.length}</strong> bài đăng trên bản đồ. Nhấp vào biểu tượng ⚽ hoặc 🏃 để xem thông tin và liên hệ.
              </span>
            </div>

            {/* Canvas Bản Đồ Tương Tác Leaflet */}
            <div style={{ height: '580px', width: '100%', marginBottom: '24px' }}>
              <MatchmakingMap
                posts={displayedPosts}
                filterType={filterType}
                filterPitchType={filterPitchType}
              />
            </div>

            {/* Kèm dải thẻ nhanh bên dưới bản đồ */}
            <div style={{ marginTop: '24px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#0f172a', marginBottom: '16px' }}>
                📌 Các Kèo Nổi Bật Gần Đây
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '16px' }}>
                {displayedPosts.slice(0, 6).map((post) => (
                  <MatchPostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    onClose={handleClosePost}
                    onDelete={handleDeletePost}
                    getSkillBadge={getSkillBadge}
                    getPriceShareLabel={getPriceShareLabel}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Chế độ Danh Sách Thẻ */
          <div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
                <div style={{ fontSize: '28px', marginBottom: '10px' }}>⏳</div>
                Đang tải danh sách bài đăng ghép trận...
              </div>
            ) : displayedPosts.length === 0 ? (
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
                  Hãy là người đầu tiên đăng bài để tìm đối thủ hoặc tuyển quân!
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
                {displayedPosts.map((post) => (
                  <MatchPostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    onClose={handleClosePost}
                    onDelete={handleDeletePost}
                    getSkillBadge={getSkillBadge}
                    getPriceShareLabel={getPriceShareLabel}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL ĐĂNG KÈO MỚI (CHUẨN THEO YÊU CẦU: CHỌN LOẠI SÂN, ĐỊA CHỈ GOOGLE MAPS, BỎ NGÀY GIỜ, GIỮ LIÊN HỆ & CƯA TIỀN) */}
      {showCreateModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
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
              maxWidth: '560px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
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
                  ⚽ Đăng Kèo Lên Bản Đồ (Tìm Đối / Tuyển Quân)
                </h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>
                  Không cần đặt sân trước! Chọn loại sân & gửi địa chỉ Google Maps để lên bản đồ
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
              {/* 1. Bạn muốn tìm gì? */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '8px' }}>
                  1. Bạn muốn tìm gì? *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, post_type: 'team_vs_team' }))}
                    style={{
                      padding: '12px 10px',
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
                      padding: '12px 10px',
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

              {/* 2. CHỌN LOẠI SÂN THI ĐẤU (KHÔNG CẦN CHỌN CỤ THỂ SÂN - CHỈ CHỌN LOẠI 5, 7, 11) */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '8px' }}>
                  2. Chọn Loại Sân Bóng *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {['Sân 5', 'Sân 7', 'Sân 11', 'Futsal'].map((sType) => (
                    <button
                      key={sType}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, pitch_type: sType }))}
                      style={{
                        padding: '10px 4px',
                        borderRadius: '8px',
                        border: formData.pitch_type === sType ? '2px solid #059669' : '1px solid #cbd5e1',
                        background: formData.pitch_type === sType ? '#ecfdf5' : 'white',
                        color: formData.pitch_type === sType ? '#065f46' : '#334155',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        fontSize: '13px',
                        textAlign: 'center'
                      }}
                    >
                      {sType}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. GỬI ĐỊA CHỈ HOẶC LINK GOOGLE MAPS */}
              <div style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#334155' }}>
                    3. Địa Chỉ Hoặc Link Google Maps *
                  </label>
                  <button
                    type="button"
                    onClick={handleGetCurrentLocation}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      color: '#2563eb',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    📍 Lấy Vị Trí GPS Của Tôi
                  </button>
                </div>

                <input
                  type="text"
                  placeholder="Dán link Google Maps (VD: https://maps.app.goo.gl/... hoặc tọa độ 10.77, 106.70)"
                  value={formData.google_maps_url}
                  onChange={(e) => setFormData((prev) => ({ ...prev, google_maps_url: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                    marginBottom: '8px'
                  }}
                />

                <input
                  type="text"
                  placeholder="Ghi chú thêm tên sân / khu vực (VD: Sân Chuyên Việt - Cẩm Lệ, Đà Nẵng)"
                  value={formData.pitch_address}
                  onChange={(e) => setFormData((prev) => ({ ...prev, pitch_address: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px'
                  }}
                />
                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '4px' }}>
                  💡 Hệ thống sẽ tự động ghim vị trí này lên bản đồ để các đội quanh khu vực dễ dàng bắt kèo!
                </span>
              </div>

              {/* 4. KÈO CƯA TIỀN & TRÌNH ĐỘ (GIỮ NGUYÊN) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '18px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    4. Kèo cưa tiền sân *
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
                    5. Trình độ đội bạn *
                  </label>
                  <select
                    value={formData.skill_level}
                    onChange={(e) => setFormData((prev) => ({ ...prev, skill_level: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  >
                    <option value="vui_ve">Vui vẻ / Dưỡng sinh (Không xoạc)</option>
                    <option value="trung_binh">Trung bình (Biết đá cơ bản)</option>
                    <option value="kha">Khá / Bắt bóng nhanh</option>
                    <option value="ban_chuyen">Bán chuyên / Phủi cứng</option>
                  </select>
                </div>
              </div>

              {/* Nếu là Tuyển Quân: Nhập vị trí cần tuyển */}
              {formData.post_type === 'need_players' && (
                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    Vị trí cần tuyển gấp
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Cần 1 Thủ Môn + 1 Hậu vệ cánh trái"
                    value={formData.positions_needed}
                    onChange={(e) => setFormData((prev) => ({ ...prev, positions_needed: e.target.value }))}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              )}

              {/* 5. THÔNG TIN LIÊN HỆ (GIỮ NGUYÊN) */}
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '18px' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#0f172a', marginBottom: '10px' }}>
                  📞 Thông Tin Liên Hệ & Kết Nối *
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                      Tên người liên hệ *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Anh Huy"
                      value={formData.contact_name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, contact_name: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="VD: 0945098987"
                      value={formData.contact_phone}
                      onChange={(e) => setFormData((prev) => ({ ...prev, contact_phone: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                    💬 Số điện thoại Zalo (tùy chọn - mặc định lấy SĐT liên hệ)
                  </label>
                  <input
                    type="tel"
                    placeholder={formData.contact_phone ? `Mặc định theo SĐT: ${formData.contact_phone}` : "Nhập số điện thoại Zalo..."}
                    value={formData.zalo_link}
                    onChange={(e) => setFormData((prev) => ({ ...prev, zalo_link: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                  <small style={{ color: '#94a3b8', fontSize: '11px', display: 'block', marginTop: '4px' }}>
                    💡 Người xem sẽ bấm nút sao chép số Zalo này để tìm kiếm và kết bạn trao đổi trực tiếp trên Zalo.
                  </small>
                </div>
              </div>

              {/* 6. LỜI NHẮN / MÔ TẢ (GIỮ NGUYÊN) */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                  Lời nhắn giao lưu / Giới thiệu đội bóng
                </label>
                <textarea
                  rows="3"
                  placeholder="VD: Đội văn phòng đá dưỡng sinh, không xoạc, ưu tiên giao lưu rèn luyện sức khỏe. Sau trận giao lưu nước mía..."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                ></textarea>
              </div>

              {/* Submit Buttons */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    padding: '10px 18px',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    color: '#475569',
                    cursor: 'pointer'
                  }}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    padding: '10px 24px',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)'
                  }}
                >
                  {submitting ? 'Đang Đăng Kèo...' : '🚀 Đăng Lên Bản Đồ Ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-component hiển thị Card bài đăng
function MatchPostCard({ post, currentUser, onClose, onDelete, getSkillBadge, getPriceShareLabel, isMyPostHighlight = false }) {
  const skill = getSkillBadge(post.skill_level);
  const isMatched = post.status === 'matched';
  const isExpired = post.status === 'expired';
  const isClosed = isMatched || isExpired;
  const [copiedZalo, setCopiedZalo] = useState(false);
  const zaloPhone = post.zalo_link || post.contact_phone;

  const handleCopyZalo = (e) => {
    e.preventDefault();
    if (!zaloPhone) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(zaloPhone).then(() => {
          setCopiedZalo(true);
          setTimeout(() => setCopiedZalo(false), 2000);
        }).catch(() => {
          fallbackCopy();
        });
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
    } catch (err) {
      console.error('Copy failed:', err);
    }
    document.body.removeChild(ta);
  };

  // Nhận diện chủ bài đăng linh hoạt: Khớp customer_id HOẶC khớp Số điện thoại đăng nhập HOẶC quyền Admin/Staff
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
        background: 'white',
        borderRadius: '16px',
        padding: '20px',
        boxShadow: isClosed ? '0 2px 6px rgba(0,0,0,0.03)' : '0 4px 14px rgba(0,0,0,0.06)',
        border: isMyPostHighlight ? '2px solid #3b82f6' : (isClosed ? '1px solid #e2e8f0' : '1.5px solid #cbd5e1'),
        opacity: isClosed ? 0.85 : 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative'
      }}
    >
      <div>
        {/* Header Badge */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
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

            {/* Loại Sân */}
            <span
              style={{
                background: '#ecfdf5',
                color: '#065f46',
                border: '1px solid #a7f3d0',
                padding: '4px 8px',
                borderRadius: '8px',
                fontSize: '11px',
                fontWeight: 'bold'
              }}
            >
              🏟️ {post.pitch_type || 'Sân 5'}
            </span>

            {/* Huy hiệu chủ bài đăng */}
            {isOwner && (
              <span
                style={{
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  border: '1px solid #bfdbfe',
                  padding: '4px 8px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: 'bold'
                }}
              >
                👑 Bài của bạn
              </span>
            )}
          </div>

          {/* Trạng thái */}
          {isMatched ? (
            <span style={{ background: '#f1f5f9', color: '#475569', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
              🔒 Đã Tìm Thấy Đối
            </span>
          ) : (
            <span style={{ background: '#dcfce7', color: '#166534', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
              🟢 Đang Tìm Đối
            </span>
          )}
        </div>

        {/* Tiêu đề bài đăng */}
        <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a', margin: '0 0 10px 0', lineHeight: '1.4' }}>
          {post.title}
        </h3>

        {/* Khung Vị Trí / Google Maps */}
        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', marginBottom: '12px', border: '1px solid #edf2f7' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '13px', color: '#1e293b' }}>
            <span style={{ fontSize: '15px' }}>📍</span>
            <div>
              <strong style={{ color: '#0f172a' }}>{post.pitch_address || post.pitch_name || 'Vị trí theo bản đồ'}</strong>
              {ggMapsLink && (
                <div style={{ marginTop: '4px' }}>
                  <a
                    href={ggMapsLink}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '11px', color: '#2563eb', fontWeight: 'bold', textDecoration: 'underline' }}
                  >
                    🗺️ Xem trên Google Maps &rarr;
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Thông số Kèo & Trình độ */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <span
            style={{
              background: skill.bg,
              color: skill.color,
              border: `1px solid ${skill.border}`,
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: '600'
            }}
          >
            🏅 {skill.label}
          </span>

          <span
            style={{
              background: '#f1f5f9',
              color: '#334155',
              border: '1px solid #e2e8f0',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: '600'
            }}
          >
            💰 {getPriceShareLabel(post.price_share_type)}
          </span>

          {post.positions_needed && (
            <span
              style={{
                background: '#fdf4ff',
                color: '#86198f',
                border: '1px solid #f5d0fe',
                padding: '3px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: '600'
              }}
            >
              🎯 {post.positions_needed}
            </span>
          )}
        </div>

        {/* Lời nhắn */}
        {post.description && (
          <p style={{ fontSize: '13px', color: '#475569', fontStyle: 'italic', margin: '0 0 14px 0', lineHeight: '1.5' }}>
            "{post.description}"
          </p>
        )}

        {/* Người liên hệ */}
        <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
          <span>👤 Liên hệ: </span>
          <strong style={{ color: '#1e293b' }}>{post.contact_name}</strong>
        </div>
      </div>

      {/* Nút Gọi & Zalo */}
      <div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <a
            href={`tel:${post.contact_phone}`}
            style={{
              flex: 1,
              textAlign: 'center',
              background: '#2563eb',
              color: 'white',
              padding: '8px 12px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '12px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px'
            }}
          >
            <span>📞</span> Gọi Ngay
          </a>

          <button
            type="button"
            onClick={handleCopyZalo}
            style={{
              flex: 1,
              textAlign: 'center',
              background: copiedZalo ? '#15803d' : '#0068ff',
              color: 'white',
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              transition: 'background 0.2s'
            }}
            title="Bấm để sao chép số Zalo kết bạn"
          >
            <span>{copiedZalo ? '✅' : '📋'}</span>
            {copiedZalo ? 'Đã Chép SĐT!' : `Copy Zalo: ${zaloPhone}`}
          </button>
        </div>

        {/* Owner actions */}
        {isOwner && (
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px', borderTop: '1px dashed #cbd5e1', paddingTop: '10px' }}>
            {!isClosed && (
              <button
                type="button"
                onClick={() => onClose(post.id)}
                style={{
                  flex: 1,
                  background: '#fef3c7',
                  color: '#92400e',
                  border: '1px solid #fde68a',
                  padding: '7px 10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
                title="Khóa bài để không còn ai gọi làm phiền"
              >
                🔒 Đã Tìm Thấy Đối
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              style={{
                flex: isClosed ? 1 : 'none',
                minWidth: isClosed ? 'auto' : '100px',
                background: '#fee2e2',
                color: '#991b1b',
                border: '1px solid #fecaca',
                padding: '7px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px'
              }}
              title="Xóa vĩnh viễn bài đăng này"
            >
              🗑️ Xóa Bài Đăng
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MatchmakingPage;
