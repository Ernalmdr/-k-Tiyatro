import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../models/material_model.dart';

class MaterialsScreen extends StatefulWidget {
  const MaterialsScreen({super.key});

  @override
  State<MaterialsScreen> createState() => _MaterialsScreenState();
}

class _MaterialsScreenState extends State<MaterialsScreen> {
  final _apiService = ApiService();
  String? _selectedCategory;
  List<MaterialModel> _materials = [];
  bool _isLoading = true;

  final List<Map<String, String>> _categories = [
    {'label': 'Tümü', 'value': ''},
    {'label': 'Oyunculuk', 'value': 'ACTING'},
    {'label': 'Diksiyon & Ses', 'value': 'DICTION'},
    {'label': 'Dekor & Sahne', 'value': 'STAGE_CRAFT'},
  ];

  @override
  void initState() {
    super.initState();
    _loadMaterials();
  }

  Future<void> _loadMaterials() async {
    setState(() => _isLoading = true);
    try {
      final list = await _apiService.getMaterials(category: _selectedCategory);
      setState(() => _materials = list);
    } catch (_) {
      // Fallback preview
      setState(() {
        _materials = [
          MaterialModel(
            id: 1,
            title: 'Oyunculukta Diksiyon ve Nefes Egzersizleri',
            description: 'Sahne öncesi diyafram nefesi, artikülasyon ve fonetik rehberi.',
            fileUrl: 'https://example.com/diksiyon.pdf',
            fileType: 'PDF',
            category: 'DICTION',
            uploadedByName: 'Topluluk Yöneticisi',
            createdAt: DateTime.now().subtract(const Duration(days: 3)),
          ),
          MaterialModel(
            id: 2,
            title: 'Stanislavski Metodu ve Karakter Çözümlemesi',
            description: 'Karakter analizi, duygu belleği ve motivasyon oluşturma ders notları.',
            fileUrl: 'https://example.com/stanislavski.pdf',
            fileType: 'PDF',
            category: 'ACTING',
            uploadedByName: 'Topluluk Yöneticisi',
            createdAt: DateTime.now().subtract(const Duration(days: 7)),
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
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Text(
          'Eğitim Materyalleri',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.primary),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            // Kategori Yatay Listesi
            SizedBox(
              height: 48,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _categories.length,
                itemBuilder: (ctx, i) {
                  final cat = _categories[i];
                  final isSelected = (_selectedCategory ?? '') == cat['value'];
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(cat['label']!),
                      selected: isSelected,
                      selectedColor: AppColors.primaryContainer,
                      labelStyle: TextStyle(
                        color: isSelected ? Colors.white : AppColors.onSurface,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                      onSelected: (val) {
                        setState(() {
                          _selectedCategory = cat['value']!.isEmpty ? null : cat['value'];
                        });
                        _loadMaterials();
                      },
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 8),

            Expanded(
              child: _isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : _materials.isEmpty
                      ? const Center(child: Text('Bu kategoride henüz materyal bulunmuyor.'))
                      : RefreshIndicator(
                          onRefresh: _loadMaterials,
                          child: ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _materials.length,
                            itemBuilder: (ctx, i) {
                              final mat = _materials[i];
                              return _buildMaterialCard(mat);
                            },
                          ),
                        ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMaterialCard(MaterialModel material) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0x14660B14)),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: AppColors.primaryFixed,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.picture_as_pdf, color: AppColors.primaryContainer, size: 26),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  material.title,
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                if (material.description != null)
                  Text(
                    material.description!,
                    style: const TextStyle(fontSize: 11, color: AppColors.onSurfaceVariant),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    material.category,
                    style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: AppColors.secondaryGold),
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.download_for_offline_outlined, color: AppColors.primaryContainer),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('${material.title} indiriliyor...')),
              );
            },
            tooltip: 'İndir',
          ),
        ],
      ),
    );
  }
}
