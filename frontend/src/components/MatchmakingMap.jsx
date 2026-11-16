import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix icon mặc định của Leaflet nếu cần
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// Helper tạo custom pin icon
function createCustomPin(type, pitchType) {
  const isTeam = type === 'team_vs_team';
  const bgColor = isTeam ? '#10b981' : '#f59e0b';
  const iconEmoji = isTeam ? '⚽' : '🏃';
  const label = pitchType || (isTeam ? 'Tìm Đối' : 'Tuyển Quân');

  const html = `
    <div style="
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
      transform: translate(-50%, -100%);
      filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3));
    ">
      <div style="
        background: ${bgColor};
        color: white;
        padding: 5px 10px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
        border: 2px solid white;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
      ">
        <span>${iconEmoji}</span>
        <span>${label}</span>
      </div>
      <div style="
        width: 0; 
        height: 0; 
        border-left: 7px solid transparent;
        border-right: 7px solid transparent;
        border-top: 8px solid ${bgColor};
        margin-top: -1px;
      "></div>
      <div style="
        width: 8px;
        height: 8px;
        background: #0f172a;
        border-radius: 50%;
        margin-top: 1px;
      "></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-match-pin',
    iconSize: [40, 40],
    iconAnchor: [20, 40]
  });
}

function MatchmakingMap({
  posts = [],
  filterType = 'all',
  filterPitchType = 'all',
  onSelectPost,
  onPickCoords,
  isPickerMode = false,
  pickedCoords = null
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const pickerMarkerRef = useRef(null);

  // 1. Khởi tạo Leaflet Map một lần duy nhất
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Tọa độ mặc định (Đà Nẵng / Trung tâm Việt Nam)
      const defaultCenter = [16.0544, 108.2022];

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: true
      });

      // Lớp bản đồ nền OpenStreetMap tiêu chuẩn mượt mà
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      // Layer chứa markers của các bài đăng
      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Click bản đồ để chọn tọa độ khi ở Picker Mode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleMapClick = (e) => {
      if (onPickCoords) {
        onPickCoords({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6))
        });
      }
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [onPickCoords]);

  // 3. Hiển thị marker vị trí đã chọn (khi người dùng click trên picker)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickedCoords && pickedCoords.lat && pickedCoords.lng) {
      if (pickerMarkerRef.current) {
        pickerMarkerRef.current.setLatLng([pickedCoords.lat, pickedCoords.lng]);
      } else {
        const pickerIcon = L.divIcon({
          html: `
            <div style="transform: translate(-50%, -100%);">
              <div style="background: #ef4444; color: white; padding: 6px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; border: 2px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; gap: 4px;">
                📍 Điểm Đã Chọn
              </div>
              <div style="width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 8px solid #ef4444; margin: 0 auto;"></div>
            </div>
          `,
          className: 'picker-pin',
          iconSize: [40, 40],
          iconAnchor: [20, 40]
        });

        pickerMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], { icon: pickerIcon }).addTo(map);
      }
      map.panTo([pickedCoords.lat, pickedCoords.lng]);
    } else if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }
  }, [pickedCoords]);

  // 4. Vẽ danh sách bài đăng lên Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    // Xóa marker cũ
    markersLayer.clearLayers();

    // Lọc bài đăng theo filter
    const filtered = posts.filter((post) => {
      if (post.status === 'closed' || post.status === 'expired') return false;
      if (filterType !== 'all' && post.post_type !== filterType) return false;
      if (filterPitchType !== 'all' && post.pitch_type !== filterPitchType) return false;
      return true;
    });

    const validLatLngs = [];

    // Đăng ký helper sao chép số Zalo từ popup Leaflet
    if (typeof window !== 'undefined' && !window.__copyZaloPhone) {
      window.__copyZaloPhone = (phone, btnEl) => {
        if (!phone) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(phone);
          } else {
            const ta = document.createElement('textarea');
            ta.value = phone;
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
        } catch (e) {
          console.error(e);
        }
        if (btnEl) {
          const orig = btnEl.innerText;
          btnEl.innerText = '✅ Đã Chép!';
          btnEl.style.background = '#15803d';
          setTimeout(() => {
            btnEl.innerText = orig;
            btnEl.style.background = '#0284c7';
          }, 2000);
        }
      };
    }

    filtered.forEach((post) => {
      const lat = post.latitude ? parseFloat(post.latitude) : null;
      const lng = post.longitude ? parseFloat(post.longitude) : null;

      if (!lat || !lng || isNaN(lat) || isNaN(lng)) return;

      validLatLngs.push([lat, lng]);

      const pinIcon = createCustomPin(post.post_type, post.pitch_type);
      const marker = L.marker([lat, lng], { icon: pinIcon });

      // Nội dung Popup chi tiết khi click vào marker
      const isTeam = post.post_type === 'team_vs_team';
      const typeBadge = isTeam ? '⚽ TÌM ĐỐI THỦ' : '🏃 TUYỂN QUÂN';
      const typeColor = isTeam ? '#10b981' : '#f59e0b';
      const pitchBadge = post.pitch_type || 'Sân 5';

      const shareTypeMap = {
        '50_50': 'Chia đôi 50/50',
        'loser_all': 'Thua trả hết (100%)',
        'loser_60_40': 'Thua chịu 60/40',
        'host_free': 'Chủ nhà bao sân',
        'per_person': 'Chia đầu người',
        'free': 'Miễn phí hoàn toàn'
      };

      const skillMap = {
        'vui_ve': 'Vui vẻ / Dưỡng sinh',
        'trung_binh': 'Trung bình',
        'kha': 'Khá / Tốc độ',
        'ban_chuyen': 'Bán chuyên / Cứng'
      };

      const ggMapsLink = post.google_maps_url || (lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : null);

      const popupHtml = `
        <div style="font-family: system-ui, -apple-system, sans-serif; min-width: 250px; max-width: 320px; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
            <span style="background: ${typeColor}; color: white; font-size: 11px; font-weight: bold; padding: 3px 8px; border-radius: 6px;">
              ${typeBadge}
            </span>
            <span style="background: #e2e8f0; color: #334155; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px;">
              🏟️ ${pitchBadge}
            </span>
          </div>

          <h3 style="font-size: 15px; font-weight: bold; color: #0f172a; margin: 0 0 6px 0; line-height: 1.3;">
            ${post.title || (isTeam ? 'Kèo giao lưu bóng đá' : 'Tuyển cầu thủ đá ghép')}
          </h3>

          <div style="font-size: 12px; color: #64748b; margin-bottom: 8px; display: flex; align-items: flex-start; gap: 4px;">
            <span>📍</span>
            <span style="color: #334155; font-weight: 500;">
              ${post.pitch_address || 'Địa chỉ vị trí trên bản đồ'}
            </span>
          </div>

          ${
            ggMapsLink
              ? `<a href="${ggMapsLink}" target="_blank" rel="noopener noreferrer" style="display: inline-block; font-size: 11px; color: #2563eb; text-decoration: underline; margin-bottom: 8px;">
                  🗺️ Mở trong Google Maps &rarr;
                </a>`
              : ''
          }

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; margin-bottom: 10px; font-size: 12px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="color: #64748b;">Kèo cưa tiền:</span>
              <strong style="color: #047857;">${shareTypeMap[post.price_share_type] || post.price_share_type || '50/50'}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="color: #64748b;">Trình độ:</span>
              <strong style="color: #1d4ed8;">${skillMap[post.skill_level] || post.skill_level || 'Vui vẻ'}</strong>
            </div>
            ${
              post.positions_needed
                ? `<div style="display: flex; justify-content: space-between;">
                    <span style="color: #64748b;">Vị trí cần:</span>
                    <strong style="color: #d97706;">${post.positions_needed}</strong>
                  </div>`
                : ''
            }
          </div>

          ${
            post.description
              ? `<p style="font-size: 12px; color: #475569; background: #fffbeb; padding: 6px 8px; border-radius: 6px; border-left: 3px solid #f59e0b; margin: 0 0 10px 0; font-style: italic;">
                  "${post.description}"
                </p>`
              : ''
          }

          <div style="border-top: 1px solid #e2e8f0; padding-top: 8px; display: flex; flex-direction: column; gap: 6px;">
            <div style="font-size: 12px; color: #0f172a; font-weight: 600;">
              👤 Liên hệ: ${post.contact_name}
            </div>

            <div style="display: flex; gap: 6px;">
              <a href="tel:${post.contact_phone}" style="flex: 1; background: #10b981; color: white; text-align: center; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: bold; text-decoration: none;">
                📞 Gọi ${post.contact_phone}
              </a>
              ${
                (post.zalo_link || post.contact_phone)
                  ? `<button type="button" onclick="window.__copyZaloPhone && window.__copyZaloPhone('${(post.zalo_link || post.contact_phone).trim()}', this)" style="flex: 1; background: #0284c7; color: white; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: bold; border: none; cursor: pointer;">
                      📋 Copy Zalo
                    </button>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      markersLayer.addLayer(marker);
    });

    // Auto zoom vào vùng có bài đăng nếu có ít nhất 1 bài
    if (validLatLngs.length > 0) {
      try {
        const bounds = L.latLngBounds(validLatLngs);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      } catch (e) {}
    }
  }, [posts, filterType, filterPitchType]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%', minHeight: '520px', zIndex: 1 }} />

      {/* Floating Legend / Hướng dẫn góc bản đồ */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(6px)',
          padding: '10px 14px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1000,
          fontSize: '12px',
          color: '#334155'
        }}
      >
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Chú Thích Kèo Trên Bản Đồ:</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
          <span>⚽ Tìm Đối Thủ (Đội vs Đội)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }}></span>
          <span>🏃 Tuyển Quân / Cầu Thủ Ghép</span>
        </div>
      </div>
    </div>
  );
}

export default MatchmakingMap;
