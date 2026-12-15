package com.infobeans.ibnextstep.course;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillRepository extends JpaRepository<Skill, String> {
    boolean existsByNameIgnoreCase(String name);
    List<Skill> findByIdIn(List<String> ids);
}
