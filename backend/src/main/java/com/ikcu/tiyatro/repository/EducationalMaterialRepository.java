package com.ikcu.tiyatro.repository;

import com.ikcu.tiyatro.model.EducationalMaterial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EducationalMaterialRepository extends JpaRepository<EducationalMaterial, Long> {
    List<EducationalMaterial> findByCategoryOrderByCreatedAtDesc(String category);
    List<EducationalMaterial> findAllByOrderByCreatedAtDesc();
}
