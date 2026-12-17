import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api_client.dart';
import '../core/api_endpoints.dart';
import '../models/pitch_model.dart';

class PitchProvider with ChangeNotifier {
  List<PitchModel> _pitches = [];
  PitchModel? _selectedPitch;
  bool _isLoading = false;
  bool _isOfflineMode = false;
  String? _errorMessage;

  List<PitchModel> get pitches => _pitches;
  PitchModel? get selectedPitch => _selectedPitch;
  bool get isLoading => _isLoading;
  bool get isOfflineMode => _isOfflineMode;
  String? get errorMessage => _errorMessage;

  final Dio _dio = ApiClient().dio;
  static const String _cacheKey = 'cached_pitches_list';

  /// Tải danh sách sân bóng từ Backend (hỗ trợ lọc theo loại sân 5 hoặc 7 + Offline Cache)
  Future<void> fetchPitches({String? type}) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _dio.get(ApiEndpoints.pitches, queryParameters: {
        if (type != null && type.isNotEmpty && type != 'all') 'type': type,
      });

      if (res.data['success'] == true) {
        final List list = res.data['data'] ?? [];
        var mapped = list.map((item) => PitchModel.fromJson(item)).toList();
        // Lọc an toàn tại client để đảm bảo chuẩn 100% không bị lẫn sân 5 vào sân 7
        if (type != null && type.isNotEmpty && type != 'all') {
          mapped = mapped.where((p) => p.type.toLowerCase().contains(type.toLowerCase())).toList();
        } else {
          // Lưu toàn bộ danh sách sân vào Local Cache để hiển thị khi mất mạng
          try {
            final prefs = await SharedPreferences.getInstance();
            await prefs.setString(_cacheKey, jsonEncode(list));
          } catch (_) {}
        }
        _pitches = mapped;
        _isOfflineMode = false;
      }
    } on DioException catch (e) {
      final loaded = await _loadFromLocalCache(type: type);
      if (!loaded && _pitches.isEmpty) {
        _errorMessage = e.error?.toString() ?? 'Lỗi tải danh sách sân bóng.';
      }
    } catch (e) {
      final loaded = await _loadFromLocalCache(type: type);
      if (!loaded && _pitches.isEmpty) {
        _errorMessage = 'Lỗi không xác định: $e';
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Nạp danh sách sân từ bộ nhớ đệm offline (SharedPreferences)
  Future<bool> _loadFromLocalCache({String? type}) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cachedJson = prefs.getString(_cacheKey);
      if (cachedJson != null && cachedJson.isNotEmpty) {
        final List list = jsonDecode(cachedJson);
        var mapped = list.map((item) => PitchModel.fromJson(item)).toList();
        if (type != null && type.isNotEmpty && type != 'all') {
          mapped = mapped.where((p) => p.type.toLowerCase().contains(type.toLowerCase())).toList();
        }
        _pitches = mapped;
        _isOfflineMode = true;
        _errorMessage = null;
        debugPrint('✅ [OFFLINE CACHE] Đã nạp ${_pitches.length} sân bóng từ bộ nhớ đệm.');
        return true;
      }
    } catch (e) {
      debugPrint('Lỗi đọc cache sân bóng: $e');
    }
    return false;
  }

  /// Tải thông tin chi tiết một sân bóng (bao gồm cả ảnh gallery và reviews)
  Future<PitchModel?> fetchPitchDetail(int pitchId) async {
    _isLoading = true;
    notifyListeners();

    try {
      final res = await _dio.get(ApiEndpoints.pitchDetail(pitchId));
      if (res.data['success'] == true) {
        _selectedPitch = PitchModel.fromJson(res.data['data']);
        return _selectedPitch;
      }
    } catch (e) {
      debugPrint('Lỗi tải chi tiết sân: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
    return null;
  }
}
