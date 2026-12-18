import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter_dotenv/flutter_dotenv.dart';

class ApiConstants {
  static bool _isValidHttpUrl(String? raw) {
    if (raw == null || raw.isEmpty) return false;
    final uri = Uri.tryParse(raw);
    if (uri == null) return false;
    return (uri.scheme == 'http' || uri.scheme == 'https') && uri.host.isNotEmpty;
  }

  /// Nguồn duy nhất nối Backend: đọc trực tiếp API_BASE_URL từ assets/env/.env
  static String get baseUrl {
    final envUrl = dotenv.maybeGet('API_BASE_URL')?.trim();
    if (_isValidHttpUrl(envUrl)) {
      return envUrl!.replaceAll(RegExp(r'/+$'), '');
    }
    // Fallback an toàn nếu quên điền API_BASE_URL trong assets/env/.env
    if (!kIsWeb && Platform.isAndroid) {
      return 'http://10.0.2.2:5000/api';
    }
    return 'http://localhost:5000/api';
  }

  /// Domain gốc cho WebSocket (Socket.io) và ảnh tĩnh (/uploads/...) — tự động cắt /api
  static String get hostUrl {
    return baseUrl.replaceFirst(RegExp(r'/api/?$'), '');
  }

  /// Chuẩn hóa URL hình ảnh từ Backend
  static String formatImageUrl(String? path) {
    if (path == null || path.isEmpty) {
      return 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600';
    }
    if (path.startsWith('data:image')) {
      return path;
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path
          .replaceFirst('http://localhost:5000', hostUrl)
          .replaceFirst('http://127.0.0.1:5000', hostUrl);
    }
    final cleanPath = path.startsWith('/') ? path : '/$path';
    return '$hostUrl$cleanPath';
  }

  /// Giá trị dự phòng tối thiểu khi mất mạng không gọi được GET /api/payment-settings
  static const String paymentBankCode = 'MB';
  static const String paymentAccountNo = '0987654321';
  static const String paymentAccountName = 'UNILAND SPORT PARK';
}
