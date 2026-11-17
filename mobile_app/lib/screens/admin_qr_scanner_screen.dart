import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:dio/dio.dart';
import '../core/app_colors.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';

class AdminQrScannerScreen extends StatefulWidget {
  const AdminQrScannerScreen({super.key});

  @override
  State<AdminQrScannerScreen> createState() => _AdminQrScannerScreenState();
}

class _AdminQrScannerScreenState extends State<AdminQrScannerScreen>
    with SingleTickerProviderStateMixin {
  final Dio _dio = ApiClient().dio;
  final TextEditingController _codeController = TextEditingController();

  late AnimationController _animController;
  late Animation<double> _scanAnimation;

  bool _isTorchOn = false;
  bool _isLoading = false;
  List<dynamic> _readyBookings = [];
  bool _isLoadingBookings = true;
  String? _lastScannedCode;

  @override
  void initState() {
    super.initState();

    // Hiệu ứng tia quét laser lên xuống
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat(reverse: true);

    _scanAnimation = Tween<double>(begin: 0.05, end: 0.95).animate(
      CurvedAnimation(parent: _animController, curve: Curves.easeInOut),
    );

    _fetchReadyBookings();
  }

  @override
  void dispose() {
    _animController.dispose();
    _codeController.dispose();
    super.dispose();
  }

  // Tải danh sách các đơn đã duyệt (confirmed) sẵn sàng đón khách
  Future<void> _fetchReadyBookings() async {
    try {
      final res = await _dio.get(ApiEndpoints.allBookings);
      if (res.data['success'] == true && mounted) {
        final list = (res.data['data'] as List<dynamic>? ?? [])
            .where((b) => (b['status'] ?? '').toString().toLowerCase() == 'confirmed')
            .toList();
        setState(() {
          _readyBookings = list;
          _isLoadingBookings = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() => _isLoadingBookings = false);
      }
    }
  }

  // Xử lý Check-in khi nhận được mã QR (vd: BOOKING_15 hoặc 15)
  Future<void> _processCheckIn(String rawCode) async {
    final cleanCode = rawCode.trim().toUpperCase();
    if (cleanCode.isEmpty) {
      _showToast('Vui lòng nhập hoặc quét mã QR', isError: true);
      return;
    }

    final bookingIdStr = cleanCode.replaceAll('BOOKING_', '').trim();
    final bookingId = int.tryParse(bookingIdStr);

    if (bookingId == null || bookingId <= 0) {
      _showToast('Mã QR không hợp lệ (Định dạng: BOOKING_<ID>)', isError: true);
      return;
    }

    setState(() {
      _isLoading = true;
      _lastScannedCode = cleanCode;
    });

    try {
      HapticFeedback.mediumImpact();
      final res = await _dio.patch(ApiEndpoints.checkinBooking(bookingId));

      if (!mounted) return;
      setState(() => _isLoading = false);

      if (res.data['success'] == true) {
        HapticFeedback.heavyImpact();
        _showSuccessDialog(bookingId, res.data['message'] ?? 'Check-in đón khách thành công!');
        _fetchReadyBookings();
      } else {
        _showToast(res.data['message'] ?? 'Check-in thất bại', isError: true);
      }
    } on DioException catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
      final errMsg = e.response?.data?['message'] ?? 'Lỗi khi check-in đơn #$bookingId';
      _showToast(errMsg, isError: true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
      _showToast('Lỗi kết nối máy chủ: $e', isError: true);
    }
  }

  void _showToast(String message, {bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: isError ? AppColors.danger : AppColors.success,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showSuccessDialog(int bookingId, String message) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Column(
          children: [
            Icon(Icons.check_circle, color: AppColors.success, size: 54),
            SizedBox(height: 10),
            Text(
              '🎉 CHECK-IN THÀNH CÔNG',
              style: TextStyle(color: AppColors.textPrimary, fontSize: 17, fontWeight: FontWeight.bold),
              textAlign: TextAlign.center,
            ),
          ],
        ),
        content: Text(
          'Đơn #$bookingId đã chuyển sang trạng thái: ĐANG ĐÁ.\n\n$message',
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 13, height: 1.4),
          textAlign: TextAlign.center,
        ),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.textSecondary,
              side: const BorderSide(color: AppColors.surfaceLight),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            onPressed: () {
              Navigator.pop(ctx);
              _codeController.clear();
            },
            child: const Text('Tiếp tục quét'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.pop(context, true); // Trả về true để màn hình danh sách reload
            },
            child: const Text('Về danh sách đơn', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: SwissAppBar(
        title: 'TRẠM QUÉT QR CHECK-IN',
        subtitle: 'LỄ TÂN & ĐIỀU PHỐI SÂN BÓNG',
        showBack: true,
        onBackPressed: () => Navigator.pop(context, true),
        actions: [
          IconButton(
            tooltip: _isTorchOn ? 'Tắt đèn Flash' : 'Bật đèn Flash',
            icon: Icon(
              _isTorchOn ? Icons.flash_on : Icons.flash_off,
              color: _isTorchOn ? Colors.amber : AppColors.pitchBlack,
            ),
            onPressed: () {
              setState(() => _isTorchOn = !_isTorchOn);
              _showToast(_isTorchOn ? 'Đã bật đèn pin' : 'Đã tắt đèn pin');
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            const SizedBox(height: 12),
            // Khung Viewfinder mô phỏng camera quét QR
            Center(
              child: SizedBox(
                width: 270,
                height: 270,
                child: Stack(
                  children: [
                    // Khung viền mờ
                    Container(
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.04),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: Colors.white24, width: 1.5),
                      ),
                    ),
                    // 4 góc khung ngắm quét
                    CustomPaint(
                      size: const Size(270, 270),
                      painter: _ScannerCornerPainter(color: AppColors.primary),
                    ),
                    // Tia quét laser di chuyển
                    AnimatedBuilder(
                      animation: _scanAnimation,
                      builder: (context, child) {
                        return Positioned(
                          top: 270 * _scanAnimation.value,
                          left: 16,
                          right: 16,
                          child: Container(
                            height: 3,
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [
                                  AppColors.primary.withValues(alpha: 0.1),
                                  AppColors.primary,
                                  AppColors.primary.withValues(alpha: 0.1),
                                ],
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.primary.withValues(alpha: 0.7),
                                  blurRadius: 10,
                                  spreadRadius: 2,
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                    // Loading overlay khi đang gọi API checkin
                    if (_isLoading)
                      Container(
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.65),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: const Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              CircularProgressIndicator(color: AppColors.primary),
                              SizedBox(height: 12),
                              Text('Đang xác thực mã vé...', style: TextStyle(color: Colors.white, fontSize: 13)),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Hướng camera vào mã QR vé điện tử của khách',
              style: TextStyle(color: Colors.white70, fontSize: 13),
            ),
            const SizedBox(height: 4),
            Text(
              'Định dạng mã: BOOKING_<ID>',
              style: TextStyle(color: AppColors.textMuted.withValues(alpha: 0.8), fontSize: 11),
            ),
            const SizedBox(height: 24),

            // KHỐI NHẬP MÃ HOẶC TEST NHANH DÀNH CHO ADMIN
            Container(
              padding: const EdgeInsets.all(16),
              margin: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: AppColors.canvas,
                borderRadius: BorderRadius.circular(4),
                border: Border.all(color: AppColors.border, width: 1),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.keyboard, color: AppColors.primary, size: 18),
                      SizedBox(width: 8),
                      Text(
                        'NHẬP MÃ VÉ HOẶC MÃ QR THỦ CÔNG',
                        style: TextStyle(
                          color: AppColors.pitchBlack,
                          fontWeight: FontWeight.w800,
                          fontSize: 12,
                          letterSpacing: 0.3,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _codeController,
                          style: const TextStyle(color: AppColors.pitchBlack, fontSize: 13, fontWeight: FontWeight.w600),
                          decoration: InputDecoration(
                            hintText: 'VD: BOOKING_15 hoặc 15',
                            hintStyle: const TextStyle(color: AppColors.textMuted, fontSize: 12),
                            filled: true,
                            fillColor: AppColors.surface,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(4),
                              borderSide: const BorderSide(color: AppColors.border),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(4),
                              borderSide: const BorderSide(color: AppColors.border),
                            ),
                            focusedBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(4),
                              borderSide: const BorderSide(color: AppColors.primary, width: 1.5),
                            ),
                          ),
                          onSubmitted: (val) => _processCheckIn(val),
                        ),
                      ),
                      const SizedBox(width: 10),
                      SwissButton(
                        text: 'CHECK-IN',
                        onPressed: _isLoading ? null : () => _processCheckIn(_codeController.text),
                        variant: SwissButtonVariant.primary,
                        height: 42,
                        fontSize: 12,
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),

                  // DANH SÁCH ĐƠN ĐÃ DUYỆT SẴN SÀNG ĐÓN KHÁCH (CHẠM ĐỂ QUÉT NHANH)
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Đơn đã duyệt chờ đón khách:',
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                      Text(
                        '${_readyBookings.length} đơn',
                        style: const TextStyle(color: AppColors.primaryLight, fontSize: 12, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  if (_isLoadingBookings)
                    const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator(color: AppColors.primary)))
                  else if (_readyBookings.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.background,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Text(
                        'Hiện không có đơn nào ở trạng thái "Đã duyệt" chờ check-in.',
                        style: TextStyle(color: AppColors.textMuted, fontSize: 12),
                        textAlign: TextAlign.center,
                      ),
                    )
                  else
                    SizedBox(
                      height: 80,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _readyBookings.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (context, idx) {
                          final item = _readyBookings[idx];
                          final id = item['id'];
                          final pitch = item['pitch_name'] ?? 'Sân';
                          final time = '${item['start_time']} - ${item['end_time']}';
                          final cust = item['customer_name'] ?? 'Khách';

                          return InkWell(
                            borderRadius: BorderRadius.circular(10),
                            onTap: () {
                              _codeController.text = 'BOOKING_$id';
                              _processCheckIn('BOOKING_$id');
                            },
                            child: Container(
                              width: 170,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: AppColors.background,
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: AppColors.surfaceLight),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text('#$id - $pitch', style: const TextStyle(color: AppColors.primaryLight, fontWeight: FontWeight.bold, fontSize: 12)),
                                      const Icon(Icons.qr_code, size: 14, color: AppColors.primary),
                                    ],
                                  ),
                                  const SizedBox(height: 3),
                                  Text(cust, style: const TextStyle(color: AppColors.textPrimary, fontSize: 11), overflow: TextOverflow.ellipsis),
                                  Text(time, style: const TextStyle(color: AppColors.textMuted, fontSize: 10)),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }
}

// Vẽ 4 góc khung ngắm quét QR bằng CustomPainter
class _ScannerCornerPainter extends CustomPainter {
  final Color color;
  _ScannerCornerPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 4
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    const cornerLength = 28.0;

    // Góc trên bên trái
    canvas.drawLine(const Offset(0, 0), const Offset(cornerLength, 0), paint);
    canvas.drawLine(const Offset(0, 0), const Offset(0, cornerLength), paint);

    // Góc trên bên phải
    canvas.drawLine(Offset(size.width, 0), Offset(size.width - cornerLength, 0), paint);
    canvas.drawLine(Offset(size.width, 0), Offset(size.width, cornerLength), paint);

    // Góc dưới bên trái
    canvas.drawLine(Offset(0, size.height), Offset(cornerLength, size.height), paint);
    canvas.drawLine(Offset(0, size.height), Offset(0, size.height - cornerLength), paint);

    // Góc dưới bên phải
    canvas.drawLine(Offset(size.width, size.height), Offset(size.width - cornerLength, size.height), paint);
    canvas.drawLine(Offset(size.width, size.height), Offset(size.width, size.height - cornerLength), paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
