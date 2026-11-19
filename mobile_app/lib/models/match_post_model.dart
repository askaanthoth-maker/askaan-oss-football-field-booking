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
  });

  factory MatchPostModel.fromJson(Map<String, dynamic> json) {
    return MatchPostModel(
      id: json['id'] is int ? json['id'] : int.tryParse(json['id']?.toString() ?? '0') ?? 0,
      customerId: json['customer_id'] is int ? json['customer_id'] : int.tryParse(json['customer_id']?.toString() ?? ''),
      bookingId: json['booking_id'] is int ? json['booking_id'] : int.tryParse(json['booking_id']?.toString() ?? ''),
      pitchId: json['pitch_id'] is int ? json['pitch_id'] : int.tryParse(json['pitch_id']?.toString() ?? ''),
      postType: json['post_type']?.toString() ?? 'team_vs_team',
      title: json['title']?.toString() ?? 'Kèo đá giao hữu',
      matchDate: json['match_date']?.toString().split('T').first.trim() ?? '',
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
    );
  }

  bool get isOpen => status == 'open';
  bool get isMatched => status == 'matched';
  bool get isExpired => status == 'expired';
  bool get isTeamVsTeam => postType == 'team_vs_team';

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

