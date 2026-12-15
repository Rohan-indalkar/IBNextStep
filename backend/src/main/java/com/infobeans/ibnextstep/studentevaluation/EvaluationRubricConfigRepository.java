package com.infobeans.ibnextstep.studentevaluation;

import com.infobeans.ibnextstep.user.TrainerType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EvaluationRubricConfigRepository extends JpaRepository<EvaluationRubricConfig, String> {
    Optional<EvaluationRubricConfig> findByTrainerType(TrainerType trainerType);
}
