package com.infobeans.ibnextstep.placement;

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
public class PlacementApplicationRepositoryImpl implements PlacementApplicationRepositoryCustom {

    private final EntityManager em;

    @Override
    public Page<PlacementApplication> search(PlacementApplicationSearchCriteria criteria, Pageable pageable) {
        return new SimpleJpaRepository<>(PlacementApplication.class, em).findAll((root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            if (criteria.getCompanyId() != null)
                filters.add(cb.equal(root.get("companyId"), criteria.getCompanyId()));
            if (criteria.getDepartmentId() != null)
                filters.add(cb.equal(root.get("departmentId"), criteria.getDepartmentId()));
            if (criteria.getPlacementId() != null)
                filters.add(cb.equal(root.get("placementId"), criteria.getPlacementId()));
            if (criteria.getStatus() != null)
                filters.add(cb.equal(root.get("status"), criteria.getStatus()));
            return cb.and(filters.toArray(Predicate[]::new));
        }, pageable);
    }
}
