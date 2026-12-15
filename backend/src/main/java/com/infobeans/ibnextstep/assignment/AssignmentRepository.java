package com.infobeans.ibnextstep.assignment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, String>, AssignmentRepositoryCustom {
    List<Assignment> findByStatusAndScheduledAtBefore(AssignmentStatus status, Instant instant);
}
