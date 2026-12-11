import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../../models/user_model.dart';
import '../../models/rehearsal_model.dart';
import '../../models/event_model.dart';
import '../../models/attendance_model.dart';
import '../../models/material_model.dart';
import '../../models/quiz_model.dart';
import '../../models/feedback_model.dart';

class ApiService {
  // Singleton pattern
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  // Local development backend URL (Can be overridden)
  String baseUrl = 'http://10.0.2.2:8080/api/v1'; // Default for Android emulator. Use http://localhost:8080 for web/desktop

  String? _authToken;
  UserModel? _currentUser;

  String? get token => _authToken;
  UserModel? get currentUser => _currentUser;
  bool get isAuthenticated => _authToken != null && _currentUser != null;

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_authToken != null) 'Authorization': 'Bearer $_authToken',
      };

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    _authToken = prefs.getString('auth_token');
    final userJson = prefs.getString('current_user');
    if (userJson != null) {
      _currentUser = UserModel.fromJson(jsonDecode(userJson));
    }
  }

  // --------------------------------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------------------------------
  Future<UserModel> login(String email, String password) async {
    final url = Uri.parse('$baseUrl/auth/login');
    final response = await http.post(
      url,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      _authToken = data['token'];
      _currentUser = UserModel.fromJson(data['user']);

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('auth_token', _authToken!);
      await prefs.setString('current_user', jsonEncode(_currentUser!.toJson()));

      return _currentUser!;
    } else {
      final err = jsonDecode(utf8.decode(response.bodyBytes));
      throw Exception(err['message'] ?? 'Giriş yapılamadı.');
    }
  }

  Future<UserModel> register({
    required String email,
    required String password,
    required String fullName,
    String? studentNumber,
    String? phone,
  }) async {
    final url = Uri.parse('$baseUrl/auth/register');
    final response = await http.post(
      url,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email,
        'password': password,
        'fullName': fullName,
        'studentNumber': studentNumber,
        'phone': phone,
      }),
    );

    if (response.statusCode == 201) {
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      _authToken = data['token'];
      _currentUser = UserModel.fromJson(data['user']);

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('auth_token', _authToken!);
      await prefs.setString('current_user', jsonEncode(_currentUser!.toJson()));

      return _currentUser!;
    } else {
      final err = jsonDecode(utf8.decode(response.bodyBytes));
      throw Exception(err['message'] ?? 'Kayıt işlemi başarısız.');
    }
  }

  Future<void> logout() async {
    _authToken = null;
    _currentUser = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
    await prefs.remove('current_user');
  }

  // --------------------------------------------------------------------------
  // REHEARSALS (PROVALAR)
  // --------------------------------------------------------------------------
  Future<List<RehearsalModel>> getUpcomingRehearsals() async {
    final url = Uri.parse('$baseUrl/rehearsals?upcomingOnly=true');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => RehearsalModel.fromJson(item)).toList();
    }
    throw Exception('Provalar yüklenemedi.');
  }

  Future<List<RehearsalModel>> getAllRehearsals() async {
    final url = Uri.parse('$baseUrl/rehearsals');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => RehearsalModel.fromJson(item)).toList();
    }
    throw Exception('Provalar yüklenemedi.');
  }

  Future<RehearsalModel> createRehearsal({
    required String title,
    String? description,
    required String location,
    required DateTime startTime,
    required DateTime endTime,
    bool mandatory = true,
    String? notes,
  }) async {
    final url = Uri.parse('$baseUrl/rehearsals');
    final response = await http.post(
      url,
      headers: _headers,
      body: jsonEncode({
        'title': title,
        'description': description,
        'location': location,
        'startTime': startTime.toIso8601String(),
        'endTime': endTime.toIso8601String(),
        'mandatory': mandatory,
        'notes': notes,
      }),
    );

    if (response.statusCode == 201) {
      return RehearsalModel.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    }
    final err = jsonDecode(utf8.decode(response.bodyBytes));
    throw Exception(err['message'] ?? 'Prova oluşturulamadı.');
  }

  // --------------------------------------------------------------------------
  // EVENTS (ETKİNLİKLER)
  // --------------------------------------------------------------------------
  Future<List<EventModel>> getUpcomingEvents() async {
    final url = Uri.parse('$baseUrl/events?upcomingOnly=true');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => EventModel.fromJson(item)).toList();
    }
    throw Exception('Etkinlikler yüklenemedi.');
  }

  Future<EventModel> createEvent({
    required String title,
    String? description,
    required String location,
    required DateTime startTime,
    required DateTime endTime,
    String eventType = 'STAGE_PLAY',
  }) async {
    final url = Uri.parse('$baseUrl/events');
    final response = await http.post(
      url,
      headers: _headers,
      body: jsonEncode({
        'title': title,
        'description': description,
        'location': location,
        'startTime': startTime.toIso8601String(),
        'endTime': endTime.toIso8601String(),
        'eventType': eventType,
      }),
    );

    if (response.statusCode == 201) {
      return EventModel.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    }
    final err = jsonDecode(utf8.decode(response.bodyBytes));
    throw Exception(err['message'] ?? 'Etkinlik oluşturulamadı.');
  }

  // --------------------------------------------------------------------------
  // QR ATTENDANCE (YOKLAMA SİSTEMİ)
  // --------------------------------------------------------------------------
  Future<QrTokenData> generateAttendanceQr(int rehearsalId) async {
    final url = Uri.parse('$baseUrl/attendance/generate-qr?rehearsalId=$rehearsalId');
    final response = await http.post(url, headers: _headers);

    if (response.statusCode == 200) {
      return QrTokenData.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    } else {
      final err = jsonDecode(utf8.decode(response.bodyBytes));
      throw Exception(err['message'] ?? 'QR kod oluşturulamadı.');
    }
  }

  Future<AttendanceModel> scanAttendanceQr(String qrToken, int rehearsalId) async {
    final url = Uri.parse('$baseUrl/attendance/scan');
    final response = await http.post(
      url,
      headers: _headers,
      body: jsonEncode({
        'qrToken': qrToken,
        'rehearsalId': rehearsalId,
      }),
    );

    if (response.statusCode == 201) {
      return AttendanceModel.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    } else {
      final err = jsonDecode(utf8.decode(response.bodyBytes));
      throw Exception(err['message'] ?? 'Yoklama doğrulanamadı.');
    }
  }

  Future<List<AttendanceModel>> getMyAttendanceHistory() async {
    final url = Uri.parse('$baseUrl/attendance/my-history');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => AttendanceModel.fromJson(item)).toList();
    }
    throw Exception('Yoklama geçmişi yüklenemedi.');
  }

  Future<List<AttendanceModel>> getRehearsalAttendance(int rehearsalId) async {
    final url = Uri.parse('$baseUrl/attendance/rehearsal/$rehearsalId');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => AttendanceModel.fromJson(item)).toList();
    }
    throw Exception('Yoklama listesi yüklenemedi.');
  }

  // --------------------------------------------------------------------------
  // EDUCATIONAL MATERIALS
  // --------------------------------------------------------------------------
  Future<List<MaterialModel>> getMaterials({String? category}) async {
    final query = category != null ? '?category=$category' : '';
    final url = Uri.parse('$baseUrl/materials$query');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => MaterialModel.fromJson(item)).toList();
    }
    throw Exception('Materyaller yüklenemedi.');
  }

  Future<MaterialModel> createMaterial({
    required String title,
    String? description,
    required String fileUrl,
    String fileType = 'PDF',
    String category = 'ACTING',
  }) async {
    final url = Uri.parse('$baseUrl/materials');
    final response = await http.post(
      url,
      headers: _headers,
      body: jsonEncode({
        'title': title,
        'description': description,
        'fileUrl': fileUrl,
        'fileType': fileType,
        'category': category,
      }),
    );

    if (response.statusCode == 201) {
      return MaterialModel.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    }
    final err = jsonDecode(utf8.decode(response.bodyBytes));
    throw Exception(err['message'] ?? 'Materyal eklenemedi.');
  }

  // --------------------------------------------------------------------------
  // QUIZ (BİLGİ YARIŞMASI)
  // --------------------------------------------------------------------------
  Future<List<QuizQuestionModel>> getQuizQuestions() async {
    final url = Uri.parse('$baseUrl/quiz/questions');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => QuizQuestionModel.fromJson(item)).toList();
    }
    throw Exception('Yarışma soruları yüklenemedi.');
  }

  Future<QuizResultModel> submitQuiz(List<Map<String, dynamic>> answers) async {
    final url = Uri.parse('$baseUrl/quiz/submit');
    final response = await http.post(
      url,
      headers: _headers,
      body: jsonEncode({'answers': answers}),
    );

    if (response.statusCode == 200) {
      return QuizResultModel.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    } else {
      final err = jsonDecode(utf8.decode(response.bodyBytes));
      throw Exception(err['message'] ?? 'Yarışma gönderilemedi.');
    }
  }

  // --------------------------------------------------------------------------
  // FEEDBACK (GERİ BİLDİRİM)
  // --------------------------------------------------------------------------
  Future<FeedbackModel> sendFeedback({
    required String subject,
    required String content,
    required bool anonymous,
  }) async {
    final url = Uri.parse('$baseUrl/feedback');
    final response = await http.post(
      url,
      headers: _headers,
      body: jsonEncode({
        'subject': subject,
        'content': content,
        'anonymous': anonymous,
      }),
    );

    if (response.statusCode == 201) {
      return FeedbackModel.fromJson(jsonDecode(utf8.decode(response.bodyBytes)));
    } else {
      final err = jsonDecode(utf8.decode(response.bodyBytes));
      throw Exception(err['message'] ?? 'Geri bildirim gönderilemedi.');
    }
  }

  Future<List<FeedbackModel>> getAllFeedback() async {
    final url = Uri.parse('$baseUrl/feedback/all');
    final response = await http.get(url, headers: _headers);

    if (response.statusCode == 200) {
      final List list = jsonDecode(utf8.decode(response.bodyBytes));
      return list.map((item) => FeedbackModel.fromJson(item)).toList();
    }
    throw Exception('Geri bildirimler yüklenemedi.');
  }
}
