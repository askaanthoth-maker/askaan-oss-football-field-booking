class UserModel {
  final int id;
  final String username;
  final String fullName;
  final String phone;
  final String? email;
  final String role; // 'admin', 'staff', 'customer'
  final String? membershipTier; // 'standard', 'silver', 'gold', 'vip' (nullable an toàn khi Hot Reload / cache cũ)
  final String? tierDisplayName;
  final double? discountPercent;
  final int? completedMatches;
  // Chu kỳ hiệu lực & chỉ tiêu giữ hạng (ST-31 — nullable an toàn khi Hot Reload)
  final String? tierStartedAt;
  final String? tierExpiresAt;
  final int? daysRemaining;
  final double? cycleSpent;
  final double? retainSpend;
  final double? retainProgress;
  final bool? isRetained;
  final int? reputationScore;

  UserModel({
    required this.id,
    required this.username,
    required this.fullName,
    required this.phone,
    this.email,
    required this.role,
    this.membershipTier = 'standard',
    this.tierDisplayName,
    this.discountPercent = 0,
    this.completedMatches = 0,
    this.tierStartedAt,
    this.tierExpiresAt,
    this.daysRemaining,
    this.cycleSpent = 0,
    this.retainSpend = 0,
    this.retainProgress = 1,
    this.isRetained = true,
    this.reputationScore = 100,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? json['user_id'] ?? 0,
      username: json['username'] ?? '',
      fullName: json['full_name'] ?? json['fullname'] ?? json['username'] ?? '',
      phone: json['phone'] ?? '',
      email: json['email'],
      role: json['role'] ?? 'customer',
      membershipTier: (json['membership_tier'] ?? 'standard').toString().toLowerCase(),
      tierDisplayName: json['tier_display_name']?.toString(),
      discountPercent: double.tryParse((json['discount_percent'] ?? 0).toString()) ?? 0.0,
      completedMatches: int.tryParse((json['completed_matches'] ?? 0).toString()) ?? 0,
      tierStartedAt: json['tier_started_at']?.toString(),
      tierExpiresAt: json['tier_expires_at']?.toString(),
      daysRemaining: json['days_remaining'] != null ? int.tryParse(json['days_remaining'].toString()) : null,
      cycleSpent: double.tryParse((json['cycle_spent'] ?? 0).toString()) ?? 0.0,
      retainSpend: double.tryParse((json['retain_spend'] ?? 0).toString()) ?? 0.0,
      retainProgress: double.tryParse((json['retain_progress'] ?? 1).toString()) ?? 1.0,
      isRetained: json['is_retained'] == null ? true : (json['is_retained'] == true || json['is_retained'] == 1),
      reputationScore: int.tryParse((json['reputation_score'] ?? 100).toString()) ?? 100,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'username': username,
      'full_name': fullName,
      'phone': phone,
      'email': email,
      'role': role,
      'membership_tier': normalizedMembershipTier,
      'tier_display_name': tierDisplayName,
      'discount_percent': safeDiscountPercent,
      'completed_matches': safeCompletedMatches,
      'tier_started_at': tierStartedAt,
      'tier_expires_at': tierExpiresAt,
      'days_remaining': daysRemaining,
      'cycle_spent': safeCycleSpent,
      'retain_spend': safeRetainSpend,
      'retain_progress': safeRetainProgress,
      'is_retained': safeIsRetained,
      'reputation_score': safeReputationScore,
    };
  }

  bool get isCustomer => role == 'customer';
  bool get isStaff => role == 'staff';
  bool get isAdmin => role == 'admin';

  String get normalizedMembershipTier => (membershipTier ?? 'standard').toLowerCase();
  double get safeDiscountPercent => discountPercent ?? 0.0;
  int get safeCompletedMatches => completedMatches ?? 0;
  double get safeCycleSpent => cycleSpent ?? 0.0;
  double get safeRetainSpend => retainSpend ?? 0.0;
  double get safeRetainProgress => (retainProgress ?? 1.0).clamp(0.0, 1.0);
  bool get safeIsRetained => isRetained ?? true;
  int get safeReputationScore => reputationScore ?? 100;

  String? get formattedTierExpiryDate {
    final raw = tierExpiresAt?.trim();
    if (raw == null || raw.isEmpty) return null;
    final dt = DateTime.tryParse(raw)?.toLocal();
    if (dt == null) return null;
    final dd = dt.day.toString().padLeft(2, '0');
    final mm = dt.month.toString().padLeft(2, '0');
    return '$dd/$mm/${dt.year}';
  }

  /// Nhãn hạng hội viên đồng bộ 100% với Web Admin (ưu tiên tên cấu hình động từ DB)
  String get membershipTierLabel {
    final customName = tierDisplayName?.trim();
    final hasCustom = customName != null && customName.isNotEmpty;
    switch (normalizedMembershipTier) {
      case 'vip':
        return '👑 ${(hasCustom ? customName : 'HỘI VIÊN VIP').toUpperCase()}';
      case 'gold':
        return '🥇 ${(hasCustom ? customName : 'HỘI VIÊN VÀNG').toUpperCase()}';
      case 'silver':
        return '🥈 ${(hasCustom ? customName : 'HỘI VIÊN BẠC').toUpperCase()}';
      default:
        return (hasCustom ? customName : 'THÀNH VIÊN THƯỜNG').toUpperCase();
    }
  }
}

