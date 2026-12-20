package com.infobeans.ibnextstep.quiz;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizRepository extends JpaRepository<Quiz, String> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select q from Quiz q where q.id = ?1")
    java.util.Optional<Quiz> lockDraft(String id);
    List<Quiz> findByStatusAndScheduledAtLessThanEqual(QuizStatus status,java.time.Instant time);
    Page<Quiz> findByTrainerId(String trainerId, Pageable pageable);
    List<Quiz> findByBatchIdAndStatus(String batchId, QuizStatus status);
}
