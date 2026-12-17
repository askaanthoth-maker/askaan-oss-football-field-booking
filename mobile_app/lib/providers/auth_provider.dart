import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:dio/dio.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../models/user_model.dart';

class AuthProvider with ChangeNotifier {
  UserModel? _user;
  String? _token;
  bool _isLoading = false;
  bool _isOfflineSession = false;
  List<Map<String, dynamic>> _membershipTiers = [];

  UserModel? get user => _user;
  String? get token => _token;
  bool get isAuthenticated => _token != null && _user != null;
  bool get isLoading => _isLoading;
  bool get isOfflineSession => _isOfflineSession;
  List<Map<String, dynamic>> get membershipTiers => _membershipTiers;

  final Dio _dio = ApiClient().dio;
  static const String _tiersCacheKey = 'cached_membership_tiers';

  /// Tự động đăng nhập lại nếu đã có Token lưu trong máy
  /// - Nếu server trả 401/403 (token hết hạn/không hợp lệ): đăng xuất thật.
  /// - Nếu mất mạng / không kết nối được Backend: GIỮ NGUYÊN phiên offline để xem vé QR & thông tin đã lưu.
  Future<bool> tryAutoLogin() async {
    final prefs = await SharedPreferences.getInstance();
    final savedToken = prefs.getString('auth_token');
    final savedUserJson = prefs.getString('auth_user');

    if (savedToken == null || savedUserJson == null) {
      return false;
    }

    try {
      _token = savedToken;
      _user = UserModel.fromJson(jsonDecode(savedUserJson));
      notifyListeners();

      // Kiểm tra lại tính hợp lệ với server
      final res = await _dio.get(ApiEndpoints.authProfile);
      if (res.data['success'] == true) {
        _user = UserModel.fromJson(res.data['data']);
        _isOfflineSession = false;
        await prefs.setString('auth_user', jsonEncode(_user!.toJson()));
        await fetchMembershipTiers();
        notifyListeners();
        return true;
      }
    } on DioException catch (e) {
      final statusCode = e.response?.statusCode;
      if (statusCode == 401 || statusCode == 403) {
        // Token hết hạn hoặc bị thu hồi -> đăng xuất thật
        await logout();
        return false;
      }
      // Lỗi mạng / không kết nối được Backend -> giữ phiên đăng nhập ngoại tuyến
      _isOfflineSession = true;
      await _loadMembershipTiersFromCache();
      debugPrint('⚠️ [OFFLINE AUTH] Không kết nối được máy chủ, giữ nguyên phiên đăng nhập cục bộ.');
      notifyListeners();
      return true;
    } catch (e) {
      // Lỗi đọc/parse cục bộ hoặc lỗi mạng không xác định -> giữ phiên nếu đã có user
      if (_token != null && _user != null) {
        _isOfflineSession = true;
        notifyListeners();
        return true;
      }
      await logout();
    }
    return false;
  }

  /// Đăng nhập tài khoản khách hàng
  Future<Map<String, dynamic>> login(String phone, String password) async {
    _isLoading = true;
    notifyListeners();

    try {
      final res = await _dio.post(ApiEndpoints.customerLogin, data: {
        'phone': phone.trim(),
        'password': password.trim(),
      });

      if (res.data['success'] == true) {
        final data = res.data['data'];
        _token = data['token'];
        final userData = data['customer'] ?? data['user'] ?? data;
        _user = UserModel.fromJson(userData);

        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('auth_token', _token!);
        await prefs.setString('auth_user', jsonEncode(_user!.toJson()));

        _isLoading = false;
        _isOfflineSession = false;
        await fetchMembershipTiers();
        notifyListeners();
        return {'success': true, 'message': 'Đăng nhập thành công!'};
      }
      _isLoading = false;
      notifyListeners();
      return {'success': false, 'message': res.data['message'] ?? 'Đăng nhập thất bại.'};
    } on DioException catch (e) {
      _isLoading = false;
      notifyListeners();
      return {'success': false, 'message': e.error?.toString() ?? 'Lỗi kết nối máy chủ.'};
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      return {'success': false, 'message': 'Lỗi không xác định: $e'};
    }
  }

  /// Đăng ký tài khoản khách hàng mới
  Future<Map<String, dynamic>> register({
    required String phone,
    required String password,
    required String fullName,
    String? email,
  }) async {
    _isLoading = true;
    notifyListeners();

    try {
      final res = await _dio.post(ApiEndpoints.customerRegister, data: {
        'phone': phone.trim(),
        'password': password.trim(),
        'full_name': fullName.trim(),
      });

      _isLoading = false;
      notifyListeners();

      if (res.data['success'] == true) {
        return {'success': true, 'message': 'Đăng ký tài khoản thành công!'};
      }
      return {'success': false, 'message': res.data['message'] ?? 'Đăng ký thất bại.'};
    } on DioException catch (e) {
      _isLoading = false;
      notifyListeners();
      return {'success': false, 'message': e.error?.toString() ?? 'Lỗi kết nối máy chủ.'};
    }
  }

  /// Tải bảng quy tắc 4 bậc hội viên động từ Backend (ST-22, có cache offline)
  Future<void> fetchMembershipTiers() async {
    try {
      final res = await _dio.get(ApiEndpoints.membershipTiers);
      if (res.data['success'] == true && res.data['data'] is List) {
        _membershipTiers = (res.data['data'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
        try {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString(_tiersCacheKey, jsonEncode(_membershipTiers));
        } catch (_) {}
        _syncUserBenefitFromTiers();
        notifyListeners();
      }
    } catch (_) {
      await _loadMembershipTiersFromCache();
    }
  }

  Future<void> _loadMembershipTiersFromCache() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_tiersCacheKey);
      if (raw != null && raw.isNotEmpty) {
        final list = jsonDecode(raw);
        if (list is List) {
          _membershipTiers = list
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
          _syncUserBenefitFromTiers();
        }
      }
    } catch (_) {}
  }

  /// Nhận cấu hình 4 bậc hội viên mới từ Socket.io real-time
  void applyMembershipTiersFromSocket(dynamic rawTiers) {
    if (rawTiers is! List) return;
    _membershipTiers = rawTiers
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
    _syncUserBenefitFromTiers();
    notifyListeners();
  }

  void _syncUserBenefitFromTiers() {
    if (_user == null || !_user!.isCustomer || _membershipTiers.isEmpty) return;
    final key = _user!.normalizedMembershipTier;
    final match = _membershipTiers.firstWhere(
      (t) => t['tier_key']?.toString().toLowerCase() == key,
      orElse: () => {},
    );
    if (match.isNotEmpty) {
      _user = UserModel(
        id: _user!.id,
        username: _user!.username,
        fullName: _user!.fullName,
        phone: _user!.phone,
        email: _user!.email,
        role: _user!.role,
        membershipTier: key,
        tierDisplayName: match['display_name']?.toString() ?? _user!.tierDisplayName,
        discountPercent: double.tryParse((match['discount_percent'] ?? 0).toString()) ?? _user!.safeDiscountPercent,
        completedMatches: _user!.safeCompletedMatches,
      );
    }
  }

  /// Làm mới hồ sơ tài khoản từ máy chủ (cập nhật hạng hội viên / số trận / ưu đãi mới nhất)
  Future<void> refreshProfile() async {
    await fetchMembershipTiers();
    if (_token == null) return;
    try {
      final res = await _dio.get(ApiEndpoints.authProfile);
      if (res.data['success'] == true && res.data['data'] != null) {
        _user = UserModel.fromJson(res.data['data']);
        _isOfflineSession = false;
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('auth_user', jsonEncode(_user!.toJson()));
        notifyListeners();
      }
    } catch (_) {
      // Giữ nguyên thông tin hiện tại nếu tạm mất mạng
    }
  }

  /// Cập nhật nhanh hạng hội viên khi nhận sự kiện real-time từ Socket.io
  Future<void> updateMembershipTierLocally(String tier) async {
    if (_user == null || !_user!.isCustomer) return;
    final normalized = tier.trim().toLowerCase();
    final match = _membershipTiers.firstWhere(
      (t) => t['tier_key']?.toString().toLowerCase() == normalized,
      orElse: () => {},
    );
    _user = UserModel(
      id: _user!.id,
      username: _user!.username,
      fullName: _user!.fullName,
      phone: _user!.phone,
      email: _user!.email,
      role: _user!.role,
      membershipTier: normalized,
      tierDisplayName: match['display_name']?.toString(),
      discountPercent: match.isNotEmpty
          ? (double.tryParse((match['discount_percent'] ?? 0).toString()) ?? 0.0)
          : _user!.safeDiscountPercent,
      completedMatches: _user!.safeCompletedMatches,
    );
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('auth_user', jsonEncode(_user!.toJson()));
    notifyListeners();
  }

  /// Đăng xuất tài khoản
  Future<void> logout() async {
    _token = null;
    _user = null;
    _isOfflineSession = false;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
    await prefs.remove('auth_user');
    notifyListeners();
  }
}

