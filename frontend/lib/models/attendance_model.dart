class QrTokenData {
  final String qrToken;
  final int rehearsalId;
  final String rehearsalTitle;
  final String memberName;
  final int expiresInSeconds;
  final DateTime expiresAt;

  QrTokenData({
    required this.qrToken,
    required this.rehearsalId,
    required this.rehearsalTitle,
    required this.memberName,
    required this.expiresInSeconds,
    required this.expiresAt,
  });

  factory QrTokenData.fromJson(Map<String, dynamic> json) {
    return QrTokenData(
      qrToken: json['qrToken'] ?? '',
      rehearsalId: json['rehearsalId'] is int ? json['rehearsalId'] : int.parse(json['rehearsalId'].toString()),
      rehearsalTitle: json['rehearsalTitle'] ?? '',
      memberName: json['memberName'] ?? '',
      expiresInSeconds: json['expiresInSeconds'] ?? 90,
      expiresAt: DateTime.parse(json['expiresAt']),
    );
  }
}

class AttendanceModel {
  final int id;
  final int userId;
  final String userName;
  final String? studentNumber;
  final int rehearsalId;
  final String rehearsalTitle;
  final String status; // PRESENT, EXCUSED, ABSENT
  final DateTime scannedAt;
  final String? scannedByName;
  final String? notes;

  AttendanceModel({
    required this.id,
    required this.userId,
    required this.userName,
    this.studentNumber,
    required this.rehearsalId,
    required this.rehearsalTitle,
    required this.status,
    required this.scannedAt,
    this.scannedByName,
    this.notes,
  });

  factory AttendanceModel.fromJson(Map<String, dynamic> json) {
    return AttendanceModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      userId: json['userId'] is int ? json['userId'] : int.parse(json['userId'].toString()),
      userName: json['userName'] ?? '',
      studentNumber: json['studentNumber'],
      rehearsalId: json['rehearsalId'] is int ? json['rehearsalId'] : int.parse(json['rehearsalId'].toString()),
      rehearsalTitle: json['rehearsalTitle'] ?? '',
      status: json['status'] ?? 'PRESENT',
      scannedAt: DateTime.parse(json['scannedAt']),
      scannedByName: json['scannedByName'],
      notes: json['notes'],
    );
  }
}
