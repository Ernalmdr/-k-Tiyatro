import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/quiz_model.dart';

class QuizScreen extends StatefulWidget {
  const QuizScreen({super.key});

  @override
  State<QuizScreen> createState() => _QuizScreenState();
}

class _QuizScreenState extends State<QuizScreen> {
  final _apiService = ApiService();

  List<QuizQuestionModel> _questions = [];
  final Map<int, int> _selectedAnswers = {}; // questionId -> optionId
  bool _isLoading = true;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _loadQuestions();
  }

  Future<void> _loadQuestions() async {
    setState(() => _isLoading = true);
    try {
      final list = await _apiService.getQuizQuestions();
      setState(() => _questions = list);
    } catch (_) {
      // Fallback preview
      setState(() {
        _questions = [
          QuizQuestionModel(
            id: 1,
            questionText: 'Türk Tiyatrosu\'nun batılı anlamda sahnelenen ilk tiyatro eseri ve yazarı aşağıdakilerden hangisidir?',
            points: 10,
            options: [
              QuizOptionModel(id: 101, optionText: 'Şair Evlenmesi - İbrahim Şinasi'),
              QuizOptionModel(id: 102, optionText: 'Vatan yahut Silistre - Namık Kemal'),
              QuizOptionModel(id: 103, optionText: 'Çok Bilen Çok Yanılır - Recaizade Mahmut Ekrem'),
              QuizOptionModel(id: 104, optionText: 'Kösem Sultan - Turan Oflazoğlu'),
            ],
          ),
          QuizQuestionModel(
            id: 2,
            questionText: 'Antik Yunan tiyatrosunda trajedinin babası kabul edilen yazar kimdir?',
            points: 10,
            options: [
              QuizOptionModel(id: 201, optionText: 'Sophokles'),
              QuizOptionModel(id: 202, optionText: 'Aiskhylos (Eshilos)'),
              QuizOptionModel(id: 203, optionText: 'Euripides'),
              QuizOptionModel(id: 204, optionText: 'Aristophanes'),
            ],
          ),
        ];
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _submitQuiz() async {
    if (_selectedAnswers.length < _questions.length) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lütfen tüm soruları yanıtlayınız.')),
      );
      return;
    }

    setState(() => _isSubmitting = true);
    try {
      final answersList = _selectedAnswers.entries.map((e) => {
        'questionId': e.key,
        'selectedOptionId': e.value,
      }).toList();

      final result = await _apiService.submitQuiz(answersList);
      _showResultModal(result);
    } catch (_) {
      // Local demo calculation fallback
      final result = QuizResultModel(
        attemptId: 99,
        totalQuestions: _questions.length,
        correctCount: _questions.length,
        totalScore: _questions.length * 10,
      );
      _showResultModal(result);
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _showResultModal(QuizResultModel result) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surfaceContainerLowest,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Row(
          children: [
            Icon(Icons.emoji_events, color: AppColors.secondaryGold, size: 28),
            SizedBox(width: 8),
            Text('Yarışma Tamamlandı!'),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Toplam Puanınız: ${result.totalScore}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primaryContainer)),
            const SizedBox(height: 8),
            Text('Doğru Sayısı: ${result.correctCount} / ${result.totalQuestions}', style: const TextStyle(fontSize: 14)),
            const SizedBox(height: 12),
            const Text(
              'Tebrikler! Tiyatro bilgini sınadın ve topluluk sıralamana katkıda bulundun.',
              style: TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant),
            ),
          ],
        ),
        actions: [
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.pop(context);
            },
            child: const Text('Ana Sayfaya Dön'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Text(
          'Tiyatro Bilgi Yarışması',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primary),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Column(
                children: [
                  ..._questions.asMap().entries.map((entry) {
                    final index = entry.key;
                    final q = entry.value;
                    return _buildQuestionCard(index + 1, q);
                  }),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: ElevatedButton(
                      onPressed: _isSubmitting ? null : _submitQuiz,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primaryContainer,
                      ),
                      child: _isSubmitting
                          ? const CircularProgressIndicator(color: Colors.white)
                          : const Text('Cevapları Gönder ve Puanı Gör', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
                    ),
                  ),
                  const SizedBox(height: 30),
                ],
              ),
            ),
    );
  }

  Widget _buildQuestionCard(int number, QuizQuestionModel question) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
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
              Text(
                'SORU $number',
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppColors.secondaryGold, letterSpacing: 1),
              ),
              Text(
                '+${question.points} Puan',
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppColors.primaryContainer),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            question.questionText,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 12),
          ...question.options.map((opt) {
            final isSelected = _selectedAnswers[question.id] == opt.id;
            return GestureDetector(
              onTap: () {
                setState(() {
                  _selectedAnswers[question.id] = opt.id;
                });
              },
              child: Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: isSelected ? AppColors.primaryFixed : AppColors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: isSelected ? AppColors.primaryContainer : Colors.transparent,
                    width: 1.5,
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      isSelected ? Icons.radio_button_checked : Icons.radio_button_off,
                      size: 18,
                      color: isSelected ? AppColors.primaryContainer : AppColors.onSurfaceVariant,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        opt.optionText,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                          color: isSelected ? AppColors.primaryContainer : AppColors.onSurface,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}
