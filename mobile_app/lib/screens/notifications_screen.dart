import 'package:flutter/material.dart';
import '../core/app_colors.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../widgets/swiss_app_bar.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  List<Map<String, dynamic>> _items = [];
  int _unreadCount = 0;
  bool _loading = true;
  bool _onlyUnread = false;

  @override
  void initState() {
    super.initState();
    _fetchNotifications();
  }

  Future<void> _fetchNotifications() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient().dio.get(
        ApiEndpoints.notifications,
        queryParameters: {'limit': 50},
      );
      if (mounted && res.data is Map && res.data['success'] == true) {
        final raw = res.data['data'] as List? ?? [];
        setState(() {
          _items = raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
          _unreadCount = int.tryParse((res.data['unread_count'] ?? 0).toString()) ?? 0;
        });
      }
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markRead(Map<String, dynamic> item) async {
    final id = int.tryParse((item['id'] ?? 0).toString()) ?? 0;
    final isUnread = (int.tryParse((item['is_read'] ?? 0).toString()) ?? 0) == 0;
    if (!isUnread || id <= 0) return;

    setState(() {
      item['is_read'] = 1;
      _unreadCount = (_unreadCount - 1).clamp(0, 9999);
    });
    try {
      await ApiClient().dio.patch(ApiEndpoints.notificationRead(id));
    } catch (_) {}
  }

  Future<void> _markAllRead() async {
    if (_unreadCount == 0) return;
    setState(() {
      for (final n in _items) {
        n['is_read'] = 1;
      }
      _unreadCount = 0;
    });
    try {
      await ApiClient().dio.patch(ApiEndpoints.notificationsReadAll);
    } catch (_) {}
  }

  String _formatTime(dynamic raw) {
    if (raw == null) return '';
    final dt = DateTime.tryParse(raw.toString())?.toLocal();
    if (dt == null) return '';
    final diff = DateTime.now().difference(dt);
    if (diff.inSeconds < 60) return 'Vừa xong';
    if (diff.inMinutes < 60) return '${diff.inMinutes} phút trước';
    if (diff.inHours < 24) return '${diff.inHours} giờ trước';
    final d = dt.day.toString().padLeft(2, '0');
    final m = dt.month.toString().padLeft(2, '0');
    final h = dt.hour.toString().padLeft(2, '0');
    final min = dt.minute.toString().padLeft(2, '0');
    return '$d/$m $h:$min';
  }

  IconData _iconForType(String type) {
    switch (type) {
      case 'booking_created':
        return Icons.add_box_outlined;
      case 'booking_cancelled':
        return Icons.cancel_outlined;
      case 'booking_rescheduled':
        return Icons.schedule_outlined;
      case 'payment_confirmed':
        return Icons.payments_outlined;
      case 'match_join':
      case 'match_leave':
        return Icons.sports_soccer;
      case 'match_deposit':
        return Icons.account_balance_wallet_outlined;
      case 'reputation_changed':
        return Icons.star_outline;
      default:
        return Icons.notifications_none;
    }
  }

  @override
  Widget build(BuildContext context) {
    final displayed = _onlyUnread
        ? _items.where((n) => (int.tryParse((n['is_read'] ?? 0).toString()) ?? 0) == 0).toList()
        : _items;

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: SwissAppBar(
        title: 'THÔNG BÁO',
        subtitle: _unreadCount > 0 ? '$_unreadCount thông báo chưa đọc' : 'Đã đọc tất cả',
        actions: [
          if (_unreadCount > 0)
            TextButton(
              onPressed: _markAllRead,
              child: const Text(
                'Đọc hết',
                style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700, fontSize: 12),
              ),
            ),
        ],
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: const BoxDecoration(
              color: AppColors.surface,
              border: Border(bottom: BorderSide(color: AppColors.border)),
            ),
            child: Row(
              children: [
                ChoiceChip(
                  label: Text('Tất cả (${_items.length})', style: const TextStyle(fontSize: 12)),
                  selected: !_onlyUnread,
                  onSelected: (_) => setState(() => _onlyUnread = false),
                  selectedColor: AppColors.primary.withValues(alpha: 0.15),
                ),
                const SizedBox(width: 8),
                ChoiceChip(
                  label: Text('Chưa đọc ($_unreadCount)', style: const TextStyle(fontSize: 12)),
                  selected: _onlyUnread,
                  onSelected: (_) => setState(() => _onlyUnread = true),
                  selectedColor: AppColors.primary.withValues(alpha: 0.15),
                ),
              ],
            ),
          ),
          Expanded(
            child: _loading && _items.isEmpty
                ? const Center(child: CircularProgressIndicator(color: AppColors.primary))
                : RefreshIndicator(
                    onRefresh: _fetchNotifications,
                    color: AppColors.primary,
                    child: displayed.isEmpty
                        ? ListView(
                            children: const [
                              SizedBox(height: 80),
                              Center(
                                child: Text(
                                  '📭 Chưa có thông báo nào.',
                                  style: TextStyle(color: AppColors.textSecondary, fontSize: 14),
                                ),
                              ),
                            ],
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.all(12),
                            itemCount: displayed.length,
                            separatorBuilder: (_, __) => const SizedBox(height: 8),
                            itemBuilder: (_, idx) {
                              final n = displayed[idx];
                              final unread = (int.tryParse((n['is_read'] ?? 0).toString()) ?? 0) == 0;
                              final type = n['type']?.toString() ?? 'general';
                              return InkWell(
                                onTap: () => _markRead(n),
                                borderRadius: BorderRadius.circular(8),
                                child: Container(
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: unread ? const Color(0xFFF0FDF4) : AppColors.surface,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(
                                      color: unread ? AppColors.primary.withValues(alpha: 0.45) : AppColors.border,
                                    ),
                                  ),
                                  child: Row(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Container(
                                        width: 36,
                                        height: 36,
                                        decoration: BoxDecoration(
                                          color: AppColors.primary.withValues(alpha: 0.1),
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: Icon(_iconForType(type), color: AppColors.primary, size: 19),
                                      ),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Row(
                                              children: [
                                                Expanded(
                                                  child: Text(
                                                    n['title']?.toString() ?? 'Thông báo',
                                                    style: TextStyle(
                                                      fontSize: 13,
                                                      fontWeight: unread ? FontWeight.w800 : FontWeight.w600,
                                                      color: AppColors.pitchBlack,
                                                    ),
                                                  ),
                                                ),
                                                if (unread)
                                                  Container(
                                                    width: 8,
                                                    height: 8,
                                                    decoration: const BoxDecoration(
                                                      color: AppColors.primary,
                                                      shape: BoxShape.circle,
                                                    ),
                                                  ),
                                              ],
                                            ),
                                            const SizedBox(height: 4),
                                            Text(
                                              n['message']?.toString() ?? '',
                                              style: const TextStyle(
                                                fontSize: 12.5,
                                                color: AppColors.textSecondary,
                                                height: 1.4,
                                              ),
                                            ),
                                            const SizedBox(height: 5),
                                            Text(
                                              _formatTime(n['created_at']),
                                              style: const TextStyle(fontSize: 11, color: Colors.grey),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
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
}
