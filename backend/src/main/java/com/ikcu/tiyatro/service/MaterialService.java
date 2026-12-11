package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.MaterialDto;
import com.ikcu.tiyatro.exception.ResourceNotFoundException;
import com.ikcu.tiyatro.model.EducationalMaterial;
import com.ikcu.tiyatro.model.User;
import com.ikcu.tiyatro.repository.EducationalMaterialRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MaterialService {

    private final EducationalMaterialRepository materialRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<MaterialDto.Response> getAllMaterials(String category) {
        List<EducationalMaterial> list;
        if (category != null && !category.isBlank()) {
            list = materialRepository.findByCategoryOrderByCreatedAtDesc(category);
        } else {
            list = materialRepository.findAllByOrderByCreatedAtDesc();
        }
        return list.stream().map(MaterialDto.Response::fromEntity).toList();
    }

    @Transactional
    public MaterialDto.Response createMaterial(MaterialDto.CreateRequest request) {
        User admin = authService.getCurrentAuthenticatedUser();

        EducationalMaterial material = EducationalMaterial.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .fileUrl(request.getFileUrl())
                .fileType(request.getFileType())
                .category(request.getCategory())
                .uploadedBy(admin)
                .build();

        return MaterialDto.Response.fromEntity(materialRepository.save(material));
    }

    @Transactional
    public void deleteMaterial(Long id) {
        if (!materialRepository.existsById(id)) {
            throw new ResourceNotFoundException("Silinecek materyal bulunamadı: " + id);
        }
        materialRepository.deleteById(id);
    }
}
