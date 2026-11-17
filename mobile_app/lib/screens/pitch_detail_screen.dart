import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/app_colors.dart';
import '../providers/auth_provider.dart';
import '../providers/pitch_provider.dart';
import '../models/pitch_model.dart';
import 'booking_screen.dart';
import '../widgets/app_image.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';
import 'login_screen.dart';

class PitchDetailScreen extends StatefulWidget {
  final int pitchId;
  const PitchDetailScreen({super.key, required this.pitchId});

  @override
  State<PitchDetailScreen> createState() => _PitchDetailScreenState();
}

class _PitchDetailScreenState extends State<PitchDetailScreen> {
  int _activeImageIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<PitchProvider>(context, listen: false).fetchPitchDetail(widget.pitchId);
    });
  }

  Future<void> _handleBookNow(PitchModel pitch) async {
    if (pitch.isMaintenance) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Sân này đang tạm ngừng hoạt động để bảo trì cỏ và dàn đèn.'),
          backgroundColor: AppColors.warning,
        ),
      );
      return;
    }

    final authProvider = Provider.of<AuthProvider>(context, listen: false);

    if (!authProvider.isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng đăng nhập để tiến hành chọn giờ & đặt sân'),
          backgroundColor: AppColors.primary,
          behavior: SnackBarBehavior.floating,
          duration: Duration(seconds: 2),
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
    final pitchProvider = Provider.of<PitchProvider>(context);
    final pitch = pitchProvider.selectedPitch;
    final currencyFormatter = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');

    if (pitchProvider.isLoading || pitch == null) {
      return const Scaffold(
        backgroundColor: AppColors.canvas,
        body: Center(
          child: CircularProgressIndicator(color: AppColors.primary),
        ),
      );
    }

    final List<String> allImages = [
      if (pitch.image != null && pitch.image!.isNotEmpty) pitch.image!,
      ...pitch.images.map((img) => img.imageUrl),
    ];

    final isSeven = pitch.type.toLowerCase().contains('7');

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'THÔNG SỐ: ${pitch.name.toUpperCase()}',
        subtitle: 'TIÊU CHUẨN THI ĐẤU QUỐC TẾ',
        showBack: true,
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Gallery ảnh mô tả sân
            if (allImages.isNotEmpty) ...[
              SizedBox(
                height: 220,
                child: PageView.builder(
                  itemCount: allImages.length,
                  onPageChanged: (idx) {
                    setState(() {
                      _activeImageIndex = idx;
                    });
                  },
                  itemBuilder: (ctx, idx) {
                    final imgUrl = allImages[idx];
                    return AppImage(
                      imageUrl: imgUrl,
                      fit: BoxFit.cover,
                      width: double.infinity,
                      height: 220,
                    );
                  },
                ),
              ),

              if (allImages.length > 1)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8.0),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      allImages.length,
                      (index) => Container(
                        margin: const EdgeInsets.symmetric(horizontal: 3),
                        width: _activeImageIndex == index ? 16 : 6,
                        height: 5,
                        decoration: BoxDecoration(
                          color: _activeImageIndex == index ? AppColors.primary : AppColors.border,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                  ),
                ),
            ] else ...[
              const AppImage(
                imageUrl: null,
                width: double.infinity,
                height: 200,
                fit: BoxFit.cover,
              ),
            ],

            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Tên sân & Huy hiệu loại sân
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          pitch.name,
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: AppColors.pitchBlack,
                            letterSpacing: -0.3,
                          ),
                        ),
                      ),
                      SwissBadge(
                        label: isSeven ? 'SÂN 7 NGƯỜI' : 'SÂN 5 NGƯỜI',
                        variant: isSeven ? SwissBadgeVariant.info : SwissBadgeVariant.success,
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),

                  // Đánh giá sao
                  Row(
                    children: [
                      const Icon(Icons.star, color: Color(0xFFD97706), size: 16),
                      const SizedBox(width: 4),
                      Text(
                        '${pitch.averageRating.toStringAsFixed(1)} / 5.0',
                        style: const TextStyle(
                          color: AppColors.pitchBlack,
                          fontWeight: FontWeight.w800,
                          fontSize: 14,
                        ),
                      ),
                      Text(
                        ' (${pitch.reviewCount} lượt đánh giá)',
                        style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Thẻ giá tiền Thụy Sĩ phẳng
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: AppColors.border, width: 1),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'ĐƠN GIÁ CƠ BẢN:',
                          style: TextStyle(
                            color: AppColors.textSecondary,
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.5,
                          ),
                        ),
                        Text(
                          '${currencyFormatter.format(pitch.priceDefault)} / h',
                          style: const TextStyle(
                            color: AppColors.primary,
                            fontSize: 17,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),

                  // ── MA TRẬN THÔNG SỐ KỸ THUẬT ATHLETIC MATRIX ───────────────
                  const Text(
                    'THÔNG SỐ KỸ THUẬT SÂN',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: AppColors.pitchBlack,
                      letterSpacing: 0.5,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    decoration: BoxDecoration(
                      color: AppColors.canvas,
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: AppColors.border, width: 1),
                    ),
                    child: Column(
                      children: [
                        _buildSpecRow('Kích thước thi đấu', isSeven ? '50m x 30m' : '40m x 20m'),
                        const Divider(height: 1, color: AppColors.border),
                        _buildSpecRow('Chất lượng mặt cỏ', '100% Cỏ FIFA Pro sợi đệm 50mm'),
                        const Divider(height: 1, color: AppColors.border),
                        _buildSpecRow('Hệ thống chiếu sáng', 'Dàn LED 500 Lux chống chói ban đêm'),
                        const Divider(height: 1, color: AppColors.border),
                        _buildSpecRow('Lưới chắn bóng', 'Lưới PE 4mm bao quanh toàn sân cao 8m'),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Mô tả chi tiết
                  const Text(
                    'MÔ TẢ CHI TIẾT',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: AppColors.pitchBlack,
                      letterSpacing: 0.5,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    pitch.description != null && pitch.description!.isNotEmpty
                        ? pitch.description!
                        : 'Mặt cỏ nhân tạo tiêu chuẩn FIFA, hệ thống chiếu sáng LED ban đêm hiện đại, trang bị thoát nước tốt và lưới chắn bóng cao cấp.',
                    style: const TextStyle(color: AppColors.textSecondary, height: 1.5, fontSize: 13),
                  ),
                  const SizedBox(height: 24),

                  // Đánh giá & nhận xét
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'ĐÁNH GIÁ TỪ HỘI VIÊN',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: AppColors.pitchBlack,
                          letterSpacing: 0.5,
                        ),
                      ),
                      Text(
                        '${pitch.reviews.length} nhận xét',
                        style: const TextStyle(color: AppColors.textSecondary, fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),

                  if (pitch.reviews.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(4),
                        border: Border.all(color: AppColors.border, width: 1),
                      ),
                      child: const Center(
                        child: Text(
                          'Chưa có nhận xét nào. Hãy là người đầu tiên trải nghiệm sân bóng này!',
                          style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    )
                  else
                    ...pitch.reviews.map((r) => _buildReviewItem(r)),

                  const SizedBox(height: 30),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        padding: const EdgeInsets.all(16),
        decoration: const BoxDecoration(
          color: AppColors.canvas,
          border: Border(top: BorderSide(color: AppColors.border, width: 1.0)),
        ),
        child: SwissButton(
          text: pitch.isMaintenance ? 'SÂN ĐANG BẢO TRÌ' : 'CHỌN KHUNG GIỜ VÀ ĐẶT SÂN →',
          onPressed: pitch.isMaintenance ? null : () => _handleBookNow(pitch),
          variant: pitch.isMaintenance ? SwissButtonVariant.outline : SwissButtonVariant.primary,
          isFullWidth: true,
          height: 46,
        ),
      ),
    );
  }

  Widget _buildSpecRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14.0, vertical: 10.0),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(
              color: AppColors.textSecondary,
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              color: AppColors.pitchBlack,
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReviewItem(PitchReviewModel review) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.canvas,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: AppColors.border, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                review.reviewerName,
                style: const TextStyle(
                  color: AppColors.pitchBlack,
                  fontWeight: FontWeight.w700,
                  fontSize: 13,
                ),
              ),
              Row(
                children: List.generate(
                  5,
                  (i) => Icon(
                    Icons.star,
                    size: 13,
                    color: i < review.rating ? const Color(0xFFD97706) : AppColors.border,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            review.comment != null && review.comment!.isNotEmpty
                ? review.comment!
                : 'Hội viên không để lại nhận xét chi tiết.',
            style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
          ),
        ],
      ),
    );
  }
}
