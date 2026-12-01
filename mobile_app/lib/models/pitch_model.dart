class PitchImageModel {
  final int id;
  final String imageUrl;
  final String? caption;

  PitchImageModel({
    required this.id,
    required this.imageUrl,
    this.caption,
  });

  factory PitchImageModel.fromJson(Map<String, dynamic> json) {
    return PitchImageModel(
      id: json['id'] ?? 0,
      imageUrl: json['image_url'] ?? '',
      caption: json['caption'],
    );
  }
}

class PitchReviewModel {
  final int id;
  final int rating;
  final String? comment;
  final String reviewerName;
  final String createdAt;

  PitchReviewModel({
    required this.id,
    required this.rating,
    this.comment,
    required this.reviewerName,
    required this.createdAt,
  });

  factory PitchReviewModel.fromJson(Map<String, dynamic> json) {
    return PitchReviewModel(
      id: json['id'] ?? 0,
      rating: json['rating'] ?? 5,
      comment: json['comment'],
      reviewerName: json['reviewer_name'] ?? json['full_name'] ?? 'Khách hàng',
      createdAt: json['created_at'] ?? '',
    );
  }
}

class PitchModel {
  final int id;
  final String name;
  final String type; // '5' hoặc '7'
  final double priceDefault;
  final String status; // 'active', 'maintenance'
  final String? description;
  final String? image;
  final double averageRating;
  final int reviewCount;
  final List<PitchImageModel> images;
  final List<PitchReviewModel> reviews;
  // Thông số kỹ thuật động & địa chỉ cụm sân (ST-25 — nullable an toàn Hot Reload)
  final String? specSize;
  final String? specGrass;
  final String? specLighting;
  final String? specNetting;
  final String? venueAddress;
  final String? venueGoogleMapsUrl;
  // Mô hình Sân Gộp / Liên kết 2 chiều (ST-32 — nullable an toàn Hot Reload)
  final bool? isComposite;
  final List<int>? linkedPitchIds;
  final List<String>? linkedPitchNames;

  PitchModel({
    required this.id,
    required this.name,
    required this.type,
    required this.priceDefault,
    required this.status,
    this.description,
    this.image,
    this.averageRating = 5.0,
    this.reviewCount = 0,
    this.images = const [],
    this.reviews = const [],
    this.specSize,
    this.specGrass,
    this.specLighting,
    this.specNetting,
    this.venueAddress,
    this.venueGoogleMapsUrl,
    this.isComposite = false,
    this.linkedPitchIds,
    this.linkedPitchNames,
  });

  factory PitchModel.fromJson(Map<String, dynamic> json) {
    final imagesList = (json['images'] as List?)
            ?.map((item) => PitchImageModel.fromJson(item))
            .toList() ??
        [];

    final reviewsList = (json['reviews'] as List?)
            ?.map((item) => PitchReviewModel.fromJson(item))
            .toList() ??
        [];

    final linkedIds = (json['linked_pitch_ids'] as List?)
        ?.map((e) => int.tryParse(e.toString()) ?? 0)
        .where((n) => n > 0)
        .toList();
    final linkedNames = (json['linked_pitch_names'] as List?)
        ?.map((e) => e.toString())
        .where((s) => s.isNotEmpty)
        .toList();

    return PitchModel(
      id: json['id'] ?? 0,
      name: json['name'] ?? '',
      type: json['type']?.toString() ?? '5',
      priceDefault: double.tryParse(json['price_default']?.toString() ?? '0') ?? 0.0,
      status: json['status'] ?? 'active',
      description: json['description'],
      image: json['avatar_url'] ?? json['image'] ?? json['avatar'],
      averageRating: double.tryParse((json['rating_stats']?['average_rating'] ?? json['average_rating'])?.toString() ?? '5.0') ?? 5.0,
      reviewCount: int.tryParse((json['rating_stats']?['total_reviews'] ?? json['total_reviews'] ?? json['review_count'])?.toString() ?? '0') ?? 0,
      images: imagesList,
      reviews: reviewsList,
      specSize: json['spec_size']?.toString(),
      specGrass: json['spec_grass']?.toString(),
      specLighting: json['spec_lighting']?.toString(),
      specNetting: json['spec_netting']?.toString(),
      venueAddress: json['venue_address']?.toString(),
      venueGoogleMapsUrl: json['venue_google_maps_url']?.toString(),
      isComposite: json['is_composite'] == true || (linkedIds != null && linkedIds.isNotEmpty),
      linkedPitchIds: linkedIds,
      linkedPitchNames: linkedNames,
    );
  }

  bool get safeIsComposite => isComposite == true || (linkedPitchNames != null && linkedPitchNames!.isNotEmpty);

  bool get isMaintenance => status == 'maintenance';
}

