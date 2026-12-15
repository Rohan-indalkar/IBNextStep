package com.infobeans.ibnextstep.batch;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BatchRepository extends JpaRepository<Batch, String> {
    Page<Batch> findByNameContainingIgnoreCase(String name, Pageable pageable);
    @org.springframework.data.jpa.repository.Query(value = "select * from batches where json_contains(student_ids,json_quote(?1))", nativeQuery = true)
    List<Batch> findByStudentIdsContaining(String studentId);
    List<Batch> findByTechnicalTrainerIdOrSoftSkillTrainerId(String trainerId1, String trainerId2);
}
