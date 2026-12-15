package com.infobeans.ibnextstep.material;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface StudyMaterialRepository extends JpaRepository<StudyMaterial, String>, StudyMaterialRepositoryCustom {

    List<StudyMaterial> findByStatusAndScheduledAtBefore(MaterialStatus status, Instant instant);
}
