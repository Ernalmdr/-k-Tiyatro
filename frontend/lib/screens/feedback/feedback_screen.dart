import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/feedback_model.dart';

class FeedbackScreen extends StatefulWidget {
  const FeedbackScreen({super.key});

  @override
  State<FeedbackScreen> createState() => _FeedbackScreenState();
}

class _FeedbackScreenState extends State<FeedbackScreen> {
  final _apiService = ApiService();

  final _subjectController = TextEditingController();
  final _contentController = TextEditingController();
  bool _isAnonymous = false;
  bool _isSubmitting = false;

  List<FeedbackModel> _adminFeedbackList = [];
  bool _isLoadingAdminList = false;

  @override
  void initState() {
    super.initState();
    if (_apiService.currentUser?.isAdmin == true) {
      _loadAdminFeedback();
    }
  }

  Future<void> _loadAdminFeedback() async {
    setState(() => _isLoadingAdminList = true);
    try {
      final list = await _apiService.getAllFeedback();
      setState(() => _adminFeedbackList = list);
    } catch (_) {
      // Local preview fallback
      setState(() {
        _adminFeedbackList = [
          FeedbackModel(
            id: 1,
            subject: 'Prova Saatleri Hk.',
            content: 'Akşam provalarının 18:30 yerine 19:00\'da başlaması ders çıkışları açısından daha uygun olabilir.',
            anonymous: true,
            userName: 'Anonim Üye',
            createdAt: DateTime.now().subtract(const Duration(days: 1)),
          ),
          FeedbackModel(
            id: 2,
            subject: 'Yeni Oyun Metni Önerisi',
            content: 'Önümüzdeki dönem için Moliere - Kibarlık Budalası oyununu düşünebiliriz.',
            anonymous: false,
            userName: 'Zeynep Yılmaz',
            userEmail: 'zeynep@ikcu.edu.tr',
            createdAt: DateTime.now().subtract(const Duration(days: 3)),
          ),
        ];
      });
    } finally {
      if (mounted) setState(() => _isLoadingAdminList = false);
    }
  }

  Future<void> _submitFeedback() async {
    if (_subjectController.text.trim().isEmpty || _contentController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lütfen konu başlığı ve mesajınızı doldurunuz.')),
      );
      return;
    }

    setState(() => _isSubmitting = true);
    try {
      await _apiService.sendFeedback(
        subject: _subjectController.text.trim(),
        content: _contentController.text.trim(),
        anonymous: _isAnonymous,
      );

      if (!mounted) return;
      _subjectController.clear();
      _contentController.clear();
      setState(() => _isAnonymous = false);

      showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Geri Bildiriminiz Alındı'),
          content: const Text('Görüşünüz topluluk yönetimine iletilmiştir. Katkınız için teşekkür ederiz.'),
          actions: [
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Tamam'),
            ),
          ],
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceAll('Exception: ', ''))),
      );
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isAdmin = _apiService.currentUser?.isAdmin == true;

    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: Text(
          isAdmin ? 'Gelen Geri Bildirimler' : 'Görüş & Öneri Gönder',
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primary),
        ),
      ),
      body: SafeArea(
        child: isAdmin ? _buildAdminView() : _buildMemberForm(),
      ),
    );
  }

  Widget _buildMemberForm() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0x14660B14)),
            ),
            child: const Row(
              children: [
                Icon(Icons.lightbulb_outline, color: AppColors.secondaryGold, size: 22),
                SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Oyunlar, prova düzeni veya atölyeler hakkındaki fikirlerinizi yönetime iletebilirsiniz.',
                    style: TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          const Text('Konu Başlığı', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          TextField(
            controller: _subjectController,
            decoration: const InputDecoration(
              hintText: 'Örn: Prova saatleri önerisi',
            ),
          ),
          const SizedBox(height: 14),

          const Text('Mesajınız', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          TextField(
            controller: _contentController,
            maxLines: 5,
            decoration: const InputDecoration(
              hintText: 'Görüş ve düşüncelerinizi detaylıca yazabilirsiniz...',
            ),
          ),
          const SizedBox(height: 14),

          // Anonimlik Anahtarı
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLowest,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0x14000000)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.between,
              children: [
                const Row(
                  children: [
                    Icon(Icons.visibility_off_outlined, color: AppColors.secondaryGold, size: 20),
                    SizedBox(width: 8),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Anonim Olarak Gönder', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                        Text('Kimliğiniz yöneticilere gösterilmez', style: TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant)),
                      ],
                    ),
                  ],
                ),
                Switch(
                  value: _isAnonymous,
                  activeColor: AppColors.primaryContainer,
                  onChanged: (val) => setState(() => _isAnonymous = val),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          SizedBox(
            width: double.infinity,
            height: 50,
            child: ElevatedButton.icon(
              onPressed: _isSubmitting ? null : _submitFeedback,
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.primaryContainer),
              icon: const Icon(Icons.send, size: 18),
              label: _isSubmitting
                  ? const CircularProgressIndicator(color: Colors.white)
                  : const Text('Geri Bildirimi Gönder', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAdminView() {
    if (_isLoadingAdminList) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_adminFeedbackList.isEmpty) {
      return const Center(child: Text('Henüz geri bildirim bulunmuyor.'));
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _adminFeedbackList.length,
      itemBuilder: (ctx, i) {
        final fb = _adminFeedbackList[i];
        final timeStr = DateFormat('dd.MM.yyyy HH:mm').format(fb.createdAt);

        return Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainerLowest,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0x14660B14)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.between,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: fb.anonymous ? AppColors.surfaceContainerHigh : AppColors.secondaryFixed,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      fb.anonymous ? 'ANONİM' : fb.userName,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: fb.anonymous ? AppColors.onSurfaceVariant : AppColors.onSecondaryFixed,
                      ),
                    ),
                  ),
                  Text(timeStr, style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant)),
                ],
              ),
              const SizedBox(height: 8),
              Text(fb.subject, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
              const SizedBox(height: 4),
              Text(fb.content, style: const TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant)),
            ],
          ),
        );
      },
    );
  }
}
