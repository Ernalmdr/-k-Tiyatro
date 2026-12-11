import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/attendance_model.dart';
import '../../models/rehearsal_model.dart';

class AdminQrScannerScreen extends StatefulWidget {
  final RehearsalModel rehearsal;

  const AdminQrScannerScreen({super.key, required this.rehearsal});

  @override
  State<AdminQrScannerScreen> createState() => _AdminQrScannerScreenState();
}

class _AdminQrScannerScreenState extends State<AdminQrScannerScreen> {
  final _apiService = ApiService();
  final MobileScannerController _scannerController = MobileScannerController();

  bool _isProcessing = false;
  final TextEditingController _manualInputController = TextEditingController();

  @override
  void dispose() {
    _scannerController.dispose();
    _manualInputController.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_isProcessing) return;
    final List<Barcode> barcodes = capture.barcodes;
    for (final barcode in barcodes) {
      if (barcode.rawValue != null) {
        _processScannedToken(barcode.rawValue!);
        break;
      }
    }
  }

  Future<void> _processScannedToken(String qrToken) async {
    setState(() => _isProcessing = true);

    try {
      final AttendanceModel result = await _apiService.scanAttendanceQr(
        qrToken,
        widget.rehearsal.id,
      );

      if (!mounted) return;
      _showResultDialog(
        isSuccess: true,
        title: 'Yoklama Başarılı!',
        message: '${result.userName} (${result.studentNumber ?? "Öğrenci No Yok"}) yoklaması başarıyla kaydedildi.',
      );
    } catch (e) {
      if (!mounted) return;
      _showResultDialog(
        isSuccess: false,
        title: 'Yoklama Reddedildi',
        message: e.toString().replaceAll('Exception: ', ''),
      );
    } finally {
      if (mounted) setState(() => _isProcessing = false);
    }
  }

  void _showResultDialog({required bool isSuccess, required String title, required String message}) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isDismissible: false,
      builder: (ctx) {
        return Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainerLowest,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  color: isSuccess ? const Color(0xFFE6F4EA) : const Color(0xFFFDE8E8),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  isSuccess ? Icons.check_circle : Icons.cancel,
                  color: isSuccess ? AppColors.statusAttended : AppColors.statusAbsent,
                  size: 36,
                ),
              ),
              const SizedBox(height: 14),
              Text(
                title,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: isSuccess ? AppColors.statusAttended : AppColors.statusAbsent,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                message,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 13, color: AppColors.onSurfaceVariant),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    Navigator.pop(ctx);
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: isSuccess ? AppColors.primaryContainer : AppColors.statusAbsent,
                  ),
                  child: const Text('Sonraki Oyuncuyu Tara'),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  void _showManualInputDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Manuel Token Girişi / Test'),
        content: TextField(
          controller: _manualInputController,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: 'JWT QR Token yapıştırın...',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('İptal'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              if (_manualInputController.text.trim().isNotEmpty) {
                _processScannedToken(_manualInputController.text.trim());
              }
            },
            child: const Text('Doğrula'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.stageBlack,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.white),
          onPressed: () => Navigator.pop(context, true),
        ),
        title: const Text(
          'Yönetici QR Tarama',
          style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
        ),
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_note, color: AppColors.secondaryGold),
            tooltip: 'Manuel Token Girişi',
            onPressed: _showManualInputDialog,
          ),
          IconButton(
            icon: const Icon(Icons.flash_on, color: Colors.white),
            onPressed: () => _scannerController.toggleTorch(),
          ),
        ],
      ),
      body: Stack(
        alignment: Alignment.center,
        children: [
          // Kamera Viewfinder
          MobileScanner(
            controller: _scannerController,
            onDetect: _onDetect,
          ),

          // Kadraj Köşeleri & Reticle
          Container(
            width: 260,
            height: 260,
            decoration: BoxDecoration(
              border: Border.all(color: AppColors.secondaryGold.withOpacity(0.6), width: 1.5),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Stack(
              children: [
                Positioned(top: 0, left: 0, child: _buildCorner(isTop: true, isLeft: true)),
                Positioned(top: 0, right: 0, child: _buildCorner(isTop: true, isLeft: false)),
                Positioned(bottom: 0, left: 0, child: _buildCorner(isTop: false, isLeft: true)),
                Positioned(bottom: 0, right: 0, child: _buildCorner(isTop: false, isLeft: false)),
              ],
            ),
          ),

          if (_isProcessing)
            Container(
              color: Colors.black54,
              child: const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(color: AppColors.secondaryGold),
                    SizedBox(height: 16),
                    Text(
                      'Sunucu QR İmzası Doğrulanıyor...',
                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
              ),
            ),

          // Alt Bilgilendirme Kartı
          Positioned(
            bottom: 30,
            left: 20,
            right: 20,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: Colors.black87,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.secondaryGold.withOpacity(0.4)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Aktif Prova: ${widget.rehearsal.title}',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Üyenin ekranındaki dinamik QR kodunu kadrajın içine hizalayın.',
                    style: TextStyle(color: Colors.white70, fontSize: 11),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCorner({required bool isTop, required bool isLeft}) {
    return Container(
      width: 24,
      height: 24,
      decoration: BoxDecoration(
        border: Border(
          top: isTop ? const BorderSide(color: AppColors.secondaryGold, width: 4) : BorderSide.none,
          bottom: !isTop ? const BorderSide(color: AppColors.secondaryGold, width: 4) : BorderSide.none,
          left: isLeft ? const BorderSide(color: AppColors.secondaryGold, width: 4) : BorderSide.none,
          right: !isLeft ? const BorderSide(color: AppColors.secondaryGold, width: 4) : BorderSide.none,
        ),
      ),
    );
  }
}
