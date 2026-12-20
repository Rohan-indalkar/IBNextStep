package com.infobeans.ibnextstep.mockinterview;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MockInterviewRepository extends JpaRepository<MockInterview, String>, MockInterviewRepositoryCustom {

    List<MockInterview> findByStudentIdOrderByScheduledAtDesc(String studentId);
    List<MockInterview> findByStudentIdAndStatus(String studentId, MockInterviewStatus status);
}
