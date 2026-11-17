import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:dio/dio.dart';
import '../core/app_colors.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../widgets/app_image.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';

class AdminPitchesScreen extends StatefulWidget {
  const AdminPitchesScreen({super.key});

  @override
  State<AdminPitchesScreen> createState() => _AdminPitchesScreenState();
}

class _AdminPitchesScreenState extends State<AdminPitchesScreen> {
  final Dio _dio = ApiClient().dio;
  final NumberFormat _currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');

  bool _isLoading = true;
  String? _errorMessage;
  List<dynamic> _pitches = [];

  @override
  void initState() {
    super.initState();
    _fetchPitches();
  }

  Future<void> _fetchPitches() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final res = await _dio.get(ApiEndpoints.pitchesAll);
      if (res.data['success'] == true) {
        setState(() {
          _pitches = res.data['data'] ?? [];
          _isLoading = false;
        });
      }
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = 'Lỗi tải danh sách sân: $e';
      });
    }
  }

  // Bật/tắt bảo trì sân trực tiếp
  Future<void> _toggleMaintenance(int pitchId, bool isCurrentlyMaintenance) async {
    final nextStatus = isCurrentlyMaintenance ? 'active' : 'maintenance';

    try {
      final res = await _dio.patch(
        ApiEndpoints.updatePitchStatus(pitchId),
        data: {'status': nextStatus},
      );

      if (res.data['success'] == true) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(nextStatus == 'maintenance' ? 'Đã bật chế độ bảo trì cho sân!' : 'Đã mở lại sân hoạt động bình thường!'),
            backgroundColor: nextStatus == 'maintenance' ? Colors.orange.shade800 : AppColors.primary,
            behavior: SnackBarBehavior.floating,
          ),
        );
        _fetchPitches();
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi cập nhật bảo trì: $e'), backgroundColor: AppColors.danger),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'GIÁM SÁT & BẢO TRÌ SÂN',
        subtitle: 'ĐIỀU HÀNH HOẠT ĐỘNG SÂN BÓNG',
        showBack: true,
        actions: [
          IconButton(
            tooltip: 'Làm mới',
            icon: const Icon(Icons.refresh, color: AppColors.pitchBlack, size: 20),
            onPressed: _fetchPitches,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.primary))
          : _errorMessage != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline, size: 48, color: AppColors.danger),
                        const SizedBox(height: 12),
                        Text(_errorMessage!, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.danger)),
                        const SizedBox(height: 16),
                        SwissButton(
                          text: 'THỬ LẠI',
                          variant: SwissButtonVariant.primary,
                          onPressed: _fetchPitches,
                        ),
                      ],
                    ),
                  ),
                )
              : _pitches.isEmpty
                  ? const Center(child: Text('Chưa có sân bóng nào.', style: TextStyle(color: AppColors.textSecondary)))
                  : RefreshIndicator(
                      onRefresh: _fetchPitches,
                      color: AppColors.primary,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _pitches.length,
                        itemBuilder: (ctx, idx) {
                          final p = _pitches[idx];
                          final isMaintenance = (p['status'] ?? '').toString().toLowerCase() == 'maintenance';
                          final price = double.tryParse((p['price_default'] ?? 0).toString()) ?? 0.0;

                          return Container(
                            margin: const EdgeInsets.only(bottom: 14),
                            decoration: BoxDecoration(
                              color: AppColors.surface,
                              borderRadius: BorderRadius.circular(4),
                              border: Border.all(color: AppColors.border),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  height: 3,
                                  color: isMaintenance ? Colors.orange.shade800 : AppColors.primary,
                                ),
                                Padding(
                                  padding: const EdgeInsets.all(16),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Expanded(
                                            child: Row(
                                              children: [
                                                ClipRRect(
                                                  borderRadius: BorderRadius.circular(4),
                                                  child: AppImage(
                                                    imageUrl: p['avatar_url'] ?? p['image'],
                                                    width: 48,
                                                    height: 48,
                                                    fit: BoxFit.cover,
                                                  ),
                                                ),
                                                const SizedBox(width: 12),
                                                Expanded(
                                                  child: Column(
                                                    crossAxisAlignment: CrossAxisAlignment.start,
                                                    children: [
                                                      Text(
                                                        p['name'] ?? 'Sân bóng',
                                                        style: const TextStyle(
                                                          color: AppColors.pitchBlack,
                                                          fontWeight: FontWeight.w900,
                                                          fontSize: 15,
                                                          letterSpacing: 0.5,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 2),
                                                      Text(
                                                        'Giá: ${_currencyFormat.format(price)}/giờ',
                                                        style: const TextStyle(
                                                          color: AppColors.primary,
                                                          fontSize: 12,
                                                          fontWeight: FontWeight.w700,
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                          SwissBadge(
                                            label: 'SÂN ${p['type']} NGƯỜI',
                                            variant: SwissBadgeVariant.live,
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 12),
                                      const Divider(color: AppColors.border, height: 1),
                                      const SizedBox(height: 12),

                                      // Công tắc gạt Bật/Tắt bảo trì
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Row(
                                            children: [
                                              SwissBadge(
                                                label: isMaintenance ? 'BẢO TRÌ (KHÓA)' : 'HOẠT ĐỘNG',
                                                variant: isMaintenance ? SwissBadgeVariant.cancelled : SwissBadgeVariant.active,
                                              ),
                                              const SizedBox(width: 8),
                                              Text(
                                                isMaintenance ? 'Sân đang bảo trì' : 'Sân sẵn sàng nhận đơn',
                                                style: const TextStyle(
                                                  color: AppColors.textSecondary,
                                                  fontWeight: FontWeight.w600,
                                                  fontSize: 12,
                                                ),
                                              ),
                                            ],
                                          ),
                                          Switch(
                                            value: isMaintenance,
                                            activeColor: Colors.orange.shade800,
                                            inactiveTrackColor: AppColors.border,
                                            onChanged: (_) => _toggleMaintenance(p['id'], isMaintenance),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}

