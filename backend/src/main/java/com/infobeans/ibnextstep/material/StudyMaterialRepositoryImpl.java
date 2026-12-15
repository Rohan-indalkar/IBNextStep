package com.infobeans.ibnextstep.material;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.repository.support.SimpleJpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;

@Repository
@RequiredArgsConstructor
public class StudyMaterialRepositoryImpl implements StudyMaterialRepositoryCustom {

    private final EntityManager em;

    @Override
    public Page<StudyMaterial> search(StudyMaterialSearchCriteria criteria, Pageable pageable) {
        return new SimpleJpaRepository<>(StudyMaterial.class, em).findAll((root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            if (criteria.getSearch() != null && !criteria.getSearch().isBlank()) {
                String term = criteria.getSearch().trim().toLowerCase(java.util.Locale.ROOT);
                filters.add(cb.or(
                    cb.gt(cb.locate(cb.lower(root.get("title")), term), 0),
                    cb.gt(cb.locate(cb.lower(root.get("description")), term), 0),
                    cb.gt(cb.locate(cb.lower(root.get("topic")), term), 0)));
            }
            if (criteria.getCreatedByTrainerId() != null)
                filters.add(cb.equal(root.get("createdByTrainerId"), criteria.getCreatedByTrainerId()));
            if (criteria.getCourseId() != null)
                filters.add(cb.equal(root.get("courseId"), criteria.getCourseId()));
            if (criteria.getBatchId() != null)
                filters.add(cb.equal(cb.function("json_contains", Integer.class, root.get("batchIds"), cb.function("json_quote", String.class, cb.literal(criteria.getBatchId()))), 1));
            if (criteria.getSkillType() != null)
                filters.add(cb.equal(root.get("skillType"), criteria.getSkillType()));
            if (criteria.getDifficultyLevel() != null)
                filters.add(cb.equal(root.get("difficultyLevel"), criteria.getDifficultyLevel()));
            if (criteria.getContentType() != null)
                filters.add(cb.equal(root.get("contentType"), criteria.getContentType()));
            if (criteria.getStatus() != null)
                filters.add(cb.equal(root.get("status"), criteria.getStatus()));
            return cb.and(filters.toArray(Predicate[]::new));
        }, pageable);
    }
}
