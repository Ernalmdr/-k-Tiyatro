class UserModel {
  final int id;
  final String email;
  final String fullName;
  final String? studentNumber;
  final String? phone;
  final String role; // "MEMBER" or "ADMIN"
  final bool active;

  UserModel({
    required this.id,
    required this.email,
    required this.fullName,
    this.studentNumber,
    this.phone,
    required this.role,
    required this.active,
  });

  bool get isAdmin => role == 'ADMIN';
  bool get isMember => role == 'MEMBER';

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      email: json['email'] ?? '',
      fullName: json['fullName'] ?? '',
      studentNumber: json['studentNumber'],
      phone: json['phone'],
      role: json['role'] ?? 'MEMBER',
      active: json['active'] ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'fullName': fullName,
      'studentNumber': studentNumber,
      'phone': phone,
      'role': role,
      'active': active,
    };
  }
}
