class MatchPostModel {
  final int id;
  final int? customerId;
  final int? bookingId;
  final int? pitchId;
  final String postType; // 'team_vs_team' | 'need_players'
  final String title;
  final String matchDate;
  final String startTime;
  final String? endTime;
  final String pitchName;
  final String? pitchType;
  final String? pitchAddress;
  final String? googleMapsUrl;
  final double? latitude;
  final double? longitude;
  final String priceShareType;
  final String skillLevel; // 'vui_ve' | 'trung_binh' | 'kha' | 'ban_chuyen'
  final String? positionsNeeded;
  final String contactName;
  final String contactPhone;
  final String? zaloLink;
  final String? facebookLink;
  final String? description;
  final String status; // 'open' | 'matched' | 'expired'
  final String? authorName;
  final String? authorAvatar;
  final String? pitchAvatar;
  final String? createdAt;
  // ST-41: Số lượng tuyển, điểm uy tín, cọc tiền & danh sách tham gia (nullable an toàn khi Hot Reload)
  final int? slotsNeeded;
  final int? slotsFilled;
  final double? depositAmount;
  final String? depositInfo;
  final int? authorReputation;
  final List<Map<String, dynamic>>? participants;

  MatchPostModel({
    required this.id,
    this.customerId,
    this.bookingId,
    this.pitchId,
    required this.postType,
    required this.title,
    required this.matchDate,
    required this.startTime,
    this.endTime,
    required this.pitchName,
    this.pitchType,
    this.pitchAddress,
    this.googleMapsUrl,
    this.latitude,
    this.longitude,
    required this.priceShareType,
    required this.skillLevel,
    this.positionsNeeded,
    required this.contactName,
    required this.contactPhone,
    this.zaloLink,
    this.facebookLink,
    this.description,
    required this.status,
    this.authorName,
    this.authorAvatar,
    this.pitchAvatar,
    this.createdAt,
    this.slotsNeeded,
    this.slotsFilled,
    this.depositAmount,
    this.depositInfo,
    this.authorReputation,
    this.participants,
  });

  static String _parseLocalDate(dynamic raw) {
    if (raw == null) return '';
    final s = raw.toString().trim();
    if (s.isEmpty) return '';
    if (s.contains('T')) {
      final dt = DateTime.tryParse(s);
      if (dt != null) {
        final local = dt.toLocal();
        final y = local.year.toString().padLeft(4, '0');
        final m = local.month.toString().padLeft(2, '0');
        final d = local.day.toString().padLeft(2, '0');
        return '$y-$m-$d';
      }
    }
    return s.split('T').first.trim();
  }

  factory MatchPostModel.fromJson(Map<String, dynamic> json) {
    List<Map<String, dynamic>>? parsedParts;
    if (json['participants'] is List) {
      parsedParts = (json['participants'] as List)
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    }
    return MatchPostModel(
      id: json['id'] is int ? json['id'] : int.tryParse(json['id']?.toString() ?? '0') ?? 0,
      customerId: json['customer_id'] is int ? json['customer_id'] : int.tryParse(json['customer_id']?.toString() ?? ''),
      bookingId: json['booking_id'] is int ? json['booking_id'] : int.tryParse(json['booking_id']?.toString() ?? ''),
      pitchId: json['pitch_id'] is int ? json['pitch_id'] : int.tryParse(json['pitch_id']?.toString() ?? ''),
      postType: json['post_type']?.toString() ?? 'team_vs_team',
      title: json['title']?.toString() ?? 'Kèo đá giao hữu',
      matchDate: _parseLocalDate(json['match_date']),
      startTime: json['start_time']?.toString().trim() ?? '',
      endTime: json['end_time']?.toString().trim(),
      pitchName: json['pitch_name']?.toString() ?? json['linked_pitch_name']?.toString() ?? 'Sân bóng',
      pitchType: json['pitch_type']?.toString() ?? 'Sân 5',
      pitchAddress: json['pitch_address']?.toString(),
      googleMapsUrl: json['google_maps_url']?.toString(),
      latitude: json['latitude'] != null ? double.tryParse(json['latitude'].toString()) : null,
      longitude: json['longitude'] != null ? double.tryParse(json['longitude'].toString()) : null,
      priceShareType: json['price_share_type']?.toString() ?? '50_50',
      skillLevel: json['skill_level']?.toString() ?? 'medium',
      positionsNeeded: json['positions_needed']?.toString(),
      contactName: json['contact_name']?.toString() ?? json['author_name']?.toString() ?? 'Đội trưởng',
      contactPhone: json['contact_phone']?.toString() ?? '',
      zaloLink: json['zalo_link']?.toString(),
      facebookLink: json['facebook_link']?.toString(),
      description: json['description']?.toString(),
      status: json['status']?.toString() ?? 'open',
      authorName: json['author_name']?.toString(),
      authorAvatar: json['author_avatar']?.toString(),
      pitchAvatar: json['pitch_avatar']?.toString(),
      createdAt: json['created_at']?.toString(),
      slotsNeeded: int.tryParse((json['slots_needed'] ?? 1).toString()) ?? 1,
      slotsFilled: int.tryParse((json['slots_filled'] ?? 0).toString()) ?? 0,
      depositAmount: double.tryParse((json['deposit_amount'] ?? 0).toString()) ?? 0.0,
      depositInfo: json['deposit_info']?.toString(),
      authorReputation: int.tryParse((json['author_reputation'] ?? 100).toString()) ?? 100,
      participants: parsedParts,
    );
  }

  bool get isOpen => status == 'open';
  bool get isMatched => status == 'matched';
  bool get isExpired => status == 'expired';
  bool get isTeamVsTeam => postType == 'team_vs_team';
  int get safeSlotsNeeded => (slotsNeeded ?? 1) < 1 ? 1 : (slotsNeeded ?? 1);
  int get safeSlotsFilled => slotsFilled ?? 0;
  double get safeDepositAmount => depositAmount ?? 0.0;
  int get safeAuthorReputation => authorReputation ?? 100;
  List<Map<String, dynamic>> get safeParticipants => participants ?? const [];

  String get priceShareLabel {
    switch (priceShareType.trim().toLowerCase()) {
      case '50_50':
        return 'Chia đôi (50/50)';
      case 'loser_all':
      case 'loser_pays_all':
        return 'Thua chịu hết (100%)';
      case 'loser_60_40':
      case 'loser_pays_more':
        return 'Thua chịu 60/40';
      case 'host_free':
        return 'Chủ nhà bao sân';
      case 'per_person':
        return 'Chia tiền đầu người';
      case 'free':
        return 'Miễn phí';
      default:
        return priceShareType.trim().isNotEmpty ? priceShareType.trim() : 'Thỏa thuận';
    }
  }

  String get skillLevelLabel {
    switch (skillLevel.trim().toLowerCase()) {
      case 'vui_ve':
      case 'fun':
        return 'Vui vẻ / Dưỡng sinh';
      case 'trung_binh':
      case 'medium':
        return 'Trung bình';
      case 'kha':
      case 'good':
        return 'Khá';
      case 'ban_chuyen':
      case 'pro':
        return 'Bán chuyên / Phủi cứng';
      default:
        return 'Tự do';
    }
  }
}

