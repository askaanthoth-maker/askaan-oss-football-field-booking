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

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
    });

    // Khởi tạo và lắng nghe sự kiện Check-in thành công qua Socket.io
    SocketService().initSocket();
    SocketService().on('check_in_success', (data) {
      if (mounted) {
        debugPrint('📡 [MOBILE] Quầy vừa quét check-in, cập nhật lại danh sách vé...');
        Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Snapshot Sync: Tự động kéo lại dữ liệu vé khi mở lại App từ chế độ sleep/background
    if (state == AppLifecycleState.resumed) {
      debugPrint('📱 [APP RESUMED] Tự động đồng bộ Snapshot vé và tái kết nối Socket...');
      SocketService().reconnectIfNeeded();
      if (mounted) {
        Provider.of<BookingProvider>(context, listen: false).fetchMyBookings();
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

  @override
  Widget build(BuildContext context) {
    final bookingProvider = Provider.of<BookingProvider>(context);

    // Lọc danh sách theo trạng thái
    final filteredBookings = bookingProvider.myBookings.where((b) {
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
              child: const Row(
                children: [
                  Icon(Icons.cloud_off_rounded, size: 16, color: Color(0xFFB45309)),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Đang mở vé Ngoại Tuyến (Offline). Bạn vẫn có thể dùng mã QR để check-in tại sân!',
                      style: TextStyle(fontSize: 12, color: Color(0xFFB45309), fontWeight: FontWeight.bold),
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

          // Nội dung danh sách vé
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => bookingProvider.fetchMyBookings(),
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
                      : filteredBookings.isEmpty
                          ? Center(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Text('⚽', style: TextStyle(fontSize: 36)),
                                  const SizedBox(height: 12),
                                  Text(
                                    _selectedStatusFilter == 'all'
                                        ? 'Bạn chưa có đơn đặt sân nào.'
                                        : 'Không có vé nào ở trạng thái này.',
                                    style: const TextStyle(
                                      color: AppColors.pitchBlack,
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  const Text(
                                    'Hãy ra trang chủ để chọn sân và khung giờ phù hợp nhé!',
                                    style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
                                  ),
                                ],
                              ),
                            )
                          : ListView.builder(
                              padding: const EdgeInsets.all(16),
                              itemCount: filteredBookings.length,
                              itemBuilder: (ctx, idx) {
                                final booking = filteredBookings[idx];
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
}
