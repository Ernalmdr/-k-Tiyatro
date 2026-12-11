import 'dart:async';
import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/attendance_model.dart';
import '../../models/rehearsal_model.dart';

class MemberQrScreen extends StatefulWidget {
  final RehearsalModel rehearsal;

  const MemberQrScreen({super.key, required this.rehearsal});

  @override
  State<MemberQrScreen> createState() => _MemberQrScreenState();
}

class _MemberQrScreenState extends State<MemberQrScreen> {
  final _apiService = ApiService();

  QrTokenData? _qrData;
  bool _isLoading = true;
  String? _errorMessage;

  Timer? _countdownTimer;
  int _secondsRemaining = 90;
  int _initialSeconds = 90;

  @override
  void initState() {
    super.initState();
    _fetchQrCode();
  }

  @override
  void dispose() {
    _countdownTimer?.cancel();
    super.dispose();
  }

  Future<void> _fetchQrCode() async {
    _countdownTimer?.cancel();
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final data = await _apiService.generateAttendanceQr(widget.rehearsal.id);
      setState(() {
        _qrData = data;
        _initialSeconds = data.expiresInSeconds;
        _secondsRemaining = data.expiresInSeconds;
      });
      _startCountdown();
    } catch (e) {
      setState(() {
        _errorMessage = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _startCountdown() {
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_secondsRemaining > 0) {
        setState(() => _secondsRemaining--);
      } else {
        timer.cancel();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: AppColors.primary),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Prova Katılım Kodu',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primary),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          child: Column(
            children: [
              // Prova Bağlam Kartı
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLowest,
                  borderRadius: BorderRadius.circular(16),
                  border: const Border(
                    right: BorderSide(color: AppColors.primaryContainer, width: 4),
                  ),
                  boxShadow: const [
                    BoxShadow(color: Color(0x0A000000), blurRadius: 10, offset: Offset(0, 2)),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.secondaryFixed,
                            borderRadius: BorderRadius.circular(9999),
                          ),
                          child: const Text(
                            'CANLI SEANS',
                            style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.onSecondaryFixed),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          widget.rehearsal.status,
                          style: const TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      widget.rehearsal.title,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.primary),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        const Icon(Icons.location_on_outlined, size: 14, color: AppColors.secondaryGold),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            widget.rehearsal.location,
                            style: const TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // Ana QR Vitrini
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
                decoration: BoxDecoration(
                  color: AppColors.surfaceContainerLowest,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: const [
                    BoxShadow(color: Color(0x14000000), blurRadius: 20, offset: Offset(0, 4)),
                  ],
                ),
                child: Column(
                  children: [
                    const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.verified_user, color: AppColors.secondaryGold, size: 18),
                        SizedBox(width: 6),
                        Text(
                          'DİNAMİK PROVA KATILIM KODU',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: AppColors.primary,
                            letterSpacing: 0.8,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    if (_isLoading)
                      const SizedBox(
                        height: 220,
                        child: Center(child: CircularProgressIndicator()),
                      )
                    else if (_errorMessage != null)
                      SizedBox(
                        height: 220,
                        child: Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.error_outline, size: 48, color: AppColors.statusAbsent),
                              const SizedBox(height: 12),
                              Text(
                                _errorMessage!,
                                textAlign: TextAlign.center,
                                style: const TextStyle(color: AppColors.statusAbsent, fontSize: 13, fontWeight: FontWeight.w600),
                              ),
                              const SizedBox(height: 16),
                              ElevatedButton(
                                onPressed: _fetchQrCode,
                                child: const Text('Tekrar Dene'),
                              ),
                            ],
                          ),
                        ),
                      )
                    else if (_secondsRemaining == 0)
                      SizedBox(
                        height: 220,
                        child: Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.timer_off_outlined, size: 50, color: AppColors.statusAbsent),
                              const SizedBox(height: 12),
                              const Text(
                                'QR Kodunun Süresi Doldu',
                                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppColors.primary),
                              ),
                              const SizedBox(height: 4),
                              const Text(
                                'Güvenliğiniz için lütfen yeni kod oluşturun.',
                                style: TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant),
                              ),
                              const SizedBox(height: 16),
                              ElevatedButton.icon(
                                onPressed: _fetchQrCode,
                                icon: const Icon(Icons.refresh, size: 18),
                                label: const Text('Yeni Kod Oluştur'),
                              ),
                            ],
                          ),
                        ),
                      )
                    else
                      // Yüksek Kontrastlı QR Matrisi
                      Stack(
                        alignment: Alignment.center,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceContainerLow,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: QrImageView(
                              data: _qrData!.qrToken,
                              version: QrVersions.auto,
                              size: 200.0,
                              foregroundColor: AppColors.primary,
                            ),
                          ),
                        ],
                      ),

                    const SizedBox(height: 20),

                    // Canlı Geri Sayım İlerleme Çemberi
                    if (_qrData != null && _secondsRemaining > 0) ...[
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          SizedBox(
                            width: 24,
                            height: 24,
                            child: CircularProgressIndicator(
                              value: _secondsRemaining / _initialSeconds,
                              color: AppColors.secondaryGold,
                              backgroundColor: AppColors.surfaceContainerHigh,
                              strokeWidth: 3,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Text(
                            'Kalan Süre: $_secondsRemaining sn',
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                    ],

                    Text(
                      'Bu QR kodu sunucu tarafından HMAC-SHA256 ile imzalanmıştır. Yöneticinizin uygulamasından okutunuz.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 11,
                        color: AppColors.onSurfaceVariant.withOpacity(0.8),
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 20),
              // Yenileme Butonu
              TextButton.icon(
                onPressed: _fetchQrCode,
                icon: const Icon(Icons.refresh, size: 18, color: AppColors.primaryContainer),
                label: const Text(
                  'Kodu Manuel Yenile',
                  style: TextStyle(color: AppColors.primaryContainer, fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
