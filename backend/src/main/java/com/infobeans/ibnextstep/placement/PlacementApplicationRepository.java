package com.infobeans.ibnextstep.placement;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PlacementApplicationRepository extends JpaRepository<PlacementApplication, String>,
        PlacementApplicationRepositoryCustom {

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select a from PlacementApplication a where a.id = ?1")
    Optional<PlacementApplication> lockForOutcome(String id);

    Optional<PlacementApplication> findByPlacementIdAndStudentId(String placementId, String studentId);

    boolean existsByPlacementIdAndStudentId(String placementId, String studentId);

    List<PlacementApplication> findByStudentId(String studentId);

    List<PlacementApplication> findByStudentIdAndStatus(String studentId, PlacementApplicationStatus status);

    List<PlacementApplication> findByStatus(PlacementApplicationStatus status);

    java.util.stream.Stream<PlacementApplication> streamByStatus(PlacementApplicationStatus status);

    long countByPlacementId(String placementId);

    long countByPlacementIdAndStatus(String placementId, PlacementApplicationStatus status);

    long countByStatus(PlacementApplicationStatus status);
}
