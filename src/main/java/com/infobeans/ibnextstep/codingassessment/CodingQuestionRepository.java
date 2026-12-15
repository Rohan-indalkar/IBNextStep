package com.infobeans.ibnextstep.codingassessment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CodingQuestionRepository extends JpaRepository<CodingQuestion, String> {
    List<CodingQuestion> findByAssessmentIdOrderByOrderAsc(String assessmentId);
}
