import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/attendance_model.dart';
import '../../models/rehearsal_model.dart';
import 'admin_qr_scanner_screen.dart';
import '../feedback/feedback_screen.dart';
import '../materials/materials_screen.dart';
import '../auth/login_screen.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  final _apiService = ApiService();

  RehearsalModel? _activeRehearsal;
  List<AttendanceModel> _attendanceList = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadDashboardData();
  }

  Future<void> _loadDashboardData() async {
    setState(() => _isLoading = true);
    try {
      final rehearsals = await _apiService.getAllRehearsals();
      if (rehearsals.isNotEmpty) {
        _activeRehearsal = rehearsals.firstWhere(
          (r) => r.isActive,
          orElse: () => rehearsals.first,
        );

        final records = await _apiService.getRehearsalAttendance(_activeRehearsal!.id);
        setState(() => _attendanceList = records);
      }
    } catch (_) {
      // Local fallback preview
      setState(() {
        _activeRehearsal = RehearsalModel(
          id: 1,
          title: 'Sahne Oyunu Genel Provası',
          description: 'Salonu A (Ana Sahne Kulisi) • 2. Perde Akışı',
          location: 'Ana Sahne Kulisi',
          startTime: DateTime.now().add(const Duration(hours: 1)),
          endTime: DateTime.now().add(const Duration(hours: 4)),
          mandatory: true,
          status: 'ACTIVE',
        );
        _attendanceList = [
          AttendanceModel(
            id: 1,
            userId: 2,
            userName: 'Zeynep Yılmaz',
            studentNumber: '210101045',
            rehearsalId: 1,
            rehearsalTitle: 'Sahne Oyunu Genel Provası',
            status: 'PRESENT',
            scannedAt: DateTime.now().subtract(const Duration(minutes: 10)),
            scannedByName: 'Topluluk Yöneticisi',
          ),
        ];
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _openQrScanner() async {
    if (_activeRehearsal == null) return;
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => AdminQrScannerScreen(rehearsal: _activeRehearsal!),
      ),
    );

    if (result == true) {
      _loadDashboardData();
    }
  }

  void _handleLogout() async {
    await _apiService.logout();
    if (!mounted) return;
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.surfaceContainerLowest,
        elevation: 0,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: AppColors.primaryFixed,
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.admin_panel_settings, color: AppColors.primaryContainer, size: 20),
            ),
            const SizedBox(width: 10),
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'YÖNETİCİ PANELİ',
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.secondaryGold, letterSpacing: 1),
                ),
                Text(
                  'İKÇÜ Tiyatro Topluluğu',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppColors.primary),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.feedback_outlined, color: AppColors.primary, size: 20),
            tooltip: 'Geri Bildirimler',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const FeedbackScreen()),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.logout, color: AppColors.onSurfaceVariant, size: 20),
            tooltip: 'Çıkış Yap',
            onPressed: _handleLogout,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadDashboardData,
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                physics: const AlwaysScrollableScrollPhysics(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Aktif Prova ve Tarama Başlat Kartı
                    if (_activeRehearsal != null) ...[
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [AppColors.primary, AppColors.primaryContainer],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: const [
                            BoxShadow(
                              color: Color(0x33660B14),
                              blurRadius: 14,
                              offset: Offset(0, 6),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.between,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: AppColors.secondaryContainer,
                                    borderRadius: BorderRadius.circular(9999),
                                  ),
                                  child: const Text(
                                    'AKTİF PROVA SEANSI',
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.onSecondaryFixed,
                                    ),
                                  ),
                                ),
                                Text(
                                  DateFormat('HH:mm').format(_activeRehearsal!.startTime),
                                  style: const TextStyle(color: Colors.white70, fontSize: 13),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Text(
                              _activeRehearsal!.title,
                              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _activeRehearsal!.location,
                              style: const TextStyle(fontSize: 12, color: Colors.white70),
                            ),
                            const SizedBox(height: 16),
                            SizedBox(
                              width: double.infinity,
                              child: ElevatedButton.icon(
                                onPressed: _openQrScanner,
                                icon: const Icon(Icons.qr_code_scanner, size: 20),
                                label: const Text('Üye QR Kodunu Tara'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.secondaryGold,
                                  foregroundColor: AppColors.stageBlack,
                                  padding: const EdgeInsets.symmetric(vertical: 12),
                                  textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 18),
                    ],

                    // İstatistik Göstergeleri
                    Row(
                      children: [
                        Expanded(
                          child: _buildMetricCard(
                            title: 'Mevcut Katılım',
                            value: '${_attendanceList.length}',
                            icon: Icons.check_circle_outline,
                            color: AppColors.statusAttended,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _buildMetricCard(
                            title: 'Zorunlu Prova',
                            value: _activeRehearsal?.mandatory == true ? 'Evet' : 'Hayır',
                            icon: Icons.assignment_late_outlined,
                            color: AppColors.primaryContainer,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _buildMetricCard(
                            title: 'Durum',
                            value: 'Canlı',
                            icon: Icons.fiber_manual_record,
                            color: AppColors.secondaryGold,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),

                    // Canlı Yoklama Listesi Başlığı
                    Row(
                      mainAxisAlignment: MainAxisAlignment.between,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.list_alt, color: AppColors.primary, size: 20),
                            SizedBox(width: 6),
                            Text(
                              'Canlı Yoklama Listesi',
                              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.primary),
                            ),
                          ],
                        ),
                        Text(
                          '${_attendanceList.length} Kişi Katıldı',
                          style: const TextStyle(fontSize: 12, color: AppColors.statusAttended, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),

                    // Yoklama Kayıtları
                    if (_attendanceList.isEmpty)
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceContainerLowest,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Center(
                          child: Text(
                            'Henüz yoklama kaydı bulunmuyor. Üye QR kodunu okutarak yoklama alabilirsiniz.',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: AppColors.onSurfaceVariant, fontSize: 13),
                          ),
                        ),
                      )
                    else
                      ..._attendanceList.map((att) => _buildAttendanceRow(att)),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildMetricCard({
    required String title,
    required String value,
    required IconData icon,
    required Color color,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0x10660B14)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: color),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: color),
          ),
          const SizedBox(height: 2),
          Text(
            title,
            style: const TextStyle(fontSize: 10, color: AppColors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }

  Widget _buildAttendanceRow(AttendanceModel attendance) {
    final timeStr = DateFormat('HH:mm:ss').format(attendance.scannedAt);

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0x0F000000)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.between,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: const BoxDecoration(
                  color: Color(0xFFE6F4EA),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.check, color: AppColors.statusAttended, size: 20),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    attendance.userName,
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold),
                  ),
                  Text(
                    'Öğrenci No: ${attendance.studentNumber ?? "-"} • $timeStr',
                    style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant),
                  ),
                ],
              ),
            ],
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: const Color(0xFFE6F4EA),
              borderRadius: BorderRadius.circular(20),
            ),
            child: const Text(
              'KATILDI',
              style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.statusAttended),
            ),
          ),
        ],
      ),
    );
  }
}
