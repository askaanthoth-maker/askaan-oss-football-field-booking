import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:dio/dio.dart';
import '../core/app_colors.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../core/socket_service.dart';
import '../models/booking_model.dart';
import '../providers/booking_provider.dart';
import '../providers/auth_provider.dart';
import 'ticket_detail_screen.dart';
import 'customer_stats_screen.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';
import '../widgets/digital_pass_card.dart';

class MyBookingsScreen extends StatefulWidget {
  const MyBookingsScreen({super.key});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> with WidgetsBindingObserver {
  final Dio _dio = ApiClient().dio;
  final NumberFormat _currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');
  String _selectedStatusFilter = 'all'; // 'all', 'pending', 'confirmed', 'checked_in', 'completed', 'cancelled'
  String _selectedTimeFilter = 'all'; // 'all', 'this_week', 'this_month', 'last_month', 'this_year', 'custom'
  DateTimeRange? _customDateRange;
  List<Map<String, dynamic>> _notifications = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
      _fetchNotifications();
    });

    // Khởi tạo và lắng nghe sự kiện Check-in & Đổi lịch thành công qua Socket.io
    SocketService().initSocket();
    SocketService().on('check_in_success', (data) {
      if (mounted) {
        debugPrint('📡 [MOBILE] Quầy vừa quét check-in, cập nhật lại danh sách vé...');
        Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
      }
    });
    SocketService().on('booking:rescheduled', (data) {
      if (!mounted) return;
      final user = Provider.of<AuthProvider>(context, listen: false).user;
      final map = data is Map ? data : null;
      final isMine = map == null ||
          (user != null &&
              ((map['customer_id'] != null && map['customer_id'].toString() == user.id.toString()) ||
                  (map['customer_phone'] != null && map['customer_phone'].toString() == user.phone)));
      if (isMine) {
        debugPrint('📡 [MOBILE] Admin vừa chuyển lịch đơn, tải lại vé & thông báo...');
        Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
        _fetchNotifications();
      }
    });
  }

  Future<void> _fetchNotifications() async {
    try {
      final res = await _dio.get(ApiEndpoints.myNotifications);
      if (mounted && res.data is Map && res.data['success'] == true) {
        final raw = res.data['data'] as List? ?? [];
        setState(() {
          _notifications = raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
        });
      }
    } catch (_) {}
  }

  Future<void> _markNotificationRead([int? notifId]) async {
    try {
      await _dio.patch(
        ApiEndpoints.readAllNotifications,
        data: notifId != null ? {'notification_id': notifId} : {},
      );
      if (mounted) {
        setState(() {
          if (notifId != null) {
            _notifications.removeWhere((n) => n['id'] == notifId);
          } else {
            _notifications.clear();
          }
        });
      }
    } catch (_) {}
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Snapshot Sync: Tự động kéo lại dữ liệu vé khi mở lại App từ chế độ sleep/background
    if (state == AppLifecycleState.resumed) {
      debugPrint('📱 [APP RESUMED] Tự động đồng bộ Snapshot vé và tái kết nối Socket...');
      SocketService().reconnectIfNeeded();
      if (mounted) {
        Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
        _fetchNotifications();
      }
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  // Mở màn hình Chi Tiết Vé Điện Tử
  void _openTicketDetail(BookingModel booking) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => TicketDetailScreen(
          bookingId: booking.id,
          initialBooking: booking,
        ),
      ),
    ).then((_) {
      if (mounted) {
        Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
      }
    });
  }

  // Xử lý yêu cầu hủy đơn đặt sân
  void _handleCancelBooking(BookingModel booking) async {
    final bookingProvider = Provider.of<BookingProvider>(context, listen: false);
    if (bookingProvider.isOfflineMode) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Đang ngoại tuyến — cần kết nối mạng để hủy đơn đặt sân.'),
          backgroundColor: Color(0xFFB45309),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Hủy vé đặt sân', style: TextStyle(color: AppColors.textPrimary)),
        content: Text(
          'Bạn có chắc chắn muốn hủy đơn vé #${booking.id} (${booking.pitchName}) ngày ${booking.bookingDate}?',
          style: const TextStyle(color: AppColors.textSecondary),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Giữ lại', style: TextStyle(color: AppColors.textSecondary)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.danger),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Xác nhận Hủy', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirm == true && mounted) {
      final res = await Provider.of<BookingProvider>(context, listen: false).cancelBooking(booking.id);
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message']),
          backgroundColor: res['success'] ? AppColors.success : AppColors.danger,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  // Mở hộp thoại đánh giá chất lượng sân khi trận đấu hoàn tất
  void _openReviewDialog(BookingModel booking) {
    int rating = 5;
    final commentController = TextEditingController();

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: AppColors.surface,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Row(
            children: [
              const Icon(Icons.star, color: Colors.amber, size: 22),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Đánh giá ${booking.pitchName}',
                  style: const TextStyle(color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.bold),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Chất lượng sân bóng và dịch vụ thế nào?',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
              ),
              const SizedBox(height: 14),

              // Chọn số sao
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(5, (idx) {
                  final star = idx + 1;
                  return IconButton(
                    icon: Icon(
                      star <= rating ? Icons.star : Icons.star_border,
                      color: Colors.amber,
                      size: 30,
                    ),
                    onPressed: () {
                      setDialogState(() {
                        rating = star;
                      });
                    },
                  );
                }),
              ),
              const SizedBox(height: 10),

              // Ô nhập nhận xét
              TextField(
                controller: commentController,
                maxLines: 3,
                style: const TextStyle(color: AppColors.textPrimary, fontSize: 13),
                decoration: InputDecoration(
                  hintText: 'Nhập cảm nhận của bạn về mặt cỏ, ánh sáng, phục vụ...',
                  hintStyle: const TextStyle(color: AppColors.textMuted, fontSize: 12),
                  filled: true,
                  fillColor: AppColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Bỏ qua', style: TextStyle(color: AppColors.textMuted)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary),
              onPressed: () async {
                Navigator.of(ctx).pop();
                try {
                  final authProvider = Provider.of<AuthProvider>(context, listen: false);
                  String customerName = authProvider.user?.fullName.trim() ?? '';
                  if (customerName.isEmpty) {
                    customerName = booking.customerName.trim();
                  }
                  if (customerName.isEmpty) {
                    customerName = authProvider.user?.username.trim() ?? 'Khách hàng';
                  }
                  String customerPhone = authProvider.user?.phone?.trim() ?? booking.customerPhone.trim();

                  final res = await _dio.post(
                    ApiEndpoints.pitchReviews(booking.pitchId),
                    data: {
                      'customer_name': customerName,
                      'customer_phone': customerPhone,
                      'rating': rating,
                      'comment': commentController.text.trim(),
                    },
                  );

                  if (mounted && (res.data['success'] == true || res.statusCode == 200 || res.statusCode == 201)) {
                    showDialog(
                      context: context,
                      builder: (dialogCtx) => AlertDialog(
                        backgroundColor: AppColors.surface,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                        content: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 68,
                              height: 68,
                              decoration: BoxDecoration(
                                color: AppColors.success.withValues(alpha: 0.15),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.check_circle_rounded,
                                color: AppColors.success,
                                size: 48,
                              ),
                            ),
                            const SizedBox(height: 16),
                            const Text(
                              'Đánh Giá Thành Công!',
                              style: TextStyle(
                                color: AppColors.textPrimary,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 10),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: List.generate(5, (i) => Icon(
                                i < rating ? Icons.star : Icons.star_border,
                                color: Colors.amber,
                                size: 22,
                              )),
                            ),
                            const SizedBox(height: 12),
                            Text(
                              'Cảm ơn bạn đã gửi đánh giá cho ${booking.pitchName}. Ý kiến của bạn sẽ giúp ban quản lý nâng cao chất lượng sân cỏ và dịch vụ!',
                              style: const TextStyle(
                                color: AppColors.textSecondary,
                                fontSize: 13,
                                height: 1.45,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 22),
                            SizedBox(
                              width: double.infinity,
                              height: 44,
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.primary,
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                onPressed: () => Navigator.of(dialogCtx).pop(),
                                child: const Text(
                                  'Xác Nhận & Đóng',
                                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  } else {
                    if (mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(res.data['message'] ?? 'Không thể gửi đánh giá.'),
                          backgroundColor: AppColors.danger,
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    }
                  }
                } on DioException catch (e) {
                  final errorMsg = e.response?.data is Map && e.response?.data['message'] != null
                      ? e.response!.data['message']
                      : 'Lỗi gửi đánh giá, vui lòng kiểm tra kết nối.';
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(errorMsg), backgroundColor: AppColors.danger, behavior: SnackBarBehavior.floating),
                    );
                  }
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Lỗi gửi đánh giá: $e'), backgroundColor: AppColors.danger, behavior: SnackBarBehavior.floating),
                    );
                  }
                }
              },
              child: const Text('Gửi Đánh Giá', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  bool _isInSelectedTimeRange(String bookingDateStr) {
    if (_selectedTimeFilter == 'all') return true;
    final match = RegExp(r'(\d{4})-(\d{2})-(\d{2})').firstMatch(bookingDateStr.trim());
    if (match == null) return false;
    final d = DateTime(
      int.parse(match.group(1)!),
      int.parse(match.group(2)!),
      int.parse(match.group(3)!),
    );
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);

    switch (_selectedTimeFilter) {
      case 'this_week':
        final startOfWeek = today.subtract(Duration(days: today.weekday - 1));
        final endOfWeek = startOfWeek.add(const Duration(days: 6));
        return !d.isBefore(startOfWeek) && !d.isAfter(endOfWeek);
      case 'this_month':
        return d.year == today.year && d.month == today.month;
      case 'last_month':
        final lastMonth = DateTime(today.year, today.month - 1, 1);
        return d.year == lastMonth.year && d.month == lastMonth.month;
      case 'this_year':
        return d.year == today.year;
      case 'custom':
        if (_customDateRange == null) return true;
        final start = DateTime(_customDateRange!.start.year, _customDateRange!.start.month, _customDateRange!.start.day);
        final end = DateTime(_customDateRange!.end.year, _customDateRange!.end.month, _customDateRange!.end.day);
        return !d.isBefore(start) && !d.isAfter(end);
      default:
        return true;
    }
  }

  double _calcBookingHours(BookingModel b) {
    final sParts = b.startTime.split(':');
    final eParts = b.endTime.split(':');
    if (sParts.length < 2 || eParts.length < 2) return 0.0;
    final sh = int.tryParse(sParts[0]) ?? 0;
    final sm = int.tryParse(sParts[1]) ?? 0;
    final eh = int.tryParse(eParts[0]) ?? 0;
    final em = int.tryParse(eParts[1]) ?? 0;
    final diff = (eh * 60 + em) - (sh * 60 + sm);
    return diff > 0 ? diff / 60.0 : 0.0;
  }

  Future<void> _pickCustomDateRange() async {
    final now = DateTime.now();
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(now.year - 2, 1, 1),
      lastDate: DateTime(now.year + 1, 12, 31),
      initialDateRange: _customDateRange ??
          DateTimeRange(
            start: DateTime(now.year, now.month, 1),
            end: now,
          ),
      helpText: 'CHỌN KHOẢNG THỜI GIAN THỐNG KÊ',
      confirmText: 'ÁP DỤNG',
      cancelText: 'HỦY',
    );
    if (picked != null && mounted) {
      setState(() {
        _customDateRange = picked;
        _selectedTimeFilter = 'custom';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final bookingProvider = Provider.of<BookingProvider>(context);

    // 1. Lọc theo khoảng thời gian (ST-30 / TASK-117)
    final timeFilteredBookings = bookingProvider.myBookings
        .where((b) => _isInSelectedTimeRange(b.bookingDate))
        .toList();

    // 2. Tính KPI thống kê cá nhân trong kỳ
    final playedBookings = timeFilteredBookings
        .where((b) => b.status == 'checked_in' || b.status == 'completed')
        .toList();
    final spentBookings = timeFilteredBookings
        .where((b) =>
            b.status != 'cancelled' &&
            (b.status == 'checked_in' || b.status == 'completed' || b.paymentStatus == 'paid'))
        .toList();
    final totalSpent = spentBookings.fold<double>(0.0, (sum, b) => sum + b.totalAmount);
    final totalPitchSpent = spentBookings.fold<double>(0.0, (sum, b) => sum + b.safePitchPrice);
    final totalServiceSpent = spentBookings.fold<double>(0.0, (sum, b) => sum + b.safeServicePrice);
    final totalPlayedHours = playedBookings.fold<double>(0.0, (sum, b) => sum + _calcBookingHours(b));

    // 3. Lọc danh sách theo trạng thái
    final filteredBookings = timeFilteredBookings.where((b) {
      if (_selectedStatusFilter == 'all') return true;
      return b.status.toLowerCase() == _selectedStatusFilter.toLowerCase();
    }).toList();

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'VÉ CỦA TÔI',
        subtitle: 'DIGITAL MATCH PASS SYSTEM',
        actions: [
          IconButton(
            tooltip: 'Thống kê cá nhân',
            icon: const Icon(Icons.bar_chart_rounded, color: AppColors.primary, size: 22),
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => CustomerStatsScreen(
                    initialTimeFilter: _selectedTimeFilter,
                    initialCustomRange: _customDateRange,
                  ),
                ),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.primary, size: 20),
            onPressed: () => bookingProvider.fetchMyBookings(),
          ),
        ],
      ),
      body: Column(
        children: [
          // Banner Cảnh Báo Chế Độ Ngoại Tuyến (Offline Caching)
          if (bookingProvider.isOfflineMode)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              color: const Color(0xFFFEF3C7),
              child: Row(
                children: [
                  const Icon(Icons.cloud_off_rounded, size: 16, color: Color(0xFFB45309)),
                  const SizedBox(width: 8),
                  const Expanded(
                    child: Text(
                      'Đang mở vé Ngoại Tuyến (Offline). Bạn vẫn có thể dùng mã QR để check-in tại sân!',
                      style: TextStyle(fontSize: 12, color: Color(0xFFB45309), fontWeight: FontWeight.bold),
                    ),
                  ),
                  TextButton(
                    onPressed: () async {
                      await bookingProvider.fetchMyBookings();
                      await _fetchNotifications();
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

          // Thanh lọc trạng thái 6 mức Thụy Sĩ phẳng
          Container(
            height: 44,
            decoration: const BoxDecoration(
              color: AppColors.canvas,
              border: Border(bottom: BorderSide(color: AppColors.border, width: 1.0)),
            ),
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              children: [
                _buildStatusFilterChip('TẤT CẢ', 'all'),
                _buildStatusFilterChip('CHỜ DUYỆT', 'pending'),
                _buildStatusFilterChip('ĐÃ DUYỆT', 'confirmed'),
                _buildStatusFilterChip('ĐANG ĐÁ', 'checked_in'),
                _buildStatusFilterChip('HOÀN TẤT', 'completed'),
                _buildStatusFilterChip('ĐÃ HỦY', 'cancelled'),
              ],
            ),
          ),

          // Nội dung danh sách vé kèm khối Thống kê cá nhân + Bộ lọc thời gian (cuộn mượt không tràn)
          Expanded(
            child: RefreshIndicator(
              onRefresh: () async {
                await bookingProvider.fetchMyBookings();
                await _fetchNotifications();
              },
              color: AppColors.primary,
              child: bookingProvider.isLoading
                  ? const Center(child: CircularProgressIndicator(color: AppColors.primary))
                  : bookingProvider.errorMessage != null
                      ? Center(
                          child: Padding(
                            padding: const EdgeInsets.all(24.0),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(Icons.error_outline, size: 40, color: AppColors.danger),
                                const SizedBox(height: 12),
                                Text(
                                  bookingProvider.errorMessage!,
                                  style: const TextStyle(color: AppColors.textSecondary),
                                  textAlign: TextAlign.center,
                                ),
                                const SizedBox(height: 16),
                                SwissButton(
                                  text: 'Thử lại',
                                  onPressed: () => bookingProvider.fetchMyBookings(),
                                  variant: SwissButtonVariant.primary,
                                  height: 38,
                                ),
                              ],
                            ),
                          ),
                        )
                      : ListView.builder(
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: const EdgeInsets.all(16),
                          itemCount: filteredBookings.isEmpty ? 2 : filteredBookings.length + 1,
                          itemBuilder: (ctx, idx) {
                            if (idx == 0) {
                              return Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  if (_notifications.isNotEmpty) _buildRescheduleNotificationsBanner(),
                                  _buildPersonalStatsCard(
                                    playedCount: playedBookings.length,
                                    totalSpent: totalSpent,
                                    pitchSpent: totalPitchSpent,
                                    serviceSpent: totalServiceSpent,
                                    playedHours: totalPlayedHours,
                                    totalInPeriod: timeFilteredBookings.length,
                                  ),
                                ],
                              );
                            }
                            if (filteredBookings.isEmpty) {
                              return Padding(
                                padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 12),
                                child: Column(
                                  children: [
                                    const Text('⚽', style: TextStyle(fontSize: 36)),
                                    const SizedBox(height: 12),
                                    Text(
                                      _selectedTimeFilter == 'all' && _selectedStatusFilter == 'all'
                                          ? 'Bạn chưa có đơn đặt sân nào.'
                                          : 'Không có đơn đặt sân nào trong bộ lọc này.',
                                      textAlign: TextAlign.center,
                                      style: const TextStyle(
                                        color: AppColors.pitchBlack,
                                        fontSize: 15,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    const Text(
                                      'Thử đổi mốc thời gian hoặc ra trang chủ để đặt ca mới nhé!',
                                      textAlign: TextAlign.center,
                                      style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
                                    ),
                                  ],
                                ),
                              );
                            }
                            final booking = filteredBookings[idx - 1];
                            final canCancel = ['pending', 'confirmed'].contains(booking.status);
                            return DigitalPassCard(
                              booking: booking,
                              onViewDetail: () => _openTicketDetail(booking),
                              onPayVietQr: () => _openTicketDetail(booking),
                              onCancel: canCancel ? () => _handleCancelBooking(booking) : null,
                            );
                          },
                        ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPersonalStatsCard({
    required int playedCount,
    required double totalSpent,
    required double pitchSpent,
    required double serviceSpent,
    required double playedHours,
    required int totalInPeriod,
  }) {
    final df = DateFormat('dd/MM');
    final customLabel = _customDateRange != null
        ? '${df.format(_customDateRange!.start)} - ${df.format(_customDateRange!.end)}'
        : 'Tùy chọn';

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: AppColors.border, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.bar_chart_rounded, size: 17, color: AppColors.primary),
              const SizedBox(width: 6),
              const Expanded(
                child: Text(
                  'THỐNG KÊ CÁ NHÂN',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: AppColors.pitchBlack,
                    letterSpacing: 0.3,
                  ),
                ),
              ),
              Text(
                '$totalInPeriod đơn trong kỳ',
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.textSecondary),
              ),
              const SizedBox(width: 8),
              InkWell(
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => CustomerStatsScreen(
                        initialTimeFilter: _selectedTimeFilter,
                        initialCustomRange: _customDateRange,
                      ),
                    ),
                  );
                },
                child: const Text(
                  'Chi tiết →',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: AppColors.primary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Bộ lọc thời gian cuộn ngang
          SizedBox(
            height: 30,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                _buildTimeFilterChip('Tất cả', 'all'),
                _buildTimeFilterChip('Tuần này', 'this_week'),
                _buildTimeFilterChip('Tháng này', 'this_month'),
                _buildTimeFilterChip('Tháng trước', 'last_month'),
                _buildTimeFilterChip('Năm nay', 'this_year'),
                _buildTimeFilterChip('📅 $customLabel', 'custom', onTapOverride: _pickCustomDateRange),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // 2 thẻ KPI chính: Số trận đã đá & Tổng tiền đã tiêu
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.canvas,
                    borderRadius: BorderRadius.circular(4),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        '⚽ SỐ TRẬN ĐÃ ĐÁ',
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: AppColors.primaryDark),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '$playedCount trận',
                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: AppColors.pitchBlack),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '⏱️ ${playedHours.toStringAsFixed(1)} giờ ra sân',
                        style: const TextStyle(fontSize: 10, color: AppColors.textSecondary),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.canvas,
                    borderRadius: BorderRadius.circular(4),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        '💰 TỔNG TIỀN ĐÃ TIÊU',
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFFB45309)),
                      ),
                      const SizedBox(height: 4),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          _currencyFormat.format(totalSpent),
                          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Color(0xFFB45309)),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        serviceSpent > 0
                            ? 'Sân: ${_currencyFormat.format(pitchSpent)} • DV: ${_currencyFormat.format(serviceSpent)}'
                            : 'Tiền sân & dịch vụ đã đá',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 10, color: AppColors.textSecondary),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildTimeFilterChip(String label, String value, {VoidCallback? onTapOverride}) {
    final isSelected = _selectedTimeFilter == value;
    return Padding(
      padding: const EdgeInsets.only(right: 6.0),
      child: InkWell(
        borderRadius: BorderRadius.circular(4),
        onTap: onTapOverride ??
            () {
              setState(() {
                _selectedTimeFilter = value;
              });
            },
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            color: isSelected ? AppColors.primary : AppColors.canvas,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: isSelected ? AppColors.primaryDark : AppColors.border),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: isSelected ? Colors.white : AppColors.pitchBlack,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildStatusFilterChip(String label, String value) {
    final isSelected = _selectedStatusFilter == value;
    return Padding(
      padding: const EdgeInsets.only(right: 6.0),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(4),
          onTap: () {
            setState(() {
              _selectedStatusFilter = value;
            });
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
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

  Widget _buildRescheduleNotificationsBanner() {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFBEB),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: const Color(0xFFF59E0B), width: 1.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.notifications_active, color: Color(0xFFB45309), size: 18),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  'THÔNG BÁO ĐỔI LỊCH & ƯU ĐÃI (${_notifications.length})',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF92400E),
                  ),
                ),
              ),
              if (_notifications.length > 1)
                TextButton(
                  onPressed: () => _markNotificationRead(),
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    minimumSize: Size.zero,
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  child: const Text(
                    'Đã hiểu tất cả',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFFB45309)),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 8),
          ..._notifications.map((notif) {
            final notifId = notif['id'] is int ? notif['id'] as int : int.tryParse('${notif['id']}');
            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: const Color(0xFFFDE68A)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${notif['title'] ?? 'Thông báo cập nhật lịch sân'}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: AppColors.pitchBlack,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${notif['message'] ?? ''}',
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textSecondary,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Align(
                    alignment: Alignment.centerRight,
                    child: ElevatedButton(
                      onPressed: () => _markNotificationRead(notifId),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
                      ),
                      child: const Text('✓ Đã hiểu', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }
}
