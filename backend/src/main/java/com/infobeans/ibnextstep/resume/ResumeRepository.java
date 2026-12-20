package com.infobeans.ibnextstep.resume;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeRepository extends JpaRepository<Resume, String> {
    Optional<Resume> findByStudentId(String studentId);
    List<Resume> findByStudentIdIn(List<String> studentIds);
    List<Resume> findByCurrentStatus(ResumeStatus status);
}
