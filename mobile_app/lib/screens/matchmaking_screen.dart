import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../core/app_colors.dart';
import '../models/match_post_model.dart';
import '../providers/auth_provider.dart';
import '../providers/pitch_provider.dart';
import '../widgets/swiss_app_bar.dart';
import '../widgets/swiss_button.dart';
import '../widgets/swiss_badge.dart';

class MatchmakingScreen extends StatefulWidget {
  final int? initialBookingId;
  final int? initialPitchId;
  final String? initialPitchName;
  final String? initialDate;
  final String? initialStartTime;
  final String? initialEndTime;

  const MatchmakingScreen({
    super.key,
    this.initialBookingId,
    this.initialPitchId,
    this.initialPitchName,
    this.initialDate,
    this.initialStartTime,
    this.initialEndTime,
  });

  @override
  State<MatchmakingScreen> createState() => _MatchmakingScreenState();
}

class _MatchmakingScreenState extends State<MatchmakingScreen> {
  final ApiClient _apiClient = ApiClient();
  List<MatchPostModel> _posts = [];
  bool _isLoading = true;
  String _selectedFilter =
      'all'; // 'all' | 'team_vs_team' | 'need_players' | 'today'

  @override
  void initState() {
    super.initState();
    _fetchMatchPosts();

    // Nếu truyền tham số từ màn hình đặt sân thành công -> mở form đăng kèo ngay
    if (widget.initialBookingId != null || widget.initialPitchName != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _showCreatePostBottomSheet(
          bookingId: widget.initialBookingId,
          pitchId: widget.initialPitchId,
          pitchName: widget.initialPitchName,
          date: widget.initialDate,
          startTime: widget.initialStartTime,
          endTime: widget.initialEndTime,
        );
      });
    }
  }

  Future<void> _fetchMatchPosts() async {
    setState(() => _isLoading = true);
    try {
      final queryParams = <String, dynamic>{};
      if (_selectedFilter == 'team_vs_team') {
        queryParams['post_type'] = 'team_vs_team';
      } else if (_selectedFilter == 'need_players') {
        queryParams['post_type'] = 'need_players';
      } else if (_selectedFilter == 'today') {
        queryParams['date'] = 'today';
      }

      final response = await _apiClient.dio.get(
        ApiEndpoints.matchmaking,
        queryParameters: queryParams,
      );

      if (response.data != null && response.data['data'] != null) {
        final List list = response.data['data'];
        setState(() {
          _posts = list
              .map((item) => MatchPostModel.fromJson(item))
              .where((post) => !_isPostExpired(post))
              .toList();
        });
      }
    } catch (e) {
      debugPrint('Lỗi tải danh sách ghép trận: $e');
    } finally {
      setState(() => _isLoading = false);
    }
  }

  /// Kiểm tra bài đăng kèo đã qua thời gian đá chưa (lớp bảo vệ client-side ST-26)
  bool _isPostExpired(MatchPostModel post) {
    if (post.status.toLowerCase() == 'expired') return true;
    final rawDate = post.matchDate.trim();
    if (rawDate.isEmpty) return false;

    final dateMatch = RegExp(r'(\d{4})-(\d{2})-(\d{2})').firstMatch(rawDate);
    if (dateMatch == null) return false;

    final year = int.tryParse(dateMatch.group(1)!);
    final month = int.tryParse(dateMatch.group(2)!);
    final day = int.tryParse(dateMatch.group(3)!);
    if (year == null || month == null || day == null) return false;

    final now = DateTime.now();
    final todayStart = DateTime(now.year, now.month, now.day);
    final postDay = DateTime(year, month, day);

    if (postDay.isBefore(todayStart)) return true;
    if (postDay.isAfter(todayStart)) return false;

    // Cùng ngày hôm nay: kiểm tra khung giờ (ưu tiên endTime, nếu không có dùng startTime)
    final timeRef = (post.endTime != null && post.endTime!.trim().isNotEmpty)
        ? post.endTime!.trim()
        : post.startTime.trim();
    if (timeRef.isEmpty) return false;

    final parts = timeRef.split(':');
    if (parts.length < 2) return false;
    final h = int.tryParse(parts[0]);
    final m = int.tryParse(parts[1]);
    if (h == null || m == null) return false;

    final cutoff = DateTime(year, month, day, h, m);
    return cutoff.isBefore(now);
  }

  // 1-Chạm: Mở cuộc gọi điện thoại
  Future<void> _makePhoneCall(String phoneNumber) async {
    final cleanPhone = phoneNumber.replaceAll(RegExp(r'\s+'), '');
    final uri = Uri.parse('tel:$cleanPhone');
    try {
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri);
      } else {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Không thể gọi đến $phoneNumber: $e')),
        );
      }
    }
  }

  // 1-Chạm: Sao chép số Zalo để tìm kiếm và kết bạn (không dẫn link ngoài)
  Future<void> _copyZaloPhone(String? zaloPhone, String contactPhone) async {
    final phoneToCopy = (zaloPhone != null && zaloPhone.trim().isNotEmpty)
        ? zaloPhone.trim()
        : contactPhone.trim();
    await Clipboard.setData(ClipboardData(text: phoneToCopy));
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('✅ Đã sao chép số Zalo: $phoneToCopy'),
          backgroundColor: const Color(0xFF0068FF),
          behavior: SnackBarBehavior.floating,
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  // Đóng kèo (Đã tìm thấy đối)
  Future<void> _closeMatchPost(int postId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Xác nhận đóng kèo'),
        content: const Text(
          'Bạn đã tìm thấy đối thủ hoặc đủ người cho trận này? Bài đăng sẽ chuyển sang màu xám "Đã tìm thấy đối".',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Hủy'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Đồng ý đóng',
              style: TextStyle(color: Colors.white),
            ),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      try {
        final res = await _apiClient.dio.patch(
          ApiEndpoints.closeMatchmaking(postId),
        );
        if (res.data != null && res.data['success'] == true) {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Đã đóng kèo thành công!')),
            );
          }
          _fetchMatchPosts();
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(
            context,
          ).showSnackBar(SnackBar(content: Text('Lỗi khi đóng bài đăng: $e')));
        }
      }
    }
  }

  // Xóa bài đăng
  // Xóa bài đăng
  Future<void> _deleteMatchPost(int postId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Xác nhận xóa bài'),
        content: const Text(
          'Bạn có chắc chắn muốn xóa bài đăng ghép trận này không?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Hủy'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
            ), // Đã sửa từ AppColors.error thành Colors.red
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Xóa ngay',
              style: TextStyle(color: Colors.white),
            ),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      try {
        final res = await _apiClient.dio.delete(
          ApiEndpoints.deleteMatchmaking(postId),
        );
        if (res.data != null && res.data['success'] == true) {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Đã xóa bài đăng thành công!')),
            );
          }
          _fetchMatchPosts();
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context)
              .showSnackBar(SnackBar(content: Text('Lỗi khi xóa bài: $e')));
        }
      }
    }
  }

  // BottomSheet tạo bài đăng mới
  void _showCreatePostBottomSheet({
    int? bookingId,
    int? pitchId,
    String? pitchName,
    String? date,
    String? startTime,
    String? endTime,
  }) {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    if (!authProvider.isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vui lòng đăng nhập để đăng kèo tìm đối!'),
        ),
      );
      return;
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _CreatePostSheet(
        bookingId: bookingId,
        pitchId: pitchId,
        pitchName: pitchName,
        date: date,
        startTime: startTime,
        endTime: endTime,
        onSuccess: () {
          Navigator.pop(ctx);
          _fetchMatchPosts();
        },
      ),
    );
  }

  // ST-41: Tăng / giảm số lượng cần tuyển
  Future<void> _adjustMatchSlots(int postId, int newSlots) async {
    try {
      final res = await _apiClient.dio.patch(
        ApiEndpoints.updateMatchSlots(postId),
        data: {'slots_needed': newSlots},
      );
      if (mounted && res.data is Map && res.data['success'] == true) {
        _fetchMatchPosts();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Không thể cập nhật số lượng: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  // ST-41: Tham gia kèo / tuyển quân (lưu thông tin vào bài đăng)
  Future<void> _joinMatchPost(MatchPostModel post) async {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    if (!authProvider.isAuthenticated || authProvider.user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng đăng nhập để tham gia kèo!')),
      );
      return;
    }
    final noteCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(post.isTeamVsTeam ? '🤝 Nhận Kèo Giao Lưu' : '🤝 Tham Gia Tuyển Quân',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Thông tin của bạn (${authProvider.user!.fullName} - ${authProvider.user!.phone}) sẽ được lưu vào bài đăng.',
                style: const TextStyle(fontSize: 12.5, color: AppColors.textSecondary)),
            if (post.safeDepositAmount > 0) ...[
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: Text(
                  '💰 Kèo yêu cầu cọc: ${NumberFormat.currency(locale: 'vi_VN', symbol: 'đ', decimalDigits: 0).format(post.safeDepositAmount)}${post.depositInfo != null && post.depositInfo!.isNotEmpty ? '\nSTK: ${post.depositInfo}' : ''}',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF92400E)),
                ),
              ),
            ],
            const SizedBox(height: 10),
            TextField(
              controller: noteCtrl,
              decoration: const InputDecoration(
                labelText: 'Ghi chú (vị trí đá / tên đội...)',
                border: OutlineInputBorder(),
                isDense: true,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Hủy')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Xác nhận tham gia'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      final res = await _apiClient.dio.post(
        ApiEndpoints.joinMatchmaking(post.id),
        data: {
          'participant_name': authProvider.user!.fullName,
          'participant_phone': authProvider.user!.phone,
          'note': noteCtrl.text.trim(),
        },
      );
      if (mounted && res.data is Map && res.data['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${res.data['message'] ?? 'Tham gia thành công!'}'), backgroundColor: AppColors.primary),
        );
        _fetchMatchPosts();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Không thể tham gia: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  // ST-41: Hủy tham gia (trừ điểm uy tín)
  Future<void> _leaveMatchPost(MatchPostModel post) async {
    final penalty = post.isTeamVsTeam ? 15 : 5;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hủy Tham Gia Kèo?', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
        content: Text('Hủy tham gia kèo này sẽ bị trừ -$penalty điểm uy tín. Bạn chắc chắn muốn hủy?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Ở lại kèo')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text('Hủy (-$penalty uy tín)'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      final res = await _apiClient.dio.post(ApiEndpoints.leaveMatchmaking(post.id));
      if (mounted && res.data is Map && res.data['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${res.data['message'] ?? 'Đã hủy tham gia.'}'), backgroundColor: Colors.orange),
        );
        _fetchMatchPosts();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Lỗi hủy tham gia: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  // ST-41: Cập nhật trạng thái cọc
  Future<void> _updateParticipantDeposit(int postId, int participantId, String depositStatus) async {
    try {
      final res = await _apiClient.dio.patch(
        ApiEndpoints.updateParticipantDeposit(postId, participantId),
        data: {'deposit_status': depositStatus},
      );
      if (mounted && res.data is Map && res.data['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${res.data['message'] ?? 'Đã cập nhật cọc!'}'), backgroundColor: AppColors.primary),
        );
        _fetchMatchPosts();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Lỗi cập nhật cọc: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  // ST-41: Chủ bài đánh giá Hoàn thành (+2đ) / Bùng kèo (-10đ / -25đ)
  Future<void> _updateParticipantStatus(MatchPostModel post, Map<String, dynamic> pt, String status) async {
    final pid = int.tryParse('${pt['id']}');
    if (pid == null) return;
    final penalty = post.isTeamVsTeam ? 25 : 10;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(status == 'completed' ? 'Xác nhận đá xong?' : 'Báo bùng kèo?',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
        content: Text(status == 'completed'
            ? 'Xác nhận ${pt['participant_name']} đã tham gia đúng hẹn (+2 điểm uy tín)?'
            : 'Báo ${pt['participant_name']} bùng kèo (-$penalty điểm uy tín)?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Hủy')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: status == 'completed' ? AppColors.primary : Colors.red,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(status == 'completed' ? 'Xác nhận (+2đ)' : 'Báo bùng (-$penalty đ)'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      final res = await _apiClient.dio.patch(
        ApiEndpoints.updateParticipantStatus(post.id, pid),
        data: {'status': status},
      );
      if (mounted && res.data is Map && res.data['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${res.data['message'] ?? 'Đã cập nhật!'}'), backgroundColor: status == 'completed' ? AppColors.primary : Colors.orange),
        );
        _fetchMatchPosts();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Lỗi cập nhật trạng thái: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  // Format ngày hiển thị tiếng Việt
  Future<void> _openGoogleMaps(String rawUrl) async {
    var cleaned = rawUrl.trim();
    if (cleaned.isEmpty) return;
    if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
      cleaned = 'https://$cleaned';
    }
    final uri = Uri.tryParse(cleaned);
    if (uri == null) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đường link Google Maps không hợp lệ.')),
        );
      }
      return;
    }

    try {
      final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!launched) {
        final fallback = await launchUrl(uri, mode: LaunchMode.platformDefault);
        if (!fallback && mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Không thể mở ứng dụng bản đồ hoặc trình duyệt.')),
          );
        }
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Không thể mở đường link Google Maps này.')),
        );
      }
    }
  }

  String _formatDate(String dateStr) {
    final trimmed = dateStr.trim();
    if (trimmed.isEmpty || trimmed.toLowerCase() == 'null') return '';
    try {
      final date = DateTime.parse(trimmed);
      return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
    } catch (_) {
      final match = RegExp(r'^(\d{4})-(\d{2})-(\d{2})').firstMatch(trimmed);
      if (match != null) {
        return '${match.group(3)}/${match.group(2)}/${match.group(1)}';
      }
      return '';
    }
  }

  String _formatTimeRange(String startTime, String? endTime) {
    final start = startTime.trim();
    if (start.isEmpty || start.toLowerCase() == 'null') return '';
    final cleanStart = start.length >= 5 ? start.substring(0, 5) : start;
    final end = (endTime ?? '').trim();
    if (end.isNotEmpty && end.toLowerCase() != 'null') {
      final cleanEnd = end.length >= 5 ? end.substring(0, 5) : end;
      return '$cleanStart - $cleanEnd';
    }
    return cleanStart;
  }

  String _normalizeText(String? raw) {
    if (raw == null) return '';
    final collapsed = raw.trim().replaceAll(RegExp(r'\s+'), ' ');
    if (collapsed.isEmpty) return '';
    return collapsed[0].toUpperCase() + collapsed.substring(1);
  }

  String _buildCleanTitle(MatchPostModel post) {
    final rawTitle = _normalizeText(post.title);
    final cleanPitch = _normalizeText(post.pitchName);
    if (rawTitle.isEmpty) {
      return post.isTeamVsTeam ? 'Tìm đối thủ giao hữu' : 'Tuyển quân đá ghép';
    }

    // Tách theo dấu phân cách (-, |, •) và loại bỏ các phân đoạn trùng lặp
    final parts = rawTitle
        .split(RegExp(r'\s*[-|•—]\s*'))
        .map((p) => p.trim())
        .where((p) => p.isNotEmpty)
        .toList();

    final seen = <String>{};
    final uniqueParts = <String>[];
    for (final p in parts) {
      final key = p.toLowerCase();
      if (!seen.contains(key)) {
        seen.add(key);
        uniqueParts.add(p);
      }
    }

    // Loại bỏ phần tên sân bị lặp thừa ở cuối tiêu đề (vì tên sân đã hiển thị ở dòng địa điểm ngay dưới)
    if (uniqueParts.length > 1 && cleanPitch.isNotEmpty) {
      uniqueParts.removeWhere((p) => p.toLowerCase() == cleanPitch.toLowerCase());
    }

    final joined = uniqueParts.isNotEmpty ? uniqueParts.join(' - ') : rawTitle;
    return _normalizeText(joined);
  }

  // Màu sắc theo trình độ (Xanh: Vui vẻ, Xanh dương: Trung bình, Vàng: Khá, Đỏ: Phủi/Gắt)
  Color _getSkillColor(String level) {
    switch (level) {
      case 'vui_ve':
        return const Color(0xFF10B981); // Xanh lá
      case 'trung_binh':
        return const Color(0xFF2563EB); // Xanh dương
      case 'kha':
        return const Color(0xFFF59E0B); // Vàng/Cam
      case 'ban_chuyen':
        return const Color(0xFFEF4444); // Đỏ
      default:
        return AppColors.textSecondary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final currentUserId = authProvider.user?.id;
    final isStaffOrAdmin =
        authProvider.user?.role == 'admin' ||
        authProvider.user?.role == 'staff';

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'SÀN GHÉP KÈO SÂN CỎ',
        subtitle: 'KẾT NỐI ĐỐI THỦ & GIAO HỮU THỂ THAO',
        showLiveIndicator: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.primary, size: 20),
            onPressed: _fetchMatchPosts,
            tooltip: 'Làm mới',
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showCreatePostBottomSheet(),
        backgroundColor: AppColors.primary,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
        icon: const Icon(Icons.add, color: Colors.white, size: 18),
        label: const Text(
          '+ Đăng Kèo Mới',
          style: TextStyle(fontWeight: FontWeight.w800, color: Colors.white, fontSize: 13),
        ),
      ),
      body: Column(
        children: [
          // Thanh lọc nhanh Thụy Sĩ phẳng
          Container(
            padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
            decoration: const BoxDecoration(
              color: AppColors.canvas,
              border: Border(bottom: BorderSide(color: AppColors.border, width: 1.0)),
            ),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _buildFilterChip('all', 'TẤT CẢ KÈO'),
                  const SizedBox(width: 8),
                  _buildFilterChip('team_vs_team', '⚽ TÌM ĐỐI THỦ'),
                  const SizedBox(width: 8),
                  _buildFilterChip('need_players', '🏃 TUYỂN QUÂN'),
                  const SizedBox(width: 8),
                  _buildFilterChip('today', '⚡ HÔM NAY'),
                ],
              ),
            ),
          ),

          // Danh sách bài đăng
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _posts.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(32.0),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(
                            Icons.sports_soccer,
                            size: 64,
                            color: AppColors.textMuted,
                          ),
                          const SizedBox(height: 12),
                          const Text(
                            'Chưa có kèo nào phù hợp',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Hãy đăng tin để tìm đối thủ hoặc tuyển quân cho ca đá của bạn!',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: AppColors.textSecondary,
                              fontSize: 13,
                            ),
                          ),
                          const SizedBox(height: 16),
                          ElevatedButton.icon(
                            onPressed: () => _showCreatePostBottomSheet(),
                            icon: const Icon(
                              Icons.add,
                              color: Colors.white,
                              size: 18,
                            ),
                            label: const Text(
                              'Đăng Kèo Ngay',
                              style: TextStyle(color: Colors.white),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: _fetchMatchPosts,
                    child: ListView.builder(
                      padding: const EdgeInsets.fromLTRB(12, 12, 12, 80),
                      itemCount: _posts.length,
                      itemBuilder: (ctx, idx) {
                        final post = _posts[idx];
                        final isOwner =
                            (currentUserId != null &&
                                post.customerId == currentUserId) ||
                            isStaffOrAdmin;
                        final skillColor = _getSkillColor(post.skillLevel);

                        return Container(
                          margin: const EdgeInsets.only(bottom: 14),
                          decoration: BoxDecoration(
                            color: post.isOpen ? AppColors.canvas : const Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.circular(4),
                            border: Border.all(
                              color: post.isOpen ? AppColors.border : const Color(0xFFE2E8F0),
                              width: 1.0,
                            ),
                            boxShadow: const [
                              BoxShadow(
                                color: Color(0x060F172A),
                                offset: Offset(0, 1),
                                blurRadius: 3,
                              ),
                            ],
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // ── TOP HAIRLINE BAND ────
                              Container(
                                height: 3.0,
                                decoration: BoxDecoration(
                                  color: post.isOpen ? AppColors.primary : AppColors.border,
                                  borderRadius: const BorderRadius.vertical(top: Radius.circular(3)),
                                ),
                              ),
                              Padding(
                                padding: const EdgeInsets.all(14.0),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                // Header: Loại kèo & Trạng thái
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Row(
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 8,
                                            vertical: 4,
                                          ),
                                          decoration: BoxDecoration(
                                            color: post.isTeamVsTeam
                                                ? const Color(0xFFDBEAFE)
                                                : const Color(0xFFFEF3C7),
                                            borderRadius: BorderRadius.circular(
                                              6,
                                            ),
                                          ),
                                          child: Text(
                                            post.isTeamVsTeam
                                                ? '⚽ Đội vs Đội'
                                                : '🏃 Tuyển Quân',
                                            style: TextStyle(
                                              fontSize: 11,
                                              fontWeight: FontWeight.bold,
                                              color: post.isTeamVsTeam
                                                  ? const Color(0xFF1E40AF)
                                                  : const Color(0xFF92400E),
                                            ),
                                          ),
                                        ),
                                        if (post.bookingId != null) ...[
                                          const SizedBox(width: 6),
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 6,
                                              vertical: 3,
                                            ),
                                            decoration: BoxDecoration(
                                              color: const Color(0xFFECFDF5),
                                              borderRadius:
                                                  BorderRadius.circular(6),
                                              border: Border.all(
                                                color: const Color(0xFFA7F3D0),
                                              ),
                                            ),
                                            child: const Text(
                                              '✓ Sân Đã Đặt',
                                              style: TextStyle(
                                                fontSize: 10,
                                                fontWeight: FontWeight.bold,
                                                color: Color(0xFF065F46),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                    // Badge trạng thái
                                    if (post.isMatched)
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: Colors.grey.shade200,
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                        ),
                                        child: const Text(
                                          '🔒 Đã Tìm Thấy Đối',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.bold,
                                            color: Colors.grey,
                                          ),
                                        ),
                                      )
                                    else if (post.isExpired)
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: Colors.red.shade50,
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                        ),
                                        child: Text(
                                          '⏳ Hết Hạn',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.bold,
                                            color: Colors.red.shade700,
                                          ),
                                        ),
                                      )
                                    else
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFDCFCE7),
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                        ),
                                        child: const Text(
                                          '🟢 Đang Tìm',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.bold,
                                            color: Color(0xFF166534),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),

                                const SizedBox(height: 10),

                                // Tiêu đề (đã loại bỏ trùng lặp & chuẩn hóa định dạng)
                                Text(
                                  _buildCleanTitle(post),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 16,
                                    height: 1.3,
                                    fontWeight: FontWeight.bold,
                                    color: post.isOpen
                                        ? AppColors.textPrimary
                                        : AppColors.textMuted,
                                  ),
                                ),

                                const SizedBox(height: 8),

                                // Khung thông tin sân & ngày giờ
                                Builder(
                                  builder: (_) {
                                    final formattedDate = _formatDate(post.matchDate);
                                    final formattedTime = _formatTimeRange(post.startTime, post.endTime);
                                    final hasDate = formattedDate.isNotEmpty;
                                    final hasTime = formattedTime.isNotEmpty;
                                    final displayPitch = _normalizeText(
                                      (post.pitchAddress != null && post.pitchAddress!.trim().isNotEmpty)
                                          ? post.pitchAddress!
                                          : post.pitchName,
                                    );
                                    final mapsUrl = (post.googleMapsUrl != null && post.googleMapsUrl!.trim().isNotEmpty)
                                        ? post.googleMapsUrl!.trim()
                                        : (post.latitude != null && post.longitude != null
                                            ? 'https://www.google.com/maps?q=${post.latitude},${post.longitude}'
                                            : '');

                                    return Container(
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        color: AppColors.background,
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              const Icon(
                                                Icons.location_on,
                                                size: 16,
                                                color: AppColors.primary,
                                              ),
                                              const SizedBox(width: 6),
                                              Expanded(
                                                child: Text(
                                                  displayPitch.isNotEmpty ? displayPitch : 'Sân bóng',
                                                  style: const TextStyle(
                                                    fontSize: 13,
                                                    fontWeight: FontWeight.w600,
                                                    color: AppColors.textPrimary,
                                                  ),
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                ),
                                              ),
                                              if (post.pitchType != null && post.pitchType!.trim().isNotEmpty) ...[
                                                const SizedBox(width: 6),
                                                Container(
                                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                  decoration: BoxDecoration(
                                                    color: const Color(0xFFECFDF5),
                                                    borderRadius: BorderRadius.circular(4),
                                                    border: Border.all(color: const Color(0xFFA7F3D0)),
                                                  ),
                                                  child: Text(
                                                    post.pitchType!.trim(),
                                                    style: const TextStyle(
                                                      fontSize: 10,
                                                      fontWeight: FontWeight.bold,
                                                      color: AppColors.primaryDark,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ],
                                          ),
                                          if (mapsUrl.isNotEmpty) ...[
                                            const SizedBox(height: 4),
                                            InkWell(
                                              onTap: () => _openGoogleMaps(mapsUrl),
                                              borderRadius: BorderRadius.circular(4),
                                              child: const Padding(
                                                padding: EdgeInsets.symmetric(vertical: 4, horizontal: 2),
                                                child: Row(
                                                  mainAxisSize: MainAxisSize.min,
                                                  children: [
                                                    Icon(Icons.map_outlined, size: 14, color: AppColors.primary),
                                                    SizedBox(width: 4),
                                                    Text(
                                                      'Mở Google Maps →',
                                                      style: TextStyle(
                                                        fontSize: 12,
                                                        fontWeight: FontWeight.bold,
                                                        color: AppColors.primary,
                                                        decoration: TextDecoration.underline,
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            ),
                                          ],
                                          if (hasDate || hasTime) ...[
                                            const SizedBox(height: 6),
                                            Row(
                                              children: [
                                                if (hasDate) ...[
                                                  const Icon(
                                                    Icons.calendar_today,
                                                    size: 14,
                                                    color: AppColors.textSecondary,
                                                  ),
                                                  const SizedBox(width: 6),
                                                  Text(
                                                    formattedDate,
                                                    style: const TextStyle(
                                                      fontSize: 12,
                                                      fontWeight: FontWeight.w600,
                                                      color: AppColors.textSecondary,
                                                    ),
                                                  ),
                                                ],
                                                if (hasDate && hasTime)
                                                  const SizedBox(width: 14),
                                                if (hasTime) ...[
                                                  const Icon(
                                                    Icons.access_time,
                                                    size: 14,
                                                    color: AppColors.primary,
                                                  ),
                                                  const SizedBox(width: 4),
                                                  Text(
                                                    formattedTime,
                                                    style: const TextStyle(
                                                      fontSize: 12,
                                                      fontWeight: FontWeight.bold,
                                                      color: AppColors.primary,
                                                    ),
                                                  ),
                                                ],
                                              ],
                                            ),
                                          ],
                                        ],
                                      ),
                                    );
                                  },
                                ),

                                const SizedBox(height: 10),

                                // Huy hiệu trình độ & Chia tiền
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 6,
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 3,
                                      ),
                                      decoration: BoxDecoration(
                                        color: skillColor.withValues(
                                          alpha: 0.12,
                                        ),
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: skillColor.withValues(
                                            alpha: 0.4,
                                          ),
                                        ),
                                      ),
                                      child: Text(
                                        '🏅 ${post.skillLevelLabel}',
                                        style: TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                          color: skillColor,
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 3,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.grey.shade100,
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: Colors.grey.shade300,
                                        ),
                                      ),
                                      child: Text(
                                        '💰 ${post.priceShareLabel}',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                          color: AppColors.textSecondary,
                                        ),
                                      ),
                                    ),
                                    if (post.positionsNeeded != null &&
                                        post.positionsNeeded!.isNotEmpty)
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: Colors.purple.shade50,
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                          border: Border.all(
                                            color: Colors.purple.shade200,
                                          ),
                                        ),
                                        child: Text(
                                          '🎯 ${post.positionsNeeded}',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w600,
                                            color: Colors.purple.shade700,
                                          ),
                                        ),
                                      ),
                                  ],
                                ),

                                // Lời nhắn nếu có
                                if (post.description != null &&
                                    post.description!.trim().isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  Text(
                                    '"${_normalizeText(post.description)}"',
                                    maxLines: 3,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      height: 1.35,
                                      fontStyle: FontStyle.italic,
                                      color: AppColors.textSecondary,
                                    ),
                                  ),
                                ],

                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '👤 Người đăng: ${post.contactName}',
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: post.safeAuthorReputation >= 80
                                            ? const Color(0xFFECFDF5)
                                            : post.safeAuthorReputation >= 50
                                                ? const Color(0xFFFFFBEB)
                                                : const Color(0xFFFEF2F2),
                                        borderRadius: BorderRadius.circular(10),
                                        border: Border.all(
                                          color: post.safeAuthorReputation >= 80
                                              ? const Color(0xFFA7F3D0)
                                              : post.safeAuthorReputation >= 50
                                                  ? const Color(0xFFFDE68A)
                                                  : const Color(0xFFFECACA),
                                        ),
                                      ),
                                      child: Text(
                                        '⭐ ${post.safeAuthorReputation}/100',
                                        style: TextStyle(
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w800,
                                          color: post.safeAuthorReputation >= 80
                                              ? const Color(0xFF047857)
                                              : post.safeAuthorReputation >= 50
                                                  ? const Color(0xFFB45309)
                                                  : const Color(0xFFB91C1C),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),

                                // ST-41: Khối số lượng tuyển, cọc tiền & danh sách người tham gia
                                const SizedBox(height: 8),
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: AppColors.canvas,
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
                                              post.isTeamVsTeam
                                                  ? '👥 Nhận kèo: ${post.safeSlotsFilled}/${post.safeSlotsNeeded} đội'
                                                  : '👥 Tuyển quân: ${post.safeSlotsFilled}/${post.safeSlotsNeeded} người',
                                              style: TextStyle(
                                                fontSize: 12,
                                                fontWeight: FontWeight.w800,
                                                color: post.safeSlotsFilled >= post.safeSlotsNeeded
                                                    ? AppColors.primary
                                                    : AppColors.pitchBlack,
                                              ),
                                            ),
                                          ),
                                          if (isOwner && !post.isTeamVsTeam && !post.isExpired) ...[
                                            InkWell(
                                              onTap: post.safeSlotsNeeded > (post.safeSlotsFilled > 0 ? post.safeSlotsFilled : 1)
                                                  ? () => _adjustMatchSlots(post.id, post.safeSlotsNeeded - 1)
                                                  : null,
                                              child: Container(
                                                width: 24,
                                                height: 24,
                                                alignment: Alignment.center,
                                                decoration: BoxDecoration(
                                                  color: Colors.white,
                                                  borderRadius: BorderRadius.circular(4),
                                                  border: Border.all(color: AppColors.border),
                                                ),
                                                child: const Text('−', style: TextStyle(fontWeight: FontWeight.w900)),
                                              ),
                                            ),
                                            Padding(
                                              padding: const EdgeInsets.symmetric(horizontal: 6),
                                              child: Text('${post.safeSlotsNeeded}',
                                                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                                            ),
                                            InkWell(
                                              onTap: post.safeSlotsNeeded < 22
                                                  ? () => _adjustMatchSlots(post.id, post.safeSlotsNeeded + 1)
                                                  : null,
                                              child: Container(
                                                width: 24,
                                                height: 24,
                                                alignment: Alignment.center,
                                                decoration: BoxDecoration(
                                                  color: const Color(0xFFECFDF5),
                                                  borderRadius: BorderRadius.circular(4),
                                                  border: Border.all(color: AppColors.primary),
                                                ),
                                                child: const Text('+', style: TextStyle(fontWeight: FontWeight.w900, color: AppColors.primaryDark)),
                                              ),
                                            ),
                                          ],
                                        ],
                                      ),
                                      if (post.safeDepositAmount > 0) ...[
                                        const SizedBox(height: 6),
                                        Container(
                                          width: double.infinity,
                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFFFFFBEB),
                                            borderRadius: BorderRadius.circular(4),
                                            border: Border.all(color: const Color(0xFFFDE68A)),
                                          ),
                                          child: Text(
                                            '💰 Cọc: ${NumberFormat.currency(locale: 'vi_VN', symbol: 'đ', decimalDigits: 0).format(post.safeDepositAmount)}${post.depositInfo != null && post.depositInfo!.isNotEmpty ? ' • ${post.depositInfo}' : ''}',
                                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF92400E)),
                                          ),
                                        ),
                                      ],
                                      if (post.safeParticipants.isNotEmpty) ...[
                                        const SizedBox(height: 8),
                                        ...post.safeParticipants.map((pt) {
                                          final isMe = currentUser != null && '${pt['customer_id']}' == '${currentUser.id}';
                                          final ptId = int.tryParse('${pt['id']}') ?? 0;
                                          final ptRep = int.tryParse('${pt['reputation_score'] ?? 100}') ?? 100;
                                          final depStatus = '${pt['deposit_status'] ?? 'none'}';
                                          final ptStatus = '${pt['status'] ?? 'joined'}';
                                          return Container(
                                            margin: const EdgeInsets.only(bottom: 5),
                                            padding: const EdgeInsets.all(7),
                                            decoration: BoxDecoration(
                                              color: Colors.white,
                                              borderRadius: BorderRadius.circular(4),
                                              border: Border.all(color: AppColors.border),
                                            ),
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Row(
                                                  children: [
                                                    Expanded(
                                                      child: Text(
                                                        '${pt['participant_name']} (${pt['participant_phone']}) • ⭐$ptRep',
                                                        maxLines: 1,
                                                        overflow: TextOverflow.ellipsis,
                                                        style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
                                                      ),
                                                    ),
                                                    if (post.safeDepositAmount > 0)
                                                      Text(
                                                        depStatus == 'confirmed'
                                                            ? '✓ Đã cọc'
                                                            : depStatus == 'submitted'
                                                                ? '⏳ Chờ duyệt'
                                                                : 'Chưa cọc',
                                                        style: TextStyle(
                                                          fontSize: 10,
                                                          fontWeight: FontWeight.w800,
                                                          color: depStatus == 'confirmed'
                                                              ? AppColors.primary
                                                              : depStatus == 'submitted'
                                                                  ? Colors.blue
                                                                  : Colors.red,
                                                        ),
                                                      ),
                                                  ],
                                                ),
                                                if (pt['note'] != null && '${pt['note']}'.trim().isNotEmpty)
                                                  Text('Ghi chú: ${pt['note']}',
                                                      style: const TextStyle(fontSize: 10.5, color: AppColors.textSecondary)),
                                                const SizedBox(height: 4),
                                                Wrap(
                                                  spacing: 6,
                                                  runSpacing: 4,
                                                  children: [
                                                    if (isMe && post.safeDepositAmount > 0 && depStatus == 'pending' && ptStatus == 'joined')
                                                      InkWell(
                                                        onTap: () => _updateParticipantDeposit(post.id, ptId, 'submitted'),
                                                        child: Container(
                                                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                                                          decoration: BoxDecoration(color: Colors.blue, borderRadius: BorderRadius.circular(4)),
                                                          child: const Text('📤 Đã chuyển cọc', style: TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w700)),
                                                        ),
                                                      ),
                                                    if (isOwner && post.safeDepositAmount > 0 && depStatus != 'confirmed' && ptStatus == 'joined')
                                                      InkWell(
                                                        onTap: () => _updateParticipantDeposit(post.id, ptId, 'confirmed'),
                                                        child: Container(
                                                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                                                          decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(4)),
                                                          child: const Text('✓ Xác nhận cọc', style: TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w700)),
                                                        ),
                                                      ),
                                                    if (isOwner && ptStatus == 'joined') ...[
                                                      InkWell(
                                                        onTap: () => _updateParticipantStatus(post, pt, 'completed'),
                                                        child: Container(
                                                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                                                          decoration: BoxDecoration(
                                                            color: const Color(0xFFECFDF5),
                                                            border: Border.all(color: AppColors.primary),
                                                            borderRadius: BorderRadius.circular(4),
                                                          ),
                                                          child: const Text('✓ Đá xong (+2đ)', style: TextStyle(fontSize: 10, color: AppColors.primaryDark, fontWeight: FontWeight.w700)),
                                                        ),
                                                      ),
                                                      InkWell(
                                                        onTap: () => _updateParticipantStatus(post, pt, 'no_show'),
                                                        child: Container(
                                                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                                                          decoration: BoxDecoration(
                                                            color: const Color(0xFFFEF2F2),
                                                            border: Border.all(color: Colors.red.shade300),
                                                            borderRadius: BorderRadius.circular(4),
                                                          ),
                                                          child: Text('🚫 Bùng kèo', style: TextStyle(fontSize: 10, color: Colors.red.shade700, fontWeight: FontWeight.w700)),
                                                        ),
                                                      ),
                                                    ],
                                                  ],
                                                ),
                                              ],
                                            ),
                                          );
                                        }),
                                      ],
                                    ],
                                  ),
                                ),

                                // Nút Tham Gia / Hủy Tham Gia cho người chơi (ST-41)
                                if (!isOwner && !post.isExpired) ...[
                                  const SizedBox(height: 8),
                                  Builder(builder: (_) {
                                    final myJoined = currentUser != null &&
                                        post.safeParticipants.any((p) =>
                                            '${p['customer_id']}' == '${currentUser.id}' && '${p['status']}' == 'joined');
                                    if (myJoined) {
                                      return SizedBox(
                                        width: double.infinity,
                                        child: OutlinedButton(
                                          onPressed: () => _leaveMatchPost(post),
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: Colors.red,
                                            side: const BorderSide(color: Colors.red),
                                            padding: const EdgeInsets.symmetric(vertical: 8),
                                          ),
                                          child: Text(
                                            '✕ Hủy Tham Gia (Trừ ${post.isTeamVsTeam ? "-15" : "-5"} uy tín)',
                                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                          ),
                                        ),
                                      );
                                    }
                                    if (post.isOpen) {
                                      return SizedBox(
                                        width: double.infinity,
                                        child: SwissButton(
                                          text: post.isTeamVsTeam ? '🤝 Nhận Kèo Giao Lưu' : '🤝 Tham Gia Tuyển Quân',
                                          onPressed: () => _joinMatchPost(post),
                                          variant: SwissButtonVariant.primary,
                                          height: 38,
                                          fontSize: 12.5,
                                        ),
                                      );
                                    }
                                    return const SizedBox.shrink();
                                  }),
                                ],

                                const Divider(height: 18),

                                // Cụm nút 1-Chạm: Gọi điện & Zalo
                                Row(
                                  children: [
                                    // Nút Gọi
                                    Expanded(
                                      child: SwissButton(
                                        text: 'Gọi Điện',
                                        icon: const Icon(Icons.call, size: 14, color: Colors.white),
                                        onPressed: () => _makePhoneCall(post.contactPhone),
                                        variant: SwissButtonVariant.primary,
                                        height: 38,
                                        fontSize: 12,
                                      ),
                                    ),
                                    const SizedBox(width: 8),

                                    // Nút Copy Số Zalo
                                    Expanded(
                                      child: SwissButton(
                                        text: 'copy Zalo',
                                        icon: const Icon(Icons.chat_bubble_outline, size: 14, color: AppColors.pitchBlack),
                                        onPressed: () => _copyZaloPhone(
                                          post.zaloLink,
                                          post.contactPhone,
                                        ),
                                        variant: SwissButtonVariant.outline,
                                        height: 38,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),

                                // Tùy chọn quản lý cho chủ bài đăng
                                if (isOwner) ...[
                                  const SizedBox(height: 8),
                                  Row(
                                    children: [
                                      if (post.isOpen)
                                        Expanded(
                                          child: OutlinedButton(
                                            onPressed: () =>
                                                _closeMatchPost(post.id),
                                            style: OutlinedButton.styleFrom(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                    vertical: 6,
                                                  ),
                                              shape: RoundedRectangleBorder(
                                                borderRadius:
                                                    BorderRadius.circular(8),
                                              ),
                                            ),
                                            child: const Text(
                                              '🔒 Đã Tìm Thấy Đối',
                                              style: TextStyle(fontSize: 12),
                                            ),
                                          ),
                                        ),
                                      if (post.isOpen) const SizedBox(width: 8),
                                      OutlinedButton(
                                        onPressed: () =>
                                            _deleteMatchPost(post.id),
                                        style: OutlinedButton.styleFrom(
                                          foregroundColor: Colors.red, // Đã đổi từ AppColors.error thành Colors.red
                                          side: const BorderSide(
                                            color: Colors.red,
                                          ), // Đã đổi từ AppColors.error thành Colors.red
                                          padding: const EdgeInsets.symmetric(
                                            vertical: 6,
                                            horizontal: 12,
                                          ),
                                          shape: RoundedRectangleBorder(
                                            borderRadius: BorderRadius.circular(
                                              8,
                                            ),
                                          ),
                                        ),
                                        child: const Icon(
                                          Icons.delete_outline,
                                          size: 18,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                    ),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip(String value, String label) {
    final isSelected = _selectedFilter == value;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(4),
        onTap: () {
          setState(() => _selectedFilter = value);
          _fetchMatchPosts();
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            color: isSelected ? AppColors.primary : AppColors.surface,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(
              color: isSelected ? AppColors.primaryDark : AppColors.border,
              width: 1.0,
            ),
          ),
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
    );
  }
}

// BottomSheet Đăng Kèo Mới
class _CreatePostSheet extends StatefulWidget {
  final int? bookingId;
  final int? pitchId;
  final String? pitchName;
  final String? date;
  final String? startTime;
  final String? endTime;
  final VoidCallback onSuccess;

  const _CreatePostSheet({
    this.bookingId,
    this.pitchId,
    this.pitchName,
    this.date,
    this.startTime,
    this.endTime,
    required this.onSuccess,
  });

  @override
  State<_CreatePostSheet> createState() => _CreatePostSheetState();
}

class _CreatePostSheetState extends State<_CreatePostSheet> {
  final _formKey = GlobalKey<FormState>();
  final ApiClient _apiClient = ApiClient();

  String _postType = 'team_vs_team';
  String _pitchType = 'Sân 5';
  String _priceShareType = '50_50';
  String _skillLevel = 'vui_ve';
  int _slotsNeeded = 3;

  late TextEditingController _pitchNameCtrl;
  late TextEditingController _googleMapsCtrl;
  late TextEditingController _dateCtrl;
  late TextEditingController _startTimeCtrl;
  late TextEditingController _endTimeCtrl;
  late TextEditingController _contactNameCtrl;
  late TextEditingController _contactPhoneCtrl;
  late TextEditingController _zaloCtrl;
  late TextEditingController _positionsCtrl;
  late TextEditingController _descCtrl;
  late TextEditingController _depositAmountCtrl;
  late TextEditingController _depositInfoCtrl;

  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final user = authProvider.user;

    _pitchNameCtrl = TextEditingController(text: widget.pitchName ?? '');
    _googleMapsCtrl = TextEditingController();
    _dateCtrl = TextEditingController(
      text: widget.date ?? DateFormat('yyyy-MM-dd').format(DateTime.now()),
    );
    _startTimeCtrl = TextEditingController(
      text: widget.startTime?.substring(0, 5) ?? '18:00',
    );
    _endTimeCtrl = TextEditingController(
      text: widget.endTime?.substring(0, 5) ?? '19:30',
    );
    _contactNameCtrl = TextEditingController(text: user?.fullName ?? '');
    _contactPhoneCtrl = TextEditingController(text: user?.phone ?? '');
    _zaloCtrl = TextEditingController();
    _positionsCtrl = TextEditingController();
    _descCtrl = TextEditingController();
    _depositAmountCtrl = TextEditingController(text: '0');
    _depositInfoCtrl = TextEditingController();
  }

  @override
  void dispose() {
    _pitchNameCtrl.dispose();
    _googleMapsCtrl.dispose();
    _dateCtrl.dispose();
    _startTimeCtrl.dispose();
    _endTimeCtrl.dispose();
    _contactNameCtrl.dispose();
    _contactPhoneCtrl.dispose();
    _zaloCtrl.dispose();
    _positionsCtrl.dispose();
    _descCtrl.dispose();
    _depositAmountCtrl.dispose();
    _depositInfoCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    DateTime initialDate = now;
    try {
      if (_dateCtrl.text.trim().isNotEmpty) {
        initialDate = DateTime.parse(_dateCtrl.text.trim());
      }
    } catch (_) {}

    final picked = await showDatePicker(
      context: context,
      initialDate: initialDate.isBefore(now) ? now : initialDate,
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: DateTime(now.year + 1, 12, 31),
    );
    if (picked != null && mounted) {
      setState(() {
        _dateCtrl.text = DateFormat('yyyy-MM-dd').format(picked);
      });
    }
  }

  Future<void> _pickTime(TextEditingController ctrl) async {
    TimeOfDay initial = const TimeOfDay(hour: 18, minute: 0);
    final parts = ctrl.text.trim().split(':');
    if (parts.length >= 2) {
      final h = int.tryParse(parts[0]);
      final m = int.tryParse(parts[1]);
      if (h != null && m != null) {
        initial = TimeOfDay(hour: h.clamp(0, 23), minute: m.clamp(0, 59));
      }
    }

    final picked = await showTimePicker(
      context: context,
      initialTime: initial,
    );
    if (picked != null && mounted) {
      setState(() {
        ctrl.text =
            '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
      });
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSubmitting = true);
    try {
      final pitchLocation = _pitchNameCtrl.text.trim();
      final mapsLink = _googleMapsCtrl.text.trim();
      final payload = {
        'booking_id': widget.bookingId,
        'pitch_id': widget.pitchId,
        'pitch_type': _pitchType,
        'pitch_name': pitchLocation.isNotEmpty ? pitchLocation : 'Sân bóng tự do',
        'pitch_address': pitchLocation.isNotEmpty ? pitchLocation : null,
        'google_maps_url': mapsLink.isNotEmpty ? mapsLink : null,
        'title': _postType == 'team_vs_team'
            ? '[Tìm Đối] Kèo $_pitchType - ${pitchLocation.isNotEmpty ? pitchLocation : "Sân bóng"}'
            : '[Tuyển Quân] Cần người đá $_pitchType - ${pitchLocation.isNotEmpty ? pitchLocation : "Sân bóng"}',
        'post_type': _postType,
        'match_date': _dateCtrl.text.trim().isNotEmpty ? _dateCtrl.text.trim() : null,
        'start_time': _startTimeCtrl.text.trim().isNotEmpty ? _startTimeCtrl.text.trim() : null,
        'end_time': _endTimeCtrl.text.trim().isNotEmpty ? _endTimeCtrl.text.trim() : null,
        'price_share_type': _priceShareType,
        'skill_level': _skillLevel,
        'positions_needed': _positionsCtrl.text.trim().isNotEmpty
            ? _positionsCtrl.text.trim()
            : null,
        'contact_name': _contactNameCtrl.text.trim(),
        'contact_phone': _contactPhoneCtrl.text.trim(),
        'zalo_link': _zaloCtrl.text.trim().isNotEmpty
            ? _zaloCtrl.text.trim()
            : null,
        'description': _descCtrl.text.trim().isNotEmpty
            ? _descCtrl.text.trim()
            : null,
        'slots_needed': _postType == 'need_players' ? _slotsNeeded : 1,
        'deposit_amount': double.tryParse(_depositAmountCtrl.text.trim()) ?? 0,
        'deposit_info': _depositInfoCtrl.text.trim().isNotEmpty
            ? _depositInfoCtrl.text.trim()
            : null,
      };

      final res = await _apiClient.dio.post(
        ApiEndpoints.matchmaking,
        data: payload,
      );
      if (res.data != null && res.data['success'] == true) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('🎉 Đăng tin tìm đối thành công!')),
          );
        }
        widget.onSuccess();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Lỗi: $e')));
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      padding: EdgeInsets.only(
        top: 20,
        left: 20,
        right: 20,
        bottom: MediaQuery.of(context).viewInsets.bottom + 20,
      ),
      child: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    '⚽ Đăng Kèo Ghép Trận',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              const Divider(),

              if (widget.bookingId != null)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: const Color(0xFFECFDF5),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFA7F3D0)),
                  ),
                  child: Text(
                    '✓ Tự động điền theo Đơn đặt sân #${widget.bookingId}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF065F46),
                    ),
                  ),
                ),

              // Loại kèo
              const Text(
                'Bạn muốn tìm gì? *',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: ChoiceChip(
                      label: const Center(child: Text('⚽ Tìm Đội Đá Cùng')),
                      selected: _postType == 'team_vs_team',
                      onSelected: (val) =>
                          setState(() => _postType = 'team_vs_team'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ChoiceChip(
                      label: const Center(
                        child: Text('🏃 Tuyển Quân / Ké Đội'),
                      ),
                      selected: _postType == 'need_players',
                      onSelected: (val) =>
                          setState(() => _postType = 'need_players'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Loại sân thi đấu (đồng bộ 4 loại sân giống Web)
              const Text(
                'Loại sân thi đấu *',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 6),
              Row(
                children: ['Sân 5', 'Sân 7', 'Sân 11', 'Futsal'].map((stype) {
                  final selected = _pitchType == stype;
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: InkWell(
                        onTap: () => setState(() => _pitchType = stype),
                        borderRadius: BorderRadius.circular(6),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 9),
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: selected ? AppColors.primary : Colors.white,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(
                              color: selected ? AppColors.primaryDark : AppColors.border,
                            ),
                          ),
                          child: Text(
                            stype,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: selected ? Colors.white : AppColors.textPrimary,
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),

              // Tên sân / Khu vực & Link Google Maps sân
              const Text(
                'Tên sân / Khu vực & Link sân *',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 6),
              TextFormField(
                controller: _pitchNameCtrl,
                decoration: InputDecoration(
                  labelText: 'Tên sân & Khu vực (VD: Sân Chuyên Việt - Cẩm Lệ)',
                  prefixIcon: const Icon(Icons.location_on_outlined, size: 18),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                ),
                validator: (val) => (val == null || val.trim().isEmpty)
                    ? 'Vui lòng nhập tên sân hoặc khu vực'
                    : null,
              ),
              const SizedBox(height: 8),
              TextFormField(
                controller: _googleMapsCtrl,
                keyboardType: TextInputType.url,
                decoration: InputDecoration(
                  labelText: 'Đường link sân / Google Maps (tùy chọn)',
                  hintText: 'https://maps.app.goo.gl/...',
                  prefixIcon: const Icon(Icons.map_outlined, size: 18),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // Chọn Lịch (DatePicker) & Khung giờ (TimePicker)
              const Text(
                'Lịch & Khung giờ thi đấu *',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 6),
              TextFormField(
                controller: _dateCtrl,
                readOnly: true,
                onTap: _pickDate,
                decoration: InputDecoration(
                  labelText: 'Chọn ngày đá (bấm để mở lịch)',
                  prefixIcon: const Icon(Icons.calendar_today, size: 18),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                ),
                validator: (val) =>
                    (val == null || val.isEmpty) ? 'Chọn ngày đá' : null,
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _startTimeCtrl,
                      readOnly: true,
                      onTap: () => _pickTime(_startTimeCtrl),
                      decoration: InputDecoration(
                        labelText: 'Giờ bắt đầu',
                        prefixIcon: const Icon(Icons.access_time, size: 18),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 10,
                        ),
                      ),
                      validator: (val) =>
                          (val == null || val.isEmpty) ? 'Chọn giờ' : null,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextFormField(
                      controller: _endTimeCtrl,
                      readOnly: true,
                      onTap: () => _pickTime(_endTimeCtrl),
                      decoration: InputDecoration(
                        labelText: 'Giờ kết thúc',
                        prefixIcon: const Icon(Icons.schedule, size: 18),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 10,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Tiền cọc tham gia (ST-41)
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    flex: 4,
                    child: TextFormField(
                      controller: _depositAmountCtrl,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        labelText: 'Tiền cọc (VNĐ)',
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    flex: 6,
                    child: TextFormField(
                      controller: _depositInfoCtrl,
                      decoration: InputDecoration(
                        labelText: 'STK / MoMo nhận cọc',
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Kèo chia tiền & Trình độ
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: _priceShareType,
                      decoration: InputDecoration(
                        labelText: 'Kèo tiền sân',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                      ),
                      items: const [
                        DropdownMenuItem(
                          value: '50_50',
                          child: Text(
                            'Chia đôi (50/50)',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'loser_all',
                          child: Text(
                            'Thua chịu 100%',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'loser_60_40',
                          child: Text(
                            'Thua 60/40',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'host_free',
                          child: Text(
                            'Chủ bao sân',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'per_person',
                          child: Text(
                            'Chia đầu người',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'free',
                          child: Text(
                            'Miễn phí',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                      ],
                      onChanged: (val) =>
                          setState(() => _priceShareType = val ?? '50_50'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: _skillLevel,
                      decoration: InputDecoration(
                        labelText: 'Trình độ',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                      ),
                      items: const [
                        DropdownMenuItem(
                          value: 'vui_ve',
                          child: Text(
                            'Vui vẻ / Dưỡng sinh',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'trung_binh',
                          child: Text(
                            'Trung bình',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        DropdownMenuItem(
                          value: 'kha',
                          child: Text('Khá', style: TextStyle(fontSize: 12)),
                        ),
                        DropdownMenuItem(
                          value: 'ban_chuyen',
                          child: Text(
                            'Bán chuyên',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                      ],
                      onChanged: (val) =>
                          setState(() => _skillLevel = val ?? 'vui_ve'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              if (_postType == 'need_players') ...[
                Row(
                  children: [
                    const Text('Số lượng cần tuyển:', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                    const Spacer(),
                    IconButton(
                      icon: const Icon(Icons.remove_circle_outline),
                      onPressed: _slotsNeeded > 1 ? () => setState(() => _slotsNeeded--) : null,
                    ),
                    Text('$_slotsNeeded người', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                    IconButton(
                      icon: const Icon(Icons.add_circle_outline, color: AppColors.primary),
                      onPressed: _slotsNeeded < 22 ? () => setState(() => _slotsNeeded++) : null,
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _positionsCtrl,
                  decoration: InputDecoration(
                    labelText: 'Vị trí cần tuyển (VD: Cần 1 Thủ Môn)',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
              ],

              // Liên hệ
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _contactNameCtrl,
                      decoration: InputDecoration(
                        labelText: 'Tên liên hệ / Đội trưởng',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                      ),
                      validator: (val) =>
                          (val == null || val.isEmpty) ? 'Nhập tên' : null,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextFormField(
                      controller: _contactPhoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: InputDecoration(
                        labelText: 'Số điện thoại',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                      ),
                      validator: (val) =>
                          (val == null || val.isEmpty) ? 'Nhập SĐT' : null,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Ghi chú
              TextFormField(
                controller: _descCtrl,
                maxLines: 2,
                decoration: InputDecoration(
                  labelText: 'Lời nhắn / Giao lưu bia hơi',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                ),
              ),
              const SizedBox(height: 18),

              // Nút xác nhận
              SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  onPressed: _isSubmitting ? null : _submit,
                  child: _isSubmitting
                      ? const CircularProgressIndicator(color: Colors.white)
                      : const Text(
                          '🚀 Xác Nhận Đăng Kèo',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 15,
                            color: Colors.white,
                          ),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
