class RehearsalModel {
  final int id;
  final String title;
  final String? description;
  final String location;
  final DateTime startTime;
  final DateTime endTime;
  final bool mandatory;
  final String status; // SCHEDULED, ACTIVE, COMPLETED, CANCELLED
  final String? notes;
  final String? createdByName;

  RehearsalModel({
    required this.id,
    required this.title,
    this.description,
    required this.location,
    required this.startTime,
    required this.endTime,
    required this.mandatory,
    required this.status,
    this.notes,
    this.createdByName,
  });

  bool get isActive => status == 'ACTIVE';

  factory RehearsalModel.fromJson(Map<String, dynamic> json) {
    return RehearsalModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      title: json['title'] ?? '',
      description: json['description'],
      location: json['location'] ?? '',
      startTime: DateTime.parse(json['startTime']),
      endTime: DateTime.parse(json['endTime']),
      mandatory: json['mandatory'] ?? true,
      status: json['status'] ?? 'SCHEDULED',
      notes: json['notes'],
      createdByName: json['createdByName'],
    );
  }
}
