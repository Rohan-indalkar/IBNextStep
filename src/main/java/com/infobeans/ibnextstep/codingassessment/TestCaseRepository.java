package com.infobeans.ibnextstep.codingassessment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TestCaseRepository extends JpaRepository<TestCase, String> {
    List<TestCase> findByQuestionId(String questionId);
    List<TestCase> findByQuestionIdAndHidden(String questionId, boolean hidden);
}
