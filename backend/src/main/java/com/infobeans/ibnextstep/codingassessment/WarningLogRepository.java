package com.infobeans.ibnextstep.codingassessment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WarningLogRepository extends JpaRepository<WarningLog, String> {
    List<WarningLog> findByAssessmentIdOrderByOccurredAtAsc(String assessmentId);
    List<WarningLog> findBySessionId(String sessionId);
}
