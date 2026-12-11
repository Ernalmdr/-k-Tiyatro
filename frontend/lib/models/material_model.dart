class MaterialModel {
  final int id;
  final String title;
  final String? description;
  final String fileUrl;
  final String fileType;
  final String category;
  final String? uploadedByName;
  final DateTime createdAt;

  MaterialModel({
    required this.id,
    required this.title,
    this.description,
    required this.fileUrl,
    required this.fileType,
    required this.category,
    this.uploadedByName,
    required this.createdAt,
  });

  factory MaterialModel.fromJson(Map<String, dynamic> json) {
    return MaterialModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      title: json['title'] ?? '',
      description: json['description'],
      fileUrl: json['fileUrl'] ?? '',
      fileType: json['fileType'] ?? 'PDF',
      category: json['category'] ?? 'ACTING',
      uploadedByName: json['uploadedByName'],
      createdAt: DateTime.parse(json['createdAt']),
    );
  }
}
