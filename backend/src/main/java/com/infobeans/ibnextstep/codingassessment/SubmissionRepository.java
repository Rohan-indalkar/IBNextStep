package com.infobeans.ibnextstep.codingassessment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubmissionRepository extends JpaRepository<Submission, String> {
    @org.springframework.data.jpa.repository.Query(
            "select max(s.marksAwarded) from Submission s where s.sessionId = ?1 and s.runOnly = false group by s.questionId")
    List<Double> bestMarksByQuestion(String sessionId);

    List<Submission> findBySessionIdAndQuestionId(String sessionId, String questionId);
    Optional<Submission> findTopBySessionIdAndQuestionIdAndRunOnlyFalseOrderByCreatedAtDesc(String sessionId, String questionId);
    List<Submission> findByAssessmentIdAndStudentIdAndRunOnlyFalse(String assessmentId, String studentId);
    List<Submission> findByAssessmentIdAndRunOnlyFalse(String assessmentId);
    // NEW — needed by StudentEvaluationService to aggregate a student's best
    // coding score per question across all assessments for the eligibility snapshot.
    List<Submission> findByStudentIdAndRunOnlyFalse(String studentId);
}
