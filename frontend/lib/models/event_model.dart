class EventModel {
  final int id;
  final String title;
  final String? description;
  final String location;
  final DateTime startTime;
  final DateTime endTime;
  final String eventType;
  final String? posterUrl;
  final String? createdByName;

  EventModel({
    required this.id,
    required this.title,
    this.description,
    required this.location,
    required this.startTime,
    required this.endTime,
    required this.eventType,
    this.posterUrl,
    this.createdByName,
  });

  factory EventModel.fromJson(Map<String, dynamic> json) {
    return EventModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      title: json['title'] ?? '',
      description: json['description'],
      location: json['location'] ?? '',
      startTime: DateTime.parse(json['startTime']),
      endTime: DateTime.parse(json['endTime']),
      eventType: json['eventType'] ?? 'STAGE_PLAY',
      posterUrl: json['posterUrl'],
      createdByName: json['createdByName'],
    );
  }
}
