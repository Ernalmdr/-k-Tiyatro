import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/rehearsal_model.dart';
import '../../models/event_model.dart';

class CalendarScreen extends StatefulWidget {
  const CalendarScreen({super.key});

  @override
  State<CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends State<CalendarScreen> {
  final _apiService = ApiService();
  int _selectedFilter = 0; // 0: Tümü, 1: Provalar, 2: Etkinlikler

  List<RehearsalModel> _rehearsals = [];
  List<EventModel> _events = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchCalendar();
  }

  Future<void> _fetchCalendar() async {
    setState(() => _isLoading = true);
    try {
      final rList = await _apiService.getAllRehearsals();
      final eList = await _apiService.getUpcomingEvents();
      setState(() {
        _rehearsals = rList;
        _events = eList;
      });
    } catch (_) {
      // Fallback preview
      setState(() {
        _rehearsals = [
          RehearsalModel(
            id: 1,
            title: 'Sahne Oyunu Genel Provası',
            description: 'Salonu A • 2. Perde Akışı ve Işık/Ses Senkronizasyonu',
            location: 'Salonu A (Ana Sahne Kulisi)',
            startTime: DateTime.now().add(const Duration(hours: 1)),
            endTime: DateTime.now().add(const Duration(hours: 4)),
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
        _events = [
          EventModel(
            id: 1,
            title: 'Bahar Tiyatro Festivali Açılış Oyunu',
            description: 'İKÇÜ Tiyatro Topluluğu sezon açılış oyunu: "Lüküs Hayat"',
            location: 'İKÇÜ Konferans Salonu',
            startTime: DateTime.now().add(const Duration(days: 5)),
            endTime: DateTime.now().add(const Duration(days: 5, hours: 3)),
            eventType: 'STAGE_PLAY',
          ),
          EventModel(
            id: 2,
            title: 'Sahne Duruşu ve Beden Dili Atölyesi',
            description: 'Devlet Tiyatrosu sanatçıları ile fiziksel tiyatro atölyesi',
            location: 'Cep Sahnesi',
            startTime: DateTime.now().add(const Duration(days: 8)),
            endTime: DateTime.now().add(const Duration(days: 8, hours: 3)),
            eventType: 'WORKSHOP',
          ),
        ];
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SafeArea(
        child: Column(
          children: [
            // Filtre Çubuğu
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Row(
                children: [
                  _buildFilterChip('Tümü', 0),
                  const SizedBox(width: 8),
                  _buildFilterChip('Provalar', 1),
                  const SizedBox(width: 8),
                  _buildFilterChip('Etkinlikler', 2),
                ],
              ),
            ),

            Expanded(
              child: _isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : RefreshIndicator(
                      onRefresh: _fetchCalendar,
                      child: ListView(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                        children: [
                          if (_selectedFilter == 0 || _selectedFilter == 1) ...[
                            if (_rehearsals.isNotEmpty) ...[
                              const Padding(
                                padding: EdgeInsets.only(bottom: 8, top: 4),
                                child: Text(
                                  'PROVALAR',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.secondaryGold,
                                    letterSpacing: 1,
                                  ),
                                ),
                              ),
                              ..._rehearsals.map((r) => _buildRehearsalItem(r)),
                            ],
                          ],
                          if (_selectedFilter == 0 || _selectedFilter == 2) ...[
                            if (_events.isNotEmpty) ...[
                              const Padding(
                                padding: EdgeInsets.only(bottom: 8, top: 12),
                                child: Text(
                                  'ETKİNLİKLER VE ATÖLYELER',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.secondaryGold,
                                    letterSpacing: 1,
                                  ),
                                ),
                              ),
                              ..._events.map((e) => _buildEventItem(e)),
                            ],
                          ],
                        ],
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterChip(String label, int index) {
    final isSelected = _selectedFilter == index;
    return GestureDetector(
      onTap: () => setState(() => _selectedFilter = index),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primaryContainer : AppColors.surfaceContainerLow,
          borderRadius: BorderRadius.circular(9999),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: isSelected ? Colors.white : AppColors.onSurfaceVariant,
          ),
        ),
      ),
    );
  }

  Widget _buildRehearsalItem(RehearsalModel r) {
    final dateStr = DateFormat('dd MMMM yyyy, EEEE', 'tr_TR').format(r.startTime);
    final timeStr = '${DateFormat('HH:mm').format(r.startTime)} - ${DateFormat('HH:mm').format(r.endTime)}';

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
                  color: AppColors.primaryFixed,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  r.mandatory ? 'Zorunlu Prova' : 'Opsiyonel Prova',
                  style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.onPrimaryFixedVariant),
                ),
              ),
              Text(timeStr, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppColors.primary)),
            ],
          ),
          const SizedBox(height: 8),
          Text(r.title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
          if (r.description != null) ...[
            const SizedBox(height: 4),
            Text(r.description!, style: const TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant)),
          ],
          const SizedBox(height: 8),
          Row(
            children: [
              const Icon(Icons.location_on_outlined, size: 14, color: AppColors.secondaryGold),
              const SizedBox(width: 4),
              Text(r.location, style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant)),
              const Spacer(),
              Text(dateStr, style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildEventItem(EventModel e) {
    final dateStr = DateFormat('dd MMMM yyyy, EEEE', 'tr_TR').format(e.startTime);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0x14C59B27)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: AppColors.secondaryFixed,
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              e.eventType,
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppColors.onSecondaryFixed),
            ),
          ),
          const SizedBox(height: 8),
          Text(e.title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
          if (e.description != null) ...[
            const SizedBox(height: 4),
            Text(e.description!, style: const TextStyle(fontSize: 12, color: AppColors.onSurfaceVariant)),
          ],
          const SizedBox(height: 8),
          Row(
            children: [
              const Icon(Icons.location_on_outlined, size: 14, color: AppColors.secondaryGold),
              const SizedBox(width: 4),
              Text(e.location, style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant)),
              const Spacer(),
              Text(dateStr, style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant)),
            ],
          ),
        ],
      ),
    );
  }
}
