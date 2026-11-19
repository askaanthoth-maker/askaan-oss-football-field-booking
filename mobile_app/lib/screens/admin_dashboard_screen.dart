import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:dio/dio.dart';
import '../core/app_colors.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';
import 'admin_bookings_screen.dart';
import 'admin_pitches_screen.dart';
import 'admin_qr_scanner_screen.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  final Dio _dio = ApiClient().dio;
  final NumberFormat _currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');

  bool _isLoading = true;
  String? _errorMessage;

  // Dữ liệu thô từ backend
  List<dynamic> _rawBookings = [];

  // Tổng quan toàn hệ thống (All-time & Urgent)
  double _totalRevenue = 0;
  int _pendingCount = 0;
  int _confirmedCount = 0;
  int _checkedInCount = 0;
  int _completedCount = 0;
  int _cancelledCount = 0;

  // BỘ LỌC DOANH THU (Quick Revenue Filter): 'today', 'day', 'month', 'year', 'all'
  String _revenueFilterMode = 'today';
  DateTime _selectedCustomDay = DateTime.now();
  int _selectedMonth = DateTime.now().month;
  int _selectedYear = DateTime.now().year;

  // Các chỉ số tính toán tự động theo bộ lọc thời gian
  double _filteredRevenue = 0;
  int _filteredBookingCount = 0;
  int _filteredCompletedCount = 0;
  double _filteredAvgPerBooking = 0;

  // Doanh thu 7 ngày gần nhất
  List<Map<String, dynamic>> _sevenDaysRevenue = [];

  // Danh sách các đơn chờ duyệt nhanh
  List<dynamic> _pendingBookings = [];

  // Danh sách nhân viên trực ban
  List<dynamic> _staffList = [];

  @override
  void initState() {
    super.initState();
    _fetchDashboardData();
  }

  Future<void> _fetchDashboardData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final results = await Future.wait([
        _dio.get(ApiEndpoints.allBookings),
        _dio.get(ApiEndpoints.staffList).catchError((_) => Response(requestOptions: RequestOptions(path: ''), data: {'success': false, 'data': []})),
      ]);

      final bookingsRes = results[0];
      final staffRes = results[1];

      if (bookingsRes.data['success'] == true) {
        _rawBookings = bookingsRes.data['data'] ?? [];
        _calculateStats(_rawBookings);
      }

      if (staffRes.data['success'] == true) {
        _staffList = staffRes.data['data'] ?? [];
      }

      setState(() {
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = 'Lỗi tải dữ liệu bảng điều hành: $e';
      });
    }
  }

  void _calculateStats(List bookings) {
    _totalRevenue = 0;
    _pendingCount = 0;
    _confirmedCount = 0;
    _checkedInCount = 0;
    _completedCount = 0;
    _cancelledCount = 0;
    _pendingBookings = [];

    final now = DateTime.now();
    final todayStr = DateFormat('yyyy-MM-dd').format(now);

    // Chuẩn bị khung 7 ngày gần nhất
    Map<String, double> last7DaysMap = {};
    for (int i = 6; i >= 0; i--) {
      final date = now.subtract(Duration(days: i));
      final dateStr = DateFormat('yyyy-MM-dd').format(date);
      last7DaysMap[dateStr] = 0.0;
    }

    for (var b in bookings) {
      final status = (b['status'] ?? '').toString().toLowerCase();
      final price = double.tryParse((b['total_price'] ?? 0).toString()) ?? 0.0;
      final bDate = (b['booking_date'] ?? '').toString().split('T')[0];

      if (status == 'pending') {
        _pendingCount++;
        _pendingBookings.add(b);
      } else if (status == 'confirmed') {
        _confirmedCount++;
      } else if (status == 'checked_in') {
        _checkedInCount++;
      } else if (status == 'completed') {
        _completedCount++;
      } else if (status == 'cancelled') {
        _cancelledCount++;
      }

      if (status != 'cancelled') {
        _totalRevenue += price;

        if (last7DaysMap.containsKey(bDate)) {
          last7DaysMap[bDate] = (last7DaysMap[bDate] ?? 0) + price;
        }
      }
    }

    _sevenDaysRevenue = last7DaysMap.entries.map((e) {
      final d = DateTime.parse(e.key);
      final label = DateFormat('dd/MM').format(d);
      return {
        'date': e.key,
        'label': label,
        'amount': e.value,
      };
    }).toList();

    // Tính toán lại các thẻ thống kê theo bộ lọc thời gian
    _recomputeFilteredRevenue();
  }

  // TÍNH TOÁN DOANH THU & CHỈ SỐ THEO BỘ LỌC (NGÀY / THÁNG / NĂM / TẤT CẢ)
  void _recomputeFilteredRevenue() {
    _filteredRevenue = 0;
    _filteredBookingCount = 0;
    _filteredCompletedCount = 0;

    final todayStr = DateFormat('yyyy-MM-dd').format(DateTime.now());
    final customDayStr = DateFormat('yyyy-MM-dd').format(_selectedCustomDay);
    final monthPrefix = '$_selectedYear-${_selectedMonth.toString().padLeft(2, '0')}';
    final yearPrefix = '$_selectedYear-';

    for (var b in _rawBookings) {
      final status = (b['status'] ?? '').toString().toLowerCase();
      final price = double.tryParse((b['total_price'] ?? 0).toString()) ?? 0.0;
      final bDate = (b['booking_date'] ?? '').toString().split('T')[0];

      bool match = false;
      if (_revenueFilterMode == 'today') {
        match = (bDate == todayStr);
      } else if (_revenueFilterMode == 'day') {
        match = (bDate == customDayStr);
      } else if (_revenueFilterMode == 'month') {
        match = bDate.startsWith(monthPrefix);
      } else if (_revenueFilterMode == 'year') {
        match = bDate.startsWith(yearPrefix);
      } else if (_revenueFilterMode == 'all') {
        match = true;
      }

      if (match) {
        _filteredBookingCount++;
        if (status == 'completed') {
          _filteredCompletedCount++;
        }
        if (status != 'cancelled') {
          _filteredRevenue += price;
        }
      }
    }

    _filteredAvgPerBooking = _filteredBookingCount > 0 ? (_filteredRevenue / _filteredBookingCount) : 0;
  }

  String _getFilterLabel() {
    switch (_revenueFilterMode) {
      case 'today':
        return 'Hôm nay';
      case 'day':
        return DateFormat('dd/MM').format(_selectedCustomDay);
      case 'month':
        return 'T$_selectedMonth/$_selectedYear';
      case 'year':
        return 'Năm $_selectedYear';
      case 'all':
      default:
        return 'Tất cả';
    }
  }

  String _getFilterFullDescription() {
    switch (_revenueFilterMode) {
      case 'today':
        return 'Hôm nay (${DateFormat('dd/MM/yyyy').format(DateTime.now())})';
      case 'day':
        return 'Ngày ${DateFormat('dd/MM/yyyy').format(_selectedCustomDay)}';
      case 'month':
        return 'Tháng ${_selectedMonth.toString().padLeft(2, '0')}/$_selectedYear';
      case 'year':
        return 'Năm $_selectedYear';
      case 'all':
      default:
        return 'Toàn bộ thời gian hoạt động';
    }
  }

  // Duyệt nhanh đơn đặt sân
  Future<void> _handleUpdateStatus(int bookingId, String status) async {
    try {
      final res = await _dio.patch(
        ApiEndpoints.updateBookingStatus(bookingId),
        data: {'status': status},
      );

      if (res.data['success'] == true) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Đơn #$bookingId đã chuyển sang: $status'),
            backgroundColor: AppColors.success,
            behavior: SnackBarBehavior.floating,
          ),
        );
        _fetchDashboardData();
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Lỗi cập nhật: $e'), backgroundColor: AppColors.danger),
      );
    }
  }

  // Chọn ngày bất kỳ
  Future<void> _pickCustomDay() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedCustomDay,
      firstDate: DateTime(now.year - 3),
      lastDate: DateTime(now.year + 2),
      builder: (context, child) {
        return Theme(
          data: ThemeData.light().copyWith(
            colorScheme: const ColorScheme.light(
              primary: AppColors.primary,
              onPrimary: Colors.white,
              surface: Colors.white,
              onSurface: AppColors.textPrimary,
            ),
            dialogTheme: const DialogThemeData(
              backgroundColor: Colors.white,
            ),
          ),
          child: child!,
        );
      },
    );

    if (picked != null) {
      setState(() {
        _selectedCustomDay = picked;
        _revenueFilterMode = 'day';
        _recomputeFilteredRevenue();
      });
    }
  }

  // Modal chọn Tháng & Năm
  void _showMonthPicker() {
    int tempMonth = _selectedMonth;
    int tempYear = _selectedYear;
    final currentYear = DateTime.now().year;
    final years = List.generate(5, (i) => currentYear - 2 + i);

    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Chọn Tháng & Năm',
                        style: TextStyle(color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceLight,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: DropdownButton<int>(
                          value: tempYear,
                          dropdownColor: AppColors.surface,
                          underline: const SizedBox(),
                          style: const TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold),
                          items: years.map((y) => DropdownMenuItem(value: y, child: Text('Năm $y'))).toList(),
                          onChanged: (val) {
                            if (val != null) {
                              setModalState(() => tempYear = val);
                            }
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Text('Chọn tháng cần lọc:', style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
                  const SizedBox(height: 10),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 4,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 2.0,
                    ),
                    itemCount: 12,
                    itemBuilder: (c, idx) {
                      final m = idx + 1;
                      final isSelected = m == tempMonth;
                      return InkWell(
                        onTap: () {
                          setModalState(() => tempMonth = m);
                          setState(() {
                            _selectedMonth = tempMonth;
                            _selectedYear = tempYear;
                            _revenueFilterMode = 'month';
                            _recomputeFilteredRevenue();
                          });
                          Navigator.pop(ctx);
                        },
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          decoration: BoxDecoration(
                            color: isSelected ? AppColors.primary : AppColors.surfaceLight,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: isSelected ? AppColors.primary : Colors.transparent,
                            ),
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            'Thg $m',
                            style: TextStyle(
                              color: isSelected ? Colors.white : AppColors.textSecondary,
                              fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                  const SizedBox(height: 12),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // Modal chọn Năm
  void _showYearPicker() {
    final currentYear = DateTime.now().year;
    final years = List.generate(6, (i) => currentYear - 3 + i);

    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Chọn Năm Cần Xem Doanh Thu',
                style: TextStyle(color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 14),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 3,
                  mainAxisSpacing: 10,
                  crossAxisSpacing: 10,
                  childAspectRatio: 2.2,
                ),
                itemCount: years.length,
                itemBuilder: (c, idx) {
                  final y = years[idx];
                  final isSelected = y == _selectedYear;
                  return InkWell(
                    onTap: () {
                      setState(() {
                        _selectedYear = y;
                        _revenueFilterMode = 'year';
                        _recomputeFilteredRevenue();
                      });
                      Navigator.pop(ctx);
                    },
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      decoration: BoxDecoration(
                        color: isSelected ? AppColors.primary : AppColors.surfaceLight,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: isSelected ? AppColors.primary : Colors.transparent,
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        'Năm $y',
                        style: TextStyle(
                          color: isSelected ? Colors.white : AppColors.textSecondary,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                          fontSize: 14,
                        ),
                      ),
                    ),
                  );
                },
              ),
              const SizedBox(height: 12),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'BẢNG ĐIỀU HÀNH CHỦ SÂN',
        subtitle: 'BÁO CÁO DOANH THU & ĐIỀU PHỐI',
        showBack: true,
        actions: [
          IconButton(
            tooltip: 'Làm mới dữ liệu',
            icon: const Icon(Icons.refresh, size: 20, color: AppColors.pitchBlack),
            onPressed: _fetchDashboardData,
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
                          onPressed: _fetchDashboardData,
                        ),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _fetchDashboardData,
                  color: AppColors.primary,
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Thẻ Lời chào và Trạng thái
                        _buildWelcomeBanner(),
                        const SizedBox(height: 16),

                        // PHÂN HỆ THẺ TÓM TẮT DOANH SỐ CÓ LỌC THEO NGÀY / THÁNG / NĂM
                        _buildQuickRevenueSection(),
                        const SizedBox(height: 20),

                        // Phân tích trạng thái đơn hàng
                        _buildStatusBreakdown(),
                        const SizedBox(height: 20),

                        // Biểu đồ Doanh thu 7 Ngày gần nhất
                        _buildRevenueChart(),
                        const SizedBox(height: 20),

                        // Phím tắt điều hành nhanh
                        _buildQuickActionHub(),
                        const SizedBox(height: 20),

                        // Danh sách đơn chờ duyệt nhanh
                        _buildPendingApprovalsSection(),
                        const SizedBox(height: 30),
                      ],
                    ),
                  ),
                ),
    );
  }

  // Banner chào mừng chủ sân
  Widget _buildWelcomeBanner() {
    final nowStr = DateFormat('EEEE, dd/MM/yyyy', 'vi_VN').format(DateTime.now());
    return Container(
      padding: const EdgeInsets.all(16),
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
            width: 48,
            color: AppColors.primary,
            margin: const EdgeInsets.only(bottom: 12),
          ),
          Row(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: AppColors.forestGreen,
                  borderRadius: BorderRadius.circular(4),
                ),
                child: const Icon(Icons.analytics_outlined, color: Colors.white, size: 20),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'BÁO CÁO ĐIỀU HÀNH HỆ THỐNG',
                      style: TextStyle(
                        color: AppColors.pitchBlack,
                        fontWeight: FontWeight.w900,
                        fontSize: 14,
                        letterSpacing: 0.5,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      nowStr.toUpperCase(),
                      style: const TextStyle(
                        color: AppColors.textSecondary,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ],
                ),
              ),
              const SwissBadge(label: 'LIVE', variant: SwissBadgeVariant.active),
            ],
          ),
        ],
      ),
    );
  }

  // KHU VỰC THẺ TÓM TẮT DOANH SỐ CÓ BỘ LỌC THỜI GIAN (QUICK REVENUE CARDS)
  Widget _buildQuickRevenueSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Tiêu đề & Mô tả mốc thời gian đang lọc (Chống tràn ngang bằng Expanded + Flexible)
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Expanded(
              child: Text(
                'TÓM TẮT DOANH SỐ & HIỆU SUẤT',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: AppColors.pitchBlack,
                  fontWeight: FontWeight.w900,
                  fontSize: 13,
                  letterSpacing: 0.4,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Flexible(
              flex: 0,
              child: SwissBadge(
                label: _getFilterFullDescription().toUpperCase(),
                variant: SwissBadgeVariant.live,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Thanh chọn chế độ lọc: Hôm nay | Theo Ngày | Theo Tháng | Theo Năm | Tất cả
        Container(
          height: 38,
          margin: const EdgeInsets.only(bottom: 8),
          child: ListView(
            scrollDirection: Axis.horizontal,
            children: [
              _buildFilterModeChip('Hôm nay', 'today', Icons.today),
              const SizedBox(width: 6),
              _buildFilterModeChip('Theo Ngày', 'day', Icons.calendar_today, onTap: () {
                if (_revenueFilterMode == 'day') {
                  _pickCustomDay();
                } else {
                  setState(() {
                    _revenueFilterMode = 'day';
                    _recomputeFilteredRevenue();
                  });
                }
              }),
              const SizedBox(width: 6),
              _buildFilterModeChip('Theo Tháng', 'month', Icons.calendar_month, onTap: () {
                _showMonthPicker();
              }),
              const SizedBox(width: 6),
              _buildFilterModeChip('Theo Năm', 'year', Icons.date_range, onTap: () {
                _showYearPicker();
              }),
              const SizedBox(width: 6),
              _buildFilterModeChip('Tất cả', 'all', Icons.all_inclusive),
            ],
          ),
        ),

        // Thanh thông báo & nút đổi mốc thời gian nhanh khi đang ở chế độ Ngày/Tháng/Năm
        if (_revenueFilterMode == 'day' || _revenueFilterMode == 'month' || _revenueFilterMode == 'year')
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(4),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              children: [
                Icon(
                  _revenueFilterMode == 'day'
                      ? Icons.event
                      : _revenueFilterMode == 'month'
                          ? Icons.calendar_month
                          : Icons.date_range,
                  size: 16,
                  color: AppColors.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _revenueFilterMode == 'day'
                        ? 'Đang xem ngày: ${DateFormat("dd/MM/yyyy").format(_selectedCustomDay)}'
                        : _revenueFilterMode == 'month'
                            ? 'Đang xem: Tháng ${_selectedMonth.toString().padLeft(2, '0')}/$_selectedYear'
                            : 'Đang xem: Năm $_selectedYear',
                    style: const TextStyle(color: AppColors.pitchBlack, fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                ),
                InkWell(
                  onTap: () {
                    if (_revenueFilterMode == 'day') {
                      _pickCustomDay();
                    } else if (_revenueFilterMode == 'month') {
                      _showMonthPicker();
                    } else {
                      _showYearPicker();
                    }
                  },
                  child: const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    child: Text(
                      'ĐỔI MỐC ▾',
                      style: TextStyle(color: AppColors.primary, fontSize: 11, fontWeight: FontWeight.w900),
                    ),
                  ),
                ),
              ],
            ),
          ),

        // LƯỚI 4 THẺ THỐNG KÊ DOANH SỐ ĐỘNG
        GridView.count(
          crossAxisCount: 2,
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          childAspectRatio: 1.45,
          children: [
            // Thẻ 1: Doanh Thu
            _buildStatCard(
              title: 'Doanh Thu (${_getFilterLabel()})',
              value: _currencyFormat.format(_filteredRevenue),
              icon: Icons.account_balance_wallet_outlined,
              color: AppColors.primary,
            ),
            // Thẻ 2: Lượt Đặt Sân
            _buildStatCard(
              title: 'Lượt Đặt (${_getFilterLabel()})',
              value: '$_filteredBookingCount lượt',
              icon: Icons.calendar_month_outlined,
              color: Colors.amber.shade700,
            ),
            // Thẻ 3: Đã Hoàn Tất
            _buildStatCard(
              title: 'Đã Hoàn Tất',
              value: '$_filteredCompletedCount trận',
              icon: Icons.check_circle_outline,
              color: Colors.teal.shade700,
            ),
            // Thẻ 4: Trung bình / Đơn
            _buildStatCard(
              title: 'TB / Lượt Đặt',
              value: _currencyFormat.format(_filteredAvgPerBooking),
              icon: Icons.trending_up,
              color: Colors.indigo.shade700,
            ),
          ],
        ),

        // Thanh tóm tắt tích lũy toàn hệ thống
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: AppColors.border),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'TỔNG TÍCH LŨY: ${_currencyFormat.format(_totalRevenue)}',
                style: const TextStyle(color: AppColors.textSecondary, fontSize: 11, fontWeight: FontWeight.w700),
              ),
              Text(
                'CHỜ DUYỆT: $_pendingCount ĐƠN',
                style: TextStyle(
                  color: _pendingCount > 0 ? Colors.orange.shade800 : AppColors.textSecondary,
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildFilterModeChip(String label, String mode, IconData icon, {VoidCallback? onTap}) {
    final isSelected = _revenueFilterMode == mode;
    return InkWell(
      onTap: onTap ??
          () {
            setState(() {
              _revenueFilterMode = mode;
              _recomputeFilteredRevenue();
            });
          },
      borderRadius: BorderRadius.circular(4),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.pitchBlack : AppColors.surface,
          borderRadius: BorderRadius.circular(4),
          border: Border.all(
            color: isSelected ? AppColors.pitchBlack : AppColors.border,
            width: 1.0,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 12, color: isSelected ? Colors.white : AppColors.textSecondary),
            const SizedBox(width: 5),
            Text(
              label.toUpperCase(),
              style: TextStyle(
                color: isSelected ? Colors.white : AppColors.pitchBlack,
                fontSize: 11,
                fontWeight: isSelected ? FontWeight.w900 : FontWeight.w600,
                letterSpacing: 0.5,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatCard({
    required String title,
    required String value,
    required IconData icon,
    required Color color,
    bool isAlert = false,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(
          color: isAlert ? Colors.orange.shade800 : AppColors.border,
          width: 1.0,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  title.toUpperCase(),
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.5,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Icon(icon, color: color, size: 16),
            ],
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: TextStyle(
                color: isAlert ? Colors.orange.shade800 : AppColors.pitchBlack,
                fontWeight: FontWeight.w900,
                fontSize: 16,
                letterSpacing: -0.5,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // Phân tích trạng thái đơn hàng
  Widget _buildStatusBreakdown() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'PHÂN BỔ TRẠNG THÁI ĐƠN',
            style: TextStyle(
              color: AppColors.pitchBlack,
              fontWeight: FontWeight.w900,
              fontSize: 13,
              letterSpacing: 0.5,
            ),
          ),
          const SizedBox(height: 14),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _buildMiniStatusItem('CHỜ DUYỆT', _pendingCount, Colors.orange.shade800),
              _buildMiniStatusItem('ĐÃ DUYỆT', _confirmedCount, AppColors.primary),
              _buildMiniStatusItem('ĐANG ĐÁ', _checkedInCount, Colors.cyan.shade800),
              _buildMiniStatusItem('HOÀN TẤT', _completedCount, Colors.teal.shade800),
              _buildMiniStatusItem('ĐÃ HỦY', _cancelledCount, AppColors.danger),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMiniStatusItem(String label, int count, Color color) {
    return Column(
      children: [
        Container(
          width: 44,
          height: 38,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: color, width: 1.0),
          ),
          child: Center(
            child: Text(
              '$count',
              style: TextStyle(color: color, fontWeight: FontWeight.w900, fontSize: 14),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          style: const TextStyle(
            color: AppColors.textSecondary,
            fontSize: 9,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.5,
          ),
        ),
      ],
    );
  }

  // Biểu đồ Doanh thu 7 ngày gần nhất
  Widget _buildRevenueChart() {
    double maxAmount = 1;
    for (var d in _sevenDaysRevenue) {
      if ((d['amount'] as double) > maxAmount) {
        maxAmount = d['amount'] as double;
      }
    }

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(4),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'BIẾN ĐỘNG DOANH THU 7 NGÀY',
                style: TextStyle(
                  color: AppColors.pitchBlack,
                  fontWeight: FontWeight.w900,
                  fontSize: 13,
                  letterSpacing: 0.5,
                ),
              ),
              Icon(Icons.bar_chart, color: AppColors.primary, size: 20),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 136,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: _sevenDaysRevenue.map((d) {
                final amount = d['amount'] as double;
                final ratio = maxAmount > 0 ? (amount / maxAmount).clamp(0.08, 1.0) : 0.08;
                final isToday = d['date'] == DateFormat('yyyy-MM-dd').format(DateTime.now());

                return Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        if (amount > 0)
                          FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(
                              '${(amount / 1000).round()}k',
                              maxLines: 1,
                              softWrap: false,
                              style: const TextStyle(color: AppColors.textSecondary, fontSize: 9, fontWeight: FontWeight.bold),
                            ),
                          ),
                        const SizedBox(height: 4),
                        Container(
                          height: 70 * ratio,
                          decoration: BoxDecoration(
                            color: isToday ? AppColors.primary : AppColors.pitchBlack,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                        const SizedBox(height: 6),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            d['label'],
                            maxLines: 1,
                            softWrap: false,
                            style: TextStyle(
                              color: isToday ? AppColors.primary : AppColors.textSecondary,
                              fontWeight: isToday ? FontWeight.w900 : FontWeight.w600,
                              fontSize: 10,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ],
      ),
    );
  }

  // Phím tắt điều hành nhanh
  Widget _buildQuickActionHub() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'CÔNG CỤ QUẢN LÝ NHANH',
          style: TextStyle(
            color: AppColors.pitchBlack,
            fontWeight: FontWeight.w900,
            fontSize: 13,
            letterSpacing: 0.5,
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: _buildActionTile(
                title: 'DUYỆT ĐƠN',
                subtitle: '$_pendingCount đơn chờ',
                icon: Icons.rule,
                color: Colors.orange.shade800,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const AdminBookingsScreen()),
                  ).then((_) => _fetchDashboardData());
                },
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _buildActionTile(
                title: 'QUÉT QR VÉ',
                subtitle: 'Đón khách vào sân',
                icon: Icons.qr_code_scanner,
                color: AppColors.primary,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const AdminQrScannerScreen()),
                  ).then((_) => _fetchDashboardData());
                },
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: _buildActionTile(
                title: 'BẢO TRÌ SÂN',
                subtitle: 'Gạt tắt mở sân',
                icon: Icons.handyman_outlined,
                color: Colors.teal.shade800,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const AdminPitchesScreen()),
                  ).then((_) => _fetchDashboardData());
                },
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        InkWell(
          borderRadius: BorderRadius.circular(4),
          onTap: _showStaffShiftDialog,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(4),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              children: [
                const Icon(Icons.badge_outlined, color: AppColors.pitchBlack, size: 20),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'THEO DÕI CA TRỰC NHÂN VIÊN',
                        style: TextStyle(
                          color: AppColors.pitchBlack,
                          fontWeight: FontWeight.w900,
                          fontSize: 12,
                          letterSpacing: 0.5,
                        ),
                      ),
                      Text(
                        '${_staffList.length} NHÂN SỰ TRỰC BAN',
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.arrow_forward_ios, size: 12, color: AppColors.textSecondary),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildActionTile({
    required String title,
    required String subtitle,
    required IconData icon,
    required Color color,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(4),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(4),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(4),
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      color: AppColors.pitchBlack,
                      fontWeight: FontWeight.w900,
                      fontSize: 12,
                      letterSpacing: 0.5,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // Danh sách đơn chờ duyệt nhanh
  Widget _buildPendingApprovalsSection() {
    if (_pendingBookings.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(4),
          border: Border.all(color: AppColors.border),
        ),
        child: const Center(
          child: Column(
            children: [
              Icon(Icons.check_circle_outline, color: AppColors.primary, size: 36),
              SizedBox(height: 8),
              Text(
                'TẤT CẢ ĐƠN ĐẶT ĐÃ ĐƯỢC XỬ LÝ',
                style: TextStyle(
                  color: AppColors.pitchBlack,
                  fontWeight: FontWeight.w900,
                  fontSize: 13,
                  letterSpacing: 0.5,
                ),
              ),
              SizedBox(height: 2),
              Text(
                'Hiện không có đơn nào đang chờ duyệt.',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 11),
              ),
            ],
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'ĐƠN CHỜ DUYỆT CẦN XỬ LÝ NGAY',
              style: TextStyle(
                color: AppColors.pitchBlack,
                fontWeight: FontWeight.w900,
                fontSize: 13,
                letterSpacing: 0.5,
              ),
            ),
            SwissBadge(
              label: '${_pendingBookings.length} ĐƠN',
              variant: SwissBadgeVariant.live,
            ),
          ],
        ),
        const SizedBox(height: 10),
        ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: _pendingBookings.length > 5 ? 5 : _pendingBookings.length,
          itemBuilder: (ctx, idx) {
            final b = _pendingBookings[idx];
            final price = double.tryParse((b['total_price'] ?? 0).toString()) ?? 0.0;

            return Container(
              margin: const EdgeInsets.only(bottom: 10),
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
                    color: Colors.orange.shade800,
                  ),
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                'ĐƠN #${b['id']} · ${b['pitch_name'] ?? "SÂN BÓNG"}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: AppColors.pitchBlack,
                                  fontWeight: FontWeight.w900,
                                  fontSize: 13,
                                  letterSpacing: 0.4,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              _currencyFormat.format(price),
                              style: const TextStyle(
                                color: AppColors.pitchBlack,
                                fontWeight: FontWeight.w900,
                                fontSize: 13,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Khách: ${b['customer_name'] ?? "Khách"} · SĐT: ${b['customer_phone'] ?? ""}',
                          style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Ngày: ${b['booking_date']?.toString().split("T")[0]} · Giờ: ${b['start_time']} - ${b['end_time']}',
                          style: const TextStyle(
                            color: AppColors.primary,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            SwissButton(
                              text: 'TỪ CHỐI',
                              variant: SwissButtonVariant.danger,
                              size: SwissButtonSize.small,
                              onPressed: () => _handleUpdateStatus(b['id'], 'cancelled'),
                            ),
                            const SizedBox(width: 8),
                            SwissButton(
                              text: 'DUYỆT ĐƠN',
                              variant: SwissButtonVariant.primary,
                              size: SwissButtonSize.small,
                              onPressed: () => _handleUpdateStatus(b['id'], 'confirmed'),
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
      ],
    );
  }

  // Modal xem ca trực nhân viên
  void _showStaffShiftDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
        title: const Row(
          children: [
            Icon(Icons.badge_outlined, color: AppColors.pitchBlack),
            SizedBox(width: 8),
            Text(
              'CA TRỰC NHÂN VIÊN',
              style: TextStyle(
                color: AppColors.pitchBlack,
                fontSize: 14,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.5,
              ),
            ),
          ],
        ),
        content: SizedBox(
          width: double.maxFinite,
          child: _staffList.isEmpty
              ? const Text('Chưa có nhân viên nào trong danh sách.', style: TextStyle(color: AppColors.textSecondary))
              : ListView.separated(
                  shrinkWrap: true,
                  itemCount: _staffList.length,
                  separatorBuilder: (_, index) => const Divider(color: AppColors.border),
                  itemBuilder: (c, idx) {
                    final s = _staffList[idx];
                    return ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: AppColors.pitchBlack,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Icon(Icons.person, color: Colors.white, size: 16),
                      ),
                      title: Text(
                        s['full_name'] ?? s['username'],
                        style: const TextStyle(
                          color: AppColors.pitchBlack,
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      subtitle: Text('Tài khoản: ${s['username']}', style: const TextStyle(color: AppColors.textSecondary, fontSize: 11)),
                      trailing: SwissBadge(
                        label: (s['shift_assigned'] ?? 'CHƯA XẾP CA').toString().toUpperCase(),
                        variant: SwissBadgeVariant.neutral,
                      ),
                    );
                  },
                ),
        ),
        actions: [
          SwissButton(
            text: 'ĐÓNG',
            variant: SwissButtonVariant.outline,
            size: SwissButtonSize.small,
            onPressed: () => Navigator.of(ctx).pop(),
          ),
        ],
      ),
    );
  }
}
