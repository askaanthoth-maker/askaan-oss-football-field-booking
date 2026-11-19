class UserModel {
  final int id;
  final String username;
  final String fullName;
  final String phone;
  final String? email;
  final String role; // 'admin', 'staff', 'customer'
  final String? membershipTier; // 'standard', 'silver', 'gold', 'vip' (nullable an toàn khi Hot Reload / cache cũ)

  UserModel({
    required this.id,
    required this.username,
    required this.fullName,
    required this.phone,
    this.email,
    required this.role,
    this.membershipTier = 'standard',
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
    };
  }

  bool get isCustomer => role == 'customer';
  bool get isStaff => role == 'staff';
  bool get isAdmin => role == 'admin';

  String get normalizedMembershipTier => (membershipTier ?? 'standard').toLowerCase();

  /// Nhãn hạng hội viên đồng bộ 100% với Web Admin
  String get membershipTierLabel {
    switch (normalizedMembershipTier) {
      case 'vip':
        return '👑 HỘI VIÊN VIP';
      case 'gold':
        return '🥇 HỘI VIÊN VÀNG';
      case 'silver':
        return '🥈 HỘI VIÊN BẠC';
      default:
        return 'THÀNH VIÊN THƯỜNG';
    }
  }
}

