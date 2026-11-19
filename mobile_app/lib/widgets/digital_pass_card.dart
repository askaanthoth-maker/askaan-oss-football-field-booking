import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../core/app_colors.dart';
import '../models/booking_model.dart';
import 'swiss_badge.dart';
import 'swiss_button.dart';

/// DigitalPassCard: Thẻ vé kỹ thuật số (Match Day Pass) phong cách Thụy Sĩ
/// Thay thế hoàn toàn các thẻ vé bo tròn rườm rà bằng thẻ vé sắc nét,
/// Dải màu xanh lục đậm #0A3D24 phía trên và mã QR tích hợp trực tiếp.
class DigitalPassCard extends StatelessWidget {
  final BookingModel booking;
  final VoidCallback? onViewDetail;
  final VoidCallback? onPayVietQr;
  final VoidCallback? onCancel;

  const DigitalPassCard({
    super.key,
    required this.booking,
    this.onViewDetail,
    this.onPayVietQr,
    this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final currencyFormatter = NumberFormat('#,###', 'vi_VN');
    final formattedPrice = '${currencyFormatter.format(booking.totalPrice)} đ';

    final isPaid = booking.paymentStatus == 'paid';
    final canCancel = booking.status == 'pending' || booking.status == 'confirmed';
    final isConfirmedOrPlaying = booking.status == 'confirmed' || booking.status == 'checked_in';

    return Container(
      margin: const EdgeInsets.only(bottom: 16.0),
      decoration: BoxDecoration(
        color: AppColors.canvas,
        borderRadius: BorderRadius.circular(4.0),
        border: Border.all(color: AppColors.border, width: 1.0),
        boxShadow: const [
          BoxShadow(
            color: Color(0x080F172A),
            offset: Offset(0, 1),
            blurRadius: 3,
          )
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // ── HEADER VÉ: XANH LỤC ĐẬM BỀ THẾ #0A3D24 ──────────────────────
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14.0, vertical: 8.0),
            decoration: const BoxDecoration(
              color: Color(0xFF0A3D24),
              borderRadius: BorderRadius.vertical(top: Radius.circular(3.0)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Text('⚽ ', style: TextStyle(fontSize: 12)),
                    Text(
                      'MATCH DAY PASS #${booking.id}',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11.0,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ],
                ),
                Text(
                  booking.bookingDate,
                  style: const TextStyle(
                    color: Color(0xFFA7F3D0),
                    fontSize: 11.0,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),

          // ── THÂN VÉ: THÔNG TIN SÂN & QR CHECK-IN ─────────────────────────
          Padding(
            padding: const EdgeInsets.all(14.0),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Cột trái: Thông tin trận đấu
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Badges
                      Row(
                        children: [
                          _buildStatusBadge(booking.status),
                          const SizedBox(width: 6),
                          _buildPaymentBadge(booking.paymentStatus),
                        ],
                      ),
                      const SizedBox(height: 8),

                      // Tên sân
                      Text(
                        booking.pitchName,
                        style: const TextStyle(
                          color: AppColors.pitchBlack,
                          fontSize: 16.0,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                        ),
                      ),
                      const SizedBox(height: 6),

                      // Khung giờ
                      Row(
                        children: [
                          const Icon(Icons.access_time, size: 14, color: AppColors.textSecondary),
                          const SizedBox(width: 4),
                          Text(
                            '${booking.startTime.length >= 5 ? booking.startTime.substring(0, 5) : booking.startTime} - ${booking.endTime.length >= 5 ? booking.endTime.substring(0, 5) : booking.endTime}',
                            style: const TextStyle(
                              color: AppColors.pitchBlack,
                              fontSize: 13.0,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),

                      // Tổng tiền
                      Text(
                        formattedPrice,
                        style: const TextStyle(
                          color: AppColors.primary,
                          fontSize: 15.0,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),

                // Cột phải: Mã QR Code trực quan
                if (isConfirmedOrPlaying)
                  Container(
                    margin: const EdgeInsets.only(left: 10),
                    padding: const EdgeInsets.all(6.0),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(4.0),
                      border: Border.all(color: AppColors.border, width: 1.0),
                    ),
                    child: Column(
                      children: [
                        QrImageView(
                          data: 'BOOKING_${booking.id}',
                          version: QrVersions.auto,
                          size: 64.0,
                          backgroundColor: Colors.white,
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'CHECK-IN',
                          style: TextStyle(
                            fontSize: 8.0,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF0A3D24),
                            letterSpacing: 0.5,
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),

          // ── ĐƯỜNG PHÂN CÁCH NÉT ĐỨT THỤY SĨ ──────────────────────────────
          const Divider(height: 1, thickness: 1, color: AppColors.border),

          // ── THANH THAO TÁC (ACTIONS — DÙNG WRAP CHỐNG TRÀN MÀN HÌNH) ─────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14.0, vertical: 10.0),
            child: SizedBox(
              width: double.infinity,
              child: Wrap(
                alignment: WrapAlignment.end,
                spacing: 8,
                runSpacing: 8,
                children: [
                  if (!isPaid && booking.status != 'cancelled' && onPayVietQr != null)
                    SwissButton(
                      text: '💳 Chuyển Khoản',
                      onPressed: onPayVietQr,
                      variant: SwissButtonVariant.primary,
                      height: 34.0,
                      fontSize: 11.5,
                    ),
                  if (onViewDetail != null)
                    SwissButton(
                      text: 'Chi Tiết Đơn',
                      onPressed: onViewDetail,
                      variant: SwissButtonVariant.outline,
                      height: 34.0,
                      fontSize: 11.5,
                    ),
                  if (canCancel && onCancel != null)
                    SwissButton(
                      text: 'Hủy Sân',
                      onPressed: onCancel,
                      variant: SwissButtonVariant.danger,
                      height: 34.0,
                      fontSize: 11.5,
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusBadge(String status) {
    switch (status) {
      case 'confirmed':
        return const SwissBadge(label: 'ĐÃ DUYỆT', variant: SwissBadgeVariant.success);
      case 'checked_in':
        return const SwissBadge(label: 'ĐANG ĐÁ', variant: SwissBadgeVariant.success);
      case 'completed':
        return const SwissBadge(label: 'HOÀN TẤT', variant: SwissBadgeVariant.neutral);
      case 'cancelled':
        return const SwissBadge(label: 'ĐÃ HỦY', variant: SwissBadgeVariant.danger);
      case 'pending':
      default:
        return const SwissBadge(label: 'CHỜ DUYỆT', variant: SwissBadgeVariant.warning);
    }
  }

  Widget _buildPaymentBadge(String paymentStatus) {
    switch (paymentStatus) {
      case 'paid':
        return const SwissBadge(label: 'ĐÃ TRẢ', variant: SwissBadgeVariant.success);
      case 'deposited':
        return const SwissBadge(label: 'ĐÃ CỌC', variant: SwissBadgeVariant.info);
      case 'unpaid':
      default:
        return const SwissBadge(label: 'CHƯA TRẢ', variant: SwissBadgeVariant.warning);
    }
  }
}
