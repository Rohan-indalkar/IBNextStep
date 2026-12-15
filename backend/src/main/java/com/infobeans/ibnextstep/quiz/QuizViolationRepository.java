package com.infobeans.ibnextstep.quiz;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizViolationRepository extends JpaRepository<QuizViolation, String> {
    List<QuizViolation> findByAttemptId(String attemptId);
}
