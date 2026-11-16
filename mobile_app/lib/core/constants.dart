import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter_dotenv/flutter_dotenv.dart';

class ApiConstants {
  // ── Đọc từ file assets/env/.env (với fallback an toàn) ──────────────────

  /// IP LAN của máy tính chủ (dùng khi test trên điện thoại thật cùng Wi-Fi)
  static String get localLanIp =>
      dotenv.maybeGet('LAN_IP')?.trim() ?? '192.168.2.28';

  /// Cổng máy chủ backend Node.js
  static String get port =>
      dotenv.maybeGet('BACKEND_PORT')?.trim() ?? '5000';

  /// Cờ kiểm tra test trên điện thoại thật (Physical Device) hay Máy ảo (Emulator)
  /// Có thể cấu hình trực tiếp qua biến IS_PHYSICAL_DEVICE=true/false trong file .env
  static bool get isPhysicalDevice {
    final envVal = dotenv.maybeGet('IS_PHYSICAL_DEVICE')?.trim().toLowerCase();
    if (envVal != null && envVal.isNotEmpty) {
      return envVal == 'true' || envVal == '1';
    }
    return _isPhysicalDeviceManual;
  }

  static bool _isPhysicalDeviceManual = false;
  static set isPhysicalDevice(bool val) => _isPhysicalDeviceManual = val;

  /// Tự động xác định Base URL phù hợp với từng môi trường chạy:
  /// - Android Emulator (máy ảo): Bắt buộc dùng 10.0.2.2 trỏ về localhost máy tính
  /// - Web / Windows / macOS: Dùng localhost
  /// - Điện thoại thật Android/iOS: Dùng IP LAN nội bộ máy tính (vd: 192.168.2.28)
  static String get baseUrl {
    final envUrl = dotenv.maybeGet('API_BASE_URL')?.trim();

    // 1. Nếu chạy trên Web hoặc Desktop (Windows, macOS, Linux):
    if (kIsWeb || !Platform.isAndroid) {
      return envUrl ?? 'http://localhost:$port/api';
    }

    // 2. Nếu chạy trên Android (Emulator hoặc Physical device):
    // LƯU Ý QUAN TRỌNG:
    // Trên Android, "localhost" và "127.0.0.1" trỏ về chính thiết bị Android, KHÔNG PHẢI máy tính!
    // Do đó nếu envUrl chứa localhost hoặc 127.0.0.1, bắt buộc phải tự động chuyển đổi sang:
    // - 10.0.2.2 (đối với Android Emulator)
    // - localLanIp (đối với Điện thoại thật)
    if (isPhysicalDevice) {
      if (envUrl != null &&
          envUrl.isNotEmpty &&
          !envUrl.contains('localhost') &&
          !envUrl.contains('127.0.0.1')) {
        return envUrl;
      }
      return 'http://$localLanIp:$port/api';
    } else {
      // Máy ảo Android Emulator (10.0.2.2 trỏ về máy tính host)
      if (envUrl != null &&
          envUrl.isNotEmpty &&
          !envUrl.contains('localhost') &&
          !envUrl.contains('127.0.0.1')) {
        return envUrl;
      }
      return 'http://10.0.2.2:$port/api';
    }
  }

  /// Máy chủ gốc để tải ảnh tĩnh (/uploads/...)
  static String get hostUrl {
    final base = baseUrl;
    return base.replaceAll('/api', '');
  }

  /// Hàm chuẩn hóa URL hình ảnh từ Backend
  static String formatImageUrl(String? path) {
    if (path == null || path.isEmpty) {
      return 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=600';
    }
    // Nếu đã là chuỗi Base64 Data URI thì giữ nguyên không nối host
    if (path.startsWith('data:image')) {
      return path;
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
      // Nếu là Android và link chứa localhost/127.0.0.1 thì tự động sửa host
      if (!kIsWeb && Platform.isAndroid) {
        final host = isPhysicalDevice ? '$localLanIp:$port' : '10.0.2.2:$port';
        if (path.contains('localhost:$port')) {
          return path.replaceAll('localhost:$port', host);
        }
        if (path.contains('127.0.0.1:$port')) {
          return path.replaceAll('127.0.0.1:$port', host);
        }
      }
      return path;
    }
    // Nếu là đường dẫn cục bộ trên server
    final cleanPath = path.startsWith('/') ? path : '/$path';
    return '$hostUrl$cleanPath';
  }

  /// Thông tin cấu hình thanh toán VietQR
  static String get vietQrBankId => dotenv.maybeGet('VIETQR_BANK_ID')?.trim() ?? 'MB';
  static String get vietQrAccountNo => dotenv.maybeGet('VIETQR_ACCOUNT_NO')?.trim() ?? '0987654321';
  static String get vietQrAccountName => dotenv.maybeGet('VIETQR_ACCOUNT_NAME')?.trim() ?? 'SAN BONG DA ASKAAN';

  /// Sinh đường dẫn ảnh mã VietQR động chuẩn ngân hàng
  static String getVietQrUrl({required int bookingId, required int amount}) {
    final desc = Uri.encodeComponent('BOOKING $bookingId');
    final name = Uri.encodeComponent(vietQrAccountName);
    return 'https://img.vietqr.io/image/$vietQrBankId-$vietQrAccountNo-compact2.png?amount=$amount&addInfo=$desc&accountName=$name';
  }
}
