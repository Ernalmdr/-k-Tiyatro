class FeedbackModel {
  final int id;
  final String subject;
  final String content;
  final bool anonymous;
  final String userName;
  final String? userEmail;
  final DateTime createdAt;

  FeedbackModel({
    required this.id,
    required this.subject,
    required this.content,
    required this.anonymous,
    required this.userName,
    this.userEmail,
    required this.createdAt,
  });

  factory FeedbackModel.fromJson(Map<String, dynamic> json) {
    return FeedbackModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      subject: json['subject'] ?? '',
      content: json['content'] ?? '',
      anonymous: json['anonymous'] ?? false,
      userName: json['userName'] ?? 'Anonim',
      userEmail: json['userEmail'],
      createdAt: DateTime.parse(json['createdAt']),
    );
  }
}
