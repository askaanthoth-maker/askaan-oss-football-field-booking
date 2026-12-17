import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/app_colors.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../core/socket_service.dart';
import '../providers/auth_provider.dart';
import '../providers/pitch_provider.dart';
import '../models/pitch_model.dart';
import 'login_screen.dart';
import 'pitch_detail_screen.dart';
import 'booking_screen.dart';
import 'notifications_screen.dart';
import '../widgets/app_image.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _selectedFilter = 'all'; // 'all', '5', '7'
  List<Map<String, dynamic>> _events = [];
  int _unreadNotifications = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadPitches();
      _fetchEvents();
      _fetchUnreadNotifications();
    });
    SocketService().initSocket();
    SocketService().on('events:updated', (_) {
      if (mounted) _fetchEvents();
    });
    SocketService().on('notification:new', (payload) {
      if (!mounted || payload is! Map) return;
      final auth = Provider.of<AuthProvider>(context, listen: false);
      if (!auth.isAuthenticated) return;
      final role = (auth.user?.role ?? 'customer').toLowerCase();
      final isStaff = role == 'admin' || role == 'staff';
      final recipient = payload['recipient_type']?.toString();
      final phone = payload['phone_number']?.toString().trim() ?? '';
      final myPhone = auth.user?.phone?.trim() ?? '';
      final matched = isStaff
          ? recipient == 'admin_staff'
          : (recipient == 'customer' && myPhone.isNotEmpty && phone == myPhone);
      if (matched) {
        setState(() => _unreadNotifications += 1);
      }
    });
  }

  Future<void> _fetchUnreadNotifications() async {
    final auth = Provider.of<AuthProvider>(context, listen: false);
    if (!auth.isAuthenticated) return;
    try {
      final res = await ApiClient().dio.get(
        ApiEndpoints.notifications,
        queryParameters: {'limit': 1},
      );
      if (mounted && res.data is Map && res.data['success'] == true) {
        setState(() {
          _unreadNotifications = int.tryParse((res.data['unread_count'] ?? 0).toString()) ?? 0;
        });
      }
    } catch (_) {}
  }

  Future<void> _fetchEvents() async {
    try {
      final res = await ApiClient().dio.get(ApiEndpoints.events);
      if (mounted && res.data is Map && res.data['success'] == true) {
        final raw = res.data['data'] as List? ?? [];
        setState(() {
          _events = raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
        });
      }
    } catch (_) {}
  }

  void _loadPitches() {
    Provider.of<PitchProvider>(context, listen: false).fetchPitches(
      type: _selectedFilter == 'all' ? null : _selectedFilter,
    );
  }

  void _handleLogout() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.canvas,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(4),
          side: const BorderSide(color: AppColors.border, width: 1),
        ),
        title: const Text(
          'Đăng xuất',
          style: TextStyle(color: AppColors.pitchBlack, fontWeight: FontWeight.w800),
        ),
        content: const Text(
          'Bạn có chắc chắn muốn đăng xuất tài khoản?',
          style: TextStyle(color: AppColors.textSecondary),
        ),
        actions: [
          SwissButton(
            text: 'Hủy',
            onPressed: () => Navigator.of(ctx).pop(false),
            variant: SwissButtonVariant.outline,
            height: 36,
          ),
          const SizedBox(width: 8),
          SwissButton(
            text: 'Đăng xuất',
            onPressed: () => Navigator.of(ctx).pop(true),
            variant: SwissButtonVariant.danger,
            height: 36,
          ),
        ],
      ),
    );

    if (confirm == true && mounted) {
      await Provider.of<AuthProvider>(context, listen: false).logout();
    }
  }

  Future<void> _handleQuickBook(PitchModel pitch) async {
    final pitchProvider = Provider.of<PitchProvider>(context, listen: false);
    final authProvider = Provider.of<AuthProvider>(context, listen: false);

    if (pitchProvider.isOfflineMode || authProvider.isOfflineSession) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Đang ngoại tuyến — cần kết nối mạng để đặt sân. Bạn vẫn có thể mở vé QR trong mục Vé của tôi.'),
          backgroundColor: Color(0xFFB45309),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    if (pitch.isMaintenance) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Sân bóng này đang bảo trì, vui lòng chọn sân khác.'),
          backgroundColor: AppColors.warning,
        ),
      );
      return;
    }

    if (!authProvider.isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng đăng nhập để tiến hành đặt sân'),
          backgroundColor: AppColors.primary,
          behavior: SnackBarBehavior.floating,
        ),
      );

      final loggedIn = await Navigator.of(context).push<bool>(
        MaterialPageRoute(
          builder: (_) => LoginScreen(
            onSuccess: () {
              Navigator.of(context).pop(true);
            },
          ),
        ),
      );

      if (loggedIn == true && mounted) {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => BookingScreen(pitch: pitch),
          ),
        );
      }
      return;
    }

    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => BookingScreen(pitch: pitch),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final pitchProvider = Provider.of<PitchProvider>(context);
    final currencyFormatter = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');

    final filteredPitches = pitchProvider.pitches.where((p) {
      if (_selectedFilter == 'all') return true;
      if (_selectedFilter == '5') return p.type.toLowerCase().contains('5');
      if (_selectedFilter == '7') return p.type.toLowerCase().contains('7');
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'UNILAND SPORT PARK',
        subtitle: authProvider.isAuthenticated
            ? 'Hội viên: ${authProvider.user?.fullName ?? "Thành viên"}'
            : 'UNILAND SPORT PARK • HỆ THỐNG ĐẶT SÂN TIÊU CHUẨN',
        showLiveIndicator: true,
        actions: [
          if (authProvider.isAuthenticated) ...[
            Stack(
              clipBehavior: Clip.none,
              children: [
                IconButton(
                  icon: const Icon(Icons.notifications_outlined, color: AppColors.pitchBlack, size: 22),
                  tooltip: 'Thông báo',
                  onPressed: () async {
                    await Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const NotificationsScreen()),
                    );
                    if (mounted) _fetchUnreadNotifications();
                  },
                ),
                if (_unreadNotifications > 0)
                  Positioned(
                    right: 6,
                    top: 6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppColors.danger,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        _unreadNotifications > 9 ? '9+' : '$_unreadNotifications',
                        style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
              ],
            ),
            IconButton(
              icon: const Icon(Icons.logout, color: AppColors.danger, size: 20),
              tooltip: 'Đăng xuất',
              onPressed: _handleLogout,
            ),
          ] else
            Padding(
              padding: const EdgeInsets.only(right: 8.0),
              child: SwissButton(
                text: 'Đăng nhập',
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  );
                },
                variant: SwissButtonVariant.outline,
                height: 32,
                fontSize: 11,
              ),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          _loadPitches();
          await _fetchEvents();
        },
        color: AppColors.primary,
        child: Column(
          children: [
            // ── 0. BANNER CẢNH BÁO CHẾ ĐỘ NGOẠI TUYẾN (OFFLINE MODE) ───────
            if (pitchProvider.isOfflineMode || authProvider.isOfflineSession)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                color: const Color(0xFFFEF3C7),
                child: Row(
                  children: [
                    const Icon(Icons.cloud_off_rounded, size: 16, color: Color(0xFFB45309)),
                    const SizedBox(width: 8),
                    const Expanded(
                      child: Text(
                        'Đang ngoại tuyến — chỉ xem dữ liệu đã lưu & vé QR.',
                        style: TextStyle(fontSize: 12, color: Color(0xFFB45309), fontWeight: FontWeight.w700),
                      ),
                    ),
                    TextButton(
                      onPressed: () async {
                        await authProvider.tryAutoLogin();
                        _loadPitches();
                        await _fetchEvents();
                        await _fetchUnreadNotifications();
                      },
                      style: TextButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      child: const Text(
                        'Thử lại',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF92400E)),
                      ),
                    ),
                  ],
                ),
              ),

            // ── 1. ATHLETIC STATS COUNTER MATRIX ───────────────────────────
            Container(
              decoration: const BoxDecoration(
                color: AppColors.surface,
                border: Border(bottom: BorderSide(color: AppColors.border, width: 1.0)),
              ),
              child: Row(
                children: [
                  _buildStatItem('100%', 'CỎ FIFA PRO', AppColors.primary),
                  Container(width: 1, height: 42, color: AppColors.border),
                  _buildStatItem('500 LUX', 'ĐÈN LED ĐÊM', AppColors.pitchBlack),
                  Container(width: 1, height: 42, color: AppColors.border),
                  _buildStatItem('10S', 'GIỮ CHỖ REALTIME', AppColors.primary),
                ],
              ),
            ),

            // ── 1B. ĐỊA CHỈ CỤM SÂN & CHỈ ĐƯỜNG GOOGLE MAPS (ST-25) ────────
            if (pitchProvider.pitches.isNotEmpty &&
                (pitchProvider.pitches.first.venueAddress?.trim().isNotEmpty ?? false))
              InkWell(
                onTap: () async {
                  final rawUrl = pitchProvider.pitches.first.venueGoogleMapsUrl?.trim() ?? '';
                  if (rawUrl.isEmpty) return;
                  final normalized = rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
                      ? rawUrl
                      : 'https://$rawUrl';
                  final uri = Uri.tryParse(normalized);
                  if (uri == null) return;
                  final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
                  if (!launched) {
                    await launchUrl(uri, mode: LaunchMode.platformDefault);
                  }
                },
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                  decoration: const BoxDecoration(
                    color: AppColors.emeraldBg,
                    border: Border(bottom: BorderSide(color: AppColors.border, width: 1.0)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.location_on, size: 15, color: AppColors.primary),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          pitchProvider.pitches.first.venueAddress!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: AppColors.pitchBlack,
                          ),
                        ),
                      ),
                      if (pitchProvider.pitches.first.venueGoogleMapsUrl?.trim().isNotEmpty ?? false) ...[
                        const SizedBox(width: 8),
                        const Text(
                          'Chỉ đường →',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: AppColors.primaryDark,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),

            // ── 1C. DẢI SỰ KIỆN & THÔNG BÁO TỪ ADMIN (ST-38) ───────────────
            if (_events.isNotEmpty) _buildEventsStrip(),

            // ── 2. THANH LỌC LOẠI SÂN THỤY SĨ (TABS 1PX) ───────────────────
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: const BoxDecoration(
                color: AppColors.canvas,
                border: Border(bottom: BorderSide(color: AppColors.border, width: 1.0)),
              ),
              child: Row(
                children: [
                  _buildFilterTab('TẤT CẢ SÂN', 'all'),
                  const SizedBox(width: 8),
                  _buildFilterTab('SÂN 5 NGƯỜI', '5'),
                  const SizedBox(width: 8),
                  _buildFilterTab('SÂN 7 NGƯỜI', '7'),
                ],
              ),
            ),

            // ── 3. DANH SÁCH SÂN BÓNG ───────────────────────────────────────
            Expanded(
              child: pitchProvider.isLoading
                  ? const Center(
                      child: CircularProgressIndicator(color: AppColors.primary),
                    )
                  : pitchProvider.errorMessage != null
                      ? Center(
                          child: Padding(
                            padding: const EdgeInsets.all(24.0),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(Icons.cloud_off, size: 40, color: AppColors.danger),
                                const SizedBox(height: 10),
                                Text(
                                  pitchProvider.errorMessage!,
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(color: AppColors.textSecondary, fontSize: 13),
                                ),
                                const SizedBox(height: 14),
                                SwissButton(
                                  text: 'Thử lại',
                                  onPressed: _loadPitches,
                                  variant: SwissButtonVariant.primary,
                                  height: 38,
                                ),
                              ],
                            ),
                          ),
                        )
                      : filteredPitches.isEmpty
                          ? Center(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Text('⚽', style: TextStyle(fontSize: 36)),
                                  const SizedBox(height: 10),
                                  Text(
                                    _selectedFilter == '7'
                                        ? 'Hiện chưa có sân 7 người nào.'
                                        : _selectedFilter == '5'
                                            ? 'Hiện chưa có sân 5 người nào.'
                                            : 'Không tìm thấy sân bóng nào phù hợp.',
                                    style: const TextStyle(color: AppColors.textSecondary, fontSize: 13),
                                  ),
                                ],
                              ),
                            )
                          : ListView.builder(
                              padding: const EdgeInsets.all(16),
                              itemCount: filteredPitches.length,
                              itemBuilder: (ctx, index) {
                                final pitch = filteredPitches[index];
                                return _buildSwissPitchCard(pitch, currencyFormatter);
                              },
                            ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatItem(String number, String label, Color accentColor) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8.0, horizontal: 4.0),
        child: Column(
          children: [
            Text(
              number,
              style: TextStyle(
                color: accentColor,
                fontSize: 13.0,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.2,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: const TextStyle(
                color: AppColors.textSecondary,
                fontSize: 9.5,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.3,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterTab(String label, String value) {
    final isSelected = _selectedFilter == value;
    return Expanded(
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(4),
          onTap: () {
            setState(() {
              _selectedFilter = value;
            });
            _loadPitches();
          },
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            padding: const EdgeInsets.symmetric(vertical: 7),
            decoration: BoxDecoration(
              color: isSelected ? AppColors.primary : AppColors.surface,
              borderRadius: BorderRadius.circular(4),
              border: Border.all(
                color: isSelected ? AppColors.primaryDark : AppColors.border,
                width: 1.0,
              ),
            ),
            alignment: Alignment.center,
            child: Text(
              label,
              style: TextStyle(
                color: isSelected ? Colors.white : AppColors.pitchBlack,
                fontWeight: FontWeight.w800,
                fontSize: 11,
                letterSpacing: 0.2,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSwissPitchCard(PitchModel pitch, NumberFormat formatter) {
    final isSeven = pitch.type.toLowerCase().contains('7');

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: AppColors.canvas,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: AppColors.border, width: 1.0),
        boxShadow: const [
          BoxShadow(
            color: Color(0x080F172A),
            offset: Offset(0, 1),
            blurRadius: 3,
          )
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(4),
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => PitchDetailScreen(pitchId: pitch.id),
              ),
            );
          },
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── 1. ĐƯỜNG HAIRLINE XANH EMERALD 3PX TRÊN ĐỈNH THẺ SÂN ────
              Container(
                height: 3.0,
                decoration: const BoxDecoration(
                  color: AppColors.primary,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(3)),
                ),
              ),

              // ── 2. ẢNH SÂN ──────────────────────────────────────────────
              Stack(
                children: [
                  AppImage(
                    imageUrl: pitch.image,
                    height: 160,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),

                  // Tag loại sân Thụy Sĩ
                  Positioned(
                    top: 10,
                    left: 10,
                    child: SwissBadge(
                      label: isSeven ? 'SÂN 7 NGƯỜI' : 'SÂN 5 NGƯỜI',
                      variant: isSeven ? SwissBadgeVariant.info : SwissBadgeVariant.success,
                    ),
                  ),

                  // Tag trạng thái
                  if (pitch.isMaintenance)
                    const Positioned(
                      top: 10,
                      right: 10,
                      child: SwissBadge(
                        label: 'BẢO TRÌ',
                        variant: SwissBadgeVariant.warning,
                      ),
                    ),
                ],
              ),

              // ── 3. THÔNG TIN CHI TIẾT SÂN ─────────────────────────────────
              Padding(
                padding: const EdgeInsets.all(14.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            pitch.name,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: AppColors.pitchBlack,
                              letterSpacing: -0.3,
                            ),
                          ),
                        ),
                        // Đánh giá sao gọn gàng
                        Row(
                          children: [
                            const Icon(Icons.star, color: Color(0xFFD97706), size: 15),
                            const SizedBox(width: 3),
                            Text(
                              pitch.averageRating.toStringAsFixed(1),
                              style: const TextStyle(
                                color: AppColors.pitchBlack,
                                fontWeight: FontWeight.w800,
                                fontSize: 13,
                              ),
                            ),
                            Text(
                              ' (${pitch.reviewCount})',
                              style: const TextStyle(color: AppColors.textMuted, fontSize: 11),
                            ),
                          ],
                        ),
                      ],
                    ),
                    if (pitch.safeIsComposite) ...[
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEFF6FF),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(color: const Color(0xFFBFDBFE)),
                        ),
                        child: Text(
                          (pitch.linkedPitchNames?.isNotEmpty ?? false)
                              ? '🔗 Sân gộp: ${pitch.linkedPitchNames!.join(' + ')}'
                              : '🔗 Mô hình sân gộp',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF1D4ED8),
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),

                    // Giá tiền cơ bản & Nút đặt sân dứt khoát
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'GIÁ TIÊU CHUẨN:',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: AppColors.textSecondary,
                                letterSpacing: 0.5,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${formatter.format(pitch.priceDefault)} / h',
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w900,
                                color: AppColors.primary,
                              ),
                            ),
                          ],
                        ),
                        SwissButton(
                          text: pitch.isMaintenance ? 'Tạm Ngưng' : 'Đặt Sân Ngay →',
                          onPressed: pitch.isMaintenance ? null : () => _handleQuickBook(pitch),
                          variant: pitch.isMaintenance
                              ? SwissButtonVariant.outline
                              : SwissButtonVariant.primary,
                          height: 36,
                          fontSize: 12,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Map<String, dynamic> _eventTypeMeta(String? type) {
    switch (type) {
      case 'tournament':
        return {'label': '🏆 GIẢI ĐẤU', 'bg': const Color(0xFFFEF3C7), 'fg': const Color(0xFFB45309)};
      case 'promotion':
        return {'label': '🎁 KHUYẾN MÃI', 'bg': const Color(0xFFECFDF5), 'fg': const Color(0xFF047857)};
      case 'maintenance':
        return {'label': '🔧 BẢO TRÌ', 'bg': const Color(0xFFFEF2F2), 'fg': const Color(0xFFB91C1C)};
      case 'notice':
        return {'label': '📢 THÔNG BÁO', 'bg': const Color(0xFFF1F5F9), 'fg': const Color(0xFF334155)};
      default:
        return {'label': '🎉 SỰ KIỆN', 'bg': const Color(0xFFEFF6FF), 'fg': const Color(0xFF1D4ED8)};
    }
  }

  Widget _buildEventsStrip() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: const BoxDecoration(
        color: Color(0xFFFFFBEB),
        border: Border(bottom: BorderSide(color: Color(0xFFFDE68A), width: 1.0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: Row(
              children: [
                const Icon(Icons.campaign_rounded, size: 16, color: Color(0xFFB45309)),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'SỰ KIỆN & THÔNG BÁO (${_events.length})',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF92400E),
                      letterSpacing: 0.4,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 84,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              itemCount: _events.length,
              itemBuilder: (ctx, i) {
                final ev = _events[i];
                final meta = _eventTypeMeta(ev['event_type']?.toString());
                final isPinned = ev['is_pinned'] == 1 || ev['is_pinned'] == true;
                final imgUrl = ev['image_url']?.toString();
                return Container(
                  width: 265,
                  margin: const EdgeInsets.only(right: 10),
                  child: Material(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(6),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(6),
                      onTap: () => _openEventDetailSheet(ev),
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(
                            color: isPinned ? const Color(0xFFF59E0B) : AppColors.border,
                            width: isPinned ? 1.4 : 1.0,
                          ),
                        ),
                        child: Row(
                          children: [
                            if (imgUrl != null && imgUrl.trim().isNotEmpty) ...[
                              ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: AppImage(
                                  imageUrl: imgUrl,
                                  width: 64,
                                  height: 64,
                                  fit: BoxFit.cover,
                                ),
                              ),
                              const SizedBox(width: 8),
                            ],
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: meta['bg'] as Color,
                                      borderRadius: BorderRadius.circular(3),
                                    ),
                                    child: Text(
                                      '${isPinned ? "📌 " : ""}${meta['label']}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 9.5,
                                        fontWeight: FontWeight.w800,
                                        color: meta['fg'] as Color,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '${ev['title'] ?? ''}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.pitchBlack,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${ev['content'] ?? ''}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  void _openEventDetailSheet(Map<String, dynamic> ev) {
    final meta = _eventTypeMeta(ev['event_type']?.toString());
    final isPinned = ev['is_pinned'] == 1 || ev['is_pinned'] == true;
    final imgUrl = ev['image_url']?.toString();
    final startDate = ev['start_date']?.toString() ?? '';
    final endDate = ev['end_date']?.toString() ?? '';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(14)),
      ),
      builder: (ctx) => SafeArea(
        child: DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.65,
          minChildSize: 0.4,
          maxChildSize: 0.9,
          builder: (_, scrollController) => SingleChildScrollView(
            controller: scrollController,
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    margin: const EdgeInsets.only(bottom: 14),
                    decoration: BoxDecoration(
                      color: AppColors.border,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: meta['bg'] as Color,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        '${isPinned ? "📌 " : ""}${meta['label']}',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: meta['fg'] as Color,
                        ),
                      ),
                    ),
                    const Spacer(),
                    IconButton(
                      icon: const Icon(Icons.close, size: 20),
                      onPressed: () => Navigator.of(ctx).pop(),
                    ),
                  ],
                ),
                if (imgUrl != null && imgUrl.trim().isNotEmpty) ...[
                  const SizedBox(height: 10),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: AppImage(
                      imageUrl: imgUrl,
                      width: double.infinity,
                      height: 180,
                      fit: BoxFit.cover,
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                Text(
                  '${ev['title'] ?? ''}',
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: AppColors.pitchBlack,
                    height: 1.3,
                  ),
                ),
                if (startDate.isNotEmpty || endDate.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(
                    '📅 Thời gian: ${startDate.isNotEmpty ? startDate : "..."} → ${endDate.isNotEmpty ? endDate : "Không giới hạn"}',
                    style: const TextStyle(fontSize: 12, color: AppColors.textSecondary, fontWeight: FontWeight.w600),
                  ),
                ],
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.canvas,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Text(
                    '${ev['content'] ?? ''}',
                    style: const TextStyle(fontSize: 13.5, color: AppColors.pitchBlack, height: 1.55),
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: SwissButton(
                    text: 'Đóng thông báo',
                    onPressed: () => Navigator.of(ctx).pop(),
                    variant: SwissButtonVariant.primary,
                    height: 42,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
