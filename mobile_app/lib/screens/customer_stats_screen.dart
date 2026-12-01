import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../core/app_colors.dart';
import '../models/booking_model.dart';
import '../providers/booking_provider.dart';
import '../widgets/swiss_app_bar.dart';

class CustomerStatsScreen extends StatefulWidget {
  final String initialTimeFilter;
  final DateTimeRange? initialCustomRange;

  const CustomerStatsScreen({
    super.key,
    this.initialTimeFilter = 'all',
    this.initialCustomRange,
  });

  @override
  State<CustomerStatsScreen> createState() => _CustomerStatsScreenState();
}

class _CustomerStatsScreenState extends State<CustomerStatsScreen> {
  final NumberFormat _currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');
  late String _selectedTimeFilter;
  DateTimeRange? _customDateRange;

  @override
  void initState() {
    super.initState();
    _selectedTimeFilter = widget.initialTimeFilter;
    _customDateRange = widget.initialCustomRange;
  }

  DateTime? _parseBookingDate(String raw) {
    final m = RegExp(r'(\d{4})-(\d{2})-(\d{2})').firstMatch(raw.trim());
    if (m == null) return null;
    return DateTime(
      int.parse(m.group(1)!),
      int.parse(m.group(2)!),
      int.parse(m.group(3)!),
    );
  }

  bool _isInSelectedTimeRange(BookingModel b) {
    if (_selectedTimeFilter == 'all') return true;
    final d = _parseBookingDate(b.bookingDate);
    if (d == null) return false;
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
        final from = DateTime(
          _customDateRange!.start.year,
          _customDateRange!.start.month,
          _customDateRange!.start.day,
        );
        final to = DateTime(
          _customDateRange!.end.year,
          _customDateRange!.end.month,
          _customDateRange!.end.day,
        );
        return !d.isBefore(from) && !d.isAfter(to);
      default:
        return true;
    }
  }

  double _calcBookingHours(BookingModel b) {
    try {
      final s = b.startTime.split(':');
      final e = b.endTime.split(':');
      if (s.length < 2 || e.length < 2) return 0.0;
      final startMin = int.parse(s[0]) * 60 + int.parse(s[1]);
      final endMin = int.parse(e[0]) * 60 + int.parse(e[1]);
      return endMin > startMin ? (endMin - startMin) / 60.0 : 0.0;
    } catch (_) {
      return 0.0;
    }
  }

  Future<void> _pickCustomDateRange() async {
    final now = DateTime.now();
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(now.year - 3),
      lastDate: DateTime(now.year + 1, 12, 31),
      initialDateRange: _customDateRange ??
          DateTimeRange(
            start: now.subtract(const Duration(days: 30)),
            end: now,
          ),
      helpText: 'Chọn khoảng thời gian thống kê',
      saveText: 'Áp dụng',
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
    final timeFiltered = bookingProvider.myBookings.where(_isInSelectedTimeRange).toList();
    final activeBookings = timeFiltered.where((b) => b.status != 'cancelled').toList();
    final playedBookings = timeFiltered
        .where((b) => b.status == 'checked_in' || b.status == 'completed')
        .toList();
    final spentBookings = activeBookings
        .where((b) => b.status == 'checked_in' || b.status == 'completed' || b.paymentStatus == 'paid')
        .toList();

    final totalPlayedHours = playedBookings.fold<double>(0.0, (sum, b) => sum + _calcBookingHours(b));
    final totalSpent = spentBookings.fold<double>(0.0, (sum, b) => sum + b.totalAmount);
    final totalPitchSpent = spentBookings.fold<double>(0.0, (sum, b) => sum + b.safePitchPrice);
    final totalServiceSpent = spentBookings.fold<double>(0.0, (sum, b) => sum + b.safeServicePrice);

    // 1. Gom nhóm sân hay đá (tính các đơn không hủy)
    final Map<String, _PitchStat> pitchMap = {};
    for (final b in activeBookings) {
      final key = b.pitchName.trim().isEmpty ? 'Sân #${b.pitchId}' : b.pitchName.trim();
      final existing = pitchMap[key];
      final hrs = _calcBookingHours(b);
      if (existing == null) {
        pitchMap[key] = _PitchStat(
          name: key,
          type: b.pitchType ?? '',
          matches: 1,
          hours: hrs,
          spent: b.safePitchPrice,
        );
      } else {
        existing.matches += 1;
        existing.hours += hrs;
        existing.spent += b.safePitchPrice;
      }
    }
    final pitchStats = pitchMap.values.toList()
      ..sort((a, b) {
        final cmp = b.matches.compareTo(a.matches);
        return cmp != 0 ? cmp : b.hours.compareTo(a.hours);
      });
    final favoritePitch = pitchStats.isNotEmpty ? pitchStats.first : null;
    final totalActiveMatches = activeBookings.length;

    // 2. Gom nhóm dịch vụ đã thêm (tính các đơn không hủy)
    final Map<String, _ServiceStat> serviceMap = {};
    int totalServiceQty = 0;
    for (final b in activeBookings) {
      for (final s in b.safeServices) {
        final name = (s['service_name'] ?? s['name'] ?? 'Dịch vụ').toString().trim();
        final unit = (s['unit'] ?? '').toString().trim();
        final qty = int.tryParse((s['quantity'] ?? 0).toString()) ?? 0;
        final itemTotal = double.tryParse((s['total_item_price'] ?? 0).toString()) ??
            ((double.tryParse((s['unit_price'] ?? 0).toString()) ?? 0.0) * qty);
        if (qty <= 0) continue;
        totalServiceQty += qty;

        final existing = serviceMap[name];
        if (existing == null) {
          serviceMap[name] = _ServiceStat(name: name, unit: unit, quantity: qty, totalAmount: itemTotal);
        } else {
          existing.quantity += qty;
          existing.totalAmount += itemTotal;
        }
      }
    }
    final serviceStats = serviceMap.values.toList()
      ..sort((a, b) {
        final cmp = b.quantity.compareTo(a.quantity);
        return cmp != 0 ? cmp : b.totalAmount.compareTo(a.totalAmount);
      });

    final customLabel = _customDateRange != null
        ? '${DateFormat('dd/MM').format(_customDateRange!.start)}–${DateFormat('dd/MM').format(_customDateRange!.end)}'
        : 'Tùy chọn';

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'THỐNG KÊ CÁ NHÂN',
        subtitle: 'TỔNG HỢP TRẬN ĐẤU & DỊCH VỤ',
        showBack: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.primary, size: 20),
            onPressed: () => bookingProvider.fetchMyBookings(),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => bookingProvider.fetchMyBookings(),
        color: AppColors.primary,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          children: [
            // Bộ lọc thời gian
            SizedBox(
              height: 32,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  _buildTimeChip('Tất cả', 'all'),
                  _buildTimeChip('Tuần này', 'this_week'),
                  _buildTimeChip('Tháng này', 'this_month'),
                  _buildTimeChip('Tháng trước', 'last_month'),
                  _buildTimeChip('Năm nay', 'this_year'),
                  _buildTimeChip('📅 $customLabel', 'custom', onTapOverride: _pickCustomDateRange),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // 4 Thẻ chỉ số chính (2x2)
            Row(
              children: [
                Expanded(
                  child: _buildKpiCard(
                    title: '⚽ TỔNG TRẬN ĐÃ ĐÁ',
                    value: '${playedBookings.length} trận',
                    sub: 'Tổng vé: ${timeFiltered.length}',
                    accent: AppColors.primary,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _buildKpiCard(
                    title: '⏱️ TỔNG GIỜ ĐÁ',
                    value: '${totalPlayedHours.toStringAsFixed(1)} giờ',
                    sub: playedBookings.isNotEmpty
                        ? 'TB ${(totalPlayedHours / playedBookings.length).toStringAsFixed(1)}h/trận'
                        : 'Chưa có trận nào',
                    accent: const Color(0xFF2563EB),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: _buildKpiCard(
                    title: '💰 TỔNG CHI TIÊU',
                    value: _currencyFormat.format(totalSpent),
                    sub: 'Sân ${_currencyFormat.format(totalPitchSpent)} • DV ${_currencyFormat.format(totalServiceSpent)}',
                    accent: const Color(0xFFD97706),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _buildKpiCard(
                    title: '🏆 SÂN HAY ĐÁ NHẤT',
                    value: favoritePitch != null ? favoritePitch.name : 'Chưa có',
                    sub: favoritePitch != null
                        ? '${favoritePitch.matches} trận (${favoritePitch.hours.toStringAsFixed(1)}h)'
                        : 'Hãy đặt trận đầu tiên',
                    accent: const Color(0xFF7C3AED),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Mục 1: Hay đá sân nào
            _buildSectionCard(
              title: '🏟️ HAY ĐÁ SÂN NÀO',
              trailing: '${pitchStats.length} sân',
              child: pitchStats.isEmpty
                  ? _buildEmptyHint('Chưa có lịch sử đặt sân trong khoảng thời gian này.')
                  : Column(
                      children: pitchStats.asMap().entries.map((entry) {
                        final rank = entry.key + 1;
                        final item = entry.value;
                        final ratio = totalActiveMatches > 0 ? item.matches / totalActiveMatches : 0.0;
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    width: 24,
                                    height: 24,
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: rank == 1 ? const Color(0xFFFEF3C7) : AppColors.canvas,
                                      borderRadius: BorderRadius.circular(4),
                                      border: Border.all(
                                        color: rank == 1 ? const Color(0xFFF59E0B) : AppColors.border,
                                      ),
                                    ),
                                    child: Text(
                                      '#$rank',
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w800,
                                        color: rank == 1 ? const Color(0xFFB45309) : AppColors.textSecondary,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          item.type.isNotEmpty ? '${item.name} (${item.type})' : item.name,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 13,
                                            fontWeight: FontWeight.w800,
                                            color: AppColors.pitchBlack,
                                          ),
                                        ),
                                        Text(
                                          '${item.hours.toStringAsFixed(1)} giờ • ${_currencyFormat.format(item.spent)}',
                                          style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    '${item.matches} trận (${(ratio * 100).round()}%)',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.primaryDark,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: LinearProgressIndicator(
                                  value: ratio.clamp(0.0, 1.0),
                                  minHeight: 6,
                                  backgroundColor: AppColors.border,
                                  valueColor: AlwaysStoppedAnimation<Color>(
                                    rank == 1 ? AppColors.primary : const Color(0xFF3B82F6),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
            ),
            const SizedBox(height: 16),

            // Mục 2: Dịch vụ đã thêm
            _buildSectionCard(
              title: '🥤 DỊCH VỤ ĐÃ THÊM',
              trailing: totalServiceQty > 0 ? '$totalServiceQty món' : '0 món',
              child: serviceStats.isEmpty
                  ? _buildEmptyHint('Bạn chưa gọi thêm nước uống hoặc dịch vụ nào trong khoảng thời gian này.')
                  : Column(
                      children: serviceStats.map((svc) {
                        return Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
                          decoration: BoxDecoration(
                            color: AppColors.canvas,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      svc.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w700,
                                        color: AppColors.pitchBlack,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      svc.unit.isNotEmpty
                                          ? 'Đã thêm: x${svc.quantity} ${svc.unit}'
                                          : 'Đã thêm: x${svc.quantity}',
                                      style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                _currencyFormat.format(svc.totalAmount),
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFFB45309),
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _buildTimeChip(String label, String value, {VoidCallback? onTapOverride}) {
    final isSelected = _selectedTimeFilter == value;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: InkWell(
        borderRadius: BorderRadius.circular(4),
        onTap: () {
          if (onTapOverride != null) {
            onTapOverride();
          } else {
            setState(() => _selectedTimeFilter = value);
          }
        },
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: isSelected ? AppColors.primary : Colors.white,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: isSelected ? AppColors.primaryDark : AppColors.border),
          ),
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

  Widget _buildKpiCard({
    required String title,
    required String value,
    required String sub,
    required Color accent,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: accent),
          ),
          const SizedBox(height: 6),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: AppColors.pitchBlack),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            sub,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 10.5, color: AppColors.textSecondary, height: 1.3),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionCard({
    required String title,
    required String trailing,
    required Widget child,
  }) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    color: AppColors.pitchBlack,
                    letterSpacing: 0.3,
                  ),
                ),
              ),
              Text(
                trailing,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.textSecondary),
              ),
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }

  Widget _buildEmptyHint(String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Center(
        child: Text(
          text,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
        ),
      ),
    );
  }
}

class _PitchStat {
  final String name;
  final String type;
  int matches;
  double hours;
  double spent;

  _PitchStat({
    required this.name,
    required this.type,
    required this.matches,
    required this.hours,
    required this.spent,
  });
}

class _ServiceStat {
  final String name;
  final String unit;
  int quantity;
  double totalAmount;

  _ServiceStat({
    required this.name,
    required this.unit,
    required this.quantity,
    required this.totalAmount,
  });
}
