package com.infobeans.ibnextstep.mockinterview;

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
public class MockInterviewRepositoryImpl implements MockInterviewRepositoryCustom {

    private final EntityManager em;

    @Override
    public Page<MockInterview> search(MockInterviewSearchCriteria criteria, Pageable pageable) {
        return new SimpleJpaRepository<>(MockInterview.class, em).findAll((root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            if (criteria.getTrainerId() != null)
                filters.add(cb.equal(root.get("trainerId"), criteria.getTrainerId()));
            if (criteria.getBatchId() != null)
                filters.add(cb.equal(root.get("batchId"), criteria.getBatchId()));
            if (criteria.getStudentId() != null)
                filters.add(cb.equal(root.get("studentId"), criteria.getStudentId()));
            if (criteria.getInterviewType() != null)
                filters.add(cb.equal(root.get("interviewType"), criteria.getInterviewType()));
            if (criteria.getStatus() != null)
                filters.add(cb.equal(root.get("status"), criteria.getStatus()));
            if (criteria.getScheduledFrom() != null)
                filters.add(cb.greaterThanOrEqualTo(root.get("scheduledAt"), criteria.getScheduledFrom()));
            if (criteria.getScheduledTo() != null)
                filters.add(cb.lessThanOrEqualTo(root.get("scheduledAt"), criteria.getScheduledTo()));
            return cb.and(filters.toArray(Predicate[]::new));
        }, pageable);
    }
}
