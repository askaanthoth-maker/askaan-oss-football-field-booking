import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../models/booking_model.dart';

class BookingProvider with ChangeNotifier {
  List<BookingModel> _myBookings = [];
  bool _isLoading = false;
  bool _isOfflineMode = false;
  String? _errorMessage;

  List<BookingModel> get myBookings => _myBookings;
  bool get isLoading => _isLoading;
  bool get isOfflineMode => _isOfflineMode;
  String? get errorMessage => _errorMessage;

  final Dio _dio = ApiClient().dio;
  static const String _cacheKey = 'cached_my_bookings';

  /// Lấy danh sách vé / đơn đặt sân của khách hàng (Có cơ chế Offline Cache)
  Future<void> fetchMyBookings() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _dio.get(ApiEndpoints.myBookings);
      if (res.data['success'] == true) {
        final List list = res.data['data'] ?? [];
        _myBookings = list.map((item) => BookingModel.fromJson(item)).toList();
        _isOfflineMode = false;

        // Lưu vào Local Cache (SharedPreferences) để dùng khi mất mạng tại sân
        try {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString(_cacheKey, jsonEncode(list));
          debugPrint('💾 [OFFLINE CACHE] Đã lưu ${_myBookings.length} vé vào bộ nhớ đệm.');
        } catch (e) {
          debugPrint('⚠️ Không thể lưu cache vé: $e');
        }
      }
    } on DioException catch (e) {
      debugPrint('⚠️ [OFFLINE MODE] Lỗi kết nối mạng, đang phục hồi vé từ bộ nhớ đệm...');
      await _loadFromLocalCache();
      if (_myBookings.isEmpty) {
        _errorMessage = e.error?.toString() ?? 'Lỗi tải danh sách đơn đặt sân.';
      }
    } catch (e) {
      await _loadFromLocalCache();
      if (_myBookings.isEmpty) {
        _errorMessage = 'Lỗi không xác định: $e';
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Nạp danh sách vé từ bộ nhớ đệm offline
  Future<void> _loadFromLocalCache() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cachedJson = prefs.getString(_cacheKey);
      if (cachedJson != null && cachedJson.isNotEmpty) {
        final List list = jsonDecode(cachedJson);
        _myBookings = list.map((item) => BookingModel.fromJson(item)).toList();
        _isOfflineMode = true;
        _errorMessage = null;
        debugPrint('✅ [OFFLINE CACHE] Đã nạp thành công ${_myBookings.length} vé từ Offline Cache!');
      }
    } catch (e) {
      debugPrint('Lỗi đọc vé offline: $e');
    }
  }

  /// Khách hàng tạo đơn đặt sân trực tuyến (kèm tiện ích dịch vụ nếu có - Phase 16)
  Future<Map<String, dynamic>> createBooking({
    required int pitchId,
    required String bookingDate,
    required String startTime,
    required String endTime,
    String? customerName,
    String? customerPhone,
    String? note,
    List<Map<String, dynamic>>? services,
  }) async {
    _isLoading = true;
    notifyListeners();

    try {
      final res = await _dio.post(ApiEndpoints.createOnlineBooking, data: {
        'pitch_id': pitchId,
        'booking_date': bookingDate,
        'start_time': startTime,
        'end_time': endTime,
        if (customerName != null && customerName.isNotEmpty) 'customer_name': customerName,
        if (customerPhone != null && customerPhone.isNotEmpty) 'customer_phone': customerPhone,
        if (note != null && note.isNotEmpty) 'note': note,
        if (services != null && services.isNotEmpty) 'services': services,
      });

      _isLoading = false;
      notifyListeners();

      if (res.data['success'] == true) {
        // Tải lại danh sách đơn và cập nhật cache
        fetchMyBookings();
        return {
          'success': true,
          'message': res.data['message'] ?? 'Đặt sân thành công!',
          'data': res.data['data'],
        };
      }
      return {'success': false, 'message': res.data['message'] ?? 'Đặt sân thất bại.'};
    } on DioException catch (e) {
      _isLoading = false;
      notifyListeners();
      final serverMsg = e.response?.data is Map && e.response?.data['message'] != null
          ? e.response!.data['message']
          : (e.error?.toString() ?? 'Lỗi kết nối máy chủ.');
      return {'success': false, 'message': serverMsg};
    }
  }

  /// Hủy đơn đặt sân (nếu chưa đến giờ đá)
  Future<Map<String, dynamic>> cancelBooking(int bookingId) async {
    try {
      final res = await _dio.patch(ApiEndpoints.cancelBooking(bookingId));
      if (res.data['success'] == true) {
        await fetchMyBookings();
        return {'success': true, 'message': 'Đã hủy đơn đặt sân thành công.'};
      }
      return {'success': false, 'message': res.data['message'] ?? 'Hủy đơn thất bại.'};
    } on DioException catch (e) {
      return {'success': false, 'message': e.error?.toString() ?? 'Lỗi khi hủy đơn.'};
    }
  }
}
