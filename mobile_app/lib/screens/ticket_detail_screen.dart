import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:dio/dio.dart';
import 'package:provider/provider.dart';
import '../core/app_colors.dart';
import '../core/constants.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../core/socket_service.dart';
import '../models/booking_model.dart';
import '../providers/booking_provider.dart';
import '../providers/auth_provider.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';

class TicketDetailScreen extends StatefulWidget {
  final int bookingId;
  final BookingModel? initialBooking;

  const TicketDetailScreen({
    super.key,
    required this.bookingId,
    this.initialBooking,
  });

  @override
  State<TicketDetailScreen> createState() => _TicketDetailScreenState();
}

class _TicketDetailScreenState extends State<TicketDetailScreen> with WidgetsBindingObserver {
  final Dio _dio = ApiClient().dio;
  final NumberFormat _currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');

  bool _isLoading = true;
  String? _errorMessage;
  Map<String, dynamic>? _detailData;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _fetchBookingDetail();

    // Khởi tạo và lắng nghe sự kiện Check-in thành công qua Socket.io
    SocketService().initSocket();
    SocketService().on('check_in_success', (data) {
      if (mounted && data is Map) {
        final bId = data['booking_id']?.toString();
        if (bId == widget.bookingId.toString()) {
          debugPrint('📡 [TICKET] Vé #${widget.bookingId} vừa được quầy xác nhận Check-in!');
          _fetchBookingDetail();
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('🎉 Quầy lễ tân vừa quét mã QR xác nhận Check-in thành công!'),
              backgroundColor: AppColors.success,
              behavior: SnackBarBehavior.floating,
            ),
          );
        }
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      debugPrint('📱 [TICKET RESUMED] Kéo lại Snapshot chi tiết vé...');
      SocketService().reconnectIfNeeded();
      _fetchBookingDetail();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  Future<void> _fetchBookingDetail() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final res = await _dio.get(ApiEndpoints.bookingDetail(widget.bookingId));
      if (res.data['success'] == true) {
        setState(() {
          _detailData = res.data['data'];
          _isLoading = false;
        });
      } else {
        setState(() {
          _isLoading = false;
          _errorMessage = res.data['message'] ?? 'Không tải được chi tiết vé.';
        });
      }
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = 'Lỗi kết nối khi tải chi tiết vé: $e';
      });
    }
  }

  // Hủy vé đặt sân
  Future<void> _handleCancelBooking() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Row(
          children: [
            Icon(Icons.cancel_outlined, color: AppColors.danger),
            SizedBox(width: 8),
            Text('Hủy vé đặt sân', style: TextStyle(color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.bold)),
          ],
        ),
        content: Text(
          'Bạn có chắc chắn muốn hủy vé điện tử #${widget.bookingId}?',
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Giữ lại', style: TextStyle(color: AppColors.textMuted)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.danger,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Xác nhận Hủy', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );

    if (confirm == true && mounted) {
      final res = await Provider.of<BookingProvider>(context, listen: false).cancelBooking(widget.bookingId);
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message']),
          backgroundColor: res['success'] ? AppColors.success : AppColors.danger,
          behavior: SnackBarBehavior.floating,
        ),
      );

      if (res['success']) {
        _fetchBookingDetail();
      }
    }
  }

  // Mở hộp thoại Gia hạn trận đấu (Đá thêm giờ)
  void _openExtendDialog(dynamic bookingId, String currentEndTime) {
    int selectedMinutes = 30;
    bool isSubmitting = false;
    String? conflictError;
    List<dynamic> suggestedPitches = [];

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            final end5 = currentEndTime.length >= 5 ? currentEndTime.substring(0, 5) : currentEndTime;

            return AlertDialog(
              backgroundColor: AppColors.surface,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              title: const Row(
                children: [
                  Icon(Icons.more_time, color: Colors.orange),
                  SizedBox(width: 8),
                  Text('Gia Hạn Giờ Đá', style: TextStyle(color: AppColors.textPrimary, fontSize: 17, fontWeight: FontWeight.bold)),
                ],
              ),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Trận đấu hiện tại kết thúc lúc: $end5', style: const TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                    const SizedBox(height: 14),
                    const Text('Chọn thời gian muốn đá thêm:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.textPrimary)),
                    const SizedBox(height: 8),
                    Row(
                      children: [30, 60].map((m) {
                        final isSel = selectedMinutes == m;
                        return Expanded(
                          child: Container(
                            margin: EdgeInsets.only(right: m == 30 ? 8 : 0),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(10),
                              onTap: () {
                                setDialogState(() {
                                  selectedMinutes = m;
                                  conflictError = null;
                                  suggestedPitches = [];
                                });
                              },
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 10),
                                decoration: BoxDecoration(
                                  color: isSel ? AppColors.primary.withValues(alpha: 0.15) : AppColors.surfaceLight,
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(color: isSel ? AppColors.primary : Colors.transparent, width: 2),
                                ),
                                child: Column(
                                  children: [
                                    Text('+$m phút', style: TextStyle(color: isSel ? AppColors.primary : AppColors.textPrimary, fontWeight: FontWeight.bold)),
                                    const SizedBox(height: 2),
                                    Text(m == 60 ? '(1 tiếng)' : '(Nửa tiếng)', style: const TextStyle(fontSize: 10, color: AppColors.textMuted)),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 8),
                    // Tùy chọn mở rộng: 90p, 120p (Phase 14)
                    Row(
                      children: [90, 120].map((m) {
                        final isSel = selectedMinutes == m;
                        return Expanded(
                          child: Container(
                            margin: EdgeInsets.only(right: m == 90 ? 8 : 0),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(10),
                              onTap: () {
                                setDialogState(() {
                                  selectedMinutes = m;
                                  conflictError = null;
                                  suggestedPitches = [];
                                });
                              },
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 8),
                                decoration: BoxDecoration(
                                  color: isSel ? AppColors.primary.withValues(alpha: 0.15) : AppColors.surfaceLight,
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(color: isSel ? AppColors.primary : Colors.transparent, width: 2),
                                ),
                                child: Column(
                                  children: [
                                    Text('+$m phút', style: TextStyle(color: isSel ? AppColors.primary : AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 13)),
                                    const SizedBox(height: 2),
                                    Text(m == 90 ? '(1.5 tiếng)' : '(2 tiếng)', style: const TextStyle(fontSize: 10, color: AppColors.textMuted)),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    if (conflictError != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.red.shade900.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.redAccent),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(conflictError!, style: const TextStyle(color: Colors.redAccent, fontSize: 12, fontWeight: FontWeight.bold)),
                            if (suggestedPitches.isNotEmpty) ...[
                              const SizedBox(height: 6),
                              const Text('💡 Gợi ý sân khác đang trống cùng giờ:', style: TextStyle(color: AppColors.textPrimary, fontSize: 11, fontWeight: FontWeight.bold)),
                              const SizedBox(height: 4),
                              ...suggestedPitches.map((p) => Text('• ${p['pitch_name']} (${p['pitch_type']})', style: const TextStyle(fontSize: 11, color: AppColors.textSecondary))),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: isSubmitting ? null : () => Navigator.of(dialogCtx).pop(),
                  child: const Text('Hủy', style: TextStyle(color: AppColors.textMuted)),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.orange.shade800,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  onPressed: isSubmitting ? null : () async {
                    setDialogState(() {
                      isSubmitting = true;
                      conflictError = null;
                      suggestedPitches = [];
                    });

                    try {
                      final dio = ApiClient().dio;
                      final res = await dio.post(
                        '/bookings/$bookingId/extend',
                        data: {'additional_minutes': selectedMinutes},
                      );

                      if (dialogCtx.mounted) {
                        Navigator.of(dialogCtx).pop();
                      }
                      if (!mounted) return;

                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(res.data['message'] ?? 'Gia hạn trận đấu thành công!'),
                          backgroundColor: AppColors.success,
                          behavior: SnackBarBehavior.floating,
                        ),
                      );

                      _fetchBookingDetail();
                    } on DioException catch (e) {
                      setDialogState(() {
                        isSubmitting = false;
                        if (e.response?.statusCode == 409) {
                          conflictError = e.response?.data['message'] ?? 'Khung giờ kế tiếp đã có người đặt trước!';
                          suggestedPitches = e.response?.data['suggested_pitches'] ?? [];
                        } else {
                          conflictError = e.response?.data['message'] ?? 'Lỗi khi gia hạn trận đấu.';
                        }
                      });
                    } catch (e) {
                      setDialogState(() {
                        isSubmitting = false;
                        conflictError = 'Lỗi không xác định: $e';
                      });
                    }
                  },
                  child: isSubmitting
                      ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : const Text('Xác nhận gia hạn', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ],
            );
          },
        );
      },
    );
  }

  // Mở modal chấm sao đánh giá sau trận
  void _openReviewDialog(String pitchName, int pitchId) {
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
                  'Đánh giá $pitchName',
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
                'Chất lượng mặt cỏ, ánh sáng đèn và dịch vụ tại sân thế nào?',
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
                      size: 32,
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

              TextField(
                controller: commentController,
                maxLines: 3,
                style: const TextStyle(color: AppColors.textPrimary, fontSize: 13),
                decoration: InputDecoration(
                  hintText: 'Nhập cảm nhận của bạn về trận đấu...',
                  hintStyle: const TextStyle(color: AppColors.textMuted, fontSize: 12),
                  filled: true,
                  fillColor: AppColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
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
                    customerName = (_detailData?['customer_name']?.toString() ?? widget.initialBooking?.customerName ?? '').trim();
                  }
                  if (customerName.isEmpty) {
                    customerName = authProvider.user?.username.trim() ?? 'Khách hàng';
                  }
                  String customerPhone = authProvider.user?.phone.trim() ?? _detailData?['customer_phone']?.toString().trim() ?? widget.initialBooking?.customerPhone.trim() ?? '';

                  final res = await _dio.post(
                    ApiEndpoints.pitchReviews(pitchId),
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
                                color: Colors.white,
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
                              'Cảm ơn bạn đã gửi đánh giá cho $pitchName. Ý kiến của bạn sẽ giúp ban quản lý nâng cao chất lượng sân cỏ và dịch vụ!',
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
    // Ưu tiên dữ liệu chi tiết tải từ API, nếu đang tải dùng initialBooking hiển thị khung
    final b = _detailData;
    final status = (b?['status'] ?? widget.initialBooking?.status ?? 'pending').toString().toLowerCase();
    final pitchName = b?['pitch_name'] ?? widget.initialBooking?.pitchName ?? 'Sân bóng';
    final pitchType = b?['pitch_type'] ?? 'Sân mini';
    final bookingDate = b?['booking_date']?.toString().split('T')[0] ?? widget.initialBooking?.bookingDate ?? '';
    final startTime = b?['start_time'] ?? widget.initialBooking?.startTime ?? '';
    final endTime = b?['end_time'] ?? widget.initialBooking?.endTime ?? '';
    final totalPrice = double.tryParse((b?['final_amount'] ?? b?['total_price'] ?? widget.initialBooking?.totalAmount ?? 0).toString()) ?? 0.0;
    final pitchPrice = double.tryParse((b?['total_price'] ?? widget.initialBooking?.totalAmount ?? 0).toString()) ?? 0.0;
    final paymentStatus = (b?['payment_status'] ?? widget.initialBooking?.paymentStatus ?? 'unpaid').toString();
    final customerName = b?['customer_name'] ?? 'Khách hàng';
    final customerPhone = b?['customer_phone'] ?? 'Chưa cập nhật';
    final note = b?['note'] ?? '';
    final services = (b?['services'] as List<dynamic>?) ?? [];
    final pitchId = b?['pitch_id'] ?? 1;

    final canCancel = status == 'pending' || status == 'confirmed';
    final canReview = status == 'completed';
    final canExtend = status == 'checked_in' || status == 'confirmed';

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'CHI TIẾT VÉ #${widget.bookingId}',
        subtitle: 'DIGITAL MATCH PASS • UNILAND SPORT PARK',
        showBack: true,
        actions: [
          IconButton(
            tooltip: 'Làm mới',
            icon: const Icon(Icons.refresh, color: AppColors.primary, size: 20),
            onPressed: _fetchBookingDetail,
          ),
        ],
      ),
      body: _isLoading && b == null
          ? const Center(child: CircularProgressIndicator(color: AppColors.primary))
          : _errorMessage != null && b == null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline, size: 40, color: AppColors.danger),
                        const SizedBox(height: 12),
                        Text(_errorMessage!, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.danger)),
                        const SizedBox(height: 16),
                        SwissButton(
                          onPressed: _fetchBookingDetail,
                          variant: SwissButtonVariant.primary,
                          text: 'Thử lại',
                          height: 38,
                        ),
                      ],
                    ),
                  ),
                )
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    children: [
                      // THẺ VÉ ĐIỆN TỬ PHONG CÁCH SWISS ATHLETIC
                      Container(
                        decoration: BoxDecoration(
                          color: AppColors.canvas,
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(color: AppColors.border, width: 1.0),
                          boxShadow: const [
                            BoxShadow(
                              color: Color(0x080F172A),
                              offset: Offset(0, 1),
                              blurRadius: 3,
                            ),
                          ],
                        ),
                        child: Column(
                          children: [
                            // 1. Header vé: Dải xanh lục đậm #0A3D24
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                              decoration: const BoxDecoration(
                                color: Color(0xFF0A3D24),
                                borderRadius: BorderRadius.vertical(top: Radius.circular(3)),
                              ),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Row(
                                    children: [
                                      const Text('⚽ ', style: TextStyle(fontSize: 14)),
                                      Text(
                                        'MATCH DAY PASS #${widget.bookingId}',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 13,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: 0.5,
                                        ),
                                      ),
                                    ],
                                  ),
                                  _buildStatusTag(status),
                                ],
                              ),
                            ),

                            // 2. Thân vé: Mã QR to rõ + Hướng dẫn Check-in
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
                              child: Column(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(10),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(4),
                                      border: Border.all(color: AppColors.border, width: 1.0),
                                    ),
                                    child: QrImageView(
                                      data: 'BOOKING_${widget.bookingId}',
                                      version: QrVersions.auto,
                                      size: 160.0,
                                      gapless: false,
                                    ),
                                  ),
                                  const SizedBox(height: 12),
                                  const Text(
                                    'Mã QR check-in vào sân',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                                  ),
                                ],
                              ),
                            ),

                            // 3. Đường đục lỗ vé (Dấu vé thể thao)
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 16),
                              child: Row(
                                children: List.generate(
                                  35,
                                  (i) => Expanded(
                                    child: Container(
                                      height: 1.5,
                                      color: i % 2 == 0 ? Colors.blueGrey.shade700 : Colors.transparent,
                                    ),
                                  ),
                                ),
                              ),
                            ),

                            // 4. Khung chi tiết trận đấu
                            Padding(
                              padding: const EdgeInsets.all(20.0),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  // Tên sân & loại sân
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Expanded(
                                        child: Text(
                                          pitchName,
                                          style: const TextStyle(color: AppColors.textPrimary, fontSize: 18, fontWeight: FontWeight.bold),
                                        ),
                                      ),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: AppColors.primary.withValues(alpha: 0.2),
                                          borderRadius: BorderRadius.circular(8),
                                          border: Border.all(color: AppColors.primaryLight, width: 1),
                                        ),
                                        child: Text(
                                          pitchType.toString().toUpperCase(),
                                          style: const TextStyle(color: AppColors.primaryLight, fontSize: 11, fontWeight: FontWeight.bold),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 16),

                                  // Lịch đá: Ngày & Giờ
                                  _buildInfoRow(Icons.calendar_today, 'Ngày thi đấu', bookingDate),
                                  const SizedBox(height: 10),
                                  _buildInfoRow(
                                    Icons.access_time,
                                    'Khung giờ',
                                    '${startTime.length >= 5 ? startTime.substring(0, 5) : startTime} - ${endTime.length >= 5 ? endTime.substring(0, 5) : endTime}',
                                    highlightValue: true,
                                  ),
                                  const SizedBox(height: 10),
                                  _buildInfoRow(Icons.person, 'Người đặt', customerName),
                                  const SizedBox(height: 10),
                                  _buildInfoRow(Icons.phone, 'Số điện thoại', customerPhone),
                                  if (note.toString().trim().isNotEmpty) ...[
                                    const SizedBox(height: 12),
                                    Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        color: note.toString().contains('[ĐỔI LỊCH')
                                            ? const Color(0xFFFFFBEB)
                                            : AppColors.canvas,
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(
                                          color: note.toString().contains('[ĐỔI LỊCH')
                                              ? const Color(0xFFFDE68A)
                                              : AppColors.border,
                                        ),
                                      ),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              Icon(
                                                note.toString().contains('[ĐỔI LỊCH')
                                                    ? Icons.update
                                                    : Icons.notes,
                                                size: 15,
                                                color: note.toString().contains('[ĐỔI LỊCH')
                                                    ? const Color(0xFFB45309)
                                                    : AppColors.primaryLight,
                                              ),
                                              const SizedBox(width: 6),
                                              Expanded(
                                                child: Text(
                                                  note.toString().contains('[ĐỔI LỊCH')
                                                      ? 'Ghi chú & Lịch sử đổi lịch'
                                                      : 'Lời nhắn / Ghi chú',
                                                  style: TextStyle(
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.w700,
                                                    color: note.toString().contains('[ĐỔI LỊCH')
                                                        ? const Color(0xFF92400E)
                                                        : AppColors.textSecondary,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            note.toString().trim(),
                                            style: const TextStyle(
                                              color: AppColors.textPrimary,
                                              fontSize: 12.5,
                                              height: 1.45,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],

                                  const SizedBox(height: 18),
                                  const Divider(color: AppColors.surfaceLight),
                                  const SizedBox(height: 12),

                                  // Bảng kê chi phí
                                  const Text(
                                    'CHI TIẾT THANH TOÁN',
                                    style: TextStyle(color: AppColors.textMuted, fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 0.8),
                                  ),
                                  const SizedBox(height: 10),

                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      const Text('Tiền thuê sân bóng:', style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                                      Text(_currencyFormat.format(pitchPrice), style: const TextStyle(color: AppColors.textPrimary, fontSize: 13, fontWeight: FontWeight.w600)),
                                    ],
                                  ),

                                  // Dịch vụ gọi thêm (nếu có)
                                  if (services.isNotEmpty) ...[
                                    const SizedBox(height: 8),
                                    ...services.map((s) => Padding(
                                          padding: const EdgeInsets.only(bottom: 6),
                                          child: Row(
                                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                            children: [
                                            Row(
                                              children: [
                                                Text(
                                                  s['category'] == 'rental'
                                                      ? '🎽 '
                                                      : s['category'] == 'medical'
                                                          ? '🩹 '
                                                          : s['category'] == 'event'
                                                              ? '🏆 '
                                                              : '🥤 ',
                                                  style: const TextStyle(fontSize: 12),
                                                ),
                                                Text(
                                                  '${s['service_name']} (x${s['quantity']} ${s['unit']}):',
                                                  style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
                                                ),
                                              ],
                                            ),
                                              Text(
                                                _currencyFormat.format(double.tryParse((s['total_item_price'] ?? 0).toString()) ?? 0),
                                                style: const TextStyle(color: AppColors.textPrimary, fontSize: 12, fontWeight: FontWeight.w600),
                                              ),
                                            ],
                                          ),
                                        )),
                                  ],

                                  const SizedBox(height: 12),
                                  Container(
                                    padding: const EdgeInsets.all(12),
                                    decoration: BoxDecoration(
                                      color: AppColors.surfaceLight.withValues(alpha: 0.4),
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        const Text(
                                          'TỔNG CỘNG:',
                                          style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 14),
                                        ),
                                        Text(
                                          _currencyFormat.format(totalPrice),
                                          style: const TextStyle(color: Colors.amber, fontWeight: FontWeight.bold, fontSize: 16),
                                        ),
                                      ],
                                    ),
                                  ),

                                  const SizedBox(height: 12),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      const Text('Trạng thái thanh toán:', style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
                                      _buildPaymentBadge(paymentStatus),
                                    ],
                                  ),

                                  // Nút thanh toán VietQR động
                                  if (paymentStatus != 'paid' && status != 'cancelled') ...[
                                    const SizedBox(height: 14),
                                    SizedBox(
                                      width: double.infinity,
                                      height: 44,
                                      child: ElevatedButton.icon(
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: const Color(0xFF047857),
                                          foregroundColor: Colors.white,
                                          elevation: 0,
                                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                        ),
                                        icon: const Icon(Icons.qr_code_2, size: 20),
                                        label: const Text('CHUYỂN KHOẢN', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                                        onPressed: () => _showVietQrBottomSheet(totalPrice),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 24),

                      // NÚT HÀNH ĐỘNG DƯỚI ĐÁY TRANG
                      if (canCancel)
                        SizedBox(
                          width: double.infinity,
                          height: 48,
                          child: OutlinedButton.icon(
                            style: OutlinedButton.styleFrom(
                              foregroundColor: AppColors.danger,
                              side: const BorderSide(color: AppColors.danger),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                            onPressed: _handleCancelBooking,
                            icon: const Icon(Icons.cancel_outlined),
                            label: const Text('HỦY VÉ ĐẶT SÂN NÀY', style: TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),

                      if (canExtend) ...[
                        const SizedBox(height: 12),
                        SizedBox(
                          width: double.infinity,
                          height: 48,
                          child: ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.orange.shade800,
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                            onPressed: () => _openExtendDialog(b?['id'] ?? widget.bookingId, endTime),
                            icon: const Icon(Icons.more_time),
                            label: const Text('GIA HẠN TRẬN ĐẤU (+30p / +60p)', style: const TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),
                      ],

                      if (canReview) ...[
                        SizedBox(
                          width: double.infinity,
                          height: 48,
                          child: ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.amber.shade700,
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                            onPressed: () => _openReviewDialog(pitchName, pitchId),
                            icon: const Icon(Icons.star),
                            label: const Text('ĐÁNH GIÁ TRẬN ĐẤU (1-5 ⭐)', style: TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),
                      ],

                      const SizedBox(height: 12),
                      SizedBox(
                        width: double.infinity,
                        height: 46,
                        child: TextButton.icon(
                          onPressed: () => Navigator.of(context).pop(),
                          icon: const Icon(Icons.arrow_back, color: AppColors.textSecondary),
                          label: const Text('Quay lại danh sách vé', style: TextStyle(color: AppColors.textSecondary)),
                        ),
                      ),
                      const SizedBox(height: 20),
                    ],
                  ),
                ),
    );
  }

  Widget _buildInfoRow(IconData icon, String title, String value, {bool highlightValue = false}) {
    return Row(
      children: [
        Icon(icon, size: 16, color: AppColors.primaryLight),
        const SizedBox(width: 10),
        Text('$title: ', style: const TextStyle(color: AppColors.textSecondary, fontSize: 13)),
        Expanded(
          child: Text(
            value,
            style: TextStyle(
              color: highlightValue ? AppColors.primary : AppColors.textPrimary,
              fontWeight: highlightValue ? FontWeight.bold : FontWeight.w500,
              fontSize: 13,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildStatusTag(String status) {
    Color color = Colors.grey;
    String text = 'Chờ duyệt';

    switch (status.toLowerCase()) {
      case 'confirmed':
        color = AppColors.primary;
        text = 'Đã duyệt';
        break;
      case 'checked_in':
      case 'in_progress':
        color = Colors.cyan;
        text = 'Đang đá';
        break;
      case 'completed':
        color = Colors.green;
        text = 'Hoàn tất';
        break;
      case 'cancelled':
        color = AppColors.danger;
        text = 'Đã hủy';
        break;
      case 'pending':
      default:
        color = Colors.orangeAccent;
        text = 'Chờ duyệt';
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color, width: 1),
      ),
      child: Text(text, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.bold)),
    );
  }

  Widget _buildPaymentBadge(String paymentStatus) {
    Color color = AppColors.danger;
    String text = 'Chưa thanh toán';

    if (paymentStatus == 'paid') {
      color = AppColors.success;
      text = 'Đã thanh toán 100%';
    } else if (paymentStatus == 'deposited') {
      color = Colors.cyanAccent;
      text = 'Đã đặt cọc';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color, width: 0.8),
      ),
      child: Text(text, style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.bold)),
    );
  }

  Future<Map<String, dynamic>> _fetchLatestPaymentSettings() async {
    try {
      final res = await ApiClient().dio.get(ApiEndpoints.paymentSettings);
      if (res.data is Map && res.data['success'] == true && res.data['data'] is Map) {
        return Map<String, dynamic>.from(res.data['data']);
      }
    } catch (_) {
      // Fallback an toàn khi mất mạng hoặc lỗi API
    }
    return {
      'account_name': ApiConstants.vietQrAccountName,
      'account_number': ApiConstants.vietQrAccountNo,
      'bank_code': ApiConstants.vietQrBankId,
      'qr_image_url': null,
      'instructions': 'Mở ứng dụng Ngân hàng hoặc Ví điện tử bất kỳ quét mã QR trên để chuyển khoản tự động.',
      'content_template': 'BOOKING {id}',
    };
  }

  Widget _buildQrImageWidget(String? customQrUrl, String dynamicQrUrl) {
    final trimmedCustom = (customQrUrl ?? '').trim();
    if (trimmedCustom.isNotEmpty) {
      if (trimmedCustom.startsWith('data:image')) {
        try {
          final commaIdx = trimmedCustom.indexOf(',');
          final rawBase64 = commaIdx != -1 ? trimmedCustom.substring(commaIdx + 1) : trimmedCustom;
          final bytes = base64Decode(base64.normalize(rawBase64.replaceAll(RegExp(r'\s+'), '')));
          return Image.memory(
            bytes,
            width: 220,
            height: 220,
            fit: BoxFit.contain,
          );
        } catch (_) {
          // Fallback về QR động nếu chuỗi base64 lỗi
        }
      } else {
        return Image.network(
          trimmedCustom,
          width: 220,
          height: 220,
          fit: BoxFit.contain,
          errorBuilder: (context, error, stackTrace) => _buildNetworkQrFallback(dynamicQrUrl),
        );
      }
    }
    return _buildNetworkQrFallback(dynamicQrUrl);
  }

  Widget _buildNetworkQrFallback(String qrUrl) {
    return Image.network(
      qrUrl,
      width: 220,
      height: 220,
      fit: BoxFit.contain,
      loadingBuilder: (context, child, loadingProgress) {
        if (loadingProgress == null) return child;
        return const SizedBox(
          width: 220,
          height: 220,
          child: Center(
            child: CircularProgressIndicator(color: AppColors.primary),
          ),
        );
      },
      errorBuilder: (context, error, stackTrace) {
        return const SizedBox(
          width: 220,
          height: 220,
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.broken_image, color: AppColors.danger, size: 40),
                SizedBox(height: 8),
                Text('Không tải được mã QR', style: TextStyle(color: AppColors.textMuted, fontSize: 12)),
              ],
            ),
          ),
        );
      },
    );
  }

  void _showVietQrBottomSheet(double amount) {
    final intAmount = amount.round();
    final futureSettings = _fetchLatestPaymentSettings();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return FutureBuilder<Map<String, dynamic>>(
          future: futureSettings,
          builder: (context, snapshot) {
            final isLoadingSettings = snapshot.connectionState == ConnectionState.waiting;
            final settings = snapshot.data ?? {
              'account_name': ApiConstants.vietQrAccountName,
              'account_number': ApiConstants.vietQrAccountNo,
              'bank_code': ApiConstants.vietQrBankId,
              'qr_image_url': null,
              'instructions': 'Mở ứng dụng Ngân hàng hoặc Ví điện tử bất kỳ quét mã QR trên để chuyển khoản tự động.',
              'content_template': 'BOOKING {id}',
            };

            final bankCode = (settings['bank_code'] ?? ApiConstants.vietQrBankId).toString().trim();
            final accountNo = (settings['account_number'] ?? ApiConstants.vietQrAccountNo).toString().trim();
            final accountName = (settings['account_name'] ?? ApiConstants.vietQrAccountName).toString().trim();
            final customQrUrl = settings['qr_image_url']?.toString();
            final instructions = (settings['instructions'] ?? 'Mở ứng dụng Ngân hàng hoặc Ví điện tử quét mã để thanh toán tự động.').toString().trim();
            final template = (settings['content_template'] ?? 'BOOKING {id}').toString().trim();

            final customerPhone = (_detailData?['customer_phone'] ?? widget.initialBooking?.customerPhone ?? '').toString();
            final pitchName = (_detailData?['pitch_name'] ?? widget.initialBooking?.pitchName ?? '').toString();

            final description = template
                .replaceAll(RegExp(r'\{id\}', caseSensitive: false), '${widget.bookingId}')
                .replaceAll(RegExp(r'\{phone\}', caseSensitive: false), customerPhone)
                .replaceAll(RegExp(r'\{pitch\}', caseSensitive: false), pitchName);

            final dynamicQrUrl =
                'https://img.vietqr.io/image/$bankCode-$accountNo-compact2.png'
                '?amount=$intAmount'
                '&addInfo=${Uri.encodeComponent(description)}'
                '&accountName=${Uri.encodeComponent(accountName)}';

            return Container(
              decoration: const BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Thanh gạt modal
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: AppColors.border,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Tiêu đề
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Quét Mã QR Chuyển Khoản',
                              style: TextStyle(
                                color: AppColors.textPrimary,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Text(
                              'Đơn đặt sân #${widget.bookingId}',
                              style: const TextStyle(
                                color: AppColors.textSecondary,
                                fontSize: 13,
                              ),
                            ),
                          ],
                        ),
                        IconButton(
                          icon: const Icon(Icons.close, color: AppColors.textSecondary),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // Hình ảnh mã QR (đồng bộ từ Admin Web Settings)
                    Center(
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: AppColors.primary, width: 2),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.1),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: isLoadingSettings
                              ? const SizedBox(
                                  width: 220,
                                  height: 220,
                                  child: Center(
                                    child: CircularProgressIndicator(color: AppColors.primary),
                                  ),
                                )
                              : _buildQrImageWidget(customQrUrl, dynamicQrUrl),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Gợi ý hướng dẫn
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: AppColors.primary.withValues(alpha: 0.3)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.info_outline, color: AppColors.primary, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              instructions,
                              style: const TextStyle(color: AppColors.primary, fontSize: 11),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Bảng thông tin thanh toán chi tiết kèm nút sao chép (Không ghi tên ngân hàng)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.surfaceLight.withValues(alpha: 0.4),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.border),
                      ),
                      child: Column(
                        children: [
                          _buildCopyableRow(
                            label: 'Chủ tài khoản',
                            value: accountName,
                          ),
                          const Divider(color: AppColors.border, height: 16),
                          _buildCopyableRow(
                            label: 'Số tài khoản',
                            value: accountNo,
                            copyText: accountNo,
                            highlight: true,
                          ),
                          const Divider(color: AppColors.border, height: 16),
                          _buildCopyableRow(
                      label: 'Số tiền',
                      value: _currencyFormat.format(amount),
                      copyText: intAmount.toString(),
                      highlightColor: Colors.amber,
                    ),
                    const Divider(color: AppColors.border, height: 16),
                    _buildCopyableRow(
                      label: 'Nội dung CK',
                      value: description,
                      copyText: description,
                      highlightColor: Colors.blueAccent,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              SwissButton(
                text: 'ĐÃ HIỂU & ĐÓNG',
                onPressed: () => Navigator.of(ctx).pop(),
                variant: SwissButtonVariant.primary,
                isFullWidth: true,
                height: 44,
              ),
                    const SizedBox(height: 10),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildCopyableRow({
    required String label,
    required String value,
    String? copyText,
    bool highlight = false,
    Color? highlightColor,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(color: AppColors.textSecondary, fontSize: 12)),
        const SizedBox(width: 8),
        Flexible(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Flexible(
                child: Text(
                  value,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: highlightColor ?? (highlight ? AppColors.primary : AppColors.textPrimary),
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                  ),
                ),
              ),
              if (copyText != null) ...[
                const SizedBox(width: 6),
                GestureDetector(
                  onTap: () {
                    Clipboard.setData(ClipboardData(text: copyText));
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('✓ Đã sao chép $label: $copyText'),
                        duration: const Duration(seconds: 2),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: const Icon(Icons.copy, size: 13, color: AppColors.textSecondary),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

