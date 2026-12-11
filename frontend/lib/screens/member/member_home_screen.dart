import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/rehearsal_model.dart';
import '../../models/user_model.dart';
import '../calendar/calendar_screen.dart';
import '../materials/materials_screen.dart';
import '../quiz/quiz_screen.dart';
import '../feedback/feedback_screen.dart';
import 'member_qr_screen.dart';
import '../auth/login_screen.dart';

class MemberHomeScreen extends StatefulWidget {
  const MemberHomeScreen({super.key});

  @override
  State<MemberHomeScreen> createState() => _MemberHomeScreenState();
}

class _MemberHomeScreenState extends State<MemberHomeScreen> {
  final _apiService = ApiService();
  int _currentIndex = 0;
  List<RehearsalModel> _rehearsals = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    try {
      final list = await _apiService.getUpcomingRehearsals();
      setState(() => _rehearsals = list);
    } catch (_) {
      // Mock data fallback if backend is not yet started locally
      setState(() {
        _rehearsals = [
          RehearsalModel(
            id: 1,
            title: 'Sahne Oyunu Genel Provası',
            description: 'Salonu A (Ana Sahne Kulisi) • 2. Perde Akışı',
            location: 'Ana Sahne Kulisi',
            startTime: DateTime.now().add(const Duration(hours: 2)),
            endTime: DateTime.now().add(const Duration(hours: 5)),
            mandatory: true,
            status: 'ACTIVE',
          ),
          RehearsalModel(
            id: 2,
            title: 'Reji & Diksiyon Çalışması',
            description: '1. Perde diyalogları ve sahne yerleşimi',
            location: 'Prova Salonu 2',
            startTime: DateTime.now().add(const Duration(days: 2)),
            endTime: DateTime.now().add(const Duration(days: 2, hours: 3)),
            mandatory: false,
            status: 'SCHEDULED',
          ),
        ];
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _onNavTap(int index) {
    if (index == 2) {
      // Elevated Center Action: QR Yoklama Kodu
      _openActiveRehearsalQr();
      return;
    }
    setState(() => _currentIndex = index);
  }

  void _openActiveRehearsalQr() {
    if (_rehearsals.isNotEmpty) {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => MemberQrScreen(rehearsal: _rehearsals.first),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Aktif prova bulunamadı.')),
      );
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
    final user = _apiService.currentUser ??
        UserModel(
          id: 1,
          email: 'zeynep@ikcu.edu.tr',
          fullName: 'Zeynep Yılmaz',
          role: 'MEMBER',
          active: true,
        );

    // Navigation Views
    Widget bodyContent;
    switch (_currentIndex) {
      case 1:
        bodyContent = const CalendarScreen();
        break;
      case 3:
        bodyContent = const MaterialsScreen();
        break;
      case 4:
        bodyContent = const FeedbackScreen();
        break;
      case 0:
      default:
        bodyContent = _buildHomeContent(user);
    }

    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: AppColors.surface.withOpacity(0.95),
        elevation: 0,
        title: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: AppColors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.theater_comedy, color: AppColors.primaryContainer, size: 22),
            ),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'İKÇÜ TİYATRO',
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.secondaryGold, letterSpacing: 1),
                ),
                Text(
                  _currentIndex == 0 ? 'Ana Sayfa' : (_currentIndex == 1 ? 'Takvim' : (_currentIndex == 3 ? 'Materyaller' : 'Geri Bildirim')),
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.primary),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout, color: AppColors.onSurfaceVariant, size: 20),
            onPressed: _handleLogout,
            tooltip: 'Çıkış Yap',
          ),
        ],
      ),
      body: bodyContent,
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: _onNavTap,
        type: BottomNavigationBarType.fixed,
        backgroundColor: AppColors.surfaceContainerLowest,
        selectedItemColor: AppColors.primaryContainer,
        unselectedItemColor: AppColors.onSurfaceVariant.withOpacity(0.6),
        selectedFontSize: 11,
        unselectedFontSize: 10,
        items: [
          const BottomNavigationBarItem(
            icon: Icon(Icons.home_outlined),
            activeIcon: Icon(Icons.home),
            label: 'Ana Sayfa',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.calendar_month_outlined),
            activeIcon: Icon(Icons.calendar_month),
            label: 'Takvim',
          ),
          BottomNavigationBarItem(
            icon: Container(
              padding: const EdgeInsets.all(8),
              decoration: const BoxDecoration(
                color: AppColors.primaryContainer,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.qr_code, color: Colors.white, size: 20),
            ),
            label: 'QR Kodum',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.menu_book_outlined),
            activeIcon: Icon(Icons.menu_book),
            label: 'Materyaller',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.rate_review_outlined),
            activeIcon: Icon(Icons.rate_review),
            label: 'Görüş Bildir',
          ),
        ],
      ),
    );
  }

  Widget _buildHomeContent(UserModel user) {
    return RefreshIndicator(
      onRefresh: _loadData,
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Selamlama ve Üye Statüsü
            Row(
              mainAxisAlignment: MainAxisAlignment.between,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'İKÇÜ TİYATRO TOPLULUĞU',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.secondaryGold, letterSpacing: 1),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Merhaba, ${user.fullName.split(" ").first}',
                      style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppColors.primary),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: AppColors.secondaryContainer,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Text(
                          'Repertuar Dönemi • Aktif Oyuncu',
                          style: TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.theater_comedy, size: 14, color: AppColors.secondaryGold),
                      SizedBox(width: 4),
                      Text('Üye', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Öne Çıkan Hero Banner (Tiyatroyu Daha Yakından Deneyimle)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [AppColors.primary, AppColors.primaryContainer],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x26660B14),
                    blurRadius: 12,
                    offset: Offset(0, 6),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.auto_awesome, color: AppColors.secondaryFixed, size: 14),
                      SizedBox(width: 6),
                      Text(
                        'SAHNE SENİ ÇAĞIRIYOR',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: AppColors.secondaryFixed,
                          letterSpacing: 1.2,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Tiyatroyu Daha Yakından Deneyimle',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Yeni oyun projeleri, atölyeler ve prova takvimi seni bekliyor.',
                    style: TextStyle(fontSize: 12, color: Colors.white70),
                  ),
                  const SizedBox(height: 12),
                  ElevatedButton.icon(
                    onPressed: _openActiveRehearsalQr,
                    icon: const Icon(Icons.qr_code, size: 16),
                    label: const Text('Aktif Prova QR Kodu Aç'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.secondaryContainer,
                      foregroundColor: AppColors.onSecondaryFixed,
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Hızlı Aksiyon Kısayolları (Grid)
            Row(
              children: [
                Expanded(
                  child: _buildActionTile(
                    icon: Icons.qr_code_scanner,
                    title: 'QR Giriş',
                    subtitle: 'Yoklama Kodu',
                    color: AppColors.primaryFixed,
                    iconColor: AppColors.primaryContainer,
                    onTap: _openActiveRehearsalQr,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _buildActionTile(
                    icon: Icons.menu_book,
                    title: 'Metinler',
                    subtitle: 'Eğitim Notları',
                    color: AppColors.secondaryFixed,
                    iconColor: AppColors.secondary,
                    onTap: () => setState(() => _currentIndex = 3),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _buildActionTile(
                    icon: Icons.psychology,
                    title: 'Yarışma',
                    subtitle: 'Tiyatro Testi',
                    color: AppColors.surfaceContainerHigh,
                    iconColor: AppColors.primary,
                    onTap: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const QuizScreen()),
                      );
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 22),

            // Yaklaşan Provalar Başlığı
            Row(
              mainAxisAlignment: MainAxisAlignment.between,
              children: [
                const Row(
                  children: [
                    Icon(Icons.event, color: AppColors.primary, size: 20),
                    SizedBox(width: 6),
                    Text(
                      'Yaklaşan Provalar',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primary),
                    ),
                  ],
                ),
                TextButton(
                  onPressed: () => setState(() => _currentIndex = 1),
                  child: const Text('Tümünü Gör', style: TextStyle(color: AppColors.primaryContainer)),
                ),
              ],
            ),
            const SizedBox(height: 8),

            // Prova Kartları Listesi
            if (_isLoading)
              const Center(child: Padding(padding: EdgeInsets.all(32), child: CircularProgressIndicator()))
            else if (_rehearsals.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: Text('Planlanan prova bulunmamaktadır.')),
              )
            else
              ..._rehearsals.map((r) => _buildRehearsalCard(r)),
          ],
        ),
      ),
    );
  }

  Widget _buildActionTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required Color iconColor,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
        decoration: BoxDecoration(
          color: AppColors.surfaceContainerLow,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0x10660B14)),
        ),
        child: Column(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
              child: Icon(icon, color: iconColor, size: 22),
            ),
            const SizedBox(height: 8),
            Text(title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
            Text(subtitle, style: const TextStyle(fontSize: 10, color: AppColors.onSurfaceVariant)),
          ],
        ),
      ),
    );
  }

  Widget _buildRehearsalCard(RehearsalModel rehearsal) {
    final dayStr = DateFormat('dd').format(rehearsal.startTime);
    final monthStr = DateFormat('MMMM', 'tr_TR').format(rehearsal.startTime);
    final timeStr = '${DateFormat('HH:mm').format(rehearsal.startTime)} - ${DateFormat('HH:mm').format(rehearsal.endTime)}';

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0A000000),
            blurRadius: 8,
            offset: Offset(0, 2),
          ),
        ],
        border: Border.all(color: const Color(0x14660B14)),
      ),
      child: Row(
        children: [
          // Tarih Rozeti
          Container(
            width: 55,
            height: 65,
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  dayStr,
                  style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppColors.primaryContainer),
                ),
                Text(
                  monthStr,
                  style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.secondaryGold),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          // Bilgiler
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        rehearsal.title,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: AppColors.onSurface),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (rehearsal.mandatory)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.primaryFixed,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Text(
                          'Zorunlu',
                          style: TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: AppColors.onPrimaryFixedVariant),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.location_on_outlined, size: 14, color: AppColors.secondaryGold),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        rehearsal.location,
                        style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Row(
                  children: [
                    const Icon(Icons.access_time, size: 14, color: AppColors.onSurfaceVariant),
                    const SizedBox(width: 4),
                    Text(
                      timeStr,
                      style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant),
                    ),
                  ],
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.qr_code, color: AppColors.primaryContainer),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => MemberQrScreen(rehearsal: rehearsal)),
              );
            },
            tooltip: 'Yoklama Kodu Aç',
          ),
        ],
      ),
    );
  }
}
