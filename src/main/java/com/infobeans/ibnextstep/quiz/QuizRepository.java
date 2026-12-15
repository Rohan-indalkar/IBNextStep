package com.infobeans.ibnextstep.quiz;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizRepository extends JpaRepository<Quiz, String> {
    Page<Quiz> findByTrainerId(String trainerId, Pageable pageable);
    List<Quiz> findByBatchIdAndStatus(String batchId, QuizStatus status);
}
