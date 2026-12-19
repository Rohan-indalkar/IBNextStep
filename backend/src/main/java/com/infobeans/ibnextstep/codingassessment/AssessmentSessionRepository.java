package com.infobeans.ibnextstep.codingassessment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssessmentSessionRepository extends JpaRepository<AssessmentSession, String> {
    List<AssessmentSession> findByAssessmentIdAndStudentId(String assessmentId, String studentId);
    List<AssessmentSession> findByAssessmentId(String assessmentId);
    List<AssessmentSession> findByStudentId(String studentId);
    List<AssessmentSession> findByStatus(SessionStatus status);
    Optional<AssessmentSession> findTopByAssessmentIdAndStudentIdOrderByAttemptNumberDesc(String assessmentId, String studentId);
}
